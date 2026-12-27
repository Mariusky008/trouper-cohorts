/**
 * ⭐ SES YOUTUBEURS PRÉFÉRÉS, CÔTÉ SERVEUR (`docs/univers/album.md` § 30.9). La liste : `mini-youtubeurs.ts`.
 *
 * Tout passe par les chaînes suivies de l'ancienne appli (`chaines-serveur.ts`) : une chaîne est lue une fois par nuit, quel que soit le
 * nombre de personnes qui la suivent (2 unités sur les 10 000 par jour), jamais par une recherche. Rangé dans `mini/<id>/chaines.json`.
 */
import { jourAvant, jourParis } from "@/lib/jour-paris";
import type { createAdminClient } from "@/lib/supabase/admin";
import { ID_CHAINE, PHRASES_CHAINES, chaineDuLien, type ChaineSuivie } from "./chaines";
import { mesChaines, nePlusSuivre, suivreChaine, trouverChaine, videosDeMesChaines } from "./chaines-serveur";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { dossier } from "./mini-clikme-serveur";
import type { VideoMini } from "./mini-videos";
import { YOUTUBEURS, YOUTUBEURS_MAX, youtubeurConnu } from "./mini-youtubeurs";
import { appeler, youtubeBranche } from "./selection-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
const CHEMIN_CONNUS = "decouvrir/youtubeurs-connus.json";
const SEMAINE = 7 * 86_400_000;
/** Combien de chaînes on peut chercher par son @nom, chaque jour. */
const CHERCHEES_PAR_JOUR = 20;

/** Ceux qu'on propose, avec leur photo de YouTube (redemandées une fois par semaine : 1 unité pour tous). */
export async function youtubeursConnus(supabase: Supabase): Promise<ChaineSuivie[]> {
  let { images = {}, le = "" } = await lireJson<{ images: Record<string, string>; le: string }>(supabase, CHEMIN_CONNUS);
  if (youtubeBranche() && !(Date.now() - Date.parse(le) < SEMAINE)) {
    try {
      const j = await appeler<{ items?: { id?: string; snippet?: { thumbnails?: Record<string, { url?: string } | undefined> } }[] }>("channels", { part: "snippet", id: YOUTUBEURS.map((y) => y.id).join(","), maxResults: "50" });
      images = { ...images, ...Object.fromEntries((j.items ?? []).flatMap((c) => ((u) => (c.id && u && /^https:\/\//.test(u) ? [[c.id, u]] : []))(c.snippet?.thumbnails?.medium?.url ?? c.snippet?.thumbnails?.default?.url))) };
      le = new Date().toISOString();
      await ecrireJson(supabase, CHEMIN_CONNUS, { images, le });
    } catch (e) {
      // (sans leur photo, leur nom suffit)
      console.error("[mini] youtubeurs connus", e instanceof Error ? e.message : e);
    }
  }
  return YOUTUBEURS.map(({ id, nom }) => ({ id, nom, ...(images[id] ? { image: images[id] } : {}) }));
}

/** « Un autre » : son @nom (avec ou sans le @), le lien de sa chaîne ou d'une de ses vidéos. */
export async function trouverYoutubeur(supabase: Supabase, c: Carnet, lien: unknown): Promise<{ chaine: ChaineSuivie } | Refus> {
  const t = typeof lien === "string" ? lien.trim() : "";
  const q = chaineDuLien(t) ?? chaineDuLien(`@${t.normalize("NFD").replace(/[\u0300-\u036f\s]/g, "")}`);
  if (!q) return { erreur: "Écris son @nom, ou colle le lien de sa chaîne.", statut: 400 };
  if (!youtubeBranche()) return { erreur: "YouTube ne répond pas. Réessaie plus tard.", statut: 503 };
  const jour = jourParis();
  const chemin = `${dossier(c.id)}/chaines-cherchees.json`;
  const avant = await lireJson<{ jour: string; n: number }>(supabase, chemin);
  const n = avant.jour === jour ? Number(avant.n) || 0 : 0;
  if (n >= CHERCHEES_PAR_JOUR) return { erreur: "Ça fait beaucoup pour aujourd’hui. Reviens demain.", statut: 429 };
  await ecrireJson(supabase, chemin, { jour, n: n + 1 });
  try {
    const chaine = await trouverChaine(q);
    return chaine ? { chaine } : { erreur: "Je ne trouve pas cette chaîne. Regarde son @nom sur YouTube.", statut: 404 };
  } catch (e) {
    console.error("[mini] trouver une chaîne", e instanceof Error ? e.message : e);
    return { erreur: "YouTube ne répond pas. Réessaie dans un instant.", statut: 502 };
  }
}

/** Les siens, trois au plus (aucun : il n'en a plus). */
export async function choisirYoutubeurs(supabase: Supabase, c: Carnet, v: unknown): Promise<Refus | null> {
  const ids = [...new Set(Array.isArray(v) ? v : [])];
  if (!Array.isArray(v) || ids.length > YOUTUBEURS_MAX || !ids.every((x): x is string => typeof x === "string" && ID_CHAINE.test(x))) return { erreur: "Trois, pas plus.", statut: 400 };
  const moi = { id: dossier(c.id) };
  for (const x of await mesChaines(supabase, moi.id)) if (!ids.includes(x.id)) await nePlusSuivre(supabase, moi, x.id);
  for (const id of ids) {
    const r = await suivreChaine(supabase, moi, { lien: id });
    if (r.error) return { erreur: r.error === PHRASES_CHAINES.retiree ? "Cette chaîne n’est pas possible ici." : "YouTube ne répond pas. Réessaie dans un instant.", statut: r.statut ?? 502 };
  }
  return null;
}

/**
 * Leurs nouvelles vidéos : sorties hier ou aujourd'hui ; le jour où il les choisit, celles de la semaine (il en voit tout de suite). La
 * dernière de chacun. Celles en hauteur n'ont pas leur place dans ce lecteur. `semaine` : toutes celles de la semaine, pour retrouver celle qu'il envoie.
 */
export async function mesNouvelles(supabase: Supabase, id: string, jour: string, semaine = false): Promise<{ youtubeurs: ChaineSuivie[]; nouvelles: VideoMini[] }> {
  const moi = dossier(id);
  const siennes = await mesChaines(supabase, moi);
  if (!siennes.length) return { youtubeurs: [], nouvelles: [] };
  const [toutes, { le }] = await Promise.all([videosDeMesChaines(supabase, moi, siennes), lireJson<{ le: string }>(supabase, `${moi}/chaines.json`)]);
  const depuis = semaine || (le && jourParis(new Date(le)) === jour) ? "" : jourAvant(jour, 1);
  const bonnes = toutes.filter((v) => !v.hauteur && jourParis(new Date(v.publiee)) >= depuis);
  return {
    youtubeurs: siennes.map((x) => ({ ...x, nom: youtubeurConnu(x.id)?.nom ?? x.nom })),
    nouvelles: (semaine ? bonnes : bonnes.filter((v, k) => bonnes.findIndex((x) => x.chaineId === v.chaineId) === k)).map(({ id, titre, chaine, duree }) => ({ id, titre, chaine, duree })),
  };
}
