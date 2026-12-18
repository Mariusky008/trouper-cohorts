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
import { PANCARTES_PAR_VIDEO, pancarteVideo } from "./creer";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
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
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { imageTiree } from "./video-serveur";
import { dureeDuMp4, dureeDuWebm, extVideo } from "./video";
import { garde, souvenu } from "./memoire-courte";
import { ID_SALLE_FIGURINE, PHRASES_VIDEOS_FIGURINES as P, VIDEOS_FIGURINES as V, idDeSalleFigurine, questionDuJour, sujetValide, tropLongueFigurine, type IdSujet, type VideoFigurine } from "./videos-figurines";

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

const CHAMPS = "id, h, maison, jour, le, chemin, vignette, duree, type, sujet, question, reponse_a, fiche";
export type Ligne = { id: string; h: string; maison: string; jour: string; le: number; chemin: string; vignette: string; duree: number; type: string; sujet: string | null; question: string | null; reponse_a: string | null; fiche: { prenom?: string; cle?: string } | null };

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
export async function publierVideoFigurine(
  supabase: Supabase,
  moi: Habitant,
  p: { id?: unknown; type?: unknown; duree?: unknown; images?: unknown; sujet?: unknown; reponse?: unknown; pancartes?: unknown },
  /** 🔥 (lot L5) une vidéo pour SA BANDE seule : rangée dans ce dossier privé, sans ligne dans la table (elle n'alimente pas le fil) */
  prive?: string,
): Promise<Resultat<{ video?: VideoFigurine; prive?: { chemin: string; vignette: string; duree: number } }>> {
  const i = idValide(p.id);
  const ext = extVideo(p.type);
  if (!i || !ext) return { error: P.absente, statut: 400 };
  // 🪧 (lot R8) les pancartes tenues dans la vidéo : relues comme celles de la salle (l'insulte part, le désaccord reste)
  if (p.pancartes != null) {
    if (!Array.isArray(p.pancartes) || p.pancartes.length > PANCARTES_PAR_VIDEO) return { error: "Trop de pancartes dans cette vidéo.", statut: 400 };
    for (const x of p.pancartes) {
      const r = pancarteVideo(x);
      if ("refus" in r) return { error: `Ta pancarte ne peut pas partir : ${r.refus}.`, statut: 400 };
    }
  }
  const tirees = Array.isArray(p.images) && p.images.length === V.images ? await Promise.all(p.images.map(imageTiree)) : [];
  if (tirees.length !== V.images || tirees.some((x) => !x)) return { error: P.images, statut: 400 };
  const imgs = tirees as { octets: Buffer; l: number; h: number }[];
  const ok = await peutPublier(supabase, moi);
  if (ok.error || !ok.maison || !ok.jour) return ok;
  const { maison, jour } = ok;
  // ↩ (lot F3) une réponse : à une vidéo de sa maison, encore là ; rangée sous la première de la conversation
  let cible: Ligne | null = null;
  let racine: string | null = null;
  if (!prive && p.reponse != null && p.reponse !== "") {
    cible = await uneLigne(supabase, p.reponse);
    if (!cible || cible.maison !== maison) return { error: P.repondreAbsente, statut: 404 };
    racine = cible.reponse_a ?? cible.id;
    const { count } = await supabase.from(TABLE).select("id", { count: "exact", head: true }).eq("reponse_a", racine).eq("efface", false);
    if ((count ?? 0) >= V.reponsesMax) return { error: P.repondreAssez, statut: 429 };
  }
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
  // (l'enregistreur d'un téléphone écrit souvent une vidéo « en morceaux » : l'iPhone met 0 s dans l'en-tête de son MP4,
  // Chrome n'en met aucune dans son WebM. Alors on prend la durée que le studio a mesurée, si c'est bien une vidéo.)
  const conteneur = ext === "webm" ? octets.length >= 4 && octets[0] === 0x1a && octets[1] === 0x45 : octets.length >= 12 && /^(ftyp|moov|mdat|wide|free|skip)$/.test(String.fromCharCode(...octets.subarray(4, 8)));
  const annoncee = Number(p.duree);
  const secondes = lue !== null && lue >= V.dureeMin ? lue : conteneur && Number.isFinite(annoncee) && annoncee > 0 ? annoncee : lue;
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
  const cheminV = prive ? `${prive}/${i}.webp` : cheminVignette(maison, i);
  const chemin = prive ? `${prive}/${i}.${ext}` : cheminVideo(maison, i, ext);
  if (!(await deposer(supabase, cheminV, vignette, "image/webp"))) return { error: P.partie, statut: 502 };
  const { error: deplacee } = await supabase.storage.from(SEAU_FIGURINES).move(brut, chemin);
  if (deplacee) {
    await supabase.storage.from(SEAU_FIGURINES).remove([cheminV]).catch(() => undefined);
    return { error: P.partie, statut: 502 };
  }
  // 🔥 pour sa bande : rangée à part, rien dans la table (ni le fil, ni ses vidéos du jour)
  if (prive) return { prive: { chemin, vignette: cheminV, duree: Math.round(secondes * 10) / 10 } };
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
    question: sujet && !racine ? questionDuJour(sujet, jour) : null,
    reponse_a: racine,
    fiche: { prenom: s(prenom), cle },
  };
  const { error } = await supabase.from(TABLE).insert(ligne);
  if (error) {
    signaler("videos-figurines · ranger", error);
    await supabase.storage.from(SEAU_FIGURINES).remove([chemin, cheminV]).catch(() => undefined);
    return { error: P.partie, statut: 502 };
  }
  const video = await vue(supabase, ligne, moi.id);
  if (!video) return { error: P.partie, statut: 502 };
  // 🔔 (lot F3) celui à qui il répond, et celui qui a lancé la conversation, sont prévenus (après la réponse)
  if (cible && racine) prevenirDeLaReponse(supabase, moi.id, s(prenom) || "Quelqu’un", cible, racine);
  return { video };
}

