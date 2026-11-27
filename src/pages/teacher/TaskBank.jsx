import { useEffect, useMemo, useState } from "react";
import { fileName, openFile, supabase, uploadFile } from "../../lib/supabase";
import { VISIBILITY } from "../../lib/util";
import { FilePick, Loading, Modal, Msg } from "../../components/ui";

const TOPICS = ["Helyesírás", "Szövegértés", "Szövegalkotás", "Irodalom", "Nyelvtan"];
const LEVELS = ["7–8. évfolyam", "9–10. évfolyam", "11–12. évfolyam", "érettségi", "szóbeli", "felvételi"];

export default function TaskBank() {
  const [rows, setRows] = useState(null);
  const [topic, setTopic] = useState("Mind");
  const [assign, setAssign] = useState(null);
  const load = () => supabase.from("pm_tasks").select("*").order("created_at", { ascending: false }).then(({ data }) => setRows(data ?? []));
  useEffect(() => { load(); }, []);
  const topics = useMemo(() => ["Mind", ...new Set((rows ?? []).map((r) => r.topic))], [rows]);
  if (!rows) return <Loading />;
  const shown = topic === "Mind" ? rows : rows.filter((r) => r.topic === topic);

  const setVis = async (t, v) => { await supabase.from("pm_tasks").update({ visibility: v }).eq("id", t.id); load(); };
  const del = async (t) => { if (confirm(`Törlöd: ${t.title}?`)) { await supabase.from("pm_tasks").delete().eq("id", t.id); load(); } };

  return (
    <>
      <div className="main-head"><h1>Feladatbank</h1></div>
      <div className="two-col" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1.3fr)" }}>
        <NewTask onDone={load} />
        <div className="card">
          <div className="row between" style={{ marginBottom: 10 }}>
            <div className="card-title" style={{ margin: 0 }}>Feltöltött feladatok</div>
            <div className="row" style={{ gap: 6 }}>{topics.map((t) => <button key={t} className="chip" aria-pressed={topic === t} onClick={() => setTopic(t)}>{t}</button>)}</div>
          </div>
          {shown.length === 0 && <div className="empty">Még nincs feladat.</div>}
          {shown.map((t) => (
            <div key={t.id} className="list-row">
              <div>
                <div className="t">{t.title}</div>
                <div className="s">{t.topic} · {t.level}{t.solution_path ? " · megoldókulccsal" : ""}</div>
                <div className="row" style={{ gap: 10, marginTop: 4 }}>
                  {t.file_path && <button className="link-btn tiny" onClick={() => openFile(t.file_path)}>{fileName(t.file_path)}</button>}
                  {t.solution_path && <button className="link-btn tiny" onClick={() => openFile(t.solution_path)}>megoldókulcs</button>}
                  <button className="link-btn tiny" style={{ color: "var(--muted)" }} onClick={() => del(t)}>törlés</button>
                </div>
              </div>
              <div className="actions">
                <select className="select" style={{ minHeight: 36, width: "auto", padding: "4px 10px", fontSize: 14 }} value={t.visibility} onChange={(e) => setVis(t, e.target.value)} aria-label="Láthatóság">
                  {Object.entries(VISIBILITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <button className="link-btn small" onClick={() => setAssign(t)}>Kiosztom</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {assign && <AssignTask task={assign} onClose={() => setAssign(null)} />}
    </>
  );
}

function NewTask({ onDone }) {
  const blank = { title: "", topic: TOPICS[0], level: LEVELS[1], content: "", visibility: "students" };
  const [f, setF] = useState(blank);
  const [file, setFile] = useState(null);
  const [sol, setSol] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const file_path = file ? await uploadFile("tasks", file) : null;
      const solution_path = sol ? await uploadFile("solutions", sol) : null;
      const { error } = await supabase.from("pm_tasks").insert({ ...f, content: f.content || null, file_path, solution_path });
      if (error) throw error;
      setF(blank); setFile(null); setSol(null);
      setMsg({ type: "ok", text: "Feltöltve." });
      onDone();
    } catch (err) { setMsg({ type: "err", text: err.message }); }
    setBusy(false);
  };
  return (
    <form className="card stack" onSubmit={submit} style={{ "--gap": "14px" }}>
      <div className="card-title" style={{ margin: 0 }}>Új gyakorló feladat feltöltése</div>
      <div><label htmlFor="t-title">Cím</label><input id="t-title" className="input" required value={f.title} onChange={set("title")} placeholder="pl. Egybe vagy külön? – 20 mondat" /></div>
      <div className="form-grid">
        <div><label htmlFor="t-topic">Témakör</label><select id="t-topic" className="select" value={f.topic} onChange={set("topic")}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label htmlFor="t-level">Szint</label><select id="t-level" className="select" value={f.level} onChange={set("level")}>{LEVELS.map((t) => <option key={t}>{t}</option>)}</select></div>
      </div>
      <div><label htmlFor="t-content">Feladat szövege <span className="muted" style={{ fontWeight: 400 }}>(ha nincs fájl)</span></label><textarea id="t-content" className="textarea" value={f.content} onChange={set("content")} /></div>
      <div className="form-grid">
        <FilePick label="Feladat fájlja" hint="PDF, Word, kép" file={file} onChange={setFile} />
        <FilePick label="Megoldókulcs" hint="csak neked" file={sol} onChange={setSol} />
      </div>
      <div>
        <div className="label">Ki látja?</div>
        {[["students", "Minden diákom (szabadon gyakorolható)"], ["public", "Mindenki: megjelenik a főoldalon is"], ["bank", "Csak a feladatbankban, később osztom ki"]].map(([k, l]) => (
          <label key={k} className="radio"><input type="radio" name="vis" checked={f.visibility === k} onChange={() => setF({ ...f, visibility: k })} /> {l}</label>
        ))}
      </div>
      <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Feltöltés…" : "Feltöltés"}</button>
      <Msg msg={msg} />
    </form>
  );
}

function AssignTask({ task, onClose }) {
  const [students, setStudents] = useState([]);
  const [picked, setPicked] = useState([]);
  const [due, setDue] = useState("");
  const [msg, setMsg] = useState(null);
  useEffect(() => { supabase.from("pm_profiles").select("id,full_name").eq("role", "student").order("full_name").then(({ data }) => setStudents(data ?? [])); }, []);
  const submit = async (e) => {
    e.preventDefault();
    if (!picked.length) return setMsg({ type: "err", text: "Válassz legalább egy diákot." });
    const { error } = await supabase.from("pm_assignments").insert(picked.map((sid) => ({
      student_id: sid, title: task.title, kind: "task", task_id: task.id, instructions: task.content, file_path: task.file_path, due_at: due || null,
    })));
    error ? setMsg({ type: "err", text: error.message }) : setMsg({ type: "ok", text: `Kiosztva ${picked.length} diáknak.` });
  };
  return (
    <Modal title={`Kiosztás: ${task.title}`} onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <div>{students.map((s) => (
          <label key={s.id} className="radio"><input type="checkbox" checked={picked.includes(s.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id))} /> {s.full_name}</label>
        ))}</div>
        <div><label htmlFor="as-due">Határidő</label><input id="as-due" type="date" className="input" value={due} onChange={(e) => setDue(e.target.value)} /></div>
        <button className="btn btn-primary btn-block">Kiosztom</button>
        <Msg msg={msg} />
      </form>
    </Modal>
  );
}
