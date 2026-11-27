import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import { AuthProvider, useAuth } from "./lib/auth";
import { Loading } from "./components/ui";
import Home from "./pages/public/Home";
import Glossary from "./pages/public/Glossary";
import Systems from "./pages/public/Systems";
import Login from "./pages/public/Login";
const StudentApp = lazy(() => import("./pages/student/StudentApp"));
const TeacherApp = lazy(() => import("./pages/teacher/TeacherApp"));

function Guard({ role, children }) {
  const { loading, profile } = useAuth();
  if (loading) return <Loading />;
  if (!profile) return <Navigate to="/belepes" replace />;
  if (profile.role !== role) return <Navigate to={profile.role === "teacher" ? "/tanar" : "/diak"} replace />;
  return <Suspense fallback={<Loading />}>{children}</Suspense>;
}

// HashRouter mellett a #szakasz hivatkozásokat kézzel görgetjük.
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" }), 50);
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <ScrollManager />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/fogalomtar" element={<Glossary />} />
          <Route path="/rendszerezok" element={<Systems />} />
          <Route path="/belepes" element={<Login />} />
          <Route path="/diak/*" element={<Guard role="student"><StudentApp /></Guard>} />
          <Route path="/tanar/*" element={<Guard role="teacher"><TeacherApp /></Guard>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
