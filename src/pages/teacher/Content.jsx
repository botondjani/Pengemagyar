import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { collator, fold } from "../../lib/util";
import { Loading, Modal, Msg } from "../../components/ui";

export default function Content() {
  const [terms, setTerms] = useState(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("irodalom");
  const [edit, setEdit] = useState(null);
  const load = () => supabase.from("pm_terms").select("*").then(({ data }) => setTerms((data ?? []).sort((a, b) => collator.compare(a.term, b.term))));
  useEffect(() => { load(); }, []);
  if (!terms) return <Loading />;
  const shown = terms.filter((t) => (q ? fold(t.term).includes(fold(q)) : t.category === cat));

  return (
    <>
      <div className="main-head"><h1>Publikus tartalmak</h1></div>
      <div className="stack" style={{ "--gap": "20px" }}>
        <div className="card">
          <div className="row between" style={{ marginBottom: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>Fogalomtár <span className="muted" style={{ fontWeight: 400 }}>({terms.length})</span></div>
            <button className="btn btn-primary btn-sm" onClick={() => setEdit({ category: cat, term: "", definition: "", related: [] })}>+ Új fogalom</button>
          </div>
          <div className="row" style={{ marginBottom: 8 }}>
            <div className="segmented">
              {["irodalom", "nyelvtan"].map((k) => <button key={k} aria-pressed={cat === k && !q} onClick={() => { setCat(k); setQ(""); }}>{k === "irodalom" ? "Irodalom" : "Nyelvtan"}</button>)}
            </div>
            <input className="input" style={{ flex: 1, minWidth: 180 }} type="search" placeholder="Keresés…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Fogalom keresése" />
          </div>
          {shown.map((t) => (
            <div key={t.id} className="list-row">
              <div><div className="t">{t.term}</div><div className="s">{t.definition}</div></div>
              <button className="btn btn-ghost btn-sm" onClick={() => setEdit(t)}>Szerkesztés</button>
            </div>
          ))}
        </div>
        <Rubric />
      </div>
      {edit && <TermEditor t={edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
    </>
  );
}

function TermEditor({ t, onClose, onDone }) {
  const [f, setF] = useState({ ...t, related: t.related.join(", ") });
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    const row = { category: f.category, term: f.term.trim(), definition: f.definition.trim(), related: f.related.split(",").map((s) => s.trim()).filter(Boolean) };
    const { error } = t.id ? await supabase.from("pm_terms").update(row).eq("id", t.id) : await supabase.from("pm_terms").insert(row);
    error ? setMsg({ type: "err", text: error.code === "23505" ? "Ez a fogalom már szerepel." : error.message }) : onDone();
  };
  const del = async () => {
    if (!confirm(`Törlöd: ${t.term}?`)) return;
    await supabase.from("pm_terms").delete().eq("id", t.id);
    onDone();
  };
  return (
    <Modal title={t.id ? "Fogalom szerkesztése" : "Új fogalom"} onClose={onClose}>
      <form onSubmit={save} className="stack">
        <div className="form-grid">
          <div><label htmlFor="te-t">Fogalom</label><input id="te-t" className="input" required value={f.term} onChange={set("term")} /></div>
          <div><label htmlFor="te-c">Témakör</label><select id="te-c" className="select" value={f.category} onChange={set("category")}><option value="irodalom">Irodalom</option><option value="nyelvtan">Nyelvtan</option></select></div>
        </div>
        <div><label htmlFor="te-d">Definíció</label><textarea id="te-d" className="textarea" required value={f.definition} onChange={set("definition")} /></div>
        <div><label htmlFor="te-r">Kapcsolódó fogalmak <span className="muted" style={{ fontWeight: 400 }}>(vesszővel)</span></label><input id="te-r" className="input" value={f.related} onChange={set("related")} /></div>
        <div className="row between">
          {t.id ? <button type="button" className="btn btn-ghost" onClick={del}>Törlés</button> : <span />}
          <button className="btn btn-primary">Mentés</button>
        </div>
        <Msg msg={msg} />
      </form>
    </Modal>
  );
}

function Rubric() {
  const [v, setV] = useState(null);
  const [msg, setMsg] = useState(null);
  useEffect(() => { supabase.from("pm_settings").select("value").eq("key", "essay_rubric").maybeSingle().then(({ data }) => setV(data?.value ?? "")); }, []);
  if (v === null) return null;
  const save = async () => {
    const { error } = await supabase.from("pm_settings").upsert({ key: "essay_rubric", value: v });
    setMsg(error ? { type: "err", text: error.message } : { type: "ok", text: "Elmentve. Az esszéedző mostantól ezek szerint ad visszajelzést." });
  };
  return (
    <div className="card">
      <div className="card-title">Esszéedző: értékelési szempontjaid</div>
      <p className="small muted">Ezt a szöveget kapja meg az esszéedző minden visszajelzésnél. Írd le a saját szempontjaidat és hangnemedet.</p>
      <textarea className="textarea" style={{ minHeight: 260 }} value={v} onChange={(e) => setV(e.target.value)} aria-label="Értékelési szempontok" />
      <div className="row between" style={{ marginTop: 12 }}><Msg msg={msg} /><button className="btn btn-primary" style={{ marginLeft: "auto" }} onClick={save}>Mentés</button></div>
    </div>
  );
}
