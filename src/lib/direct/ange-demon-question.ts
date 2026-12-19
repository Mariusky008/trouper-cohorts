/**
 * 😇😈 TEAM ANGE OU TEAM DÉMON : LA QUESTION QUI DEVIENT UN VOTE (lot V1, maquette validée par le propriétaire le
 * 15 décembre 2026 : https://claude.ai/artifact/1W8AeNEcy4QWFdbxHJrU2y ; `docs/univers/ange-demon.md` § 9).
 *
 * Ce qui est partagé entre le téléphone et le serveur : ce que voit celui qui ouvre le lien, et les phrases.
 * Le vote est ouvert 24 h, puis il se ferme ; on ne change pas de camp.
 */
export type Camp = "ange" | "demon";
export type QuiFigurines = "kilian" | "elodie";
/** (lot V3) le verdict : un camp, l'égalité, ou personne n'a voté */
export type Gagnant = Camp | "egalite" | "personne";

export const VOTE_OUVERT_H = 24;
export const PRENOM_MAX = 24;

export type QuestionVue = {
  id: string;
  prenom: string;
  question: string;
  repliques: Record<Camp, string>;
  qui: QuiFigurines;
  /** l'adresse de la photo (signée) */
  photo: string;
  score: Record<Camp, number>;
  /** son vote, s'il a déjà voté depuis ce téléphone */
  monVote: Camp | null;
  /** la fin du vote (ISO) */
  fin: string;
  ferme: boolean;
  /** (lot V3) le verdict, une fois le vote fermé : le camp qui l'emporte, ou l'égalité ; `null` tant que c'est ouvert */
  gagnant: Gagnant | null;
};

/** 👥 (lot V2) un équipier : la figurine de qui a voté depuis l'appli, avec sa réaction ; ou le prénom d'un vote sans compte. */
export type Equipier = {
  prenom: string;
  /** sa figurine (image), s'il a voté depuis l'appli */
  image?: string;
  /** sa réaction : son rush, en boucle */
  rush?: { cle: string; video: string; debut?: number; fin?: number; vert?: true };
  moi?: true;
};

/** 🎭 (lot V2) une question dans le fil Figurines : la vue, plus les deux équipes, et si c'est la sienne. */
export type QuestionDuFil = QuestionVue & { equipes: Record<Camp, Equipier[]>; mienne: boolean; cree: string };

export const campValide = (x: unknown): Camp | null => (x === "ange" || x === "demon" ? x : null);
export const idQuestionValide = (x: unknown): string | null => (typeof x === "string" && /^[a-z0-9]{12}$/.test(x) ? x : null);

export const PHRASES_VOTE = {
  titre: (prenom: string) => `😇 ou 😈 ? ${prenom || "Quelqu’un"} a besoin de toi`,
  titreApercu: (prenom: string) => `L’ange ou le démon ? ${prenom || "Quelqu’un"} a besoin de toi`,
  description: "Vote pour l'ange ou pour le démon, sans compte.",
  partage: "😇 ou 😈 ? J'ai demandé à mon ange et à mon démon. Vote !",
  sansCompte: "Pas besoin de compte.",
  merci: "C'est voté !",
  ferme: "Le vote est fermé.",
  introuvable: "Ce lien n'existe pas, ou plus.",
  creer: "✨ Crée ton Ange et ton Démon",
  envie: "Et toi, ils te diraient quoi ?",
  titreFil: "😇 ou 😈 ?",
  reactionQuestion: (camp: Camp) => `${camp === "ange" ? "😇 Team ange" : "😈 Team démon"}. Ton Mini-moi réagit comment ?`,
  jeVote: "Je vote",
  avecAnge: "Avec l'ange",
  avecDemon: "Avec le démon",
  taQuestion: "Ta question · tes amis votent",
} as const;

/** (lot V3) le camp qui l'emporte, d'après le score. */
export function gagnantDu(score: Record<Camp, number>): Gagnant {
  if (score.ange + score.demon === 0) return "personne";
  return score.ange === score.demon ? "egalite" : score.ange > score.demon ? "ange" : "demon";
}

/** (lot V3) les deux chiffres, le plus grand d'abord : « 10 à 4 ». */
const chiffres = (score: Record<Camp, number>) => `${Math.max(score.ange, score.demon)} à ${Math.min(score.ange, score.demon)}`;

/**
 * 🔔⚖️ (lot V3) la notification à l'auteur pendant le vote, et le verdict au bout de 24 h.
 * Les chiffres sont toujours les vrais votes ; rien n'est inventé.
 */
export const PHRASES_VERDICT = {
  /** pendant le vote : « Ton démon mène 10 à 4 » */
  mene: (score: Record<Camp, number>) => {
    const g = gagnantDu(score);
    if (g === "egalite") return `Égalité : ${score.ange} partout`;
    return `${g === "ange" ? "😇 Ton ange" : "😈 Ton démon"} mène ${chiffres(score)}`;
  },
  titreNotif: "😇 ou 😈 ? Tes amis votent",
  /** le titre, une fois fermé */
  titre: (g: Gagnant) => (g === "ange" ? "😇 L’ange l’emporte" : g === "demon" ? "😈 Le démon l’emporte" : g === "egalite" ? "⚖️ Égalité parfaite" : "Personne n’a voté"),
  /** (sans émoji : l'aperçu WhatsApp n'en a pas) */
  titreApercu: (g: Gagnant) => (g === "ange" ? "L’ange l’emporte" : g === "demon" ? "Le démon l’emporte" : g === "egalite" ? "Égalité parfaite" : "Le vote est fermé"),
  score: (score: Record<Camp, number>) => {
    const g = gagnantDu(score);
    if (g === "personne") return "Le vote est fermé.";
    if (g === "egalite") return `${score.ange} partout.`;
    const v = Math.max(score.ange, score.demon);
    return `${v} vote${v > 1 ? "s" : ""} à ${Math.min(score.ange, score.demon)}.`;
  },
  notifVerdict: "⚖️ Le verdict est tombé",
  partager: "📤 Partager le verdict",
  partage: (g: Gagnant, score: Record<Camp, number>) =>
    g === "ange" || g === "demon" ? `${g === "ange" ? "😇 L'ange" : "😈 Le démon"} l'emporte ${chiffres(score)} ! J'ai demandé à mon ange et à mon démon, mes amis ont tranché.` : "J'ai demandé à mon ange et à mon démon, mes amis ont voté. Regarde !",
  copie: "Lien copié.",
} as const;
