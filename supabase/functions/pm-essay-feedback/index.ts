// Esszéedző: gyors, automatikus visszajelzés Panni szempontjai szerint.
import Anthropic from "npm:@anthropic-ai/sdk@1.14.0";
import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { cors, json } from "../_shared/cors.ts";

const MAX_CHARS = 12000;

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["osszegzes", "szempontok", "javitasok"],
  properties: {
    osszegzes: { type: "string", description: "1-2 mondatos összegzés a diáknak." },
    szempontok: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nev", "szint", "megjegyzes"],
        properties: {
          nev: { type: "string", enum: ["Tartalom, érvelés", "Szerkezet", "Példák", "Nyelvhelyesség"] },
          szint: { type: "string", enum: ["eros", "megfelelo", "fejlesztendo"] },
          megjegyzes: { type: "string" },
        },
      },
    },
    javitasok: {
      type: "array",
      description: "Konkrét nyelvhelyességi vagy helyesírási hibák, legfeljebb 6.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["idezet", "javaslat"],
        properties: { idezet: { type: "string" }, javaslat: { type: "string" } },
      },
    },
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: "Nem vagy bejelentkezve." }, 401);

    const { assignment_id, text } = await req.json();
    if (typeof text !== "string" || text.trim().length < 50) return json({ error: "Írj legalább pár mondatot." }, 400);
    if (text.length > MAX_CHARS) return json({ error: "A szöveg túl hosszú." }, 400);

    // RLS: csak a saját feladatát látja a diák
    const { data: a } = await supabase.from("pm_assignments").select("id,title,instructions").eq("id", assignment_id).single();
    if (!a) return json({ error: "A feladat nem található." }, 404);
    const { data: rubric } = await supabase.from("pm_settings").select("value").eq("key", "essay_rubric").single();

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) return json({ error: "Az esszéedző még nincs bekapcsolva (hiányzó API-kulcs)." }, 503);
    const client = new Anthropic({ apiKey });

    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      system:
        "Magyartanár asszisztense vagy, egy érettségire készülő diák esszéjére adsz gyors, előzetes visszajelzést. " +
        "A végső értékelést a tanár, Panni adja. Magyarul válaszolj.\n\nPanni értékelési szempontjai:\n" +
        (rubric?.value ?? ""),
      messages: [{
        role: "user",
        content: `Feladat: ${a.title}\nUtasítás: ${a.instructions ?? "-"}\n\n<esszé>\n${text}\n</esszé>`,
      }],
    });

    if (response.stop_reason === "refusal") return json({ error: "Erre a szövegre most nem tudok visszajelzést adni." }, 422);
    const block = response.content.find((b) => b.type === "text");
    if (!block || block.type !== "text") return json({ error: "Üres válasz." }, 502);
    const feedback = JSON.parse(block.text);

    const { error } = await supabase.rpc("pm_save_draft", { p_id: a.id, p_text: text, p_feedback: feedback });
    if (error) return json({ error: error.message }, 400);
    return json({ feedback });
  } catch (e) {
    console.error(e);
    return json({ error: "Hiba történt, próbáld újra később." }, 500);
  }
});
