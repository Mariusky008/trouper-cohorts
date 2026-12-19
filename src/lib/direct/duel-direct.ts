/**
 * ⚔️ LE DUEL EN DIRECT DANS LE SALON (lot L2 de `docs/univers/suite.md`, section 0, décision 2 ; maquette validée par le
 * propriétaire le 5 décembre 2026, https://claude.ai/artifact/G6J9zVXWpPCS1GF5DMu84n ; à l'écran :
 * `app/collection/duel-direct.tsx`).
 *
 * C'est le duel éclair (`duel-eclair.ts` : les mêmes joueurs, les mêmes tours, les mêmes tribunes, le même épisode), joué
 * tout de suite quand les deux sont dans la salle de la vidéo :
 * - le défi arrive dans la salle, avec **20 s pour accepter** (« Accepter », « Pas aujourd'hui ») ; sans réponse, il
 *   redevient un défi à distance (le duel éclair : jusqu'à 20 h pour répondre) ;
 * - **un seul tour chacun, 30 s au plus** (décidé le 2 décembre à 13 h 42, redit le 5 décembre), le défié d'abord, puis
 *   celui qui a lancé ; une arme au choix (🎙 sa voix, 🪧 une pancarte, ⏪ une preuve) ; chaque tour passe ensuite devant
 *   toute la salle, en entier (une voix n'est jamais coupée) ;
 * - la salle vote en direct : chacun choisit son côté et en change quand il veut (la tribune du duel éclair) ; des têtes,
 *   jamais de chiffres ; le ❤️ à un joueur, à part du vote ;
 * - après les deux tours, **10 s pour que la salle se décide** (« 🗳️ Le dernier mot à la salle »), puis **le verdict tout
 *   de suite** (plus d'attente jusqu'à 21 h), et les trois mentions, données par la salle pendant deux minutes ;
 * - un tour qui ne vient pas à temps : rien n'est perdu, le duel continue à distance, comme un duel éclair.
 *
 * L'heure (20 h, 21 h) ne compte pas en direct : le chrono du duel, si. Rien n'est inventé : la salle, ce sont ceux qui
 * ont regardé le duel (leur place dans sa salle) ; sans côté choisi ni camp, on est au milieu, et on ne compte pas.
 *
 * Pur, partagé, essayé par `scripts/verifier-duel-direct.mjs`.
 */
import { minuteFrise } from "./frise";
import { dureeDuTour } from "./episode-duel";
import type { DuelEclair, TourDuel } from "./duel-eclair";

export const DUEL_DIRECT = {
  /** pour accepter le défi */
  accepterMs: 20_000,
  /** un tour : 30 s au plus (« un seul tour chacun, 30 s au plus ») */
  tourS: 30,
  /** la voix met un peu de temps à partir (l'envoi, ses sous-titres) : le serveur attend un peu plus que le chrono */
  graceMs: 15_000,
  /** après les deux tours, la salle se décide */
  dernierMotMs: 10_000,
  /** après le verdict, les mentions, encore deux minutes */
  mentionsMs: 120_000,
  /** l'état du duel relu, pendant qu'il se joue (en plus du canal de la salle) */
  relireMs: 3_000,
  /** l'état relu après le verdict, le temps des mentions */
  relireVerdictMs: 6_000,
} as const;

/** Quand le défi a été lancé dans la salle, et quand il a été accepté. */
export type Direct = { lance: number; accepte?: number };

/**
 * Où en est un duel en direct :
 * - `defi` : le défi attend sa réponse ;
 * - `tour-b` : le défié prépare son tour (le chrono tourne) ; `montre-b` : son tour passe devant la salle ;
 * - `tour-a`, `montre-a` : pareil pour celui qui a lancé ;
 * - `dernier-mot` : la salle se décide ;
 * - `verdict` : le vote est fini, les mentions se donnent jusqu'à `fin` (et le verdict reste ensuite).
 */
export type EtapeDirect = "defi" | "tour-b" | "montre-b" | "tour-a" | "montre-a" | "dernier-mot" | "verdict";
export type PhaseDirect = { etape: EtapeDirect; debut: number; fin: number };

/** Le temps qu'un tour passe devant la salle (le même que dans l'épisode : une voix entière, une pancarte le temps de la lire). */
export const montreMs = (t: Pick<TourDuel, "arme" | "duree">) => Math.round(dureeDuTour(t) * 1000);

