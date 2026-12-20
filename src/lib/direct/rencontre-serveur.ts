/**
 * 🤝 LA RENCONTRE DU JOUR, CÔTÉ SERVEUR (la règle : `rencontre.ts` ; `docs/univers/rencontre-du-jour.md`).
 *
 * Rien n'est généré : les plans sont les rushes de chacun (tournés une fois à l'inscription), le décor est un des seize
 * décors vides, les mots sont ceux que chacun a déjà posés dans la salle de la vidéo (camps, pancartes, commentaires).
 * Le choix se fait UNE FOIS PAR JOUR, à la première ouverture de l'onglet (pas de cron) :
 *
 * - `<h>/rencontre-du-jour/<jour>.json` = { jour, le, avec?, video?, lui?, aucun? } : sa rencontre du jour (`aucun` :
 *   personne ne collait, on recherche au plus tôt deux heures après) ;
 * - `<h>/rencontre-du-jour/deja.json` = { l: [{ h, le }] } : ceux déjà rencontrés (pas deux fois en trente jours) ;
 * - `<h>/rencontre-du-jour/reglage.json` = { non? } : « Ne plus me faire rencontrer » ;
 * - `rencontres-du-jour/<jour>/<id>.json` = { reponses } : les répliques ajoutées par les deux (leurs voix à côté,
 *   `<id>-voix/`) ;
 * - `<autre>/rencontre-du-jour/recues/<jour>.<q>.json` = { de } : quelqu'un lui a répondu (sa carte « t'a répondu »).
 *
 * Les répliques de la carte sont relues à chaque ouverture (les fiches des salles, gardées 30 s par serveur) : si l'un
 * des deux change de camp, sa figurine le dit.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import { SEAU_FIGURINES, deposer, ecrireJson, lireJson, prochesDe, signer } from "./ma-figurine-serveur";
import { figurineVue, hDeCle, poserProfil, qui8, sonDe } from "./talkie-serveur";
import { maisonDeMoi, mesCaches, nePlusVoir, reactionsVuesDe } from "./salons-ouverts-serveur";
import { sesDixHuitAns } from "./majorite-serveur";
import { lirePassions } from "./passions-serveur";
import { selectionDeLaMaison, campAuFil } from "./fil-videos-serveur";
import { fichesDeLaVideo as fichesCamps, type FicheCamp } from "./camps-serveur";
import { fichesDeLaVideo as fichesPancartes, type FichePancarte } from "./pancarte-serveur";
import { fichesDeLaVideo as fichesCommentaires, type FicheCommentaire } from "./commentaires-serveur";
import { campValide, campsDuTheme } from "./camps";
import { THEMES_DECOUVRIR, type IdTheme } from "./decouvrir";
import { rushVu } from "./rushes-serveur";
import { RUSH_ASSIS } from "./photo-commentee";
import { mesLiens, noterGesteBande } from "./bande-serveur";
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import { motInterdit } from "./mots-interdits";
import { enSilence } from "@/lib/signaler";
import type { MaisonSalons } from "./salons-ouverts";
import {
  PHRASES_RENCONTRE,
  PLANS_RENCONTRE,
  RENCONTRE,
  decorDeLaRencontre,
  ensembleDe,
  idRencontre,
  phraseDuCamp,
  phraseRencontreLue,
  rireALaMemeSeconde,
  scoreRencontre,
  type QuiRencontre,
  type RencontreVue,
  type RencontresVues,
  type RepliqueRencontre,
  type ReponseRencontre,
} from "./rencontre";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T = object> = T & { error?: string; statut?: number };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const Q = /^[A-Za-z0-9_-]{4,16}$/;
const JOUR_MS = 86_400_000;
const ADRESSE_ONGLET = "/collection#figurines";

type VideoRencontre = { id: string; titre: string; theme: IdTheme };
type FicheJour = { jour?: string; le?: number; avec?: string; video?: VideoRencontre; aucun?: true };
type VoixBrute = { chemin: string; type: string; duree: number };
type ReponseBrute = { de: string; phrase: string; voix?: VoixBrute; le: string };
type FicheReponses = { reponses?: ReponseBrute[] };

const dossier = (h: string) => `${h}/rencontre-du-jour`;
const cheminJour = (h: string, jour: string) => `${dossier(h)}/${jour}.json`;
const cheminDeja = (h: string) => `${dossier(h)}/deja.json`;
const cheminReglage = (h: string) => `${dossier(h)}/reglage.json`;
const dossierRecues = (h: string) => `${dossier(h)}/recues`;
const cheminReponses = (jour: string, id: string) => `rencontres-du-jour/${jour}/${id}.json`;
const dossierVoix = (jour: string, id: string) => `rencontres-du-jour/${jour}/${id}-voix`;
/** 🪑 (lot PC8) « On continue ? » : la réponse de chacun (par son identifiant) ; et ses rencontres continuées */
const cheminSuite = (jour: string, id: string) => `rencontres-du-jour/${jour}/${id}-suite.json`;
const cheminSuites = (h: string) => `${dossier(h)}/suites.json`;
type Suite = { jour: string; de: string; avec: string; le: number };

