import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { fmtDateTime, fmtLesson } from "../../lib/util";
import { Loading } from "../../components/ui";

export default function Overview() {
  const [d, setD] = useState(null);
  useEffect(() => {
    Promise.all([
      supabase.from("pm_assignments").select("id,title,submitted_at,pm_profiles(full_name)").eq("status", "submitted").order("submitted_at"),
      supabase.from("pm_profiles").select("id,full_name,next_lesson_at,next_lesson_note").eq("role", "student").order("next_lesson_at", { nullsFirst: false }),
      supabase.from("pm_leads").select("id,name,goal,created_at").eq("handled", false).order("created_at", { ascending: false }).limit(5),
    ]).then(([s, p, l]) => setD({ subs: s.data ?? [], students: p.data ?? [], leads: l.data ?? [] }));
  }, []);
  if (!d) return <Loading />;
  const upcoming = d.students.filter((s) => s.next_lesson_at && new Date(s.next_lesson_at) > Date.now() - 3600000);
  return (
    <>
      <div className="main-head"><div><div className="small muted">Tanári felület</div><h1>Szia, Panni!</h1></div></div>
      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        <Stat n={d.subs.length} label="beadás vár ellenőrzésre" to="/tanar/beadasok" />
        <Stat n={d.students.length} label="aktív diák" to="/tanar/diakok" />
        <Stat n={upcoming.length} label="kitűzött óra" to="/tanar/diakok" />
        <Stat n={d.leads.length} label="új érdeklődő" to="/tanar/erdeklodok" />
      </div>
      <div className="grid grid-2">
        <div className="card">
          <div className="card-title">Ellenőrzésre vár</div>
          {d.subs.length === 0 && <div className="empty">Minden beadást átnéztél. 🎉</div>}
          {d.subs.slice(0, 6).map((a) => (
            <div key={a.id} className="list-row">
              <div><div className="t">{a.title}</div><div className="s">{a.pm_profiles.full_name} · {fmtDateTime(a.submitted_at)}</div></div>
              <Link className="btn btn-primary btn-sm" to={`/tanar/ellenorzes/${a.id}`}>Ellenőrzés</Link>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-title">Következő órák</div>
          {upcoming.length === 0 && <div className="empty">Nincs kitűzött óra. A diák adatlapján tudod beállítani.</div>}
          {upcoming.map((s) => (
            <div key={s.id} className="list-row">
              <div><div className="t">{s.full_name}</div><div className="s">{s.next_lesson_note}</div></div>
              <span className="badge">{fmtLesson(s.next_lesson_at)}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Stat({ n, label, to }) {
  return (
    <Link to={to} className="card card-flat" style={{ textDecoration: "none" }}>
      <div style={{ font: "700 34px var(--serif)", color: "var(--ink)" }}>{n}</div>
      <div className="small muted">{label}</div>
    </Link>
  );
}