/**
 * Où en est ce duel en direct ; `null` s'il n'est pas (ou plus) en direct : jamais lancé en direct, refusé, ou un temps
 * passé sans réponse (le défi non accepté, un tour qui n'est pas venu) — il continue alors comme un duel éclair.
 */
export function phaseDirect(d: Pick<DuelEclair, "tours" | "refuse"> & { direct?: Direct }, maintenant: number): PhaseDirect | null {
  const x = d.direct;
  if (!x || d.refuse || !Number.isFinite(x.lance)) return null;
  const S = DUEL_DIRECT;
  const tour = S.tourS * 1000;
  const tb = d.tours.find((t) => t.de === "b");
  const ta = d.tours.find((t) => t.de === "a");
  const finDefi = x.lance + S.accepterMs;
  // (sa première réponse vaut acceptation, comme pour le duel éclair)
  const debutB = typeof x.accepte === "number" ? x.accepte : tb && tb.le <= finDefi ? tb.le : null;
  if (debutB === null) return maintenant < finDefi ? { etape: "defi", debut: x.lance, fin: finDefi } : null;
  const limiteB = debutB + tour;
  if (!tb) return maintenant < limiteB + S.graceMs ? { etape: "tour-b", debut: debutB, fin: limiteB } : null;
  if (tb.le > limiteB + S.graceMs) return null;
  const debutA = tb.le + montreMs(tb);
  const limiteA = debutA + tour;
  if (!ta) {
    if (maintenant < debutA) return { etape: "montre-b", debut: tb.le, fin: debutA };
    return maintenant < limiteA + S.graceMs ? { etape: "tour-a", debut: debutA, fin: limiteA } : null;
  }
  if (ta.le > limiteA + S.graceMs) return null;
  // (joué avant que le tour du défié ait fini de passer : il passe après lui)
  const montreA = Math.max(ta.le, debutA);
  if (maintenant < debutA) return { etape: "montre-b", debut: tb.le, fin: debutA };
  const debutMot = montreA + montreMs(ta);
  if (maintenant < debutMot) return { etape: "montre-a", debut: montreA, fin: debutMot };
  const verdict = debutMot + S.dernierMotMs;
  if (maintenant < verdict) return { etape: "dernier-mot", debut: debutMot, fin: verdict };
  return { etape: "verdict", debut: verdict, fin: verdict + S.mentionsMs };
}

/** Le duel se joue-t-il en ce moment (le défi, les tours, le dernier mot ; pas le verdict) ? */
export const seJoue = (p: PhaseDirect | null | undefined) => Boolean(p && p.etape !== "verdict");

/** À qui le chrono, pendant un tour (« b » le défié, « a » celui qui a lancé) ; personne sinon. */
export const quiJoue = (p: PhaseDirect | null | undefined): "a" | "b" | null => (p?.etape === "tour-b" || p?.etape === "montre-b" ? "b" : p?.etape === "tour-a" || p?.etape === "montre-a" ? "a" : null);

/** Les secondes qui restent (le chrono), à cet instant ; jamais moins de zéro. */
export const resteS = (p: Pick<PhaseDirect, "fin">, maintenant: number) => Math.max(0, Math.ceil((p.fin - maintenant) / 1000));

/** « 0:23 » */
export const chrono = (s: number) => minuteFrise(Math.max(0, Math.round(s)));

/** Les mots d'une voix déjà dits, à cet instant de son passage (ses sous-titres s'écrivent pendant qu'elle parle). */
export function motsDits(texte: string, duree: number, ecouleS: number): string {
  const mots = texte.split(/\s+/).filter(Boolean);
  if (!mots.length) return "";
  if (!(duree > 0)) return mots.join(" ");
  const n = Math.max(1, Math.min(mots.length, Math.ceil((ecouleS / duree) * mots.length)));
  return mots.slice(0, n).join(" ");
}

/**
 * La place d'une tête dans la bande de la salle (en %, de 0 à 100) : à gauche la tribune du défié (« b »), à droite celle
 * de celui qui a lancé (« a »), au milieu ceux qui n'ont pas choisi. `i` : son rang dans son groupe, `n` : combien ils sont.
 */
export function placeDansLaBande(cote: "a" | "b" | null, i: number, n: number): number {
  const [de, a] = cote === "b" ? [6, 40] : cote === "a" ? [60, 94] : [42, 58];
  if (n <= 1) return Math.round((de + a) / 2);
  return Math.round(de + ((a - de) * i) / (n - 1));
}

