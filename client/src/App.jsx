import { useState, useEffect, useCallback } from "react";
import Card, { formatDate, CATEGORIES as TOPICS, categoriesOf } from "./Card";
import { request, storedPassword, storePassword } from "./api";
import { themeFor } from "./theme";
import { DEMO } from "./demo";

const demoMode = import.meta.env.VITE_DEMO === "1" || new URLSearchParams(window.location.search).has("demo");

const CATEGORIES = [["all", "All"], ...TOPICS];
const VIEWS = [["home", "Home"], ["saved", "Saved"], ["history", "History"], ["experts", "Experts"], ["archive", "Archive"], ["settings", "Settings"]];
const PAGE = 30;

// Demo mode changes the made-up examples on screen only.
function demoChange(a, action, body) {
  const now = new Date().toISOString();
  return {
    ...a,
    ...{ save: { saved: true }, unsave: { saved: false }, read: { readAt: now }, unread: { readAt: null },
      delete: { archivedAt: now, saved: false }, categories: { myCategories: body.categories || undefined }, restore: { archivedAt: null }, tag: { tag: body.tag, note: body.tag ? body.note : "" } }[action],
  };
}

export default function App() {
  const [data, setData] = useState(demoMode ? DEMO : null);
  const [archive, setArchive] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [view, setView] = useState("home");
  const [category, setCategory] = useState("all");
  const [source, setSource] = useState("all");
  const [preprints, setPreprints] = useState("include");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [password, setPassword] = useState(storedPassword);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(() => {
    if (demoMode) return;
    setError("");
    request("/api/news").then(d => {
      if (!Array.isArray(d.articles)) throw new Error("The server is still running the old version.");
      setData(d);
    }).catch(e => setError(e.message === "Failed to fetch" ? "Cannot connect to server." : e.message));
  }, []);

  useEffect(load, [load]);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (view === "archive" && !demoMode) request("/api/archive").then(d => setArchive(d.articles)).catch(e => setMessage(e.message));
  }, [view]);
  useEffect(() => setLimit(PAGE), [view, category, source, preprints, query]);

  const theme = themeFor(now);
  useEffect(() => { document.body.style.backgroundImage = `url("${theme.url}")`; }, [theme.url]);

  async function onAction(article, action, body = {}, quiet = false) {
    if (quiet && !demoMode && !password) return;
    try {
      const updated = demoMode ? demoChange(article, action, body)
        : (await request(`/api/articles/${article.id}/${action}`, { method: "POST", body: JSON.stringify(body), password })).article;
      const rest = list => list.filter(x => x.id !== updated.id);
      const order = list => list.sort((a, b) => Date.parse(b.date || 0) - Date.parse(a.date || 0));
      const everything = [...(data.articles || []), ...archive];
      const next = order([...rest(everything), updated]);
      setData({ ...data, articles: next.filter(x => !x.archivedAt) });
      setArchive(next.filter(x => x.archivedAt));
      setMessage("");
    } catch (e) { setMessage(e.message); }
  }

  const articles = data?.articles || [];
  const q = query.trim().toLowerCase();
  const matches = a =>
    (category === "all" || categoriesOf(a).includes(category)) &&
    (source === "all" || a.source === source) &&
    (preprints === "include" || (preprints === "only") === a.preprint) &&
    (!q || `${a.title} ${a.summary} ${a.source} ${a.keywords.join(" ")}`.toLowerCase().includes(q));

  const base = view === "saved" ? articles.filter(a => a.saved)
    : view === "history" ? articles.filter(a => a.readAt).sort((a, b) => Date.parse(b.readAt) - Date.parse(a.readAt))
    : view === "experts" ? articles.filter(a => a.mentions.length)
    : view === "archive" ? archive
    : articles.filter(a => !a.readAt);
  const shown = base.filter(matches);

  const today = articles.filter(a => now - new Date(a.date || a.firstSeen) < 86400000);
  const sections = view === "home"
    ? [["Critical Reads", shown.filter(a => a.tag === "red")], ["Worth Reading", shown.filter(a => a.tag === "green")], ["Latest Research", shown.filter(a => !a.tag)]]
    : [[VIEWS.find(v => v[0] === view)[1], shown]];
  // Home only shows a rating section once you have rated something.
  const visibleSections = sections.filter(([heading, list]) => view !== "home" || heading === "Latest Research" || list.length);
  const broken = (data?.sources || []).filter(s => !s.ok);
  const listView = view !== "settings";
  const names = [...new Set(articles.map(a => a.source))].sort();

  return (
    <>
      <header className="navbar">
        <div className="brand">MedPulse<small>Medical Research, Simplified</small></div>
        <nav>{VIEWS.map(([k, label]) => <button key={k} className={view === k ? "on" : ""} onClick={() => setView(k)}>{label}</button>)}</nav>
        <input type="search" placeholder="Search titles, abstracts, journals…" aria-label="Search" value={query} onChange={e => setQuery(e.target.value)} />
      </header>

      <main>
        <div className="hero">
          <h1>The latest in medicine,<br />curated for you.</h1>
          <p>Trials, discoveries, and practice-changing research.</p>
          <span className="pill">Today's wallpaper: {theme.name}</span>
          {demoMode && <span className="pill demo">DEMO: everything shown is made up</span>}
        </div>

        {data && !data.persistent && <div className="panel warn">No database connected: saved and read articles will be lost when the server restarts.</div>}
        {message && <div className="panel warn toast" role="alert">{message} <button className="link" onClick={() => setView("settings")}>Open Settings</button></div>}

        {listView && (
          <div className="filters">
            {CATEGORIES.map(([k, label]) => <button key={k} className={category === k ? "on" : ""} onClick={() => setCategory(k)}>{label}</button>)}
            <select value={source} onChange={e => setSource(e.target.value)} aria-label="Journal">
              <option value="all">All journals</option>
              {names.map(n => <option key={n}>{n}</option>)}
            </select>
            <select value={preprints} onChange={e => setPreprints(e.target.value)} aria-label="Publication status">
              <option value="include">Include preprints</option>
              <option value="hide">Hide preprints</option>
              <option value="only">Preprints only</option>
            </select>
          </div>
        )}

        <div className="layout">
          <section className="cards">
            {!data && !error && <div className="panel">Loading research… the first load can take a minute.</div>}
            {error && <div className="panel warn">{error} <button className="link" onClick={load}>Try again</button></div>}

            {view === "settings" && (
              <>
                <form className="panel" onSubmit={e => { e.preventDefault(); storePassword(password); setMessage(""); setView("home"); }}>
                  <h2>Your password</h2>
                  <p className="muted">Needed to save, mark read, tag or delete. It stays in this browser.</p>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} aria-label="Password" />
                  <button type="submit">Save password</button>
                </form>
                <div className="panel">
                  <h2>Source health</h2>
                  {(data?.sources || []).map((s, i) => (
                    <div className="row" key={i}><span>{s.ok ? "✅" : "⚠️"} {s.name}</span><span className="muted">{s.ok ? `${s.count} items${s.note ? " " + s.note : ""}` : s.error}</span></div>
                  ))}
                </div>
              </>
            )}

            {view === "experts" && data && (
              <div className="panel">
                <h2>Latest newsletter posts</h2>
                {data.posts.map((p, i) => (
                  <div className="row" key={i}><span>{p.link ? <a href={p.link} target="_blank" rel="noreferrer">{p.title} ↗</a> : p.title}</span><span className="muted">{p.expert} · {formatDate(p.date)}</span></div>
                ))}
              </div>
            )}

            {listView && data && visibleSections.map(([heading, list]) => (
              <div key={heading} className="cards">
                <h2 className="section">{heading} ({list.length})</h2>
                {list.length === 0 && <div className="panel muted">Nothing here yet.</div>}
                {list.slice(0, limit).map(a => <Card key={a.id} article={a} onAction={onAction} />)}
                {list.length > limit && <button className="showmore" onClick={() => setLimit(limit + PAGE)}>Show more</button>}
              </div>
            ))}
          </section>

          <aside>
            <div className="panel">
              <h2>Today at a Glance</h2>
              <div className="row"><span>Published in last 24 h</span><b>{today.length}</b></div>
              <div className="row"><span>🔴 Critical reads, unread</span><b>{articles.filter(a => a.tag === "red" && !a.readAt).length}</b></div>
              <div className="row"><span>🟢 Worth reading, unread</span><b>{articles.filter(a => a.tag === "green" && !a.readAt).length}</b></div>
              <div className="row"><span>Mentioned by experts</span><b>{articles.filter(a => a.mentions.length).length}</b></div>
              {broken.length > 0 && <button className="link alert" onClick={() => setView("settings")}>⚠️ {broken.length} source(s) not loading</button>}
            </div>
            <div className="panel">
              <h2>From Trusted Experts</h2>
              {(data?.posts || []).slice(0, 3).map((p, i) => (
                <div key={i} className="post"><b>{p.expert}</b>{p.link ? <a href={p.link} target="_blank" rel="noreferrer">{p.title} ↗</a> : <span>{p.title}</span>}</div>
              ))}
              {!data?.posts?.length && <p className="muted">No posts loaded.</p>}
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
