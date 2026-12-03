/**
 * 🎭 LE FIL DES FIGURINES, CÔTÉ SERVEUR (lot F1 ; les règles : `videos-figurines.ts` ; le cahier :
 * `docs/univers/fil-figurines.md`).
 *
 * LE CHEMIN D'UNE VIDÉO (le même que celui des vidéos entre proches, `video-serveur.ts`) :
 *   1. `depotVideoFigurine` : une adresse signée pour SA vidéo, `videos-figurines/brut/<qui>-<id>.<ext>` — elle part tout
 *      droit du téléphone au seau privé (30 Mo au plus) ; Vercel ne la voit pas passer ;
 *   2. `publierVideoFigurine`, avec les trois images que le téléphone en a tirées : le serveur relit la vidéo une fois, lit
 *      sa durée dans son en-tête (une minute au plus), fait contrôler les trois images par le service de modération.
 *      Refusée : effacée. Acceptée : rangée (`videos-figurines/<maison>/<id>.<ext>`) avec sa vignette, et une ligne dans
 *      `clik_videos_figurines` (la migration du 3 décembre 2026, à appliquer à la main).
 *   3. `videosFigurinesDuJour` : celles de sa maison, d'aujourd'hui et d'hier, les plus récentes d'abord — UNE requête,
 *      lue quand on ouvre le fil, jamais en boucle.
 *
 * LE FREIN : `CLIKME_VIDEOS_FIGURINES=0` chez l'hébergeur — plus de publication ; celles qui sont parties restent.
 *
 * FICHIER SERVEUR.
 */
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import { enSilence, signaler } from "@/lib/signaler";
import type { Habitant } from "./habitant";
import { SEAU_FIGURINES, deposer, prenomDe, signer } from "./ma-figurine-serveur";
import { teteDeLaMaison } from "./ma-maison-serveur";
import { maisonDeMoi } from "./salons-ouverts-serveur";
import { poserProfil, qui8 } from "./talkie-serveur";
import { modererPhoto } from "./photo-serveur";
import { imageTiree } from "./video-serveur";
import { dureeDuMp4, dureeDuWebm, extVideo } from "./video";
import { souvenu } from "./memoire-courte";
import { PHRASES_VIDEOS_FIGURINES as P, VIDEOS_FIGURINES as V, questionDuJour, sujetValide, tropLongueFigurine, type IdSujet, type VideoFigurine } from "./videos-figurines";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T = object> = T & { error?: string; statut?: number; age?: true };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const TABLE = "clik_videos_figurines";
const TYPE: Record<string, string> = { mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm" };

/** 🛑 Le frein : `CLIKME_VIDEOS_FIGURINES=0` (plus de publication ; celles qui sont parties restent visibles). */
export const videosFigurinesOuvertes = () => s(process.env.CLIKME_VIDEOS_FIGURINES) !== "0";

const idValide = (x: unknown) => (typeof x === "string" && /^[a-z0-9]{12}$/.test(x) ? x : null);
const cheminBrut = (moi: string, id: string, ext: string) => `videos-figurines/brut/${qui8(moi)}-${id}.${ext}`;
const cheminVideo = (maison: string, id: string, ext: string) => `videos-figurines/${maison}/${id}.${ext}`;
const cheminVignette = (maison: string, id: string) => `videos-figurines/${maison}/${id}.webp`;

type Ligne = { id: string; h: string; maison: string; jour: string; le: number; chemin: string; vignette: string; duree: number; type: string; sujet: string | null; question: string | null; reponse_a: string | null; fiche: { prenom?: string; cle?: string } | null };

/** Combien il en a publié aujourd'hui ; `null` : la table n'existe pas encore (la migration n'est pas appliquée). */
async function publieesAujourdhui(supabase: Supabase, h: string, jour: string): Promise<number | null> {
  const { count, error } = await supabase.from(TABLE).select("id", { count: "exact", head: true }).eq("h", h).eq("jour", jour).eq("efface", false);
  if (error) {
    signaler("videos-figurines · compter", error);
    return null;
  }
  return count ?? 0;
}

/** Peut-il publier ? (le frein, son âge, la table, ses vidéos du jour) */
async function peutPublier(supabase: Supabase, moi: Habitant): Promise<Resultat<{ maison?: "adultes" | "jeunes"; jour?: string }>> {
  if (!videosFigurinesOuvertes()) return { error: P.ferme, statut: 404 };
  const maison = await maisonDeMoi(supabase, moi.id);
  if (!maison) return { error: P.age, statut: 403, age: true };
  const jour = jourParis();
  const n = await publieesAujourdhui(supabase, moi.id, jour);
  if (n === null) return { error: P.pasPrete, statut: 503 };
  if (n >= V.parJour) return { error: P.assez, statut: 429 };
  return { maison, jour };
}

/** 📤 OÙ DÉPOSER SA VIDÉO : une adresse signée, pour elle seule (un seul dépôt), et son identifiant. */
export async function depotVideoFigurine(supabase: Supabase, moi: Habitant, type: unknown): Promise<Resultat<{ seau?: string; chemin?: string; jeton?: string; id?: string }>> {
  const ext = extVideo(type);
  if (!ext) return { error: P.format, statut: 400 };
  const ok = await peutPublier(supabase, moi);
  if (ok.error) return ok;
  const id = randomUUID().replace(/-/g, "").slice(0, 12);
  const chemin = cheminBrut(moi.id, id, ext);
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).createSignedUploadUrl(chemin);
  if (error || !data?.token) return { error: P.partie, statut: 502 };
  return { seau: SEAU_FIGURINES, chemin: data.path ?? chemin, jeton: data.token, id };
}

