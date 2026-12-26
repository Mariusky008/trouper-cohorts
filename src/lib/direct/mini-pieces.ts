/**
 * 📎 CE QU'ON ENVOIE DANS UNE CONVERSATION, EN PLUS DES MOTS (`docs/univers/album.md` § 17) : une photo, une vidéo, sa vraie voix, et une
 * scène jouée par les deux Mini-moi. Ce que le téléphone et le serveur partagent ; le serveur : `mini-pieces-serveur.ts`.
 */
import type { RoleMini } from "./mini-clikme";
import type { Matin, MatinPublic } from "./mini-matin";
import type { Moment, MomentPublic } from "./mini-videos";

export const CIELS = ["jour", "nuit", "orage"] as const;
export type Ciel = (typeof CIELS)[number];
/** Une scène, c'est trois répliques : lui, son ami, lui. */
export const REPLIQUES = 3;
export const REPLIQUE_MAX = 60;
/** (le plus grand côté d'une photo, en pixels) */
export const PHOTO_COTE = 1600;
export const VOCAL_MAX_S = 30;
/** Sa voix part en WAV, une seule piste : tous les téléphones savent la relire. */
export const VOCAL_HZ = 16_000;
export const FILM_MAX_S = 60;
export const FILM_MAX_OCTETS = 50 * 1024 * 1024;

/** Ce qui est gardé. `fichier` : son chemin dans le seau privé. */
export type Piece = { quoi: "photo" | "video"; fichier: string } | { quoi: "vocal"; fichier: string; duree: number } | { quoi: "joue"; role: RoleMini; ciel: Ciel; textes: string[] } | /** 📺 une vidéo du jour, à la seconde qui l'a marqué (§ 30) */ ({ quoi: "moment"; mot?: string } & Moment) | /** 🌅 la surprise du matin (§ 31), avec un mot ou sa voix */ ({ quoi: "matin" } & Matin & ({ mot: string } | { fichier: string; duree: number }));
/** Ce que voit celui qui regarde. `cachee` : il doit d'abord dire son âge, ou c'est entre un adulte et un mineur. */
export type PiecePublique =
  | { quoi: "photo" | "video"; adresse: string }
  | { quoi: "vocal"; adresse: string; duree: number }
  | { quoi: "joue"; role: RoleMini; ciel: Ciel; textes: string[]; /** celui qui l'envoie ; l'autre (vide : on n'a pas le droit de le montrer) */ images: [string, string] }
  | ({ quoi: "moment"; mot?: string; /** le Mini-moi de qui l'envoie */ image: string } & MomentPublic)
  | ({ quoi: "matin"; mot?: string; voix?: { adresse: string; duree: number } } & MatinPublic)
  | { quoi: "cachee"; de: "photo" | "video" | "vocal"; pourquoi: "age" | "non" };
/** Peut-on s'envoyer des photos, des vidéos et sa voix ici ? `age` : on ne connaît pas encore le sien. */
export type DroitFichiers = "oui" | "non" | "age";

/** « Une photo », pour la liste des conversations. */
export const nomDeLaPiece = (quoi: Piece["quoi"]) => ({ photo: "Une photo", video: "Une vidéo", vocal: "Un message vocal", joue: "Une scène à regarder", moment: "Une vidéo à voir", matin: "Une surprise" })[quoi];
/** Ce qu'elle dit en toutes lettres (pour la relire quand on la signale). */
export const motsDeLaPiece = (p: Piece): string => (p.quoi === "joue" ? p.textes.join(" / ") : p.quoi === "matin" ? ("mot" in p ? p.mot : "") : p.quoi === "moment" ? [p.mot, `(${p.titre})`].filter(Boolean).join(" ") : "");
/** Le temps de lire une réplique, dans le film. */
export const tempsDeLire = (t: string) => Math.max(2000, 1100 + t.length * 60);
