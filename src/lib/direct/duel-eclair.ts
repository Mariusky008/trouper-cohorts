/**
 * ⚔️ LE DUEL ÉCLAIR (phase 2, lots D1 et D2 — `docs/univers/suite.md`, 2.4 et 2.5 ; maquette du parcours validée le
 * 2 décembre 2026, https://claude.ai/artifact/6sZDEYi5o6bjGd3tiG3QXG, étapes « Qui lance le duel ? » et « Le duel, sur
 * scène »).
 *
 * - **C'est toujours une personne qui lance, mais ClikMe trouve l'adversaire** : après son camp, quelqu'un de l'autre camp
 *   qui a vu la même vidéo aujourd'hui, dans la même maison — un visage contre un visage, « ⚔️ Le défier » ou « Quelqu'un
 *   d'autre ». Aussi le défi ouvert (« 📣 Qui veut me contredire ? »).
 * - L'autre reçoit « ⚔️ Léa te défie sur ton 😠 à 1:14 » ; **sa première réponse vaut acceptation**. Sans réponse avant
 *   20 h, le défi s'éteint sans rien de blessant.
 * - **Un seul tour chacun** (décidé le 2 décembre à 13 h 42), l'adversaire d'abord, puis celui qui a lancé ; les tours
 *   jusqu'à 20 h (heure de Paris), le vote jusqu'à 21 h (lot D4).
 * - Les armes : 🎙 sa voix (la vraie, 30 s au plus, sous-titrée par sa transcription, jamais réécrite ; une insulte : on
 *   propose de la refaire — lot D3), 🪧 une pancarte (40 signes, en gros), ⏪ une preuve vidéo (3 s de la vidéo
 *   rejouées). Relues comme le reste : l'insulte part, le désaccord reste.
 * - **15-17 ans** (relu par le juriste, le 3 décembre) : entre proches par défaut, jamais avec des adultes (chaque maison a
 *   ses duels).
 *
 * Pur, partagé, essayé par `scripts/verifier-duel-eclair.mjs`.
 */
import type { Camp } from "./camps";
import { minuteFrise } from "./frise";
import { refusDuMessage } from "./salons-ouverts";
import { phaseDirect, type Direct, type PhaseDirect } from "./duel-direct";
import type { CleReactionDuel, Montage, PhraseVoix } from "./moments-duel";
import type { PotesVus } from "./potes-duel";
import type { FigurineVivante } from "./expressions-figurine";
import type { RushDUnCote } from "./reactions-video";

export const DUEL = {
  /** les tours, jusqu'à 20 h (Paris) */
  finTours: 20,
  /** le vote, jusqu'à 21 h (Paris) */
  finVote: 21,
  /** une pancarte de duel : 40 signes, en gros */
  pancarte: 40,
  /** une preuve vidéo : 3 s rejouées */
  preuveS: 3,
  /** 🎙 sa voix : 30 s au plus (« un seul tour chacun, 30 s au plus »), une seconde au moins */
  voixMax: 30,
  voixMin: 1,
  /** les duels d'une vidéo montrés, au plus */
  parVideo: 12,
  /** un duel lancé par personne et par vidéo */
  lancesParVideo: 1,
  /** « Mes duels » : les derniers, au plus */
  mesDuels: 100,
} as const;

export type ArmeDuel = "voix" | "pancarte" | "preuve";
export const ARMES_DUEL: readonly { cle: ArmeDuel; e: string; nom: string }[] = [
  { cle: "voix", e: "🎙", nom: "Ma voix" },
  { cle: "pancarte", e: "🪧", nom: "Une pancarte" },
  { cle: "preuve", e: "⏪", nom: "Une preuve vidéo" },
];
export const armeValide = (x: unknown): x is ArmeDuel => ARMES_DUEL.some((a) => a.cle === x);

/** Un joueur (jamais un compte : la clé courte). */
/**
 * 😇😈 (lot AD5, `ange-demon.md`) `cote` : il joue avec son ange ou son démon, choisi en lançant ou en acceptant, gardé tout
 * le duel ; `rush` (à l'écran seulement, jamais gardé) : ses rushes assis de ce côté, adresses signées.
 */
