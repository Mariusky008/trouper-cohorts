/**
 * 🎨 LES MINI-MOI QU'ON CRÉE (`docs/univers/onglet-mini-moi.md`, maquette https://claude.ai/artifact/Fcgf12Cu5fMvdfEuhy6ypG, validée par le
 * propriétaire le 28 décembre 2026) : pour 40 crédits (10 €), chacun invente un Mini-moi et le geste que lui seul sait faire. Il l'a tout de suite.
 * Ensuite il décide : pour lui, ou pour tout le monde. Les autres le prennent alors en émoticône, ou avec leur tête, et votent pour lui
 * au concours du mois. Ici : la forme. Le serveur : `mini-crees-serveur.ts`, `mini-creation-achat-serveur.ts`, `mini-concours-serveur.ts`.
 */
import { deQui, type Carnet } from "./mini-clikme";
import { creditsDuFilm } from "./mini-film";

/** Ouvert à tout le monde (le propriétaire, 28 décembre 2026). `false` : ses seuls Mini-moi (`/m/<jeton>?gestes=1`), qui y créent sans payer. */
const MINIS_OUVERTS = true as boolean;
export const minisPourTous = () => MINIS_OUVERTS;
export const minisOuverts = (c: Pick<Carnet, "essaiGestes">) => minisPourTous() || Boolean(c.essaiGestes);

/** En crédits (0,25 € l'un ; `docs/univers/album.md` § 22 ter). Inventer le sien : une image et une vidéo aussi. L'émoticône est déjà filmée ; avec sa tête, il faut une image et une vidéo (≈ 0,15 $). */
export const PRIX_CREATION = 40;
export const PRIX_EMOTICONE = 1;
export const PRIX_AVEC_MA_TETE = 4;
/** Ce que rapporte un Mini-moi public : 1 crédit toutes les deux personnes ; et 40 crédits au gagnant du concours. */
export const PERSONNES_PAR_CREDIT = 2;
export const CREDITS_DU_GAGNANT = 40;
/** « 12 personnes le prennent : 1 film offert » (vrai tant qu'un film normal coûte ce prix-là). */
export const PERSONNES_POUR_UN_FILM = creditsDuFilm("normale") * PERSONNES_PAR_CREDIT;

/** Ce qu'il écrit : la place de tout décrire (le propriétaire, 29 décembre 2026 : « plus de place pour écrire ce qu'on veut »). */
export const QUI_MAX = 300;
export const GESTE_MAX = 300;
/** Ce qui s'affiche au catalogue et dans les conversations : au-delà, le moteur de texte en donne une version courte. */
export const NOM_MAX = 40;
export const GESTE_COURT_MAX = 90;
/** Pour qui ne sait pas quoi demander : à chaque toucher, la suivante. */
export const IDEES_QUI = ["Une star du rock, cheveux rouges en pétard, veste noire à paillettes et bottes en or", "Un chef pâtissier, toque trop grande, tablier rose et sabots blancs", "Une pirate de l’espace, tresses violettes, combinaison argentée et cache-œil", "Un roi de la galette, couronne dorée de travers, grande cape bleue"] as const;
/** « son bouton », ce qui s'écrit. */
export const IDEES_GESTE = [
  ["Il s’étire", "Son bras s’étire comme un élastique, attrape le message et le ramène"],
  ["Il danse", "Trois pas de danse, un tour sur lui-même, puis il salue"],
  ["Il se vante", "Il prend la pose, perd l’équilibre, et fait comme si de rien n’était"],
  ["Il fond", "Il goûte un gâteau et fond de bonheur jusqu’au sol"],
] as const;

/**
 * Par jour, pour toute l'appli : le compte Google s'arrête vers 40 à 50 vidéos (20 gestes et 15 films en prennent déjà 35). Au-delà, on
 * le dit AVANT de faire payer. Un Mini-moi déjà payé se tourne toujours.
 */
export const CREATIONS_PAR_JOUR = 8;
export const VERIFICATIONS_PAR_JOUR = 20;
/** 🧪 Le propriétaire en crée quelques-uns sans payer (≈ 0,15 $ chacun). */
export const CREATIONS_OFFERTES = 6;
/** Raté trois fois : on ne recommence plus, ses crédits lui sont rendus. */
export const PRISES_CREATION = 3;
/** Son visage part chez des gens qu'il ne connaît pas. */
export const AGE_POUR_PUBLIER = 18;

