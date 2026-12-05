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
 * Pur, partagé, essayé par `scripts/verifier-duel-direct.mjs`.
 */
import { montreMs } from "./duel-direct";
import type { TourDuel } from "./duel-eclair";

export const DUEL_DISTANCE = {
  /** l'entrée « Fabiano ⚔️ Elodie » */
  entreeMs: 1500,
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
} as const;
