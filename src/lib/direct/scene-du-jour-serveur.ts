/**
 * 🎭 LA SCÈNE DU JOUR, CÔTÉ SERVEUR (`docs/univers/scene-du-jour.md`, la règle : `scene-du-jour.ts`).
 *
 * LE SEAU (privé, `figurines-clients`) :
 *   · `<habitant>/scene/<jour>.json` = { jour, humeur, pour, le } : sa scène du jour (elle naît avec son humeur) ;
 *   · `<habitant>/scene/<jour>/entrees/<ami>.json` = { geste, le } : un ami y est entré (un fichier par ami : deux amis
 *     qui entrent en même temps ne s'écrasent pas ; un ami qui rentre change son geste) ;
 *   · 🔗 (lot SC2) `scenes-liens/<id>.json` = { h, jour } : le lien WhatsApp de sa scène (un par jour, gardé dans sa
 *     fiche, `lien`) ; `<habitant>/scene/<jour>/invites/<jeton>.json` = { geste, le, prenom } : un invité sans compte
 *     entré par ce lien (son jeton : le cookie `clikme_scene_invite` de son téléphone).
 *
 * Rien ne tourne seul : pas de cron, 21 h se lit à l'heure de la demande. Une scène ne se voit qu'entre amis des deux
 * côtés (ceux qui se sont ajoutés tous les deux, comme une conversation).
 *
 * FICHIER SERVEUR.
 */
import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import type { Habitant } from "./habitant";
import { deposer, depotDans, ecrireJson, lireJson, prochesDe, SEAU_FIGURINES, signer } from "./ma-figurine-serveur";
import { adressePhotoDecor, photoAFaire, photoFaite } from "./scenes-photo-serveur";
import { figurineVue, hDeCle, imageDeSonHumeur, poserProfil } from "./talkie-serveur";
import { prevenirUneFoisParJour, prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { motInterdit } from "./mots-interdits";
import { posesDeSceneAFaire, posesDeSceneDe } from "./poses-figurine-serveur";
import { rushesFaits, rushVu } from "./rushes-serveur";
import { humeurDe, humeurValide } from "./rituel";
import type { Humeur } from "./ma-figurine";
import {
  FIGURINE_DE_DEPART,
  PHRASES_SCENE,
  SCENE,
  apresLeClip as apresLHeure,
  decorValide,
  effetValide,
  envieValide,
  phraseLue,
  poseDeScene,
  motSceneLu,
  notifMot,
  SCENES_PUBLIQUES_MAX,
  type MotVue,
  REACTIONS_RUSH,
  reactionRushValide,
  type CleReactionRush,
  type ReactionRushVue,
  ENTREES_RUSH,
  entreeRushDe,
  entreeRushValide,
  type CleEntreeRush,
  type RushScene,
  RUSHES_DE_L_HUMEUR,
  RUSHES_POUR_ENTRER,
  rushesDeLHumeur,
  RUSHES_DE_REPONSE,
  passageDe,
  passageValide,
  type ClePassage,
  surpriseLue,
  type CleEffetScene,
  idLienValide,
  type CleDecorScene,
  type CleEnvieScene,
  notifInvite,
  prenomInviteLu,
  type SceneDuLien,
  entreesRangees,
  gesteDe,
  gesteValide,
  notifEntree,
  notifNouvelleScene,
  pourLu,
  scenesRangees,
  voitLaScene,
  type CleGesteScene,
  type EntreeVue,
  type PourScene,
  type QuiScene,
  type SceneVue,
  type ScenesDuJour,
  type VideoScene,
  SCENE_STUDIO,
  SCENE_ICI,
  FORMATS_VOIX,
  nomPhotoIci,
  voixLue,
  type VoixScene,
} from "./scene-du-jour";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

/** 🎥 (lot SC5b) une vidéo de la scène, par ses fichiers (dans `<h>/scene/<jour>/films`, jamais dans le fil). */
type FilmScene = { chemin: string; vignette: string; duree: number };
type FicheScene = { jour: string; humeur: Humeur; pour: PourScene; le: string; public?: true; lien?: string; decor?: CleDecorScene; envie?: CleEnvieScene; video?: FilmScene; surprise?: number; phrase?: string; effet?: CleEffetScene; /** 📷 (lot SM3) */ ici?: string; voix?: { nom: string; duree: number }; /** 📸 (DP2) sa photo de ce décor est faite (la clé du décor) */ photo?: string };
const dossierFilms = (h: string, jour: string) => `${h}/scene/${jour}/films`;
function filmLu(x: unknown, dossier: string): FilmScene | null {
  const f = (x ?? {}) as Partial<FilmScene>;
  const chemin = s(f.chemin);
  const vignette = s(f.vignette);
  const duree = Number(f.duree);
  return chemin.startsWith(`${dossier}/`) && vignette.startsWith(`${dossier}/`) && Number.isFinite(duree) && duree > 0 ? { chemin, vignette, duree } : null;
}
async function videoVue(supabase: Supabase, f: FilmScene | null | undefined): Promise<VideoScene | null> {
  if (!f) return null;
  const [url, vignette] = await Promise.all([signer(supabase, f.chemin), signer(supabase, f.vignette)]);
  return url ? { url, vignette, duree: f.duree } : null;
}
export const cheminScene = (h: string, jour: string) => `${h}/scene/${jour}.json`;
/** 📷 (lot SM3) la photo « Là où je suis » et sa voix, à côté de sa scène */
export const cheminIci = (h: string, jour: string, nom: string) => `${h}/scene/${jour}/${nom}`;
async function iciVue(supabase: Supabase, h: string, f: FicheScene): Promise<{ ici?: string; voix?: VoixScene }> {
  const [ici, voix] = await Promise.all([f.ici ? signer(supabase, cheminIci(h, f.jour, f.ici)).catch(() => "") : "", f.voix ? signer(supabase, cheminIci(h, f.jour, f.voix.nom)).catch(() => "") : ""]);
  return { ...(ici ? { ici } : {}), ...(voix && f.voix ? { voix: { url: voix, duree: f.voix.duree } } : {}) };
}
const dossierEntrees = (h: string, jour: string) => `${h}/scene/${jour}/entrees`;
const cheminEntree = (h: string, jour: string, ami: string) => `${dossierEntrees(h, jour)}/${ami}.json`;
/** ↩ (P3) la réponse de celui dont c'est la scène à un passage (un fichier par ami). */
const cheminReponse = (h: string, jour: string, ami: string) => `${h}/scene/${jour}/reponses/${ami}.json`;
/**
 * L'heure du clip : 21 h, sauf `CLIKME_SCENE_HEURE` sur Vercel (de 0 à 23 : changer l'heure sans déployer, et les essais,
 * qui la mettent à 0 pour voir le soir à toute heure). Les phrases disent « 21 h » : à changer avec elle.
 */
export function heureDuClip(): number {
  const h = Number(process.env.CLIKME_SCENE_HEURE);
  return Number.isInteger(h) && h >= 0 && h <= 23 && String(process.env.CLIKME_SCENE_HEURE).trim() !== "" ? h : SCENE.heureClip;
}
const apresLeClip = () => apresLHeure(new Date(), heureDuClip());
/** Sa clé de profil (la même que `poserProfil`, sans écrire sa fiche : elle l'est déjà pour ses amis). */
const cleProfil = (h: string) => createHash("sha256").update(`clikme-profil:${h}`).digest("hex").slice(0, 16);
/** L'adresse de l'onglet, pour les notifications. */
const ADRESSE_ONGLET = "/collection#figurines";

/** Sa scène d'aujourd'hui, ou `null`. */
async function lireScene(supabase: Supabase, h: string, jour: string): Promise<FicheScene | null> {
  const f = await lireJson<FicheScene>(supabase, cheminScene(h, jour));
  const humeur = humeurValide(f.humeur);
  if (f.jour !== jour || !humeur) return null;
  const lien = idLienValide(f.lien);
  const decor = decorValide(f.decor);
  const envie = envieValide(f.envie);
  const video = filmLu(f.video, dossierFilms(h, jour));
  // (🎬 lot SM1 : sa surprise, sa phrase, son effet — tout facultatif)
  const surprise = surpriseLue(f.surprise, decor);
  const phrase = phraseLue(f.phrase);
  const effet = effetValide(f.effet);
  const ici = nomPhotoIci(f.ici);
  const voix = voixLue(f.voix);
  return {
    jour,
    humeur,
    pour: pourLu(f.pour),
    le: s(f.le) || new Date().toISOString(),
    // (🌍 lot FA3 : « Tout le monde », seulement avec tous ses amis)
    ...(f.public === true && pourLu(f.pour) === "amis" ? { public: true as const } : {}),
    ...(lien ? { lien } : {}),
    ...(decor && decor !== "piece" ? { decor } : {}),
    ...(envie ? { envie } : {}),
    ...(video ? { video } : {}),
    ...(surprise ? { surprise } : {}),
    ...(phrase ? { phrase } : {}),
    ...(effet ? { effet } : {}),
    ...(ici ? { ici } : {}),
    ...(voix ? { voix } : {}),
  };
}

/** Ses amis des deux côtés (ils se sont ajoutés tous les deux). */
export async function amisDe(supabase: Supabase, h: string): Promise<string[]> {
  const miens = [...(await prochesDe(supabase, h))].filter((p) => p !== h).slice(0, SCENE.amisMax);
  const leurs = await Promise.all(miens.map((p) => prochesDe(supabase, p).catch(() => new Set<string>())));
  return miens.filter((_, i) => leurs[i].has(h));
}

export const cacheQui = () => new Map<string, Promise<QuiScene | null>>();
export function quiEst(supabase: Supabase, h: string, cache: Map<string, Promise<QuiScene | null>>): Promise<QuiScene | null> {
  let p = cache.get(h);
  if (!p) {
    p = Promise.all([figurineVue(supabase, h, false), poserProfil(supabase, h)])
      .then(([f, cle]) => (f ? { cle, prenom: f.prenom || "Ton ami", image: f.neutre } : null))
      .catch(() => null);
    cache.set(h, p);
  }
  return p;
}

/** Les entrées d'une scène (identifiants des amis entrés, leur geste). */
type EntreeBrute = { de: string; geste: CleGesteScene; le: string; video?: FilmScene; rush?: CleEntreeRush; passage?: ClePassage; dit?: string; voix?: { nom: string; duree: number }; pancarte?: true };
async function entreesDe(supabase: Supabase, h: string, jour: string): Promise<EntreeBrute[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierEntrees(h, jour), { limit: 100 });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => /^([0-9a-f-]{36})\.json$/.exec(s(f.name))?.[1] ?? "").filter(Boolean);
  const l = await Promise.all(
    ids.map(async (de) => {
      const f = await lireJson<{ geste?: string; le?: string; video?: unknown; rush?: unknown; passage?: unknown; dit?: unknown; voix?: unknown; pancarte?: unknown }>(supabase, cheminEntree(h, jour, de));
      const geste = gesteValide(f.geste);
      const video = filmLu(f.video, dossierFilms(h, jour));
      const rush = entreeRushValide(f.rush);
      // (🎬 P3 : son passage — l'action, sa phrase, sa voix déposée chez lui)
      const passage = passageValide(f.passage);
      const dit = passage ? motSceneLu(f.dit) : "";
      const voix = passage ? voixLue(f.voix) : null;
      return geste ? { de, geste, le: s(f.le), ...(video ? { video } : {}), ...(rush ? { rush } : {}), ...(passage ? { passage } : {}), ...(dit ? { dit } : {}), ...(voix ? { voix } : {}), ...(dit && f.pancarte === true ? { pancarte: true as const } : {}) } : null;
    }),
  );
  return l.filter((x): x is EntreeBrute => Boolean(x));
}

