/**
 * 📺 COMMENTER UN MOMENT D'UNE VIDÉO DU JOUR (lot R9 — maquette validée le 7 décembre 2026,
 * https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r9 ; `docs/univers/fil-figurines.md`, section 7 quater).
 *
 * Le propriétaire : « choisir une vidéo parmi celles du jour et choisir le moment qu'on veut commenter ; au moment où l'on
 * veut commenter on appuie sur commenter (pancarte, voix ou écrit), la vidéo se met en pause et on apparaît sur la vidéo
 * avec ce qu'on a à dire ».
 *
 * - La vidéo du jour reste chez YouTube : on ne la copie jamais. On garde sa figurine, ce qu'elle dit (sa pancarte, son écrit
 *   ou sa voix), ses gags et la seconde choisie. À la lecture, la vidéo s'arrête à cette seconde, sa figurine surgit au
 *   milieu, puis la vidéo reprend.
 * - Un commentaire par personne et par vidéo (comme la pancarte de la salle) : on l'efface pour en faire un autre.
 * - Pancarte et écrit relus comme la salle ; la voix, sa transcription relue (comme la voix d'un duel), 30 s au plus.
 *
 * Pur, partagé, essayé par `scripts/verifier-commentaires.mjs`.
 */
import { gagDe } from "./gags";
import { refusDuMessage } from "./salons-ouverts";
import type { FigurineVivante } from "./expressions-figurine";
import type { CleMoment } from "./grands-moments";

// (🎭 lot D4 de « Découvrir simplifié », 15 décembre 2026 : « reaction », sa réaction du canapé envoyée « Aussi dans mon
// fil » — sa figurine et sa réaction à la seconde, sans un mot ; jamais proposée dans « Commenter »)
export type SorteCommentaire = "pancarte" | "ecrit" | "voix" | "reaction";
export const SORTES_COMMENTAIRE: readonly { cle: Exclude<SorteCommentaire, "reaction">; e: string; nom: string }[] = [
  { cle: "pancarte", e: "💭", nom: "Bulle" },
  { cle: "ecrit", e: "✍️", nom: "Écrit" },
  { cle: "voix", e: "🎤", nom: "Ma voix" },
];
export const sorteCommentaire = (x: unknown): SorteCommentaire | null => (x === "pancarte" || x === "ecrit" || x === "voix" || x === "reaction" ? x : null);

export const COMMENTAIRE = {
  /** la pancarte : courte ; l'écrit : une phrase */
  signesPancarte: 70,
  signesEcrit: 140,
  /** la vidéo reste en pause ce temps-là pour une pancarte ou un écrit (la voix : sa durée) */
  pauseMs: 4_500,
  /** la voix : une à trente secondes */
  voixMin: 1,
  voixMax: 30,
  /** les gags d'un commentaire, au plus */
  gags: 5,
  /** les commentaires d'une vidéo montrés, au plus (les plus récents) */
  parVideo: 20,
  /** à trois personnes qui le signalent, il ne passe plus chez personne */
  seuilSignalements: 3,
} as const;

/**
 * 🃏 LA CARTE DU MOMENT COMMENTÉ DANS LE FIL (maquette validée le 9 décembre 2026,
 * https://claude.ai/artifact/UetjtRK7KBaZWxRHr21UWm). Un commentaire fait aussi une carte « Marius a commenté un moment ·
 * 1:14 », dans « Tout » et dans « 🎭 Figurines » : la vidéo figée à sa seconde, sa figurine et sa bulle ; « ▶ Voir le
 * moment » mène à la vidéo, qui repart trois secondes avant. Toute la maison la voit (comme le commentaire), le sien et
 * ceux de ses proches d'abord ; une carte toutes les quatre vidéos au plus ; elle vit 24 h, puis le commentaire reste
 * seulement dans la vidéo, à sa seconde.
 */
export const MOMENTS_COMMENTES = {
  /** une carte après la 2e vidéo, puis toutes les quatre */
  toutesLes: 4,
  apres: 2,
  /** dans « 🎭 Figurines » : une carte toutes les deux conversations */
  toutesLesFigurines: 2,
  /** les cartes lues, au plus */
  auPlus: 12,
  vitMs: 24 * 3600_000,
  /** la vidéo repart ce temps avant le moment */
  avantS: 3,
} as const;

/** Un moment commenté, pour la carte du fil : le commentaire, et sa vidéo. */
export type MomentCommente = CommentaireVu & { video: string };

