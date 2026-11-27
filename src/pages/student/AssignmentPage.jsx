import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { callFunction, fileName, openFile, supabase, uploadFile } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { KIND, fmtDateTime, relDay, wordCount } from "../../lib/util";
import { AiFeedback, EssayText, FilePick, Loading, Msg, StatusBadge } from "../../components/ui";

export default function AssignmentPage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const [a, setA] = useState(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = () => supabase.from("pm_assignments").select("*").eq("id", id).single().then(({ data }) => {
    setA(data);
    setText(data?.draft_text ?? data?.submission_text ?? "");
  });
  useEffect(() => { load(); }, [id]);

  if (!a) return <Loading />;
  const editable = a.status === "assigned" || a.status === "needs_revision";
  const isEssay = a.kind === "essay";
  const words = wordCount(text);

  const feedback = async () => {
    setBusy("fb"); setMsg(null);
    try {
      const { feedback } = await callFunction("pm-essay-feedback", { assignment_id: a.id, text });
      setA({ ...a, ai_feedback: feedback, draft_text: text });
    } catch (e) { setMsg({ type: "err", text: e.message }); }
    setBusy(null);
  };

  const saveDraft = async () => {
    setBusy("save");
    const { error } = await supabase.rpc("pm_save_draft", { p_id: a.id, p_text: text });
    setBusy(null);
    setMsg(error ? { type: "err", text: error.message } : { type: "ok", text: "Piszkozat elmentve." });
  };

  const submit = async () => {
    setBusy("submit"); setMsg(null);
    try {
      const path = file ? await uploadFile(`assignments/${profile.id}`, file) : null;
      const { error } = await supabase.rpc("pm_submit", { p_id: a.id, p_text: text, p_file: path });
      if (error) throw error;
      setFile(null);
      await load();
      setMsg({ type: "ok", text: "Elküldve Panninak. A következő órán átbeszélitek." });
    } catch (e) { setMsg({ type: "err", text: e.message }); }
    setBusy(null);
  };

  const reviewed = a.status === "accepted" || a.status === "needs_revision";

  return (
    <>
      <Link to="/diak/feladatok" className="small">← Vissza a feladatokhoz</Link>
      <div className="two-col" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="row between">
            <div className="tiny" style={{ color: "var(--blue)", fontWeight: 600 }}>
              {KIND[a.kind].replace(" (esszéedzővel)", "")}{a.due_at && ` · határidő: ${relDay(a.due_at)}`}
            </div>
            <StatusBadge status={a.status} />
          </div>
          <h1 style={{ fontSize: "clamp(24px,3vw,30px)", margin: "10px 0 14px" }}>{a.title}</h1>
          {a.instructions && <div className="instruction"><strong>Utasítás:</strong> {a.instructions}</div>}
          {a.file_path && <button className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => openFile(a.file_path)}>Melléklet: {fileName(a.file_path)}</button>}

          {editable ? (
            <div style={{ marginTop: 20 }}>
              <label htmlFor="essay">{isEssay ? "A szöveged" : "Megoldás"}</label>
              <textarea id="essay" className={`textarea${isEssay ? " textarea-essay" : ""}`} value={text} onChange={(e) => setText(e.target.value)}
                placeholder={isEssay ? "Kezdd el írni az esszédet…" : "Ide írhatod a megoldást, vagy tölts fel fájlt."} />
              <div className="row between" style={{ marginTop: 14 }}>
                <span className="small muted">{words} szó</span>
                <div className="row">
                  <button className="btn btn-ghost" onClick={saveDraft} disabled={!!busy}>{busy === "save" ? "Mentés…" : "Piszkozat mentése"}</button>
                  {isEssay && <button className="btn btn-primary" onClick={feedback} disabled={!!busy || words < 20}>{busy === "fb" ? <><span className="spinner" /> Elemzés…</> : "Gyors visszajelzést kérek"}</button>}
                </div>
              </div>
              {!isEssay && <div style={{ marginTop: 14 }}><FilePick label="Fájl csatolása" hint="PDF, Word vagy kép" file={file} onChange={setFile} /></div>}
            </div>
          ) : (
            <div style={{ marginTop: 22 }}>
              <div className="tiny muted" style={{ marginBottom: 10 }}>Beadva: {fmtDateTime(a.submitted_at)} · {wordCount(a.submission_text)} szó</div>
              <EssayText text={a.submission_text} comments={a.comments} />
              {a.submission_file_path && <button className="btn btn-secondary btn-sm" style={{ marginTop: 12 }} onClick={() => openFile(a.submission_file_path)}>Beadott fájl: {fileName(a.submission_file_path)}</button>}
            </div>
          )}
          {a.comments?.length > 0 && (
            <div style={{ marginTop: 20, paddingTop: 14, borderTop: "1px solid #e6edf8" }}>
              <div className="small muted" style={{ fontWeight: 600, marginBottom: 6 }}>Panni megjegyzései a szövegben</div>
              {a.comments.map((c, i) => (
                <div key={i} className="row small" style={{ flexWrap: "nowrap", alignItems: "flex-start", margin: "6px 0" }}>
                  <span className={`dot ${c.tone === "good" ? "dot-blue" : "dot-marker"}`} style={{ marginTop: 7 }} />
                  <span><em>„{c.quote}”</em> – {c.note}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="stack sticky-col" style={{ "--gap": "16px" }}>
          {reviewed && (
            <div className="card card-note">
              <div className="row between"><div className="card-title" style={{ margin: 0 }}>Panni értékelése</div>{a.score && <span className="badge badge-marker">{a.score}</span>}</div>
              {a.teacher_message && <p style={{ fontFamily: "var(--serif)", fontSize: 17, marginTop: 12 }}>„{a.teacher_message}”</p>}
              {a.status === "needs_revision" && <p className="small" style={{ margin: 0 }}><strong>Javítsd, és küldd vissza{a.due_at ? ` ${relDay(a.due_at)}` : ""}!</strong></p>}
            </div>
          )}
          {isEssay && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 2 }}>Gyors visszajelzés</div>
              <div className="small muted" style={{ marginBottom: 10 }}>Panni értékelési szempontjai szerint</div>
              {a.ai_feedback ? <AiFeedback fb={a.ai_feedback} /> : (
                <div className="empty">Írd meg a szöveget, és kérj gyors visszajelzést. Javíthatsz, és újra kérheted.</div>
              )}
            </div>
          )}
          {editable && (
            <div className="card card-dark">
              <p className="small" style={{ color: "#dbe6f7" }}>{isEssay ? "Ez gyors, automatikus visszajelzés. A végső értékelést Panni adja, és a következő órán átbeszélitek." : "Ha kész vagy, küldd el Panninak ellenőrzésre."}</p>
              <button className="btn btn-marker btn-block" onClick={submit} disabled={!!busy || (!text.trim() && !file)}>
                {busy === "submit" ? "Küldés…" : "Elküldöm Panninak átnézésre"}
              </button>
            </div>
          )}
          <Msg msg={msg} />
        </div>
      </div>
    </>
  );
}