const coupees = async (supabase: Supabase, h: string) => Boolean((await lireJson<{ non?: boolean }>(supabase, cheminReglage(h)).catch(() => ({}) as { non?: boolean })).non);

// ─── ce que chacun a fait aujourd'hui sur une vidéo (les fiches des salles, déjà visibles par la maison) ───
type Gestes = { camp?: 1 | 2; pancarte?: FichePancarte; commentaire?: FicheCommentaire };
type GestesDeLaVideo = Map<string, Gestes & { h: string }>;

/** Par personne (sa clé `q`) : son camp, sa pancarte, son commentaire — sans ce qui a été signalé. */
async function gestesDeLaVideo(supabase: Supabase, m: MaisonSalons, video: string): Promise<GestesDeLaVideo> {
  const [camps, pancartes, commentaires] = await Promise.all([
    fichesCamps(supabase, m, video).catch(() => [] as FicheCamp[]),
    fichesPancartes(supabase, m, video).catch(() => [] as FichePancarte[]),
    fichesCommentaires(supabase, m, video).catch(() => [] as FicheCommentaire[]),
  ]);
  const par: GestesDeLaVideo = new Map();
  const de = (q: string, h: string) => {
    let x = par.get(q);
    if (!x) par.set(q, (x = { h }));
    if (!x.h && h) x.h = h;
    return x;
  };
  const propre = (f: { signale?: string[] }) => !(Array.isArray(f.signale) && f.signale.length);
  for (const f of camps) if (s(f.q)) de(s(f.q), s(f.h)).camp = campValide(f.camp) ?? undefined;
  for (const f of pancartes) if (s(f.q) && propre(f)) de(s(f.q), s(f.h)).pancarte = f;
  for (const f of commentaires) if (s(f.q) && propre(f)) de(s(f.q), s(f.h)).commentaire = f;
  return par;
}

/** Ce que dit sa figurine : sa voix d'abord, puis sa pancarte, son commentaire écrit, et enfin son camp (une phrase de nous). */
async function repliqueDe(supabase: Supabase, g: Gestes | undefined, video: VideoRencontre, q: string): Promise<RepliqueRencontre | null> {
  if (!g) return null;
  const camp = g.camp;
  const c = g.commentaire;
  if (c && c.sorte === "voix" && s(c.son)) {
    const src = await signer(supabase, s(c.son), 86_400).catch(() => "");
    if (src) return { texte: s(c.texte) || "🎤", source: "commentaire", t: Math.max(0, Math.floor(Number(c.t) || 0)), ...(camp ? { camp } : {}), voix: { src, duree: Math.max(RENCONTRE.voixMin, Number(c.duree) || 3) } };
  }
  if (g.pancarte && s(g.pancarte.texte)) return { texte: s(g.pancarte.texte), source: "pancarte", t: Math.max(0, Math.floor(Number(g.pancarte.t) || 0)), ...(camp ? { camp } : {}) };
  if (c && s(c.texte)) return { texte: s(c.texte), source: "commentaire", t: Math.max(0, Math.floor(Number(c.t) || 0)), ...(camp ? { camp } : {}) };
  const camps = campsDuTheme(video.theme);
  if (camp && camps) return { texte: phraseDuCamp(camps.camps[camp - 1].texte, `${q}:${video.id}`), source: "camp", camp };
  return null;
}

