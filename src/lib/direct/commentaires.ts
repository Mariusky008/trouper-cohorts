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

export type SorteCommentaire = "pancarte" | "ecrit" | "voix";
export const SORTES_COMMENTAIRE: readonly { cle: SorteCommentaire; e: string; nom: string }[] = [
  { cle: "pancarte", e: "🪧", nom: "Pancarte" },
  { cle: "ecrit", e: "✍️", nom: "Écrit" },
  { cle: "voix", e: "🎤", nom: "Ma voix" },
];
export const sorteCommentaire = (x: unknown): SorteCommentaire | null => (x === "pancarte" || x === "ecrit" || x === "voix" ? x : null);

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
};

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
  ecrisPancarte: "Écris ta pancarte",
  ecrisEcrit: "Écris ce que tu en penses",
  place: "Ce que tu as à dire…",
  gags: "🎭 Ajoute des gags (5 au plus)",
  apercu: "▶ Voir l'aperçu",
  apercuSous: (t: number) => `La vidéo joue, s'arrête à ${minuteDe(t)}, ta figurine surgit avec ce que tu dis, puis la vidéo reprend.`,
  envoyer: "Envoyer · dans les vidéos du jour",
  envoyerSous: "À cette seconde, ta figurine surgit pour ceux qui regardent la vidéo",
  envoye: "✓ C'est envoyé : ta figurine surgira à ce moment-là pour ceux qui regardent la vidéo.",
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
  surLaCarteAria: "Commenter un moment de cette vidéo avec ta figurine",
  /** (« ＋ Créer » : les deux choix) */
  choixVideo: "🎥 Ma vidéo",
  choixVideoSous: "Ta figurine parle, tient une pancarte ou fait des gags",
  choixCommenter: "📺 Commenter une vidéo du jour",
  choixCommenterSous: "Choisis le moment : la vidéo s'arrête et ta figurine surgit dessus",
} as const;
