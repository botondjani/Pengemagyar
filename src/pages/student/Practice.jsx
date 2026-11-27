import { useEffect, useMemo, useState } from "react";
import { supabase, openFile, fileName } from "../../lib/supabase";
import { Loading } from "../../components/ui";

export default function Practice() {
  const [rows, setRows] = useState(null);
  const [topic, setTopic] = useState("Mind");
  useEffect(() => {
    supabase.from("pm_tasks").select("id,title,topic,level,content,file_path").neq("visibility", "bank")
      .order("created_at", { ascending: false }).then(({ data }) => setRows(data ?? []));
  }, []);
  const topics = useMemo(() => ["Mind", ...new Set((rows ?? []).map((r) => r.topic))], [rows]);
  if (!rows) return <Loading />;
  const shown = topic === "Mind" ? rows : rows.filter((r) => r.topic === topic);
  return (
    <>
      <div className="main-head"><div><h1>Feladatbank</h1><p className="muted" style={{ margin: "6px 0 0" }}>Szabadon gyakorolható feladatok Pannitól.</p></div></div>
      <div className="row" style={{ marginBottom: 16 }}>
        {topics.map((t) => <button key={t} className="chip" aria-pressed={topic === t} onClick={() => setTopic(t)}>{t}</button>)}
      </div>
      <div className="card">
        {shown.length === 0 && <div className="empty">Még nincs gyakorló feladat.</div>}
        {shown.map((t) => (
          <details key={t.id} className="list-row" style={{ display: "block" }}>
            <summary style={{ cursor: "pointer", minHeight: 32 }}><span className="t">{t.title}</span><div className="s">{t.topic} · {t.level}</div></summary>
            <div style={{ marginTop: 10 }}>
              {t.content && <p className="small" style={{ whiteSpace: "pre-wrap" }}>{t.content}</p>}
              {t.file_path && <button className="btn btn-secondary btn-sm" onClick={() => openFile(t.file_path)}>Letöltés: {fileName(t.file_path)}</button>}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