/** 🟩 (P2) Son rush vert d'humeur (le premier tourné de la liste), pour le jouer dans sa scène. */
async function vivantDe(supabase: Supabase, h: string, humeur: string): Promise<RushScene | null> {
  for (const cle of rushesDeLHumeur(humeur)) {
    const r = await rushVu(supabase, h, cle).catch(() => null);
    if (r?.vert) return { cle, ...r };
  }
  return null;
}
/** 🎬 (P3) Ses rushes verts de réponse aux passages, par clé. */
export async function reponsesDe(supabase: Supabase, h: string): Promise<Record<string, RushScene>> {
  const vus = await Promise.all(RUSHES_DE_REPONSE.map(async (cle) => ({ cle, r: await rushVu(supabase, h, cle).catch(() => null) })));
  return Object.fromEntries(vus.filter((x) => x.r?.vert).map((x) => [x.cle, { cle: x.cle, ...x.r! }]));
}
/** 🟩 (P2) Tous ses rushes verts d'humeur, par clé (pour faire sa scène et changer d'humeur sans attendre). */
async function mesVivantsDe(supabase: Supabase, h: string): Promise<Record<string, RushScene>> {
  // (🎭 FR3 : aussi ceux dont on entre chez un ami, pour la grille de « 🎭 Entrer »)
  const cles = [...new Set([...Object.values(RUSHES_DE_L_HUMEUR).flat(), ...RUSHES_POUR_ENTRER])];
  const vus = await Promise.all(cles.map(async (cle) => ({ cle, r: await rushVu(supabase, h, cle).catch(() => null) })));
  return Object.fromEntries(vus.filter((x) => x.r?.vert).map((x) => [x.cle, { cle: x.cle, ...x.r! }]));
}

/** 🎬 (FJ3) Son rush à lui, pour le face à face : « parle debout » (tourné vers la droite, vers ses amis), sinon « parle vers la droite ». */
async function faceAFace(supabase: Supabase, h: string): Promise<RushScene | null> {
  for (const cle of ["debout", "d34"]) {
    const r = await rushVu(supabase, h, cle).catch(() => null);
    if (r) return { cle, ...r };
  }
  return null;
}

// ─── 💬 (lot FA2) LES MOTS SOUS UNE SCÈNE : un fichier par auteur (`mots/<id>.json`, ses cinq derniers mots) ───
const dossierMots = (h: string, jour: string) => `${h}/scene/${jour}/mots`;
const cheminMots = (h: string, jour: string, de: string) => `${dossierMots(h, jour)}/${de}.json`;
const MOTS_PAR_AUTEUR = 5;
type MotBrut = { de: string; texte: string; le: string };
async function motsDe(supabase: Supabase, h: string, jour: string): Promise<MotBrut[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierMots(h, jour), { limit: 100 });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => /^([0-9a-f-]{36})\.json$/.exec(s(f.name))?.[1] ?? "").filter(Boolean);
  const l = await Promise.all(
    ids.map(async (de) => {
      const f = await lireJson<{ mots?: { t?: unknown; le?: unknown }[] }>(supabase, cheminMots(h, jour, de));
      return (Array.isArray(f.mots) ? f.mots : []).map((m) => ({ de, texte: motSceneLu(m.t), le: s(m.le) })).filter((m) => m.texte && m.le);
    }),
  );
  return l.flat().sort((a, b) => a.le.localeCompare(b.le)).slice(-40);
}

// ─── 🎬 (FJ1) LES RÉACTIONS AVEC SA FIGURINE : un fichier par personne (`reactions/<id>.json` = { rush, le }) ───
const dossierReactions = (h: string, jour: string) => `${h}/scene/${jour}/reactions`;
const cheminReaction = (h: string, jour: string, de: string) => `${dossierReactions(h, jour)}/${de}.json`;
type ReactionBrute = { de: string; rush: CleReactionRush; le: string };
async function reactionsDe(supabase: Supabase, h: string, jour: string): Promise<ReactionBrute[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierReactions(h, jour), { limit: 100 });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => /^([0-9a-f-]{36})\.json$/.exec(s(f.name))?.[1] ?? "").filter(Boolean);
  const l = await Promise.all(
    ids.slice(0, 40).map(async (de) => {
      const f = await lireJson<{ rush?: string; le?: string }>(supabase, cheminReaction(h, jour, de));
      const rush = reactionRushValide(f.rush);
      return rush ? { de, rush, le: s(f.le) } : null;
    }),
  );
  return l.filter((x): x is ReactionBrute => Boolean(x)).sort((a, b) => a.le.localeCompare(b.le));
}

const dossierInvites = (h: string, jour: string) => `${h}/scene/${jour}/invites`;
const JETON = /^[0-9a-f]{32}$/;
export const jetonInviteValide = (x: unknown): string | null => (typeof x === "string" && JETON.test(x) ? x : null);
export const nouveauJetonInvite = () => randomBytes(16).toString("hex");
type Invite = { jeton: string; geste: CleGesteScene; le: string; prenom: string };
/** 🔗 Les invités sans compte entrés par le lien. */
async function invitesDe(supabase: Supabase, h: string, jour: string): Promise<Invite[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierInvites(h, jour), { limit: 100 });
  const jetons = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => /^([0-9a-f]{32})\.json$/.exec(s(f.name))?.[1] ?? "").filter(Boolean);
  const l = await Promise.all(
    jetons.slice(0, SCENE.invitesMax).map(async (jeton) => {
      const f = await lireJson<{ geste?: string; le?: string; prenom?: string }>(supabase, `${dossierInvites(h, jour)}/${jeton}.json`);
      const geste = gesteValide(f.geste);
      return geste ? { jeton, geste, le: s(f.le), prenom: prenomInviteLu(f.prenom) } : null;
    }),
  );
  return l.filter((x): x is Invite => Boolean(x));
}
const entreeInvite = (i: Invite, moi = false): EntreeVue => ({
  de: { cle: `invite-${i.jeton.slice(0, 10)}`, prenom: i.prenom || PHRASES_SCENE.invite, image: FIGURINE_DE_DEPART },
  geste: i.geste,
  le: i.le,
  invite: true,
  ...(moi ? { moi: true as const } : {}),
});

