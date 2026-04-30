const FEEDS = {
  general: [
    { name: "NEJM",           url: "https://www.nejm.org/action/showFeed?jc=nejm&type=etoc&feed=rss" },
    { name: "The Lancet",     url: "https://www.thelancet.com/rssfeed/lancet_online.xml" },
    { name: "JAMA",           url: "https://jamanetwork.com/rss/site_3/67.xml" },
    { name: "BMJ",            url: "https://www.bmj.com/rss/current.xml" },
    { name: "Nature Medicine",url: "https://www.nature.com/nm.rss" },
  ],
  cardiology: [
    { name: "JACC",        url: "https://www.jacc.org/rss/current" },
    { name: "Circulation", url: "https://www.ahajournals.org/action/showFeed?type=etoc&feed=rss&jc=circ" },
  ],
  oncology: [
    { name: "J Clin Oncol",  url: "https://ascopubs.org/action/showFeed?type=etoc&feed=rss&jc=jco" },
    { name: "Nature Cancer", url: "https://www.nature.com/natcancer.rss" },
    { name: "Cancer Cell",   url: "https://www.cell.com/cancer-cell/rss" },
  ],
  preprints: [
    { name: "medRxiv", url: "https://connect.medrxiv.org/medrxiv_xml.php?subject=all" },
    { name: "bioRxiv", url: "https://connect.biorxiv.org/biorxiv_xml.php?subject=all" },
  ],
  ai: [
    { name: "npj Digital Med", url: "https://www.nature.com/npjdigitalmed.rss" },
    { name: "NEJM AI",         url: "https://ai.nejm.org/action/showFeed?jc=aian&type=etoc&feed=rss" },
    { name: "Lancet Digital",  url: "https://www.thelancet.com/rssfeed/landig_online.xml" },
    { name: "Eric Topol",      url: "https://erictopol.substack.com/feed" },
  ],
};

const LABELS = {
  general:    "General Medicine",
  cardiology: "Cardiology",
  oncology:   "Oncology",
  preprints:  "Preprints",
  ai:         "AI in Medicine",
};

module.exports = { FEEDS, LABELS };