export type JoueurDuel = { q: string; prenom: string; figurine: string | null; camp: 1 | 2; cote?: "ange" | "demon"; rush?: RushDUnCote };
/** 😇😈 (lot AD5) le côté choisi sur le canapé (gardé sur le téléphone) : avec lui qu'on lance ou accepte un duel. */
export const CLE_COTE_CANAPE = "clikme-cote-canape";
export function coteDuCanape(): "ange" | "demon" | "moi" {
  try {
    const x = typeof window === "undefined" ? null : window.localStorage.getItem(CLE_COTE_CANAPE);
    return x === "demon" || x === "moi" ? x : "ange";
  } catch {
    return "ange";
  }
}
/** Le côté envoyé au serveur (il l'ignore si son ange et son démon ne sont pas faits). */
export const joueAvecDuCanape = (): { joueAvec?: "ange" | "demon" } => {
  const c = coteDuCanape();
  return c === "moi" ? {} : { joueAvec: c };
};
/** 😇😈 (lot AD5) « l'ange d'Élodie », « le démon de Kilian » ; sans côté, son prénom. */
export function nomDuJoueur(j: { prenom: string; cote?: "ange" | "demon"; moi?: boolean }, debut = false): string {
  if (!j.cote) return j.moi ? (debut ? "Toi" : "toi") : j.prenom;
  const le = j.cote === "ange" ? (debut ? "L’Ange" : "l’Ange") : debut ? "Le Démon" : "le Démon";
  if (j.moi) return `${j.cote === "ange" ? (debut ? "Ton Ange" : "ton Ange") : debut ? "Ton Démon" : "ton Démon"}`;
  return `${le} ${/^[aeiouyéèêàâîïôûh]/i.test(j.prenom) ? "d’" : "de "}${j.prenom}`;
}
/** 😇😈 (lot AD5) le titre du face-à-face : « L'ange d'Élodie contre le démon de Kilian » ; sans aucun côté, rien. */
export function titreDesCotes(a: { prenom: string; cote?: "ange" | "demon"; moi?: boolean }, b: { prenom: string; cote?: "ange" | "demon"; moi?: boolean } | null): string | null {
  if (!b || (!a.cote && !b.cote)) return null;
  const e = (j: { cote?: "ange" | "demon" }) => (j.cote === "ange" ? "😇 " : j.cote === "demon" ? "😈 " : "");
  return `${e(a)}${nomDuJoueur(a, true)} contre ${e(b)}${nomDuJoueur(b)}`;
}
/**
 * Un tour. 🎙 : `son` (côté serveur, le chemin du fichier ; à l'écran, son adresse signée), `duree`, et `texte` = ses
 * sous-titres (sa transcription, telle quelle ; absents si la transcription n'a pas pu se faire) ; ✨ (lot L3) `phrases` :
 * ses phrases, horodatées par la transcription (pour couper les meilleurs moments sans jamais couper une phrase).
 */
export type TourDuel = { de: "a" | "b"; arme: ArmeDuel; texte?: string; t?: number; son?: string; duree?: number; phrases?: PhraseVoix[]; le: number };
/** Un duel, tel qu'il est gardé (sans les `h` des joueurs, gardés à part côté serveur). */
export type DuelEclair = {
  id: string;
  video: string;
  titre: string;
  /** la seconde du passage disputé (le ⚡), s'il y en a une */
  t: number | null;
  question: string;
  camps: readonly [Camp, Camp];
  /** celui qui a lancé */
  a: JoueurDuel;
  /** l'adversaire ; `null` : le défi ouvert, le premier de l'autre camp qui répond le prend */
  b: JoueurDuel | null;
  /** le jour de Paris (les tours jusqu'à 20 h ce jour-là) */
  jour: string;
  le: number;
  tours: TourDuel[];
  /** « Pas aujourd'hui » : il s'éteint, sans rien de blessant */
  refuse?: true;
  /**
   * 🤝 (phase 3, lot E4) l'accord de partage de chaque joueur : la case demandée à l'acceptation du duel (au lancer pour
   * « a », à sa réponse pour « b »). Sans accord, il est en silhouette, sans sa voix, dans ce qui part hors de ClikMe.
   */
  accord?: { a?: true; b?: true };
  /** ⚔️ (lot L2, `duel-direct.ts`) lancé en direct, dans la salle : quand, et quand il a été accepté */
  direct?: Direct;
};

