/**
 * 📒 L'ALBUM DE « MOI » (`docs/univers/album.md`, demandé par le propriétaire le 23 décembre 2026 ; maquette
 * https://claude.ai/artifact/AtEB8yaM65N1eZU5aFwqaP) : on lui pose une question, sa réponse devient une carte de l'album.
 * Ici : la forme, les questions que pose son Mini-moi, les niveaux. Le serveur : `mini-album-serveur.ts`.
 */
import type { Carnet } from "./mini-clikme";

/** Ouvert à tous (décidé par le propriétaire le 24 décembre 2026) ; `false` remet la page « Moi » d'avant. */
export const ALBUM_OUVERT = true;
export const albumAllume = (c: Pick<Carnet, "essaiAlbum">) => ALBUM_OUVERT || c.essaiAlbum === true;

// ─── les questions que pose son Mini-moi ─────────────────────────────────────────────────────────────────────────────────

/** Il les pose lui-même, une à la fois, tant que personne n'a demandé. */
export const QUESTIONS_MINI = [
  { cle: "dou", texte: "Tu viens d’où, toi ?", dit: "On commence par le début ?" },
  { cle: "honte", texte: "C’est quoi, ta pire honte ?", dit: "Allez, je le répète à personne." },
  { cle: "reve", texte: "C’est quoi, ton rêve ?", dit: "Même un rêve bizarre." },
  { cle: "peur", texte: "Tu as peur de quoi ?", dit: "Moi ? De rien. Presque." },
  { cle: "fier", texte: "C’est quoi, ta plus grande fierté ?", dit: "Vas-y, vante-toi." },
  { cle: "enfant", texte: "À six ans, tu voulais faire quoi ?", dit: "Astronaute ? Pompier ?" },
  { cle: "betise", texte: "Ta plus grosse bêtise ?", dit: "Il y a prescription." },
  { cle: "plat", texte: "Tu pourrais manger quoi tous les jours ?", dit: "J’ai déjà faim." },
  { cle: "voyage", texte: "Ton plus beau voyage ?", dit: "Je porte la valise." },
  { cle: "chanson", texte: "La chanson que tu connais par cœur ?", dit: "Même la honteuse." },
  { cle: "amour", texte: "Ton premier coup de cœur ?", dit: "Je veux un prénom. Non, pas de prénom." },
  { cle: "talent", texte: "Ton talent inutile ?", dit: "On en a tous un." },
] as const satisfies readonly { cle: string; texte: string; dit: string }[];
export const questionMini = (cle: unknown) => QUESTIONS_MINI.find((q) => q.cle === cle) ?? null;
/** Le premier jour, trois (de quoi finir l'album en argent) ; ensuite, une par jour. */
export const QUESTIONS_LE_PREMIER_JOUR = 3;

// ─── les niveaux ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export const NIVEAUX = [
  { nom: "Album bronze", des: 0, en: "bronze", fond: "#f0a868" },
  { nom: "Album argent", des: 3, en: "argent", fond: "#dfe6f2" },
  { nom: "Album or", des: 6, en: "or", fond: "#ffd23f" },
  { nom: "Album diamant", des: 12, en: "diamant", fond: "#a8f0ff" },
] as const;
/** Où il en est : son niveau, le suivant, et la part du chemin (0 à 100). */
export function niveauDe(n: number): { nom: string; fond: string; part: number; mot: string } {
  const i = NIVEAUX.findLastIndex((x) => n >= x.des);
  const [ici, apres] = [NIVEAUX[i], NIVEAUX[i + 1]];
  if (!apres) return { nom: ici.nom, fond: ici.fond, part: 100, mot: "Le plus beau des albums. Et il continue." };
  const reste = apres.des - n;
  return { nom: ici.nom, fond: ici.fond, part: Math.round(((n - ici.des) / (apres.des - ici.des)) * 100), mot: `Encore ${reste} pour l’album en ${apres.en}` };
}

// ─── une histoire ────────────────────────────────────────────────────────────────────────────────────────────────────────

export const HISTOIRE_MAX = 240;
export const HISTOIRES_MAX = 300;
export type PublicHistoire = "lien" | "amis" | "moi";
export const PUBLICS_HISTOIRE = [
  { cle: "lien", nom: "Ceux qui ont mon lien" },
  { cle: "amis", nom: "Mes amis" },
  { cle: "moi", nom: "Juste moi" },
] as const satisfies readonly { cle: PublicHistoire; nom: string }[];
export type Histoire = {
  id: string;
  le: string;
  /** la question telle qu'on la lui a posée (vide : il a raconté de lui-même) */
  question: string;
  /** la question de son Mini-moi à laquelle elle répond */
  mini?: string;
  texte: string;
  public: PublicHistoire;
};
export type Album = { version: 1; histoires: Histoire[]; /** « Pas envie » : les questions de son Mini-moi qu'il a passées */ passees: { cle: string; le: string }[] };
export type AlbumPublic = { histoires: Histoire[]; /** ce que son Mini-moi lui demande maintenant */ demande: { cle: string; texte: string; dit: string } | null };

const jour = (d: string | Date) => new Date(d).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
/** La question du moment : la première jamais posée, s'il n'a pas déjà eu son compte aujourd'hui. */
export function demandeDuJour(a: Album, maintenant = new Date()): AlbumPublic["demande"] {
  const vues = [...a.histoires.filter((h) => h.mini).map((h) => ({ cle: h.mini!, le: h.le })), ...a.passees];
  const ajd = jour(maintenant);
  const premierJour = vues.every((v) => jour(v.le) === ajd);
  if (vues.filter((v) => jour(v.le) === ajd).length >= (premierJour ? QUESTIONS_LE_PREMIER_JOUR : 1)) return null;
  const q = QUESTIONS_MINI.find((x) => !vues.some((v) => v.cle === x.cle));
  return q ? { cle: q.cle, texte: q.texte, dit: q.dit } : null;
}

const RUE = /\b\d{1,4}\s*(bis|ter)?,?\s+(rue|avenue|av\.|bd|boulevard|place|impasse|allée|chemin|route|quai|cours)\b/i;
const ECOLE = /\b([ée]cole|coll[èe]ge|lyc[ée]e|fac|universit[ée]|CFA)\s+(de |du |des |de la |de l[’']|d[’'])?(?!Mais|Et|Je|J[’'])[A-ZÉÈÀ][\p{L}-]{2,}/u;
/** 🏫 Une adresse, ou le nom d'une école : ce qui dirait où le trouver. */
export const ditOuLeTrouver = (texte: string) => RUE.test(texte) || ECOLE.test(texte);
