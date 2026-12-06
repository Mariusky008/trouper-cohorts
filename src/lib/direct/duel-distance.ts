/**
 * ⚔️ LA SCÈNE DU DUEL À DISTANCE (lot L2, suite — `docs/univers/suite.md`, section 0 ; maquette validée par le propriétaire
 * le 5 décembre 2026, https://claude.ai/artifact/8VBYrfRnNkq1o7ditj8z26 ; à l'écran : `app/collection/duel-distance.tsx`).
 *
 * Les règles du duel éclair ne changent pas (`duel-eclair.ts` : un seul tour chacun, le défié d'abord, jusqu'à 20 h ; la
 * salle traverse jusqu'à 21 h ; le verdict à 21 h). Ce qui change, c'est la scène : elle reprend celle du duel en direct,
 * dans la salle de la vidéo, au lieu d'une feuille en bas :
 * - l'entrée « Fabiano ⚔️ Elodie » (1,5 s), puis le face-à-face, les figurines dans leur fauteuil ;
 * - les tours déjà joués **se rejouent tout seuls, comme une petite émission** (le défié d'abord) : la voix entière et ses
 *   sous-titres, la pancarte levée le temps de la lire, la preuve rejouée sur la vidéo ; puis « ↻ Revoir les tours » ;
 * - pas de chrono : « Ton tour, le seul · jusqu'à 20 h » ; « 🗳️ Vote jusqu'à 21 h » ; « 🏁 À 21 h, la salle a basculé ».
 *
 * R3 (maquette validée par le propriétaire le 6 décembre 2026, https://claude.ai/artifact/NHRazBCj4k2QjP7NNHBP6u) :
 * - 👂 **celui qui écoute réagit pour de vrai** : un joueur réagit (😂 😱 😠 🤔 👏) pendant le tour de l'autre, chaque fois
 *   qu'il le regarde, jusqu'à 21 h ; ses réactions se rejouent à la seconde où il les a eues (sa tête, l'émoji qui
 *   s'envole) ; sans réaction, sa figurine écoute, sans émotion inventée. Elles ne comptent pas pour les meilleurs moments ;
 * - ✋ **« Je veux répondre »** : un spectateur défie le joueur de l'autre camp sur ce moment (un nouveau duel, les règles
 *   du défi ne changent pas).
 *
 * Pur, partagé, essayé par `scripts/verifier-duel-direct.mjs`.
 */
import { montreMs } from "./duel-direct";
import type { CoteDuel, SalleDuel, TourDuel } from "./duel-eclair";
import type { CleReactionDuel } from "./moments-duel";

export const DUEL_DISTANCE = {
  /** l'entrée « Fabiano ⚔️ Elodie » */
  entreeMs: 1500,
  /** 👂 (R3) la tête d'une réaction de celui qui écoute reste tant de secondes */
  ecouteS: 2.2,
} as const;

/** Où en est l'émission, `ecouleMs` après son début : l'entrée, un tour (et quand il a commencé), ou fini. */
export type MomentEmission = { etape: "entree" } | { etape: "tour"; tour: TourDuel; debut: number } | { etape: "fin" };

/**
 * L'émission des tours joués : l'entrée (`entreeMs`, 0 pour la sauter), puis chaque tour, le défié d'abord, le temps de son
 * passage (le même que dans l'épisode et le duel en direct : une voix n'est jamais coupée).
 */
export function emission(tours: readonly TourDuel[], ecouleMs: number, entreeMs: number = DUEL_DISTANCE.entreeMs): MomentEmission {
  if (ecouleMs < entreeMs) return { etape: "entree" };
  let debut = entreeMs;
  for (const de of ["b", "a"] as const) {
    const tour = tours.find((x) => x.de === de);
    if (!tour) continue;
    const fin = debut + montreMs(tour);
    if (ecouleMs < fin) return { etape: "tour", tour, debut };
    debut = fin;
  }
  return { etape: "fin" };
}

/** La durée de toute l'émission (l'entrée comprise). */
export function dureeEmission(tours: readonly TourDuel[], entreeMs: number = DUEL_DISTANCE.entreeMs): number {
  return tours.filter((x) => x.de === "a" || x.de === "b").reduce((n, x) => n + montreMs(x), entreeMs);
}