/** 🔔 « 🎭 Léa t'a répondu en vidéo » : à celui à qui il répond, et à celui qui a lancé la conversation (pas à lui-même). */
function prevenirDeLaReponse(supabase: Supabase, moi: string, prenom: string, cible: Ligne, racine: string) {
  const pour = new Set<string>([cible.h]);
  const lancee = async () => (racine === cible.id ? null : await uneLigne(supabase, racine));
  try {
    after(async () => {
      const r = await lancee().catch(() => null);
      if (r) pour.add(r.h);
      pour.delete(moi);
      await Promise.all(
        [...pour].map((h) =>
          prevenirUnHabitantAppli(supabase, h, { titre: `🎭 ${prenom} t’a répondu en vidéo`, corps: h === cible.h ? "Son Mini-moi te répond. Touche pour voir." : "Ta conversation continue. Touche pour voir.", url: `/collection?figurines=${racine}#decouvrir`, tag: `figurines-${racine}` }, "repondu").catch(() => "rien"),
        ),
      );
    });
  } catch {
    /* (hors d'une requête : pas de notification) */
  }
}

/** Une vidéo (pas effacée), par son identifiant. */
export async function uneLigne(supabase: Supabase, id: unknown): Promise<Ligne | null> {
  const i = idValide(id);
  if (!i) return null;
  const { data, error } = await supabase.from(TABLE).select(CHAMPS).eq("id", i).eq("efface", false).maybeSingle();
  return error ? null : ((data as Ligne | null) ?? null);
}