/** La place du curseur de la jauge VS (en %) : à gauche quand la salle penche vers le défié (« b »), à droite vers « a ». */
export const curseurDeLaJauge = (penche: number) => Math.round(50 - Math.max(-1, Math.min(1, penche)) * 42);

export const PHRASES_DUEL_DIRECT = {
  defiPourToi: (prenom: string) => `⚔️ ${prenom} te lance un duel !`,
  defiSalle: (a: string, b: string) => `⚔️ ${a} défie ${b}`,
  defiLance: (prenom: string) => `⚔️ Défi lancé à ${prenom}`,
  pourAccepter: (s: number) => `${s} s pour accepter`,
  accepter: "Accepter",
  accepte: (prenom: string) => `✅ ${prenom} accepte !`,
  sur: (e: string, t: number | null) => (t !== null ? `Sur ton ${e} à ${minuteFrise(t)}` : `Sur ton ${e}`),
  unTourChacun: "⚔️ Un tour chacun · 30 s au plus",
  tonTour: "Ton tour, le seul",
  tourDe: (prenom: string) => (/^[aeiouyhàâäéèêëîïôöûüœ]/i.test(prenom) ? `Le tour d’${prenom}` : `Le tour de ${prenom}`),
  choisisTonArme: "Choisis ton arme :",
  prepare: (prenom: string) => `✍️ ${prenom} prépare son tour…`,
  tuPrepares: "Ton tour part dès que tu as fini.",
  dernierMot: "🗳️ Le dernier mot à la salle",
  dernierMotSalle: "🗳️ Le dernier mot à la salle : 10 s",
  teDecider: "🗳️ 10 s pour te décider",
  finDuDuel: "Fin du duel",
  avecQui: "Tu es avec qui ?",
  passe: (qui: string, chez: string) => `🚶 ${qui} passe chez ${chez}`,
  revient: (qui: string, chez: string) => `🚶 ${qui} revient chez ${chez}`,
  tuPasses: (chez: string) => `🚶 Tu passes chez ${chez}`,
  tuReviens: (chez: string) => `🚶 Tu reviens chez ${chez}`,
  coeurPourToi: (prenom: string) => `❤️ ${prenom} t’envoie un cœur`,
  coeurA: (prenom: string) => `❤️ à ${prenom} · personne d’autre ne voit combien`,
  coeurAria: (prenom: string) => `Envoyer un cœur à ${prenom}`,
  basculeChez: (prenom: string) => `🏁 La salle a basculé chez ${prenom}`,
  /** 😇😈 (lot AD5) le côté qui l'emporte */
  lEmporte: (qui: string) => `🏁 ${qui} l’emporte !`,
  basculeEgal: "🏁 La salle est restée partagée",
  sesMentions: "ses mentions",
  mentionsArrivent: "Les mentions arrivent : la salle les donne en ce moment.",
  donneMention: "Donne une mention (un toucher) :",
  merci: "✓ Merci ! Demain, dans le fil : « ⚔️ Qui avait raison ? » et leur épisode.",
  retourSalle: "↩ La salle",
  lever: "🪧 Lever",
  placePancarte: "Ton argument, en 40 signes",
  taPancarte: "🪧 Ta pancarte · 40 signes au plus",
  montrer: "⏪ Montrer ces 3 s",
  preuveDe: (prenom: string, t: number) => `⏪ La preuve de ${prenom} · ${minuteFrise(t)} → ${minuteFrise(t + 3)}`,
  ecouter: "▶ Écouter",
  continueADistance: "⏱️ Le temps est passé : le duel continue à distance, jusqu’à 20 h.",
  eteint: "Ce défi s’est éteint, sans rien de grave.",
  dejaUnDuel: "Un duel se joue déjà dans la salle : regarde-le, tu lanceras le tien juste après.",
  pasPourToi: "Ce défi n’est pas pour toi.",
  plusEnDirect: "Le défi est passé à distance : il t’attend dans Activité, jusqu’à 20 h.",
  enDirect: "⚔️ Duel en direct",
  enDirectAria: "Un duel se joue en direct dans cette salle : entrer pour le regarder",
  scene: "Le duel en direct",
  verdictDirect: "Le verdict, en direct",
  hierEnDirect: "hier, en direct",
  fini: "Les deux tours ont été joués en direct.",
  apresCoup: "La salle a voté en direct ; ta tribune s’ajoute après coup.",
} as const;
