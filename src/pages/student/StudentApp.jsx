import { useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import AppShell from "../../components/AppShell";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import Overview from "./Overview";
import Assignments from "./Assignments";
import AssignmentPage from "./AssignmentPage";
import Materials from "./Materials";
import Practice from "./Practice";
import Account from "../Account";

export default function StudentApp() {
  const { profile } = useAuth();
  const [open, setOpen] = useState(0);
  useEffect(() => {
    supabase.from("pm_assignments").select("id", { count: "exact", head: true })
      .eq("student_id", profile.id).in("status", ["assigned", "needs_revision"])
      .then(({ count }) => setOpen(count ?? 0));
  }, [profile.id]);

  const items = [
    { to: "/diak", label: "Áttekintés", end: true },
    { to: "/diak/feladatok", label: "Feladataim", count: open },
    { to: "/diak/anyagok", label: "Óraanyagok" },
    { to: "/diak/gyakorlok", label: "Feladatbank" },
    { to: "/diak/fiok", label: "Fiókom" },
  ];
  return (
    <AppShell role="Diák felület" items={items}>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="feladatok" element={<Assignments />} />
        <Route path="feladat/:id" element={<AssignmentPage />} />
        <Route path="anyagok" element={<Materials />} />
        <Route path="gyakorlok" element={<Practice />} />
        <Route path="fiok" element={<Account />} />
      </Routes>
    </AppShell>
  );
}
