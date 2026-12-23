/**
 * 📒 L'ALBUM DE « MOI » (`docs/univers/album.md`, demandé par le propriétaire le 23 décembre 2026 ; maquette
 * https://claude.ai/artifact/AtEB8yaM65N1eZU5aFwqaP) : on lui pose une question, sa réponse devient un autocollant. Ici : la
 * forme, les questions que pose son Mini-moi, les autocollants, les niveaux. Le serveur : `mini-album-serveur.ts`.
 */
import type { Carnet } from "./mini-clikme";

/** Éteint jusqu'à l'essai du propriétaire (après AL3). `/m/<jeton>?album=1` l'allume pour un seul petit ClikMe. */
export const ALBUM_OUVERT = false;
export const albumAllume = (c: Pick<Carnet, "essaiAlbum">) => ALBUM_OUVERT || c.essaiAlbum === true;

// ─── les autocollants ────────────────────────────────────────────────────────────────────────────────────────────────────

/** Dessinés une fois (`public/mini/album/<clé>.svg`) : jamais d'image générée. `mots` : ceux qui le font choisir (sans accents, un début de mot). */
export const ICONES = [
  { cle: "naples", nom: "L’Italie", fond: "#28b3e8", mots: ["naples", "volcan", "rome", "italie", "sicile"] },
  { cle: "clown", nom: "Le clown", fond: "#ffd23f", mots: ["clown", "blague", "farce", "cirque", "deguis", "ridicule"] },
  { cle: "micro", nom: "La scène", fond: "#8b5cf6", mots: ["chant", "karaoke", "micro", "theatre", "mariage"] },
  { cle: "paris", nom: "Paris", fond: "#ff9a4d", mots: ["paris", "parisien", "eiffel"] },
  { cle: "pizza", nom: "À table", fond: "#27a862", mots: ["pizza", "pizzeria", "cuisin", "resto", "restaurant", "mange", "plat", "burger", "pates"] },
  { cle: "de", nom: "Le jeu", fond: "#4f46e5", mots: ["carte", "jeu", "jeux", "joue", "triche", "perdant", "poker", "console"] },
  { cle: "voiture", nom: "La route", fond: "#ffc2dd", mots: ["permis", "voiture", "conduire", "conduit", "moto", "scooter"] },
  { cle: "coeur", nom: "Le cœur", fond: "#8fdcff", mots: ["amour", "amoureu", "baiser", "embrass", "coeur", "rupture", "crush"] },
  { cle: "avion", nom: "Le voyage", fond: "#28b3e8", mots: ["avion", "voyag", "vacances", "aeroport", "etranger"] },
  { cle: "maison", nom: "Chez moi", fond: "#ffd23f", mots: ["maison", "famille", "parents", "mere", "maman", "papa", "pere", "frere", "soeur", "grand-mere", "mamie", "papi", "enfance", "quartier"] },
  { cle: "ballon", nom: "Le ballon", fond: "#8b5cf6", mots: ["foot", "ballon", "rugby", "basket", "but", "match"] },
  { cle: "livre", nom: "Le livre", fond: "#ff9a4d", mots: ["livre", "lire", "ecole", "college", "lycee", "bac", "prof", "etudes", "exam"] },
  { cle: "guitare", nom: "La musique", fond: "#27a862", mots: ["guitare", "musique", "piano", "groupe", "concert", "batterie", "rap"] },
  { cle: "chien", nom: "Le chien", fond: "#4f46e5", mots: ["chien", "chiot"] },
  { cle: "chat", nom: "Le chat", fond: "#ffc2dd", mots: ["chat", "chaton"] },
  { cle: "gateau", nom: "La fête", fond: "#8fdcff", mots: ["anniversaire", "gateau", "fete", "soiree", "noel", "bougie"] },
  { cle: "etoile", nom: "Le rêve", fond: "#28b3e8", mots: ["reve", "celebre", "star", "espere", "plus tard"] },
  { cle: "fantome", nom: "La peur", fond: "#ffd23f", mots: ["peur", "fantome", "cauchemar", "flippe", "araignee", "noir"] },
  { cle: "velo", nom: "Le vélo", fond: "#8b5cf6", mots: ["velo", "trottinette", "skate"] },
  { cle: "montagne", nom: "La montagne", fond: "#ff9a4d", mots: ["montagne", "ski", "rando", "camping", "neige"] },
  { cle: "vague", nom: "La mer", fond: "#27a862", mots: ["mer", "plage", "surf", "vague", "ocean", "bateau", "nager", "piscine"] },
  { cle: "coupe", nom: "La victoire", fond: "#4f46e5", mots: ["gagne", "victoire", "fier", "medaille", "champion", "reussi"] },
  { cle: "fusee", nom: "Le grand saut", fond: "#ffc2dd", mots: ["demenag", "travail", "boulot", "metier", "projet", "fusee"] },
  { cle: "bulle", nom: "Le secret", fond: "#8fdcff", mots: [] },
] as const;
export type Icone = (typeof ICONES)[number]["cle"];
export const estIcone = (v: unknown): v is Icone => ICONES.some((i) => i.cle === v);
export const icone = (cle: Icone) => ICONES.find((i) => i.cle === cle)!;
export const autocollant = (cle: Icone) => `/mini/album/${cle}.svg`;
/** Sur ces fonds-là, le nom de l'autocollant s'écrit en blanc. */
export const nomEnBlanc = (fond: string) => ["#8b5cf6", "#27a862", "#4f46e5"].includes(fond);

