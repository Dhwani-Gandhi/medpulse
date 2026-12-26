// Made-up examples for previewing the design. Never shown unless demo mode is on.
const base = { summary: "", categories: [], keywords: [], preprint: false, saved: false, readAt: null, tag: null, note: "", mentions: [], archivedAt: null };
const recent = hours => new Date(Date.now() - hours * 3600000).toISOString();
export const DEMO = {
  persistent: true,
  articles: [
    { ...base, id: "d1", source: "Example Journal A", date: recent(3), categories: ["cardiology"], tag: "red",
      note: "Example of your own note: randomized trial with fewer deaths.", title: "DEMO: Drug X versus placebo in heart failure",
      summary: "Invented example of a large randomized trial.", link: "",
      mentions: [{ expert: "Eric Topol", title: "DEMO post", link: "" }] },
    { ...base, id: "d2", source: "Example Journal B", date: recent(10), categories: ["ai"], tag: "green",
      note: "Example note: measures detection, not patient outcomes.", title: "DEMO: AI reading of ECGs in primary care",
      summary: "Invented example of a cluster trial.", link: "" },
    { ...base, id: "d3", source: "Example Preprint Server", date: recent(20), categories: ["emerging"], preprint: true,
      title: "DEMO: Single-center review of 40 patients", summary: "Invented example of a routine publication.", link: "" },
  ],
  posts: [{ expert: "Eric Topol", title: "DEMO: an invented newsletter post", link: "", date: recent(5) }],
  sources: [{ name: "Example Journal A", ok: true, count: 12 }, { name: "Example Journal Z", ok: false, count: 0, error: "Example of a broken feed" }],
};
