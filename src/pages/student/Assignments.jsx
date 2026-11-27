import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { KIND, relDay } from "../../lib/util";
import { Loading, StatusBadge } from "../../components/ui";
import NewEssay from "./NewEssay";

export default function Assignments() {
  const { profile } = useAuth();
  const [rows, setRows] = useState(null);
  const [newEssay, setNewEssay] = useState(false);
  useEffect(() => {
    supabase.from("pm_assignments").select("id,title,kind,status,due_at,score,submitted_at").eq("student_id", profile.id)
      .order("created_at", { ascending: false }).then(({ data }) => setRows(data ?? []));
  }, [profile.id]);
  if (!rows) return <Loading />;
  const open = rows.filter((r) => r.status === "assigned" || r.status === "needs_revision");
  const done = rows.filter((r) => !open.includes(r));
  const List = ({ items }) => items.length === 0 ? <div className="empty">Nincs ilyen feladat.</div> : items.map((a) => (
    <div key={a.id} className="list-row">
      <div>
        <Link className="t" to={`/diak/feladat/${a.id}`} style={{ textDecoration: "none" }}>{a.title}</Link>
        <div className="s">{KIND[a.kind].replace(" (esszéedzővel)", "")}{a.due_at && ` · határidő: ${relDay(a.due_at)}`}{a.score && ` · ${a.score} pont`}</div>
      </div>
      <div className="actions"><StatusBadge status={a.status} /><Link className="btn btn-secondary btn-sm" to={`/diak/feladat/${a.id}`}>Megnyitás</Link></div>
    </div>
  ));
  return (
    <>
      <div className="main-head"><h1>Feladataim</h1><button className="btn btn-primary" onClick={() => setNewEssay(true)}>Új esszé</button></div>
      <div className="stack" style={{ "--gap": "20px" }}>
        <div className="card"><div className="card-title">Teendők</div><List items={open} /></div>
        <div className="card"><div className="card-title">Beadott és ellenőrzött</div><List items={done} /></div>
      </div>
      {newEssay && <NewEssay onClose={() => setNewEssay(false)} />}
    </>
  );
}
