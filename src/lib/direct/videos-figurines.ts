/**
 * 🎭 LE FIL DES FIGURINES — LES RÈGLES (cahier : `docs/univers/fil-figurines.md` ; maquette validée par le propriétaire le
 * 3 décembre 2026 : https://claude.ai/artifact/BTGsCDeC2vkmqMQToMQSHG).
 *
 * Une vidéo courte, filmée par quelqu'un, où l'on ne voit que sa figurine (le studio de `/essai-video` : sa caméra fait
 * bouger sa figurine, sa vraie voix), une minute au plus. Elle part dans l'onglet « Figurines » de Découvrir, pour sa
 * maison (les adultes entre eux, les 15-17 ans entre eux).
 *
 * FICHIER PARTAGÉ (navigateur et serveur) : aucun accès à la base ici, aucun import qui ne soit pas un type.
 */
import type { MaisonSalons } from "./salons-ouverts";
import type { ClePassage, QuiScene, RushScene, VoixScene } from "./scene-du-jour";

export const VIDEOS_FIGURINES = {
  /** La durée, en secondes, au plus (une demi-seconde de tolérance : l'arrondi des téléphones). */
  dureeMax: 60,
  /** En dessous, ce n'est pas une prise de parole (un appui par erreur). */
  dureeMin: 2,
  /** Ce qui arrive au serveur, au plus (une minute à 1,5 Mbit/s fait 11 Mo ; de la marge pour les téléphones). */
  max: 30 * 1024 * 1024,
  /** Le débit de l'enregistrement : léger, parce que chaque vidéo sera regardée (et téléchargée) par d'autres. */
  debit: 1_500_000,
  /** Les vidéos publiées par personne et par jour. */
  parJour: 5,
  /** Les images tirées de la vidéo pour la modération (au début, au milieu, à la fin). */
  images: 3,
  /** La vignette, en pixels (son grand côté), au plus. */
  vignette: 480,
  /** Ce que le fil montre, au plus (les plus récentes d'abord). */
  liste: 40,
  /** Les jours que le fil remonte : aujourd'hui et hier. */
  jours: 2,
  /** (lot F4) Dans le fil principal : une vidéo de figurine toutes les … vidéos du jour, */
  glisseeToutesLes: 3,
  /** … tant que l'onglet en a moins de tant (ensuite, l'onglet tient seul). */
  glisseesJusqua: 12,
  /** Les réponses en vidéo d'une conversation, au plus (lot F3). */
  reponsesMax: 20,
} as const;

/** « Trop longue ? » (une demi-seconde de tolérance) */
export const tropLongueFigurine = (secondes: number) => secondes > VIDEOS_FIGURINES.dureeMax + 0.5;

// ─── les sujets : quatre puces pour se lancer, chacune avec sa question du jour (écrites par nous, jamais par une IA) ───
export type IdSujet = "anecdote" | "avis" | "coup-de-gueule" | "ma-rue";
export const SUJETS_VIDEO: { id: IdSujet; titre: string; emoji: string; questions: string[] }[] = [
  {
    id: "anecdote",
    titre: "Une anecdote",
    emoji: "😅",
    questions: [
      "Ce qui t’est arrivé de plus bizarre cette semaine",
      "La fois où tu as eu le plus honte",
      "Le jour où tout est parti de travers",
      "Ce que tu n’as jamais osé raconter à personne ici",
      "La rencontre qui t’a fait rire",
      "Ton pire fou rire",
      "Le cadeau le plus raté que tu aies reçu",
    ],
  },
  {
    id: "avis",
    titre: "Un avis",
    emoji: "🤔",
    questions: [
      "Le truc que tout le monde adore et toi pas",
      "Ce que tu changerais tout de suite si tu pouvais",
      "La meilleure série du moment, d’après toi",
      "Ce qui est surcoté, et ce qui ne l’est pas assez",
      "Ton conseil à quelqu’un qui a 15 ans",
      "Ce que tu as compris trop tard",
      "Le plat que tu défendras toujours",
    ],
  },
  {
    id: "coup-de-gueule",
    titre: "Un coup de gueule",
    emoji: "😤",
    questions: [
      "Ce qui t’a énervé aujourd’hui",
      "Ce que les gens font et qui t’agace",
      "La règle que tu trouves absurde",
      "Ce qu’on devrait arrêter de dire",
      "Ce qui t’a déçu cette semaine",
      "Le truc qui ne marche jamais quand on en a besoin",
      "Ce que personne n’ose dire tout haut",
    ],
  },
  {
    id: "ma-rue",
    titre: "Ma rue",
    emoji: "📍",
    questions: [
      "Montre-nous où tu es, en 30 secondes",
      "Ton coin préféré, et pourquoi",
      "Ce qu’on voit de ta fenêtre",
      "Le chemin que tu fais tous les jours",
      "Ce qui a changé près de chez toi",
      "L’endroit où tu vas pour être tranquille",
      "Le commerce que tu ne laisserais fermer pour rien au monde",
    ],
  },
];
export const sujetValide = (x: unknown): IdSujet | null => (typeof x === "string" && SUJETS_VIDEO.some((s) => s.id === x) ? (x as IdSujet) : null);

