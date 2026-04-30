import { useState, useEffect } from "react";

export default function App() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch("http://localhost:3001/api/news")
      .then(r => r.json())
      .then(data => { setCategories(data.categories || []); setLoading(false); })
      .catch(() => { setError("Cannot connect to server."); setLoading(false); });
  }, []);

  if (loading) return <div style={{padding:40, fontFamily:"sans-serif"}}>Loading news...</div>;
  if (error)   return <div style={{padding:40, fontFamily:"sans-serif", color:"red"}}>{error}</div>;

  return (
    <div style={{maxWidth:700, margin:"0 auto", padding:"20px 16px", fontFamily:"sans-serif"}}>
      <h1 style={{fontSize:24, marginBottom:24}}>MedPulse</h1>
      {categories.map(cat => (
        <div key={cat.key} style={{marginBottom:40}}>
          <h2 style={{fontSize:18, borderBottom:"2px solid #eee", paddingBottom:8, marginBottom:16}}>
            {cat.label}
          </h2>
          {cat.articles.map(a => (
            <div key={a.id} style={{background:"white", border:"1px solid #eee", borderRadius:10, padding:14, marginBottom:10}}>
              <div style={{fontSize:11, color:"#666", marginBottom:6}}>{a.source}</div>
              <a href={a.link} target="_blank" rel="noreferrer" style={{fontSize:15, fontWeight:600, color:"#111", display:"block", marginBottom:6}}>
                {a.title}
              </a>
              {a.summary && <p style={{fontSize:13, color:"#555", margin:"0 0 8px"}}>{a.summary}</p>}
              <a href={a.link} target="_blank" rel="noreferrer" style={{fontSize:12, color:"#065f46"}}>Read full article →</a>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