/**
 * 👂 (R3) Ce que fait celui qui écoute, `ecoule` secondes dans le tour de `de` : sa dernière réaction de ces deux
 * dernières secondes (et sa clé, pour la rejouer une fois), sinon rien — il écoute, sans émotion inventée.
 */
export function reactionDeLEcoute(ecoutes: SalleDuel["ecoutes"] | undefined, de: CoteDuel, ecoule: number): { cle: CleReactionDuel; s: number } | null {
  let r: { cle: CleReactionDuel; s: number } | null = null;
  for (const x of ecoutes?.[de] ?? []) if (x.s <= ecoule + 0.05 && ecoule - x.s < DUEL_DISTANCE.ecouteS && (!r || x.s >= r.s)) r = x;
  return r;
}

/** ✋ (R3) Le joueur qu'un spectateur défie en voulant répondre : celui de l'autre camp (sans camp, on ne sait pas encore). */
export function joueurARepondre(camps: { a: 1 | 2; b?: 1 | 2 }, monCamp: 1 | 2 | undefined): CoteDuel | null {
  if (!monCamp || !camps.b) return null;
  return monCamp === camps.a ? "b" : "a";
}

export const PHRASES_DUEL_DISTANCE = {
  vs: (a: string, b: string) => `${a} ⚔️ ${b}`,
  question: "Qui a raison ?",
  tonTour: "Ton tour, le seul · jusqu’à 20 h",
  tourJoue: "✓ Ton tour est joué",
  joueAttend: (prenom: string) => `✓ Ton tour est joué · ${prenom} a jusqu’à 20 h pour répondre`,
  joueFini: "✓ Ton tour est joué : les deux tours sont là",
  salleVote: (arme: "voix" | "pancarte" | "preuve") => `🗳️ La salle vote jusqu’à 21 h : chacun ${arme === "voix" ? "entendra ta voix" : arme === "pancarte" ? "verra ta pancarte" : "verra ta preuve"}`,
  enDiffere: "▶ En différé · joués aujourd’hui",
  enDiffereTour: (tourDe: string) => `▶ En différé · ${tourDe}`,
  voteJusqua: "🗳️ Vote jusqu’à 21 h",
  leVerdict: "🏁 21 h · le verdict",
  delaiTours: "Jusqu’à 20 h",
  delaiVote: "🗳️ 21 h",
  delaiVerdict: "21 h",
  campDe: (prenom: string) => `Le camp de ${prenom}`,
  tuPasses: (chez: string) => `🚶 Tu passes chez ${chez} · ta traversée s’ajoute à la salle`,
  tesMentions: "🏅 Tes mentions (jusqu’à 21 h)",
  mesMentions: "🏅 Mes mentions",
  unToucher: "Un toucher par mention :",
  merci: "✓ Merci ! Le verdict tombe à 21 h ; demain, dans le fil : « ⚔️ Qui avait raison ? »",
  revoir: "↻ Revoir les tours",
  suivant: "↓ Duel suivant sur cette vidéo",
  contre: (a: string, b: string) => `${a} contre ${b}`,
  deuxJoues: "les deux tours sont joués",
  releve: (prenom: string) => `⚔️ ${prenom} a relevé ton défi`,
  fermer: "Fermer",
  scene: "Le duel à distance",
  // 👂 (R3) celui qui écoute réagit
  reagisSonTour: "Réagis à son tour :",
  tesReactions: "Tes réactions se rejouent pour la salle, à la seconde où tu les as eues",
  pendantSonTour: "Tu réagis pendant le tour de l’autre.",
  // ✋ (R3) je veux répondre
  repondreA: (prenom: string) => `✋ Répondre à ${prenom}`,
  jeVeuxRepondre: "✋ Je veux répondre",
  paroleTitre: "✋ Tu veux répondre ?",
  paroleSous: (prenom: string) => `Défie ${prenom} sur ce moment : un nouveau « Qui a raison ? », rien qu’à vous deux, la salle juge.`,
  paroleCamp: "D’abord, ton camp sur cette vidéo :",
  defier: (prenom: string) => `⚔️ Défier ${prenom}`,
  paroleRegles: (prenom: string) => `${prenom} est dans l’autre camp que toi. Un tour chacun, jusqu’à 20 h ; un seul duel en cours par vidéo.`,
  defiParti: (prenom: string) => `⚔️ Ton défi part à ${prenom} · il arrive dans « ↓ Duel suivant sur cette vidéo »`,
} as const;