/** Une figurine de la rencontre : son prénom, son image, ses trois plans (tournés vers l'autre). */
async function quiDe(supabase: Supabase, h: string, cote: "gauche" | "droite"): Promise<QuiRencontre | null> {
  const p = PLANS_RENCONTRE[cote];
  const [f, cle, parle, repos, rire, assis] = await Promise.all([
    figurineVue(supabase, h, false).catch(() => null),
    poserProfil(supabase, h).catch(() => ""),
    rushVu(supabase, h, p.parle).catch(() => null),
    rushVu(supabase, h, p.repos).catch(() => null),
    rushVu(supabase, h, p.rire).catch(() => null),
    rushVu(supabase, h, RUSH_ASSIS).catch(() => null),
  ]);
  if (!f || !cle) return null;
  // (seulement les rushes tournés sur fond vert : détourés, ils se posent dans le décor ; ceux d'avant, tournés dans le
  // salon, feraient un rectangle — alors son image)
  const vert = (x: typeof parle) => (x?.vert ? x : null);
  const [p1, p2, p3] = [vert(parle), vert(repos), vert(rire)];
  // (🪑 lot PC8 : son rush assis sur le bord, pour la rencontre assise sur le fond)
  const p4 = vert(assis);
  return { cle, prenom: f.prenom || "Quelqu’un", image: f.neutre, rushes: { ...(p1 ? { parle: p1 } : {}), ...(p2 ? { repos: p2 } : {}), ...(p3 ? { rire: p3 } : {}), ...(p4 ? { assis: p4 } : {}) } };
}

const videoDe = (v: VideoRencontre): RencontreVue["video"] => {
  const t = THEMES_DECOUVRIR.find((x) => x.id === v.theme);
  const c = campsDuTheme(v.theme);
  return { id: v.id, titre: v.titre, theme: v.theme, e: t?.e ?? "📺", passion: t?.nom ?? "", question: c?.question ?? "", camps: c ? [`${c.camps[0].e} ${c.camps[0].texte}`, `${c.camps[1].e} ${c.camps[1].texte}`] : ["", ""] };
};

async function reponsesDe(supabase: Supabase, jour: string, id: string, moi: string): Promise<ReponseRencontre[]> {
  const f = await lireJson<FicheReponses>(supabase, cheminReponses(jour, id)).catch(() => ({}) as FicheReponses);
  const l = Array.isArray(f.reponses) ? f.reponses.slice(-RENCONTRE.reponsesMax) : [];
  return Promise.all(
    l.map(async (r) => {
      const voix = r.voix && s(r.voix.chemin).startsWith(`${dossierVoix(jour, id)}/`) ? await signer(supabase, s(r.voix.chemin), 86_400).catch(() => "") : "";
      return { de: s(r.de) === moi ? ("moi" as const) : ("lui" as const), phrase: phraseRencontreLue(r.phrase), ...(voix && r.voix ? { voix: { src: voix, duree: Number(r.voix.duree) || RENCONTRE.voixMin } } : {}), le: s(r.le) };
    }),
  );
}

