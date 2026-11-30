/**
 * 💗 CE QUE CHACUN A AIMÉ AUJOURD'HUI (le fil des vidéos, lot FV1 ; `docs/univers/fil-videos.md`).
 *
 * Le fil met en tête ce que ses proches ont aimé aujourd'hui (« Léa a réagi »). Pour ne pas lire, à chaque ouverture,
 * les réactions de toutes les vidéos du jour, chacun a une petite fiche par jour, écrite quand il réagit (dans le fil,
 * ou dans un salon ouvert) : `decouvrir/fil-aime/<jour>/<maison>/<q>.json` = { h, prenom, videos: { <id>: <quand> } }.
 * Le fil de ses proches lit leurs fiches du jour, une par proche.
 *
 * La fiche n'est écrite que si « Ma figurine peut réapparaître dans les salons » est allumé, et elle est relue avec la
 * même règle : couper l'interrupteur la retire du fil de ses proches, tout de suite. Les adultes et les 15-17 ans ne se
 * croisent pas : une maison chacun.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import type { MaisonSalons } from "./salons-ouverts";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

export type FicheAimees = { h?: string; prenom?: string; videos?: Record<string, number> };
export const cheminAimees = (jour: string, m: MaisonSalons, q: string) => `decouvrir/fil-aime/${jour}/${m}/${q}.json`;
/** (☀️ « Quoi de neuf ? » : le dossier du jour — qui a réagi aujourd'hui) */
export const dossierAimees = (jour: string, m: MaisonSalons) => `decouvrir/fil-aime/${jour}/${m}`;
/** (une fiche ne garde pas plus de vidéos que ça) */
const VIDEOS_MAX = 60;

/** Il a réagi à cette vidéo : sa fiche du jour la garde (l'interrupteur « réapparaître » est vérifié par l'appelant). */
export async function noterAimee(supabase: Supabase, m: MaisonSalons, moi: { q: string; h: string; prenom: string }, video: string, maintenant = Date.now()): Promise<void> {
  const chemin = cheminAimees(jourParis(new Date(maintenant)), m, moi.q);
  const f = await lireJson<FicheAimees>(supabase, chemin).catch(() => ({}) as FicheAimees);
  const videos = { ...(f.videos && typeof f.videos === "object" ? f.videos : {}), [video]: maintenant };
  const gardees = Object.entries(videos)
    .sort((a, b) => Number(b[1]) - Number(a[1]))
    .slice(0, VIDEOS_MAX);
  await ecrireJson(supabase, chemin, { h: moi.h, prenom: s(moi.prenom) || "Quelqu’un", videos: Object.fromEntries(gardees) });
}

/** Les fiches du jour de ces personnes (leur `q`) : ce qu'elles ont aimé, avec leur prénom. */
export async function fichesAimees(supabase: Supabase, m: MaisonSalons, qs: string[], jour = jourParis()): Promise<{ q: string; h: string; prenom: string; videos: string[] }[]> {
  const l = await Promise.all(qs.map(async (q) => ({ q, f: await lireJson<FicheAimees>(supabase, cheminAimees(jour, m, q)).catch(() => ({}) as FicheAimees) })));
  return l
    .filter(({ f }) => s(f.h) && f.videos && typeof f.videos === "object" && Object.keys(f.videos).length)
    .map(({ q, f }) => ({ q, h: s(f.h), prenom: s(f.prenom) || "Quelqu’un", videos: Object.keys(f.videos ?? {}) }));
}

/** ☀️ (« Quoi de neuf ? ») Les mêmes fiches, avec quand : ses vidéos, la plus récente d'abord. */
export async function fichesAimeesRecentes(supabase: Supabase, m: MaisonSalons, qs: string[], jour = jourParis()): Promise<{ q: string; h: string; prenom: string; videos: { id: string; le: number }[] }[]> {
  const l = await Promise.all(qs.map(async (q) => ({ q, f: await lireJson<FicheAimees>(supabase, cheminAimees(jour, m, q)).catch(() => ({}) as FicheAimees) })));
  return l
    .filter(({ f }) => s(f.h) && f.videos && typeof f.videos === "object" && Object.keys(f.videos).length)
    .map(({ q, f }) => ({
      q,
      h: s(f.h),
      prenom: s(f.prenom) || "Quelqu’un",
      videos: Object.entries(f.videos ?? {})
        .map(([id, le]) => ({ id, le: Number(le) || 0 }))
        .sort((a, b) => b.le - a.le),
    }));
}
