/**
 * 🔖 « MON ANGE GARDIEN » (`docs/univers/album.md` § 26) : son coin à lui, tout en haut de « Messages ». Il y range un numéro, un lien, une
 * photo, une vidéo, une idée, et les retrouve. Ce que le téléphone et le serveur partagent ; le serveur : `mini-garde-serveur.ts`.
 *
 * 🔒 Rien de ce qu'il garde n'est envoyé à une IA, ni montré à personne.
 */
import { roleMini, type RoleMini } from "./mini-clikme";

export const GARDE_MAX = 1000;
export const NOM_GARDE_MAX = 60;
/** Tout ce qu'il peut garder, dont ses photos et ses vidéos. */
export const CHOSES_MAX = 500;
export const PHOTOS_GARDEES_MAX = 200;
export const VIDEOS_GARDEES_MAX = 10;

export type GenreGarde = "tel" | "lien" | "note" | "photo" | "video";
/** Une chose gardée. `nom` : celui qu'il lui a donné ; `de` : qui le lui avait écrit ; `fichier` : son chemin dans le seau privé. */
export type Chose = { id: string; le: string; quoi: GenreGarde; texte: string; valeur: string; nom?: string; de?: string; fichier?: string };
export type ChosePublique = Omit<Chose, "fichier" | "nom"> & { titre: string; adresse?: string };

/** L'Ange garde ; sans Ange, celui qui joue. */
export const quiGarde = (roles: readonly { cle: RoleMini }[], joue: RoleMini): RoleMini => (roles.some((r) => r.cle === "ange") ? "ange" : joue);
export const nomDuGardien = (r: RoleMini) => (r === "normal" ? "Mon Mini-moi gardien" : `${roleMini(r).nom} gardien`);

const TEL = /(^|[^\d+])(\+\d{1,3}(?:[\s.-]?\d){8,11}|0[1-9](?:[\s.-]?\d{2}){4})(?!\d)/;
const LIEN = /(^|[^@\w.-])((?:https?:\/\/|www\.)[^\s<>"]+|(?:[\w-]+\.)+(?:fr|com|org|net|be|ch|eu|io|app)(?![\w@.-]*@)(?:\/[^\s<>"]*)?(?![\w-]))/i;
/** Un lien, un numéro, ou des mots : rangé tout seul. */
export function ranger(texte: string): { quoi: "tel" | "lien" | "note"; valeur: string } {
  const lien = LIEN.exec(texte)?.[2].replace(/[).,;:!?»…]+$/, "");
  if (lien) return { quoi: "lien", valeur: lien };
  const tel = TEL.exec(texte)?.[2];
  return tel ? { quoi: "tel", valeur: tel } : { quoi: "note", valeur: "" };
}
/** Ce qui se lit en gros : « Plombier » pour « Plombier : 06 12… » ; au milieu d'une phrase, la phrase entière. */
export function titreDe(c: Pick<Chose, "quoi" | "texte" | "valeur" | "nom">): string {
  if (c.nom) return c.nom;
  if (c.quoi === "photo") return "Une photo";
  if (c.quoi === "video") return "Une vidéo";
  if (!c.valeur) return c.texte;
  const [avant, apres] = [c.texte.slice(0, c.texte.indexOf(c.valeur)), c.texte.slice(c.texte.indexOf(c.valeur) + c.valeur.length)].map((t) => (/[\p{L}\d]/u.test(t) ? t.replace(/^[\s:,.;-]+|[\s:,;-]+$/g, "") : ""));
  return avant && apres ? c.texte : avant || apres || c.valeur;
}
export const adresseDuLien = (v: string) => (/^https?:\/\//i.test(v) ? v : `https://${v}`);
export const numeroAComposer = (v: string) => v.replace(/[^\d+]/g, "");

/** « Élodie » se trouve en tapant « elo » ; « 06 12 34 » en tapant « 0612 ». */
const simple = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/(\d)[\s.-]+(?=\d)/g, "$1");
export const correspond = (c: ChosePublique, cherche: string) => {
  const dans = simple(`${c.titre} ${c.texte} ${c.valeur} ${c.de ?? ""}`);
  return simple(cherche)
    .split(/\s+/)
    .every((m) => dans.includes(m));
};