/** La carte, vue par `moi` (à gauche), avec `autre` (à droite). Rien si l'un des deux n'a plus sa figurine ou plus rien à dire. */
async function vueDe(supabase: Supabase, m: MaisonSalons, jour: string, moi: string, autre: string, video: VideoRencontre, recue: boolean): Promise<RencontreVue | null> {
  const qMoi = qui8(moi);
  const qLui = qui8(autre);
  // (😂 leurs vraies réactions à la seconde, dans le fil des vidéos : avez-vous ri au même moment ?)
  const [gestes, a, b, rMoi, rLui] = await Promise.all([
    gestesDeLaVideo(supabase, m, video.id),
    quiDe(supabase, moi, "gauche"),
    quiDe(supabase, autre, "droite"),
    reactionsVuesDe(supabase, m, video.id, qMoi).catch(() => []),
    reactionsVuesDe(supabase, m, video.id, qLui).catch(() => []),
  ]);
  if (!a || !b) return null;
  const rire = rireALaMemeSeconde(rMoi, rLui);
  const [sienne, mienne] = await Promise.all([repliqueDe(supabase, gestes.get(qLui), video, qLui), repliqueDe(supabase, gestes.get(qMoi), video, qMoi)]);
  if (!sienne) return null;
  const id = idRencontre(qMoi, qLui);
  const sv = await lireJson<Record<string, boolean>>(supabase, cheminSuite(jour, id)).catch(() => ({}) as Record<string, boolean>);
  const oui = typeof sv[moi] === "boolean" ? sv[moi] : null;
  return {
    jour,
    id,
    video: videoDe(video),
    decor: decorDeLaRencontre(video.theme),
    lui: { ...b, replique: sienne },
    moi: { ...a, replique: mienne },
    ensemble: ensembleDe(mienne?.camp, sienne.camp),
    ...(rire !== null ? { rireEnsemble: { t: rire } } : {}),
    reponses: await reponsesDe(supabase, jour, id, moi),
    ...(recue ? { recue: true as const } : {}),
    suite: { oui, ensemble: oui === true && sv[autre] === true },
  };
}

// ─── choisir la personne du jour ───
/** Les vidéos du jour de ses passions (trois par passion au plus). */
async function videosDeMesPassions(supabase: Supabase, h: string, m: MaisonSalons): Promise<VideoRencontre[]> {
  const [passions, { parTheme }] = await Promise.all([lirePassions(supabase, h).catch(() => null), selectionDeLaMaison(supabase, m)]);
  return (passions?.passions ?? []).flatMap((p) => (parTheme[p] ?? []).slice(0, 3).map((v) => ({ id: v.id, titre: s(v.titre), theme: p }))).slice(0, RENCONTRE.videosMax);
}

/** 🤝 Cherche la personne du jour (et la garde). `null` : personne ne collait. */
async function chercher(supabase: Supabase, moi: Habitant, m: MaisonSalons, jour: string, maintenant: number): Promise<FicheJour> {
  const q = qui8(moi.id);
  const videos = await videosDeMesPassions(supabase, moi.id, m);
  const [caches, proches, deja] = await Promise.all([
    mesCaches(supabase, moi.id).catch(() => [] as string[]),
    prochesDe(supabase, moi.id).catch(() => new Set<string>()),
    lireJson<{ l?: { h: string; le: number }[] }>(supabase, cheminDeja(moi.id)).catch(() => ({}) as { l?: { h: string; le: number }[] }),
  ]);
  const vus = new Set((Array.isArray(deja.l) ? deja.l : []).filter((x) => maintenant - Number(x.le) < RENCONTRE.pasAvantJours * JOUR_MS).map((x) => s(x.h)));
  const cache = new Set(caches);
  const futurs = await mesLiens(supabase, q, cache, maintenant)
    .then((x) => new Set(x.liens.map((l) => l.q)))
    .catch(() => new Set<string>());
  // (pour chaque personne, sa meilleure vidéo)
  const meilleure = new Map<string, { h: string; q: string; video: VideoRencontre; score: number }>();
  for (const video of videos) {
    const g = await gestesDeLaVideo(supabase, m, video.id).catch(() => new Map() as GestesDeLaVideo);
    const mien = g.get(q);
    for (const [x, sien] of g) {
      if (x === q || !Q.test(x) || !sien.h || sien.h === moi.id || cache.has(x) || proches.has(sien.h) || vus.has(sien.h)) continue;
      const ecrit = Boolean(s(sien.pancarte?.texte) || s(sien.commentaire?.texte));
      const voix = sien.commentaire?.sorte === "voix" && Boolean(s(sien.commentaire.son));
      if (!ecrit && !voix && !sien.camp) continue;
      const score = scoreRencontre({ sonCamp: sien.camp, monCamp: mien?.camp, ecrit, voix, jAiReagi: Boolean(mien), futurPote: futurs.has(x), passionCommune: false });
      const avant = meilleure.get(sien.h);
      if (!avant || score > avant.score) meilleure.set(sien.h, { h: sien.h, q: x, video, score });
    }
  }
  const candidats = [...meilleure.values()].sort((a, b) => b.score - a.score).slice(0, RENCONTRE.candidatsMax);
  // (relus seulement pour les meilleurs : majeur, rencontres ouvertes, la passion en commun — elle compte en plus)
  const verifies = await Promise.all(
    candidats.map(async (c) => {
      const [adulte, non, passions, fig] = await Promise.all([sesDixHuitAns(supabase, c.h).catch(() => null), coupees(supabase, c.h).catch(() => true), lirePassions(supabase, c.h).catch(() => null), figurineVue(supabase, c.h, false).catch(() => null)]);
      if (adulte !== true || non || !fig) return null;
      const siennes = passions?.passions ?? [];
      // (une vidéo d'une passion qu'il n'a pas : il y a réagi quand même, mais ce n'est plus « votre passion commune »)
      if (siennes.length && !siennes.includes(c.video.theme)) return null;
      return { ...c, score: c.score + (siennes.length ? 1 : 0) };
    }),
  );
  const elu = verifies.filter((x): x is NonNullable<typeof x> => Boolean(x)).sort((a, b) => b.score - a.score)[0];
  const fiche: FicheJour = elu ? { jour, le: maintenant, avec: elu.h, video: elu.video } : { jour, le: maintenant, aucun: true };
  await ecrireJson(supabase, cheminJour(moi.id, jour), fiche).catch(enSilence("rencontre · garder le jour", false));
  if (elu) {
    const l = [{ h: elu.h, le: maintenant }, ...(Array.isArray(deja.l) ? deja.l : []).filter((x) => maintenant - Number(x.le) < RENCONTRE.pasAvantJours * JOUR_MS)].slice(0, 60);
    await ecrireJson(supabase, cheminDeja(moi.id), { l }).catch(enSilence("rencontre · déjà rencontrés", false));
  }
  return fiche;
}