/** Une scène, telle que la page la montre. `moi` : celui qui regarde. */
async function vue(supabase: Supabase, h: string, f: FicheScene, moi: string, amisDeLui: Set<string> | null, cache: Map<string, Promise<QuiScene | null>>): Promise<SceneVue | null> {
  const [de, tete, brutes, invites, poses, motsBruts, iciEtVoix, reactionsBrutes] = await Promise.all([
    quiEst(supabase, h, cache),
    imageDeSonHumeur(supabase, h, f.humeur).catch(() => ""),
    entreesDe(supabase, h, f.jour),
    // (🔗 les invités du lien : seulement chez lui, qui a envoyé le lien)
    h === moi ? invitesDe(supabase, h, f.jour).catch(() => []) : Promise.resolve([]),
    // (🧍 lot SM2 : seulement la pose de cette scène, si elle est faite)
    posesDeSceneDe(supabase, h, [poseDeScene(f.decor, f.surprise, f.humeur)]).catch(() => ({})),
    motsDe(supabase, h, f.jour).catch(() => [] as MotBrut[]),
    iciVue(supabase, h, f),
    reactionsDe(supabase, h, f.jour).catch(() => [] as ReactionBrute[]),
  ]);
  if (!de) return null;
  // (🎬 FJ1 : leur rush en boucle ; un rush effacé depuis, ou un ancien ami : la réaction s'en va)
  const reactions = (
    await Promise.all(
      reactionsBrutes
        .filter((r) => !amisDeLui || r.de === h || amisDeLui.has(r.de) || f.public)
        .map(async (r): Promise<ReactionRushVue | null> => {
          const [q, v] = await Promise.all([quiEst(supabase, r.de, cache), rushVu(supabase, r.de, r.rush).catch(() => null)]);
          return q && v ? { de: q, rush: r.rush, le: r.le, ...v, ...(r.de === moi ? { moi: true as const } : {}) } : null;
        }),
    )
  ).filter((r): r is ReactionRushVue => Boolean(r));
  const mots = (
    await Promise.all(motsBruts.map(async (m): Promise<MotVue | null> => {
      const q = await quiEst(supabase, m.de, cache);
      return q ? { de: q, texte: m.texte, le: m.le, ...(m.de === moi ? { moi: true as const } : {}) } : null;
    }))
  ).filter((m): m is MotVue => Boolean(m));
  // (seuls ses amis d'aujourd'hui comptent : un ancien ami retiré n'est plus dans la scène)
  const gardees = amisDeLui ? brutes.filter((e) => amisDeLui.has(e.de)) : brutes;
  const entrees = (
    await Promise.all(
      gardees.map(async (e): Promise<EntreeVue | null> => {
        const action = passageDe(e.passage);
        const [q, video, r, pr, voixUrl, reponse] = await Promise.all([
          quiEst(supabase, e.de, cache),
          videoVue(supabase, e.video).catch(() => null),
          e.rush ? rushVu(supabase, e.de, e.rush).catch(() => null) : Promise.resolve(null),
          // (🎬 P3 : le rush vert de son action, s'il est tourné ; sinon sa figurine en image)
          action ? rushVu(supabase, e.de, action.ami).catch(() => null) : Promise.resolve(null),
          e.voix ? signer(supabase, cheminIci(e.de, f.jour, e.voix.nom), 86_400).catch(() => "") : Promise.resolve(""),
          action ? lireJson<{ texte?: unknown }>(supabase, cheminReponse(h, f.jour, e.de)).then((x) => motSceneLu(x.texte)).catch(() => "") : Promise.resolve(""),
        ]);
        // (🎬 FJ3 : son rush, s'il est toujours là ; sinon il reste entré avec son geste)
        const rush: RushScene | null = r && e.rush ? { cle: e.rush, ...r } : null;
        const passageRush: RushScene | null = action && pr?.vert ? { cle: action.ami, ...pr } : null;
        return q
          ? {
              de: q,
              geste: e.geste,
              le: e.le,
              ...(e.de === moi ? { moi: true as const } : {}),
              ...(video ? { video } : {}),
              ...(rush ? { rush } : {}),
              ...(action ? { passage: action.cle } : {}),
              ...(e.dit ? { dit: e.dit } : {}),
              ...(e.pancarte ? { pancarte: true as const } : {}),
              ...(voixUrl && e.voix ? { voix: { url: voixUrl, duree: e.voix.duree } } : {}),
              ...(passageRush ? { passageRush } : {}),
              ...(reponse ? { reponse } : {}),
            }
          : null;
      }),
    )
  ).filter((e): e is EntreeVue => Boolean(e));
  const lui = h === moi;
  const [video, face, vivant, photo, reponses] = await Promise.all([
    videoVue(supabase, f.video).catch(() => null),
    // (🎬 FJ3 : un ami est entré avec son rush → le face à face, avec le sien s'il est tourné)
    entrees.some((e) => e.rush) ? faceAFace(supabase, h) : Promise.resolve(null),
    // (🟩 P2 : sa figurine vivante, sauf sur sa photo « Là où je suis »)
    f.ici ? Promise.resolve(null) : vivantDe(supabase, h, f.humeur).catch(() => null),
    // (📸 DP2 : sa scène en photo dans ce décor, si elle est faite)
    f.ici ? Promise.resolve("") : adressePhotoDecor(supabase, h, f.photo, f.decor),
    // (🎬 P3 : un passage → ses rushes verts de réponse)
    entrees.some((e) => e.passage) && !f.ici ? reponsesDe(supabase, h).catch(() => ({}) as Record<string, RushScene>) : Promise.resolve({} as Record<string, RushScene>),
  ]);
  const seulement = lui && f.pour !== "amis" ? (await Promise.all(f.pour.map((p) => quiEst(supabase, p, cache)))).filter((q): q is QuiScene => Boolean(q)) : [];
  return {
    de,
    humeur: f.humeur,
    tete,
    le: f.le,
    ...(f.pour !== "amis" ? { prive: true as const } : {}),
    ...(seulement.length ? { seulement } : {}),
    entrees: entreesRangees([...entrees, ...invites.map((i) => entreeInvite(i))]),
    ...(lui ? { moi: true as const } : {}),
    ...(f.decor ? { decor: f.decor } : {}),
    ...(photo ? { photo } : {}),
    ...(f.envie ? { envie: f.envie } : {}),
    ...(video ? { video } : {}),
    ...(f.surprise ? { surprise: f.surprise } : {}),
    ...(f.phrase ? { phrase: f.phrase } : {}),
    ...(f.effet ? { effet: f.effet } : {}),
    ...(Object.keys(poses).length ? { poses } : {}),
    ...(mots.length ? { mots } : {}),
    ...(reactions.length ? { reactions } : {}),
    ...(face ? { face } : {}),
    ...(vivant ? { vivant } : {}),
    ...(Object.keys(reponses).length ? { reponses } : {}),
    ...(f.public ? { public: true as const } : {}),
    ...iciEtVoix,
  };
}

/**
 * 💬 (lot FA2) UN MOT SOUS UNE SCÈNE : la sienne (`cle` absente ou « moi »), ou celle d'un ami qui la lui montre. Son
 * ami est prévenu (une notification par personne et par jour, remplacée ensuite).
 */
