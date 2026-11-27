// Tanári műveletek, amelyekhez service role kell: diákfiók létrehozása, jelszó újragenerálása.
import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { cors, json } from "../_shared/cors.ts";

const password = () => {
  const a = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => a[n % a.length]).join("");
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: isTeacher } = await asUser.rpc("pm_is_teacher");
    if (!isTeacher) return json({ error: "Csak tanár végezheti." }, 403);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json();

    if (body.action === "create_student") {
      const email = String(body.email ?? "").trim().toLowerCase();
      const full_name = String(body.full_name ?? "").trim();
      if (!email.includes("@") || !full_name) return json({ error: "Név és e-mail kötelező." }, 400);
      const pw = password();
      const { data, error } = await admin.auth.admin.createUser({
        email, password: pw, email_confirm: true,
        user_metadata: { full_name }, app_metadata: { app: "pengemagyar" },
      });
      if (error) return json({ error: error.message }, 400);
      const id = data.user.id;
      // Ugyanebben a projektben fut a banda app is; annak triggere profilt hoz létre, ezt töröljük.
      await admin.from("profiles").delete().eq("id", id);
      const { error: pErr } = await admin.from("pm_profiles").insert({
        id, role: "student", full_name, grade: body.grade || null, track: body.track || null,
      });
      if (pErr) { await admin.auth.admin.deleteUser(id); return json({ error: pErr.message }, 400); }
      return json({ id, email, password: pw });
    }

    if (body.action === "reset_password") {
      const { data: p } = await admin.from("pm_profiles").select("id,role").eq("id", body.user_id).single();
      if (!p || p.role !== "student") return json({ error: "Diák nem található." }, 404);
      const pw = password();
      const { error } = await admin.auth.admin.updateUserById(p.id, { password: pw });
      if (error) return json({ error: error.message }, 400);
      return json({ password: pw });
    }

    return json({ error: "Ismeretlen művelet." }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "Hiba történt." }, 500);
  }
});