export type EtatDuel = "attend-b" | "attend-a" | "fini" | "eteint";

/** L'instant (ms) où il est `heure` h à Paris, ce jour-là. */
export function heureDeParis(jour: string, heure: number): number {
  const [y, m, d] = jour.split("-").map(Number);
  for (const decalage of [1, 2, 0]) {
    const ms = Date.UTC(y, m - 1, d, heure - decalage);
    const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).find((x) => x.type === "hour")?.value);
    if (h === heure) return ms;
  }
  return Date.UTC(y, m - 1, d, heure - 1);
}

/** Où en est le duel. */
export function etatDuel(d: Pick<DuelEclair, "tours" | "jour" | "refuse" | "direct">, maintenant: number): EtatDuel {
  const aJoue = d.tours.some((x) => x.de === "a");
  const bJoue = d.tours.some((x) => x.de === "b");
  if (aJoue && bJoue) return "fini";
  // (⚔️ lot L2 : en direct, l'heure ne compte pas — le chrono du duel, si)
  if (phaseDirect(d, maintenant)) return bJoue ? "attend-a" : "attend-b";
  const fini = maintenant >= heureDeParis(d.jour, DUEL.finTours);
  if (!bJoue) return d.refuse || fini ? "eteint" : "attend-b";
  return fini ? "fini" : "attend-a";
}

/** À qui le tour, pour moi (`q`, mon camp sur cette vidéo) : « a », « b », ou personne. */
export function monTour(d: DuelEclair, q: string, monCamp: 1 | 2 | null, maintenant: number): "a" | "b" | null {
  const e = etatDuel(d, maintenant);
  if (e === "attend-a") return d.a.q === q ? "a" : null;
  if (e !== "attend-b") return null;
  if (d.b) return d.b.q === q ? "b" : null;
  // (le défi ouvert : quelqu'un de l'autre camp)
  return q !== d.a.q && monCamp !== null && monCamp !== d.a.camp ? "b" : null;
}

/** Le texte d'une pancarte de duel, propre ; ou le refus (vide, trop long, une insulte). */
export function texteDePancarteDuel(brut: unknown): { texte: string } | { refus: string } {
  const texte = (typeof brut === "string" ? brut : "").replace(/\s+/g, " ").trim();
  if (!texte) return { refus: "elle est vide" };
  if ([...texte].length > DUEL.pancarte) return { refus: `${DUEL.pancarte} signes au plus` };
  const r = refusDuMessage(texte);
  return r ? { refus: r } : { texte };
}

/** Le début d'une preuve vidéo : une seconde de la vidéo (les 3 s doivent y tenir). */
export function debutDePreuve(x: unknown, duree: number): number | null {
  const t = Number(x);
  if (typeof x !== "number" || !Number.isFinite(t) || t < 0) return null;
  const fin = duree > 0 ? Math.max(0, duree - DUEL.preuveS) : t;
  return Math.round(Math.min(t, fin) * 10) / 10;
}

/** La durée d'une voix (secondes, au dixième), si elle tient entre 1 et 30 s ; sinon rien. */
export function dureeDeVoix(x: unknown): number | null {
  const d = Number(x);
  if (typeof x !== "number" || !Number.isFinite(d) || d < DUEL.voixMin || d > DUEL.voixMax + 1.5) return null;
  return Math.round(Math.min(DUEL.voixMax, d) * 10) / 10;
}

/** Une durée, « 0:12 ». */
export const dureeLue = (d: number) => minuteFrise(Math.round(d));

/** Un identifiant de duel (12 signes). */
export const idDuelValide = (x: unknown): x is string => typeof x === "string" && /^[a-z0-9]{12}$/.test(x);

