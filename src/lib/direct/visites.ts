/**
 * 🚪 LES VISITES ET LES SOUVENIRS — chantier « Univers », lot 6 (`docs/univers/feuille-de-route.md`) : entrer dans
 * l'univers de quelqu'un, « frapper à la porte » (il est prévenu), lui laisser un souvenir (un objet choisi dans une
 * liste, un petit mot) qui n'apparaît chez lui que s'il l'accepte.
 *
 * QUI PEUT ENTRER (le propriétaire, le 12 novembre 2026 : « ça pourrait être sympa de voir les univers des autres » ; la
 * proposition retenue en lançant le lot) :
 *   · « tous » : son univers (le décor, sa figurine chez elle) est visible de qui a le lien ; il faut avoir déclaré une
 *     fois 18 ans ou plus (l'appli ne sait que « 15 ans ou plus ») ;
 *   · « proches » (par défaut) : ceux qu'il a ajoutés et qui l'ont ajouté ;
 *   · « moi » : personne.
 * SES CLÉS (ses propres phrases) ET LES SOUVENIRS restent toujours réservés à ses proches : un inconnu voit le lieu,
 * jamais ce qu'il a confié à Pablito, et ne peut rien y laisser.
 *
 * FICHIER PARTAGÉ (l'écran et le serveur).
 */
import type { CleUnivers } from "./univers-creation";
import type { Visibilite } from "./monde";
import type { VitrineObjet } from "./etagere";
import type { PieceVue } from "./pieces-vivantes";

/** Les souvenirs qu'on peut laisser : des objets posés par-dessus le décor (rien n'est regénéré). */
export const OBJETS_SOUVENIR = [
  { cle: "fleurs", emoji: "💐", nom: "Un bouquet" },
  { cle: "tasse", emoji: "☕", nom: "Une tasse de café" },
  { cle: "livre", emoji: "📚", nom: "Un livre" },
  { cle: "ballon", emoji: "🎈", nom: "Un ballon" },
  { cle: "biscuits", emoji: "🍪", nom: "Des biscuits" },
  { cle: "plante", emoji: "🪴", nom: "Une plante" },
  { cle: "bougie", emoji: "🕯️", nom: "Une bougie" },
  { cle: "ours", emoji: "🧸", nom: "Un ours en peluche" },
  { cle: "photo", emoji: "🖼️", nom: "Une photo de nous" },
  { cle: "coquillage", emoji: "🐚", nom: "Un coquillage" },
] as const;
export type ObjetSouvenir = (typeof OBJETS_SOUVENIR)[number]["cle"];
export const objetValide = (x: unknown): ObjetSouvenir | null => (OBJETS_SOUVENIR.some((o) => o.cle === x) ? (x as ObjetSouvenir) : null);
export const objetDe = (x: unknown) => OBJETS_SOUVENIR.find((o) => o.cle === x) ?? null;

/** Un petit mot, avec le souvenir : 80 caractères au plus. */
export const MOT_SOUVENIR_MAX = 80;
/** Les souvenirs d'un même visiteur qui attendent d'être acceptés, au plus (chez une même personne). */
export const SOUVENIRS_EN_ATTENTE_MAX = 3;
/** Les souvenirs posés chez lui, au plus (les plus anciens s'en vont). */
export const SOUVENIRS_POSES_MAX = 12;

export const VISIBILITES_DITES: Record<Visibilite, { titre: string; dit: string }> = {
  tous: { titre: "🌍 Tout le monde", dit: "Qui a le lien voit ton univers. Tes clés et les souvenirs restent pour tes proches." },
  proches: { titre: "👯 Mes proches", dit: "Seuls tes proches peuvent entrer, et te laisser un souvenir." },
  moi: { titre: "🔒 Moi seul", dit: "Personne n’entre chez toi." },
};

/**
 * Un souvenir, tel qu'on le voit : l'objet, le mot, de qui (son prénom), où il est posé (une fois accepté). À celui qui
 * le reçoit, en plus : la figurine de celui qui l'a laissé (`image`), sa clé (`cle` : lui parler) et si son univers lui
 * est ouvert (`univers` : lui rendre visite).
 */
export type SouvenirVu = { id: string; objet: ObjetSouvenir; mot?: string; de: string; le: string; x?: number; y?: number; image?: string; cle?: string; univers?: boolean; /** (un cadeau qui attend, pas encore découvert) */ nouveau?: true };

/** Ce que voit celui qui entre chez quelqu'un. */
export type VueVisite =
  | { etat: "ferme" | "reserve" | "absent"; prenom?: string }
  | {
      etat: "ouvert";
      prenom: string;
      proposition: string;
      decor: string;
      /** 🌟 son décor, vivant (une courte vidéo en boucle posée sur son milieu), s'il l'est */
      decorVivant?: string;
      /**
       * sa figurine, assise à sa place (la place de l'hôte) — à la même échelle que la conversation chez soi : 36 % de la
       * hauteur du décor, fois l'échelle de la place (le propriétaire, le 13 novembre : « les figurines ne sont pas
       * proportionnelles à l'univers »)
       */
      hote: { image: string; parle?: string; x: number; y: number; echelle: number };
      /** la place de l'invité, et la figurine du visiteur (s'il en a une) */
      invite: { x: number; y: number; echelle: number; image?: string; assise?: boolean };
      /** un proche : ses clés, les souvenirs posés, et il peut en laisser un */
      proche: boolean;
      cles: CleUnivers[];
      souvenirs: SouvenirVu[];
      peutLaisser: boolean;
      /** il a déjà frappé aujourd'hui */
      frappe: boolean;
      /** ses cadeaux qui attendent d'être ouverts, chez lui (un paquet à ses pieds) */
      mesCadeaux: number;
      /** c'est chez lui (il se voit comme le voient les autres) */
      chezSoi: boolean;
      /** 📚 (étagère, lot E4) les souvenirs qu'il a choisi de montrer à ses visiteurs */
      etagere: VitrineObjet[];
      /** 🎬 ses pièces, entières et vivantes (on glisse, on entre ; sa figurine y est assise) */
      pieces: PieceVue[];
    };

/**
 * Ce que voit celui qui reçoit : qui est passé (`nouveau` : depuis la dernière fois qu'il a regardé ; `cle` : lui rendre
 * visite), les souvenirs à ouvrir, ceux qui sont posés, qui peut entrer.
 */
export type Passage = {
  prenom: string;
  image?: string;
  cle?: string;
  le: string;
  nouveau?: boolean;
  /** c'est un proche (on peut lui parler) */
  proche?: boolean;
  /** son univers m'est ouvert (on peut lui rendre visite) */
  univers?: boolean;
  /** un inconnu dont j'ai ignoré la demande (il ne revient plus en « demande » dans « Chez moi ») */
  ignore?: boolean;
};
export type MesVisites = {
  /** (🧭 « passions » : sa maison du catalogue, le lot F2 du fil) */
  visibilite: Visibilite | "passions";
  adulte: boolean;
  cle: string;
  passes: Passage[];
  enAttente: SouvenirVu[];
  poses: SouvenirVu[];
};

/** 🏡 Un univers ouvert à tous, dans « Découvrir » (lot 7) : sa clé, son prénom, son image (sa figurine chez elle). */
export type UniversPublic = { cle: string; prenom: string; image: string };

/** Un petit mot propre : une ligne, sans caractères de contrôle ni chevrons, `MOT_SOUVENIR_MAX` au plus. */
export const motDeSouvenir = (x: unknown): string =>
  String(x ?? "")
    .replace(/[\u0000-\u001f\u007f<>{}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MOT_SOUVENIR_MAX);
