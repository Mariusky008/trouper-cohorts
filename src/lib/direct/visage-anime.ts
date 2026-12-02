/**
 * 🎭 LE VISAGE ANIMÉ D'UNE FIGURINE (2 décembre 2026 ; le serveur : `visage-anime-serveur.ts`) — ce qui ne dépend pas du
 * serveur. Huit têtes où une seule partie du visage change ; « gauche » et « droite » : de l'image.
 *
 * FICHIER PARTAGÉ (l'écran et le serveur).
 */
export type PartieVisage = "yeux" | "clin-g" | "clin-d" | "mi" | "o" | "i" | "haut" | "bas";
export const PARTIES_VISAGE: readonly { cle: PartieVisage; zone: "yeux" | "bouche" | "sourcils"; nom: string }[] = [
  { cle: "yeux", zone: "yeux", nom: "Les yeux fermés" },
  { cle: "clin-g", zone: "yeux", nom: "Un clin d’œil (à gauche)" },
  { cle: "clin-d", zone: "yeux", nom: "Un clin d’œil (à droite)" },
  { cle: "mi", zone: "bouche", nom: "La bouche entrouverte" },
  { cle: "o", zone: "bouche", nom: "La bouche en « o »" },
  { cle: "i", zone: "bouche", nom: "La bouche en « i »" },
  { cle: "haut", zone: "sourcils", nom: "Les sourcils levés" },
  { cle: "bas", zone: "sourcils", nom: "Les sourcils froncés" },
];
/** Ses têtes animées (leurs adresses stables, publiées), pour son image d'aujourd'hui (`empreinte`). */
export type VisageAnime = {
  empreinte: string;
  tetes: Partial<Record<PartieVisage, string>>;
  /** 🧍 (le vrai décor) sa figurine entière, debout, sans fauteuil — sa tête animée se pose sur la sienne */
  debout?: string;
  le?: string;
  erreur?: string;
};