/** Un duel vu par moi (ce que l'écran reçoit). */
/** ⚔️ (lot D3c de « Découvrir simplifié ») le duel du moment, pour la carte du fil */
export type DuelDuMoment = { video: string; titre: string; duel: DuelVu };
export type DuelVu = {
  id: string;
  video: string;
  /** 🎬 (lot R4) le titre de la vidéo : la couverture de l'épisode */
  titre?: string;
  t: number | null;
  question: string;
  camps: readonly [Camp, Camp];
  a: JoueurDuel & { moi: boolean };
  b: (JoueurDuel & { moi: boolean }) | null;
  etat: EtatDuel;
  tours: TourDuel[];
  /** à moi de jouer : « a » ou « b » */
  aMoi?: "a" | "b";
  /** 🤝 (lot E4) l'accord de partage de chacun */
  accord: { a: boolean; b: boolean };
  /** ⚔️ (lot L2) en direct : où il en est, l'heure du serveur (pour caler le chrono du téléphone), quand il a été lancé et accepté */
  direct?: PhaseDirect & Direct & { maintenant: number };
};

/**
 * 🤝 (phase 3, lot E4 — `docs/univers/suite.md`, 2.11) Ce qu'on voit d'un joueur dans un partage hors de ClikMe, partagé
 * par `partageur` : sa figurine et sa voix s'il a donné son accord (lui-même, toujours) ; sinon une silhouette, sans sa
 * voix, ses sous-titres gardés (décidé le 4 décembre 2026). Chez les 15-17 ans, jamais la voix de l'autre.
 */
export function dansLePartage(accord: { a: boolean; b: boolean }, cote: "a" | "b", partageur: "a" | "b" | null, jeunes: boolean): { figurine: boolean; voix: boolean } {
  if (cote === partageur) return { figurine: true, voix: true };
  const oui = Boolean(accord[cote]);
  return { figurine: oui, voix: oui && !jeunes };
}

/** 🛎️ Une invitation en attente (Activité, la cloche). */
export type InvitationDuel = { id: string; video: string; titre: string; de: string; figurine: string | null; e: string; t: number | null; le: number };

// ═══ 🚶 LA SALLE QUI TRAVERSE (lot D4 — `docs/univers/suite.md`, 2.6) ═══
// On ne vote pas dans une case : chaque spectateur est assis dans une tribune (au départ celle de son camp), et s'il est
// convaincu, il traverse (« 🚶 Tom passe chez Léa »). Le vote, c'est la tribune où l'on est à 21 h (lot D5). La lumière
// de la scène penche vers la tribune la plus pleine. Des têtes, jamais de chiffres. Le ❤️ est donné à un joueur précis,
// indépendant du vote ; ce sont des visages, et leur nombre n'est montré qu'à celui qui les reçoit.

export type CoteDuel = "a" | "b";
export const coteValide = (x: unknown): x is CoteDuel => x === "a" || x === "b";
/** Un spectateur dans la salle (`moi` : vu par moi). */
export type SpectateurDuel = { q: string; prenom: string; figurine: string | null; moi: boolean };
export type PassageDuel = { prenom: string; vers: CoteDuel; le: number; moi?: true };
/** La salle d'un duel, vue par moi. */
/** ❓ (R3b) Une question de la salle à un joueur (90 signes, la modération des salons) : qui la pose, ce qu'elle dit. */
export type QuestionDuel = { q: string; prenom: string; figurine: string | null; texte: string; le: number; moi?: true };
/** ❓ (R3b) La réponse d'un joueur à une des questions (une seule) : 🎙 sa voix (sa transcription en sous-titres) ou 🪧 écrite. */
export type ReponseDuel = { question: QuestionDuel; arme: "voix" | "ecrit"; texte?: string; son?: string; duree?: number; le: number };

