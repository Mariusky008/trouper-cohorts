/**
 * ⚔️ LE DUEL ÉCLAIR, CÔTÉ SERVEUR (phase 2, lots D1 et D2 — `duel-eclair.ts`, `docs/univers/suite.md`, 2.4 et 2.5).
 *
 * Des fichiers, sans migration :
 * - `decouvrir/duels/<maison>/<vidéo>/<id>.json` = le duel (`DuelEclair`, plus les `h` des joueurs, jamais envoyés) ;
 *   ceux d'une vidéo sont relus au plus toutes les 30 s par serveur (un changement l'oublie sur ce serveur) ;
 * - `<h>/duels.json` = { l: [{ id, m, video, titre, role, le }] } : mes duels, et les défis qu'on m'a lancés ;
 * - 🎬 (phase 3, lot E2) `decouvrir/duels/<maison>/jours/<jour>.json` = { l: [{ video, id, le }] } : les duels de ce jour
 *   dont les deux tours sont joués (écrit au second tour), pour la carte « ⚔️ Débat terminé » du lendemain ;
 * - 🎙 (lot D3) `decouvrir/duels/<maison>/<vidéo>/son/<id>-<a|b>.<ext>` : la voix d'un tour, lue par une adresse signée
 *   (une heure). Elle est transcrite à l'envoi (la transcription du talkie, dans ses 40 par jour) : ses sous-titres, tels
 *   quels ; un mot interdit, et on propose de la refaire.
 *
 * ⚔️ (lot L2, `duel-direct.ts`) Le duel en direct : le même fichier, avec `direct` = { lance, accepte? } ; lancé quand les
 * deux sont dans la salle de la vidéo (c'est `fil-videos-serveur.ts` qui le voit). Pas de notification : ils sont là.
 *
 * L'adversaire proposé : quelqu'un de l'autre camp (sa fiche de camp, `camps-serveur.ts`) qui l'a choisi aujourd'hui, dans
 * la même maison, qu'on ne cache pas, pas déjà en duel avec moi sur cette vidéo ; chez les 15-17 ans, un de mes proches
 * seulement (relu par le juriste le 3 décembre). Le défi lui arrive en notification et dans Activité.
 *
 * FICHIER SERVEUR.
 */
import { randomBytes } from "node:crypto";
import type { RushDUnCote } from "./reactions-video";
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import { SEAU_FIGURINES, deposer, ecrireJson, lireJson, prochesDe, signer } from "./ma-figurine-serveur";
import { motInterdit } from "./mots-interdits";
import { qui8, sonDe, transcrireDuJour } from "./talkie-serveur";
import { garde, oublier, souvenu } from "./memoire-courte";
import { saFicheVue } from "./salons-ouverts-serveur";
import { groupesParPaire, type DebatTermine, type GroupeEpisodes } from "./episode-duel";
import { fichesDeLaVideo, type FicheCamp } from "./camps-serveur";
import { campValide, campsDuTheme } from "./camps";
import type { MaisonSalons } from "./salons-ouverts";
import {
  DUEL,
  PHRASES_DUEL,
  armeValide,
  debutDePreuve,
  dureeDeVoix,
  etatDuel,
  idDuelValide,
  lienDuel,
  monTour,
  texteDePancarteDuel,
  type DuelEclair,
  type DuelVu,
  type InvitationDuel,
  type JoueurDuel,
  type TourDuel,
  SALLE_DUEL,
  coteValide,
  penche,
  voteOuvert,
  type CoteDuel,
  type PassageDuel,
  type SalleDuel,
  type RushesDuel,
  type SpectateurDuel,
  MENTIONS_DUEL,
  bascule,
  mentionGagnee,
  mentionValide,
  type CleMention,
  type ResultatDuel,
  dansLePartage,
  debatDuLien,
  mentionsOuvertes,
  type DuelDuMoment,
} from "./duel-eclair";
import { PHRASES_DUEL_DIRECT, montreMs, phaseDirect, seJoue } from "./duel-direct";
import { MOMENTS, PHRASES_MOMENTS, REACTIONS_PAR_MINUTE, momentValide, montageDuDuel, phrasesDeLaTranscription, quoiValide, reactionDuelValide, type CleReactionDuel, type Montage, type QuoiGeste } from "./moments-duel";
import { PHRASES_POTES, fenetreDesPotes, potesOuverts, potesVus, type PotesVus } from "./potes-duel";
import { PHRASES_DUEL_DISTANCE, QUESTION_DUEL, dureeReponseMs, texteDeQuestion } from "./duel-distance";
import { figurineVivante } from "./expressions-figurine-serveur";
import { noterTraversee } from "./portrait-traces-serveur";
import type { FigurineVivante } from "./expressions-figurine";
import { rushVu } from "./rushes-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Qui = { q: string; h: string; prenom: string; figurine: string | null };
type VideoDuel = { id: string; titre: string; theme: string; duree: number };
type DuelGarde = DuelEclair & { ha: string; hb: string | null };
export type MesDuels = { l?: { id: string; m: MaisonSalons; video: string; titre: string; role: "a" | "b"; le: number }[] };

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const GARDES_MS = 30_000;
const dossier = (m: MaisonSalons, video: string) => `decouvrir/duels/${m}/${video}`;
const cleMemoire = (m: MaisonSalons, video: string) => `duels:${m}:${video}`;
export const cheminMes = (h: string) => `${h}/duels.json`;
const nouvelId = () => [...randomBytes(12)].map((o) => "abcdefghijklmnopqrstuvwxyz0123456789"[o % 36]).join("");

async function duelsDeLaVideoGardes(supabase: Supabase, m: MaisonSalons, video: string): Promise<DuelGarde[]> {
  return souvenu(cleMemoire(m, video), GARDES_MS, async () => {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(m, video), { limit: 200, sortBy: { column: "name", order: "asc" } });
    const noms = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => /^[a-z0-9]{12}\.json$/.test(n));
    const l = await Promise.all(noms.map((n) => lireJson<DuelGarde>(supabase, `${dossier(m, video)}/${n}`).catch(() => ({}) as Partial<DuelGarde>)));
    return l.filter((d): d is DuelGarde => idDuelValide(d.id) && Boolean(d.a?.q) && Array.isArray(d.tours));
  });
}

export async function lireDuel(supabase: Supabase, m: MaisonSalons, video: string, id: unknown): Promise<DuelGarde | null> {
  if (!idDuelValide(id)) return null;
  const d = (await lireJson<DuelGarde>(supabase, `${dossier(m, video)}/${id}.json`).catch(() => ({}))) as Partial<DuelGarde>;
  return idDuelValide(d.id) && d.a?.q && Array.isArray(d.tours) ? (d as DuelGarde) : null;
}

async function ecrireDuel(supabase: Supabase, m: MaisonSalons, d: DuelGarde): Promise<boolean> {
  const ok = await ecrireJson(supabase, `${dossier(m, d.video)}/${d.id}.json`, d);
  oublier(cleMemoire(m, d.video));
  return ok;
}

async function noterDansMesDuels(supabase: Supabase, h: string, x: NonNullable<MesDuels["l"]>[number]) {
  const mes = await lireJson<MesDuels>(supabase, cheminMes(h)).catch(() => ({}) as MesDuels);
  const l = (Array.isArray(mes.l) ? mes.l : []).filter((y) => y.id !== x.id);
  await ecrireJson(supabase, cheminMes(h), { l: [x, ...l].slice(0, DUEL.mesDuels) }).catch(() => false);
}

/** Mon camp sur cette vidéo (ma fiche de camp), sinon rien. */
async function monCamp(supabase: Supabase, m: MaisonSalons, video: string, q: string): Promise<{ camp: 1 | 2; fiche: FicheCamp } | null> {
  const f = (await fichesDeLaVideo(supabase, m, video)).find((x) => s(x.q) === q);
  const camp = campValide(f?.camp);
  return f && camp ? { camp, fiche: f } : null;
}

const vu = (d: DuelEclair, q: string, monC: 1 | 2 | null, maintenant: number): DuelVu => {
  const aMoi = monTour(d, q, monC, maintenant);
  const direct = phaseDirect(d, maintenant);
  return {
    id: d.id,
    video: d.video,
    ...(d.titre ? { titre: d.titre } : {}),
    t: d.t,
    question: d.question,
    camps: d.camps,
    a: { ...d.a, moi: d.a.q === q },
    b: d.b ? { ...d.b, moi: d.b.q === q } : null,
    etat: etatDuel(d, maintenant),
    tours: d.tours,
    ...(aMoi ? { aMoi } : {}),
    accord: { a: Boolean(d.accord?.a), b: Boolean(d.accord?.b) },
    ...(direct && d.direct ? { direct: { ...direct, lance: d.direct.lance, ...(typeof d.direct.accepte === "number" ? { accepte: d.direct.accepte } : {}), maintenant } } : {}),
  };
};
const sansH = (g: DuelGarde): DuelEclair => {
  const { ha, hb, ...d } = g;
  void ha;
  void hb;
  return d;
};

/**
 * 🎙 Les voix des tours : leur adresse signée (le chemin ne part jamais). 😇😈 (lot AD5) avec `g` (le duel gardé) : les
 * rushes du côté de chaque joueur qui joue avec son ange ou son démon (sans eux, le côté tombe : sa figurine joue).
 */