export const PHRASES_MOMENTS_COMMENTES = {
  qui: (prenom: string, moi: boolean, t: number) => (moi ? `Tu as commenté un moment · ${minuteDe(t)}` : `${prenom} a commenté un moment · ${minuteDe(t)}`),
  // (🎭 lot D4 : une réaction du canapé, envoyée aussi dans le fil)
  quiReaction: (prenom: string, moi: boolean, t: number) => (moi ? `Tu as réagi · ${minuteDe(t)}` : `${prenom} a réagi · ${minuteDe(t)}`),
  fige: (t: number) => `⏸ arrêtée à ${minuteDe(t)}`,
  voix: (duree: number) => `🎤 sa voix · ${Math.max(1, Math.round(duree))} s`,
  voir: "▶ Voir le moment",
  reagir: "😂 Réagir",
} as const;

/** Un commentaire vu (jamais un compte : la clé courte) ; `son` : l'adresse signée de sa voix. */
export type CommentaireVu = {
  q: string;
  prenom: string;
  figurine: string | null;
  sorte: SorteCommentaire;
  texte: string;
  son?: string;
  duree?: number;
  gags: string[];
  t: number;
  le: number;
  moi: boolean;
  proche: boolean;
  /** 😂 (8 décembre 2026) sa figurine vivante : sa vraie tête (celle de sa réaction ou de son geste), comme dans les salons */
  vivante?: FigurineVivante | null;
  /** sa réaction : un grand moment des salons (la tête, l'aura, ce qui jaillit) */
  reaction?: CleMoment;
};

/**
 * 😂 (8 décembre 2026, le propriétaire : « au lieu d'avoir ma réaction que j'ai déjà dans mes salons, très visuelle et très
 * belle, on m'a plaqué un emoticon sur le visage ») SA RÉACTION, en commentant : les grands moments des salons
 * (`grands-moments.ts`, `MOMENTS`) — sa vraie tête, l'aura de sa couleur, ce qui jaillit autour. Facultative.
 */
export const REACTIONS_COMMENTAIRE: readonly { cle: CleMoment; e: string; nom: string }[] = [
  { cle: "rire", e: "😂", nom: "Fou rire" },
  { cle: "coeur", e: "❤️", nom: "J’adore" },
  { cle: "choc", e: "😱", nom: "Le choc" },
  { cle: "colere", e: "😠", nom: "Colère" },
  { cle: "triste", e: "😢", nom: "Tristesse" },
  { cle: "bravo", e: "👏", nom: "Bravo" },
  { cle: "reflexion", e: "🤔", nom: "Ça fait réfléchir" },
];
export const reactionDuCommentaire = (x: unknown): CleMoment | null => REACTIONS_COMMENTAIRE.find((r) => r.cle === x)?.cle ?? null;

/** Le texte d'une pancarte ou d'un écrit, propre ; ou le refus (vide, trop long, une insulte). */
export function texteDeCommentaire(sorte: "pancarte" | "ecrit", brut: unknown): { texte: string } | { refus: string } {
  const texte = (typeof brut === "string" ? brut : "").replace(/\s+/g, " ").trim();
  const max = sorte === "pancarte" ? COMMENTAIRE.signesPancarte : COMMENTAIRE.signesEcrit;
  if (!texte) return { refus: sorte === "pancarte" ? "elle est vide" : "il est vide" };
  if ([...texte].length > max) return { refus: `${max} signes au plus` };
  const r = refusDuMessage(texte);
  return r ? { refus: r } : { texte };
}

/** Les gags d'un commentaire : connus, chacun une fois, 5 au plus. */
export function gagsDuCommentaire(x: unknown): string[] {
  if (!Array.isArray(x)) return [];
  return [...new Set(x.filter((c) => typeof c === "string" && gagDe(c)))].slice(0, COMMENTAIRE.gags) as string[];
}

/** La seconde choisie, dans la vidéo (sa durée connue, avec 2 s de marge) ; `null` sinon. */
export function secondeDuCommentaire(x: unknown, duree: number): number | null {
  const t = Number(x);
  if (typeof x !== "number" || !Number.isFinite(t) || t < 0) return null;
  if (duree > 0 && t > duree + 2) return null;
  return Math.round(t * 10) / 10;
}

