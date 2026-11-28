/**
 * 🎞️ LE FIL DES VIDÉOS DU JOUR, CÔTÉ SERVEUR (lot FV1 ; `docs/univers/fil-videos.md`, `lib/direct/fil-videos.ts`).
 *
 * Il ne range presque rien de neuf ; il lit ce qui existe déjà :
 * - **la sélection de la nuit**, thème par thème : `decouvrir/selection/…`, celle d'hier si la nuit n'est pas passée. Elle
 *   est la même pour tous dans une maison (adultes, ou 15-17 ans) ;
 * - **ce que ses proches ont aimé aujourd'hui** : leurs fiches du jour (`fil-aimees-serveur.ts`) ;
 * - **ceux qui l'ont vue avant lui**, leurs réactions à leur seconde : la mémoire des salons ouverts
 *   (`decouvrir/salons-vus/<maison>/<vidéo>/`, « salon toujours rempli »), que le fil partage avec eux ;
 * - **les mots écrits sous la vidéo** (sa discussion, 🌍), ceux dits pendant la vidéo avec leur seconde.
 *
 * Réagir garde la réaction à sa seconde, dans la même mémoire, pour ceux qui viendront après. Rien n'est gardé si « Ma
 * figurine peut réapparaître dans les salons » est coupé. Dire un mot le publie dans la discussion de la vidéo, avec sa
 * seconde.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import { lireSelection } from "./selection-serveur";
import { lirePassions } from "./passions-serveur";
import { THEMES_DECOUVRIR, type IdTheme } from "./decouvrir";
import { prenomDe, prochesDe } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { exclusion, maisonDeMoi, mesCaches, mesReactionsVues, noterVuAuSalon, reapparaitDansLesSalons, spectateursDeLaVideo } from "./salons-ouverts-serveur";
import { PHRASES_SALONS, type MaisonSalons } from "./salons-ouverts";
import { ecritsDeLaVideo, publierEcrit } from "./discussion-video-serveur";
import { fichesAimees } from "./fil-aimees-serveur";
import { figurineDeLaMaison } from "./ma-maison-serveur";
import { FIL_VIDEOS, ordreDesVideos, reactionDuFil, themesDuFiltre, type DetailsVideo, type FilVideos, type VideoDuFil } from "./fil-videos";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T = object> = T & { error?: string; statut?: number; age?: true };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const ID_VIDEO = /^[A-Za-z0-9_-]{11}$/;
const SANS_AGE: Resultat = { error: "Dis-nous d’abord si tu as 18 ans.", statut: 403, age: true };

// ─── la sélection du jour d'une maison (la même pour tous ; une lecture par thème, en même temps) ───
type Selection = { jour: string; parTheme: Partial<Record<IdTheme, VideoDuFil[]>> };

async function selectionDeLaMaison(supabase: Supabase, m: MaisonSalons, maintenant = Date.now()): Promise<Selection> {
  const jour = jourParis(new Date(maintenant));
  const themes = THEMES_DECOUVRIR.filter((t) => !(m === "jeunes" && t.adultes));
  const parTheme: Selection["parTheme"] = {};
  await Promise.all(
    themes.map(async (t) => {
      const jeunes = m === "jeunes";
      const sel = (await lireSelection(supabase, jour, t.id, jeunes).catch(() => null)) ?? (await lireSelection(supabase, jourAvant(jour, 1), t.id, jeunes).catch(() => null));
      parTheme[t.id] = (sel?.videos ?? [])
        .filter((v) => ID_VIDEO.test(s(v.id)))
        .map((v) => {
          return {
            id: v.id,
            titre: s(v.titre),
            chaine: s(v.chaine),
            duree: Number(v.duree) || 0,
            ...(typeof v.vues === "number" ? { vues: v.vues } : {}),
            ...(v.publiee ? { publiee: v.publiee } : {}),
            ...(v.hauteur === true ? { hauteur: true as const } : {}),
          };
        });
    }),
  );
  return { jour, parTheme };
}

/** La vidéo, si elle est dans le fil de cette maison aujourd'hui (et son thème). */
async function videoDuFil(supabase: Supabase, m: MaisonSalons, id: unknown): Promise<(VideoDuFil & { theme: IdTheme }) | null> {
  const i = s(id);
  if (!ID_VIDEO.test(i)) return null;
  const { parTheme } = await selectionDeLaMaison(supabase, m);
  for (const t of THEMES_DECOUVRIR) {
    const v = parTheme[t.id]?.find((x) => x.id === i);
    if (v) return { ...v, theme: t.id };
  }
  return null;
}

/** Ce que ses proches ont aimé aujourd'hui : vidéo → leurs prénoms (ceux qu'il ne veut plus voir, non ; « réapparaître » coupé, non). */
async function aimeesParMesProches(supabase: Supabase, moi: Habitant, m: MaisonSalons): Promise<Record<string, string[]>> {
  const [proches, caches] = await Promise.all([prochesDe(supabase, moi.id).catch(() => new Set<string>()), mesCaches(supabase, moi.id).catch(() => [] as string[])]);
  const cachesQ = new Set(caches);
  const qs = [...proches]
    .filter((h) => h !== moi.id)
    .map((h) => qui8(h))
    .filter((q) => !cachesQ.has(q))
    .slice(0, FIL_VIDEOS.prochesLus);
  const fiches = await fichesAimees(supabase, m, qs);
  const aimees: Record<string, string[]> = {};
  for (const f of fiches) {
    if (!proches.has(f.h) || !(await reapparaitDansLesSalons(supabase, f.h))) continue;
    for (const id of f.videos) (aimees[id] ??= []).push(f.prenom);
  }
  return aimees;
}

