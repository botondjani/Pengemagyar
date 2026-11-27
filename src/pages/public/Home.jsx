import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { PublicLayout } from "../../components/SiteChrome";
import { IconBook, IconT, IconTimeline, IconTree } from "../../components/Icons";
import { Msg } from "../../components/ui";

const POPULAR = ["ars poetica", "eposz", "igenév", "vonzat"];

function weekIndex(n) {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const week = Math.floor((now - start) / (7 * 86400000));
  return (now.getFullYear() * 53 + week) % n;
}

export default function Home() {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [term, setTerm] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [picked, setPicked] = useState(null);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    supabase.from("pm_terms").select("term,definition,related,category").order("id").then(({ data }) => {
      if (data?.length) setTerm(data[weekIndex(data.length)]);
    });
    supabase.from("pm_quiz").select("*").then(({ data }) => {
      if (data?.length) setQuiz(data[Math.floor(Math.random() * data.length)]);
    });
    supabase.from("pm_tasks").select("id,title,topic,level,content").eq("visibility", "public").order("created_at", { ascending: false }).limit(3)
      .then(({ data }) => setTasks(data ?? []));
  }, []);

  const search = (e) => {
    e.preventDefault();
    nav(`/fogalomtar?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <PublicLayout>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Magyar nyelv és irodalom, érthetően</div>
            <h1>Kezdjük az <span className="hl">alapoktól!</span></h1>
            <p className="lead">Fogalmak, rendszerek és gyakorló feladatok, amelyek kapaszkodót adnak a tanuláshoz: dolgozat előtt, felvételire vagy érettségire.</p>
            <form onSubmit={search} role="search" style={{ marginTop: 28 }}>
              <label htmlFor="hero-q">Keress rá egy fogalomra</label>
              <div className="search-row">
                <input id="hero-q" className="input" placeholder="pl. metafora, vonzat…" value={q} onChange={(e) => setQ(e.target.value)} />
                <button className="btn btn-primary">Keresés</button>
              </div>
            </form>
            <div className="row" style={{ marginTop: 14, gap: 8 }}>
              <span className="tiny muted">Népszerű:</span>
              {POPULAR.map((p) => <Link key={p} className="chip" to={`/fogalomtar?q=${encodeURIComponent(p)}`}>{p}</Link>)}
            </div>
          </div>
          <div className="portrait">
            {/* A fotó Panni jóváhagyása után kerül ide: <img className="avatar" src="..." alt="Panni" /> */}
            <div className="avatar" aria-hidden="true">P</div>
            <h3>Szia, Panni vagyok!</h3>
            <div className="small muted">Magyartanár, a PengeMagyar szerzője</div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Tanulj rendszerben</h2>
          <p className="muted" style={{ maxWidth: "52ch" }}>Sokszor éppen az alapokat felejtjük el, mert nem látjuk egyben az egészet. Innen érdemes kezdeni.</p>
          <div className="grid grid-4" style={{ marginTop: 28 }}>
            <Link to="/fogalomtar?k=irodalom" className="card topic-card">
              <span className="ico"><IconBook /></span>
              <h3>Irodalmi fogalmak</h3>
              <span className="small">Műnemek, műfajok, költői képek, verselés.</span>
              <span className="more">Fogalomtár →</span>
            </Link>
            <Link to="/fogalomtar?k=nyelvtan" className="card topic-card">
              <span className="ico"><IconT /></span>
              <h3>Nyelvtani fogalmak</h3>
              <span className="small">Szófajok, mondatrészek, toldalékok, szövegtípusok.</span>
              <span className="more">Fogalomtár →</span>
            </Link>
            <Link to="/rendszerezok#korszakok" className="card card-dark topic-card">
              <span className="ico"><IconTimeline /></span>
              <h3>Irodalmi korszakok</h3>
              <span className="small">Az ókortól a posztmodernig, egy idővonalon.</span>
              <span className="more">Idővonal →</span>
            </Link>
            <Link to="/rendszerezok#szofajok" className="card card-dark topic-card">
              <span className="ico"><IconTree /></span>
              <h3>Szófaji rendszer</h3>
              <span className="small">Alapszófajok, igenevek, viszonyszók egy ábrán.</span>
              <span className="more">Ábra →</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-sky" id="teszteld">
        <div className="wrap grid grid-2">
          <div className="card">
            <span className="badge badge-marker">A hét fogalma</span>
            {term ? (
              <>
                <h2 style={{ marginTop: 14 }}>{term.term}</h2>
                <p>{term.definition}</p>
                {term.related.length > 0 && (
                  <div className="row" style={{ gap: 8 }}>
                    <span className="tiny muted">Kapcsolódó:</span>
                    {term.related.map((r) => <Link key={r} className="chip" to={`/fogalomtar?q=${encodeURIComponent(r)}`}>{r}</Link>)}
                  </div>
                )}
              </>
            ) : <p className="muted" style={{ marginTop: 14 }}>Betöltés…</p>}
          </div>
          <div className="card">
            {quiz ? (
              <>
                <div className="tiny" style={{ color: "var(--blue)", fontWeight: 600 }}>Teszteld magad · {quiz.topic}</div>
                <h3 style={{ marginTop: 10 }}>{quiz.question}</h3>
                <div className="quiz-options">
                  {quiz.options.map((o, i) => {
                    const cls = picked === null ? "" : i === quiz.answer_index ? "right" : i === picked ? "wrong" : "";
                    return <button key={o} className={`quiz-opt ${cls}`} disabled={picked !== null} onClick={() => setPicked(i)}>{o}</button>;
                  })}
                </div>
                {picked === null ? (
                  <p className="tiny muted">Válassz, és megmutatjuk a magyarázatot.</p>
                ) : (
                  <div className="stack" style={{ "--gap": "10px" }}>
                    <p className="small" style={{ margin: 0 }}><strong>{picked === quiz.answer_index ? "Helyes! " : "Nem egészen. "}</strong>{quiz.explanation}</p>
                    <button className="link-btn small" onClick={() => { setPicked(null); supabase.from("pm_quiz").select("*").neq("id", quiz.id).then(({ data }) => data?.length && setQuiz(data[Math.floor(Math.random() * data.length)])); }}>Kérek egy másikat →</button>
                  </div>
                )}
              </>
            ) : <p className="muted">Betöltés…</p>}
          </div>
        </div>
        {tasks.length > 0 && (
          <div className="wrap" style={{ marginTop: 20 }}>
            <div className="card card-flat">
              <div className="card-title">Gyakorló feladatok</div>
              {tasks.map((t) => (
                <details key={t.id} className="list-row" style={{ display: "block" }}>
                  <summary style={{ cursor: "pointer" }}><span className="t">{t.title}</span> <span className="s">· {t.topic} · {t.level}</span></summary>
                  {t.content && <p className="small" style={{ whiteSpace: "pre-wrap", marginTop: 10 }}>{t.content}</p>}
                </details>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="section quotes">
        <div className="wrap grid grid-2" style={{ gap: 40 }}>
          <blockquote>„Nem elég magyar anyanyelvűnek születnünk, tanulnunk kell magyarul a sírig.”<cite>Nagy László</cite></blockquote>
          <blockquote className="it">„Az a tény, hogy anyanyelvem magyar, és magyarul beszélek, gondolkozom, írok, életem legnagyobb eseménye, melyhez nincs fogható.”<cite>Kosztolányi Dezső</cite></blockquote>
        </div>
      </section>

      <section className="section" id="rolam">
        <div className="wrap narrow">
          <div className="eyebrow">Rólam</div>
          <h2>Mit jelent számomra a magyar nyelv?</h2>
          <p style={{ fontSize: 17 }}>Bár fontos más nyelveket is beszélni, hiszem, hogy a gondolatainkat leginkább az anyanyelvünkön tudjuk igazán átadni. Fontosnak tartom, hogy a sajátomat, a magyart is folyamatosan ápoljam és mélyebben megismerjem: bővítsem a szókincsem, törekedjek az igényes nyelvhasználatra, és őrizzem nyelvi hagyományainkat.</p>
          <p className="small muted">Panni · magyar–hittan tanár szakos hallgató</p>
        </div>
      </section>

      <section className="section" id="maganora" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="card offer">
            <div>
              <div className="tiny" style={{ color: "var(--blue)", fontWeight: 600 }}>Online magánóra</div>
              <h2 style={{ marginTop: 8 }}>Készülj velem személyesen</h2>
              <p>Felvételi, érettségi vagy év közbeni tanulás. Részletes áttekintés az elejétől a végéig.</p>
              <ul className="checklist">
                <li>Egyéni óratervek, igény szerinti tanórák</li>
                <li>Sokszínű feladatok, gyors visszajelzés az esszéidre</li>
                <li>Kiegészítő anyagok a diákfiókban</li>
              </ul>
            </div>
            <LeadForm />
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

function LeadForm() {
  const [f, setF] = useState({ name: "", email: "", goal: "Érettségi", message: "" });
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.from("pm_leads").insert({ ...f, message: f.message || null });
    setBusy(false);
    if (error) return setMsg({ type: "err", text: "Nem sikerült elküldeni. Ellenőrizd az e-mail-címet, és próbáld újra." });
    setMsg({ type: "ok", text: "Köszönöm! 1-2 napon belül válaszolok e-mailben." });
    setF({ name: "", email: "", goal: "Érettségi", message: "" });
  };

  return (
    <form onSubmit={submit}>
      <div className="field"><label htmlFor="l-name">Neved</label><input id="l-name" className="input" required maxLength={100} value={f.name} onChange={set("name")} autoComplete="name" /></div>
      <div className="field"><label htmlFor="l-email">E-mail</label><input id="l-email" type="email" className="input" required value={f.email} onChange={set("email")} autoComplete="email" /></div>
      <div className="field">
        <label htmlFor="l-goal">Mire készülsz?</label>
        <select id="l-goal" className="select" value={f.goal} onChange={set("goal")}>
          <option>Érettségi</option><option>Felvételi</option><option>Év közbeni tanulás</option>
        </select>
      </div>
      <div className="field"><label htmlFor="l-msg">Üzenet <span className="muted" style={{ fontWeight: 400 }}>(nem kötelező)</span></label><textarea id="l-msg" className="textarea" style={{ minHeight: 80 }} maxLength={2000} value={f.message} onChange={set("message")} /></div>
      <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={busy}>{busy ? "Küldés…" : "Érdeklődöm"}</button>
      <p className="tiny muted" style={{ marginTop: 10 }}>Az árat személyesen egyeztetjük. 1-2 napon belül válaszolok.</p>
      <Msg msg={msg} />
    </form>
  );
}
