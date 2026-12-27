const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const Parser = require("rss-parser");
const { createStore } = require("./store");
const lib = require("./lib");
const pubmed = require("./pubmed");
const sources = require(process.env.FEEDS_FILE || "./feeds");

const parser = new Parser({
  timeout: 15000,
  headers: { "User-Agent": "MedPulse/1.0", Accept: "application/rss+xml, application/rdf+xml, application/xml;q=0.9, */*;q=0.8" },
  customFields: { item: ["prism:doi", "dc:identifier", "dc:date"] },
});
const REFRESH_AFTER = 30 * 60 * 1000;
const MIN_GAP = 5 * 60 * 1000;

let store, health = [], posts = [], lastRun = 0, running = null;

// Publisher feed first (if there is one), then PubMed (if there is a journal abbreviation).
async function readFeed(feed) {
  const status = { name: feed.name, url: "", checkedAt: new Date().toISOString(), ok: false, count: 0, error: "", note: "" };
  const routes = [];
  if (feed.url) routes.push({ url: feed.url, read: async () => (await parser.parseURL(feed.url)).items || [] });
  if (feed.pubmed) routes.push({ url: "PubMed: " + feed.pubmed, read: () => pubmed.readJournal(feed.pubmed) });
  const failures = [];
  for (const route of routes) {
    status.url = route.url;
    try {
      const items = await route.read();
      if (!items.length) throw new Error("Answered but had no articles");
      const viaBackup = feed.url && route.url !== feed.url;
      Object.assign(status, { ok: true, count: items.length, note: viaBackup ? "via PubMed (journal feed: " + failures[0] + ")" : "" });
      return { feed, items, status };
    } catch (e) {
      failures.push(e.message);
      console.log("Could not fetch:", feed.name, route.url, e.message);
    }
  }
  status.error = failures.join("; PubMed: ");
  return { feed, items: [], status };
}

async function ingest() {
  const now = Date.now();
  const [journals, experts] = await Promise.all([
    Promise.all(sources.FEEDS.map(readFeed)),
    Promise.all(sources.EXPERTS.map(readFeed)),
  ]);
  health = [...journals, ...experts].map(r => r.status);

  const byTitle = new Map([...store.articles.values()].map(a => [lib.titleKey(a.title), a]));
  const changed = new Set();
  for (const { feed, items } of journals) {
    for (const item of items.slice(0, 50)) {
      let fresh;
      try { fresh = lib.toArticle(item, feed, now); }
      catch (e) { console.log("Skipped an unreadable article from", feed.name, e.message); continue; }
      if (!fresh) continue;
      const old = store.articles.get(fresh.id) || (lib.titleKey(fresh.title).length >= 25 && byTitle.get(lib.titleKey(fresh.title)));
      if (old) { if (lib.merge(old, fresh)) changed.add(old); continue; }
      store.articles.set(fresh.id, fresh);
      byTitle.set(lib.titleKey(fresh.title), fresh);
      changed.add(fresh);
    }
  }

  const freshPosts = experts.flatMap(r => r.items.map(i => lib.toPost(i, r.feed)));
  if (freshPosts.length) posts = freshPosts;
  for (const a of store.articles.values()) {
    if (a.purged) continue;
    for (const p of posts) {
      if (a.mentions.some(m => m.link === p.link) || !lib.mentionsArticle(p, a)) continue;
      a.mentions.push({ expert: p.expert, title: p.title, link: p.link });
      changed.add(a);
    }
  }
  for (const a of store.articles.values()) if (!a.purged && lib.categorize(a)) changed.add(a);
  for (const a of store.articles.values()) if (lib.applyRetention(a, now)) changed.add(a);
  await store.save([...changed]);
  lastRun = now;
}

function refresh() {
  running = running || ingest().finally(() => { running = null; });
  return running;
}

const wrap = fn => (req, res) => fn(req, res).catch(e => {
  console.log(e.message);
  res.status(500).json({ error: "Something went wrong on the server." });
});

// Anyone may read the research. Only the owner may change saved, read or deleted articles.
function ownerOnly(req, res, next) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return res.status(503).json({ error: "Set APP_PASSWORD on the server to enable changes." });
  const sha = s => crypto.createHash("sha256").update(s).digest();
  if (!crypto.timingSafeEqual(sha(req.get("x-app-password") || ""), sha(expected)))
    return res.status(401).json({ error: "Wrong or missing password. Enter it in Settings." });
  next();
}

const visible = archived => [...store.articles.values()]
  .filter(a => !a.purged && !!a.archivedAt === archived)
  .sort((a, b) => Date.parse(b.date || b.firstSeen) - Date.parse(a.date || a.firstSeen));

function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "10kb" }));

  app.get("/api/news", wrap(async (req, res) => {
    if (!lastRun) await refresh();
    else if (Date.now() - lastRun > REFRESH_AFTER) refresh().catch(e => console.log(e.message));
    res.json({
      articles: visible(false),
      posts: posts.map(({ expert, title, link, date }) => ({ expert, title, link, date })),
      sources: health,
      persistent: store.persistent,
      fetchedAt: new Date(lastRun).toISOString(),
    });
  }));

  app.get("/api/archive", wrap(async (req, res) => res.json({ articles: visible(true) })));

  app.post("/api/refresh", wrap(async (req, res) => {
    if (Date.now() - lastRun > MIN_GAP) await refresh();
    res.json({ ok: true });
  }));

  app.post("/api/articles/:id/:action", ownerOnly, wrap(async (req, res) => {
    const current = store.articles.get(req.params.id);
    if (!current || current.purged) return res.status(404).json({ error: "Article not found." });
    const next = structuredClone(current);
    if (!lib.applyAction(next, req.params.action, req.body || {}, Date.now()))
      return res.status(400).json({ error: "Unknown action." });
    await store.save([next]);
    res.json({ article: next });
  }));

  return app;
}

async function main() {
  store = await createStore(process.env.DATABASE_URL);
  if (!store.persistent) console.log("No DATABASE_URL: nothing will survive a restart.");
  const port = process.env.PORT || 3001;
  createApp().listen(port, () => console.log("Server running on port " + port));
  refresh().catch(e => console.log(e.message));
}

main().catch(e => { console.error("Could not start:", e.message); process.exit(1); });