export type SalleDuel = {
  tribunes: { a: SpectateurDuel[]; b: SpectateurDuel[] };
  /** ma tribune ; absente si je suis un des joueurs, ou sans camp ni choix */
  mienne?: CoteDuel;
  joueur?: CoteDuel;
  /** les dernières traversées (« 🚶 Tom passe chez Léa ») */
  passages: PassageDuel[];
  /** les visages des ❤️, par joueur (quelques-uns) */
  coeurs: { a: SpectateurDuel[]; b: SpectateurDuel[] };
  /** ❤️ que j'ai donnés */
  mesCoeurs: CoteDuel[];
  /** à un joueur seulement : combien de ❤️ il a reçus (jamais montré aux autres) */
  recus?: number;
  /** le vote est-il encore ouvert (jusqu'à 21 h, Paris) */
  ouvert: boolean;
  /** la lumière de la scène, de -1 (vers « a ») à 1 (vers « b ») — jamais montrée en chiffre */
  penche: number;
  /** 🏅 (lot D5) mes mentions données, une par mention */
  mesMentions: Partial<Record<CleMention, CoteDuel>>;
  /** 🏁 (lot D5) après 21 h : de quel côté la salle a basculé, et les mentions gagnées */
  resultat?: ResultatDuel;
  /** 🧒 (lot E5) un duel de la maison des 15-17 ans : jamais la voix de l'autre dans un partage */
  jeunes?: true;
  /** à un joueur seulement : combien l'ont vu (« Toi seul vois ce chiffre »), et ceux qu'il a fait traverser */
  pourMoi?: { vus: number; traverses: SpectateurDuel[] };
  /** ⚔️ (lot L2) en direct : ceux qui regardent sans avoir choisi de côté (ni de camp) — au milieu, sans compter */
  milieu?: SpectateurDuel[];
  /** ✨ (lot L3) après le verdict : les phrases du débat, ce que la salle y a fait, les meilleurs moments */
  montage?: Montage;
  /** 🗳️ (lot L3) « Et tes potes ? » : aux joueurs, le compteur et la jauge ; aux autres, le verdict des potes une fois fermé */
  potes?: PotesVus;
  /** 😂 les réactions de la salle de ces dernières secondes (la rangée « Réagis ») : elles s'envolent des têtes */
  reactions?: { q: string; prenom: string; cle: CleReactionDuel; le: number; moi?: true }[];
  /**
   * 👂 (R3) celui qui écoute réagit : les réactions d'un joueur pendant le tour de l'autre (quand il l'a regardé), à la
   * seconde de ce tour — rangées par le tour écouté (`ecoutes.b` : celles de « a » pendant le tour de « b »)
   */
  ecoutes?: Partial<Record<CoteDuel, { s: number; cle: CleReactionDuel }[]>>;
  /** 🎭 (R3) la figurine vivante des deux joueurs (sa tête prend l'émotion), seulement quand on la demande */
  vivantes?: Partial<Record<CoteDuel, FigurineVivante>>;
  /**
   * 🎬 (lot FJ5, `mini-serie.md` § 6) leurs rushes, s'ils sont tournés, avec les vivantes : celui qui parle joue son rush
   * tourné vers l'autre (à gauche « accuse vers la droite », à droite « parle vers la gauche ») ; au verdict, le côté où la
   * salle a basculé fait le malin, l'autre se cache
   */
  rushes?: Partial<Record<CoteDuel, RushesDuel>>;
  /** ✋ (R3) mon camp sur la vidéo, s'il est choisi (« Répondre à … » vise le joueur de l'autre camp) */
  monCamp?: 1 | 2;
  /** ❓ (R3b) les questions de la salle, par joueur (les plus récentes d'abord, quelques-unes) */
  questions?: Partial<Record<CoteDuel, QuestionDuel[]>>;
  /** ❓ (R3b) la réponse de chaque joueur (sa voix, signée), rejouée après les tours */
  reponses?: Partial<Record<CoteDuel, ReponseDuel>>;
  /** ❓ (R3b) ma question, si je l'ai posée (une par duel) */
  maQuestion?: { a: CoteDuel; texte: string };
  /** 👂 (R3b) celui qui écoute réagit aussi pendant la réponse de l'autre (rangées par la réponse écoutée) */
  ecoutesReponses?: Partial<Record<CoteDuel, { s: number; cle: CleReactionDuel }[]>>;
};

