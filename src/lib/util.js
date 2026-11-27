export const collator = new Intl.Collator("hu", { sensitivity: "base" });

// Magyar ábécé: kettős és hármas betűk külön, a hosszú magánhangzók a rövid párjukhoz kerülnek.
const MULTI = ["Dzs", "Cs", "Dz", "Gy", "Ly", "Ny", "Sz", "Ty", "Zs"];
const FOLD = { Á: "A", É: "E", Í: "I", Ó: "O", Ő: "Ö", Ú: "U", Ű: "Ü" };
export const ALPHABET = ["A","B","C","Cs","D","Dz","Dzs","E","F","G","Gy","H","I","J","K","L","Ly","M","N","Ny","O","Ö","P","Q","R","S","Sz","T","Ty","U","Ü","V","W","X","Y","Z","Zs"];

export function initial(word) {
  const w = word.trim();
  for (const m of MULTI) if (w.slice(0, m.length).toLowerCase() === m.toLowerCase()) return m;
  const c = w[0].toUpperCase();
  return FOLD[c] ?? c;
}

export const fold = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const dtf = new Intl.DateTimeFormat("hu-HU", { month: "long", day: "numeric" });
const dtfFull = new Intl.DateTimeFormat("hu-HU", { weekday: "long", hour: "2-digit", minute: "2-digit" });
const dtfShort = new Intl.DateTimeFormat("hu-HU", { month: "2-digit", day: "2-digit" });
export const fmtDate = (d) => (d ? dtf.format(new Date(d)) : "");
export const fmtShort = (d) => (d ? dtfShort.format(new Date(d)).replace(/\s/g, "") : "");
export const fmtLesson = (d) => {
  const s = dtfFull.format(new Date(d));
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const fmtDateTime = (d) =>
  d ? new Intl.DateTimeFormat("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(d)) : "";

export function relDay(d) {
  if (!d) return "";
  const day = 86400000;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const t = new Date(d); t.setHours(0, 0, 0, 0);
  const diff = Math.round((t - today) / day);
  if (diff === 0) return "ma";
  if (diff === 1) return "holnap";
  if (diff === -1) return "tegnap";
  if (diff > 1 && diff < 7) return `${diff} nap múlva`;
  if (diff < -1 && diff > -7) return `${-diff} napja`;
  return fmtDate(d);
}

export const KIND = { essay: "Esszé (esszéedzővel)", task: "Feladat", outline: "Tételvázlat", other: "Egyéb" };

export const STATUS = {
  assigned: { label: "Nincs beadva", cls: "badge-grey" },
  submitted: { label: "Ellenőrzésre vár", cls: "badge-soft" },
  needs_revision: { label: "Javítandó", cls: "badge-marker" },
  accepted: { label: "Kész", cls: "" },
};

export const LEVEL = {
  eros: { label: "Erős", cls: "" },
  megfelelo: { label: "Megfelelő", cls: "badge-ok" },
  fejlesztendo: { label: "Fejlesztendő", cls: "badge-soft" },
};

export const wordCount = (t) => (t?.trim() ? t.trim().split(/\s+/).length : 0);

export const VISIBILITY = {
  students: { label: "Diákjaimnak", cls: "" },
  public: { label: "Főoldalon", cls: "badge-marker" },
  bank: { label: "Csak bank", cls: "badge-grey" },
};

// Részes eset keresztnévhez: Bence → Bencének, Máté → Máténak, Lili → Lilinek.
export function dative(name) {
  const back = /[aáoóuú]/i.test(name);
  const stem = name.replace(/a$/, "á").replace(/e$/, "é");
  return stem + (back ? "nak" : "nek");
}
export const firstName = (full) => full.trim().split(/\s+/).slice(-1)[0];
