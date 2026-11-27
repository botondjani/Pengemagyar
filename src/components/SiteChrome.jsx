import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { IconMenu, IconX } from "./Icons";

export function Logo({ to = "/" }) {
  return <Link to={to} className="logo">Penge<span>Magyar</span></Link>;
}

function SiteMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname, loc.search, loc.hash]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (e.type === "keydown" ? e.key === "Escape" : !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  return (
    <div className="menu" ref={ref}>
      <button className="btn btn-secondary btn-sm menu-btn" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
        {open ? <IconX /> : <IconMenu />} Menü
      </button>
      {open && (
        <nav id="site-menu" className="menu-panel" aria-label="Témák">
          <div className="group">Tanulj</div>
          <NavLink to="/fogalomtar?k=irodalom">Irodalmi fogalmak</NavLink>
          <NavLink to="/fogalomtar?k=nyelvtan">Nyelvtani fogalmak</NavLink>
          <Link to="/rendszerezok#korszakok">Irodalmi korszakok</Link>
          <Link to="/rendszerezok#szofajok">Szófaji rendszer</Link>
          <Link to="/#teszteld">Teszteld magad</Link>
          <div className="sep" />
          <Link to="/#rolam">Rólam</Link>
          <Link to="/#maganora">Magánóra</Link>
        </nav>
      )}
    </div>
  );
}

export function Header() {
  const { profile } = useAuth();
  const home = profile ? (profile.role === "teacher" ? "/tanar" : "/diak") : null;
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Logo />
        <div className="header-actions">
          <SiteMenu />
          {home ? <Link to={home} className="btn btn-ink btn-sm">Fiókom</Link> : <Link to="/belepes" className="btn btn-ink btn-sm">Belépés</Link>}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap row">
        <div><strong style={{ fontFamily: "var(--serif)", color: "var(--ink)" }}>PengeMagyar</strong> · © {new Date().getFullYear()}</div>
        <nav>
          <Link to="/fogalomtar">Fogalomtár</Link>
          <Link to="/rendszerezok">Rendszerezők</Link>
          <Link to="/belepes">Diák belépés</Link>
        </nav>
      </div>
    </footer>
  );
}

export function PublicLayout({ children }) {
  return (<><Header /><main>{children}</main><Footer /></>);
}