// ═══ 🏁 21 H, LE RÉSULTAT (lot D5 — `docs/univers/suite.md`, 2.7) ═══
// Le résultat, c'est la salle elle-même : la tribune où chacun est à 21 h. Trois mentions, données par les spectateurs à
// l'un ou l'autre joueur, jusqu'à 21 h : 😂 le plus drôle, 🎯 le plus convaincant, 🤝 le plus fair-play. Calculé à la
// lecture, sans cron ; jamais de chiffre, sauf pour le joueur lui-même (combien l'ont vu).
export type CleMention = "drole" | "convaincant" | "fairplay";
export const MENTIONS_DUEL: readonly { cle: CleMention; e: string; nom: string }[] = [
  { cle: "drole", e: "😂", nom: "Le plus drôle" },
  { cle: "convaincant", e: "🎯", nom: "Le plus convaincant" },
  { cle: "fairplay", e: "🤝", nom: "Le plus fair-play" },
];
export const mentionValide = (x: unknown): x is CleMention => MENTIONS_DUEL.some((m) => m.cle === x);
/** 🎬 (FJ5) Un rush dans la scène du duel (adresse signée ; `debut`/`fin` : les secondes gardées du secours). */
export type RushDuel = { video: string; debut?: number; fin?: number };
export type RushesDuel = { parle?: RushDuel; gagne?: RushDuel; perd?: RushDuel };

export type ResultatDuel = { bascule: CoteDuel | "egal"; mentions: { cle: CleMention; pour: CoteDuel[] }[] };

/** De quel côté la salle a basculé : la tribune la plus pleine ; « egal » si autant (ou personne). */
export const bascule = (na: number, nb: number): CoteDuel | "egal" => (na > nb ? "a" : nb > na ? "b" : "egal");
/** Qui a une mention : celui qui en a reçu le plus ; les deux à égalité ; personne si aucune. */
export function mentionGagnee(na: number, nb: number): CoteDuel[] {
  if (na <= 0 && nb <= 0) return [];
  return na > nb ? ["a"] : nb > na ? ["b"] : ["a", "b"];
}
export const SALLE_DUEL = {
  /** les têtes montrées par tribune, au plus */
  tetes: 12,
  /** les visages des ❤️ montrés, par joueur */
  coeurs: 5,
  /** les dernières traversées montrées */
  passages: 3,
  /** une traversée de moins de tant compte comme « en direct » */
  directMs: 2 * 60_000,
} as const;

/** Le vote est-il ouvert (jusqu'à 21 h à Paris, le jour du duel ; ⚔️ en direct, jusqu'au verdict) ? */
export function voteOuvert(d: Pick<DuelEclair, "jour" | "refuse" | "tours" | "direct">, maintenant: number): boolean {
  const p = phaseDirect(d, maintenant);
  if (p) return p.etape !== "verdict";
  return !d.refuse && maintenant < heureDeParis(d.jour, DUEL.finVote);
}

/** 🏅 Les mentions se donnent-elles encore (comme le vote ; ⚔️ en direct, encore deux minutes après le verdict) ? */
export function mentionsOuvertes(d: Pick<DuelEclair, "jour" | "refuse" | "tours" | "direct">, maintenant: number): boolean {
  const p = phaseDirect(d, maintenant);
  if (p?.etape === "verdict") return maintenant < p.fin;
  return voteOuvert(d, maintenant);
}

/** La lumière de la scène : de -1 (tout vers « a ») à 1 (tout vers « b ») ; 0 quand c'est égal ou vide. Jamais montré en chiffre. */
export function penche(na: number, nb: number): number {
  const t = na + nb;
  return t > 0 ? Math.round(((nb - na) / t) * 100) / 100 : 0;
}

