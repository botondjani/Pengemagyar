import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/auth";
import { Logo } from "../../components/SiteChrome";
import { Msg } from "../../components/ui";

export default function Login() {
  const { profile, session } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  if (profile) return <Navigate to={profile.role === "teacher" ? "/tanar" : "/diak"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setMsg({ type: "err", text: "Hibás e-mail-cím vagy jelszó." });
  };

  return (
    <div className="auth-wrap">
      <Logo />
      <div className="card auth-card">
        <h1 style={{ fontSize: 36 }}>Szia, újra itt!</h1>
        <p className="muted">Lépj be a diákfiókodba az órák anyagaiért és a gyakorláshoz.</p>
        {session && !profile ? (
          <div className="stack">
            <Msg msg={{ type: "err", text: "Ehhez a fiókhoz nem tartozik PengeMagyar-hozzáférés." }} />
            <button className="btn btn-secondary btn-block" onClick={() => supabase.auth.signOut()}>Kijelentkezés</button>
          </div>
        ) : (
          <form onSubmit={submit} className="stack">
            <div><label htmlFor="email">E-mail</label><input id="email" type="email" className="input" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><label htmlFor="pw">Jelszó</label><input id="pw" type="password" className="input" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Belépés…" : "Belépés"}</button>
            <Msg msg={msg} />
            <div style={{ textAlign: "center" }}>
              <button type="button" className="link-btn small" onClick={() => setForgot(!forgot)}>Elfelejtettem a jelszavam</button>
              {forgot && <p className="small muted" style={{ marginTop: 8 }}>Írj Panninak, és új jelszót küld neked.</p>}
            </div>
          </form>
        )}
        <div className="msg msg-info" style={{ marginTop: 20 }}>
          <strong>Még nincs fiókod?</strong> Fiókot nem lehet regisztrálni: a felkészítés indulásakor Panni küldi el e-mailben.{" "}
          <Link to="/#maganora">Próbaórát kérek</Link>
        </div>
      </div>
    </div>
  );
}
