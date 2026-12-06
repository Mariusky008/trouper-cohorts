/**
 * ✨ LE PORTRAIT DE LA FIGURINE : CE QUE LES AUTRES FICHIERS NE GARDENT PAS (`portrait.ts`, `docs/univers/ma-figurine.md`,
 * section 8). `<h>/portrait-traces.json` = { l: [{ q, prenom, figurine, le }] } : mes traversées dans « Qui a raison ? »
 * (vers qui j'ai changé de tribune), écrites par moi seul, les plus récentes d'abord. Rien d'autre : le reste du portrait
 * se lit dans des fichiers qui existent déjà (le baromètre, « Mes camps », mes duels).
 *
 * À part de `portrait-serveur.ts` pour que le duel puisse noter une traversée sans tout le portrait. Ne lève jamais.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { enSilence } from "@/lib/signaler";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import type { Autre } from "./portrait";

type Supabase = ReturnType<typeof createAdminClient>;
export type TracesPortrait = { l?: (Autre & { le: number })[] };

export const cheminTraces = (h: string) => `${h}/portrait-traces.json`;
const GARDEES = 40;

export async function lireTraces(supabase: Supabase, h: string): Promise<(Autre & { le: number })[]> {
  const f = await lireJson<TracesPortrait>(supabase, cheminTraces(h)).catch(() => ({}) as Partial<TracesPortrait>);
  return (Array.isArray(f.l) ? f.l : []).filter((x) => x && typeof x.q === "string" && typeof x.le === "number");
}

/** 🚶 J'ai changé de tribune, vers `vers` (le joueur de ce côté-là). */
export async function noterTraversee(supabase: Supabase, h: string, vers: Autre, maintenant = Date.now()): Promise<void> {
  try {
    const l = await lireTraces(supabase, h);
    const t = { q: vers.q, prenom: String(vers.prenom ?? "").slice(0, 40), figurine: vers.figurine ?? null, le: maintenant };
    await ecrireJson(supabase, cheminTraces(h), { l: [t, ...l].slice(0, GARDEES) });
  } catch (e) {
    enSilence("portrait · noter une traversée", undefined)(e);
  }
}
