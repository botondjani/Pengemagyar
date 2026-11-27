# PengeMagyar

Magyar nyelv és irodalom felkészítés Pannival: nyilvános tudástár (fogalomtár, rendszerezők, gyakorlók), diák- és tanári felület, esszéedző.

**Stack:** Vite + React (HashRouter, GitHub Pages) · Supabase (Postgres + RLS, Auth, Storage, Edge Functions) · Claude API (esszéedző).

## Felépítés

| Útvonal | Ki látja | Tartalom |
|---|---|---|
| `#/` | mindenki | főoldal, a hét fogalma, kvíz, érdeklődő űrlap |
| `#/fogalomtar` | mindenki | ~135 fogalom, magyar ábécé szerinti betűválasztó, kereső |
| `#/rendszerezok` | mindenki | korszakolás, szófaji rendszer |
| `#/diak/*` | diák | áttekintés, feladatok, esszéedző, óraanyagok, feladatbank |
| `#/tanar/*` | Panni | diákok, házi kiosztás, ellenőrzés, feladatbank, fogalomtár-szerkesztő, érdeklődők |

Nincs regisztráció: diákfiókot a tanár hoz létre a felületen (`pm-admin` edge function).

## Supabase

A projekt egy másik appal közös Supabase-projektben fut, ezért minden objektum `pm_` előtagú.

- `supabase/migrations/` – séma, RLS, storage
- `supabase/seed_terms.tsv` – fogalomtár kezdő tartalma
- `supabase/functions/pm-essay-feedback` – esszéedző (Claude API, `ANTHROPIC_API_KEY` titok kell hozzá)
- `supabase/functions/pm-admin` – diákfiók létrehozása, jelszó újragenerálása

## Fejlesztés

```bash
npm install
npm run dev
```

A `main` ágra pusholt kódot a GitHub Actions automatikusan kirakja GitHub Pagesre.