async function avecLesVoix(supabase: Supabase, d: DuelVu, g?: DuelGarde): Promise<DuelVu> {
  const tours = d.tours.some((x) => x.son) ? await Promise.all(d.tours.map(async (x) => (x.son ? { ...x, son: await signer(supabase, x.son).catch(() => "") } : x))) : d.tours;
  if (!g || (!d.a.cote && !d.b?.cote)) return { ...d, tours };
  const { angeDemonDeQuelquun } = await import("./ange-demon-fabrique-serveur");
  const avec = async <J extends { cote?: "ange" | "demon"; rush?: RushDUnCote }>(j: J, h: string | null | undefined): Promise<J> => {
    if (!j.cote) return j;
    const r = h ? (await angeDemonDeQuelquun(supabase, h).catch(() => null))?.[j.cote] : undefined;
    if (r) return { ...j, rush: r };
    const { cote, ...sans } = j;
    void cote;
    return sans as J;
  };
  const [a, b] = await Promise.all([avec(d.a, g.ha), d.b ? avec(d.b, g.hb) : Promise.resolve(null)]);
  return { ...d, tours, a, b };
}
/** 😇😈 (lot AD5) le côté demandé, seulement si son ange et son démon sont faits ; sinon rien (sa figurine joue). */
async function coteDuJoueur(supabase: Supabase, h: string, x: unknown): Promise<"ange" | "demon" | undefined> {
  if (x !== "ange" && x !== "demon") return undefined;
  const { angeDemonDeQuelquun } = await import("./ange-demon-fabrique-serveur");
  return (await angeDemonDeQuelquun(supabase, h).catch(() => null))?.[x] ? x : undefined;
}

/** ⚔️ Les duels d'une vidéo pour moi : les miens d'abord, puis ceux qui m'attendent, puis les autres (sans les éteints, sauf les miens). */
export async function duelsDeLaVideo(supabase: Supabase, m: MaisonSalons, video: string, o: { q: string; caches: Set<string> }, maintenant = Date.now()): Promise<DuelVu[]> {
  const [l, mien] = await Promise.all([duelsDeLaVideoGardes(supabase, m, video), monCamp(supabase, m, video, o.q).catch(() => null)]);
  const vus = l
    .filter((d) => !o.caches.has(d.a.q) && !(d.b && o.caches.has(d.b.q)))
    .map((d) => ({ d: vu(sansH(d), o.q, mien?.camp ?? null, maintenant), g: d }))
    .filter(({ d }) => d.etat !== "eteint" || d.a.moi || d.b?.moi);
  const rang = (d: DuelVu) => (d.aMoi ? 3 : d.a.moi || d.b?.moi ? 2 : d.etat === "attend-b" && !d.b ? 1 : 0);
  const tries = vus.sort((x, y) => rang(y.d) - rang(x.d) || (y.d.tours.at(-1)?.le ?? 0) - (x.d.tours.at(-1)?.le ?? 0)).slice(0, DUEL.parVideo);
  return Promise.all(tries.map(({ d, g }) => avecLesVoix(supabase, d, g)));
}

/** L'adversaire proposé : quelqu'un de l'autre camp, vu aujourd'hui (`sauf` : ceux qu'on a passés). */
export async function adversaireDuDuel(
  supabase: Supabase,
  m: MaisonSalons,
  video: string,
  moi: Qui,
  o: { sauf: string[]; caches: Set<string> },
  maintenant = Date.now(),
): Promise<{ adversaire?: JoueurDuel & { proche: boolean }; error?: string; statut?: number }> {
  const [fiches, duels, mien] = await Promise.all([fichesDeLaVideo(supabase, m, video), duelsDeLaVideoGardes(supabase, m, video), monCamp(supabase, m, video, moi.q)]);
  if (!mien) return { error: "Choisis d’abord ton camp.", statut: 409 };
  const aujourdhui = jourParis(new Date(maintenant));
  const dejaContre = new Set(duels.filter((d) => d.a.q === moi.q || d.b?.q === moi.q).flatMap((d) => [d.a.q, d.b?.q ?? ""]));
  const proches = await prochesDe(supabase, moi.h).catch(() => new Set<string>());
  const candidats = fiches
    .filter((f) => campValide(f.camp) && f.camp !== mien.camp && s(f.q) !== moi.q && s(f.h))
    .filter((f) => jourParis(new Date(Number(f.le) || 0)) === aujourdhui)
    .filter((f) => !o.caches.has(s(f.q)) && !o.sauf.includes(s(f.q)) && !dejaContre.has(s(f.q)))
    // (🧒 15-17 ans : entre proches seulement, par défaut)
    .filter((f) => m !== "jeunes" || proches.has(s(f.h)))
    .sort((a, b) => Number(proches.has(s(b.h))) - Number(proches.has(s(a.h))) || (Number(b.le) || 0) - (Number(a.le) || 0));
  const f = candidats[0];
  if (!f) return {};
  return { adversaire: { q: s(f.q), prenom: s(f.prenom) || "Quelqu’un", figurine: f.figurine ? s(f.figurine) : null, camp: f.camp as 1 | 2, proche: proches.has(s(f.h)) } };
}

/**
 * ⚔️ Lancer un duel : contre l'adversaire proposé (`contre` : sa clé), ou ouvert (`ouvert`). ⚔️ (lot L2) `direct` : les deux
 * sont dans la salle — le défi y arrive tout de suite, 20 s pour accepter, sans notification ; à toute heure.
 */