export async function ecrireUnMot(supabase: Supabase, moi: Habitant, cle: unknown, texte: unknown): Promise<{ scene?: SceneVue; error?: string; statut?: number; prevenir?: () => Promise<unknown> }> {
  const t = motSceneLu(texte);
  if (!t) return { error: "Écris un mot.", statut: 400 };
  if (motInterdit(t)) return { error: "Ce mot ne peut pas partir.", statut: 400 };
  const h = cle === undefined || cle === null || cle === "moi" ? moi.id : await hDeCle(supabase, cle);
  if (!h) return { error: "Cette scène n’existe pas.", statut: 404 };
  const jour = jourParis();
  const [f, amis, moiFig] = await Promise.all([lireScene(supabase, h, jour), amisDe(supabase, h), figurineVue(supabase, moi.id, false)]);
  if (!moiFig) return { error: "Crée d’abord ton Mini-moi.", statut: 403 };
  if (!f) return { error: "Cette scène n’existe plus.", statut: 404 };
  const ami = amis.includes(moi.id) && voitLaScene(f.pour, moi.id);
  // (🌍 lot FA3 : sous une scène « Tout le monde », un inconnu majeur peut écrire)
  const inconnuPermis = !ami && f.public && (await sesDixHuitAns(supabase, moi.id).catch(() => null)) === true;
  if (h !== moi.id && !ami && !inconnuPermis) return { error: "Cette scène n’existe plus.", statut: 404 };
  const avant = await lireJson<{ mots?: { t?: unknown; le?: unknown }[] }>(supabase, cheminMots(h, jour, moi.id));
  const mots = [...(Array.isArray(avant.mots) ? avant.mots : []), { t, le: new Date().toISOString() }].slice(-MOTS_PAR_AUTEUR);
  if (!(await ecrireJson(supabase, cheminMots(h, jour, moi.id), { mots }))) return { error: "Ton mot n’est pas parti. Réessaie.", statut: 502 };
  const scene = await vue(supabase, h, f, moi.id, new Set(amis), cacheQui());
  if (h === moi.id) return scene ? { scene } : { error: "Ton Mini-moi est introuvable.", statut: 404 };
  const n = notifMot(moiFig.prenom || "Ton ami");
  return { ...(scene ? { scene } : {}), prevenir: () => prevenirUnHabitantAppli(supabase, h, { ...n, url: ADRESSE_ONGLET, tag: `scene-mot-${jour}-${moi.id.slice(0, 8)}` }, "proches") };
}

/**
 * 🎬 (FJ1) RÉAGIR AVEC SA FIGURINE sous une scène (la sienne, celle d'un ami, ou une scène « Tout le monde » entre
 * majeurs : les mêmes que pour un mot) : un de ses rushes tournés. `rush` vide : il retire sa réaction. Personne n'est
 * prévenu (un geste léger, comme un emoji).
 */
export async function reagirAvecSaFigurine(supabase: Supabase, moi: Habitant, cle: unknown, rush: unknown): Promise<{ scene?: SceneVue; error?: string; statut?: number }> {
  const r = rush === "" || rush === null ? null : reactionRushValide(rush);
  if (r === null && rush !== "" && rush !== null) return { error: "Choisis une réaction.", statut: 400 };
  const h = cle === undefined || cle === null || cle === "moi" ? moi.id : await hDeCle(supabase, cle);
  if (!h) return { error: "Cette scène n’existe pas.", statut: 404 };
  const jour = jourParis();
  const [f, amis, moiFig] = await Promise.all([lireScene(supabase, h, jour), amisDe(supabase, h), figurineVue(supabase, moi.id, false)]);
  if (!moiFig) return { error: "Crée d’abord ton Mini-moi.", statut: 403 };
  if (!f) return { error: "Cette scène n’existe plus.", statut: 404 };
  const ami = amis.includes(moi.id) && voitLaScene(f.pour, moi.id);
  const inconnuPermis = !ami && f.public && (await sesDixHuitAns(supabase, moi.id).catch(() => null)) === true;
  if (h !== moi.id && !ami && !inconnuPermis) return { error: "Cette scène n’existe plus.", statut: 404 };
  if (r && !(await rushVu(supabase, moi.id, r).catch(() => null))) return { error: "Ce plan de ton Mini-moi n’est pas encore tourné.", statut: 409 };
  const ok = r ? await ecrireJson(supabase, cheminReaction(h, jour, moi.id), { rush: r, le: new Date().toISOString() }) : await supabase.storage.from(SEAU_FIGURINES).remove([cheminReaction(h, jour, moi.id)]).then(() => true, () => false);
  if (!ok) return { error: "Ta réaction n’est pas partie. Réessaie.", statut: 502 };
  const scene = await vue(supabase, h, f, moi.id, new Set(amis), cacheQui());
  return scene ? { scene } : { error: "Cette scène n’existe plus.", statut: 404 };
}

/**
 * 🧭 (menu à 4, lot L2) « 🎭 Sa scène » dans une conversation : ce proche a-t-il une scène aujourd'hui, que je peux voir ?
 * Trois lectures (sa scène, ses proches, les miens) : pas la liste entière de l'onglet.
 */
export async function aUneSceneVisible(supabase: Supabase, moi: Habitant, cle: unknown): Promise<boolean> {
  const h = await hDeCle(supabase, cle);
  if (!h || h === moi.id || apresLeClip()) return false;
  const [f, siens, miens] = await Promise.all([lireScene(supabase, h, jourParis()).catch(() => null), prochesDe(supabase, h).catch(() => new Set<string>()), prochesDe(supabase, moi.id).catch(() => new Set<string>())]);
  return Boolean(f && siens.has(moi.id) && miens.has(h) && voitLaScene(f.pour, moi.id));
}

/** 🎭 L'onglet : sa scène, et celles de ses amis qu'il peut voir aujourd'hui. */
export async function mesScenes(supabase: Supabase, moi: Habitant): Promise<ScenesDuJour> {
  const jour = jourParis();
  const cache = cacheQui();
  const [mienneF, amis, mesPoses, posesAFaire, adulte, mesRushes, mesVivants] = await Promise.all([
    lireScene(supabase, moi.id, jour),
    amisDe(supabase, moi.id),
    posesDeSceneDe(supabase, moi.id).catch(() => ({})),
    posesDeSceneAFaire(supabase, moi.id).catch(() => false),
    sesDixHuitAns(supabase, moi.id).catch(() => null),
    rushesFaits(supabase, moi.id, [...new Set([...REACTIONS_RUSH.map((r) => r.cle), ...ENTREES_RUSH.map((r) => r.cle)])]).catch(() => [] as string[]),
    mesVivantsDe(supabase, moi.id).catch(() => ({}) as Record<string, RushScene>),
  ]);
  const leurs = await Promise.all(amis.map(async (a) => ({ a, f: await lireScene(supabase, a, jour).catch(() => null) })));
  const visibles = leurs.filter((x): x is { a: string; f: FicheScene } => Boolean(x.f && voitLaScene(x.f.pour, moi.id)));
  const [mienne, vues, autres] = await Promise.all([
    mienneF ? vue(supabase, moi.id, mienneF, moi.id, new Set(amis), cache) : Promise.resolve(null),
    Promise.all(visibles.map(({ a, f }) => vue(supabase, a, f, moi.id, null, cache))),
    // (🌍 lot FA3 : les inconnus, seulement entre majeurs)
    adulte === true ? scenesPubliques(supabase, moi.id, new Set(amis), jour, cache).catch(() => [] as SceneVue[]) : Promise.resolve([] as SceneVue[]),
  ]);
  // (📸 15/12 : sa scène dans un décor dont la photo n'est pas faite → elle se fait, et la carte la suit)
  const aFaire = mienne ? photoAFaire(mienneF) : null;
  return {
    jour,
    soir: apresLeClip(),
    humeur: mienneF?.humeur ?? null,
    mienne,
    ...(aFaire ? { photoAFaire: aFaire } : {}),
    amis: scenesRangees(vues.filter((v): v is SceneVue => Boolean(v))),
    connus: amis.map(cleProfil),
    ...(Object.keys(mesPoses).length ? { mesPoses } : {}),
    ...(Object.keys(mesVivants).length ? { mesVivants } : {}),
    ...(posesAFaire ? { posesAFaire: true as const } : {}),
    ...(autres.length ? { autres } : {}),
    ...(adulte === true ? { peutPublic: true as const } : {}),
    ...(mesRushes.some((x) => reactionRushValide(x)) ? { mesRushes: mesRushes.map(reactionRushValide).filter((x): x is CleReactionRush => Boolean(x)) } : {}),
    ...(mesRushes.some((x) => entreeRushValide(x)) ? { mesEntrees: ENTREES_RUSH.map((x) => x.cle).filter((x) => mesRushes.includes(x)) } : {}),
  };
}

/**
 * ☀️ SA SCÈNE NAÎT AVEC SON HUMEUR (`POST /api/direct/rituel { action: "humeur" }`) : un toucher, elle part chez tous
 * ses amis. Une autre humeur le même jour change la scène (ni ses entrées ni « Seulement… » ne bougent). `nouvelle` : la
 * première de la journée (ses amis sont prévenus, après la réponse).
 */
