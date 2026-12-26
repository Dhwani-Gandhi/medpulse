const crypto = require("crypto");
const DAY = 24 * 60 * 60 * 1000;

// Some feeds give a field as a nested object instead of plain text. Read its text, if any.
const textOf = v => typeof v === "string" || typeof v === "number" ? String(v)
  : Array.isArray(v) ? textOf(v[0]) : v && typeof v === "object" ? textOf(v._) : "";
const cleanText = raw => textOf(raw).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const titleKey = t => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const findDois = text => (String(text || "").match(/10\.\d{4,9}\/[^\s"'<>?&#]+/g) || [])
  .map(d => d.toLowerCase().replace(/[).,;]+$/, "").replace(/\/(full|abstract|pdf)$/, ""));
const urlKey = u => String(u || "").toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/[?#].*$/, "").replace(/\/$/, "");
const hash = s => crypto.createHash("sha1").update(s).digest("hex").slice(0, 16);

const CATEGORY_IDS = ["general", "cardiology", "oncology", "ai", "basic", "emerging"];
const TOPICS = {
  general: /\b(diabetes|kidney disease|copd|asthma|sepsis|cirrhosis|obesity|pneumonia|rheumatoid|inflammatory bowel)\b/gi,
  cardiology: /\b(heart failure|myocardial|coronary|atrial fibrillation|arrhythmias?|cardiac|cardiovascular|cardiomyopathy|aortic)\b/gi,
  oncology: /\b(cancers?|carcinoma|tumou?rs?|lymphoma|leuka?emia|myeloma|melanoma|sarcoma|metasta\w+|chemotherapy|car[- ]t|sickle cell|thalass\w+|ha?emophilia)\b/gi,
  ai: /\b(artificial intelligence|machine learning|deep learning|large language models?|digital health|wearables?|telemedicine)\b/gi,
  basic: /\b(mice|mouse|murine|in vitro|organoids?|crispr|single[- ]cell|protein structure|molecular mechanisms?)\b/gi,
  emerging: /\b(phase (1|i)[ab]?|first[- ]in[- ]human|pilot (trial|study))\b/gi,
};

// One matching term in the title is enough; the abstract needs two different terms,
// so a passing remark does not move an article into a specialty.
function topicsFor(a) {
  const found = Object.keys(TOPICS).filter(id =>
    a.title.match(TOPICS[id]) ||
    new Set((a.summary.match(TOPICS[id]) || []).map(t => t.toLowerCase())).size >= 2);
  return a.preprint ? [...found, "emerging"] : found;
}

// Adds topic categories to the journal's own category. Returns true if anything changed.
function categorize(a) {
  const next = [...new Set([...a.categories, ...topicsFor(a)])];
  if (next.length === a.categories.length) return false;
  a.categories = next;
  return true;
}

function toArticle(item, feed, now) {
  const title = cleanText(item.title);
  if (!title) return null;
  const link = /^https?:\/\//.test(textOf(item.link)) ? textOf(item.link) : "";
  const doi = findDois([item.doi, item["prism:doi"], item["dc:identifier"], item.guid, link].map(textOf).join(" "))[0] || null;
  const published = new Date(textOf(item.isoDate || item.pubDate || item["dc:date"]) || NaN);
  return {
    id: hash(doi || urlKey(link) || titleKey(title)), doi, title, link,
    source: feed.name,
    summary: cleanText(item.summary || item.contentSnippet || item.content || "").slice(0, 6000),
    date: isNaN(published) ? null : published.toISOString(),
    categories: [feed.category],
    keywords: [].concat(item.categories || []).map(cleanText).filter(Boolean),
    preprint: !!feed.preprint,
    firstSeen: new Date(now).toISOString(),
    saved: false, readAt: null, tag: null, note: "", mentions: [],
    archivedAt: null, purged: false,
  };
}

// Same paper from two feeds: keep one copy and combine what each knew.
function merge(old, fresh) {
  if (old.purged) return false;
  const before = JSON.stringify(old);
  old.categories = [...new Set([...old.categories, ...fresh.categories])];
  old.keywords = [...new Set([...old.keywords, ...fresh.keywords])];
  if (fresh.summary.length > old.summary.length) old.summary = fresh.summary;
  old.doi = old.doi || fresh.doi;
  old.date = old.date || fresh.date;
  old.link = old.link || fresh.link;
  return before !== JSON.stringify(old);
}

// Retention rules from the brief. Returns true if the article changed.
function applyRetention(a, now) {
  if (a.purged) return false;
  if (a.archivedAt) {
    if (now - Date.parse(a.archivedAt) < 30 * DAY) return false;
    // Keep only an empty marker so the feed cannot bring a deleted article back.
    Object.assign(a, { purged: true, summary: "", keywords: [], mentions: [], note: "", saved: false, readAt: null });
    return true;
  }
  if (a.saved || a.readAt || a.tag === "red") return false;
  const limit = (a.tag === "green" ? 30 : 15) * DAY;
  if (now - Date.parse(a.firstSeen) < limit) return false;
  a.archivedAt = new Date(now).toISOString();
  return true;
}

function applyAction(a, action, body, now) {
  const stamp = new Date(now).toISOString();
  if (action === "save") { a.saved = true; a.archivedAt = null; }
  else if (action === "unsave") { a.saved = false; a.firstSeen = stamp; }
  else if (action === "read") a.readAt = a.readAt || stamp;
  else if (action === "unread") { a.readAt = null; a.firstSeen = stamp; }
  else if (action === "delete") { a.archivedAt = stamp; a.saved = false; }
  else if (action === "restore") { a.archivedAt = null; a.firstSeen = stamp; }
  else if (action === "tag" && ["red", "green", null].includes(body.tag)) {
    a.tag = body.tag;
    a.note = body.tag ? cleanText(body.note).slice(0, 500) : "";
  } else if (action === "categories") {
    if (body.categories === null) delete a.myCategories;
    else {
      const chosen = [...new Set([].concat(body.categories))].filter(c => CATEGORY_IDS.includes(c));
      if (!chosen.length) return false;
      a.myCategories = chosen;
    }
  } else return false;
  return true;
}

function toPost(item, expert) {
  const html = String(item["content:encoded"] || item.content || item.summary || "");
  const links = [...html.matchAll(/href=["']([^"']+)["']/g)].map(m => m[1]);
  return {
    expert: expert.name, title: cleanText(item.title), link: item.link || "",
    date: item.isoDate || null,
    links: links.map(urlKey), dois: findDois(links.join(" ") + " " + html), text: titleKey(cleanText(html)),
  };
}

// A mention needs a real link, DOI or the full title in the post. Never a guess.
function mentionsArticle(post, a) {
  if (a.doi && post.dois.includes(a.doi)) return true;
  if (a.link && post.links.includes(urlKey(a.link)) && urlKey(a.link).includes("/")) return true;
  const t = titleKey(a.title);
  return t.length >= 40 && post.text.includes(t);
}

module.exports = { DAY, cleanText, titleKey, toArticle, merge, applyRetention, applyAction, categorize, toPost, mentionsArticle };