export async function lancerDuel(
  supabase: Supabase,
  m: MaisonSalons,
  v: VideoDuel,
  moi: Qui,
  p: { contre?: unknown; ouvert?: unknown; t?: number | null; accord?: unknown; direct?: boolean; cote?: unknown },
  prevenir: (h: string, notif: { titre: string; corps: string; url: string; tag: string }) => Promise<unknown>,
  maintenant = Date.now(),
): Promise<{ duel?: DuelVu; error?: string; statut?: number }> {
  const c = campsDuTheme(v.theme);
  const direct = p.direct === true && p.ouvert !== true;
  if (!c) return { error: "Pas de « Qui a raison ? » sur cette vidéo.", statut: 404 };
  const [mien, duels, fiches] = await Promise.all([monCamp(supabase, m, v.id, moi.q), duelsDeLaVideoGardes(supabase, m, v.id), fichesDeLaVideo(supabase, m, v.id)]);
  if (!mien) return { error: "Choisis d’abord ton camp.", statut: 409 };
  const jour = jourParis(new Date(maintenant));
  if (!direct && etatDuel({ tours: [], jour }, maintenant) === "eteint") return { error: "Les « Qui a raison ? » du jour s’arrêtent à 20 h. Reviens demain.", statut: 409 };
  // (⚔️ un seul duel en direct à la fois dans la salle : c'est une scène)
  if (direct && duels.some((x) => seJoue(phaseDirect(x, maintenant)))) return { error: PHRASES_DUEL_DIRECT.dejaUnDuel, statut: 409 };
  const lances = duels.filter((d) => d.a.q === moi.q && etatDuel(d, maintenant) !== "eteint" && etatDuel(d, maintenant) !== "fini");
  if (lances.length >= DUEL.lancesParVideo) return { error: "Tu en as déjà un en cours sur cette vidéo.", statut: 409 };
  const ouvert = p.ouvert === true;
  let b: JoueurDuel | null = null;
  let hb: string | null = null;
  if (!ouvert) {
    const f = fiches.find((x) => s(x.q) === s(p.contre));
    if (!f || !campValide(f.camp) || f.camp === mien.camp || s(f.q) === moi.q) return { error: "Cette personne n’est plus dans l’autre camp.", statut: 409 };
    if (m === "jeunes" && !(await prochesDe(supabase, moi.h).catch(() => new Set<string>())).has(s(f.h))) return { error: "Chez les 15-17 ans, on défie un proche.", statut: 403 };
    b = { q: s(f.q), prenom: s(f.prenom) || "Quelqu’un", figurine: f.figurine ? s(f.figurine) : null, camp: f.camp as 1 | 2 };
    hb = s(f.h);
  }
  const t = typeof p.t === "number" && Number.isFinite(p.t) && p.t >= 0 ? Math.round(p.t) : null;
  const cote = await coteDuJoueur(supabase, moi.h, p.cote);
  const d: DuelGarde = { id: nouvelId(), video: v.id, titre: v.titre, t, question: c.question, camps: c.camps, a: { q: moi.q, prenom: moi.prenom, figurine: moi.figurine, camp: mien.camp, ...(cote ? { cote } : {}) }, b, jour, le: maintenant, tours: [], ...(p.accord === true ? { accord: { a: true as const } } : {}), ...(direct ? { direct: { lance: maintenant } } : {}), ha: moi.h, hb };
  if (!(await ecrireDuel(supabase, m, d))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  await noterDansMesDuels(supabase, moi.h, { id: d.id, m, video: v.id, titre: v.titre, role: "a", le: maintenant });
  if (b && hb) {
    await noterDansMesDuels(supabase, hb, { id: d.id, m, video: v.id, titre: v.titre, role: "b", le: maintenant });
    // (⚔️ en direct, il est dans la salle : le défi y arrive, pas de notification)
    if (!direct) await prevenir(hb, { titre: PHRASES_DUEL.invitation(moi.prenom, c.camps[b.camp - 1].e, t), corps: `« ${v.titre} » · ${PHRASES_DUEL.jusqua}`, url: lienDuel(v.id, d.id), tag: `duel-${d.id}` }).catch(() => undefined);
  }
  return { duel: await avecLesVoix(supabase, vu(sansH(d), moi.q, mien.camp, maintenant), d) };
}

/** 🪧 ⏪ Jouer son tour (le premier de l'adversaire vaut acceptation ; le défi ouvert : le premier de l'autre camp le prend). */
export async function jouerTourDuel(
  supabase: Supabase,
  m: MaisonSalons,
  v: VideoDuel,
  moi: Qui,
  p: { id?: unknown; arme?: unknown; texte?: unknown; t?: unknown; son?: unknown; duree?: unknown; accord?: unknown; cote?: unknown },
  prevenir: (h: string, notif: { titre: string; corps: string; url: string; tag: string }) => Promise<unknown>,
  maintenant = Date.now(),
): Promise<{ duel?: DuelVu; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, v.id, p.id);
  if (!d) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  const mien = await monCamp(supabase, m, v.id, moi.q);
  const role = monTour(d, moi.q, mien?.camp ?? null, maintenant);
  if (!role) return { error: etatDuel(d, maintenant) === "attend-b" || etatDuel(d, maintenant) === "attend-a" ? "Ce n’est pas ton tour." : "C’est fini pour celui-ci.", statut: 409 };
  if (!armeValide(p.arme)) return { error: "Quelle arme ?", statut: 400 };
  // (⚔️ lot L2 : en direct, son tour joué pendant le défi vaut acceptation ; personne n'est prévenu, ils sont dans la salle)
  const enDirect = phaseDirect(d, maintenant);
  let tour: TourDuel;
  if (p.arme === "pancarte") {
    const r = texteDePancarteDuel(p.texte);
    if ("refus" in r) return { error: PHRASES_DUEL.refus(r.refus), statut: 400 };
    tour = { de: role, arme: "pancarte", texte: r.texte, le: maintenant };
  } else if (p.arme === "voix") {
    const son = sonDe(p.son);
    const duree = dureeDeVoix(p.duree);
    if (!son || duree === null) return { error: "Ta voix n’a pas pu partir : refais-la (une à trente secondes).", statut: 400 };
    // (ses sous-titres : sa transcription, telle quelle ; sans transcription ce jour-là, la voix part sans)
    const segments = await transcrireDuJour(supabase, moi.h, son, duree).catch(() => null);
    const sous = (segments ?? []).map((x) => s(x.text)).join(" ").replace(/\s+/g, " ").trim().slice(0, 600);
    if (sous && motInterdit(sous)) return { error: PHRASES_DUEL.voixRefaite, statut: 400 };
    const chemin = `${dossier(m, v.id)}/son/${d.id}-${role}.${son.ext}`;
    if (!(await deposer(supabase, chemin, son.octets, son.type))) return { error: "Ta voix n’est pas partie. Réessaie dans un instant.", statut: 502 };
    // (✨ lot L3 : ses phrases, horodatées par la transcription — pour couper les meilleurs moments entre deux phrases)
    const phrases = phrasesDeLaTranscription(segments, duree);
    tour = { de: role, arme: "voix", son: chemin, duree, ...(sous ? { texte: sous } : {}), ...(phrases.length > 1 ? { phrases } : {}), le: maintenant };
  } else {
    const t = debutDePreuve(p.t, v.duree);
    if (t === null) return { error: "À quel moment de la vidéo ?", statut: 400 };
    tour = { de: role, arme: "preuve", t, le: maintenant };
  }
  // (le défi ouvert : je le prends)
  if (role === "b" && !d.b) {
    if (m === "jeunes" && !(await prochesDe(supabase, moi.h).catch(() => new Set<string>())).has(d.ha)) return { error: "Chez les 15-17 ans, on répond au défi d’un proche.", statut: 403 };
    d.b = { q: moi.q, prenom: moi.prenom, figurine: moi.figurine, camp: (mien?.camp ?? 1) as 1 | 2 };
    d.hb = moi.h;
  }
  // 😇😈 (lot AD5) sa première réponse vaut acceptation : il choisit là son côté, gardé ensuite
  if (role === "b" && d.b && !d.direct && !d.tours.some((x) => x.de === "b") && !d.b.cote) {
    const cote = await coteDuJoueur(supabase, moi.h, p.cote);
    if (cote) d.b = { ...d.b, cote };
  }
  // (🤝 lot E4 : sa première réponse vaut acceptation — et sa case d'accord de partage avec)
  if (role === "b" && p.accord !== undefined) d.accord = { ...d.accord, ...(p.accord === true ? { b: true as const } : {}) };
  if (role === "b" && p.accord === false && d.accord?.b) delete d.accord.b;
  if (role === "b" && enDirect?.etape === "defi" && d.direct) d.direct = { ...d.direct, accepte: maintenant };
  d.tours = [...d.tours.filter((x) => x.de !== role), tour];
  if (!(await ecrireDuel(supabase, m, d))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  // 🎬 (phase 3, E2) les deux tours joués : le duel aura son épisode, on le note pour le fil du lendemain
  if (d.b && d.tours.some((x) => x.de === "a") && d.tours.some((x) => x.de === "b")) await noterDuelDuJour(supabase, m, d, maintenant).catch(() => undefined);
  if (role === "b") {
    await noterDansMesDuels(supabase, moi.h, { id: d.id, m, video: v.id, titre: v.titre, role: "b", le: maintenant });
    // (à celui qui a lancé : son tour, le seul — en direct, il le voit dans la salle)
    if (!enDirect) await prevenir(d.ha, { titre: `⚔️ ${moi.prenom} a relevé ton défi`, corps: `${PHRASES_DUEL.aToi} « ${v.titre} »`, url: lienDuel(v.id, d.id), tag: `duel-${d.id}` }).catch(() => undefined);
  } else if (d.hb && !enDirect) {
    await prevenir(d.hb, { titre: `⚔️ ${moi.prenom} a joué son tour`, corps: `« ${v.titre} » · ${PHRASES_DUEL.fini}`, url: lienDuel(v.id, d.id), tag: `duel-${d.id}` }).catch(() => undefined);
  }
  return { duel: await avecLesVoix(supabase, vu(sansH(d), moi.q, mien?.camp ?? null, maintenant), d) };
}

/** 🤝 (lot E4) Changer d'avis sur le partage (un joueur, jusqu'au partage). */
export async function changerAccordDuel(supabase: Supabase, m: MaisonSalons, video: string, moi: Qui, id: unknown, oui: unknown, maintenant = Date.now()): Promise<{ duel?: DuelVu; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, video, id);
  if (!d) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  const cote = d.a.q === moi.q ? "a" : d.b?.q === moi.q ? "b" : null;
  if (!cote) return { error: "Seuls les deux joueurs choisissent.", statut: 403 };
  const accord = { ...d.accord };
  if (oui === true) accord[cote] = true;
  else delete accord[cote];
  d.accord = accord;
  if (!(await ecrireDuel(supabase, m, d))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  oublier(`episodes:${moi.h}`);
  return { duel: await avecLesVoix(supabase, vu(sansH(d), moi.q, null, maintenant), d) };
}

/** « Pas aujourd'hui » : le défi s'éteint, sans rien de blessant (celui qui a lancé le voit éteint, sans plus). */
export async function declinerDuel(supabase: Supabase, m: MaisonSalons, video: string, moi: Qui, id: unknown, maintenant = Date.now()): Promise<{ ok?: true; enDirect?: true; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, video, id);
  if (!d) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  if (d.b?.q !== moi.q || etatDuel(d, maintenant) !== "attend-b") return { ok: true };
  const enDirect = Boolean(phaseDirect(d, maintenant));
  d.refuse = true;
  await ecrireDuel(supabase, m, d);
  return { ok: true, ...(enDirect ? { enDirect: true as const } : {}) };
}

/** ⚔️ (lot L2) « Accepter » le défi en direct (dans ses 20 s) : son tour commence, 30 s au plus. */
export async function accepterDuel(supabase: Supabase, m: MaisonSalons, video: string, moi: Qui, p: { id?: unknown; accord?: unknown; cote?: unknown }, maintenant = Date.now()): Promise<{ duel?: DuelVu; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, video, p.id);
  if (!d) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  if (d.b?.q !== moi.q) return { error: PHRASES_DUEL_DIRECT.pasPourToi, statut: 403 };
  const ph = phaseDirect(d, maintenant);
  if (!ph || !d.direct) return { error: PHRASES_DUEL_DIRECT.plusEnDirect, statut: 409 };
  if (ph.etape === "defi") {
    d.direct = { ...d.direct, accepte: maintenant };
    if (p.accord === true) d.accord = { ...d.accord, b: true };
    // 😇😈 (lot AD5) « Qui joue pour toi ? » : son ange, son démon, ou lui
    const cote = await coteDuJoueur(supabase, moi.h, p.cote);
    if (cote && d.b) d.b = { ...d.b, cote };
    if (!(await ecrireDuel(supabase, m, d))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  }
  const mien = await monCamp(supabase, m, video, moi.q).catch(() => null);
  return { duel: await avecLesVoix(supabase, vu(sansH(d), moi.q, mien?.camp ?? null, maintenant), d) };
}

/**
 * ⚔️ (lot L2) Le duel en direct, là maintenant, pour moi : le duel (son étape, l'heure du serveur) et sa salle. `regarde` :
 * j'ai la salle ouverte sous les yeux — je compte alors parmi ceux qui ont regardé le duel (sinon, je ne fais que lire).
 */
export async function duelEnDirect(supabase: Supabase, m: MaisonSalons, video: string, moi: Qui, id: unknown, caches: Set<string>, regarde: boolean, maintenant = Date.now()): Promise<{ duel?: DuelVu; salle?: SalleDuel; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, video, id);
  if (!d || caches.has(d.a.q) || (d.b && caches.has(d.b.q))) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  const [mien, salle] = await Promise.all([monCamp(supabase, m, video, moi.q).catch(() => null), salleDe(supabase, m, video, d, moi, caches, maintenant, regarde)]);
  return { duel: await avecLesVoix(supabase, vu(sansH(d), moi.q, mien?.camp ?? null, maintenant), d), salle };
}

/** Un duel, pour moi (le lien d'une notification). */
export async function unDuel(supabase: Supabase, m: MaisonSalons, video: string, q: string, id: unknown, maintenant = Date.now()): Promise<DuelVu | null> {
  const d = await lireDuel(supabase, m, video, id);
  if (!d) return null;
  const mien = await monCamp(supabase, m, video, q).catch(() => null);
  return avecLesVoix(supabase, vu(sansH(d), q, mien?.camp ?? null, maintenant), d);
}

/** 🛎️ Les défis qu'on m'a lancés, qui m'attendent encore (Activité, la cloche). */
export async function mesInvitationsDuel(supabase: Supabase, h: string, maintenant = Date.now()): Promise<InvitationDuel[]> {
  const mes = await lireJson<MesDuels>(supabase, cheminMes(h)).catch(() => ({}) as MesDuels);
  const aujourdhui = jourParis(new Date(maintenant));
  const candidats = (Array.isArray(mes.l) ? mes.l : []).filter((x) => x.role === "b" && jourParis(new Date(Number(x.le) || 0)) === aujourdhui).slice(0, 10);
  const l = await Promise.all(
    candidats.map(async (x): Promise<InvitationDuel | null> => {
      const d = await lireDuel(supabase, x.m, x.video, x.id);
      if (!d || d.hb !== h || etatDuel(d, maintenant) !== "attend-b") return null;
      return { id: d.id, video: d.video, titre: d.titre, de: d.a.prenom, figurine: d.a.figurine, e: d.b ? d.camps[d.b.camp - 1].e : "⚡", t: d.t, le: d.le };
    }),
  );
  return l.filter((x): x is InvitationDuel => x !== null);
}

