// Curated sources only. Add a feed only after checking its address with the publisher.
const FEEDS = [
  { name: "NEJM", category: "general", url: "https://www.nejm.org/action/showFeed?jc=nejm&type=etoc&feed=rss" },
  { name: "The Lancet", category: "general", url: "https://www.thelancet.com/rssfeed/lancet_online.xml" },
  { name: "JAMA", category: "general", url: "https://jamanetwork.com/rss/site_3/67.xml" },
  { name: "JAMA", category: "general", url: "https://jamanetwork.com/rss/site_3/onlineFirst_67.xml" },
  { name: "JAMA Network Open", category: "general", url: "https://jamanetwork.com/rss/site_214/187.xml" },
  { name: "BMJ", category: "general", url: "https://www.bmj.com/rss/current.xml" },
  { name: "Nature Medicine", category: "general", url: "https://www.nature.com/nm.rss" },
  { name: "JACC", category: "cardiology", url: "https://www.jacc.org/rss/current" },
  { name: "Circulation", category: "cardiology", url: "https://www.ahajournals.org/action/showFeed?type=etoc&feed=rss&jc=circ" },
  { name: "JAMA Cardiology", category: "cardiology", url: "https://jamanetwork.com/rss/site_192/onlineFirst_184.xml" },
  { name: "J Clin Oncol", category: "oncology", url: "https://ascopubs.org/action/showFeed?type=etoc&feed=rss&jc=jco" },
  { name: "Nature Cancer", category: "oncology", url: "https://www.nature.com/natcancer.rss" },
  { name: "Cancer Cell", category: "oncology", url: "https://www.cell.com/cancer-cell/rss" },
  { name: "npj Digital Med", category: "ai", url: "https://www.nature.com/npjdigitalmed.rss" },
  { name: "NEJM AI", category: "ai", url: "https://ai.nejm.org/action/showFeed?jc=aian&type=etoc&feed=rss" },
  { name: "Lancet Digital Health", category: "ai", url: "https://www.thelancet.com/rssfeed/landig_online.xml" },
  { name: "medRxiv", category: "emerging", preprint: true, url: "https://connect.medrxiv.org/medrxiv_xml.php?subject=all" },
  { name: "bioRxiv", category: "basic", preprint: true, url: "https://connect.biorxiv.org/biorxiv_xml.php?subject=all" },
];

// Experts are a separate signal, not a source of research articles.
const EXPERTS = [{ name: "Eric Topol", url: "https://erictopol.substack.com/feed" }];

module.exports = { FEEDS, EXPERTS };
