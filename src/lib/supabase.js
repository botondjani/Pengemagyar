import { createClient } from "@supabase/supabase-js";

// Publikus (publishable) kulcs: böngészőben használható, a hozzáférést az RLS szabályozza.
export const SUPABASE_URL = "https://zccnafkupundvovwyypk.supabase.co";
const KEY = "sb_publishable_cRapKHd6mUHSY_X7s_XqMQ_xyS_gnuH";

export const supabase = createClient(SUPABASE_URL, KEY, {
  auth: { storageKey: "pengemagyar-auth" },
});

export async function callFunction(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let msg = error.message;
    try { msg = (await error.context.json()).error || msg; } catch { /* nem JSON */ }
    throw new Error(msg);
  }
  return data;
}

const BUCKET = "pm-files";

export async function uploadFile(folder, file) {
  const safe = file.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "_");
  const path = `${folder}/${Date.now()}-${safe}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file);
  if (error) throw error;
  return path;
}

export async function openFile(path) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 300);
  if (error) throw error;
  window.open(data.signedUrl, "_blank", "noopener");
}

export const fileName = (path) => path?.split("/").pop().replace(/^\d+-/, "");
