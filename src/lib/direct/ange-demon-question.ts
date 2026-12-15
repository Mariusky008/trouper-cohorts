/**
 * 😇😈 TEAM ANGE OU TEAM DÉMON : LA QUESTION QUI DEVIENT UN VOTE (lot V1, maquette validée par le propriétaire le
 * 15 décembre 2026 : https://claude.ai/artifact/1W8AeNEcy4QWFdbxHJrU2y ; `docs/univers/ange-demon.md` § 9).
 *
 * Ce qui est partagé entre le téléphone et le serveur : ce que voit celui qui ouvre le lien, et les phrases.
 * Le vote est ouvert 24 h, puis il se ferme ; on ne change pas de camp.
 */
export type Camp = "ange" | "demon";
export type QuiFigurines = "kilian" | "elodie";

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
};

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
  creer: "✨ Crée ton ange et ton démon",
  envie: "Et toi, ils te diraient quoi ?",
} as const;