// ═══ 🚶 LA SALLE QUI TRAVERSE (lot D4) ═══
// `decouvrir/duels/<maison>/<vidéo>/salle-<id>/<q>.json` = { h, prenom, figurine, cote?, de?, passe?, coeurs?, mentions?,
// vu?, le } : ma place dans la salle de ce duel (la tribune où je suis, d'où je viens, quand j'ai traversé), mes ❤️, mes
// mentions (lot D5) ; écrite à ma première visite (combien l'ont vu, pour les joueurs). Sans fiche, un spectateur est
// assis dans la tribune de son camp (sa fiche de camp). Relue au plus toutes les 15 s par serveur.
type PlaceSalle = { h?: string; prenom?: string; figurine?: string | null; cote?: CoteDuel; de?: CoteDuel; passe?: number; coeurs?: CoteDuel[]; mentions?: Partial<Record<CleMention, CoteDuel>>; vu?: number; le?: number; rx?: ReactionGardee[]; ecoute?: EcouteGardee[]; question?: QuestionGardee; reponse?: ReponseGardee };
// 👂 (R3) un joueur, pendant le tour de l'autre (quand il l'a regardé) : ses réactions, à la seconde de ce tour
// (❓ R3b : `r`, pendant sa réponse à une question)
type EcouteGardee = { de: CoteDuel; s: number; quoi: CleReactionDuel; le: number; r?: true };
// ❓ (R3b) ma question à un joueur (une par duel) ; un joueur : sa réponse à une question (la clé de qui l'a posée)
type QuestionGardee = { a: CoteDuel; texte: string; le: number };
type ReponseGardee = { question: string; arme: "voix" | "ecrit"; texte?: string; son?: string; duree?: number; le: number };
// ✨ (lot L3) mes gestes pendant un tour, à la seconde (le tour regardé, la seconde de son passage) : les meilleurs moments
type ReactionGardee = { de: CoteDuel; s: number; quoi: QuoiGeste; vers?: CoteDuel; le?: number; r?: true };
/** 😂 les réactions montrées (elles s'envolent des têtes) : celles de ces dernières secondes */
const REACTIONS_RECENTES_MS = 20_000;
const dossierSalle = (m: MaisonSalons, video: string, id: string) => `${dossier(m, video)}/salle-${id}`;
const cleSalle = (m: MaisonSalons, video: string, id: string) => `duel-salle:${m}:${video}:${id}`;

async function placesDeLaSalle(supabase: Supabase, m: MaisonSalons, video: string, id: string, gardeMs = 15_000): Promise<Map<string, PlaceSalle>> {
  return souvenu(cleSalle(m, video, id), gardeMs, async () => {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierSalle(m, video, id), { limit: 300, sortBy: { column: "name", order: "asc" } });
    const noms = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => /^[A-Za-z0-9_-]{4,16}\.json$/.test(n));
    const l = await Promise.all(noms.map(async (n) => [n.replace(/\.json$/, ""), await lireJson<PlaceSalle>(supabase, `${dossierSalle(m, video, id)}/${n}`).catch(() => ({}) as PlaceSalle)] as const));
    return new Map(l);
  });
}

/** 🚶 La salle d'un duel, vue par moi : les deux tribunes (des têtes), les dernières traversées, les ❤️. */
export async function salleDuDuel(supabase: Supabase, m: MaisonSalons, video: string, id: unknown, moi: Qui, caches: Set<string>, maintenant = Date.now(), o: { vivantes?: boolean } = {}): Promise<{ salle?: SalleDuel; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, video, id);
  if (!d) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  // (🎭 R3 : la figurine vivante des deux joueurs, demandée une fois, à l'ouverture de la scène à distance)
  const [salle, vivantes, rushes] = await Promise.all([
    salleDe(supabase, m, video, d, moi, caches, maintenant),
    o.vivantes && d.b && !d.direct ? vivantesDesJoueurs(supabase, d) : Promise.resolve(undefined),
    o.vivantes && d.b && !d.direct ? rushesDesJoueurs(supabase, d).catch(() => undefined) : Promise.resolve(undefined),
  ]);
  return { salle: { ...salle, ...(vivantes ? { vivantes } : {}), ...(rushes ? { rushes } : {}) } };
}

/**
 * 🎬 (lot FJ5) Les rushes des deux joueurs, s'ils sont tournés : « a » (à gauche) parle vers la droite (« accuse vers la
 * droite »), « b » (à droite) vers la gauche ; au verdict, « fait le malin » et « se cache ».
 */
async function rushesDesJoueurs(supabase: Supabase, d: DuelGarde): Promise<Partial<Record<CoteDuel, RushesDuel>> | undefined> {
  const pour = async (h: string | null | undefined, parle: string): Promise<RushesDuel | null> => {
    if (!h) return null;
    const [p, g, x] = await Promise.all([rushVu(supabase, h, parle).catch(() => null), rushVu(supabase, h, "malin").catch(() => null), rushVu(supabase, h, "cache").catch(() => null)]);
    const r: RushesDuel = { ...(p ? { parle: p } : {}), ...(g ? { gagne: g } : {}), ...(x ? { perd: x } : {}) };
    return Object.keys(r).length ? r : null;
  };
  const [a, b] = await Promise.all([pour(d.ha, "d34"), pour(d.hb, "g34")]);
  return a || b ? { ...(a ? { a } : {}), ...(b ? { b } : {}) } : undefined;
}

/** 🎭 (R3) La figurine vivante des deux joueurs (sa tête prend l'émotion de ses réactions) ; rien pour qui n'en a pas. */
async function vivantesDesJoueurs(supabase: Supabase, d: DuelGarde): Promise<Partial<Record<CoteDuel, FigurineVivante>> | undefined> {
  const [a, b] = await Promise.all([figurineVivante(supabase, d.ha).catch(() => null), d.hb ? figurineVivante(supabase, d.hb).catch(() => null) : Promise.resolve(null)]);
  return a || b ? { ...(a ? { a } : {}), ...(b ? { b } : {}) } : undefined;
}