const ficheLue = (f: FicheJour): (FicheJour & { avec: string; video: VideoRencontre }) | null =>
  s(f.avec) && f.video && /^[A-Za-z0-9_-]{11}$/.test(s(f.video.id)) && THEMES_DECOUVRIR.some((t) => t.id === f.video?.theme) ? { ...f, avec: s(f.avec), video: { id: s(f.video.id), titre: s(f.video.titre), theme: f.video.theme } } : null;

/** Sa fiche du jour (cherchée à la première lecture ; recherchée deux heures après si personne ne collait). */
async function maFicheDuJour(supabase: Supabase, moi: Habitant, m: MaisonSalons, jour: string, maintenant: number) {
  const f = await lireJson<FicheJour>(supabase, cheminJour(moi.id, jour)).catch(() => ({}) as FicheJour);
  if (s(f.jour) === jour && (f.avec || (f.aucun && maintenant - Number(f.le) < RENCONTRE.rechercherApresMin * 60_000))) return ficheLue(f);
  return ficheLue(await chercher(supabase, moi, m, jour, maintenant));
}

/** Les rencontres où quelqu'un lui a répondu (aujourd'hui et hier), trois au plus. */
async function mesRecues(supabase: Supabase, moi: Habitant, m: MaisonSalons, maintenant: number, caches: Set<string>): Promise<RencontreVue[]> {
  const jour = jourParis(new Date(maintenant));
  const jours = new Set([jour, jourAvant(jour, 1)]);
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierRecues(moi.id), { limit: 40, sortBy: { column: "name", order: "desc" } });
  const noms = ((Array.isArray(data) ? data : []) as { name?: string }[])
    .map((x) => /^(\d{4}-\d{2}-\d{2})\.([A-Za-z0-9_-]{4,16})\.json$/.exec(s(x.name)))
    .filter((x): x is RegExpExecArray => Boolean(x) && jours.has(x![1]) && !caches.has(x![2]))
    .slice(0, 3);
  const vues = await Promise.all(
    noms.map(async ([nom, j]) => {
      const r = await lireJson<{ de?: string }>(supabase, `${dossierRecues(moi.id)}/${nom}`).catch(() => ({}) as { de?: string });
      const de = s(r.de);
      if (!de) return null;
      const f = ficheLue(await lireJson<FicheJour>(supabase, cheminJour(de, j)).catch(() => ({}) as FicheJour));
      if (!f || f.avec !== moi.id) return null;
      return vueDe(supabase, m, j, moi.id, de, f.video, true).catch(() => null);
    }),
  );
  return vues.filter((v): v is RencontreVue => Boolean(v));
}

