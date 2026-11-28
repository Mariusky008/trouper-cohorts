/**
 * 📊 LA MESURE DU FIL DES VIDÉOS, SANS NOM (lot FV3 ; `docs/univers/fil-videos.md`, section 7 ; les définitions :
 * `CLES_MESURE_FIL`, dans `fil-videos.ts`).
 *
 * Deux rangements :
 * - **les compteurs du jour**, anonymes : la table `clik_stats_messages` (une ligne par jour et par compteur, ajoutée en
 *   une requête par `compter_stats_messages` : deux ajouts en même temps comptent bien deux). Ce sont les mêmes table et
 *   fonction que les mesures des messages ; les clés du fil commencent par `fil` et ne s'y mélangent pas. Tant que la
 *   migration n'est pas appliquée : `stats/fil-videos/<jour>.json`, et la lecture additionne les deux ;
 * - **ce qui a déjà été compté pour lui aujourd'hui** : `<habitant>/fil-mesure.json` = { jour, vues, deplies,
 *   reactions, ecrits }, des identifiants de vidéos. Le fichier est dans son dossier, et part avec son compte. Il sert
 *   seulement à ne pas compter deux fois la même chose ; personne ne le lit d'autre que le serveur.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { CLES_MESURE_FIL, COMPTEURS_DU_GESTE, MESURE_FIL_VIDE, type CleMesureFil, type GesteMesure, type MesureFil } from "./fil-videos";

type Supabase = ReturnType<typeof createAdminClient>;
type FicheMesure = { jour?: string; vues?: string[]; deplies?: string[]; reactions?: string[]; ecrits?: string[] };
const LISTE_DU_GESTE: Record<GesteMesure, "vues" | "deplies" | "reactions" | "ecrits"> = { vue: "vues", deplie: "deplies", reaction: "reactions", ecrit: "ecrits" };
/** (une liste ne garde pas plus de vidéos que ça dans la journée) */
const VIDEOS_MAX = 400;
const cheminFiche = (h: string) => `${h}/fil-mesure.json`;
const cheminSecours = (jour: string) => `stats/fil-videos/${jour}.json`;

/**
 * Il a fait ces gestes sur cette vidéo : ce qui ne l'avait pas encore été aujourd'hui est compté (la vidéo, et lui la
 * première fois de la journée). Un geste compte aussi comme une vue.
 */
export async function mesurer(supabase: Supabase, h: string, video: string, gestes: GesteMesure[], maintenant = Date.now()): Promise<void> {
  const jour = jourParis(new Date(maintenant));
  const lu = await lireJson<FicheMesure>(supabase, cheminFiche(h)).catch(() => ({}) as FicheMesure);
  const f: Required<FicheMesure> = lu.jour === jour ? { jour, vues: lu.vues ?? [], deplies: lu.deplies ?? [], reactions: lu.reactions ?? [], ecrits: lu.ecrits ?? [] } : { jour, vues: [], deplies: [], reactions: [], ecrits: [] };
  const tous: GesteMesure[] = [...new Set<GesteMesure>(["vue", ...gestes])];
  const plus: Partial<MesureFil> = {};
  for (const g of tous) {
    const liste = f[LISTE_DU_GESTE[g]];
    if (liste.includes(video)) continue;
    if (!liste.length) plus[COMPTEURS_DU_GESTE[g].personnes] = 1;
    plus[COMPTEURS_DU_GESTE[g].videos] = 1;
    liste.push(video);
    if (liste.length > VIDEOS_MAX) liste.shift();
  }
  if (!Object.keys(plus).length) return;
  await ecrireJson(supabase, cheminFiche(h), f);
  await compter(supabase, plus, jour);
}

async function compter(supabase: Supabase, plus: Partial<MesureFil>, jour: string): Promise<void> {
  const { error } = await Promise.resolve(supabase.rpc("compter_stats_messages", { plus })).catch((e: unknown) => ({ error: e }));
  if (!error) return;
  // (la migration n'est pas encore appliquée : le fichier du jour)
  const x = await lireJson<Partial<MesureFil>>(supabase, cheminSecours(jour)).catch(() => ({}) as Partial<MesureFil>);
  const neuf: MesureFil = { ...MESURE_FIL_VIDE };
  for (const k of CLES_MESURE_FIL) neuf[k] = (Number(x[k]) || 0) + (Number(plus[k]) || 0);
  await ecrireJson(supabase, cheminSecours(jour), neuf).catch(() => false);
}

/** 📊 Le fil des vidéos, jour par jour (la page des mesures), du plus récent au plus ancien. */
export async function mesureDuFil(supabase: Supabase, jours = 14): Promise<{ jour: string; mesure: MesureFil }[]> {
  const aujourdhui = jourParis();
  const liste = Array.from({ length: jours }, (_, k) => new Date(Date.parse(`${aujourdhui}T12:00:00Z`) - k * 86_400_000).toISOString().slice(0, 10));
  const { data } = await Promise.resolve(
    supabase
      .from("clik_stats_messages")
      .select("jour, cle, n")
      .gte("jour", liste[liste.length - 1] ?? aujourdhui),
  ).catch(() => ({ data: null }));
  const lignes = (Array.isArray(data) ? data : []) as { jour?: unknown; cle?: unknown; n?: unknown }[];
  return Promise.all(
    liste.map(async (jour) => {
      const x = await lireJson<Partial<MesureFil>>(supabase, cheminSecours(jour)).catch(() => ({}) as Partial<MesureFil>);
      const mesure: MesureFil = { ...MESURE_FIL_VIDE };
      for (const k of CLES_MESURE_FIL) mesure[k] = Number(x[k]) || 0;
      for (const l of lignes) {
        const k = String(l.cle) as CleMesureFil;
        if (String(l.jour).slice(0, 10) === jour && (CLES_MESURE_FIL as readonly string[]).includes(k)) mesure[k] += Number(l.n) || 0;
      }
      return { jour, mesure };
    }),
  );
}
