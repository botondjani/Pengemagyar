import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { KIND, fmtDateTime } from "../../lib/util";
import { Loading } from "../../components/ui";

export default function Submissions() {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    supabase.from("pm_assignments").select("id,title,kind,submitted_at,ai_feedback,pm_profiles(full_name)").eq("status", "submitted")
      .order("submitted_at").then(({ data }) => setRows(data ?? []));
  }, []);
  if (!rows) return <Loading />;
  return (
    <>
      <div className="main-head"><div><h1>Beadások</h1><p className="muted" style={{ margin: "6px 0 0" }}>A legrégebbi beadás van legfelül.</p></div></div>
      <div className="card">
        {rows.length === 0 && <div className="empty">Minden beadást átnéztél. 🎉</div>}
        {rows.map((a) => (
          <div key={a.id} className="list-row">
            <div><div className="t">{a.title}</div><div className="s">{a.pm_profiles.full_name} · {KIND[a.kind].replace(" (esszéedzővel)", "")} · {fmtDateTime(a.submitted_at)}{a.ai_feedback ? " · esszéedző-visszajelzés kész" : ""}</div></div>
            <Link className="btn btn-primary btn-sm" to={`/tanar/ellenorzes/${a.id}`}>Ellenőrzés</Link>
          </div>
        ))}
      </div>
    </>
  );
}