async function salleDe(supabase: Supabase, m: MaisonSalons, video: string, d: DuelGarde, moi: Qui, caches: Set<string>, maintenant: number, compter = true): Promise<SalleDuel> {
  const q = moi.q;
  // (⚔️ lot L2 : en direct, on voit les gens traverser — la salle se relit toutes les 2 s, au lieu de 15)
  const enDirect = phaseDirect(d, maintenant);
  const gardeMs = enDirect ? 2_000 : 15_000;
  const [lues, fiches] = await Promise.all([placesDeLaSalle(supabase, m, video, d.id, gardeMs), fichesDeLaVideo(supabase, m, video)]);
  let places = lues;
  // (👀 ma première visite, spectateur : elle compte pour « combien l'ont vu » — une fois)
  if (compter && d.a.q !== q && d.b?.q !== q && !places.has(q) && voteOuvert(d, maintenant)) {
    if (await ecrireJson(supabase, `${dossierSalle(m, video, d.id)}/${q}.json`, { h: moi.h, prenom: moi.prenom, figurine: moi.figurine, vu: maintenant, le: maintenant } satisfies PlaceSalle).catch(() => false)) {
      oublier(cleSalle(m, video, d.id));
      places = await placesDeLaSalle(supabase, m, video, d.id, gardeMs);
    }
  }
  const campVers = (camp: unknown): CoteDuel | undefined => (campValide(camp) ? (camp === d.a.camp ? "a" : "b") : undefined);
  const joueurs = new Set([d.a.q, d.b?.q].filter(Boolean) as string[]);
  // (chacun : sa fiche de salle, sinon son camp ; ⚔️ en direct, seulement ceux qui ont regardé le duel — leur place)
  const gens = new Map<string, { prenom: string; figurine: string | null; cote?: CoteDuel; place?: PlaceSalle }>();
  const parFiche = new Map<string, { prenom: string; figurine: string | null; cote?: CoteDuel }>();
  for (const f of fiches) if (s(f.q)) parFiche.set(s(f.q), { prenom: s(f.prenom) || "Quelqu’un", figurine: f.figurine ? s(f.figurine) : null, cote: campVers(f.camp) });
  if (!enDirect) for (const [k, x] of parFiche) gens.set(k, x);
  for (const [k, p] of places) {
    const f = parFiche.get(k);
    gens.set(k, { prenom: s(p.prenom) || f?.prenom || "Quelqu’un", figurine: p.figurine !== undefined ? (p.figurine ? s(p.figurine) : null) : (f?.figurine ?? null), cote: coteValide(p.cote) ? p.cote : f?.cote, place: p });
  }
  const spect = (k: string, x: { prenom: string; figurine: string | null }): SpectateurDuel => ({ q: k, prenom: x.prenom, figurine: x.figurine, moi: k === q });
  const tribunes: SalleDuel["tribunes"] = { a: [], b: [] };
  const milieu: SpectateurDuel[] = [];
  const coeurs: SalleDuel["coeurs"] = { a: [], b: [] };
  const passages: PassageDuel[] = [];
  let recus = 0;
  const joueur: CoteDuel | undefined = d.a.q === q ? "a" : d.b?.q === q ? "b" : undefined;
  for (const [k, x] of gens) {
    if (caches.has(k)) continue;
    for (const c of x.place?.coeurs ?? []) {
      if (!coteValide(c)) continue;
      if (joueur === c) recus++;
      coeurs[c].push(spect(k, x));
    }
    if (joueurs.has(k)) continue;
    if (!x.cote) {
      if (enDirect) milieu.push(spect(k, x));
      continue;
    }
    tribunes[x.cote].push(spect(k, x));
    if (x.place?.passe && coteValide(x.place.de) && x.place.de !== x.cote) passages.push({ prenom: x.prenom, vers: x.cote, le: x.place.passe, ...(k === q ? { moi: true as const } : {}) });
  }
  // (moi d'abord : des têtes, sans compter)
  const ordre = (l: SpectateurDuel[]) => l.sort((x, y) => Number(y.moi) - Number(x.moi)).slice(0, SALLE_DUEL.tetes);
  const mienne = joueur ? undefined : gens.get(q)?.cote;
  const ouvert = voteOuvert(d, maintenant) && etatDuel(d, maintenant) !== "eteint";
  // 🏁 (lot D5) après 21 h : la salle telle qu'elle est (plus personne ne bouge), et les mentions
  const spectateurs = [...places].filter(([k]) => !joueurs.has(k));
  let resultat: ResultatDuel | undefined;
  if (!ouvert && !d.refuse && d.b) {
    resultat = {
      bascule: bascule(tribunes.a.length, tribunes.b.length),
      mentions: MENTIONS_DUEL.map((x) => {
        const n = { a: 0, b: 0 };
        for (const [, p] of spectateurs) {
          const c = p.mentions?.[x.cle];
          if (coteValide(c)) n[c]++;
        }
        return { cle: x.cle, pour: mentionGagnee(n.a, n.b) };
      }).filter((x) => x.pour.length),
    };
  }
  // ✨ (lot L3) après le verdict : les phrases du débat, ce que la salle y a fait à la seconde, les meilleurs moments
  const montage: Montage | undefined = resultat
    ? montageDuDuel(
        d.tours,
        spectateurs
          .filter(([k]) => !caches.has(k))
          .flatMap(([k, p]) =>
            (Array.isArray(p.rx) ? p.rx : [])
              // (❓ R3b : ce qui s'est fait pendant une réponse n'entre pas dans les moments du débat)
              .filter((r) => coteValide(r?.de) && typeof r.s === "number" && Number.isFinite(r.s) && quoiValide(r.quoi) && !r.r)
              .map((r) => ({ q: k, de: r.de, s: r.s, quoi: r.quoi, ...(coteValide(r.vers) ? { vers: r.vers } : {}), prenom: s(p.prenom) || "Quelqu’un", figurine: p.figurine ? s(p.figurine) : null })),
          ),
      )
    : undefined;
  // 😂 (la rangée « Réagis ») les réactions de ces dernières secondes, tant que la salle vote : elles s'envolent des têtes
  const reactions = ouvert
    ? spectateurs
        .filter(([k]) => !caches.has(k))
        .flatMap(([k, p]) =>
          (Array.isArray(p.rx) ? p.rx : [])
            .filter((r) => reactionDuelValide(r?.quoi) && typeof r.le === "number" && maintenant - r.le < REACTIONS_RECENTES_MS)
            .map((r) => ({ q: k, prenom: s(p.prenom) || "Quelqu’un", cle: r.quoi as CleReactionDuel, le: r.le as number, ...(k === q ? { moi: true as const } : {}) })),
        )
        .sort((x, y) => x.le - y.le)
        .slice(-20)
    : [];
  // 🗳️ (lot L3) « Et tes potes ? » : aux joueurs, le compteur et la jauge ; aux autres, rien tant que les potes votent,
  // puis leur verdict (sans le nombre)
  let potes: PotesVus | undefined;
  const fenetre = resultat ? fenetreDesPotes(d, maintenant) : null;
  if (fenetre) {
    const potesOuvert = potesOuverts(d, maintenant);
    if (joueur || !potesOuvert) {
      const v = potesVus(await votesDesPotes(supabase, m, video, d.id), fenetre, potesOuvert, null, Boolean(joueur));
      potes = joueur ? v : { ouvert: false, jusqua: fenetre.fin, ...(v.bascule ? { bascule: v.bascule } : {}) };
    } else potes = { ouvert: true, jusqua: fenetre.fin };
  }
  // 👂 (R3) celui qui écoute réagit : les réactions de chaque joueur pendant le tour de l'autre, rangées par le tour écouté
  const ecoutes: NonNullable<SalleDuel["ecoutes"]> = {};
  const ecoutesReponses: NonNullable<SalleDuel["ecoutesReponses"]> = {};
  if (d.b && !d.direct)
    for (const [cote, qj] of [["a", d.a.q], ["b", d.b.q]] as const) {
      const autre: CoteDuel = cote === "a" ? "b" : "a";
      const l = (Array.isArray(places.get(qj)?.ecoute) ? places.get(qj)!.ecoute! : []).filter((r) => r?.de === autre && typeof r.s === "number" && Number.isFinite(r.s) && reactionDuelValide(r.quoi));
      const tri = (x: { s: number }, y: { s: number }) => x.s - y.s;
      const tours = l.filter((r) => !r.r).map((r) => ({ s: r.s, cle: r.quoi })).sort(tri);
      const rep = l.filter((r) => r.r).map((r) => ({ s: r.s, cle: r.quoi })).sort(tri);
      if (tours.length) ecoutes[autre] = tours;
      if (rep.length) ecoutesReponses[autre] = rep;
    }
  // ❓ (R3b) les questions de la salle à chaque joueur (des visages, les plus récentes d'abord), ma question, leurs réponses
  const questions: NonNullable<SalleDuel["questions"]> = {};
  for (const [k, p] of spectateurs) {
    const x = p.question;
    if (caches.has(k) || !x || !coteValide(x.a) || typeof x.texte !== "string" || !x.texte) continue;
    (questions[x.a] ??= []).push({ q: k, prenom: s(p.prenom) || "Quelqu’un", figurine: p.figurine ? s(p.figurine) : null, texte: x.texte, le: Number(x.le) || 0, ...(k === q ? { moi: true as const } : {}) });
  }
  for (const c of ["a", "b"] as const) if (questions[c]) questions[c] = questions[c]!.sort((x, y) => y.le - x.le).slice(0, QUESTION_DUEL.parJoueur);
  const mq = joueur ? undefined : places.get(q)?.question;
  const maQuestion = mq && coteValide(mq.a) && mq.texte ? { a: mq.a, texte: mq.texte } : undefined;
  const reponses = d.b && !d.direct ? await reponsesDuDuel(supabase, m, video, d, places) : {};
  // ✋ (R3) mon camp sur la vidéo (« Répondre à … » vise le joueur de l'autre camp)
  const maFiche = joueur ? undefined : fiches.find((f) => s(f.q) === q);
  const monCamp = campValide(maFiche?.camp) ? (maFiche!.camp as 1 | 2) : undefined;
  const pourMoi = joueur
    ? {
        vus: spectateurs.length,
        traverses: spectateurs
          .filter(([k, p]) => !caches.has(k) && p.passe && coteValide(p.de) && p.cote === joueur && p.de !== joueur)
          .map(([k, p]) => spect(k, { prenom: s(p.prenom) || "Quelqu’un", figurine: p.figurine ? s(p.figurine) : null }))
          .slice(0, SALLE_DUEL.tetes),
      }
    : undefined;
  return {
      tribunes: { a: ordre(tribunes.a), b: ordre(tribunes.b) },
      ...(enDirect ? { milieu: ordre(milieu) } : {}),
      ...(mienne ? { mienne } : {}),
      ...(joueur ? { joueur, recus } : {}),
      passages: passages.sort((x, y) => y.le - x.le).slice(0, SALLE_DUEL.passages),
      coeurs: { a: ordre(coeurs.a).slice(0, SALLE_DUEL.coeurs), b: ordre(coeurs.b).slice(0, SALLE_DUEL.coeurs) },
      mesCoeurs: (gens.get(q)?.place?.coeurs ?? []).filter(coteValide),
      ouvert,
      mesMentions: Object.fromEntries(Object.entries(gens.get(q)?.place?.mentions ?? {}).filter(([k, c]) => mentionValide(k) && coteValide(c))),
      ...(resultat ? { resultat } : {}),
      ...(montage ? { montage } : {}),
      ...(potes ? { potes } : {}),
      ...(reactions.length ? { reactions } : {}),
      ...(Object.keys(ecoutes).length ? { ecoutes } : {}),
      ...(Object.keys(ecoutesReponses).length ? { ecoutesReponses } : {}),
      ...(Object.keys(questions).length ? { questions } : {}),
      ...(Object.keys(reponses).length ? { reponses } : {}),
      ...(maQuestion ? { maQuestion } : {}),
      ...(monCamp ? { monCamp } : {}),
      ...(pourMoi ? { pourMoi } : {}),
      ...(m === "jeunes" ? { jeunes: true as const } : {}),
      // (la lumière : sur toute la salle, pas sur les têtes montrées, qui sont plafonnées)
      penche: penche(tribunes.a.length, tribunes.b.length),
  };
}

