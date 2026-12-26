// Articles are held in memory and copied to the database after every change.
// Without DATABASE_URL nothing survives a restart (the website shows a warning).
const { Pool } = require("pg");

async function createStore(url) {
  const articles = new Map();
  let pool = null;
  if (url) {
    pool = new Pool({ connectionString: url, max: 3 });
    pool.on("error", e => console.log("Database connection dropped:", e.message));
    await pool.query("CREATE TABLE IF NOT EXISTS articles (id text PRIMARY KEY, data jsonb NOT NULL)");
    const { rows } = await pool.query("SELECT data FROM articles");
    rows.forEach(r => articles.set(r.data.id, r.data));
  }
  return {
    persistent: !!pool,
    articles,
    async save(list) {
      list.forEach(a => articles.set(a.id, a));
      if (!pool || !list.length) return;
      for (let i = 0; i < list.length; i += 200) {
        await pool.query(
          `INSERT INTO articles (id, data) SELECT x->>'id', x FROM jsonb_array_elements($1::jsonb) x
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
          [JSON.stringify(list.slice(i, i + 200).map(a => articles.get(a.id)))]);
      }
    },
    close: () => pool && pool.end(),
  };
}

module.exports = { createStore };
