import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { Loading } from "../../components/ui";
import { Material } from "./Overview";

export default function Materials() {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    supabase.from("pm_materials").select("*").order("lesson_date", { ascending: false }).then(({ data }) => setRows(data ?? []));
  }, []);
  if (!rows) return <Loading />;
  return (
    <>
      <div className="main-head"><h1>Óraanyagok</h1></div>
      <div className="card">
        {rows.length === 0 ? <div className="empty">Még nincs feltöltött anyag.</div> : <div className="mat-grid">{rows.map((m) => <Material key={m.id} m={m} />)}</div>}
      </div>
    </>
  );
}
