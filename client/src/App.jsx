import { useState, useEffect } from "react";
import { DEMO } from "./demo";

const API = "https://medpulse-pcom.onrender.com";
const demoMode = import.meta.env.VITE_DEMO === "1" || new URLSearchParams(window.location.search).has("demo");

// The six categories in the brief, mapped to the server's current feed groups.
const CATEGORIES = [
  ["all", "All"], ["general", "Internal Medicine"], ["cardiology", "Cardiology"],
  ["oncology", "Oncology & Hematology"], ["ai", "AI & Digital Medicine"],
  ["basic", "Translational & Basic Science"], ["emerging", "Emerging Research"],
];
const BADGES = { red: "CRITICAL READ", green: "WORTH READING" };
const THEMES = ["Chest CT", "Cardiac MRI", "ECG", "Molecular biology", "Brain MRI", "Immunotherapy", "Cerebral angiography"];

// One timezone for everyone, so every device shows the same theme on the same day.
function todaysTheme() {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short" }).format(new Date());
  return THEMES[["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(day)];
}

function loadSaved() {
  try { return JSON.parse(localStorage.getItem("medpulse-saved")) || []; } catch { return []; }
}

function formatDate(value) {
  const d = new Date(value);
  return value && !isNaN(d) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
}

function Badge({ article }) {
  const [open, setOpen] = useState(false);
  if (!BADGES[article.priority]) return null;
  return (
    <div className="badge-wrap" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className={`badge ${article.priority}`} aria-expanded={open}
        onClick={() => setOpen(true)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={e => e.key === "Escape" && setOpen(false)}>
        {BADGES[article.priority]} ⓘ
      </button>
      {open && (
        <div className="why" role="tooltip">
          <strong>Why this tag</strong>
          <p>{article.why}</p>
          <p><b>Confidence:</b> {article.confidence}</p>
          <p><b>AI could read:</b> {article.access}</p>
        </div>
      )}
    </div>
  );
}

function Card({ article: a, saved, onSave }) {
  return (
    <article className="card">
      <div className="card-main">
        <div className="meta"><span className="source">{a.source}</span><span>{formatDate(a.date)}</span>
          {a.category === "preprints" && <span className="preprint">Preprint</span>}</div>
        <a className="title" href={a.link} target="_blank" rel="noreferrer">{a.title}</a>
        {a.summary && <p className="summary">{a.summary}</p>}
      </div>
      <div className="card-side">
        <div className="actions">
          <Badge article={a} />
          <button className="save" onClick={() => onSave(a)} aria-pressed={saved}>{saved ? "★ Saved" : "☆ Save"}</button>
        </div>
        {[a.n, a.design, a.result].filter(Boolean).map(x => <div key={x} className="fact">{x}</div>)}
      </div>
    </article>
  );
}

export default function App() {
  const [articles, setArticles] = useState(demoMode ? DEMO : []);
  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState("all");
  const [view, setView] = useState("home");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(loadSaved);

  useEffect(() => {
    if (demoMode) return;
    fetch(`${API}/api/news`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => {
        setArticles((data.categories || []).flatMap(c => c.articles.map(a => ({ ...a, category: c.key })))
          .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)));
        setLoading(false);
      })
      .catch(() => { setError("Cannot connect to server."); setLoading(false); });
  }, []);

  function toggleSave(article) {
    const next = saved.some(s => s.id === article.id) ? saved.filter(s => s.id !== article.id) : [article, ...saved];
    setSaved(next);
    try { localStorage.setItem("medpulse-saved", JSON.stringify(next)); } catch { /* storage unavailable */ }
  }

  const q = query.trim().toLowerCase();
  const shown = (view === "saved" ? saved : articles).filter(a =>
    (category === "all" || a.category === category) &&
    (!q || `${a.title} ${a.summary} ${a.source}`.toLowerCase().includes(q)));
  const count = p => articles.filter(a => a.priority === p).length;
  const rated = articles.some(a => a.priority);

  return (
    <>
      <header className="navbar">
        <div className="brand">MedPulse<small>Medical Research, Simplified</small></div>
        <nav>
          {[["home", "Home"], ["saved", "Saved"]].map(([k, label]) =>
            <button key={k} className={view === k ? "on" : ""} onClick={() => setView(k)}>{label}</button>)}
          <button disabled title="Coming later">Experts</button>
          <button disabled title="Coming later">Settings</button>
        </nav>
        <input type="search" placeholder="Search titles, journals…" aria-label="Search" value={query} onChange={e => setQuery(e.target.value)} />
      </header>

      <main>
        <div className="hero">
          <h1>The latest in medicine,<br />curated for you.</h1>
          <p>Trials, discoveries, and practice-changing research.</p>
          <span className="theme">Today's theme: {todaysTheme()}</span>
          {demoMode && <span className="demo">DEMO: all articles and ratings are made up</span>}
        </div>
        <div className="pills">
          {CATEGORIES.map(([k, label]) =>
            <button key={k} className={category === k ? "on" : ""} onClick={() => setCategory(k)}>{label}</button>)}
        </div>
        <div className="layout">
          <section className="cards">
            {loading && <div className="panel">Loading research… the first load can take a minute.</div>}
            {error && <div className="panel">{error}</div>}
            {!loading && !error && shown.length === 0 && <div className="panel">Nothing here yet.</div>}
            {shown.map(a => <Card key={`${a.category}-${a.id}`} article={a} saved={saved.some(s => s.id === a.id)} onSave={toggleSave} />)}
          </section>
          <aside>
            <div className="panel">
              <h2>Today at a Glance</h2>
              {rated ? (
                <>
                  <div className="row"><span>🔴 Critical reads</span><b>{count("red")}</b></div>
                  <div className="row"><span>🟢 Worth reading</span><b>{count("green")}</b></div>
                  <div className="row"><span>⚪ Other updates</span><b>{articles.filter(a => !a.priority).length}</b></div>
                </>
              ) : <p className="muted">AI ratings are not switched on yet.</p>}
            </div>
            <div className="panel">
              <h2>From Trusted Experts</h2>
              <p className="muted">Expert tracking is not switched on yet.</p>
            </div>
          </aside>
        </div>
      </main>
    </>
  );
}