/** ↩ (lot F3) la vidéo à laquelle il va répondre (pour l'en-tête de la caméra) ; `null` : absente, ou d'une autre maison. */
export async function videoARepondre(supabase: Supabase, moi: Habitant, id: unknown): Promise<VideoFigurine | null> {
  const [l, maison] = await Promise.all([uneLigne(supabase, id), maisonDeMoi(supabase, moi.id)]);
  if (!l || !maison || l.maison !== maison) return null;
  return vue(supabase, l, moi.id);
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
 * 🎞️ LES CONVERSATIONS DE FIGURINES DE SA MAISON, d'aujourd'hui et d'hier : chaque vidéo qui en lance une, avec ses
 * réponses à la suite (lot F3), la conversation la plus vivante d'abord. Trois requêtes au plus, quand on ouvre l'onglet ;
 * `[]` tant que la table n'existe pas (rien ne casse).
 */
export async function videosFigurinesDuJour(supabase: Supabase, moi: Habitant): Promise<Resultat<{ videos?: VideoFigurine[] }>> {
  const maison = await maisonDeMoi(supabase, moi.id);
  if (!maison) return { error: P.age, statut: 403, age: true };
  const jour = jourParis();
  const jours = Array.from({ length: V.jours }, (_, k) => jourAvant(jour, k));
  const { data, error } = await supabase.from(TABLE).select(CHAMPS).eq("maison", maison).in("jour", jours).eq("efface", false).order("le", { ascending: false }).limit(V.liste * 2);
  if (error) {
    enSilence("videos-figurines · lire", null)(error);
    return { videos: [] };
  }
  const recentes = (data ?? []) as Ligne[];
  // (les conversations : la première vidéo de chacune, même plus ancienne, et toutes leurs réponses)
  const racines = [...new Set(recentes.map((l) => l.reponse_a ?? l.id))].slice(0, V.liste);
  const connues = new Map(recentes.map((l) => [l.id, l]));
  const manquent = racines.filter((r) => !connues.has(r));
  const [anciennes, reponses] = await Promise.all([
    manquent.length ? supabase.from(TABLE).select(CHAMPS).in("id", manquent).eq("efface", false) : Promise.resolve({ data: [] as Ligne[] }),
    racines.length ? supabase.from(TABLE).select(CHAMPS).in("reponse_a", racines).eq("efface", false).order("le", { ascending: true }).limit(V.liste * V.reponsesMax) : Promise.resolve({ data: [] as Ligne[] }),
  ]);
  for (const l of (anciennes.data ?? []) as Ligne[]) connues.set(l.id, l);
  const parRacine = new Map<string, Ligne[]>();
  for (const l of (reponses.data ?? []) as Ligne[]) if (l.reponse_a) parRacine.set(l.reponse_a, [...(parRacine.get(l.reponse_a) ?? []), l]);
  const conversations = racines
    .filter((r) => connues.has(r))
    .map((r) => ({ tete: connues.get(r) as Ligne, suite: parRacine.get(r) ?? [] }))
    .map((c) => ({ ...c, vive: Math.max(Number(c.tete.le) || 0, ...c.suite.map((x) => Number(x.le) || 0)) }))
    .sort((x, y) => y.vive - x.vive);
  const videos = await Promise.all(
    conversations.map(async (c) => {
      const [t, ...suite] = await Promise.all([vue(supabase, c.tete, moi.id), ...c.suite.map((x) => vue(supabase, x, moi.id))]).catch(() => [null]);
      if (!t) return null;
      const ok = suite.filter((v): v is VideoFigurine => Boolean(v));
      return ok.length ? { ...t, reponses: ok } : t;
    }),
  );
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

/**
 * 🛋️ (lot F2b) Une conversation de figurines vue par la salle du fil (`fil-videos-serveur.ts`, `videoDuFil`) : son
 * identifiant de salle (« f » et dix chiffres de sa première vidéo), seulement dans sa maison. Sa durée : toute la
 * conversation, les réponses à la suite. Gardée 30 s sur ce serveur (la salle la demande à chaque pouls).
 */
export async function salleDeFigurine(supabase: Supabase, maison: string, id: string): Promise<{ id: string; titre: string; chaine: string; duree: number; salleFigurine: true } | null> {
  if (!ID_SALLE_FIGURINE.test(id)) return null;
  return souvenu(`salle-figurine:${maison}:${id}`, garde(30_000), async () => {
    const x = id.slice(1);
    // (les uuid se rangent comme leurs chiffres : tous ceux qui commencent par ces dix-là)
    const bas = `${x.slice(0, 8)}-${x.slice(8, 10)}00-0000-0000-000000000000`;
    const haut = `${x.slice(0, 8)}-${x.slice(8, 10)}ff-ffff-ffff-ffffffffffff`;
    const { data, error } = await supabase.from(TABLE).select("id, duree, question, fiche").eq("maison", maison).eq("efface", false).is("reponse_a", null).gte("id", bas).lte("id", haut).limit(2);
    if (error) throw error;
    const r = ((data ?? []) as Pick<Ligne, "id" | "duree" | "question" | "fiche">[]).find((l) => idDeSalleFigurine(l.id) === id);
    if (!r) return null;
    const { data: reps, error: e2 } = await supabase.from(TABLE).select("duree").eq("reponse_a", r.id).eq("efface", false).limit(V.reponsesMax);
    if (e2) throw e2;
    const duree = (Number(r.duree) || 0) + ((reps ?? []) as { duree: number }[]).reduce((n, l) => n + (Number(l.duree) || 0), 0);
    const prenom = s(r.fiche?.prenom) || "Quelqu’un";
    return { id, titre: s(r.question) || `🎭 ${prenom}`, chaine: prenom, duree: Math.round(duree * 10) / 10, salleFigurine: true as const };
  }).catch(() => null);
}