/** 🚶 Traverser (ou s'asseoir) : ma tribune dans ce duel ; ❤️ : en donner un à un joueur (ou le reprendre). */
export async function bougerDansLaSalle(
  supabase: Supabase,
  m: MaisonSalons,
  video: string,
  moi: Qui,
  p: { id?: unknown; cote?: unknown; coeur?: unknown; mention?: unknown; pour?: unknown; moment?: unknown; reaction?: unknown },
  caches: Set<string>,
  maintenant = Date.now(),
): Promise<{ salle?: SalleDuel; enDirect?: true; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, video, p.id);
  if (!d) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  // (🏅 ⚔️ en direct, les mentions se donnent encore après le verdict ; le reste, jusqu'au verdict)
  const ouvert = mentionValide(p.mention) && p.cote === undefined && !coteValide(p.coeur) ? mentionsOuvertes(d, maintenant) : voteOuvert(d, maintenant);
  if (!ouvert || etatDuel(d, maintenant) === "eteint") return { error: PHRASES_DUEL.voteFini, statut: 409 };
  const joueur = d.a.q === moi.q || d.b?.q === moi.q;
  const chemin = `${dossierSalle(m, video, d.id)}/${moi.q}.json`;
  const lesPlaces = await placesDeLaSalle(supabase, m, video, d.id);
  const avant = lesPlaces.get(moi.q) ?? {};
  const place: PlaceSalle = { ...avant, h: moi.h, prenom: moi.prenom, figurine: moi.figurine, le: maintenant };
  // ✨ (lot L3) le geste, à la seconde du tour regardé (ce que la salle a fait à chaque phrase : les meilleurs moments) ;
  // ❓ (R3b) ou de la réponse regardée (`r` : hors des moments)
  const quand = momentDuGeste(d, p.moment, maintenant, reponsesGardees(d, lesPlaces));
  const noter = (quoi: ReactionGardee["quoi"], vers?: CoteDuel) => {
    if (quand && !joueur) place.rx = [...(Array.isArray(avant.rx) ? avant.rx : []), { ...quand, quoi, ...(vers ? { vers } : {}), le: maintenant }].slice(-MOMENTS.reactionsMax);
  };
  if (reactionDuelValide(p.reaction) && joueur) {
    // 👂 (R3) un joueur réagit pendant le tour de l'autre (à distance, quand il le regarde) : ses réactions se rejouent à la
    // seconde, sur sa figurine — elles ne comptent pas pour les meilleurs moments (à part de `rx`), douze par minute au plus
    const sien: CoteDuel = d.a.q === moi.q ? "a" : "b";
    if (d.direct || !d.b) return { error: PHRASES_DUEL.joueurSalle, statut: 409 };
    if (!quand || quand.de === sien) return { error: PHRASES_DUEL_DISTANCE.pendantSonTour, statut: 409 };
    const miennes = Array.isArray(avant.ecoute) ? avant.ecoute : [];
    if (miennes.filter((r) => typeof r?.le === "number" && maintenant - r.le < 60_000).length >= REACTIONS_PAR_MINUTE) return { error: PHRASES_MOMENTS.doucement, statut: 429 };
    place.ecoute = [...miennes, { de: quand.de, s: quand.s, quoi: p.reaction, le: maintenant, ...(quand.r ? { r: true as const } : {}) }].slice(-MOMENTS.reactionsMax);
  } else if (reactionDuelValide(p.reaction)) {
    // 😂 (la rangée « Réagis ») pendant un tour seulement, douze par minute au plus
    if (!quand) return { error: PHRASES_MOMENTS.pendantUnTour, statut: 409 };
    const recentes = (Array.isArray(avant.rx) ? avant.rx : []).filter((r) => reactionDuelValide(r?.quoi) && typeof r.le === "number" && maintenant - r.le < 60_000).length;
    if (recentes >= REACTIONS_PAR_MINUTE) return { error: PHRASES_MOMENTS.doucement, statut: 429 };
    noter(p.reaction);
  } else if (p.cote !== undefined) {
    if (joueur) return { error: PHRASES_DUEL.joueurSalle, statut: 409 };
    if (!coteValide(p.cote)) return { error: "Quelle tribune ?", statut: 400 };
    // (d'où je viens : ma tribune d'avant, sinon celle de mon camp)
    const fiche = (await fichesDeLaVideo(supabase, m, video)).find((x) => s(x.q) === moi.q);
    const dOu: CoteDuel | undefined = coteValide(avant.cote) ? avant.cote : campValide(fiche?.camp) ? (fiche?.camp === d.a.camp ? "a" : "b") : undefined;
    if (dOu !== p.cote) {
      place.cote = p.cote;
      noter("passe", p.cote);
      if (dOu) {
        place.de = dOu;
        place.passe = maintenant;
        // (✨ le portrait de la figurine : vers qui j'ai changé de tribune — dans mon fichier à moi, sans attendre)
        const vers = p.cote === "a" ? d.a : d.b;
        if (vers) void noterTraversee(supabase, moi.h, { q: vers.q, prenom: vers.prenom, figurine: vers.figurine }, maintenant);
      } else {
        delete place.de;
        delete place.passe;
      }
    }
  } else if (coteValide(p.coeur)) {
    if ((p.coeur === "a" && d.a.q === moi.q) || (p.coeur === "b" && d.b?.q === moi.q)) return { error: "Un ❤️ se donne à l’autre.", statut: 409 };
    if (p.coeur === "b" && !d.b) return { error: "Personne n’a encore relevé ce défi.", statut: 409 };
    const l = new Set((avant.coeurs ?? []).filter(coteValide));
    if (l.has(p.coeur)) l.delete(p.coeur);
    else {
      l.add(p.coeur);
      noter("coeur", p.coeur);
    }
    place.coeurs = [...l];
  } else if (mentionValide(p.mention)) {
    // 🏅 (lot D5) une mention à l'un ou l'autre joueur (la redonner au même la reprend)
    if (joueur) return { error: PHRASES_DUEL.joueurSalle, statut: 409 };
    if (!coteValide(p.pour) || (p.pour === "b" && !d.b)) return { error: "À qui ?", statut: 400 };
    const l = { ...(avant.mentions ?? {}) };
    if (l[p.mention] === p.pour) delete l[p.mention];
    else l[p.mention] = p.pour;
    place.mentions = l;
  } else return { error: "Que faire ?", statut: 400 };
  if (!(await ecrireJson(supabase, chemin, place))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  oublier(cleSalle(m, video, d.id));
  const salle = await salleDe(supabase, m, video, d, moi, caches, maintenant);
  return { salle, ...(phaseDirect(d, maintenant) ? { enDirect: true as const } : {}) };
}

/**
 * ✨ (lot L3) Le moment d'un geste de la salle : celui que le téléphone a vu (le tour regardé, la seconde de son passage),
 * relu sans confiance ; sinon, en direct, le tour qui passe pour tout le monde. Rien en dehors d'un tour.
 */
function momentDuGeste(d: DuelGarde, x: unknown, maintenant: number, reponses: Partial<Record<CoteDuel, ReponseGardee>> = {}): { de: CoteDuel; s: number; r?: true } | null {
  // ❓ (R3b) pendant une réponse rejouée : sa seconde, dans le temps de la réponse
  const xr = x as { de?: unknown; s?: unknown; r?: unknown } | null;
  if (xr?.r === true) {
    const rep = coteValide(xr.de) ? reponses[xr.de] : undefined;
    const sec = Number(xr.s);
    if (!rep || typeof xr.s !== "number" || !Number.isFinite(sec) || sec < 0 || sec > dureeReponseMs(rep) / 1000 + 0.5) return null;
    return { de: xr.de as CoteDuel, s: Math.round(sec * 10) / 10, r: true };
  }
  const m = momentValide(x, d.tours, (t) => montreMs(t) / 1000);
  if (m) return m;
  const ph = phaseDirect(d, maintenant);
  if (ph && (ph.etape === "montre-b" || ph.etape === "montre-a")) return { de: ph.etape === "montre-b" ? "b" : "a", s: Math.round((maintenant - ph.debut) / 100) / 10 };
  return null;
}

// ═══ ❓ (R3b) UNE QUESTION DE LA SALLE À UN JOUEUR, ET SA RÉPONSE ═══
// La question est gardée dans la place de celui qui la pose (une par duel) ; la réponse, dans la place du joueur (une
// seule, à la question qu'il choisit) — sa voix dans `son/<duel>-<côté>-reponse.<ext>`. Maquette validée le 6 décembre 2026.

/** Les réponses gardées des deux joueurs (par côté). */
function reponsesGardees(d: DuelGarde, places: Map<string, PlaceSalle>): Partial<Record<CoteDuel, ReponseGardee>> {
  const r: Partial<Record<CoteDuel, ReponseGardee>> = {};
  for (const [c, qj] of [["a", d.a.q], ["b", d.b?.q]] as const) {
    const x = qj ? places.get(qj)?.reponse : undefined;
    if (x && (x.arme === "voix" || x.arme === "ecrit")) r[c] = x;
  }
  return r;
}

/** Les réponses des joueurs telles que l'écran les voit : la question choisie (qui, quoi), le texte, la voix signée. */
async function reponsesDuDuel(supabase: Supabase, m: MaisonSalons, video: string, d: DuelGarde, places: Map<string, PlaceSalle>): Promise<NonNullable<SalleDuel["reponses"]>> {
  const out: NonNullable<SalleDuel["reponses"]> = {};
  for (const [c, x] of Object.entries(reponsesGardees(d, places)) as [CoteDuel, ReponseGardee][]) {
    const lui = places.get(s(x.question));
    const qx = lui?.question;
    if (!qx || qx.a !== c) continue;
    const son = x.arme === "voix" && s(x.son).startsWith(`${dossier(m, video)}/son/`) ? await signer(supabase, s(x.son)).catch(() => "") : "";
    if (x.arme === "voix" && !son) continue;
    out[c] = {
      question: { q: s(x.question), prenom: s(lui?.prenom) || "Quelqu’un", figurine: lui?.figurine ? s(lui.figurine) : null, texte: qx.texte, le: Number(qx.le) || 0 },
      arme: x.arme,
      ...(x.texte ? { texte: x.texte } : {}),
      ...(son ? { son, duree: Number(x.duree) || 0 } : {}),
      le: Number(x.le) || 0,
    };
  }
  return out;
}

