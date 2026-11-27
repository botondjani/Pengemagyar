import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase, openFile } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { fmtLesson, fmtShort, relDay } from "../../lib/util";
import { Loading } from "../../components/ui";
import NewEssay from "./NewEssay";

const ESSAY_BADGE = {
  accepted: ["Panni átnézte", ""],
  needs_revision: ["Panni átnézte", ""],
  submitted: ["Panninál", "badge-soft"],
};

export default function Overview() {
  const { profile } = useAuth();
  const [data, setData] = useState(null);
  const [newEssay, setNewEssay] = useState(false);

  useEffect(() => {
    Promise.all([
      supabase.from("pm_assignments").select("id,title,kind,status,due_at,ai_feedback,reviewed_at").eq("student_id", profile.id).order("created_at", { ascending: false }),
      supabase.from("pm_materials").select("*").order("lesson_date", { ascending: false }).limit(3),
    ]).then(([a, m]) => setData({ assignments: a.data ?? [], materials: m.data ?? [] }));
  }, [profile.id]);

  if (!data) return <Loading />;
  const first = profile.full_name.split(" ").slice(-1)[0];
  const weekly = data.assignments.filter((a) => a.status !== "accepted" || (a.reviewed_at && Date.now() - new Date(a.reviewed_at) < 7 * 86400000)).slice(0, 5);
  const essays = data.assignments.filter((a) => a.kind === "essay" && (a.status !== "assigned" || a.ai_feedback)).slice(0, 4);

  return (
    <>
      <div className="main-head">
        <div>
          <div className="small muted">{[profile.grade, profile.track].filter(Boolean).join(" · ")}</div>
          <h1>Szia, {first}!</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setNewEssay(true)}>Új esszé beküldése</button>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="tiny" style={{ color: "var(--blue)", fontWeight: 600 }}>Következő óra</div>
          {profile.next_lesson_at && new Date(profile.next_lesson_at) > Date.now() - 3600000 ? (
            <>
              <h3 style={{ fontFamily: "var(--sans)", fontSize: 24, margin: "8px 0" }}>{fmtLesson(profile.next_lesson_at)}</h3>
              {profile.next_lesson_note && <p>{profile.next_lesson_note}</p>}
              {profile.lesson_link && <a className="btn btn-secondary btn-sm" href={profile.lesson_link} target="_blank" rel="noreferrer">Csatlakozás (online)</a>}
            </>
          ) : <p className="muted" style={{ marginTop: 8 }}>Még nincs kitűzve a következő óra.</p>}
        </div>
        <div className="card card-note message-card">
          <div className="tiny" style={{ color: "#6a5300", fontWeight: 600, marginBottom: 8 }}>Panni üzenete</div>
          {profile.teacher_message ? (
            <>
              <blockquote>„{profile.teacher_message}”</blockquote>
              <div className="tiny" style={{ color: "#6a5300", marginTop: 10 }}>{relDay(profile.teacher_message_at)}</div>
            </>
          ) : <p className="muted">Itt jelennek meg Panni üzenetei.</p>}
        </div>

        <div className="card">
          <div className="card-title">Heti feladatok</div>
          {weekly.length === 0 && <div className="empty">Most nincs nyitott feladatod. 🎉</div>}
          {weekly.map((a) => (
            <Link key={a.id} to={`/diak/feladat/${a.id}`} className={`check${a.status === "accepted" || a.status === "submitted" ? " done" : ""}`}>
              <span className="box" />
              <span className="label-t">{a.title}{a.due_at && a.status === "assigned" && <span className="tiny muted"> · határidő: {relDay(a.due_at)}</span>}{a.status === "needs_revision" && <span className="badge badge-marker" style={{ marginLeft: 8 }}>Javítandó</span>}</span>
            </Link>
          ))}
        </div>
        <div className="card">
          <div className="card-title">Esszéim</div>
          {essays.length === 0 && <div className="empty">Még nincs esszéd. Írd meg az elsőt az esszéedzővel!</div>}
          {essays.map((a) => {
            const [label, cls] = ESSAY_BADGE[a.status] ?? ["Gyors visszajelzés kész", "badge-soft"];
            return (
              <div key={a.id} className="list-row">
                <Link to={`/diak/feladat/${a.id}`} style={{ color: "var(--ink)", textDecoration: "none" }}>{a.title}</Link>
                <span className={`badge ${cls}`}>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <div className="row between"><div className="card-title" style={{ margin: 0 }}>Óraanyagok</div><Link to="/diak/anyagok" className="small">Mind →</Link></div>
        {data.materials.length === 0 ? <div className="empty" style={{ marginTop: 14 }}>Még nincs feltöltött anyag.</div> : (
          <div className="mat-grid" style={{ marginTop: 14 }}>
            {data.materials.map((m) => <Material key={m.id} m={m} />)}
          </div>
        )}
      </div>
      {newEssay && <NewEssay onClose={() => setNewEssay(false)} />}
    </>
  );
}

export function Material({ m }) {
  const meta = `${m.lesson_date ? fmtShort(m.lesson_date) + " óra · " : ""}${m.kind}`;
  if (m.url) return <a className="mat" href={m.url} target="_blank" rel="noreferrer"><div className="k">{meta}</div><div className="n">{m.title}</div></a>;
  if (m.file_path) return <button className="mat" style={{ textAlign: "left", font: "inherit", cursor: "pointer" }} onClick={() => openFile(m.file_path)}><div className="k">{meta}</div><div className="n">{m.title}</div></button>;
  return <div className="mat"><div className="k">{meta}</div><div className="n">{m.title}</div></div>;
}