export async function poserScene(supabase: Supabase, moi: Habitant, humeur: string, habits?: unknown): Promise<{ nouvelle: boolean }> {
  const v = humeurValide(humeur);
  if (!v) return { nouvelle: false };
  const jour = jourParis();
  const avant = await lireScene(supabase, moi.id, jour);
  // (🎬 lot SM1 : la scène part toute habillée — l'univers, la surprise, la phrase, l'effet, l'envie, qui la voit — en
  // une fois, avant que ses amis ne soient prévenus ; sans habits, comme avant)
  const h = habitsLus(habits);
  if (avant?.humeur === v && !h) return { nouvelle: false };
  if (h?.cles) {
    const pour = await pourDesCles(supabase, await amisDe(supabase, moi.id), h.cles);
    if (pour) h.pour = pour;
  }
  const base: FicheScene = avant?.humeur === v ? avant : { jour, humeur: v, pour: avant?.pour ?? "amis", le: avant?.le ?? new Date().toISOString(), ...(avant?.public ? { public: true as const } : {}), ...(avant?.lien ? { lien: avant.lien } : {}), ...(avant?.video ? { video: avant.video } : {}), ...(avant?.ici ? { ici: avant.ici } : {}), ...(avant?.voix ? { voix: avant.voix } : {}) };
  const fiche = await publicPermis(supabase, moi.id, h ? habiller(base, h) : base);
  if (avant?.humeur !== v) fiche.humeur = v;
  await marquerSaPhoto(supabase, moi.id, fiche);
  await ecrireJson(supabase, cheminScene(moi.id, jour), fiche);
  if (Boolean(fiche.public) !== Boolean(avant?.public)) await rangerLaPublique(supabase, moi.id, fiche);
  return { nouvelle: !avant };
}

/** 📸 (DP2) La fiche dit si sa photo de ce décor est faite (une lecture de son état des photos). */
async function marquerSaPhoto(supabase: Supabase, h: string, f: FicheScene) {
  const cle = await photoFaite(supabase, h, f.decor).catch(() => null);
  if (cle) f.photo = cle;
  else delete f.photo;
}

/** 🎬 (lot SM1) L'habillage de sa scène, tel qu'il arrive de la page : seulement ce qui est valable. */
type Habits = { ici?: string | null; voix?: { nom: string; duree: number } | null; decor?: CleDecorScene; surprise?: number; phrase?: string; effet?: CleEffetScene | null; envie?: CleEnvieScene | null; pour?: PourScene; cles?: unknown[]; public?: boolean };
function habitsLus(x: unknown): Habits | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const h: Habits = {};
  const decor = decorValide(o.decor);
  if (decor) h.decor = decor;
  if (o.surprise !== undefined) h.surprise = surpriseLue(o.surprise, decor ?? undefined);
  if (o.phrase !== undefined) {
    const p = phraseLue(o.phrase);
    h.phrase = p && !motInterdit(p) ? p : "";
  }
  if (o.effet !== undefined) h.effet = effetValide(o.effet);
  if (o.envie !== undefined) h.envie = envieValide(o.envie);
  // (qui la voit : « amis », ou une à cinq clés de profil, changées en identifiants par `pourDesCles`)
  if (o.pour === "amis") h.pour = "amis";
  else if (Array.isArray(o.pour)) h.cles = o.pour.slice(0, SCENE.seulementMax);
  if (o.public !== undefined) h.public = o.public === true && !h.cles;
  // (📷 lot SM3 : la photo d'ici et sa voix, déjà déposées ; `null` : retirées)
  if (o.ici !== undefined) h.ici = nomPhotoIci(o.ici);
  if (o.voix !== undefined) h.voix = voixLue(o.voix);
  return Object.keys(h).length ? h : null;
}
/** Les clés choisies avec « Seulement… », en identifiants de ses amis (`null` : aucune n'est un ami). */
async function pourDesCles(supabase: Supabase, amis: string[], cles: unknown[]): Promise<PourScene | null> {
  const ids = (await Promise.all(cles.map((c) => hDeCle(supabase, c)))).filter((x): x is string => Boolean(x && amis.includes(x)));
  return ids.length ? pourLu(ids) : null;
}
function habiller(f: FicheScene, h: Habits): FicheScene {
  const suite: FicheScene = { ...f };
  if (h.decor) {
    if (h.decor === "piece") delete suite.decor;
    else suite.decor = h.decor;
  }
  if (h.surprise !== undefined) {
    const n = surpriseLue(h.surprise, suite.decor);
    if (n) suite.surprise = n;
    else delete suite.surprise;
  } else if (h.decor) delete suite.surprise;
  if (h.phrase !== undefined) {
    if (h.phrase) suite.phrase = h.phrase;
    else delete suite.phrase;
  }
  if (h.effet !== undefined) {
    if (h.effet) suite.effet = h.effet;
    else delete suite.effet;
  }
  if (h.envie !== undefined) {
    if (h.envie) suite.envie = h.envie;
    else delete suite.envie;
  }
  if (h.ici !== undefined) {
    if (h.ici) suite.ici = h.ici;
    else delete suite.ici;
  }
  if (h.voix !== undefined) {
    if (h.voix) suite.voix = h.voix;
    else delete suite.voix;
  }
  if (h.pour !== undefined) suite.pour = h.pour;
  if (h.public !== undefined || h.pour !== undefined) {
    if (h.public && suite.pour === "amis") suite.public = true;
    else delete suite.public;
  }
  return suite;
}

// ─── 🌍 (lot FA3) « TOUT LE MONDE » : la scène dans « D'autres figurines » (jamais chez les 15-17 ans) ───
// Un fichier par personne et par jour, `scenes-publiques/<jour>/<h>.json` : la liste se lit d'un coup.
const dossierPubliques = (jour: string) => `scenes-publiques/${jour}`;
/** Les 15-17 ans n'y publient pas : sans majorité connue, la scène reste chez ses amis. */
async function publicPermis(supabase: Supabase, h: string, f: FicheScene): Promise<FicheScene> {
  if (!f.public || (await sesDixHuitAns(supabase, h).catch(() => null)) === true) return f;
  const g = { ...f };
  delete g.public;
  return g;
}
async function rangerLaPublique(supabase: Supabase, h: string, f: FicheScene): Promise<void> {
  const chemin = `${dossierPubliques(f.jour)}/${h}.json`;
  if (f.public) await ecrireJson(supabase, chemin, { le: new Date().toISOString() }).catch(() => false);
  else await supabase.storage.from(SEAU_FIGURINES).remove([chemin]).catch(() => null);
}
/** Les scènes « Tout le monde » d'aujourd'hui, d'inconnus majeurs (dix au plus, les plus récentes d'abord). */
async function scenesPubliques(supabase: Supabase, moi: string, amis: Set<string>, jour: string, cache: Map<string, Promise<QuiScene | null>>): Promise<SceneVue[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierPubliques(jour), { limit: 100, sortBy: { column: "updated_at", order: "desc" } });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[])
    .map((x) => /^([0-9a-f-]{36})\.json$/.exec(s(x.name))?.[1] ?? "")
    .filter((x) => x && x !== moi && !amis.has(x))
    .slice(0, SCENES_PUBLIQUES_MAX);
  const l = await Promise.all(
    ids.map(async (h) => {
      const f = await lireScene(supabase, h, jour).catch(() => null);
      if (!f?.public) return null;
      const v = await vue(supabase, h, f, moi, null, cache).catch(() => null);
      if (!v) return null;
      // (📷 la photo dit où l'on est, la voix est la sienne : seulement entre amis)
      const { ici: _ici, voix: _voix, ...sansIci } = v;
      void _ici;
      void _voix;
      return { ...sansIci, inconnu: true as const };
    }),
  );
  return l.filter((v): v is NonNullable<typeof v> => Boolean(v));
}

/** 🔔 Ses amis qui la voient sont prévenus (une fois par jour chacun ; après la réponse, jamais bloquant). */
export async function prevenirDeLaScene(supabase: Supabase, moi: Habitant): Promise<number> {
  const jour = jourParis();
  const f = await lireScene(supabase, moi.id, jour);
  if (!f || apresLeClip()) return 0;
  const [amis, fig] = await Promise.all([amisDe(supabase, moi.id), figurineVue(supabase, moi.id, false)]);
  if (!fig) return 0;
  const n = notifNouvelleScene(fig.prenom || "Ton ami", humeurDe(f.humeur)?.emoji ?? "");
  const pour = amis.filter((a) => voitLaScene(f.pour, a)).slice(0, SCENE.prevenirMax);
  const issues = await Promise.all(pour.map((a) => prevenirUneFoisParJour(supabase, a, "scene-amis", { ...n, url: ADRESSE_ONGLET, tag: `scene-${jour}` }).catch(() => "rien" as const)));
  return issues.filter((x) => x === "envoye").length;
}