/** La durée d'une voix, ou `null`. */
export function dureeDeLaVoix(x: unknown): number | null {
  const d = Number(x);
  if (typeof x !== "number" || !Number.isFinite(d) || d < COMMENTAIRE.voixMin || d > COMMENTAIRE.voixMax + 1.5) return null;
  return Math.round(Math.min(COMMENTAIRE.voixMax, d) * 10) / 10;
}

/** Combien de temps la vidéo reste en pause pour ce commentaire. */
export const pauseDuCommentaire = (c: Pick<CommentaireVu, "sorte" | "duree">): number => (c.sorte === "voix" && c.duree ? Math.round(c.duree * 1000) + 600 : COMMENTAIRE.pauseMs);

/** 📺 La page pour commenter un moment (`?video=` : la vidéo déjà choisie, depuis une carte du fil). */
export const ADRESSE_COMMENTER = "/collection/commenter";
export const adresseCommenter = (video?: string | null) => (video ? `${ADRESSE_COMMENTER}?video=${encodeURIComponent(video)}` : ADRESSE_COMMENTER);

/** « 1:14 » */
export const minuteDe = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export const PHRASES_COMMENTAIRE = {
  titre: "Commenter une vidéo du jour",
  choisirVideo: "Choisis la vidéo",
  choisirMoment: "Choisis ton moment",
  momentSous: "En jaune, là où la salle a réagi",
  commenter: "💬 Commenter ce moment",
  comment: "Comment tu commentes ?",
  ecrisPancarte: "Écris ta bulle de pensée",
  ecrisEcrit: "Écris ce que tu en penses",
  place: "Ce que tu as à dire…",
  gags: "🎭 Ajoute des gags (5 au plus)",
  reaction: "😂 Ta réaction (ta vraie tête, comme dans les salons)",
  apercu: "▶ Voir l'aperçu",
  apercuSous: (t: number) => `La vidéo joue, s'arrête à ${minuteDe(t)}, ton Mini-moi surgit avec ce que tu dis, puis la vidéo reprend.`,
  envoyer: "Envoyer · dans les vidéos du jour",
  envoyerSous: "À cette seconde, ton Mini-moi surgit pour ceux qui regardent la vidéo",
  envoye: "✓ C'est envoyé : ton Mini-moi surgira à ce moment-là pour ceux qui regardent la vidéo.",
  /** 📤 (8 décembre 2026, le propriétaire : « qu'on me demande où je veux que ma vidéo commentée aille ») */
  ouTitre: "📤 Où tu l’envoies ?",
  ouFil: "Dans le fil · Tout et 🎭 Mini-moi",
  /** 🃏 (9 décembre 2026) la carte du moment commenté, et la vidéo à sa seconde */
  ouFilSous: (t: number) => `Fait : une carte pour ta maison, et ton Mini-moi surgit dans la vidéo à ${minuteDe(t)}`,
  ouWhatsapp: "WhatsApp",
  ouWhatsappSous: "Le lien du moment, à tes potes",
  ouReseaux: "Instagram, Snapchat, SMS…",
  ouReseauxSous: "Le partage de ton téléphone",
  ouCopier: "Copier le lien",
  copie: "Lien copié ✓",
  /** (9 décembre 2026 : « ça n'apparaît pas dans le fil » — il surgit dans la vidéo, à sa seconde : on va l'y voir) */
  ouVoir: "▶ Le voir dans la vidéo",
  ouFini: "C’est bon",
  partage: "Regarde ce que mon Mini-moi dit de cette vidéo 👀",
  dejaFait: "Tu as déjà commenté cette vidéo : efface ton commentaire pour en faire un autre.",
  effacer: "🗑 Effacer mon commentaire",
  efface: "Ton commentaire est effacé.",
  signale: "Merci, c'est signalé.",
  signaler: "Signaler",
  qui: (prenom: string, t: number) => `${prenom} commente · ${minuteDe(t)}`,
  recommencer: "↺ Recommencer",
  retour: "Retour à Découvrir",
  aucune: "Pas de vidéo du jour pour l'instant. Reviens un peu plus tard.",
  surLaCarte: "⏱ Commenter",
  surLaCarteAria: "Commenter un moment de cette vidéo avec ton Mini-moi",
  /** (« ＋ Créer » : les deux choix) */
  choixVideo: "🎥 Ma vidéo",
  choixVideoSous: "Ton Mini-moi parle, tient une pancarte ou fait des gags",
  choixCommenter: "📺 Commenter une vidéo du jour",
  choixCommenterSous: "Choisis le moment : la vidéo s'arrête et ton Mini-moi surgit dessus",
} as const;
