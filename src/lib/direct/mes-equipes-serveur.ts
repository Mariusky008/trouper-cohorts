/**
 * 🏅 « TES CAMPS », CÔTÉ SERVEUR (`mes-equipes.ts` ; `docs/univers/choisir-ses-themes.md`, lot T3) : son sport et son
 * style de musique (`<h>/equipes.json` = { sports, styles, le }). Ses équipes, joueurs et personnalités sont des chaînes
 * suivies (« Mes chaînes », `chaines-serveur.ts`).
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { equipesValides, type StyleMusique } from "./mes-equipes";

type Supabase = ReturnType<typeof createAdminClient>;
const chemin = (h: string) => `${h}/equipes.json`;
export type MesEquipes = { sports: string[]; styles: StyleMusique[] };

/** Son sport et son style (rien choisi : deux listes vides). */
export async function mesEquipes(supabase: Supabase, h: string): Promise<MesEquipes> {
  const f = await lireJson<{ sports?: unknown; styles?: unknown }>(supabase, chemin(h)).catch(() => ({}) as { sports?: unknown; styles?: unknown });
  const v = equipesValides(f ?? {});
  return "error" in v ? { sports: [], styles: [] } : v;
}

/** Il range son sport et son style. */
export async function choisirEquipes(supabase: Supabase, h: string, x: { sports?: unknown; styles?: unknown }): Promise<MesEquipes & { error?: string; statut?: number }> {
  const v = equipesValides(x);
  if ("error" in v) return { sports: [], styles: [], error: v.error, statut: 400 };
  const ok = await ecrireJson(supabase, chemin(h), {
    ...v,
    le: new Date().toISOString(),
  });
  return ok ? v : { ...v, error: "Ça n’est pas passé. Réessaie.", statut: 502 };
}