/** 🎞️ Le fil : les vidéos du jour de sa maison, dans l'ordre (`ordreDesVideos`), et les thèmes du filtre. */
export async function filDesVideos(supabase: Supabase, moi: Habitant): Promise<Resultat<{ fil?: FilVideos }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const [{ jour, parTheme }, passions, aimees, figurine] = await Promise.all([
    selectionDeLaMaison(supabase, m),
    lirePassions(supabase, moi.id).catch(() => null),
    aimeesParMesProches(supabase, moi, m).catch(() => ({}) as Record<string, string[]>),
    figurineDeLaMaison(supabase, moi.id).catch(() => null),
  ]);
  const mesPassions = (passions?.passions ?? []).filter((p) => (parTheme[p]?.length ?? 0) > 0);
  const cartes = ordreDesVideos({ parTheme, passions: mesPassions, aimees });
  return { fil: { jour, themes: themesDuFiltre(cartes, mesPassions), cartes, moi: { figurine: figurine?.src ?? null } } };
}

/** Ce qui vit sur une vidéo : ceux qui l'ont vue avant lui, les mots dits à leur seconde, combien ont réagi, ses réactions. */
export async function detailsDeLaVideo(supabase: Supabase, moi: Habitant, id: unknown): Promise<Resultat<{ details?: DetailsVideo }>> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const q = qui8(moi.id);
  const caches = await mesCaches(supabase, moi.id).catch(() => [] as string[]);
  const [{ avant, total }, ecrits, miennes] = await Promise.all([
    spectateursDeLaVideo(supabase, moi, m, v.id, { exclus: new Set([q, ...caches]), places: FIL_VIDEOS.places }),
    ecritsDeLaVideo(supabase, moi, m, v.id).catch(() => []),
    mesReactionsVues(supabase, m, v.id, q).catch(() => []),
  ]);
  const cles = (l: { t: number; sorte: string }[]) => l.flatMap((r) => (reactionDuFil(r.sorte) ? [{ t: r.t, cle: reactionDuFil(r.sorte)!.cle }] : []));
  const details: DetailsVideo = {
    id: v.id,
    avant: avant.map((a) => ({ cle: a.cle, prenom: a.prenom, figurine: a.figurine?.src ?? null, proche: a.proche, vu: a.vu, reactions: cles(a.reactions) })),
    mots: ecrits
      .filter((e) => typeof e.t === "number")
      .slice(-FIL_VIDEOS.motsMontres)
      .map((e) => ({ id: e.id, q: e.q, prenom: e.prenom, texte: e.texte, t: e.t as number, le: e.le, moi: e.moi, proche: e.proche, figurine: e.figurine?.src ?? null })),
    reagi: total + (miennes.length ? 1 : 0),
    coms: ecrits.length,
    miennes: cles(miennes),
  };
  return { details };
}

/** 😂 Réagir à cette seconde : gardé pour ceux qui viendront après (si « réapparaître » est allumé). */
export async function reagirAuFil(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ ok?: true; garde?: boolean }>> {
  const r = reactionDuFil(p.cle);
  if (!r) return { error: "Quelle réaction ?", statut: 400 };
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  const t = Number(p.t);
  if (typeof p.t !== "number" || !Number.isFinite(t) || t < 0 || t > Math.max(v.duree, 0) + 5) return { error: "À quel moment de la vidéo ?", statut: 400 };
  const q = qui8(moi.id);
  if (await exclusion(supabase, q, maintenant)) return { error: PHRASES_SALONS.exclu, statut: 403 };
  // (douze par minute au plus, une toutes les 0,7 s : sa fiche les garde)
  const miennes = await mesReactionsVues(supabase, m, v.id, q, maintenant).catch(() => []);
  const recentes = miennes.map((x) => x.le).filter((le) => maintenant - le < 60_000);
  if (recentes.length >= FIL_VIDEOS.reactionsParMinute || (recentes.length && maintenant - Math.max(...recentes) < FIL_VIDEOS.ecartReactionMs)) return { error: "Doucement 🙂 Une réaction à la fois.", statut: 429 };
  const prenom = s(await prenomDe(supabase, moi).catch(() => "")) || "Quelqu’un";
  const garde = await noterVuAuSalon(supabase, m, { video: v.id, t: Math.round(t * 10) / 10 }, { q, h: moi.id, prenom }, r.cle, undefined, maintenant);
  return { ok: true, garde };
}

/** ✍️ Dire un mot pendant la vidéo : dans sa discussion (🌍), à sa seconde. */
export async function direAuFil(supabase: Supabase, moi: Habitant, p: Record<string, unknown>) {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return SANS_AGE;
  const v = await videoDuFil(supabase, m, p.id);
  if (!v) return { error: "Cette vidéo n’est plus dans le fil.", statut: 404 };
  return publierEcrit(supabase, moi, { id: v.id, texte: p.texte, accord: p.accord, ...(typeof p.t === "number" ? { t: p.t } : {}) });
}