/** Le lien qui ouvre un duel dans le fil. */
export const lienDuel = (video: string, id: string) => `/collection?duel=${encodeURIComponent(`${video}.${id}`)}#decouvrir`;
/** ↗ (phase 3, lot E6) Le lien qui part avec l'épisode : la page du débat, ouverte sans compte. */
export const lienDebat = (jeunes: boolean, video: string, id: string) => `/debat/${jeunes ? "j" : "a"}.${video}.${id}`;
/** `/debat/<a|j>.<vidéo>.<id>` : la maison, la vidéo et le duel ; sinon rien. */
export function debatDuLien(x: string | null | undefined): { jeunes: boolean; video: string; id: string } | null {
  const m = /^([aj])\.([A-Za-z0-9_-]{11})\.([a-z0-9]{12})$/.exec(decodeURIComponent(x ?? ""));
  return m ? { jeunes: m[1] === "j", video: m[2], id: m[3] } : null;
}

/** `?duel=<vidéo>.<id>` : la vidéo et le duel ; sinon rien. */
export function duelDuLien(x: string | null): { video: string; id: string } | null {
  const m = /^([A-Za-z0-9_-]{11})\.([a-z0-9]{12})$/.exec(x ?? "");
  return m ? { video: m[1], id: m[2] } : null;
}

