/**
 * 🎭 LE PETIT CLIKME (`docs/univers/mini-clikme.md`, décidé par le propriétaire les 22 et 23 décembre 2026 ; maquette
 * https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW) : le client qui a laissé son avis chez un pro garde son Mini-moi et
 * joue avec, sur un lien à lui, sans compte. Ici : la forme, les rôles, les consignes. Le serveur : `mini-clikme-serveur.ts`.
 */
import { prenomAvis } from "./serie-pro-avis";
import { consigneSelfieEnTenue } from "./serie-pro";
import { court } from "./serie-pro-semaine";

/** L'interrupteur : à passer à `true` quand les lots MC1 à MC4 sont en ligne et essayés par le propriétaire. */
const MINI_OUVERT = false;
export const miniAllumee = () => MINI_OUVERT || process.env.CLIKME_MINI === "1";

// ─── les six rôles ───────────────────────────────────────────────────────────────────────────────────────────────────────

export const ROLES_MINI = [
  { cle: "normal", nom: "Moi", salut: "Bon, on va où ?" },
  { cle: "ange", nom: "Mon Ange", salut: "Je serai sage. Promis." },
  { cle: "demon", nom: "Mon Démon", salut: "On va embêter qui ?" },
  { cle: "heros", nom: "Mon Héros", salut: "Qui a besoin de moi ?" },
  { cle: "detective", nom: "Mon Détective", salut: "J’ai un indice." },
  { cle: "showman", nom: "Mon Showman", salut: "Mesdames, messieurs…" },
] as const;
export type RoleMini = (typeof ROLES_MINI)[number]["cle"];
export const estRoleMini = (v: unknown): v is RoleMini => ROLES_MINI.some((r) => r.cle === v);
export const roleMini = (cle: RoleMini) => ROLES_MINI.find((r) => r.cle === cle)!;
/** Le costume sans visage (avant le selfie, et tant que le rôle est fermé). */
export const costume = (cle: RoleMini) => `/mini/costumes/${cle}.webp`;

const TENUES: Record<Exclude<RoleMini, "normal">, string> = {
  ange: "a small ANGEL: a white and gold outfit (a white hoodie with golden trims, light trousers, golden sneakers), large white feathered wings on its back, a golden halo floating just above its head, a kind gentle smile",
  demon: "a small DEVIL: a black and red outfit (a black leather jacket over a hoodie, black trousers, black and red sneakers), its skin keeps its natural colour, curved dark-red horns on its head, small bat wings on its back, a long thin tail ending in an arrow tip, a mischievous half smile",
  heros: "an original SUPERHERO: a blue suit with golden seams, a plain golden star on the chest, blue boots, a long red cape, a confident smile (an invented costume: no logo, no letter, nothing from an existing hero)",
  detective: "an old-school DETECTIVE: a beige trench coat over a brown jumper, dark trousers, polished shoes, holding a small magnifying glass, one eyebrow raised (no hat, so the hair stays visible)",
  showman: "a TV SHOWMAN: a glittering purple tuxedo jacket, a white shirt, a black bow tie, black trousers, holding a golden microphone, a big stage smile with closed lips",
};
/** 📸 Du selfie à son Mini-moi, déjà dans le rôle choisi : une seule image. */
export const consigneSelfieRole = (role: Exclude<RoleMini, "normal">) => consigneSelfieEnTenue(`Outfit: this person is dressed as ${TENUES[role]}.`);

// ─── le carnet ───────────────────────────────────────────────────────────────────────────────────────────────────────────

export const ID_MINI = /^[a-z0-9]{12}$/;
export const JETON_MINI = /^[A-Za-z0-9_-]{32}$/;
export const VILLE_MAX = 60;

/** Un rôle ouvert : d'où il vient. */
export type RoleOuvert = { le: string; par: "avis" | "ami" | "retour" | "achat" };
/** 📖 Un souvenir : une scène vécue. */
export type Souvenir = { id: string; le: string; lieu: string; phrase: string; role: RoleMini };
export type Carnet = {
  version: 1;
  id: string;
  cree: string;
  prenom: string;
  /** En chiffres avec l'indicatif, ou vide. */
  tel: string;
  /** La ville donnée à l'inscription : c'est elle, partout, dans « les commerçants de… ». */
  ville: string;
  role: RoleMini;
  roles: Partial<Record<RoleMini, RoleOuvert>>;
  /** « Tu veux bien jouer pour d'autres commerçants de ta ville ? » (à partir de 18 ans) ; `null` : pas encore répondu. */
  figurant: { oui: boolean; le: string } | null;
  /** Les pros chez qui il a laissé un avis, le premier d'abord (`avis` : pour tout effacer). */
  commerces: { site: string; nom: string; avis: string; le: string }[];
  souvenirs: Souvenir[];
};

export const villeValide = (v: unknown) =>
  court(v, VILLE_MAX)
    .replace(/[^\p{L}\p{M}' ’.-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
export const prenomMini = prenomAvis;

/** « chez Kilian » (« Chez Kilian »), « chez Le Fournil ». */
export const chezQui = (commerce: string) => `chez ${commerce.replace(/^chez\s+/i, "")}`;
/** « d'Aurélia », « de Kilian ». */
export const deQui = (nom: string) => (/^[aeiouyhâàäéèêëîïôöûüœ]/i.test(nom) ? `d’${nom}` : `de ${nom}`);

/** Ce que voit son téléphone (jamais les numéros des commerces ni l'avis : ils restent au serveur). */
export type CarnetPublic = {
  prenom: string;
  ville: string;
  role: RoleMini;
  roles: { cle: RoleMini; image: string; ratio: number }[];
  figurant: boolean | null;
  commerce: string;
  ne: string;
  souvenirs: (Souvenir & { photo?: string })[];
};
