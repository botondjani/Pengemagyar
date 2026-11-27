import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import { PublicLayout } from "../../components/SiteChrome";
import { ALPHABET, collator, fold, initial } from "../../lib/util";

export default function Glossary() {
  const [params, setParams] = useSearchParams();
  const [terms, setTerms] = useState(null);
  const kind = params.get("k") === "nyelvtan" ? "nyelvtan" : "irodalom";
  const q = params.get("q") ?? "";
  const [letter, setLetter] = useState("Mind");

  useEffect(() => {
    supabase.from("pm_terms").select("id,category,term,definition,related").then(({ data }) =>
      setTerms((data ?? []).sort((a, b) => collator.compare(a.term, b.term))));
  }, []);

  const update = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  };

  // Keresésnél mindkét kategóriában keresünk, hogy a főoldali keresés is találjon.
  const list = useMemo(() => {
    if (!terms) return [];
    const f = fold(q.trim());
    if (f) return terms.filter((t) => fold(t.term).includes(f) || fold(t.definition).includes(f));
    return terms.filter((t) => t.category === kind);
  }, [terms, q, kind]);

  const present = useMemo(() => new Set(list.map((t) => initial(t.term))), [list]);
  const letters = ALPHABET.filter((l) => present.has(l));
  const shown = letter === "Mind" || q ? list : list.filter((t) => initial(t.term) === letter);
  const groups = shown.reduce((acc, t) => {
    const l = initial(t.term);
    (acc[l] ??= []).push(t);
    return acc;
  }, {});
  const ordered = ALPHABET.filter((l) => groups[l]);
  const exact = q && list.length === 1;

  return (
    <PublicLayout topics={false}>
      <div className="wrap narrow" style={{ maxWidth: 920 }}>
        <div className="page-head">
          <h1>Fogalomtár</h1>
          <p className="lead" style={{ maxWidth: "62ch" }}>Ahhoz, hogy az irodalom világában magabiztosan mozogjunk, elengedhetetlen az alapfogalmak ismerete. Válassz betűt, vagy keress rá egy fogalomra.</p>
        </div>
        <div className="card card-flat glossary-bar">
          <div className="toolbar">
            <div className="segmented" role="group" aria-label="Témakör">
              {["irodalom", "nyelvtan"].map((k) => (
                <button key={k} aria-pressed={kind === k && !q} onClick={() => { setLetter("Mind"); const n = new URLSearchParams(); n.set("k", k); setParams(n, { replace: true }); }}>
                  {k === "irodalom" ? "Irodalom" : "Nyelvtan"}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="g-q">Keresés</label>
              <input id="g-q" className="input" type="search" placeholder="pl. metafora" value={q} onChange={(e) => { setLetter("Mind"); update("q", e.target.value); }} />
            </div>
          </div>
          {!q && (
            <div className="letters" role="group" aria-label="Kezdőbetű">
              {["Mind", ...letters].map((l) => (
                <button key={l} aria-pressed={letter === l} onClick={() => setLetter(l)}>{l}</button>
              ))}
            </div>
          )}
        </div>

        <div style={{ padding: "8px 0 48px" }}>
          {terms === null && <p className="muted" style={{ marginTop: 24 }}>Betöltés…</p>}
          {terms && shown.length === 0 && (
            <div className="empty" style={{ marginTop: 24 }}>Nincs találat erre: „{q}”. Próbáld rövidebben, vagy <Link to="/#maganora">kérdezd meg Pannit</Link>.</div>
          )}
          {q && shown.length > 0 && <p className="small muted" style={{ marginTop: 20 }}>{shown.length} találat</p>}
          {ordered.map((l) => (
            <section key={l}>
              <h2 className="letter-h">{l}</h2>
              <div className="acc">
                {groups[l].map((t) => (
                  <details key={t.id} open={exact || undefined}>
                    <summary>{t.term}{q && <span className="badge badge-grey" style={{ marginLeft: "auto", marginRight: 8 }}>{t.category}</span>}</summary>
                    <div className="body">
                      <p>{t.definition}</p>
                      {t.related.length > 0 && (
                        <div className="row" style={{ gap: 6 }}>
                          <span className="tiny muted">Kapcsolódó:</span>
                          {t.related.map((r) => <button key={r} className="chip" onClick={() => { setLetter("Mind"); update("q", r); window.scrollTo({ top: 0 }); }}>{r}</button>)}
                        </div>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
          <p style={{ marginTop: 36, fontFamily: "var(--serif)", fontStyle: "italic", color: "var(--muted)", fontSize: 18 }}>
            A fogalomtár a végtelenségig bővíthető, de remélem, ezekkel betekintést nyerhettek a magyar nyelv és irodalom sokszínűségébe.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
