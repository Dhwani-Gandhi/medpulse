// One curated journal at a time through NCBI's official E-utilities. Never a broad literature search.
const { parseStringPromise } = require("xml2js");

const BASE = process.env.PUBMED_BASE || "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const GAP = 400; // NCBI allows about 3 requests a second without a key
const pause = ms => new Promise(r => setTimeout(r, ms));

let queue = Promise.resolve();
// All requests wait their turn so that NCBI is never flooded.
function call(path, params) {
  const run = queue.then(async () => {
    await pause(GAP);
    const url = `${BASE}/${path}?${new URLSearchParams({ db: "pubmed", tool: "medpulse", ...params })}`;
    let res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    // 429 means "too many requests": wait longer each time and ask again.
    for (let attempt = 1; res.status === 429 && attempt <= 3; attempt++) {
      await pause(GAP * 5 * attempt);
      res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    }
    if (!res.ok) throw new Error("PubMed status code " + res.status);
    return res.text();
  });
  queue = run.catch(() => {});
  return run;
}

const first = (node, ...path) => path.reduce((n, key) => n?.[key]?.[0], node);
const text = v => (typeof v === "string" ? v : v?._ || "");

function isoDate(d) {
  if (!d) return null;
  const [y, m, day] = ["Year", "Month", "Day"].map(k => first(d, k));
  const date = new Date(Date.UTC(+y, +m - 1, +day || 1));
  return isNaN(date) ? null : date.toISOString();
}

async function parseArticles(xml) {
  // Italics, superscripts and the like would otherwise scramble the word order.
  const doc = await parseStringPromise(xml.replace(/<\/?(i|b|u|sup|sub)>/g, ""));
  return (doc?.PubmedArticleSet?.PubmedArticle || []).flatMap(entry => {
    const citation = first(entry, "MedlineCitation");
    const article = first(citation, "Article");
    const types = (first(article, "PublicationTypeList")?.PublicationType || []).map(text);
    if (types.some(t => ["Published Erratum", "News", "Comment", "Retraction of Publication"].includes(t))) return [];
    const ids = first(entry, "PubmedData", "ArticleIdList")?.ArticleId || [];
    const doi = text(ids.find(i => i.$?.IdType === "doi"));
    const pmid = text(first(citation, "PMID"));
    const abstract = (first(article, "Abstract")?.AbstractText || [])
      .map(p => (p.$?.Label ? p.$.Label + ": " : "") + text(p)).join(" ");
    const history = first(entry, "PubmedData", "History")?.PubMedPubDate || [];
    return [{
      title: text(first(article, "ArticleTitle")).replace(/\.$/, ""),
      link: doi ? "https://doi.org/" + doi : `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      doi,
      contentSnippet: abstract,
      isoDate: isoDate(first(article, "ArticleDate")) || isoDate(history.find(h => h.$?.PubStatus === "pubmed")),
      categories: (first(citation, "KeywordList")?.Keyword || []).map(text),
    }];
  });
}

async function readJournal(journal) {
  const found = JSON.parse(await call("esearch.fcgi", {
    term: `"${journal}"[ta] AND hasabstract`, reldate: "30", datetype: "edat", retmax: "30", sort: "pub_date", retmode: "json",
  }));
  const ids = found?.esearchresult?.idlist || [];
  if (!ids.length) return [];
  return parseArticles(await call("efetch.fcgi", { id: ids.join(","), retmode: "xml" }));
}

module.exports = { readJournal, parseArticles };
