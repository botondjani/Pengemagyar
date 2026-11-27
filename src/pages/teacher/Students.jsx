import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { callFunction, supabase, uploadFile } from "../../lib/supabase";
import { KIND, dative, firstName, fmtDateTime, fmtShort, relDay } from "../../lib/util";
import { FilePick, Loading, Modal, Msg, StatusBadge } from "../../components/ui";

const toLocalInput = (d) => (d ? new Date(new Date(d).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export default function Students() {
  const { id } = useParams();
  const nav = useNavigate();
  const [students, setStudents] = useState(null);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);

  const load = () => supabase.from("pm_profiles").select("*").eq("role", "student").order("full_name")
    .then(({ data }) => setStudents(data ?? []));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!id && students?.length && window.innerWidth > 900) nav(`/tanar/diakok/${students[0].id}`, { replace: true });
  }, [id, students]);

  if (!students) return <Loading />;
  const shown = students.filter((s) => s.full_name.toLowerCase().includes(q.toLowerCase()));
  const current = students.find((s) => s.id === id);

  return (
    <div className="split">
      <div>
        <label htmlFor="s-q">Diák keresése</label>
        <input id="s-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} />
        <div className="student-list">
          {shown.map((s) => (
            <button key={s.id} aria-pressed={s.id === id} onClick={() => nav(`/tanar/diakok/${s.id}`)}>
              <div className="n">{s.full_name}</div>
              <div className="s">{[s.grade, s.track].filter(Boolean).join(" · ")}</div>
            </button>
          ))}
          <button className="btn dashed" onClick={() => setCreating(true)}>+ Új diák fiókja</button>
        </div>
      </div>
      <div>
        {current ? <StudentDetail key={current.id} s={current} onChange={load} /> : <div className="empty">Válassz diákot a listából.</div>}
      </div>
      {creating && <NewStudent onClose={() => setCreating(false)} onDone={(sid) => { load(); nav(`/tanar/diakok/${sid}`); }} />}
    </div>
  );
}

function NewStudent({ onClose, onDone }) {
  const [f, setF] = useState({ full_name: "", email: "", grade: "", track: "" });
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try { setRes(await callFunction("pm-admin", { action: "create_student", ...f })); }
    catch (err) { setMsg({ type: "err", text: err.message }); }
    setBusy(false);
  };
  if (res) {
    return (
      <Modal title="Elkészült a fiók" onClose={() => { onDone(res.id); onClose(); }}>
        <p>Küldd el ezeket a belépési adatokat a diáknak. A jelszót később nem látod újra, de bármikor generálhatsz újat.</p>
        <div className="instruction" style={{ fontFamily: "ui-monospace, monospace" }}>E-mail: {res.email}<br />Jelszó: {res.password}</div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={() => navigator.clipboard?.writeText(`PengeMagyar belépés\n${location.origin}${location.pathname}#/belepes\nE-mail: ${res.email}\nJelszó: ${res.password}`)}>Másolás vágólapra</button>
      </Modal>
    );
  }
  return (
    <Modal title="Új diák fiókja" onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <div><label htmlFor="n-name">Név</label><input id="n-name" className="input" required value={f.full_name} onChange={set("full_name")} /></div>
        <div><label htmlFor="n-email">E-mail</label><input id="n-email" type="email" className="input" required value={f.email} onChange={set("email")} /></div>
        <div className="form-grid">
          <div><label htmlFor="n-grade">Évfolyam</label><input id="n-grade" className="input" placeholder="12. o." value={f.grade} onChange={set("grade")} /></div>
          <div><label htmlFor="n-track">Cél</label><input id="n-track" className="input" placeholder="középszintű érettségi" value={f.track} onChange={set("track")} /></div>
        </div>
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Létrehozás…" : "Fiók létrehozása"}</button>
        <Msg msg={msg} />
      </form>
    </Modal>
  );
}

