import { useRef } from "react";
import { LEVEL, STATUS } from "../lib/util";

export const Loading = () => (
  <div className="loading-page"><div className="row"><span className="spinner" /> Betöltés…</div></div>
);

export const StatusBadge = ({ status }) => <span className={`badge ${STATUS[status].cls}`}>{STATUS[status].label}</span>;

export function Msg({ msg }) {
  if (!msg) return null;
  return <div className={`msg msg-${msg.type}`} role={msg.type === "err" ? "alert" : "status"}>{msg.text}</div>;
}

export function FilePick({ label, hint, file, onChange, accept }) {
  const ref = useRef();
  return (
    <label className="dropzone" onClick={(e) => { e.preventDefault(); ref.current.click(); }}>
      <input ref={ref} type="file" accept={accept} onChange={(e) => onChange(e.target.files[0] || null)} />
      <strong>{file ? file.name : label}</strong>
      <span className="tiny muted">{file ? "Kattints a cseréhez" : hint}</span>
    </label>
  );
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row between" style={{ marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Bezárás</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AiFeedback({ fb }) {
  if (!fb) return null;
  return (
    <div>
      {fb.osszegzes && <p style={{ fontSize: 15 }}>{fb.osszegzes}</p>}
      {fb.szempontok?.map((c) => (
        <div className="crit" key={c.nev}>
          <div className="row">
            <strong style={{ color: "var(--ink)" }}>{c.nev}</strong>
            <span className={`badge ${LEVEL[c.szint]?.cls ?? ""}`}>{LEVEL[c.szint]?.label ?? c.szint}</span>
          </div>
          <p>{c.megjegyzes}</p>
        </div>
      ))}
      {fb.javitasok?.length > 0 && (
        <div className="crit">
          <div className="row"><strong style={{ color: "var(--ink)" }}>Javítások</strong><span className="badge badge-soft">{fb.javitasok.length} javítás</span></div>
          <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontSize: 14.5, color: "var(--muted)" }}>
            {fb.javitasok.map((j, i) => <li key={i}>„{j.idezet}” → {j.javaslat}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

// A tanári megjegyzések kiemelése a beadott szövegben.
export function EssayText({ text, comments = [] }) {
  if (!text) return <p className="muted">Nincs szöveges beadás.</p>;
  const marks = comments
    .map((c) => ({ ...c, at: text.indexOf(c.quote) }))
    .filter((c) => c.quote && c.at >= 0)
    .sort((a, b) => a.at - b.at);
  const parts = [];
  let pos = 0;
  for (const m of marks) {
    if (m.at < pos) continue;
    parts.push(text.slice(pos, m.at));
    parts.push(<mark key={m.at} className={m.tone} title={m.note}>{m.quote}</mark>);
    pos = m.at + m.quote.length;
  }
  parts.push(text.slice(pos));
  return <div className="essay-text">{parts}</div>;
}