/** 🗞️ GET : sa rencontre du jour, et celles où on lui a répondu. Seulement entre majeurs. */
export async function mesRencontres(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<RencontresVues> {
  const m = await maisonDeMoi(supabase, moi.id).catch(() => null);
  if (m !== "adultes") return { rencontre: null, recues: [] };
  if (await coupees(supabase, moi.id)) return { rencontre: null, recues: [], non: true };
  const jour = jourParis(new Date(maintenant));
  const caches = new Set(await mesCaches(supabase, moi.id).catch(() => [] as string[]));
  const [f, recues] = await Promise.all([maFicheDuJour(supabase, moi, m, jour, maintenant).catch(enSilence("rencontre · le jour", null)), mesRecues(supabase, moi, m, maintenant, caches).catch(enSilence("rencontre · reçues", [] as RencontreVue[]))]);
  const rencontre = f && !caches.has(qui8(f.avec)) ? await vueDe(supabase, m, jour, moi.id, f.avec, f.video, false).catch(enSilence("rencontre · la carte", null)) : null;
  return { rencontre, recues };
}

/** Retrouve une rencontre : la sienne du jour (`de` vide), ou celle d'un autre où il est (`de` : sa clé, `jour`). */
async function retrouver(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant: number) {
  const m = await maisonDeMoi(supabase, moi.id).catch(() => null);
  if (m !== "adultes") return null;
  const aujourdhui = jourParis(new Date(maintenant));
  if (!p.de) {
    const f = ficheLue(await lireJson<FicheJour>(supabase, cheminJour(moi.id, aujourdhui)).catch(() => ({}) as FicheJour));
    return f ? { m, jour: aujourdhui, autre: f.avec, video: f.video, recue: false } : null;
  }
  const jour = s(p.jour);
  if (!JOUR.test(jour)) return null;
  const de = await hDeCle(supabase, p.de).catch(() => null);
  if (!de) return null;
  // (🪑 lot PC8 : une rencontre continuée se retrouve pendant trente jours, d'un côté comme de l'autre)
  const l = await lireJson<{ l?: Suite[] }>(supabase, cheminSuites(moi.id)).catch(() => ({}) as { l?: Suite[] });
  const x = (Array.isArray(l.l) ? l.l : []).find((y) => y.jour === jour && (y.de === de || y.avec === de) && maintenant - Number(y.le) <= RENCONTRE.suiteJours * JOUR_MS);
  if (x) {
    const f = ficheLue(await lireJson<FicheJour>(supabase, cheminJour(x.de, jour)).catch(() => ({}) as FicheJour));
    return f ? { m, jour, autre: x.de === moi.id ? f.avec : x.de, video: f.video, recue: x.de !== moi.id } : null;
  }
  if (jour !== aujourdhui && jour !== jourAvant(aujourdhui, 1)) return null;
  const f = ficheLue(await lireJson<FicheJour>(supabase, cheminJour(de, jour)).catch(() => ({}) as FicheJour));
  return f && f.avec === moi.id ? { m, jour, autre: de, video: f.video, recue: true } : null;
}

/** 🎤 Sa réplique (phrase, et sa vraie voix s'il veut). L'autre est prévenu, et la voit dans son fil. */
export async function repondreALaRencontre(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ rencontre?: RencontreVue }>> {
  const r = await retrouver(supabase, moi, p, maintenant);
  if (!r) return { error: "Cette rencontre n’existe plus.", statut: 404 };
  const phrase = phraseRencontreLue(p.phrase);
  if (!phrase) return { error: "Choisis ta phrase.", statut: 400 };
  if (motInterdit(phrase)) return { error: "Cette phrase ne peut pas partir.", statut: 400 };
  const id = idRencontre(qui8(moi.id), qui8(r.autre));
  const avant = await lireJson<FicheReponses>(supabase, cheminReponses(r.jour, id)).catch(() => ({}) as FicheReponses);
  const l = Array.isArray(avant.reponses) ? avant.reponses : [];
  const continuee = await lireJson<Record<string, boolean>>(supabase, cheminSuite(r.jour, id)).catch(() => ({}) as Record<string, boolean>);
  if (l.length >= (continuee[moi.id] === true && continuee[r.autre] === true ? RENCONTRE.reponsesSuiteMax : RENCONTRE.reponsesMax)) return { error: "Vous vous êtes déjà beaucoup répondu aujourd’hui : la suite, en message.", statut: 409 };
  let voix: VoixBrute | undefined;
  if (p.son) {
    const v = sonDe(p.son);
    const d = Number(p.duree);
    if (!v || !Number.isFinite(d) || d < RENCONTRE.voixMin || d > RENCONTRE.voixMax + 1) return { error: "Ta voix n’a pas pu partir : refais-la (3 secondes).", statut: 400 };
    const chemin = `${dossierVoix(r.jour, id)}/${l.length}-${maintenant}.${v.ext}`;
    if (!(await deposer(supabase, chemin, v.octets, v.type))) return { error: "Ta voix n’est pas partie. Réessaie.", statut: 502 };
    voix = { chemin, type: v.type, duree: Math.round(Math.min(RENCONTRE.voixMax, d) * 100) / 100 };
  }
  const suite: FicheReponses = { reponses: [...l, { de: moi.id, phrase, ...(voix ? { voix } : {}), le: new Date(maintenant).toISOString() }] };
  if (!(await ecrireJson(supabase, cheminReponses(r.jour, id), suite))) return { error: "Ta réplique n’est pas partie. Réessaie.", statut: 502 };
  // (celui qui a été rencontré la voit dans son fil : « t'a répondu »)
  if (!r.recue) await ecrireJson(supabase, `${dossierRecues(r.autre)}/${r.jour}.${qui8(moi.id)}.json`, { de: moi.id, le: maintenant }).catch(enSilence("rencontre · reçue", false));
  const [a, b] = await Promise.all([figurineVue(supabase, moi.id, false).catch(() => null), figurineVue(supabase, r.autre, false).catch(() => null)]);
  await noterGesteBande(supabase, { q: qui8(moi.id), h: moi.id, prenom: a?.prenom ?? "", figurine: a?.neutre ?? null }, { q: qui8(r.autre), h: r.autre, prenom: b?.prenom ?? "", figurine: b?.neutre ?? null }, "geste", { th: r.video.theme, maintenant });
  await prevenirUnHabitantAppli(supabase, r.autre, { ...PHRASES_RENCONTRE.notif(a?.prenom || "Quelqu’un"), url: ADRESSE_ONGLET, tag: `rencontre-${id}` }).catch(() => "rien");
  const rencontre = await vueDe(supabase, r.m, r.jour, moi.id, r.autre, r.video, r.recue).catch(() => null);
  return rencontre ? { rencontre } : { error: "Ta réplique est partie, mais la carte ne s’est pas rechargée.", statut: 502 };
}

/** ⚖️ « Et toi ? » : il choisit son camp sur la vidéo (le vrai, dans la salle), et sa figurine le dit. */
export async function campDansLaRencontre(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ rencontre?: RencontreVue }>> {
  const r = await retrouver(supabase, moi, p, maintenant);
  if (!r) return { error: "Cette rencontre n’existe plus.", statut: 404 };
  const c = (await campAuFil(supabase, moi, { id: r.video.id, camp: p.camp }, maintenant)) as { error?: string; statut?: number };
  if (c.error) return { error: c.error, statut: c.statut ?? 400 };
  const rencontre = await vueDe(supabase, r.m, r.jour, moi.id, r.autre, r.video, r.recue).catch(() => null);
  return rencontre ? { rencontre } : { error: "La carte ne s’est pas rechargée.", statut: 502 };
}

/** 🪑 (lot PC8) « On continue ? » : sa réponse. Oui des deux côtés : la rencontre va dans « Mes scènes » de chacun. */
export async function continuerLaRencontre(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ rencontre?: RencontreVue }>> {
  const r = await retrouver(supabase, moi, p, maintenant);
  if (!r) return { error: "Cette rencontre n’existe plus.", statut: 404 };
  const id = idRencontre(qui8(moi.id), qui8(r.autre));
  const sv = await lireJson<Record<string, boolean>>(supabase, cheminSuite(r.jour, id)).catch(() => ({}) as Record<string, boolean>);
  const oui = p.oui === true;
  if (!(await ecrireJson(supabase, cheminSuite(r.jour, id), { ...sv, [moi.id]: oui }))) return { error: "Ta réponse n’est pas partie. Réessaie.", statut: 502 };
  if (oui && sv[r.autre] === true) {
    // (le premier qui cherchait, pour retrouver la fiche du jour)
    const de = r.recue ? r.autre : moi.id;
    const avec = r.recue ? moi.id : r.autre;
    for (const h of [moi.id, r.autre]) {
      const l = await lireJson<{ l?: Suite[] }>(supabase, cheminSuites(h)).catch(() => ({}) as { l?: Suite[] });
      const autres = (Array.isArray(l.l) ? l.l : []).filter((x) => !(x.jour === r.jour && x.de === de) && maintenant - Number(x.le) < RENCONTRE.suiteJours * JOUR_MS);
      await ecrireJson(supabase, cheminSuites(h), { l: [{ jour: r.jour, de, avec, le: maintenant }, ...autres].slice(0, 30) }).catch(enSilence("rencontre · suites", false));
    }
    const a = await figurineVue(supabase, moi.id, false).catch(() => null);
    await prevenirUnHabitantAppli(supabase, r.autre, { titre: `🤝 ${a?.prenom || "Ta rencontre"} et toi continuez`, corps: "Vous avez dit oui tous les deux : la scène est dans Mes scènes.", url: ADRESSE_ONGLET, tag: `rencontre-${id}` }).catch(() => "rien");
  }
  const rencontre = await vueDe(supabase, r.m, r.jour, moi.id, r.autre, r.video, r.recue).catch(() => null);
  return rencontre ? { rencontre } : { error: "La carte ne s’est pas rechargée.", statut: 502 };
}

/** 🪑 (lot PC8) Ses rencontres continuées (oui des deux côtés), pour « Mes scènes ». */
export async function mesRencontresContinuees(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<RencontreVue[]> {
  const m = await maisonDeMoi(supabase, moi.id).catch(() => null);
  if (m !== "adultes") return [];
  const l = await lireJson<{ l?: Suite[] }>(supabase, cheminSuites(moi.id)).catch(() => ({}) as { l?: Suite[] });
  const caches = new Set(await mesCaches(supabase, moi.id).catch(() => [] as string[]));
  const vues = await Promise.all(
    (Array.isArray(l.l) ? l.l : [])
      .filter((x) => JOUR.test(s(x.jour)) && maintenant - Number(x.le) < RENCONTRE.suiteJours * JOUR_MS)
      .slice(0, 12)
      .map(async (x) => {
        const autre = x.de === moi.id ? x.avec : x.de;
        if (!autre || caches.has(qui8(autre))) return null;
        const f = ficheLue(await lireJson<FicheJour>(supabase, cheminJour(x.de, x.jour)).catch(() => ({}) as FicheJour));
        return f ? vueDe(supabase, m, x.jour, moi.id, autre, f.video, x.de !== moi.id).catch(() => null) : null;
      }),
  );
  return vues.filter((v): v is RencontreVue => Boolean(v));
}

/** 🙈 Ne plus voir cette personne (comme dans les salles). */
export async function masquerLaRencontre(supabase: Supabase, moi: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<Resultat<{ ok?: true }>> {
  const r = await retrouver(supabase, moi, p, maintenant);
  if (!r) return { error: "Cette rencontre n’existe plus.", statut: 404 };
  const x = await nePlusVoir(supabase, moi, qui8(r.autre));
  return x.error ? { error: x.error, statut: x.statut } : { ok: true };
}

/** « Ne plus me faire rencontrer » / « Me faire rencontrer à nouveau ». */
export async function reglerLesRencontres(supabase: Supabase, moi: Habitant, non: boolean): Promise<Resultat<{ ok?: true }>> {
  return (await ecrireJson(supabase, cheminReglage(moi.id), non ? { non: true } : {})) ? { ok: true } : { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
}
