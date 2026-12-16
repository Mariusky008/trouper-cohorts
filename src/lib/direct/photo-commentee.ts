/**
 * 📷 LA PHOTO COMMENTÉE (l'onglet Figurines refait ; `docs/univers/figurines-photo.md`, maquette validée par le
 * propriétaire le 16 décembre 2026 : https://claude.ai/artifact/GMLRHEjmWVJ8PsLpf31XYy).
 *
 * Ce fichier ne dépend de rien : les règles et les phrases communes au téléphone et au serveur
 * (`photo-commentee-serveur.ts`). Lot PC1 : publier une photo, sa figurine assise au bord bas qui dit une phrase (écrite
 * par la personne, ou proposée par l'IA qui lit la photo, sur un des cinq tons), et la retrouver dans le fil de ses proches.
 */

/** Les cinq tons (décidés le 16 décembre : une même figurine, plusieurs façons de parler ; pas de figurines en plus). */
export const TONS = ["piquant", "complice", "curieux", "convaincant", "soutien"] as const;
export type Ton = (typeof TONS)[number];
export const NOMS_TONS: Record<Ton, { e: string; nom: string; aide: string }> = {
  piquant: { e: "😏", nom: "Piquant", aide: "Taquiner, lancer une petite pique." },
  complice: { e: "😂", nom: "Complice", aide: "Faire rire, partager un délire, chambrer." },
  curieux: { e: "🤔", nom: "Curieux", aide: "Poser une question, rebondir." },
  convaincant: { e: "💪", nom: "Convaincant", aide: "Défendre son avis, argumenter." },
  soutien: { e: "🤗", nom: "Soutien", aide: "Encourager, réconforter, féliciter." },
};
export const tonValide = (v: unknown): Ton | null => (TONS.includes(v as Ton) ? (v as Ton) : null);

/** Ce que dit la figurine : 140 signes au plus (une bulle BD). */
export const PHRASE_MAX = 140;
/** Publications par personne et par jour. */
export const PUBLICATIONS_PAR_JOUR = 10;
/** Propositions de l'IA par personne et par jour (environ un dixième de centime chacune). */
export const PROPOSITIONS_PAR_JOUR = 30;
/** Le fil montre les photos des deux derniers jours. */
export const FIL_JOURS = 2;
/** Le rush de la figurine assise (un des six rushes du lieu, offerts avec les douze : assise sur un cube vert invisible). */
export const RUSH_ASSIS = "lieu-assis";
/** Dans ce rush (une image 9:16), le haut du cube, là où elle est assise, en part de la hauteur de l'image (mesuré sur les
 * rushes de Kilian et Élodie du 16 décembre). Le bord bas de la photo passe à cette hauteur : les jambes pendent devant. */
export const ASSISE_DANS_LE_RUSH = 0.72;

export const idPhotoValide = (v: unknown): string | null => (typeof v === "string" && /^[a-z0-9]{12}$/.test(v) ? v : null);

/** Une photo du fil, telle que le téléphone la reçoit. */
export type PhotoVue = {
  id: string;
  /** (sa propre photo) */
  moi: boolean;
  prenom: string;
  /** l'image de sa figurine (le rond, et la figurine debout si son rush assis n'est pas tourné) */
  figurine: string;
  photo: string;
  texte: string;
  ton: Ton | null;
  /** écrite par l'IA (proposée, puis choisie par la personne) */
  ia: boolean;
  /** son rush assis, s'il est tourné */
  assis: { video: string; debut?: number; fin?: number; vert?: true } | null;
  cree: string;
  /** (lot PC2) ceux qui sont venus s'asseoir à côté, les plus anciens d'abord : seulement ceux que je peux voir */
  commentaires: CommentaireVue[];
  /** (lot PC2) je peux venir m'asseoir à côté (la photo d'un proche) */
  peutCommenter: boolean;
};

/** (lot PC2) Un commentaire : une figurine venue s'asseoir à côté de l'auteur. */
export type CommentaireVue = {
  id: string;
  moi: boolean;
  prenom: string;
  figurine: string;
  texte: string;
  ton: Ton | null;
  ia: boolean;
  /** 🔒 privé : vu seulement de l'auteur de la photo et de celui qui l'a écrit */
  prive: boolean;
  /** (privé) le prénom de l'autre, pour la pastille « 🔒 Privé · X et toi » */
  avec: string;
  assis: { video: string; debut?: number; fin?: number; vert?: true } | null;
  cree: string;
  /** (lot PC3) la réponse de l'auteur de la photo à ce commentaire (ping-pong) */
  reponseA?: string;
};

/** Commentaires au plus sous une photo. */
export const COMMENTAIRES_MAX = 60;
export const idCommentaireValide = (v: unknown): string | null => (typeof v === "string" && /^[a-z0-9]{10}$/.test(v) ? v : null);

export const PHRASES_PHOTO_COMMENTEE = {
  choisir: "📷 Choisir une photo",
  prendre: "📸 Prendre une photo",
  ia: "✨ L'IA lit ma photo",
  ecrire: "✏️ J'écris",
  autre: "↻ une autre",
  publier: "Publier",
  publie: "✓ Publiée chez tes proches",
  rien: "Rien encore. Touche « ＋ Créer » et publie une photo : ta figurine s'assoit au bord et la commente.",
  plusAujourdhui: "Assez de photos pour aujourd'hui. Reviens demain.",
  rate: "Ta figurine n'a rien trouvé à dire. Réessaie, ou écris ta phrase.",
  photoPerdue: "La photo n'est plus là. Choisis-la à nouveau.",
  ecrisDabord: "Écris ce que dit ta figurine.",
  refusee: "Cette phrase ne peut pas partir.",
  // (lot PC2)
  asseoir: "🪑 M'asseoir à côté",
  public: "🌍 Public",
  publicAide: "Tous ceux qui voient la photo.",
  prive: "🔒 Privé",
  priveAide: (prenom: string) => `Seulement ${prenom || "l'auteur"} et toi.`,
  commenter: "M'asseoir",
  commente: "✓ Ta figurine s'est assise",
  pastillePrive: (prenom: string) => `🔒 Privé · ${prenom} et toi`,
  plein: "Il n'y a plus de place sous cette photo.",
  // (lot PC3)
  suivant: "Suivant ›",
  precedent: "‹",
  toutLire: "≡ Tout lire",
  repondre: "↩︎ Répondre",
  repondreA: (prenom: string) => `Répondre à ${prenom}`,
  repondu: "✓ Ta figurine a répondu",
  personne: "Personne ne s'est encore assis à côté.",
} as const;