export const PHRASES_DUEL = {
  lancer: "⚔️ Lancer mon « Qui a raison ? »",
  enCours: (n: number) => `⚔️ ${n} « Qui a raison ? » sur ce moment`,
  regarder: "▶ Regarder",
  pense: (prenom: string) => `${prenom} pense l’inverse`,
  contre: (a: string, b: string) => `« ${a} » contre « ${b} »`,
  vu: "A vu la vidéo aujourd’hui, dans ta maison",
  vuProche: "Un de tes proches, qui a vu la vidéo aujourd’hui",
  defier: "⚔️ Le défier",
  autre: "Quelqu’un d’autre",
  ouvert: "📣 Défi ouvert : qui veut me contredire ?",
  personne: "Personne de l’autre camp pour l’instant. Lance un défi ouvert : le premier qui passe pourra te répondre.",
  fermer: "Plus tard",
  envoye: (prenom: string) => `⚔️ Défi envoyé à ${prenom} : jusqu’à 20 h pour te répondre.`,
  ouvertEnvoye: "📣 Ton défi est ouvert jusqu’à 20 h : le premier de l’autre camp qui passe pourra te répondre.",
  invitation: (prenom: string, e: string, t: number | null) => `⚔️ ${prenom} te défie sur ton ${e}${t !== null ? ` à ${minuteFrise(t)}` : ""}`,
  jusqua: "Jusqu’à 20 h pour répondre",
  relever: "Relever le défi",
  pasAujourdhui: "Pas aujourd’hui",
  vs: "⚔️",
  passage: (t: number) => `Le passage disputé : ${minuteFrise(t)}`,
  tonTour: "Ton tour, le seul : choisis ton arme",
  aToi: "À toi : ton seul tour, avant 20 h.",
  attendB: (prenom: string) => `${prenom} n’a pas encore répondu (jusqu’à 20 h).`,
  attendOuvert: "En attente de quelqu’un de l’autre camp (jusqu’à 20 h).",
  attendA: (prenom: string) => `${prenom} joue son tour (jusqu’à 20 h).`,
  fini: "Les deux tours sont joués. Le vote se fait en tribune, jusqu’à 21 h.",
  eteint: "Ce défi s’est éteint.",
  placePancarte: "Ton argument, en 40 signes",
  preuve: (t: number) => `⏪ Les 3 s à partir de ${minuteFrise(t)}`,
  plusTot: "− 1 s",
  plusTard: "+ 1 s",
  revoir: (t: number) => `⏪ Revoir 3 s à ${minuteFrise(t)}`,
  jouer: "Jouer mon tour",
  annuler: "Annuler",
  refus: (r: string) => `Pas comme ça : ${r}.`,
  joue: "✓ Ton tour est joué.",
  voixParle: "Parle : ta vraie voix, 30 s au plus",
  voixAppuie: "🎙 Enregistrer",
  voixFini: "C’est dit",
  voixReste: (n: number) => `${n} s`,
  voixReecouter: (d: number) => `▶ Réécouter · ${minuteFrise(Math.round(d))}`,
  voixRecommencer: "Recommencer",
  voixCourt: "Trop court : garde la parole au moins une seconde.",
  voixMicro: "Le micro n’est pas accessible : autorise-le dans ton téléphone, ou choisis une autre arme.",
  voixEcoute: (d: number) => `🎙 ${minuteFrise(Math.round(d))}`,
  voixEnvoi: "Ta voix part, elle est sous-titrée…",
  voixRefaite: "Un mot de ta voix ne passe pas ici : refais-la, ton avis reste le bienvenu.",
  relevee: "Défi relevé : ton tour est joué.",
  decline: "D’accord, ce sera pour une autre fois.",
  tribune: (texte: string) => `Tribune « ${texte} »`,
  repondsOuvert: "📣 Répondre à ce défi",
  // (🚶 lot D4)
  tribuneDe: (prenom: string) => `Tribune de ${prenom}`,
  taTribune: (prenom: string) => `Tu es dans la tribune de ${prenom}`,
  sansTribune: "Qui t’a convaincu ? Choisis ta tribune.",
  traverser: (prenom: string) => `🚶 Passer chez ${prenom}`,
  rejoindre: (prenom: string) => `Rejoindre ${prenom}`,
  passe: (qui: string, chez: string) => `🚶 ${qui} passe chez ${chez}`,
  tuPasses: (chez: string) => `🚶 Tu passes chez ${chez}`,
  coeur: (prenom: string) => `❤️ à ${prenom}`,
  coeurDonne: (prenom: string) => `❤️ donné à ${prenom}`,
  recus: (n: number) => `❤️ ${n} pour toi`,
  voteFini: "Le vote est fini : la salle a choisi à 21 h.",
  voteJusqua: "On traverse jusqu’à 21 h : la tribune où tu es à 21 h, c’est ton vote.",
  joueurSalle: "Tu joues : la salle décide.",
  // (🏁 lot D5)
  mentionsQuestion: "Tes mentions (jusqu’à 21 h)",
  mentionPour: (e: string, prenom: string) => `${e} ${prenom}`,
  basculeChez: (prenom: string) => `🏁 À 21 h, la salle a basculé chez ${prenom}`,
  basculeEgal: "🏁 À 21 h, la salle est restée partagée",
  mentionGagnee: (e: string, nom: string, prenoms: string) => `${e} ${nom} : ${prenoms}`,
  vusParMoi: (n: number) => `👀 ${n} personne${n > 1 ? "s ont" : " a"} vu ton « Qui a raison ? » · personne d’autre ne voit ce chiffre`,
  tuAsFaitTraverser: "🚶 Tu as fait traverser :",
  // (🤝 lot E4 : l'accord de partage)
  accordCase: "Si l’épisode est partagé hors de ClikMe, on peut y voir mon Mini-moi et entendre ma voix.",
  accordSous: "Sans cette case, tu y seras en silhouette, sans ta voix. Tu peux changer d’avis jusqu’au partage.",
  accordOui: "✓ Hors de ClikMe : ton Mini-moi et ta voix",
  accordNon: "Hors de ClikMe : en silhouette, sans ta voix",
  accordChanger: "Changer",
  // (↗ lot E6 : la page du débat, ouverte par le lien)
  debatDe: (a: string, b: string) => `${a} et ${b} : qui a raison ?`,
  debatEfface: "Ce « Qui a raison ? » n’est plus là.",
  etToi: "Et toi, tu serais dans quelle tribune ?",
  avec: (prenom: string) => `avec ${prenom}`,
  sansCompte: "Pas besoin de compte : touche une tribune, tu t’y assois en silhouette.",
  assis: (prenom: string) => `✓ Ta silhouette est dans la tribune de ${prenom}.`,
  visage: "Donne-lui ton visage : une minute, un selfie.",
  creer: "✨ Créer mon Mini-moi",
  ouvrir: "▶ Ouvrir ClikMe",
  autres: "▶ Voir d’autres « Qui a raison ? » du jour",
  apresCoup: "La salle a voté à 21 h ; ta tribune s’ajoute après coup.",
} as const;