/** Ce qu'on veut dire en l'envoyant : les familles de « Chercher », et ce qui les fait reconnaître dans un geste (les premiers n'ont pas été classés). */
export const FAMILLES = {
  rire: { nom: "Rire", couleur: "#a8461a", mots: /\bri(?:t|re|gol)|éclate|chute|glisse|perd|tombe|grimace|chapeau/i },
  amour: { nom: "Dire je t’aime", couleur: "#a3123f", mots: /c(?:œ|oe)ur|bisou|embrass|câlin|amour|serre|rose\b|fleur/i },
  raler: { nom: "Râler", couleur: "#5a2a8c", mots: /boude|râle|pleur|larme|colère|gronde|snob|soupir|montre du doigt|croise les bras/i },
  feter: { nom: "Fêter", couleur: "#8a6100", mots: /fête|confetti|danse|applaudi|bravo|gâteau|galette|trompette|salue|saute/i },
  fatigue: { nom: "Trop fatigué", couleur: "#2f4a73", mots: /dort|endor|bâille|fatigu|café|lit\b|sieste|ronfle/i },
  surprise: { nom: "Quoi ?!", couleur: "#0d6a6a", mots: /surpr|choqu|n’en croit|n'en croit|sursaute|bouche bée|évanoui|yeux/i },
} as const;
export type Famille = keyof typeof FAMILLES;
export const LES_FAMILLES = Object.keys(FAMILLES) as Famille[];
export const estFamille = (x: unknown): x is Famille => typeof x === "string" && Object.hasOwn(FAMILLES, x);
/** Sa famille : celle donnée en le créant, sinon devinée à son geste ; rien de sûr : il fait rire. */
export const familleDe = (x: { famille?: string; geste: string }): Famille => (estFamille(x.famille) ? x.famille : (LES_FAMILLES.find((f) => f !== "rire" && FAMILLES[f].mots.test(x.geste)) ?? "rire"));

export type EtatCree = "tourne" | "pret" | "rate";
/** Le sien : `cree` (il l'a inventé), `pris` (en émoticône), `tete` (celui d'un autre, avec sa tête). Vide : pas à lui. */
export type AMoi = "cree" | "pris" | "tete" | "";
export type CreePublic = {
  id: string;
  nom: string;
  geste: string;
  /** le prénom de qui l'a inventé */
  par: string;
  image: string;
  clip: string;
  /** ✋ son geste attrape un message (`carte-attrapee.ts`) */
  attrape: boolean;
  famille: Famille;
  /** il est assis : la part de lui au-dessus de son siège */
  assise?: number;
  aMoi: AMoi;
  etat: EtatCree;
  /** 🎬 pendant qu'on le filme : la combientième prise (`image` : son costume, dès qu'il existe) */
  prise: number;
  public: boolean;
  /** il est au concours en cours ; c'est pour lui qu'il a voté */
  concourt: boolean;
  vote: boolean;
  /** ce geste existait déjà : il reste pour lui */
  double: string;
  /** (à son créateur) combien de personnes l'ont pris */
  personnes: number;
  /** il n'est jamais sorti : ce qui lui a été rendu (vide : il n'avait rien payé) */
  rendu: "credits" | "euros" | "";
};
/** 🚫 Un personnage déjà pris : `mots` (les siens) sont ce qui bloque ; `qui`, `geste` : une idée à lui, sans ce qui bloque. */
export type IdeeRefusee = { pourquoi: string; mots: string[]; qui: string; geste: string };
/** 💬 Dans une conversation. `prenable` : celui qui le reçoit peut le prendre aussi. */
export type EmoticonePublique = { mini: string; nom: string; par: string; image: string; clip: string; attrape: boolean; prenable: boolean };
export type ConcoursPublic = { cle: string; mois: string; fin: string };
/** 🏆 Le dernier concours fini (`neuf` : il vient de finir), ses trois premiers, et les gagnants d'avant. */
export type ResultatPublic = { mois: string; neuf: boolean; votes: number; podium: { id: string; nom: string; par: string; image: string; votes: number }[] };
export type PalmaresPublic = { resultat: ResultatPublic | null; anciens: { mois: string; id: string; nom: string; par: string; image: string }[] };
export type CataloguePublic = {
  minis: CreePublic[];
  miens: CreePublic[];
  concours: ConcoursPublic;
  gagnant: { mois: string; nom: string; par: string; id: string } | null;
  credits: number;
  /** 📅 il peut s'abonner */
  abonnement: boolean;
  vente: boolean;
  offert: boolean;
  /** plus rien ne se tourne aujourd'hui */
  complet: boolean;
  publier: "oui" | "non" | "age";
};

// ─── le concours du mois ─────────────────────────────────────────────────────────────────────────────────────────────────

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** Le dernier jour pour voter. */
export const DERNIER_JOUR = 24;
const decaler = (annee: number, mois: number, n: number) => {
  const m = annee * 12 + mois - 1 + n;
  return { annee: Math.floor(m / 12), mois: (m % 12) + 1 };
};
/** « Concours d'avril, jusqu'au 24 mars » : dès le 25, celui de mai commence. `jour` : « 2027-03-12 ». */
export function concoursDu(jour: string): ConcoursPublic {
  const [a, m, j] = jour.split("-").map(Number);
  const vote = decaler(a, m, j <= DERNIER_JOUR ? 0 : 1);
  const pour = decaler(vote.annee, vote.mois, 1);
  return { cle: `${pour.annee}-${String(pour.mois).padStart(2, "0")}`, mois: deQui(MOIS[pour.mois - 1]), fin: `${DERNIER_JOUR} ${MOIS[vote.mois - 1]}` };
}
/** Celui d'avant : fini, il a son gagnant. */
export function concoursDAvant(cle: string): { cle: string; mois: string } {
  const [a, m] = cle.split("-").map(Number);
  const x = decaler(a, m, -1);
  return { cle: `${x.annee}-${String(x.mois).padStart(2, "0")}`, mois: deQui(MOIS[x.mois - 1]) };
}
/** Le tout premier concours. */
export const PREMIER_CONCOURS = "2027-02";
/** Le plus de votes gagne ; à égalité, le premier arrivé au concours. `votes` : l'identifiant voté, un par personne. */
export function lesPremiers(votes: readonly string[], enLice: readonly { id: string; publieLe: string }[]): { id: string; votes: number }[] {
  return enLice
    .map((x) => ({ ...x, votes: votes.filter((v) => v === x.id).length }))
    .filter((x) => x.votes)
    .sort((a, b) => b.votes - a.votes || a.publieLe.localeCompare(b.publieLe))
    .map(({ id, votes: n }) => ({ id, votes: n }));
}
