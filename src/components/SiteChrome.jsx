import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../lib/auth";

export function Logo({ to = "/" }) {
  return <Link to={to} className="logo">Penge<span>Magyar</span></Link>;
}

export function Header({ topics = true }) {
  const { profile } = useAuth();
  const home = profile ? (profile.role === "teacher" ? "/tanar" : "/diak") : null;
  return (
    <header className="site-header">
      <div className="wrap bar">
        <Logo />
        <div className="header-actions">
          <Link to="/#maganora" className="btn btn-ghost btn-sm hide-sm">Magánóra</Link>
          {home ? <Link to={home} className="btn btn-ink btn-sm">Fiókom</Link> : <Link to="/belepes" className="btn btn-ink btn-sm">Belépés</Link>}
        </div>
      </div>
      {topics && (
        <div className="topics">
          <nav className="wrap" aria-label="Témák">
            <NavLink to="/fogalomtar?k=irodalom">Irodalmi fogalmak</NavLink>
            <NavLink to="/fogalomtar?k=nyelvtan">Nyelvtani fogalmak</NavLink>
            <NavLink to="/rendszerezok#korszakok">Korszakok</NavLink>
            <NavLink to="/rendszerezok#szofajok">Szófajok</NavLink>
            <Link to="/#teszteld">Teszteld magad</Link>
            <Link to="/#rolam">Rólam</Link>
          </nav>
        </div>
      )}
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

export function PublicLayout({ children, topics }) {
  return (<><Header topics={topics} /><main>{children}</main><Footer /></>);
}
