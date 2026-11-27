import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import AppShell from "../../components/AppShell";
import { supabase } from "../../lib/supabase";
import Overview from "./Overview";
import Students from "./Students";
import Submissions from "./Submissions";
import Review from "./Review";
import TaskBank from "./TaskBank";
import Content from "./Content";
import Leads from "./Leads";
import Account from "../Account";

export default function TeacherApp() {
  const loc = useLocation();
  const [counts, setCounts] = useState({ subs: 0, leads: 0 });
  useEffect(() => {
    Promise.all([
      supabase.from("pm_assignments").select("id", { count: "exact", head: true }).eq("status", "submitted"),
      supabase.from("pm_leads").select("id", { count: "exact", head: true }).eq("handled", false),
    ]).then(([a, l]) => setCounts({ subs: a.count ?? 0, leads: l.count ?? 0 }));
  }, [loc.pathname]);

  const items = [
    { to: "/tanar", label: "Áttekintés", end: true },
    { to: "/tanar/diakok", label: "Diákok" },
    { to: "/tanar/beadasok", label: "Beadások", count: counts.subs },
    { to: "/tanar/feladatbank", label: "Feladatbank" },
    { to: "/tanar/tartalom", label: "Publikus tartalmak" },
    { to: "/tanar/erdeklodok", label: "Érdeklődők", count: counts.leads },
    { to: "/tanar/fiok", label: "Fiókom" },
  ];
  return (
    <AppShell role="Tanári felület" items={items}>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="diakok" element={<Students />} />
        <Route path="diakok/:id" element={<Students />} />
        <Route path="beadasok" element={<Submissions />} />
        <Route path="ellenorzes/:id" element={<Review />} />
        <Route path="feladatbank" element={<TaskBank />} />
        <Route path="tartalom" element={<Content />} />
        <Route path="erdeklodok" element={<Leads />} />
        <Route path="fiok" element={<Account />} />
      </Routes>
    </AppShell>
  );
}
