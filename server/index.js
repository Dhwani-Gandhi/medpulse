const express = require("express");
const cors    = require("cors");
const Parser  = require("rss-parser");
const Cache   = require("node-cache");
const { FEEDS, LABELS } = require("./feeds");

const app    = express();
const parser = new Parser({ timeout: 10000, headers: { "User-Agent": "MedPulse/1.0" } });
const cache  = new Cache({ stdTTL: 1800 });

app.use(cors());

function cleanText(raw) {
  if (!raw) return "";
  return raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function shorten(text) {
  return text.length > 200 ? text.slice(0, 200).replace(/\s\S*$/, "") + "..." : text;
}

async function fetchFeed(feed) {
  try {
    const result = await parser.parseURL(feed.url);
    return (result.items || []).slice(0, 8).map(item => ({
      id:      item.guid || item.link || item.title,
      title:   item.title?.trim() || "Untitled",
      source:  feed.name,
      date:    item.pubDate || item.isoDate || null,
      // rss-parser puts an RSS <description> in "content" / "contentSnippet"
      summary: shorten(cleanText(item.summary || item.contentSnippet || item.content || "")),
      link:    item.link || "#",
    }));
  } catch {
    console.log("Could not fetch:", feed.name);
    return [];
  }
}

app.get("/api/news", async (req, res) => {
  const categories = [];

  for (const [key, feedList] of Object.entries(FEEDS)) {
    if (cache.has(key)) {
      categories.push({ key, label: LABELS[key], articles: cache.get(key) });
      continue;
    }

    const results  = await Promise.allSettled(feedList.map(fetchFeed));
    const articles = results.flatMap(r => r.status === "fulfilled" ? r.value : []);

    articles.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    const seen = new Set();
    const unique = articles.filter(a => {
      const k = a.title.toLowerCase().replace(/\W/g, "");
      return seen.has(k) ? false : seen.add(k);
    });

    cache.set(key, unique);
    categories.push({ key, label: LABELS[key], articles: unique });
  }

  res.json({ categories, fetchedAt: new Date().toISOString() });
});

app.post("/api/refresh", (req, res) => {
  cache.flushAll();
  res.json({ ok: true });
});

app.listen(3001, () => console.log("Server running on http://localhost:3001"));