/**
 * 🎭 IL PUBLIE SA VIDÉO (déposée), avec les trois images qu'il en a tirées : relue, sa durée lue, ses images contrôlées,
 * puis rangée avec sa vignette et une ligne dans la table. `duree` : celle que le téléphone a lue (seulement quand le
 * fichier ne la donne pas, comme certains WebM). `sujet` : la puce choisie avant de filmer (facultative).
 */
export async function publierVideoFigurine(supabase: Supabase, moi: Habitant, p: { id?: unknown; type?: unknown; duree?: unknown; images?: unknown; sujet?: unknown }): Promise<Resultat<{ video?: VideoFigurine }>> {
  const i = idValide(p.id);
  const ext = extVideo(p.type);
  if (!i || !ext) return { error: P.absente, statut: 400 };
  const tirees = Array.isArray(p.images) && p.images.length === V.images ? await Promise.all(p.images.map(imageTiree)) : [];
  if (tirees.length !== V.images || tirees.some((x) => !x)) return { error: P.images, statut: 400 };
  const imgs = tirees as { octets: Buffer; l: number; h: number }[];
  const ok = await peutPublier(supabase, moi);
  if (ok.error || !ok.maison || !ok.jour) return ok;
  const { maison, jour } = ok;
  const brut = cheminBrut(moi.id, i, ext);
  const effacerBrut = () => supabase.storage.from(SEAU_FIGURINES).remove([brut]).catch(() => undefined);

  // 1. relue (une fois) : elle est arrivée, pas trop lourde, et c'est bien une vidéo d'une minute au plus
  const { data: blob, error: absente } = await supabase.storage.from(SEAU_FIGURINES).download(brut);
  if (absente || !blob) return { error: P.absente, statut: 400 };
  if (blob.size > V.max) {
    await effacerBrut();
    return { error: P.lourde, statut: 413 };
  }
  const octets = new Uint8Array(await blob.arrayBuffer());
  const lue = ext === "webm" ? dureeDuWebm(octets) : dureeDuMp4(octets);
  const secondes = lue ?? (ext === "webm" && octets.length >= 4 && octets[0] === 0x1a && octets[1] === 0x45 && Number(p.duree) > 0 ? Number(p.duree) : null);
  if (secondes === null) {
    await effacerBrut();
    return { error: P.illisible, statut: 400 };
  }
  if (tropLongueFigurine(secondes)) {
    await effacerBrut();
    return { error: P.longue, statut: 413 };
  }
  if (secondes < V.dureeMin) {
    await effacerBrut();
    return { error: P.courte, statut: 400 };
  }
  // 2. contrôlée : ses trois images ; une refusée, elle ne part pas ; sans service, elle attend (il peut réessayer)
  const verdicts = await Promise.all(imgs.map((x) => modererPhoto(x.octets, "")));
  if (verdicts.includes("refus")) {
    await effacerBrut();
    return { error: P.refusee, statut: 422 };
  }
  if (verdicts.includes("panne")) return { error: P.injoignable, statut: 503 };

  // 3. rangée, avec sa vignette (l'image du milieu), et sa ligne
  const vignette = await sharp(imgs[1].octets).resize({ width: V.vignette, height: V.vignette, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  const cheminV = cheminVignette(maison, i);
  const chemin = cheminVideo(maison, i, ext);
  if (!(await deposer(supabase, cheminV, vignette, "image/webp"))) return { error: P.partie, statut: 502 };
  const { error: deplacee } = await supabase.storage.from(SEAU_FIGURINES).move(brut, chemin);
  if (deplacee) {
    await supabase.storage.from(SEAU_FIGURINES).remove([cheminV]).catch(() => undefined);
    return { error: P.partie, statut: 502 };
  }
  const sujet = sujetValide(p.sujet);
  const [prenom, cle] = await Promise.all([prenomDe(supabase, moi).catch(() => moi.prenom), poserProfil(supabase, moi.id).catch(() => "")]);
  const le = Date.now();
  const ligne: Ligne = {
    id: i,
    h: moi.id,
    maison,
    jour,
    le,
    chemin,
    vignette: cheminV,
    duree: Math.round(secondes * 10) / 10,
    type: TYPE[ext],
    sujet,
    question: sujet ? questionDuJour(sujet, jour) : null,
    reponse_a: null,
    fiche: { prenom: s(prenom), cle },
  };
  const { error } = await supabase.from(TABLE).insert(ligne);
  if (error) {
    signaler("videos-figurines · ranger", error);
    await supabase.storage.from(SEAU_FIGURINES).remove([chemin, cheminV]).catch(() => undefined);
    return { error: P.partie, statut: 502 };
  }
  const video = await vue(supabase, ligne, moi.id);
  return video ? { video } : { error: P.partie, statut: 502 };
}

/** Ce que le fil montre d'une ligne (ses adresses signées, gardées 24 h : le téléphone les reconnaît d'une fois à l'autre). */
async function vue(supabase: Supabase, l: Ligne, moi: string): Promise<VideoFigurine | null> {
  const [url, vignette, tete] = await Promise.all([signer(supabase, l.chemin), signer(supabase, l.vignette), souvenu(`tete-maison:${l.h}`, 600_000, () => teteDeLaMaison(supabase, l.h)).catch(() => null)]);
  if (!url || !vignette) return null;
  const sujet = sujetValide(l.sujet);
  return {
    id: l.id,
    prenom: s(l.fiche?.prenom) || "Quelqu’un",
    cle: s(l.fiche?.cle),
    ...(tete?.src ? { tete: tete.src } : {}),
    url,
    vignette,
    duree: Number(l.duree) || 0,
    ...(sujet ? { sujet: sujet as IdSujet } : {}),
    ...(l.question ? { question: s(l.question) } : {}),
    le: Number(l.le) || 0,
    ...(l.h === moi ? { moi: true as const } : {}),
  };
}

/**
 * 🎞️ LES VIDÉOS DE FIGURINES DE SA MAISON, d'aujourd'hui et d'hier, les plus récentes d'abord. Une requête ; `[]` tant que
 * la table n'existe pas (rien ne casse).
 */
export async function videosFigurinesDuJour(supabase: Supabase, moi: Habitant): Promise<Resultat<{ videos?: VideoFigurine[] }>> {
  const maison = await maisonDeMoi(supabase, moi.id);
  if (!maison) return { error: P.age, statut: 403, age: true };
  const jour = jourParis();
  const jours = Array.from({ length: V.jours }, (_, k) => jourAvant(jour, k));
  const { data, error } = await supabase.from(TABLE).select("id, h, maison, jour, le, chemin, vignette, duree, type, sujet, question, reponse_a, fiche").eq("maison", maison).in("jour", jours).eq("efface", false).order("le", { ascending: false }).limit(V.liste);
  if (error) {
    enSilence("videos-figurines · lire", null)(error);
    return { videos: [] };
  }
  const videos = await Promise.all(((data ?? []) as Ligne[]).map((l) => vue(supabase, l, moi.id).catch(() => null)));
  return { videos: videos.filter((v): v is VideoFigurine => Boolean(v)) };
}

/** 🗑️ Il efface SA vidéo : la ligne est marquée, les fichiers partent. */
export async function effacerVideoFigurine(supabase: Supabase, moi: Habitant, id: unknown): Promise<Resultat<{ ok?: true }>> {
  const i = idValide(id);
  if (!i) return { error: "Cette vidéo n’existe pas.", statut: 404 };
  const { data, error } = await supabase.from(TABLE).select("id, h, chemin, vignette").eq("id", i).maybeSingle();
  const l = data as Pick<Ligne, "id" | "h" | "chemin" | "vignette"> | null;
  if (error || !l || l.h !== moi.id) return { error: "Cette vidéo n’existe pas.", statut: 404 };
  const { error: e2 } = await supabase.from(TABLE).update({ efface: true }).eq("id", i).eq("h", moi.id);
  if (e2) return { error: "Elle n’a pas pu être effacée. Réessaie.", statut: 502 };
  await supabase.storage.from(SEAU_FIGURINES).remove([l.chemin, l.vignette]).catch(() => undefined);
  return { ok: true };
}