/** La question du jour d'un sujet : la même pour tous ce jour-là (« 2026-12-03 » → une des questions, à tour de rôle). */
export function questionDuJour(sujet: IdSujet, jour: string): string {
  const s = SUJETS_VIDEO.find((x) => x.id === sujet) ?? SUJETS_VIDEO[0];
  const n = Math.floor(Date.parse(`${jour}T12:00:00Z`) / 86_400_000) || 0;
  return s.questions[((n % s.questions.length) + s.questions.length) % s.questions.length];
}

// ─── ce que le fil reçoit d'une vidéo ───
/**
 * 🎬 (lot P5, 11 décembre 2026) LES PASSAGES DANS UNE VIDÉO ＋ Créer : un ami (des deux côtés) choisit une seconde de la
 * vidéo, une action, ce que dit sa figurine (et sa vraie voix, 5 s) ; à cette seconde, sa figurine vivante (son rush vert,
 * détouré) apparaît 3 s par-dessus, la vidéo baisse le son. Sous la vidéo, le public de têtes (toucher = la vidéo saute à
 * sa seconde) ; l'auteur répond, sa figurine le dit à la fin de la vidéo. Rangés chez l'auteur :
 * `<h>/videos-passages/<id>/<ami>.json`.
 */
export type PassageVideoVue = { de: QuiScene; passage: ClePassage; seconde: number; le: string; dit?: string; voix?: VoixScene; rush?: RushScene; reponse?: string; moi?: true };
export type PassagesVideo = { passages: PassageVideoVue[]; /** les rushes verts de réponse de l'auteur */ reponses?: Record<string, RushScene>; /** il peut passer (ami des deux côtés, pas la sienne) */ peutPasser?: true };
/** (P5) Combien de temps la figurine d'un ami reste sur la vidéo. */
export const PASSAGE_VIDEO_S = 3;

export type VideoFigurine = {
  id: string;
  /** l'auteur : son prénom, sa clé de profil (pour sa fiche), sa tête */
  prenom: string;
  cle: string;
  tete?: string;
  url: string;
  vignette: string;
  duree: number;
  /** le sujet choisi et la question du jour, s'il en a choisi un */
  sujet?: IdSujet;
  question?: string;
  /** publiée le (en millisecondes) */
  le: number;
  /** c'est la mienne (je peux l'effacer) */
  moi?: true;
  /** ↩ (lot F3) les réponses en vidéo, à la suite, la plus ancienne d'abord (seulement sur la première d'une conversation) */
  reponses?: VideoFigurine[];
};
export type MaisonVideos = MaisonSalons;

/**
 * 🛋️ (lot F2b) LA SALLE D'UNE VIDÉO DE FIGURINE : la même que celle des vidéos du jour (réactions à la seconde, présence,
 * mots, pancartes, camps). La salle range tout sous un identifiant de onze caractères (celui des vidéos YouTube) : une
 * conversation de figurines y prend « f » et les dix premiers chiffres de sa première vidéo. Ses secondes courent sur toute
 * la conversation, les réponses à la suite (une réponse arrive au bout : les secondes d'avant ne bougent pas).
 */
export const idDeSalleFigurine = (id: string) => `f${id.replace(/-/g, "").slice(0, 10).toLowerCase()}`;
export const ID_SALLE_FIGURINE = /^f[0-9a-f]{10}$/;
/** Les morceaux de la conversation, à la suite : la première, puis ses réponses. */
export const morceauxDe = (v: VideoFigurine): VideoFigurine[] => [v, ...(v.reponses ?? [])];
export const dureeDeLaConversation = (v: VideoFigurine) => morceauxDe(v).reduce((n, x) => n + (Number(x.duree) || 0), 0);

export const PHRASES_VIDEOS_FIGURINES = {
  ferme: "Les vidéos de figurines ne sont pas encore ouvertes.",
  pasPrete: "Les vidéos de figurines arrivent bientôt.",
  assez: "Assez de vidéos pour aujourd’hui : reviens demain.",
  lourde: "Cette vidéo est trop lourde.",
  courte: "Trop court : parle au moins quelques secondes.",
  longue: `Une minute au plus.`,
  absente: "Ta vidéo n’est pas arrivée. Réessaie.",
  illisible: "Ce fichier n’est pas une vidéo.",
  format: "Ce format de vidéo n’est pas pris.",
  images: "Les images de ta vidéo ne sont pas arrivées. Réessaie.",
  refusee: "Cette vidéo ne peut pas partir.",
  injoignable: "La vidéo n’a pas pu être vérifiée. Réessaie dans un instant.",
  partie: "Ta vidéo n’est pas partie. Réessaie dans un instant.",
  age: "Dis-nous d’abord si tu as 18 ans.",
  repondreAbsente: "Cette vidéo n’est plus là.",
  repondreAssez: "Cette conversation est complète.",
  publiee: "Ta vidéo est publiée",
  publieeSuite: "Elle passe dans l’onglet Figurines de Découvrir, pour ta maison.",
} as const;
