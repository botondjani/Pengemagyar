import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { PublicLayout } from "../../components/SiteChrome";

// Panni ellenőrzésére vár: az eredeti oldalon ezek képek voltak, általános tananyag alapján készültek.
const PERIODS = [
  ["i. e. 8. sz. – i. sz. 5. sz.", "Ókor", "Görög és római irodalom · Homérosz, Szapphó, Vergilius, Horatius"],
  ["5–15. század", "Középkor", "Legendák, himnuszok · Halotti beszéd, Ómagyar Mária-siralom"],
  ["14–16. század", "Reneszánsz", "Petrarca, Shakespeare · Janus Pannonius, Balassi Bálint"],
  ["17. század", "Barokk", "Zrínyi Miklós, Pázmány Péter"],
  ["18. század", "Felvilágosodás", "Klasszicizmus, szentimentalizmus · Csokonai, Kazinczy, Berzsenyi"],
  ["19. század első fele", "Romantika", "Kölcsey, Vörösmarty, Petőfi, Arany"],
  ["19. század második fele", "Realizmus", "Balzac, Tolsztoj · Mikszáth Kálmán"],
  ["19–20. század fordulója", "Szimbolizmus, impresszionizmus", "Baudelaire, Verlaine · Ady Endre"],
  ["20. század eleje", "Nyugat, avantgárd", "Babits, Kosztolányi, Juhász Gyula, Móricz · Kassák Lajos"],
  ["Két világháború között", "Késő modernség", "József Attila, Radnóti Miklós, Szabó Lőrinc"],
  ["20. század második fele", "Posztmodern", "Esterházy Péter"],
];

const CLASSES = [
  ["Alapszófajok", "Önálló fogalmi jelentés, önálló mondatrész.", ["ige", "főnév", "melléknév", "számnév", "határozószó", "névmás"]],
  ["Igenevek", "Átmeneti szófajok: az igéből képzővel jönnek létre.", ["főnévi igenév", "melléknévi igenév", "határozói igenév"]],
  ["Viszonyszók", "Nyelvtani kapcsolatot, árnyalatot fejeznek ki.", ["névelő", "névutó", "kötőszó", "segédige", "igekötő", "módosítószó"]],
  ["Mondatszók", "Önmagukban is mondatértékűek.", ["indulatszó", "felelőszó"]],
];

export default function Systems() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [hash]);

  return (
    <PublicLayout topics={false}>
      <section className="section" id="korszakok" style={{ scrollMarginTop: 72 }}>
        <div className="wrap">
          <div className="tiny" style={{ color: "var(--blue)", fontWeight: 600 }}>Irodalom · rendszerező</div>
          <h1 style={{ fontSize: "clamp(30px,5vw,44px)", marginTop: 8 }}>Irodalmi korszakolás</h1>
          <p className="lead">A korszakok közötti összefüggések átlátása segít, hogy egy-egy művet a helyén lássunk.</p>
          <div className="timeline-line" />
          <ol className="periods" style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {PERIODS.map(([when, name, who], i) => (
              <li key={name} className="card card-flat period" style={{ borderTopColor: i < 4 ? "var(--ink)" : i < 8 ? "var(--blue)" : "#8fb3ee" }}>
                <div className="when">{when}</div>
                <h3>{name}</h3>
                <div className="small muted">{who}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section section-sky" id="szofajok" style={{ scrollMarginTop: 72 }}>
        <div className="wrap">
          <div className="tiny" style={{ color: "var(--blue)", fontWeight: 600 }}>Nyelvtan · rendszerező</div>
          <h2 style={{ marginTop: 8 }}>Szófaji rendszer</h2>
          <p className="lead">A szavak csoportjai jelentésük, alakíthatóságuk és mondatbeli szerepük alapján.</p>
          <div className="wordclass-root" style={{ marginTop: 28 }}><span>Szófajok</span></div>
          <div className="grid grid-4">
            {CLASSES.map(([name, desc, items]) => (
              <div key={name} className="card card-flat wc-box">
                <h3 style={{ fontFamily: "var(--sans)", fontSize: 17 }}>{name}</h3>
                <div className="small muted">{desc}</div>
                <div className="chips">
                  {items.map((w) => <Link key={w} className="chip" to={`/fogalomtar?q=${encodeURIComponent(w)}`}>{w}</Link>)}
                </div>
              </div>
            ))}
          </div>
          <div className="card card-flat" style={{ marginTop: 28, borderStyle: "dashed", background: "transparent", boxShadow: "none" }}>
            <div className="row between">
              <div>
                <strong style={{ color: "var(--ink)" }}>Összefoglaló áttekintés a hangtantól a szövegtanig</strong>
                <div className="small muted">Hangtan → alaktan → szófajtan → mondattan → szövegtan, egy oldalon.</div>
              </div>
              <span className="badge badge-soft">Készül</span>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
