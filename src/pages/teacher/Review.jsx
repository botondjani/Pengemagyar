import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fileName, openFile, supabase } from "../../lib/supabase";
import { KIND, dative, firstName, fmtDateTime, wordCount } from "../../lib/util";
import { AiFeedback, EssayText, Loading, Msg, StatusBadge } from "../../components/ui";

export default function Review() {
  const { id } = useParams();
  const nav = useNavigate();
  const [a, setA] = useState(null);
  const [queue, setQueue] = useState([]);
  const [f, setF] = useState(null);
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState({ text: "", tone: "fix" });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const textRef = useRef();

  useEffect(() => {
    setA(null); setMsg(null); setSel(null);
    supabase.from("pm_assignments").select("*, pm_profiles(id,full_name)").eq("id", id).single().then(({ data }) => {
      setA(data);
      setF({
        result: data.status === "accepted" ? "accepted" : "needs_revision",
        score: data.score ?? "", message: data.teacher_message ?? "", due_at: "", toProfile: true,
        comments: data.comments ?? [],
      });
    });
    supabase.from("pm_assignments").select("id").eq("status", "submitted").order("submitted_at").then(({ data }) => setQueue((data ?? []).map((r) => r.id)));
  }, [id]);

  if (!a || !f) return <Loading />;
  const student = a.pm_profiles;
  const first = firstName(student.full_name);
  const pos = queue.indexOf(a.id);
  const next = queue.find((q) => q !== a.id && queue.indexOf(q) > pos) ?? queue.find((q) => q !== a.id);

  const captureSelection = () => {
    const s = window.getSelection();
    const quote = s?.toString().trim();
    if (quote && textRef.current?.contains(s.anchorNode) && a.submission_text?.includes(quote)) setSel(quote);
  };
  const addComment = () => {
    if (!sel || !note.text.trim()) return;
    setF({ ...f, comments: [...f.comments, { quote: sel, note: note.text.trim(), tone: note.tone }] });
    setSel(null); setNote({ text: "", tone: "fix" });
    window.getSelection()?.removeAllRanges();
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const patch = {
      status: f.result, score: f.score || null, teacher_message: f.message || null,
      comments: f.comments, reviewed_at: new Date().toISOString(),
    };
    if (f.result === "needs_revision" && f.due_at) patch.due_at = f.due_at;
    const { error } = await supabase.from("pm_assignments").update(patch).eq("id", a.id);
    if (!error && f.toProfile && f.message) {
      await supabase.from("pm_profiles").update({ teacher_message: f.message, teacher_message_at: new Date().toISOString() }).eq("id", student.id);
    }
    setBusy(false);
    if (error) return setMsg({ type: "err", text: error.message });
    if (next) nav(`/tanar/ellenorzes/${next}`); else nav(`/tanar/diakok/${student.id}`);
  };

  return (
    <>
      <div className="row between" style={{ marginBottom: 16 }}>
        <Link to={`/tanar/diakok/${student.id}`} className="small">← {student.full_name} feladatai</Link>
        {queue.length > 0 && (
          <span className="small muted">Beadások: {pos >= 0 ? pos + 1 : "–"} / {queue.length}{next && <> · <Link to={`/tanar/ellenorzes/${next}`}>Következő →</Link></>}</span>
        )}
      </div>
      <div className="two-col">
        <div className="card">
          <div className="row between">
            <div className="tiny" style={{ color: "var(--blue)", fontWeight: 600 }}>
              {KIND[a.kind].replace(" (esszéedzővel)", "")} · beadva {fmtDateTime(a.submitted_at)} · {wordCount(a.submission_text)} szó
            </div>
            <StatusBadge status={a.status} />
          </div>
          <h1 style={{ fontSize: "clamp(24px,3vw,30px)", margin: "10px 0 14px" }}>{a.title}</h1>
          {a.instructions && <div className="instruction" style={{ marginBottom: 18 }}><strong>Utasítás:</strong> {a.instructions}</div>}
          <div ref={textRef} onMouseUp={captureSelection} onTouchEnd={captureSelection}>
            <EssayText text={a.submission_text} comments={f.comments} />
          </div>
          {a.submission_file_path && <button className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => openFile(a.submission_file_path)}>Beadott fájl: {fileName(a.submission_file_path)}</button>}

          <div style={{ marginTop: 20, paddingTop: 14, borderTop: "1px solid #e6edf8" }}>
            <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>Megjegyzések a szövegben</div>
            {f.comments.length === 0 && <p className="tiny muted">Jelölj ki egy részt a szövegben, és fűzz hozzá megjegyzést.</p>}
            {f.comments.map((c, i) => (
              <div key={i} className="row small" style={{ flexWrap: "nowrap", alignItems: "flex-start", margin: "6px 0" }}>
                <span className={`dot ${c.tone === "good" ? "dot-blue" : "dot-marker"}`} style={{ marginTop: 7 }} />
                <span style={{ flex: 1 }}><em>„{c.quote}”</em> – {c.note}</span>
                <button className="link-btn tiny" onClick={() => setF({ ...f, comments: f.comments.filter((_, j) => j !== i) })}>törlés</button>
              </div>
            ))}
            {sel ? (
              <div className="instruction stack" style={{ marginTop: 10, "--gap": "10px" }}>
                <div className="small">Kijelölve: <em>„{sel}”</em></div>
                <input className="input" autoFocus placeholder="Megjegyzés…" value={note.text} onChange={(e) => setNote({ ...note, text: e.target.value })} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addComment())} />
                <div className="row">
                  <label className="radio" style={{ minHeight: 32 }}><input type="radio" checked={note.tone === "good"} onChange={() => setNote({ ...note, tone: "good" })} /> Dicséret</label>
                  <label className="radio" style={{ minHeight: 32 }}><input type="radio" checked={note.tone === "fix"} onChange={() => setNote({ ...note, tone: "fix" })} /> Javítandó</label>
                  <span style={{ flex: 1 }} />
                  <button className="btn btn-ghost btn-sm" onClick={() => setSel(null)}>Mégse</button>
                  <button className="btn btn-primary btn-sm" onClick={addComment}>Hozzáadás</button>
                </div>
              </div>
            ) : (
              <button className="btn btn-secondary btn-sm" style={{ marginTop: 10 }} onMouseDown={(e) => e.preventDefault()} onClick={captureSelection}>+ Megjegyzés a kijelölt részhez</button>
            )}
          </div>
        </div>

        <div className="stack sticky-col" style={{ "--gap": "16px" }}>
          {a.ai_feedback && (
            <details className="card card-note card-flat">
              <summary style={{ cursor: "pointer", fontWeight: 600, color: "var(--ink)" }}>Esszéedző gyors visszajelzése (amit {first} már látott)</summary>
              <div style={{ marginTop: 12 }}><AiFeedback fb={a.ai_feedback} /></div>
            </details>
          )}
          <form className="card stack" onSubmit={submit}>
            <div className="card-title" style={{ margin: 0 }}>Panni értékelése</div>
            <div>
              <div className="label">Eredmény</div>
              <label className="radio"><input type="radio" name="res" checked={f.result === "accepted"} onChange={() => setF({ ...f, result: "accepted" })} /> Elfogadva</label>
              <label className="radio"><input type="radio" name="res" checked={f.result === "needs_revision"} onChange={() => setF({ ...f, result: "needs_revision" })} /> Javítandó, visszaküldöm</label>
            </div>
            <div><label htmlFor="r-score">Pontszám <span className="muted" style={{ fontWeight: 400 }}>(nem kötelező)</span></label><input id="r-score" className="input" placeholder="pl. 34/40" value={f.score} onChange={(e) => setF({ ...f, score: e.target.value })} /></div>
            <div><label htmlFor="r-msg">Üzenet {dative(first)}</label><textarea id="r-msg" className="textarea" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></div>
            <label className="radio small"><input type="checkbox" checked={f.toProfile} onChange={(e) => setF({ ...f, toProfile: e.target.checked })} /> Jelenjen meg az áttekintő oldalán is</label>
            {f.result === "needs_revision" && <div><label htmlFor="r-due">Új határidő a javításra</label><input id="r-due" type="date" className="input" value={f.due_at} onChange={(e) => setF({ ...f, due_at: e.target.value })} /></div>}
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Mentés…" : "Értékelés elküldése"}</button>
            <Msg msg={msg} />
          </form>
        </div>
      </div>
    </>
  );
}