const aPlat = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe");
/** Celui qui va avec une histoire : le premier mot reconnu dans ce qu'il a écrit, sinon dans la question. */
export function iconeDe(texte: string, question = ""): Icone {
  for (const t of [texte, question]) {
    const p = aPlat(t);
    let [ou, trouve] = [Infinity, null as Icone | null];
    for (const i of ICONES)
      for (const m of i.mots) {
        // (un mot court doit être entier, au pluriel près : « mer » n'est pas « merci », « but » n'est pas « butin »)
        const x = p.search(new RegExp(`\\b${m}${m.length < 6 ? "s?\\b" : ""}`));
        if (x >= 0 && x < ou) [ou, trouve] = [x, i.cle];
      }
    if (trouve) return trouve;
  }
  return "bulle";
}

// ─── les questions que pose son Mini-moi ─────────────────────────────────────────────────────────────────────────────────

/** Il les pose lui-même, une à la fois, tant que personne n'a demandé. */
export const QUESTIONS_MINI = [
  { cle: "dou", texte: "Tu viens d’où, toi ?", dit: "On commence par le début ?", icone: "maison" },
  { cle: "honte", texte: "C’est quoi, ta pire honte ?", dit: "Allez, je le répète à personne.", icone: "clown" },
  { cle: "reve", texte: "C’est quoi, ton rêve ?", dit: "Même un rêve bizarre.", icone: "etoile" },
  { cle: "peur", texte: "Tu as peur de quoi ?", dit: "Moi ? De rien. Presque.", icone: "fantome" },
  { cle: "fier", texte: "De quoi tu es le plus fier ?", dit: "Vas-y, vante-toi.", icone: "coupe" },
  { cle: "enfant", texte: "Petit, tu voulais faire quoi ?", dit: "Astronaute ? Pompier ?", icone: "fusee" },
  { cle: "betise", texte: "Ta plus grosse bêtise ?", dit: "Il y a prescription.", icone: "de" },
  { cle: "plat", texte: "Tu pourrais manger quoi tous les jours ?", dit: "J’ai déjà faim.", icone: "pizza" },
  { cle: "voyage", texte: "Ton plus beau voyage ?", dit: "Je porte la valise.", icone: "avion" },
  { cle: "chanson", texte: "La chanson que tu connais par cœur ?", dit: "Même la honteuse.", icone: "guitare" },
  { cle: "amour", texte: "Ton premier coup de cœur ?", dit: "Je veux un prénom. Non, pas de prénom.", icone: "coeur" },
  { cle: "talent", texte: "Ton talent inutile ?", dit: "On en a tous un.", icone: "micro" },
] as const satisfies readonly { cle: string; texte: string; dit: string; icone: Icone }[];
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
  icone: Icone;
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