function StudentDetail({ s, onChange }) {
  const [list, setList] = useState(null);
  const [mats, setMats] = useState([]);
  const [edit, setEdit] = useState(false);
  const [pw, setPw] = useState(null);
  const first = firstName(s.full_name);

  const load = () => {
    supabase.from("pm_assignments").select("id,title,kind,status,due_at,submitted_at,reviewed_at,score,ai_feedback").eq("student_id", s.id)
      .order("created_at", { ascending: false }).then(({ data }) => setList(data ?? []));
    supabase.from("pm_materials").select("*").eq("student_id", s.id).order("lesson_date", { ascending: false }).then(({ data }) => setMats(data ?? []));
  };
  useEffect(load, [s.id]);

  const resetPw = async () => {
    if (!confirm(`Új jelszót generálsz ${s.full_name} számára? A régi nem fog működni.`)) return;
    try { setPw((await callFunction("pm-admin", { action: "reset_password", user_id: s.id })).password); }
    catch (e) { alert(e.message); }
  };

  return (
    <div className="stack" style={{ "--gap": "20px" }}>
      <div className="row between" style={{ alignItems: "flex-end" }}>
        <div>
          <div className="small muted">{[s.grade, s.track].filter(Boolean).join(" · ")}</div>
          <h1 style={{ fontSize: "clamp(28px,4vw,38px)", margin: 0 }}>{s.full_name}</h1>
        </div>
        <div className="row">
          <button className="btn btn-secondary btn-sm" onClick={() => setEdit(true)}>Óra és üzenet</button>
          <button className="btn btn-ghost btn-sm" onClick={resetPw}>Új jelszó</button>
        </div>
      </div>
      {pw && <div className="msg msg-ok">Új jelszó: <strong style={{ fontFamily: "ui-monospace, monospace" }}>{pw}</strong> – küldd el a diáknak.</div>}

      <div className="grid grid-2">
        <div className="card card-flat">
          <div className="tiny" style={{ color: "var(--blue)", fontWeight: 600 }}>Következő óra</div>
          <div style={{ fontWeight: 600, color: "var(--ink)", marginTop: 4 }}>{s.next_lesson_at ? fmtDateTime(s.next_lesson_at) : "Nincs kitűzve"}</div>
          {s.next_lesson_note && <div className="small muted">{s.next_lesson_note}</div>}
        </div>
        <div className="card card-flat card-note">
          <div className="tiny" style={{ color: "#6a5300", fontWeight: 600 }}>Üzeneted {dative(first)}</div>
          <div className="small" style={{ marginTop: 4 }}>{s.teacher_message || <span className="muted">Nincs üzenet.</span>}</div>
        </div>
      </div>

      <NewAssignment s={s} onDone={load} />

      <div className="card">
        <div className="card-title">{first} házi feladatai</div>
        {list === null && <p className="muted">Betöltés…</p>}
        {list?.length === 0 && <div className="empty">Még nincs kiosztott feladat.</div>}
        {list?.map((a) => (
          <div key={a.id} className="list-row">
            <div>
              <div className="t">{a.title}</div>
              <div className="s">
                {a.status === "submitted" && `Beadva: ${fmtDateTime(a.submitted_at)}${a.ai_feedback ? " · esszéedző-visszajelzés kész" : ""}`}
                {a.status === "assigned" && (a.due_at ? `Határidő: ${relDay(a.due_at)}` : KIND[a.kind])}
                {a.status === "needs_revision" && `Visszaküldve javításra${a.due_at ? ` · új határidő: ${relDay(a.due_at)}` : ""}`}
                {a.status === "accepted" && `Ellenőrizve: ${fmtShort(a.reviewed_at)}${a.score ? ` · ${a.score} pont` : ""}`}
              </div>
            </div>
            <div className="actions">
              <StatusBadge status={a.status} />
              {a.status === "submitted" ? <Link className="btn btn-primary btn-sm" to={`/tanar/ellenorzes/${a.id}`}>Ellenőrzés</Link>
                : <Link className="btn btn-ghost btn-sm" to={`/tanar/ellenorzes/${a.id}`}>Megnyitás</Link>}
            </div>
          </div>
        ))}
      </div>

      <MaterialsCard s={s} mats={mats} onDone={load} />
      {edit && <EditLesson s={s} onClose={() => setEdit(false)} onDone={() => { setEdit(false); onChange(); }} />}
    </div>
  );
}

