import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { fmtDateTime } from "../../lib/util";
import { Loading } from "../../components/ui";

export default function Leads() {
  const [rows, setRows] = useState(null);
  const load = () => supabase.from("pm_leads").select("*").order("created_at", { ascending: false }).then(({ data }) => setRows(data ?? []));
  useEffect(() => { load(); }, []);
  if (!rows) return <Loading />;
  const toggle = async (l) => { await supabase.from("pm_leads").update({ handled: !l.handled }).eq("id", l.id); load(); };
  return (
    <>
      <div className="main-head"><div><h1>Érdeklődők</h1><p className="muted" style={{ margin: "6px 0 0" }}>A főoldali „Érdeklődöm” űrlapról érkeztek.</p></div></div>
      <div className="card">
        {rows.length === 0 ? <div className="empty">Még nem érkezett érdeklődés.</div> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Név</th><th>E-mail</th><th>Cél</th><th>Üzenet</th><th>Érkezett</th><th></th></tr></thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id} style={{ opacity: l.handled ? 0.55 : 1 }}>
                    <td><strong>{l.name}</strong></td>
                    <td><a href={`mailto:${l.email}`}>{l.email}</a></td>
                    <td>{l.goal}</td>
                    <td className="small">{l.message}</td>
                    <td className="small muted" style={{ whiteSpace: "nowrap" }}>{fmtDateTime(l.created_at)}</td>
                    <td><button className="btn btn-secondary btn-sm" onClick={() => toggle(l)}>{l.handled ? "Visszaállítás" : "Kész"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