/** ❓ Poser ma question à un joueur (une par duel) : les deux tours joués, jusqu'à 21 h ; le joueur, prévenu une fois. */
export async function questionAuDuel(
  supabase: Supabase,
  m: MaisonSalons,
  v: VideoDuel,
  moi: Qui,
  p: { id?: unknown; a?: unknown; texte?: unknown },
  caches: Set<string>,
  prevenir: (h: string, notif: { titre: string; corps: string; url: string; tag: string }) => Promise<unknown>,
  maintenant = Date.now(),
): Promise<{ salle?: SalleDuel; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, v.id, p.id);
  if (!d) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  if (!voteOuvert(d, maintenant) || etatDuel(d, maintenant) === "eteint" || d.direct || !d.b) return { error: PHRASES_DUEL.voteFini, statut: 409 };
  if (d.a.q === moi.q || d.b.q === moi.q) return { error: PHRASES_DUEL.joueurSalle, statut: 409 };
  if (!d.tours.some((x) => x.de === "a") || !d.tours.some((x) => x.de === "b")) return { error: PHRASES_DUEL_DISTANCE.apresLesTours, statut: 409 };
  if (!coteValide(p.a)) return { error: "À qui ?", statut: 400 };
  const t = texteDeQuestion(p.texte);
  if ("refus" in t) return { error: `Ta question ne part pas : ${t.refus}.`, statut: 400 };
  const places = await placesDeLaSalle(supabase, m, v.id, d.id);
  const avant = places.get(moi.q) ?? {};
  if (avant.question) return { error: PHRASES_DUEL_DISTANCE.dejaQuestion, statut: 409 };
  const place: PlaceSalle = { ...avant, h: moi.h, prenom: moi.prenom, figurine: moi.figurine, le: maintenant, question: { a: p.a, texte: t.texte, le: maintenant } };
  if (!(await ecrireJson(supabase, `${dossierSalle(m, v.id, d.id)}/${moi.q}.json`, place))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  oublier(cleSalle(m, v.id, d.id));
  // (le joueur : prévenu à la première question qu'on lui pose, pas à chacune)
  const premiere = ![...places].some(([k, x]) => k !== moi.q && x.question?.a === p.a);
  const h = p.a === "a" ? d.ha : d.hb;
  if (premiere && h) await prevenir(h, { titre: PHRASES_DUEL_DISTANCE.notifTitre(moi.prenom), corps: PHRASES_DUEL_DISTANCE.notifCorps(v.titre), url: lienDuel(v.id, d.id), tag: `duel-question-${d.id}` }).catch(() => undefined);
  return { salle: await salleDe(supabase, m, v.id, d, moi, caches, maintenant) };
}

/** ❓ Un joueur répond à une des questions qu'on lui pose (une seule) : 🎙 sa voix (30 s) ou 🪧 écrit, jusqu'à 21 h. */
export async function reponseAuDuel(
  supabase: Supabase,
  m: MaisonSalons,
  v: VideoDuel,
  moi: Qui,
  p: { id?: unknown; question?: unknown; arme?: unknown; texte?: unknown; son?: unknown; duree?: unknown },
  caches: Set<string>,
  maintenant = Date.now(),
): Promise<{ salle?: SalleDuel; error?: string; statut?: number }> {
  const d = await lireDuel(supabase, m, v.id, p.id);
  if (!d) return { error: "Ce « Qui a raison ? » n’existe plus.", statut: 404 };
  if (!voteOuvert(d, maintenant) || etatDuel(d, maintenant) === "eteint" || d.direct || !d.b) return { error: PHRASES_DUEL.voteFini, statut: 409 };
  const cote: CoteDuel | null = d.a.q === moi.q ? "a" : d.b.q === moi.q ? "b" : null;
  if (!cote) return { error: "Seuls les deux joueurs répondent.", statut: 403 };
  const places = await placesDeLaSalle(supabase, m, v.id, d.id);
  const avant = places.get(moi.q) ?? {};
  if (avant.reponse) return { error: PHRASES_DUEL_DISTANCE.dejaRepondu, statut: 409 };
  const qui = s(p.question);
  if (places.get(qui)?.question?.a !== cote || caches.has(qui)) return { error: PHRASES_DUEL_DISTANCE.plusLa, statut: 404 };
  let reponse: ReponseGardee;
  if (p.arme === "ecrit") {
    const t = texteDeQuestion(p.texte);
    if ("refus" in t) return { error: `Ta réponse ne part pas : ${t.refus}.`, statut: 400 };
    reponse = { question: qui, arme: "ecrit", texte: t.texte, le: maintenant };
  } else if (p.arme === "voix") {
    const son = sonDe(p.son);
    const duree = dureeDeVoix(p.duree);
    if (!son || duree === null) return { error: "Ta voix n’a pas pu partir : refais-la (une à trente secondes).", statut: 400 };
    const segments = await transcrireDuJour(supabase, moi.h, son, duree).catch(() => null);
    const sous = (segments ?? []).map((x) => s(x.text)).join(" ").replace(/\s+/g, " ").trim().slice(0, 600);
    if (sous && motInterdit(sous)) return { error: PHRASES_DUEL.voixRefaite, statut: 400 };
    const chemin = `${dossier(m, v.id)}/son/${d.id}-${cote}-reponse.${son.ext}`;
    if (!(await deposer(supabase, chemin, son.octets, son.type))) return { error: "Ta voix n’est pas partie. Réessaie dans un instant.", statut: 502 };
    reponse = { question: qui, arme: "voix", son: chemin, duree, ...(sous ? { texte: sous } : {}), le: maintenant };
  } else return { error: "Ta voix ou un écrit ?", statut: 400 };
  const place: PlaceSalle = { ...avant, h: moi.h, prenom: moi.prenom, figurine: moi.figurine, le: maintenant, reponse };
  if (!(await ecrireJson(supabase, `${dossierSalle(m, v.id, d.id)}/${moi.q}.json`, place))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  oublier(cleSalle(m, v.id, d.id));
  return { salle: await salleDe(supabase, m, v.id, d, moi, caches, maintenant) };
}

// ═══ 🎬 LE LENDEMAIN, « ⚔️ DÉBAT TERMINÉ » DANS LE FIL (phase 3, lot E2) ═══
// Décidé le 4 décembre 2026 avec la maquette : la carte arrive le lendemain chez ceux qui ont vu la vidéo (leur fiche de
// la salle de la vidéo), et chez les deux joueurs. Les duels d'hier ne bougent plus : leur liste est gardée six heures.
type JourDesDuels = { l?: { video: string; id: string; le: number }[] };
const cheminJour = (m: MaisonSalons, jour: string) => `decouvrir/duels/${m}/jours/${jour}.json`;
const DEBATS = { parJour: 200, lus: 8, montres: 2 } as const;

async function noterDuelDuJour(supabase: Supabase, m: MaisonSalons, d: DuelEclair, maintenant: number) {
  const j = await lireJson<JourDesDuels>(supabase, cheminJour(m, d.jour)).catch(() => ({}) as JourDesDuels);
  const l = (Array.isArray(j.l) ? j.l : []).filter((x) => x.id !== d.id);
  await ecrireJson(supabase, cheminJour(m, d.jour), { l: [{ video: d.video, id: d.id, le: maintenant }, ...l].slice(0, DEBATS.parJour) });
}

/** ⚔️ Les débats terminés hier que j'ai vus (ou joués) : leur épisode, pour le fil. */
export async function debatsTermines(supabase: Supabase, m: MaisonSalons, moi: Qui, caches: Set<string>, maintenant = Date.now()): Promise<DebatTermine[]> {
  const hier = jourAvant(jourParis(new Date(maintenant)), 1);
  const jour = await souvenu(`debats:${m}:${hier}`, garde(6 * 3600_000), () => lireJson<JourDesDuels>(supabase, cheminJour(m, hier)).catch(() => ({}) as JourDesDuels));
  const candidats = (Array.isArray(jour.l) ? jour.l : []).sort((a, b) => b.le - a.le).slice(0, DEBATS.lus);
  const lus = await Promise.all(
    candidats.map(async (x) => {
      const d = await lireDuel(supabase, m, x.video, x.id).catch(() => null);
      if (!d?.b || d.refuse || d.jour !== hier || caches.has(d.a.q) || caches.has(d.b.q)) return null;
      const joueur = d.a.q === moi.q || d.b.q === moi.q;
      if (!joueur && !(await saFicheVue(supabase, m, d.video, moi.q).catch(() => null))) return null;
      return d;
    }),
  );
  const gardes = lus.filter((d): d is DuelGarde => d !== null).slice(0, DEBATS.montres);
  const l = await Promise.all(
    gardes.map(async (g): Promise<DebatTermine | null> => {
      const [{ salle }, duel] = await Promise.all([salleDuDuel(supabase, m, g.video, g.id, moi, caches, maintenant), avecLesVoix(supabase, vu(sansH(g), moi.q, null, maintenant), g)]);
      return salle?.resultat ? { titre: g.titre, duel, salle } : null;
    }),
  );
  return l.filter((x): x is DebatTermine => x !== null);
}

// ═══ ⚔️ « LE DUEL DU MOMENT » DANS LE FIL (lot D3c de « Découvrir simplifié », 14 décembre 2026) ═══
// La maquette validée : une carte dans le fil, le duel d'aujourd'hui qui vit le plus (en direct d'abord, puis celui qui a
// le plus de tours), deux figurines face à face et leurs vraies phrases. Rien d'inventé : sans duel aujourd'hui, pas de
// carte. La liste du jour est relue une minute au plus tard.
const DUEL_DU_MOMENT = { lus: 8, gardeMs: 60_000 } as const;

/** ⚔️ Le duel du moment, vu par moi ; `null` sans duel aujourd'hui. */
export async function duelDuMoment(supabase: Supabase, m: MaisonSalons, moi: Qui, caches: Set<string>, maintenant = Date.now()): Promise<DuelDuMoment | null> {
  const aujourdhui = jourParis(new Date(maintenant));
  const jour = await souvenu(`duel-du-moment:${m}:${aujourdhui}`, garde(DUEL_DU_MOMENT.gardeMs), () => lireJson<JourDesDuels>(supabase, cheminJour(m, aujourdhui)).catch(() => ({}) as JourDesDuels));
  const candidats = (Array.isArray(jour.l) ? jour.l : []).sort((a, b) => b.le - a.le).slice(0, DUEL_DU_MOMENT.lus);
  const lus = await Promise.all(candidats.map((x) => lireDuel(supabase, m, x.video, x.id).catch(() => null)));
  const vus = lus
    .filter((d): d is DuelGarde => Boolean(d?.b) && !d?.refuse && d?.jour === aujourdhui && !caches.has(d.a.q) && !caches.has(d.b!.q))
    .map((g) => ({ d: vu(sansH(g), moi.q, null, maintenant), g }))
    .filter(({ d }) => d.etat !== "eteint");
  if (!vus.length) return null;
  const poids = (d: DuelVu) => (d.direct && seJoue(d.direct) ? 100 : 0) + d.tours.length * 10 + (d.etat === "fini" ? 0 : 5);
  const { d: d0, g } = [...vus].sort((x, y) => poids(y.d) - poids(x.d))[0];
  // (😇😈 lot AD5 : les rushes de leurs côtés, pour la carte)
  const d = await avecLesVoix(supabase, d0, g);
  return { video: d.video, titre: d.titre ?? "", duel: d };
}

// ═══ ⭐ « MES MOMENTS FORTS » DANS MA MAISON (phase 3, lot E3) ═══
// Mes duels (`<h>/duels.json`) qui ont leur épisode (les deux tours, le verdict de 21 h), rangés par paire. À moi seul.
const EPISODES = { lus: 24, montres: 12, gardeMs: 60_000 } as const;

/** ⭐ Mes épisodes, rangés par paire (les plus récents d'abord). */
export async function mesEpisodes(supabase: Supabase, moi: Qui, caches: Set<string>, maintenant = Date.now()): Promise<GroupeEpisodes[]> {
  return souvenu(`episodes:${moi.h}`, garde(EPISODES.gardeMs), async () => {
    const mes = await lireJson<MesDuels>(supabase, cheminMes(moi.h)).catch(() => ({}) as MesDuels);
    const lus = await Promise.all(
      (Array.isArray(mes.l) ? mes.l : []).slice(0, EPISODES.lus).map(async (x) => {
        const d = await lireDuel(supabase, x.m, x.video, x.id).catch(() => null);
        if (!d?.b || d.refuse || voteOuvert(d, maintenant) || etatDuel(d, maintenant) !== "fini") return null;
        if (caches.has(d.a.q) || caches.has(d.b.q)) return null;
        return { m: x.m, d };
      }),
    );
    const l = await Promise.all(
      lus
        .filter((x): x is { m: MaisonSalons; d: DuelGarde } => x !== null)
        .slice(0, EPISODES.montres)
        .map(async ({ m, d }): Promise<DebatTermine | null> => {
          // (ma clé dans cette maison-là : celle du duel)
          const qui = { ...moi, q: d.ha === moi.h ? d.a.q : d.b?.q ?? moi.q };
          const [{ salle }, duel] = await Promise.all([salleDuDuel(supabase, m, d.video, d.id, qui, caches, maintenant), avecLesVoix(supabase, vu(sansH(d), qui.q, null, maintenant), d)]);
          return salle?.resultat ? { titre: d.titre, duel, salle } : null;
        }),
    );
    return groupesParPaire(l.filter((x): x is DebatTermine => x !== null));
  });
}

// ═══ ↗ LA PAGE DU DÉBAT, OUVERTE PAR LE LIEN (phase 3, lot E6) ═══
// `clikme.fr/debat/<a|j>.<vidéo>.<id>` : celle qui touche le lien arrive directement sur le duel, sans compte. Elle voit
// l'épisode tel qu'il part hors de ClikMe (chaque joueur selon son accord : sinon une silhouette, sans sa voix ; chez les
// 15-17 ans, aucune voix), une salle sans nom ni visage (les spectateurs n'ont rien accepté). Le verdict de la salle ne
// bouge pas.
// 🗳️ (lot L3) « Et tes potes ? » : elle vote, à part de la salle, pendant 24 h après le verdict —
// `decouvrir/duels/<maison>/<vidéo>/apres-<id>/<clé>.json` = { cote, le } (sa clé de visiteur, ou celle de sa figurine ;
// un vote par téléphone, pas les joueurs). Elle voit où penchent les potes une fois son vote donné ; les deux joueurs, le
// compteur.
type PlaceApres = { cote?: CoteDuel; le?: number };
const dossierApres = (m: MaisonSalons, video: string, id: string) => `${dossier(m, video)}/apres-${id}`;
const clePotes = (m: MaisonSalons, video: string, id: string) => `duel-potes:${m}:${video}:${id}`;
export type DebatPublic = { duel: DuelVu; salle: SalleDuel; silhouettes: { a: boolean; b: boolean }; mienne?: CoteDuel; potes?: PotesVus; joueur?: CoteDuel };

/** 🗳️ Les votes des potes d'un duel (clé → côté), relus au plus toutes les 10 s par serveur. */
async function votesDesPotes(supabase: Supabase, m: MaisonSalons, video: string, id: string): Promise<Map<string, CoteDuel>> {
  return souvenu(clePotes(m, video, id), 10_000, async () => {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierApres(m, video, id), { limit: 1000 });
    const l = await Promise.all(
      ((Array.isArray(data) ? data : []) as { name?: string }[])
        .map((f) => s(f.name))
        .filter((n) => /^[A-Za-z0-9_-]{4,20}\.json$/.test(n))
        .map(async (n) => [n.replace(/\.json$/, ""), await lireJson<PlaceApres>(supabase, `${dossierApres(m, video, id)}/${n}`).catch(() => ({}) as PlaceApres)] as const),
    );
    return new Map(l.filter((x): x is readonly [string, PlaceApres & { cote: CoteDuel }] => coteValide(x[1].cote)).map(([q, p]) => [q, p.cote]));
  });
}