function NewAssignment({ s, onDone }) {
  const blank = { title: "", kind: "essay", due_at: "", instructions: "", task_id: null };
  const [f, setF] = useState(blank);
  const [file, setFile] = useState(null);
  const [bank, setBank] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const first = firstName(s.full_name);

  const openBank = () => supabase.from("pm_tasks").select("*").order("created_at", { ascending: false }).then(({ data }) => setBank(data ?? []));
  const pick = (t) => {
    setF({ ...f, title: t.title, kind: "task", instructions: t.content ?? "", task_id: t.id, file_path: t.file_path });
    setBank(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const path = file ? await uploadFile(`assignments/${s.id}`, file) : f.file_path ?? null;
      const { error } = await supabase.from("pm_assignments").insert({
        student_id: s.id, title: f.title, kind: f.kind, instructions: f.instructions || null,
        due_at: f.due_at || null, task_id: f.task_id, file_path: path,
      });
      if (error) throw error;
      setF(blank); setFile(null);
      setMsg({ type: "ok", text: `Kiosztva ${dative(first)}.` });
      onDone();
    } catch (err) { setMsg({ type: "err", text: err.message }); }
    setBusy(false);
  };

  return (
    <form className="card" onSubmit={submit}>
      <div className="card-title">Új házi feladat {dative(first)}</div>
      <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))" }}>
        <div style={{ gridColumn: "span 2" }}><label htmlFor="a-title">Cím</label><input id="a-title" className="input" required value={f.title} onChange={set("title")} placeholder="pl. Érvelő esszé: 2. vázlat" /></div>
        <div><label htmlFor="a-kind">Típus</label>
          <select id="a-kind" className="select" value={f.kind} onChange={set("kind")}>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        <div><label htmlFor="a-due">Határidő</label><input id="a-due" type="date" className="input" value={f.due_at} onChange={set("due_at")} /></div>
      </div>
      <div className="field" style={{ marginTop: 14 }}><label htmlFor="a-ins">Utasítás a diáknak</label><textarea id="a-ins" className="textarea" value={f.instructions} onChange={set("instructions")} /></div>
      <div className="grid grid-2" style={{ marginTop: 14, gap: 12 }}>
        <FilePick label="Fájl feltöltése" hint="PDF, Word, kép" file={file} onChange={setFile} />
        <button type="button" className="dropzone" style={{ background: "#fff", borderStyle: "solid", borderColor: "var(--line)" }} onClick={openBank}>
          <strong>{f.task_id ? "Feladatbankból kiválasztva ✓" : "Választás a feladatbankból"}</strong><span className="tiny muted">már feltöltött gyakorlók</span>
        </button>
      </div>
      <div className="row between" style={{ marginTop: 16 }}>
        <Msg msg={msg} />
        <button className="btn btn-primary" style={{ marginLeft: "auto" }} disabled={busy}>{busy ? "Kiosztás…" : "Kiosztom"}</button>
      </div>
      {bank && (
        <Modal title="Feladatbank" onClose={() => setBank(null)}>
          {bank.length === 0 && <div className="empty">A feladatbank üres.</div>}
          {bank.map((t) => (
            <div key={t.id} className="list-row">
              <div><div className="t">{t.title}</div><div className="s">{t.topic} · {t.level}</div></div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => pick(t)}>Kiválaszt</button>
            </div>
          ))}
        </Modal>
      )}
    </form>
  );
}

