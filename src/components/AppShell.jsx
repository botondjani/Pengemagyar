import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { supabase } from "../lib/supabase";
import { Logo } from "./SiteChrome";
import { IconMenu, IconX } from "./Icons";

export default function AppShell({ role, items, children }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  return (
    <div className="app">
      <div className="mobile-bar">
        <Logo />
        <button onClick={() => setOpen(true)} aria-label="Menü megnyitása"><IconMenu /></button>
      </div>
      <aside className={`sidebar${open ? " open" : ""}`} aria-label="Fő menü">
        <div className="row between" style={{ flexWrap: "nowrap" }}>
          <Logo />
          {open && <button className="navbtn" onClick={() => setOpen(false)} aria-label="Menü bezárása"><IconX /></button>}
        </div>
        <div className="role">{role}</div>
        {items.map((it) => (
          <NavLink key={it.to} to={it.to} end={it.end}>
            {it.label}
            {it.count > 0 && <span className="badge badge-marker">{it.count}</span>}
          </NavLink>
        ))}
        <div className="spacer" />
        <NavLink to="/" end>Nyilvános oldal</NavLink>
        <button className="navbtn logout" onClick={() => supabase.auth.signOut()}>Kijelentkezés</button>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
