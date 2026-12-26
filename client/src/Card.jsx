import { useState } from "react";

const BADGES = { red: "CRITICAL READ", green: "WORTH READING" };
export const CATEGORIES = [
  ["general", "Internal Medicine"], ["cardiology", "Cardiology"], ["oncology", "Oncology & Hematology"],
  ["ai", "AI & Digital Medicine"], ["basic", "Translational & Basic Science"], ["emerging", "Emerging Research"],
];
export const categoriesOf = a => a.myCategories || a.categories;
const shorten = t => (t.length > 220 ? t.slice(0, 220).replace(/\s\S*$/, "") + "…" : t);

export function formatDate(value) {
  const d = new Date(value);
  return value && !isNaN(d) ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
}

function Badge({ article }) {
  const [open, setOpen] = useState(false);
  if (!BADGES[article.tag]) return null;
  return (
    <div className="badge-wrap" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button className={`badge ${article.tag}`} aria-expanded={open} onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={e => e.key === "Escape" && setOpen(false)}>
        {BADGES[article.tag]} ⓘ
      </button>
      {open && (
        <div className="why" role="tooltip">
          <strong>Why this tag</strong>
          <p>{article.note || "No reason written."}</p>
          <p>Tagged by you.</p>
        </div>
      )}
    </div>
  );
}

export default function Card({ article: a, onAction }) {
  const [more, setMore] = useState(false);
  const [full, setFull] = useState(false);
  const [note, setNote] = useState(a.note);
  const title = a.link
    ? <a className="title" href={a.link} target="_blank" rel="noreferrer" onClick={() => !a.readAt && onAction(a, "read", {}, true)}>{a.title}</a>
    : <span className="title">{a.title}</span>;

  return (
    <article className={`card ${a.readAt ? "is-read" : ""}`}>
      <div>
        <div className="meta">
          <span className="source">{a.source}</span><span>{formatDate(a.date)}</span>
          {a.preprint && <span className="chip">Preprint</span>}
          {a.readAt && <span className="chip">Read</span>}
        </div>
        {title}
        {a.summary && <p className="summary">{full ? a.summary : shorten(a.summary)}{" "}
          {a.summary.length > 220 && <button className="link" onClick={() => setFull(!full)}>{full ? "Less" : "More"}</button>}</p>}
        {a.mentions.map(m => (
          <div key={m.link + m.title} className="mention">
            {m.link ? <a href={m.link} target="_blank" rel="noreferrer">Mentioned by {m.expert} ↗</a> : `Mentioned by ${m.expert}`}
          </div>
        ))}
      </div>
      <div className="card-side">
        <Badge article={a} />
        {a.archivedAt ? <button className="link" onClick={() => onAction(a, "restore")}>Restore</button> : (
          <>
            <button className="link" aria-pressed={a.saved} onClick={() => onAction(a, a.saved ? "unsave" : "save")}>{a.saved ? "★ Saved" : "☆ Save"}</button>
            <button className="link" onClick={() => onAction(a, a.readAt ? "unread" : "read")}>{a.readAt ? "Mark unread" : "Mark read"}</button>
            <button className="link" aria-expanded={more} aria-label="More options" onClick={() => setMore(!more)}>•••</button>
          </>
        )}
      </div>
      {!a.archivedAt && (
        <div className="rate">
          <span>Your rating:</span>
          {Object.entries(BADGES).map(([tag, label]) => (
            <button key={tag} className={a.tag === tag ? `on ${tag}` : ""} aria-pressed={a.tag === tag}
              onClick={() => onAction(a, "tag", { tag: a.tag === tag ? null : tag, note })}>
              {label[0] + label.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      )}
      {more && !a.archivedAt && (
        <div className="more">
          {a.tag && (
            <>
              <input value={note} onChange={e => setNote(e.target.value)} maxLength={500} placeholder="Why this rating? (shown on hover)" aria-label="Reason for rating" />
              <button onClick={() => onAction(a, "tag", { tag: a.tag, note })}>Save reason</button>
            </>
          )}
          <div className="rate">
            <span>Categories:</span>
            {CATEGORIES.map(([id, label]) => {
              const on = categoriesOf(a).includes(id);
              const next = on ? categoriesOf(a).filter(c => c !== id) : [...categoriesOf(a), id];
              return (
                <button key={id} className={on ? "on cat" : ""} aria-pressed={on} disabled={on && next.length === 0}
                  onClick={() => onAction(a, "categories", { categories: next })}>{label}</button>
              );
            })}
            {a.myCategories && <button onClick={() => onAction(a, "categories", { categories: null })}>Reset to automatic</button>}
          </div>
          <button onClick={() => onAction(a, "delete")}>Delete</button>
        </div>
      )}
    </article>
  );
}