function EditLesson({ s, onClose, onDone }) {
  const [f, setF] = useState({
    next_lesson_at: toLocalInput(s.next_lesson_at), next_lesson_note: s.next_lesson_note ?? "",
    lesson_link: s.lesson_link ?? "", teacher_message: s.teacher_message ?? "",
  });
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const patch = {
      next_lesson_at: f.next_lesson_at ? new Date(f.next_lesson_at).toISOString() : null,
      next_lesson_note: f.next_lesson_note || null, lesson_link: f.lesson_link || null,
      teacher_message: f.teacher_message || null,
    };
    if ((f.teacher_message || null) !== s.teacher_message) patch.teacher_message_at = new Date().toISOString();
    const { error } = await supabase.from("pm_profiles").update(patch).eq("id", s.id);
    error ? setMsg({ type: "err", text: error.message }) : onDone();
  };
  return (
    <Modal title={`${s.full_name} – óra és üzenet`} onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <div><label htmlFor="l-at">Következő óra</label><input id="l-at" type="datetime-local" className="input" value={f.next_lesson_at} onChange={set("next_lesson_at")} /></div>
        <div><label htmlFor="l-note">Mivel készüljön?</label><input id="l-note" className="input" value={f.next_lesson_note} onChange={set("next_lesson_note")} /></div>
        <div><label htmlFor="l-link">Online óra linkje</label><input id="l-link" type="url" className="input" placeholder="https://meet.google.com/…" value={f.lesson_link} onChange={set("lesson_link")} /></div>
        <div><label htmlFor="l-msg">Üzenet a diáknak</label><textarea id="l-msg" className="textarea" value={f.teacher_message} onChange={set("teacher_message")} /></div>
        <button className="btn btn-primary btn-block">Mentés</button>
        <Msg msg={msg} />
      </form>
    </Modal>
  );
}

function MaterialsCard({ s, mats, onDone }) {
  const [f, setF] = useState({ title: "", kind: "jegyzet", lesson_date: "", url: "", all: false });
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState(null);
  const [open, setOpen] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    try {
      const path = file ? await uploadFile(`materials/${f.all ? "all" : s.id}`, file) : null;
      const { error } = await supabase.from("pm_materials").insert({
        student_id: f.all ? null : s.id, title: f.title, kind: f.kind, lesson_date: f.lesson_date || null, url: f.url || null, file_path: path,
      });
      if (error) throw error;
      setF({ title: "", kind: "jegyzet", lesson_date: "", url: "", all: false }); setFile(null); setOpen(false); onDone();
    } catch (err) { setMsg({ type: "err", text: err.message }); }
  };
  const del = async (m) => { if (confirm(`Törlöd: ${m.title}?`)) { await supabase.from("pm_materials").delete().eq("id", m.id); onDone(); } };
  return (
    <div className="card">
      <div className="row between"><div className="card-title" style={{ margin: 0 }}>Óraanyagok</div><button className="btn btn-secondary btn-sm" onClick={() => setOpen(true)}>+ Anyag feltöltése</button></div>
      {mats.length === 0 ? <div className="empty" style={{ marginTop: 14 }}>Nincs csak neki szóló anyag.</div> : mats.map((m) => (
        <div key={m.id} className="list-row"><div><div className="t">{m.title}</div><div className="s">{m.kind}{m.lesson_date && ` · ${fmtShort(m.lesson_date)}`}</div></div><button className="btn btn-ghost btn-sm" onClick={() => del(m)}>Törlés</button></div>
      ))}
      {open && (
        <Modal title="Óraanyag feltöltése" onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="stack">
            <div><label htmlFor="m-t">Cím</label><input id="m-t" className="input" required value={f.title} onChange={set("title")} /></div>
            <div className="form-grid">
              <div><label htmlFor="m-k">Típus</label><select id="m-k" className="select" value={f.kind} onChange={set("kind")}><option>jegyzet</option><option>felvétel</option><option>feladatlap</option></select></div>
              <div><label htmlFor="m-d">Óra napja</label><input id="m-d" type="date" className="input" value={f.lesson_date} onChange={set("lesson_date")} /></div>
            </div>
            <div><label htmlFor="m-u">Link (pl. felvétel)</label><input id="m-u" type="url" className="input" placeholder="https://…" value={f.url} onChange={set("url")} /></div>
            <FilePick label="vagy fájl feltöltése" hint="PDF, Word, kép" file={file} onChange={setFile} />
            <label className="radio"><input type="checkbox" checked={f.all} onChange={set("all")} /> Minden diákom lássa</label>
            <button className="btn btn-primary btn-block">Feltöltés</button>
            <Msg msg={msg} />
          </form>
        </Modal>
      )}
    </div>
  );
}