/** ✨ IL ENTRE DANS LA SCÈNE D'UN AMI, d'un geste (avant 21 h). Son ami est prévenu tout de suite. */
export async function entrerDansLaScene(
  supabase: Supabase,
  moi: Habitant,
  cle: unknown,
  geste: unknown,
  rush?: unknown,
  /** 🎬 (P3) son passage : l'action, ce que dit sa figurine, sa voix déjà déposée (`action: "voix"`) */
  p: { passage?: unknown; dit?: unknown; voix?: unknown; pancarte?: unknown } = {},
): Promise<{ scene?: SceneVue; error?: string; statut?: number; prevenir?: () => Promise<unknown> }> {
  // (🎬 FJ3 : il entre avec son rush, déjà tourné ; l'entrée garde un geste, celui qui va avec)
  const r = rush === undefined || rush === null || rush === "" ? null : entreeRushValide(rush);
  if (rush !== undefined && rush !== null && rush !== "" && !r) return { error: "Choisis un plan de ton Mini-moi.", statut: 400 };
  const action = p.passage === undefined || p.passage === null || p.passage === "" ? null : passageDe(passageValide(p.passage));
  if (p.passage && !action) return { error: PHRASES_SCENE.passageChoisis, statut: 400 };
  const dit = action ? motSceneLu(p.dit) : "";
  if (dit && motInterdit(dit)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const voixP = action ? voixLue(p.voix) : null;
  const g = gesteValide(geste) ?? (r ? (entreeRushDe(r)?.geste ?? null) : null) ?? (action?.geste ?? null);
  if (!g) return { error: "Choisis un geste.", statut: 400 };
  const h = await hDeCle(supabase, cle);
  if (!h || h === moi.id) return { error: "Cette scène n’existe pas.", statut: 404 };
  if (apresLeClip()) return { error: "La journée est finie : sa scène s’est fermée à 21 h.", statut: 409 };
  const jour = jourParis();
  const [f, amis, moiFig] = await Promise.all([lireScene(supabase, h, jour), amisDe(supabase, h), figurineVue(supabase, moi.id, false)]);
  if (!moiFig) return { error: "Crée d’abord ton Mini-moi.", statut: 403 };
  if (!amis.includes(moi.id)) return { error: "Vous pourrez entrer dans vos scènes quand vous vous serez ajoutés tous les deux.", statut: 403 };
  if (!f || !voitLaScene(f.pour, moi.id)) return { error: "Cette scène n’existe plus.", statut: 404 };
  if (r && !(await rushVu(supabase, moi.id, r).catch(() => null))) return { error: "Ce plan de ton Mini-moi n’est pas encore tourné.", statut: 409 };
  // (🎬 P3 : sa voix, seulement un fichier déposé chez lui aujourd'hui)
  const voix = voixP && (await depotDans(supabase, `${moi.id}/scene/${jour}`).lister().catch(() => [] as string[])).includes(voixP.nom) ? voixP : null;
  // (il change de geste : son ami n'est pas prévenu une deuxième fois)
  const avant = await lireJson<{ geste?: string; video?: unknown }>(supabase, cheminEntree(h, jour, moi.id));
  const deja = Boolean(gesteValide(avant.geste));
  // (🎥 sa vidéo, s'il en a filmé une, reste)
  const video = filmLu(avant.video, dossierFilms(h, jour));
  if (!(await ecrireJson(supabase, cheminEntree(h, jour, moi.id), { geste: g, le: new Date().toISOString(), ...(video ? { video } : {}), ...(r ? { rush: r } : {}), ...(action ? { passage: action.cle } : {}), ...(dit ? { dit } : {}), ...(dit && p.pancarte === true ? { pancarte: true } : {}), ...(voix ? { voix } : {}) }))) return { error: "Ton geste n’est pas parti. Réessaie.", statut: 502 };
  const scene = await vue(supabase, h, f, moi.id, new Set(amis), cacheQui());
  const n = notifEntree(moiFig.prenom || "Ton ami", (action ? action.e : r ? entreeRushDe(r)?.e : gesteDe(g)?.e) ?? "");
  return {
    ...(scene ? { scene } : {}),
    ...(deja ? {} : { prevenir: () => prevenirUnHabitantAppli(supabase, h, { ...n, url: ADRESSE_ONGLET, tag: `scene-entree-${jour}-${moi.id.slice(0, 8)}` }, "proches") }),
  };
}

/** ↩ (P3) IL RÉPOND À UN PASSAGE DANS SA SCÈNE : sa figurine le dit, à la fin du passage (un texte vide l'efface). */
export async function repondreAUnPassage(supabase: Supabase, moi: Habitant, cleAmi: unknown, texte: unknown): Promise<{ scene?: SceneVue; error?: string; statut?: number }> {
  const t = motSceneLu(texte);
  if (t && motInterdit(t)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const ami = await hDeCle(supabase, cleAmi);
  if (!ami || ami === moi.id) return { error: "Ce passage n’existe pas.", statut: 404 };
  const jour = jourParis();
  const [f, amis] = await Promise.all([lireScene(supabase, moi.id, jour), amisDe(supabase, moi.id)]);
  if (!f) return { error: "Ta scène n’existe plus.", statut: 404 };
  const e = await lireJson<{ passage?: unknown }>(supabase, cheminEntree(moi.id, jour, ami));
  if (!passageValide(e.passage)) return { error: "Ce passage n’existe pas.", statut: 404 };
  const ok = t ? await ecrireJson(supabase, cheminReponse(moi.id, jour, ami), { texte: t, le: new Date().toISOString() }) : await depotDans(supabase, `${moi.id}/scene/${jour}/reponses`).effacer(`${ami}.json`).then(() => true).catch(() => false);
  if (!ok) return { error: "Ce n’est pas parti. Réessaie.", statut: 502 };
  const scene = await vue(supabase, moi.id, f, moi.id, new Set(amis), cacheQui());
  return scene ? { scene } : { error: "Ton Mini-moi est introuvable.", statut: 404 };
}

/** 🔒 « Qui la voit » : tous ses amis, ou seulement une à cinq personnes (parmi ses amis). */
export async function changerQuiLaVoit(supabase: Supabase, moi: Habitant, cles: unknown): Promise<{ scene?: SceneVue; error?: string; statut?: number }> {
  const jour = jourParis();
  const [f, amis] = await Promise.all([lireScene(supabase, moi.id, jour), amisDe(supabase, moi.id)]);
  if (!f) return { error: "Choisis d’abord ton humeur du jour.", statut: 400 };
  let pour: PourScene = "amis";
  if (Array.isArray(cles)) {
    const ids = (await Promise.all(cles.slice(0, SCENE.seulementMax).map((c) => hDeCle(supabase, c)))).filter((x): x is string => Boolean(x && amis.includes(x)));
    if (!ids.length) return { error: "Choisis au moins un ami.", statut: 400 };
    pour = pourLu(ids);
  }
  if (!(await ecrireJson(supabase, cheminScene(moi.id, jour), { ...f, pour }))) return { error: "Ce n’est pas parti. Réessaie.", statut: 502 };
  const scene = await vue(supabase, moi.id, { ...f, pour }, moi.id, new Set(amis), cacheQui());
  return scene ? { scene } : { error: "Ton Mini-moi est introuvable.", statut: 404 };
}

/** Ses amis, pour « Seulement… » (leur clé, leur prénom, leur figurine). */
export async function amisPourSeulement(supabase: Supabase, moi: Habitant): Promise<QuiScene[]> {
  const cache = cacheQui();
  const l = await Promise.all((await amisDe(supabase, moi.id)).map((a) => quiEst(supabase, a, cache)));
  return l.filter((q): q is QuiScene => Boolean(q)).sort((a, b) => a.prenom.localeCompare(b.prenom, "fr"));
}

// ─── 🔗 LE LIEN WHATSAPP, SANS COMPTE (lot SC2) ───────────────────────────────────────────────────────────────────
const cheminLien = (id: string) => `scenes-liens/${id}.json`;
const nouvelId = () => {
  const a = "abcdefghijklmnopqrstuvwxyz0123456789";
  return [...randomBytes(12)].map((x) => a[x % a.length]).join("");
};

/** 🔗 Le lien de sa scène d'aujourd'hui (le même toute la journée). Pas chez les 15-17 ans : entre proches seulement. */
export async function lienDeMaScene(supabase: Supabase, moi: Habitant): Promise<{ id?: string; error?: string; statut?: number }> {
  const jour = jourParis();
  const [f, adulte] = await Promise.all([lireScene(supabase, moi.id, jour), sesDixHuitAns(supabase, moi.id).catch(() => null)]);
  if (adulte === false) return { error: PHRASES_SCENE.lienMineur, statut: 403 };
  if (!f) return { error: "Choisis d’abord ton humeur du jour.", statut: 400 };
  if (f.lien) return { id: f.lien };
  const id = nouvelId();
  if (!(await ecrireJson(supabase, cheminLien(id), { h: moi.id, jour }))) return { error: "Le lien n’est pas prêt. Réessaie.", statut: 502 };
  await ecrireJson(supabase, cheminScene(moi.id, jour), { ...f, lien: id });
  return { id };
}

/** Le lien, lu : à qui il est, et sa scène (celle de ce jour-là seulement). */
async function lireLien(supabase: Supabase, id: unknown): Promise<{ h: string; jour: string; f: FicheScene | null } | null> {
  const i = idLienValide(id);
  if (!i) return null;
  const l = await lireJson<{ h?: string; jour?: string }>(supabase, cheminLien(i));
  const h = s(l.h);
  const jour = s(l.jour);
  if (!/^[0-9a-f-]{36}$/.test(h) || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) return null;
  const f = jour === jourParis() ? await lireScene(supabase, h, jour) : null;
  return { h, jour, f: f && f.lien === i ? f : null };
}

/** 🔗 Ce que voit celui qui ouvre le lien, sans compte. `jeton` : le sien, s'il est déjà entré. */
export async function sceneDuLien(supabase: Supabase, id: unknown, jeton: string | null): Promise<SceneDuLien | null> {
  const l = await lireLien(supabase, id);
  if (!l) return null;
  const fig = await figurineVue(supabase, l.h, false);
  if (!fig) return null;
  const de = { prenom: fig.prenom || "Ton ami", image: fig.neutre };
  if (!l.f) return { de, humeur: "", tete: "", entrees: [], soir: false, fini: true, dedans: null };
  const cache = cacheQui();
  const [tete, brutes, invites, amis, poses, iciEtVoix] = await Promise.all([
    imageDeSonHumeur(supabase, l.h, l.f.humeur).catch(() => ""),
    entreesDe(supabase, l.h, l.jour),
    invitesDe(supabase, l.h, l.jour),
    amisDe(supabase, l.h),
    posesDeSceneDe(supabase, l.h, [poseDeScene(l.f.decor, l.f.surprise, l.f.humeur)]).catch(() => ({})),
    iciVue(supabase, l.h, l.f),
  ]);
  const amisSet = new Set(amis);
  // (les amis entrés : seulement leur prénom et leur figurine ; jamais une clé de profil chez un inconnu)
  const entreesAmis = (
    await Promise.all(
      brutes
        .filter((e) => amisSet.has(e.de))
        .map(async (e, i): Promise<EntreeVue | null> => {
          const q = await quiEst(supabase, e.de, cache);
          return q ? { de: { cle: `ami-${i}`, prenom: q.prenom, image: q.image }, geste: e.geste, le: e.le } : null;
        }),
    )
  ).filter((e): e is EntreeVue => Boolean(e));
  const mien = jeton ? invites.find((i) => i.jeton === jeton) : undefined;
  return {
    ...iciEtVoix,
    ...(l.f.decor ? { decor: l.f.decor } : {}),
    ...(l.f.envie ? { envie: l.f.envie } : {}),
    ...(l.f.surprise ? { surprise: l.f.surprise } : {}),
    ...(l.f.phrase ? { phrase: l.f.phrase } : {}),
    ...(l.f.effet ? { effet: l.f.effet } : {}),
    ...(Object.keys(poses).length ? { poses } : {}),
    de,
    humeur: l.f.humeur,
    tete,
    entrees: entreesRangees([...entreesAmis, ...invites.map((i) => entreeInvite(i, i.jeton === jeton))]),
    soir: apresLeClip(),
    fini: false,
    dedans: mien?.geste ?? null,
  };
}

/** 🔗 UN INVITÉ SANS COMPTE ENTRE PAR LE LIEN, d'un geste (avant 21 h). Celui qui a envoyé le lien est prévenu tout de suite. */
export async function entrerParLeLien(
  supabase: Supabase,
  id: unknown,
  jeton: string,
  geste: unknown,
  prenom: unknown,
): Promise<{ scene?: SceneDuLien; error?: string; statut?: number; prevenir?: () => Promise<unknown> }> {
  const g = gesteValide(geste);
  if (!g) return { error: "Choisis un geste.", statut: 400 };
  const p = prenomInviteLu(prenom);
  if (p && motInterdit(p)) return { error: "Choisis un autre prénom.", statut: 400 };
  const l = await lireLien(supabase, id);
  if (!l) return { error: "Ce lien n’existe pas.", statut: 404 };
  if (!l.f) return { error: "Cette scène s’est fermée.", statut: 410 };
  if (apresLeClip()) return { error: "La journée est finie : la scène s’est fermée à 21 h.", statut: 409 };
  const invites = await invitesDe(supabase, l.h, l.jour);
  const deja = invites.some((i) => i.jeton === jeton);
  if (!deja && invites.length >= SCENE.invitesMax) return { error: "Cette scène est pleine pour aujourd’hui.", statut: 409 };
  if (!(await ecrireJson(supabase, `${dossierInvites(l.h, l.jour)}/${jeton}.json`, { geste: g, le: new Date().toISOString(), prenom: p }))) return { error: "Ton geste n’est pas parti. Réessaie.", statut: 502 };
  const scene = await sceneDuLien(supabase, id, jeton);
  const n = notifInvite(p, gesteDe(g)?.e ?? "");
  return {
    ...(scene ? { scene } : {}),
    // (il change de geste : pas prévenu une deuxième fois)
    ...(deja ? {} : { prevenir: () => prevenirUnHabitantAppli(supabase, l.h, { ...n, url: ADRESSE_ONGLET, tag: `scene-invite-${l.jour}-${jeton.slice(0, 8)}` }, "proches") }),
  };
}

// ─── 🎲 LE DÉCOR ET L'ENVIE (lot SC5) ───────────────────────────────────────────────────────────────────────────────
/** Il change le décor de sa scène, ou dit ce dont il a envie (`null` : plus rien). Facultatif, après coup. */
export async function changerSaScene(supabase: Supabase, moi: Habitant, o: { decor?: unknown; envie?: unknown; habits?: unknown }): Promise<{ scene?: SceneVue; error?: string; statut?: number }> {
  const jour = jourParis();
  const [f, amis] = await Promise.all([lireScene(supabase, moi.id, jour), amisDe(supabase, moi.id)]);
  if (!f) return { error: "Choisis d’abord ton humeur du jour.", statut: 400 };
  // (🎬 lot SM1 : tout l'habillage d'un coup, depuis « Partager ma scène »)
  if (o.habits !== undefined) {
    const h = habitsLus(o.habits);
    if (!h) return { error: "Rien à changer.", statut: 400 };
    if (h.cles) {
      const pour = await pourDesCles(supabase, amis, h.cles);
      if (!pour) return { error: "Choisis au moins un ami.", statut: 400 };
      h.pour = pour;
    }
    const suite = await publicPermis(supabase, moi.id, habiller(f, h));
    await marquerSaPhoto(supabase, moi.id, suite);
    if (!(await ecrireJson(supabase, cheminScene(moi.id, jour), suite))) return { error: "Ce n’est pas parti. Réessaie.", statut: 502 };
    if (Boolean(suite.public) !== Boolean(f.public)) await rangerLaPublique(supabase, moi.id, suite);
    const scene = await vue(supabase, moi.id, suite, moi.id, new Set(amis), cacheQui());
    return scene ? { scene } : { error: "Ton Mini-moi est introuvable.", statut: 404 };
  }
  const suite: FicheScene = { ...f };
  if (o.decor !== undefined) {
    const d = decorValide(o.decor);
    if (!d) return { error: "Ce décor n’existe pas.", statut: 400 };
    if (d === "piece") delete suite.decor;
    else suite.decor = d;
    // (un autre univers : ses surprises ne sont plus les mêmes)
    if (d !== f.decor) delete suite.surprise;
    await marquerSaPhoto(supabase, moi.id, suite);
  }
  if (o.envie !== undefined) {
    const e = o.envie === null ? null : envieValide(o.envie);
    if (o.envie !== null && !e) return { error: "Choisis une envie de la liste.", statut: 400 };
    if (e) suite.envie = e;
    else delete suite.envie;
  }
  if (!(await ecrireJson(supabase, cheminScene(moi.id, jour), suite))) return { error: "Ce n’est pas parti. Réessaie.", statut: 502 };
  const scene = await vue(supabase, moi.id, suite, moi.id, new Set(amis), cacheQui());
  return scene ? { scene } : { error: "Ton Mini-moi est introuvable.", statut: 404 };
}

// ─── 🎥 FILMER POUR LA SCÈNE (lot SC5b) ────────────────────────────────────────────────────────────────────────────
// Le studio ＋ Créer tel quel, ouvert avec `?scene=moi` (« Là où je suis », dans sa propre scène) ou `?scene=<clé d'un
// ami>` (entrer dans sa scène en vidéo). La vidéo est relue et contrôlée comme les autres, puis rangée dans
// `<h>/scene/<jour>/films` : elle reste dans la scène, jamais dans le fil. 15 s au plus.

type CibleScene = { h: string; jour: string; f: FicheScene; amis: string[]; prenom: string; lui: boolean };
async function cibleDuStudio(supabase: Supabase, moi: Habitant, scene: unknown): Promise<{ cible?: CibleScene; error?: string; statut?: number }> {
  const sc = typeof scene === "string" && SCENE_STUDIO.test(scene) ? scene : null;
  if (!sc) return { error: "Cette scène n’existe pas.", statut: 404 };
  if (apresLeClip()) return { error: "La journée est finie : les scènes se sont fermées à 21 h.", statut: 409 };
  const jour = jourParis();
  const h = sc === "moi" ? moi.id : await hDeCle(supabase, sc);
  if (!h) return { error: "Cette scène n’existe pas.", statut: 404 };
  const lui = h === moi.id;
  const [f, amis, qui] = await Promise.all([lireScene(supabase, h, jour), amisDe(supabase, h), lui ? Promise.resolve(null) : quiEst(supabase, h, cacheQui())]);
  if (!f) return lui ? { error: "Choisis d’abord ton humeur du jour.", statut: 400 } : { error: "Cette scène n’existe plus.", statut: 404 };
  if (!lui && !amis.includes(moi.id)) return { error: "Vous pourrez entrer dans vos scènes quand vous vous serez ajoutés tous les deux.", statut: 403 };
  if (!lui && !voitLaScene(f.pour, moi.id)) return { error: "Cette scène n’existe plus.", statut: 404 };
  return { cible: { h, jour, f, amis, prenom: lui ? "toi" : (qui?.prenom ?? "ton ami"), lui } };
}

/** Le studio s'ouvre pour cette scène ? (son prénom pour les mots du studio, ou rien : retour à l'onglet) */
export async function sceneDuStudio(supabase: Supabase, moi: Habitant, scene: unknown): Promise<{ scene: string; prenom: string } | null> {
  const r = await cibleDuStudio(supabase, moi, scene);
  return r.cible ? { scene: String(scene), prenom: r.cible.prenom } : null;
}

/** Où ranger la vidéo filmée pour cette scène (le studio la publie là, sans ligne dans la table). */
export async function dossierFilmPourScene(supabase: Supabase, moi: Habitant, scene: unknown): Promise<{ dossier?: string; error?: string; statut?: number }> {
  const r = await cibleDuStudio(supabase, moi, scene);
  return r.cible ? { dossier: dossierFilms(r.cible.h, r.cible.jour) } : { error: r.error, statut: r.statut };
}

/** La vidéo (relue, contrôlée, rangée) entre dans la scène : chez soi « Là où je suis », chez un ami son entrée. */
export async function poserFilmDansLaScene(
  supabase: Supabase,
  moi: Habitant,
  scene: unknown,
  film: { chemin: string; vignette: string; duree: number },
): Promise<{ scene?: SceneVue; error?: string; statut?: number; prevenir?: () => Promise<unknown> }> {
  const effacer = () => supabase.storage.from(SEAU_FIGURINES).remove([film.chemin, film.vignette]).catch(() => undefined);
  const r = await cibleDuStudio(supabase, moi, scene);
  if (!r.cible) return (await effacer(), { error: r.error, statut: r.statut });
  const { h, jour, f, amis, lui } = r.cible;
  const bon = filmLu(film, dossierFilms(h, jour));
  if (!bon) return (await effacer(), { error: "Cette vidéo n’est plus là.", statut: 404 });
  if (bon.duree > SCENE.videoMax + 0.5) return (await effacer(), { error: `Pour la scène, ${SCENE.videoMax} secondes au plus.`, statut: 413 });
  const le = new Date().toISOString();
  // (la vidéo d'avant, remplacée, s'en va)
  const ancienne = lui ? f.video : filmLu((await lireJson<{ video?: unknown }>(supabase, cheminEntree(h, jour, moi.id))).video, dossierFilms(h, jour));
  const avant = lui ? null : await lireJson<{ geste?: string }>(supabase, cheminEntree(h, jour, moi.id));
  const deja = Boolean(avant && gesteValide(avant.geste));
  const suite: FicheScene = lui ? { ...f, video: bon } : f;
  const ecrit = lui ? await ecrireJson(supabase, cheminScene(h, jour), suite) : await ecrireJson(supabase, cheminEntree(h, jour, moi.id), { geste: gesteValide(avant?.geste) ?? "coucou", le, video: bon });
  if (!ecrit) return (await effacer(), { error: "Ta vidéo n’est pas partie. Réessaie.", statut: 502 });
  if (ancienne && ancienne.chemin !== bon.chemin) await supabase.storage.from(SEAU_FIGURINES).remove([ancienne.chemin, ancienne.vignette]).catch(() => undefined);
  const vueScene = await vue(supabase, h, suite, moi.id, new Set(amis), cacheQui());
  if (lui || deja) return vueScene ? { scene: vueScene } : {};
  const moiFig = await figurineVue(supabase, moi.id, false);
  const n = notifEntree(moiFig?.prenom || "Ton ami", "🎬");
  return { ...(vueScene ? { scene: vueScene } : {}), prevenir: () => prevenirUnHabitantAppli(supabase, h, { ...n, url: ADRESSE_ONGLET, tag: `scene-entree-${jour}-${moi.id.slice(0, 8)}` }, "proches") };
}

// ─── 📷 (lot SM3) DÉPOSER LA PHOTO D'ICI ET SA VOIX, AVANT « PARTAGER » ───────────────────────────────────────────
// Le fichier part sous un nom tiré au sort ; il n'entre dans sa scène qu'avec « Partager » (`habits.ici`, `habits.voix`).
const nomAuHasard = () => Array.from(randomBytes(10), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
function octetsDe(dataUrl: unknown, types: readonly string[], max: number): { octets: Buffer; type: string } | null {
  const m = /^data:([a-z0-9.+/-]+)(?:;[a-z0-9=.-]+)*;base64,([A-Za-z0-9+/=]+)$/i.exec(typeof dataUrl === "string" ? dataUrl : "");
  const type = (m?.[1] ?? "").toLowerCase();
  if (!m || !types.includes(type)) return null;
  const octets = Buffer.from(m[2], "base64");
  return octets.length > 0 && octets.length <= max ? { octets, type } : null;
}
export async function deposerPhotoIci(supabase: Supabase, moi: Habitant, image: unknown): Promise<{ nom?: string; url?: string; error?: string; statut?: number }> {
  const f = octetsDe(image, ["image/jpeg"], SCENE_ICI.photoMaxOctets);
  // (un vrai JPEG : il commence par FF D8 FF)
  if (!f || f.octets[0] !== 0xff || f.octets[1] !== 0xd8 || f.octets[2] !== 0xff) return { error: PHRASES_SCENE.iciRate, statut: 400 };
  // (ré-encodée ici : aucune donnée de la photo d'origine ne part, ni position GPS ni appareil)
  const propre = await sharp(f.octets).rotate().resize({ height: 1280, width: 1280, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer().catch(() => null);
  if (!propre) return { error: PHRASES_SCENE.iciRate, statut: 400 };
  const nom = `ici-${nomAuHasard()}.jpg`;
  const chemin = cheminIci(moi.id, jourParis(), nom);
  if (!(await deposer(supabase, chemin, propre, "image/jpeg"))) return { error: PHRASES_SCENE.iciRate, statut: 502 };
  return { nom, url: await signer(supabase, chemin) };
}
export async function deposerSaVoix(supabase: Supabase, moi: Habitant, son: unknown, duree: unknown): Promise<{ voix?: { nom: string; duree: number }; url?: string; error?: string; statut?: number }> {
  const f = octetsDe(son, Object.keys(FORMATS_VOIX), SCENE_ICI.voixMaxOctets);
  const d = Math.round(Number(duree) * 10) / 10;
  if (!f || !Number.isFinite(d) || d < 0.5 || d > SCENE_ICI.voixMaxS + 0.5) return { error: PHRASES_SCENE.voixRate, statut: 400 };
  const nom = `voix-${nomAuHasard()}.${FORMATS_VOIX[f.type as keyof typeof FORMATS_VOIX]}`;
  const chemin = cheminIci(moi.id, jourParis(), nom);
  if (!(await deposer(supabase, chemin, f.octets, f.type))) return { error: PHRASES_SCENE.voixRate, statut: 502 };
  return { voix: { nom, duree: d }, url: await signer(supabase, chemin) };
}
