const test = require("node:test");
const assert = require("node:assert");
const lib = require("./lib");

const now = Date.parse("2026-12-26T00:00:00Z");
const feed = { name: "J", category: "general" };
const make = (extra = {}, age = 0) => ({ ...lib.toArticle({ title: "A study", link: "https://x.org/doi/10.1000/abc" }, feed, now - age * lib.DAY), ...extra });
const expired = a => (lib.applyRetention(a, now), !!a.archivedAt);

test("retention periods", () => {
  assert.equal(expired(make({}, 14)), false);
  assert.equal(expired(make({}, 16)), true);
  assert.equal(expired(make({ tag: "green" }, 29)), false);
  assert.equal(expired(make({ tag: "green" }, 31)), true);
  assert.equal(expired(make({ tag: "red" }, 400)), false);
  assert.equal(expired(make({ saved: true }, 400)), false);
  assert.equal(expired(make({ readAt: "2026-01-01" }, 400)), false);
});

test("archive is emptied after 30 days and stays deleted", () => {
  const a = make({ summary: "text" });
  lib.applyAction(a, "delete", {}, now - 31 * lib.DAY);
  lib.applyRetention(a, now);
  assert.equal(a.purged, true);
  assert.equal(a.summary, "");
  assert.equal(lib.merge(a, make()), false);
});

test("restoring restarts the clock", () => {
  const a = make({}, 100);
  lib.applyRetention(a, now);
  lib.applyAction(a, "restore", {}, now);
  assert.equal(expired(a), false);
});

test("expert mentions need a DOI, link or full title", () => {
  const a = make();
  const post = html => lib.toPost({ title: "p", "content:encoded": html }, { name: "E" });
  assert.equal(lib.mentionsArticle(post('<a href="https://doi.org/10.1000/abc">new</a>'), a), true);
  assert.equal(lib.mentionsArticle(post('<a href="https://doi.org/10.1000/abcd">other</a>'), a), false);
  assert.equal(lib.mentionsArticle(post("I read A study today"), a), false);
});

test("description becomes the summary", () => {
  assert.equal(lib.toArticle({ title: "t", contentSnippet: "abstract" }, feed, now).summary, "abstract");
});

test("topics add categories without removing the journal's", () => {
  const a = make({ title: "Drug in heart failure", summary: "Cancer was excluded." });
  lib.categorize(a);
  assert.deepEqual(a.categories, ["general", "cardiology"]);
  const b = make({ title: "A phase III trial in lymphoma" });
  lib.categorize(b);
  assert.deepEqual(b.categories, ["general", "oncology"]);
});

test("your own categories are kept and can be reset", () => {
  const a = make();
  assert.equal(lib.applyAction(a, "categories", { categories: ["ai", "nonsense"] }, now), true);
  assert.deepEqual(a.myCategories, ["ai"]);
  lib.applyAction(a, "categories", { categories: null }, now);
  assert.equal(a.myCategories, undefined);
});

test("nested feed fields do not crash the refresh", () => {
  const odd = () => Object.assign(Object.create(null), { $: Object.create(null) });
  const a = lib.toArticle({ title: "t", link: "https://x.org/a", guid: odd(), "dc:identifier": odd(), categories: [odd()] }, feed, now);
  assert.equal(a.title, "t");
  assert.deepEqual(a.keywords, []);
});

test("PubMed records are read correctly", async () => {
  const { parseArticles } = require("./pubmed");
  const record = type => `<PubmedArticle><MedlineCitation><PMID Version="1">1</PMID><Article><ArticleTitle>Effect of <i>X</i> on Y.</ArticleTitle>
    <Abstract><AbstractText Label="METHODS">CO<sub>2</sub> was measured.</AbstractText><AbstractText Label="RESULTS">Fine.</AbstractText></Abstract>
    <PublicationTypeList><PublicationType UI="a">${type}</PublicationType></PublicationTypeList><ArticleDate><Year>2026</Year><Month>12</Month><Day>20</Day></ArticleDate></Article></MedlineCitation>
    <PubmedData><ArticleIdList><ArticleId IdType="pubmed">1</ArticleId><ArticleId IdType="doi">10.1000/xyz</ArticleId></ArticleIdList></PubmedData></PubmedArticle>`;
  const items = await parseArticles(`<PubmedArticleSet>${record("Journal Article")}${record("Published Erratum")}</PubmedArticleSet>`);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Effect of X on Y");
  assert.equal(items[0].contentSnippet, "METHODS: CO2 was measured. RESULTS: Fine.");
  assert.equal(items[0].link, "https://doi.org/10.1000/xyz");
  assert.equal(items[0].isoDate, "2026-12-20T00:00:00.000Z");
});
