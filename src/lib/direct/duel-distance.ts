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
 *   du défi ne changent pas) ;
 * - ❓ **une question** (R3b) : les deux tours joués, un spectateur pose une question à l'un des joueurs (une par duel,
 *   90 signes, la modération des salons) ; elle s'affiche dans la scène, de son côté, pour tous ; le joueur, prévenu une
 *   fois, répond à une seule, 🎙 sa voix (30 s) ou 🪧 écrit, jusqu'à 21 h ; l'émission la rejoue après les tours
 *   (« ❓ La question de Teddy », puis la réponse). Elle n'entre pas dans l'épisode.
 *
 * Pur, partagé, essayé par `scripts/verifier-duel-direct.mjs`.
 */
import { montreMs } from "./duel-direct";
import type { CoteDuel, ReponseDuel, SalleDuel, TourDuel } from "./duel-eclair";
import { refusDuMessage } from "./salons-ouverts";
import type { CleReactionDuel } from "./moments-duel";

export const DUEL_DISTANCE = {
  /** l'entrée « Fabiano ⚔️ Elodie » */
  entreeMs: 1500,
  /** 👂 (R3) la tête d'une réaction de celui qui écoute reste tant de secondes */
  ecouteS: 2.2,
} as const;

/** ❓ (R3b) Les questions de la salle. */
export const QUESTION_DUEL = {
  /** 90 signes, comme un écrit dans les salons */
  signes: 90,
  /** les questions montrées par joueur, au plus */
  parJoueur: 6,
  /** « ❓ La question de Teddy », le temps de la lire */
  carteMs: 2600,
  /** une réponse écrite reste tant à l'écran */
  ecritMs: 4500,
  /** après une réponse en voix, une respiration */
  apresVoixS: 0.8,
} as const;

/** ❓ Le texte d'une question (ou d'une réponse écrite), propre ; ou le refus (vide, trop long, un lien, une insulte…). */
export function texteDeQuestion(brut: unknown): { texte: string } | { refus: string } {
  const texte = (typeof brut === "string" ? brut : "").replace(/\s+/g, " ").trim();
  const r = refusDuMessage(texte);
  return r ? { refus: r } : { texte };
}

/** ❓ Le temps d'une réponse à l'écran : sa voix entière et une respiration, ou le temps de lire. */
export const dureeReponseMs = (r: Pick<ReponseDuel, "arme" | "duree">) => (r.arme === "voix" ? Math.round(((typeof r.duree === "number" && r.duree > 0 ? r.duree : 3) + QUESTION_DUEL.apresVoixS) * 1000) : QUESTION_DUEL.ecritMs);

/** ❓ Les réponses que l'émission rejoue (le défié d'abord). */
export type ReponsesEmission = Partial<Record<CoteDuel, Pick<ReponseDuel, "arme" | "duree">>>;

/** Où en est l'émission, `ecouleMs` après son début : l'entrée, un tour (et quand il a commencé), ou fini. */
export type MomentEmission = { etape: "entree" } | { etape: "tour"; tour: TourDuel; debut: number } | { etape: "question" | "reponse"; de: CoteDuel; debut: number } | { etape: "fin" };

/**
 * L'émission des tours joués : l'entrée (`entreeMs`, 0 pour la sauter), puis chaque tour, le défié d'abord, le temps de son
 * passage (le même que dans l'épisode et le duel en direct : une voix n'est jamais coupée). ❓ (R3b) Puis, pour chaque
 * joueur qui a répondu (le défié d'abord), la question le temps de la lire, et sa réponse.
 */
export function emission(tours: readonly TourDuel[], ecouleMs: number, entreeMs: number = DUEL_DISTANCE.entreeMs, reponses?: ReponsesEmission): MomentEmission {
  if (ecouleMs < entreeMs) return { etape: "entree" };
  let debut = entreeMs;
  for (const de of ["b", "a"] as const) {
    const tour = tours.find((x) => x.de === de);
    if (!tour) continue;
    const fin = debut + montreMs(tour);
    if (ecouleMs < fin) return { etape: "tour", tour, debut };
    debut = fin;
  }
  for (const de of ["b", "a"] as const) {
    const r = reponses?.[de];
    if (!r) continue;
    if (ecouleMs < debut + QUESTION_DUEL.carteMs) return { etape: "question", de, debut };
    debut += QUESTION_DUEL.carteMs;
    if (ecouleMs < debut + dureeReponseMs(r)) return { etape: "reponse", de, debut };
    debut += dureeReponseMs(r);
  }
  return { etape: "fin" };
}

/** La durée de toute l'émission (l'entrée comprise ; ❓ les réponses aussi). */
export function dureeEmission(tours: readonly TourDuel[], entreeMs: number = DUEL_DISTANCE.entreeMs, reponses?: ReponsesEmission): number {
  const t = tours.filter((x) => x.de === "a" || x.de === "b").reduce((n, x) => n + montreMs(x), entreeMs);
  return Object.values(reponses ?? {}).reduce((n, r) => n + (r ? QUESTION_DUEL.carteMs + dureeReponseMs(r) : 0), t);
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
  // ❓ (R3b) une question
  uneQuestion: "❓ Une question",
  questionTitre: "❓ Ta question, à qui ?",
  questionSous: "Elle s’affiche dans la scène, pour tous ; le joueur peut y répondre une fois, jusqu’à 21 h.",
  questionChamp: "Ta question…",
  questionSignes: "90 signes · la modération des salons",
  envoyer: "Envoyer",
  questionPartie: (prenom: string) => `✓ Ta question s’affiche dans la scène · ${prenom} peut y répondre jusqu’à 21 h`,
  demandeA: (qui: string, a: string) => `❓ ${qui} demande à ${a}`,
  teDemande: (qui: string) => `❓ ${qui} te demande`,
  aRepondu: (prenom: string) => `✓ ${prenom} a répondu · après les tours`,
  tuAsRepondu: "✓ Tu as répondu · après les tours",
  tesQuestions: "❓ La salle te pose des questions",
  tesQuestionsSous: "Tu réponds à une seule, jusqu’à 21 h : ta réponse passe après les tours.",
  maVoix: "🎙 Ma voix · 30 s",
  ecrire: "🪧 Écrire",
  reponseChamp: "Ta réponse…",
  repondre: "Répondre",
  reponsePartie: "✓ Ta réponse passe après les tours, pour toute la salle",
  laQuestionDe: (qui: string) => `❓ La question de ${qui}`,
  repondA: (prenom: string, qui: string, voix: boolean) => `${voix ? "🎙" : "🪧"} ${prenom} répond à ${qui}`,
  dejaQuestion: "Tu as déjà posé ta question sur ce duel.",
  apresLesTours: "Les questions se posent une fois les deux tours joués.",
  dejaRepondu: "Tu as déjà répondu à une question.",
  plusLa: "Cette question n’est plus là.",
  notifTitre: (qui: string) => `❓ ${qui} te pose une question`,
  notifCorps: (titre: string) => `Sur votre « Qui a raison ? » · « ${titre} » · réponds jusqu’à 21 h`,
} as const;
