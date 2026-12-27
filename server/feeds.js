// Curated sources only. Add a feed only after checking its address with the publisher.
const FEEDS = [
  { name: "NEJM", category: "general", url: "https://www.nejm.org/action/showFeed?jc=nejm&type=etoc&feed=rss" },
  { name: "The Lancet", category: "general", url: "https://www.thelancet.com/rssfeed/lancet_online.xml" },
  { name: "JAMA", category: "general", url: "https://jamanetwork.com/rss/site_3/67.xml" },
  { name: "JAMA", category: "general", url: "https://jamanetwork.com/rss/site_3/onlineFirst_67.xml" },
  { name: "JAMA Network Open", category: "general", url: "https://jamanetwork.com/rss/site_214/187.xml" },
  { name: "BMJ", category: "general", url: "https://www.bmj.com/rss/recent.xml" },
  { name: "JAMA Cardiology", category: "cardiology", url: "https://jamanetwork.com/rss/site_192/onlineFirst_184.xml" },
  { name: "J Clin Oncol", category: "oncology", url: "https://ascopubs.org/action/showFeed?type=etoc&feed=rss&jc=jco" },
  { name: "Lancet Digital Health", category: "ai", url: "https://www.thelancet.com/rssfeed/landig_online.xml" },
  // Entries with both "url" and "pubmed" try the publisher's feed first and fall back to PubMed.
  // Entries with only "pubmed" go straight to PubMed ("pubmed" is the journal's PubMed abbreviation).
  { name: "Nature Medicine", category: "general", pubmed: "Nat Med" },
  { name: "Annals of Internal Medicine", category: "general", url: "https://www.acpjournals.org/action/showFeed?type=etoc&feed=rss&jc=aim", pubmed: "Ann Intern Med" },
  { name: "JACC", category: "cardiology", url: "https://www.jacc.org/action/showFeed?type=etoc&feed=rss&jc=jacc", pubmed: "J Am Coll Cardiol" },
  { name: "Circulation", category: "cardiology", url: "https://www.ahajournals.org/action/showFeed?type=etoc&feed=rss&jc=circ", pubmed: "Circulation" },
  { name: "European Heart Journal", category: "cardiology", pubmed: "Eur Heart J" },
  { name: "JACC: Heart Failure", category: "cardiology", url: "https://www.jacc.org/action/showFeed?type=etoc&feed=rss&jc=jchf", pubmed: "JACC Heart Fail" },
  { name: "Annals of Oncology", category: "oncology", url: "https://www.annalsofoncology.org/current.rss", pubmed: "Ann Oncol" },
  { name: "Nature Cancer", category: "oncology", pubmed: "Nat Cancer" },
  { name: "Cancer Discovery", category: "oncology", pubmed: "Cancer Discov" },
  { name: "Cancer Cell", category: "oncology", pubmed: "Cancer Cell" },
  { name: "Blood", category: "oncology", pubmed: "Blood" },
  { name: "Blood Cancer Discovery", category: "oncology", pubmed: "Blood Cancer Discov" },
  { name: "Clinical Cancer Research", category: "oncology", pubmed: "Clin Cancer Res" },
  { name: "npj Digital Med", category: "ai", pubmed: "NPJ Digit Med" },
  { name: "NEJM AI", category: "ai", url: "https://ai.nejm.org/action/showFeed?type=etoc&feed=rss&jc=ai", pubmed: "NEJM AI" },
  { name: "JCO Clin Cancer Informatics", category: "ai", url: "https://ascopubs.org/action/showFeed?type=etoc&feed=rss&jc=cci", pubmed: "JCO Clin Cancer Inform" },
  { name: "medRxiv", category: "emerging", preprint: true, url: "https://connect.medrxiv.org/medrxiv_xml.php?subject=all" },
  { name: "bioRxiv", category: "basic", preprint: true, url: "https://connect.biorxiv.org/biorxiv_xml.php?subject=all" },
];

// Experts are a separate signal, not a source of research articles.
const EXPERTS = [{ name: "Eric Topol", url: "https://erictopol.substack.com/feed" }];

module.exports = { FEEDS, EXPERTS };