/** 🗳️ Quel joueur est `qui` (la clé de la page du lien : « h » + la clé courte de sa figurine) ; aucun sinon. */
const joueurDuLien = (d: Pick<DuelGarde, "ha" | "hb">, qui: string | null): CoteDuel | undefined =>
  qui && d.ha && qui === `h${qui8(d.ha)}` ? "a" : qui && d.hb && qui === `h${qui8(d.hb)}` ? "b" : undefined;

export async function debatPublic(supabase: Supabase, cle: unknown, qui: string | null, maintenant = Date.now()): Promise<DebatPublic | null> {
  const x = debatDuLien(s(cle));
  if (!x) return null;
  const m: MaisonSalons = x.jeunes ? "jeunes" : "adultes";
  const d = await lireDuel(supabase, m, x.video, x.id);
  if (!d?.b || d.refuse || voteOuvert(d, maintenant) || etatDuel(d, maintenant) !== "fini") return null;
  // (personne : la salle telle que la voit quelqu'un qui n'y était pas — rien n'est écrit, le vote est fini)
  const [{ salle }, votes] = await Promise.all([salleDuDuel(supabase, m, x.video, d.id, { q: "-", h: "", prenom: "", figurine: null }, new Set(), maintenant), votesDesPotes(supabase, m, x.video, d.id)]);
  if (!salle?.resultat) return null;
  const accord = { a: Boolean(d.accord?.a), b: Boolean(d.accord?.b) };
  const part = (c: CoteDuel) => dansLePartage(accord, c, null, x.jeunes);
  const anonyme = (n: number): SpectateurDuel => ({ q: `s${n}`, prenom: "", figurine: null, moi: false });
  let k = 0;
  const tribunes = { a: salle.tribunes.a.map(() => anonyme(k++)), b: salle.tribunes.b.map(() => anonyme(k++)) };
  const joueur = joueurDuLien(d, qui);
  const fenetre = fenetreDesPotes(d, maintenant);
  const potes = fenetre ? potesVus(votes, fenetre, potesOuverts(d, maintenant), qui, Boolean(joueur)) : undefined;
  const mienne = potes?.mien;
  const joueurDe = (j: JoueurDuel, c: CoteDuel) => ({ ...j, q: c, figurine: part(c).figurine ? j.figurine : null, moi: false });
  const duel: DuelVu = {
    ...vu(sansH(d), "-", null, maintenant),
    a: joueurDe(d.a, "a"),
    b: joueurDe(d.b, "b"),
    tours: d.tours.map((t) => (t.son && !part(t.de).voix ? { ...t, son: undefined } : t)),
  };
  const { potes: _sansPotes, ...laSalle } = salle;
  void _sansPotes;
  return {
    duel: await avecLesVoix(supabase, duel),
    salle: {
      ...laSalle,
      tribunes,
      passages: [],
      coeurs: { a: [], b: [] },
      mesCoeurs: [],
      mesMentions: {},
      // (✨ les moments : ce que la salle a fait, sans nom ni visage)
      ...(salle.montage ? { montage: { ...salle.montage, phrases: salle.montage.phrases.map((y) => ({ ...y, rx: y.rx.map((r) => ({ ...r, prenom: "", figurine: null })) })) } } : {}),
    },
    silhouettes: { a: !part("a").figurine, b: !part("b").figurine },
    ...(mienne ? { mienne } : {}),
    ...(potes ? { potes } : {}),
    ...(joueur ? { joueur } : {}),
  };
}

/** 🗳️ (lot L3) Voter dans « Et tes potes ? », sans compte (`qui` : sa clé de visiteur, ou celle de sa figurine), 24 h. */
export async function tribuneApresCoup(supabase: Supabase, cle: unknown, qui: string, cote: unknown, maintenant = Date.now()): Promise<{ debat?: DebatPublic; error?: string; statut?: number }> {
  const x = debatDuLien(s(cle));
  if (!x || !/^[A-Za-z0-9_-]{4,20}$/.test(qui)) return { error: PHRASES_DUEL.debatEfface, statut: 404 };
  if (!coteValide(cote)) return { error: "Quelle tribune ?", statut: 400 };
  const m: MaisonSalons = x.jeunes ? "jeunes" : "adultes";
  const d = await lireDuel(supabase, m, x.video, x.id);
  if (!d?.b || voteOuvert(d, maintenant)) return { error: PHRASES_DUEL.debatEfface, statut: 404 };
  if (joueurDuLien(d, qui)) return { error: PHRASES_POTES.joueur, statut: 409 };
  if (!potesOuverts(d, maintenant)) return { error: PHRASES_POTES.ferme, statut: 409 };
  if (!(await ecrireJson(supabase, `${dossierApres(m, x.video, d.id)}/${qui}.json`, { cote, le: maintenant } satisfies PlaceApres))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  oublier(clePotes(m, x.video, d.id));
  const debat = await debatPublic(supabase, cle, qui, maintenant);
  return debat ? { debat } : { error: PHRASES_DUEL.debatEfface, statut: 404 };
}
