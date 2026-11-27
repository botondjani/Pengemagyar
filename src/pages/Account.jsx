import { useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { Msg } from "../components/ui";

export default function Account() {
  const { profile, session } = useAuth();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (pw.length < 8) return setMsg({ type: "err", text: "Legalább 8 karakter legyen." });
    if (pw !== pw2) return setMsg({ type: "err", text: "A két jelszó nem egyezik." });
    const { error } = await supabase.auth.updateUser({ password: pw });
    setMsg(error ? { type: "err", text: error.message } : { type: "ok", text: "Az új jelszó elmentve." });
    if (!error) { setPw(""); setPw2(""); }
  };
  return (
    <>
      <div className="main-head"><h1>Fiókom</h1></div>
      <div className="card" style={{ maxWidth: 520 }}>
        <p><strong>{profile.full_name}</strong><br /><span className="muted">{session.user.email}</span></p>
        <form onSubmit={submit} className="stack">
          <div className="card-title" style={{ margin: 0 }}>Jelszó módosítása</div>
          <div><label htmlFor="pw1">Új jelszó</label><input id="pw1" type="password" className="input" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div><label htmlFor="pw2">Új jelszó még egyszer</label><input id="pw2" type="password" className="input" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
          <button className="btn btn-primary">Mentés</button>
          <Msg msg={msg} />
        </form>
      </div>
    </>
  );
}
