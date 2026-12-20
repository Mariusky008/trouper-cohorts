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
/** 🗂 (lot PC8) « Mes scènes » : on retrouve et on poursuit ses scènes pendant deux semaines. */
export const SCENES_JOURS = 14;
/** Le rush de la figurine assise (un des six rushes du lieu, offerts avec les douze : assise sur un cube vert invisible). */
export const RUSH_ASSIS = "lieu-assis";
/** Dans ce rush (une image 9:16), le haut du cube, là où elle est assise, en part de la hauteur de l'image (mesuré sur les
 * rushes de Kilian et Élodie du 16 décembre). Le bord bas de la photo passe à cette hauteur : les jambes pendent devant. */
export const ASSISE_DANS_LE_RUSH = 0.72;

/** (lot PC1b) Qui parle sur la photo : ma figurine, mon ange et mon démon (qui se parlent), ou ma figurine dans une attitude
 * (un de ses rushes de réaction). « Un ami » viendra avec PC7. Décidé le 16 décembre : pas de figurines en plus. */
export const QUI = ["moi", "ange-demon", "reaction"] as const;
export type Qui = (typeof QUI)[number];
export const quiValide = (v: unknown): Qui => (QUI.includes(v as Qui) ? (v as Qui) : "moi");

/** (lot PC1b) Les attitudes : ses rushes de réaction déjà tournés (debout, posés sur le bord). */
export const ATTITUDES = [
  { cle: "rit", e: "😂", nom: "Rit" },
  { cle: "larmes", e: "🤣", nom: "Pleure de rire" },
  { cle: "choc", e: "😱", nom: "Choqué" },
  { cle: "cache", e: "🙈", nom: "Se cache" },
  { cle: "malin", e: "😏", nom: "Fait le malin" },
  { cle: "hurle", e: "😫", nom: "Hurle" },
  { cle: "d34", e: "😤", nom: "S’énerve" },
  { cle: "debout", e: "🗣️", nom: "Parle debout" },
] as const;
export type CleAttitude = (typeof ATTITUDES)[number]["cle"];
export const attitudeValide = (v: unknown): CleAttitude | null => (ATTITUDES.some((a) => a.cle === v) ? (v as CleAttitude) : null);
/** Le rush « parle debout » sert aussi quand son rush assis n'est pas encore tourné. */
export const RUSH_DEBOUT = "debout";
/** Dans un rush debout (sa figurine sur deux tiers de la hauteur, centrée), là où sont ses pieds, en part de la hauteur. */
export const PIEDS_DANS_LE_RUSH = 0.84;

/** 😇😈 (20 décembre 2026, Marius : « les ailes de l'ange sont toujours coupées ») les rushes assis de l'Ange et du Démon
 * sont désormais tournés depuis une image où le personnage est rapetissé à cette part, autour de son assise
 * (`ASSISE_DANS_LE_RUSH`), sur le même vert : ses ailes ont la place de s'ouvrir sans sortir du cadre. À l'écran, le rush
 * est agrandi d'autant et déborde de sa place (`RushEnBoucle`) : le personnage garde sa taille, ses ailes en entier. */
export const MARGE_AILES = 0.72;
export const margeValide = (v: unknown): number | undefined => (typeof v === "number" && v >= 0.5 && v < 1 ? v : undefined);

export type Rush = { video: string; debut?: number; fin?: number; vert?: true; /** (😇😈 voir `MARGE_AILES`) */ marge?: number };
/** Ce qu'il faut pour montrer quelqu'un au bord d'une photo. */
export type Acteur = {
  /** son rush assis (« parle sur le siège »), s'il est tourné */
  assis: Rush | null;
  /** son rush « parle debout », s'il n'a pas encore de rush assis */
  debout: Rush | null;
  /** l'image de sa figurine, en dernier recours */
  figurine: string;
};

/** (lot PC13) Ta vraie voix : 1 à 5 secondes, sous-titrée (jamais de voix de synthèse). */
export const VOIX_MIN_S = 1;
export const VOIX_MAX_S = 5;
export const VOIX_MAX_OCTETS = 250_000;
export const FORMATS_VOIX_PHOTO = { "audio/mp4": "m4a", "audio/aac": "m4a", "audio/x-m4a": "m4a", "audio/webm": "webm", "audio/ogg": "ogg", "audio/mpeg": "mp3" } as const;
export const idVoixValide = (v: unknown): string | null => (typeof v === "string" && /^[a-z0-9]{10}\.(m4a|webm|ogg|mp3)$/.test(v) ? v : null);
/** Une voix telle que le téléphone la reçoit : son adresse (signée) et sa durée. */
export type VoixVue = { url: string; duree: number };
import type { Avis, Lieu } from "./bons-plans";
import type { Camp, QuestionVue } from "./double-verdict";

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
  /** (lot PC1b) son rush debout, si le rush assis n'est pas tourné */
  debout: Rush | null;
  /** (lot PC1b) qui parle ; avec l'ange et le démon, `texte` est l'ange et `texte2` le démon */
  qui: Qui;
  texte2: string;
  /** (lot PC1b) l'attitude choisie (son rush de réaction) */
  attitude: Rush | null;
  /** (lot PC13) sa vraie voix, si elle a parlé */
  voix: VoixVue | null;
  /** (lot PC1b) son ange et son démon assis (rushes « calme »), quand c'est eux qui parlent */
  angeDemon: { ange: Rush; demon: Rush } | null;
  cree: string;
  /** (lot PC2) ceux qui sont venus s'asseoir à côté, les plus anciens d'abord : seulement ceux que je peux voir */
  commentaires: CommentaireVue[];
  /** (lot PC2) je peux venir m'asseoir à côté (la photo d'un proche) */
  peutCommenter: boolean;
  /** 🔔 (lot F5) je suis la conversation sous cette photo (« Me prévenir ») */
  suivie?: boolean;
  /** (lot PC4) sans photo : la phrase (ou les deux choix) sur un fond ; `photo` est alors vide */
  sans: SansPhoto | null;
  /** 🎬 (lot PC5) un moment de 6 s d'une vidéo du jour à la place de la photo (la vidéo YouTube n'est jamais copiée) */
  extrait?: Extrait | null;
  /** 👯 (lot PC7) je suis l'ami que l'auteur veut mettre en scène, et il attend ma réponse (« jeu » : je peux encore répondre pour de vrai) */
  miseDemandee?: StatutMise;
  /** (lot PC12) la place gardée par l'auteur à un ami précis : vue seulement de l'auteur et de cet ami, tant qu'il ne
   * s'est pas assis et pendant 24 h */
  place: { prenom: string; pourMoi: boolean; jusqua: string } | null;
  /** 📍 (lot BP1, les bons plans) le lieu où la photo a été prise, s'il l'a dit, et « Tu y retournerais ? » */
  lieu?: Lieu | null;
  avis?: Avis | null;
  /** 😇😈 (lot DV1) un Double Verdict publié : le camp que l'auteur a choisi */
  verdict?: Camp | null;
  /** 🤔 (lot DV2) « Vous feriez quoi ? » : la question posée à quelques proches (vue d'eux et de l'auteur seulement) */
  question?: QuestionVue | null;
};

/** (lot PC12) Une place gardée dure 24 h. */
export const PLACE_HEURES = 24;
/** (lot PC12) Un proche à qui garder une place (sa clé de profil, jamais son identifiant). */
export type ProcheVu = {
  cle: string;
  prenom: string;
  figurine: string;
  /** 👯 (lot PC7) ce qu'il permet, pour moi : me mettre en scène avec son accord, sans demander, ou personne (âges différents compris) */
  scene?: RegleScene;
  /** (lot PC7) sa figurine assise, pour la montrer sur ma photo avant que la scène parte */
  assis?: Rush | null;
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
  /** (lot PC13) sa vraie voix */
  voix: VoixVue | null;
  /** ✊ (lot AM4) sa clé, quand je peux aller frapper à sa porte (pas encore mon proche, même tranche d'âge) */
  ajout?: string;
  /** (lot PC4) deux choix : le côté où il s'est assis (1 ou 2) */
  camp?: 1 | 2;
  /** 🤔 (lot DV2) le camp choisi en répondant à « Vous feriez quoi ? » */
  choix?: Camp;
  /** 👯 (lot PC7) l'ami mis en scène par l'auteur : « demande » (en attente de son accord, vu des deux seulement), « jeu » (la
   * phrase écrite par l'auteur, en pointillés), « vrai » (l'ami a répondu lui-même ; `original` : ce que l'auteur lui faisait dire) */
  mise?: { statut: StatutMise; par: string; original?: string };
  /** 📰 (lot F2, 19 décembre 2026) qui parle : son Ange, son Démon, ou une de ses attitudes (son rush à la place du Mini-moi
   * assis) ; sans : son Mini-moi */
  parle?: { qui: QuiParle; rush: Rush };
};

/** (lot F2) Qui répond : son Mini-moi (par défaut), son Ange, son Démon, ou une attitude tournée. */
export type QuiParle = "ange" | "demon" | "reaction";
export const quiParleValide = (v: unknown): QuiParle | null => (v === "ange" || v === "demon" || v === "reaction" ? v : null);

/** Commentaires au plus sous une photo. */
export const COMMENTAIRES_MAX = 60;
export const idCommentaireValide = (v: unknown): string | null => (typeof v === "string" && /^[a-z0-9]{10}$/.test(v) ? v : null);

export const PHRASES_PHOTO_COMMENTEE = {
  choisir: "📷 Choisir une photo",
  prendre: "📸 Prendre une photo",
  ia: "✨ L’IA lit ma photo",
  ecrire: "✏️ J’écris",
  autre: "↻ une autre",
  publier: "Publier",
  publie: "✓ Publiée chez tes proches",
  /** (🐞 l'audit du 18 décembre 2026 : sans proche, « chez tes proches » était faux) */
  publieSeul: "✓ Publiée. Invite tes proches à venir la voir",
  rien: "Rien encore. Touche « ＋ Créer » et publie une photo : ton Mini-moi s’assoit au bord et la commente.",
  plusAujourdhui: "Assez de photos pour aujourd’hui. Reviens demain.",
  rate: "Ton Mini-moi n’a rien trouvé à dire. Réessaie, ou écris ta phrase.",
  /** (🐞 l'audit du 18 décembre 2026, B9 : une panne de l'IA s'affichait « rien trouvé à dire ») */
  panneIa: "L’IA ne répond pas pour l’instant. Réessaie dans un moment, ou écris ta phrase.",
  photoPerdue: "La photo n’est plus là. Choisis-la à nouveau.",
  ecrisDabord: "Écris ce que dit ton Mini-moi.",
  refusee: "Cette phrase ne peut pas partir.",
  // (lot PC2)
  asseoir: "🪑 M’asseoir à côté",
  public: "🌍 Public",
  publicAide: "Tous ceux qui voient la photo.",
  prive: "🔒 Privé",
  priveAide: (prenom: string) => `Seulement ${prenom || "l’auteur"} et toi.`,
  commenter: "M’asseoir",
  commente: "✓ Ton Mini-moi s’est assis",
  pastillePrive: (prenom: string) => `🔒 Privé · ${prenom} et toi`,
  plein: "Il n’y a plus de place sous cette photo.",
  // (lot PC1b)
  quiParle: "Qui parle ?",
  quiMoi: "🙂 Moi",
  quiAngeDemon: "😇😈 Ange et Démon",
  quiReaction: "🎭 Une réaction",
  quiAmi: "👯 Le Mini-moi d’un ami",
  bientot: "bientôt",
  angeDemonPasFait: "Ton Ange et ton Démon ne sont pas encore faits.",
  /** (B16 : pendant leur fabrication, dans « ＋ Créer ») */
  angeDemonSePreparent: "Ton Ange et ton Démon se préparent",
  pasDAttitude: "Tes rushes de réaction ne sont pas encore tournés.",
  ange: "😇 L’ange",
  demon: "😈 Le démon",
  iaAngeDemon: "✨ Ils lisent ma photo",
  // (lot PC13)
  maVoix: "🎙 Ma voix",
  maVoixAide: "3 à 5 secondes. Seulement ta vraie voix : jamais de voix de synthèse.",
  enregistre: "● Ça enregistre",
  arreter: "■ Arrêter",
  refaire: "↻ Refaire",
  sansVoix: "✕ Sans ma voix",
  sousTitres: "Les sous-titres s’écrivent tout seuls, tu peux les corriger.",
  sousTitresRates: "Écris ce que tu as dit : la bulle sert de sous-titre.",
  microRefuse: "Le micro n’a pas pu s’allumer : autorise-le dans les réglages de ton téléphone.",
  tropCourt: "Garde le micro un peu plus longtemps.",
  // (lot PC3)
  suivant: "Suivant ›",
  // (lot PC14) pousser l'invité du rebord
  pousserAide: "Glisse son Mini-moi vers la droite : il salue et saute du rebord, le suivant s’assoit.",
  pousser: (qui: string) => `Pousser ${qui} du rebord`,
  attendent: (n: number) => (n > 1 ? `${n} attendent` : "1 attend"),
  precedent: "‹",
  toutLire: "≡ Tout lire",
  repondre: "↩︎ Répondre",
  repondreA: (prenom: string) => `Répondre à ${prenom}`,
  // (19 décembre 2026, le fil refait : la barre sous chaque post, l'aperçu, le champ « Réponds à X… »)
  repondreCourt: "Répondre",
  repondsA: (prenom: string) => `Réponds à ${prenom}…`,
  discussion: (n: number) => (n ? `Discussion · ${n}` : "Discussion"),
  partagerCourt: "Partager",
  garderCourt: "Une place",
  // (20 décembre 2026, Marius : « je n'ai pas le design requis sur ce post » : sur mon post, de quoi faire venir les autres)
  inviterCourt: "Inviter",
  inviterAria: "Inviter des proches à répondre",
  invitePourRepondre: "Invite tes proches à te répondre…",
  aToi: "À toi de répondre",
  sonAnge: (qui: string) => (qui === "Ton" ? "Ton Ange" : `L’Ange de ${qui}`),
  sonDemon: (qui: string) => (qui === "Ton" ? "Ton Démon" : `Le Démon de ${qui}`),
  faireParler: (qui: string) => `Lire ce que dit ${qui === "Toi" ? "ton Mini-moi" : qui}`,
  bullesCachees: "Touche la photo pour revoir les bulles",
  // (📰 lot F2 : qui répond)
  quiRepond: "Qui répond ?",
  quiMoiSeul: "Moi",
  quiAnge: "Mon Ange",
  quiDemon: "Mon Démon",
  reagir: "Réagir",
  angeDemonCourt: "Ange·Démon",
  voirDiscussion: (n: number) => (n > 1 ? `Voir la discussion · ${n} messages` : "Voir la discussion"),
  // (📰 lot F3, 19 décembre 2026 : lire par personne, les nouveaux messages)
  avecMoi: "Avec moi",
  tout: "Tout",
  nouveau: "Nouveau",
  repondreIci: "↩︎ Répondre",
  nouveaux: (n: number) => `${n} nouveau${n > 1 ? "x" : ""}`,
  bandeauNouveaux: (n: number) => `💬 ${n} nouveau${n > 1 ? "x" : ""} message${n > 1 ? "s" : ""} · Voir`,
  sInstalle: (prenom: string) => `${prenom} s’est installé`,
  discussionAvec: (prenom: string) => `Avec ${prenom}`,
  // (🔔 lot F5)
  mePrevenir: "🔔 Me prévenir",
  mePrevenirDit: "Un mot quand quelqu’un écrit ici",
  prevenu: "🔕 Ne plus me prévenir",
  repondu: "✓ Ton Mini-moi a répondu",
  personne: "Personne ne s’est encore assis à côté.",
  // (lot PC12)
  garder: "🪑 Garder une place",
  garderTitre: "Qui aurait la meilleure réplique ?",
  garderAide: "Une notification, ou ton lien WhatsApp, l’assoit directement à côté de toi. La place reste gardée 24 h ; les autres peuvent quand même venir.",
  garderEnvoyer: "🔔 Lui garder la place",
  garderWhatsApp: "WhatsApp",
  gardee: (prenom: string) => `Gardée pour ${prenom}`,
  teGarde: (prenom: string) => `🪑 ${prenom} te garde une place`,
  placeEnvoyee: (prenom: string) => `✓ ${prenom} a reçu ta place.`,
  placePerdue: "Cette place n’est plus là, ou cette photo n’est pas chez un de tes proches.",
  pasDeProches: "Ajoute d’abord un proche : la place se garde entre proches.",
  messageWhatsApp: (prenom: string, texte: string) => `Je te garde une place à côté de moi sur ma photo 🪑 Mon Mini-moi dit : « ${texte} » À toi de répondre${prenom ? `, ${prenom}` : ""} :`,
} as const;

/** (lot PC1b) La feuille « ＋ Créer » (maquette, écran 11) : ce qu'on peut lancer. `pret: false` = arrive avec un lot suivant. */
export const CHOIX_CREER = [
  { cle: "photo", e: "📷", nom: "Une photo", aide: "Ton Mini-moi s’assoit dessus et la commente", pret: true },
  { cle: "video-du-jour", e: "🎬", nom: "Commenter une vidéo du jour", aide: "Un moment de 6 s, ton Mini-moi assis dessous", pret: true },
  { cle: "video", e: "🎥", nom: "Une vidéo", aide: "Filme, ton Mini-moi joue dedans", pret: true },
  // 🚶 (lot AB2, maquette https://claude.ai/artifact/45hPi3HdkFF4hjTogpFuFh) le seul choix où elle marche au lieu de s'asseoir
  { cle: "balade", e: "🚶", nom: "Une balade", aide: "Filme en marchant : ton ange, ton démon ou toi marchez dedans", pret: true },
  { cle: "ange-demon", e: "😇😈", nom: "Ange et Démon", aide: "Ils se disputent ta photo", pret: true },
  // 📸 (lot DV1, les bons plans) un lieu, un plat, une vitrine : la scène de l'ange et du démon, et l'on tranche
  { cle: "verdict", e: "📸", nom: "Le Double Verdict", aide: "Un lieu, un plat : ils débattent, tu tranches", pret: true },
  { cle: "pensee", e: "💭", nom: "Une pensée", aide: "Sans photo : ta phrase devient l’image", pret: true },
  { cle: "question", e: "❓", nom: "Une question", aide: "Tes proches viennent répondre", pret: true },
  { cle: "deux-choix", e: "⚖️", nom: "Deux choix", aide: "Chacun s’assoit de son côté", pret: true },
  { cle: "ami", e: "👯", nom: "Avec un ami", aide: "Mettre en scène son Mini-moi", pret: false },
] as const;

/** (lot PC14) Ce que dit l'invité en sautant gentiment du rebord (une sortie gentille, jamais une éjection). */
export const AU_REVOIR = ["👋 À plus !", "👋 Je file !", "👋 Ciao !", "👋 Bisous !"] as const;
/** (lot PC14) La sortie dure ce temps-là (ms), puis le suivant s'assoit ; glisser de ce nombre de pixels suffit. */
export const SORTIE_MS = 700;
export const GLISSER_PX = 60;

/** (lot PC10) Messages au format photo : notre photo, nos deux figurines assises dessus (écrans 13 à 15). */
export type NotreDuo = {
  /** notre photo (adresse signée), ou rien : un fond en attendant qu'on la choisisse */
  photo: string | null;
  /** qui l'a changée (« moi » : moi) et quand */
  change: { prenom: string; moi: boolean; le: string; recent: boolean } | null;
  lui: Acteur;
  prenom: string;
  moi: Acteur;
  /** mes attitudes tournées (« 😂 Réagir ») */
  attitudes: { cle: string; rush: Rush }[];
  /** nos photos commentées, à prendre pour la conversation */
  choix: { id: string; url: string }[];
  /**
   * 👥 (lot PC9) nos rushes « parle de profil », s'ils sont tournés : au deuxième échange, chacun s'assoit au bout de la
   * photo, de profil, tourné vers l'autre (celui de droite joué en miroir). Sinon on reste côte à côte.
   */
  profil: { lui: Rush | null; moi: Rush | null };
  /** 🎨 (lot PC10c) notre fond, à la place de la photo (une famille et une variante), ou rien */
  fond: FondDuoChoisi | null;
  /** 📸 (lot PC10c) la photo vient de « Là où je suis » : prise par qui, il y a moins d'un jour */
  ici: { prenom: string; moi: boolean } | null;
  /** 🔓 (lot PC10c) 7 jours sur 7 : les fonds animés sont ouverts */
  bonus: boolean;
  /** 📌 (lot PC10c) nos souvenirs : les messages épinglés, et nos photos d'avant */
  souvenirs: Souvenirs;
};
// ─── 💬 (lot PC10c) LES PETITS BOUTS DE MESSAGES (écrans 14 et 15) ───
/** Les fonds d'une conversation : quatre familles, et l'animée au bonus de 7 jours sur 7. */
export const FONDS_DUO = ["degrade", "neon", "sombre", "textures"] as const;
export const FOND_BONUS = "anime" as const;
export type FondDuo = (typeof FONDS_DUO)[number] | typeof FOND_BONUS;
export type FondDuoChoisi = { fond: FondDuo; variante: number };
export function fondDuoValide(v: unknown, variante: unknown): FondDuoChoisi | null {
  const fond = [...FONDS_DUO, FOND_BONUS].find((f) => f === v);
  if (!fond) return null;
  return { fond, variante: Math.max(0, Math.min(19, Math.floor(Number(variante) || 0))) };
}
/** Le fond en CSS (les mêmes que « sans photo »). */
export const fondDuoCss = (f: FondDuoChoisi) => fondSansCss("pensee", f.fond, f.variante);
/** (nos souvenirs : trente épinglés, douze photos d'avant) */
export const SOUVENIRS_MAX = 30;
export const PHOTOS_D_AVANT_MAX = 12;
export type Souvenirs = {
  epingles: { id: string; texte: string; prenom: string; moi: boolean; le: string }[];
  photos: { id: string; url: string; prenom: string; moi: boolean; le: string }[];
};
/** Le bonus s'ouvre à 7 jours sur 7. */
export const BONUS_JOURS = 7;
/** 👥 (lot PC9) Le face à face commence au deuxième échange : au moins deux messages de chacun. */
export const FACE_A_FACE_MESSAGES = 2;
/** (lot PC10) « 😂 Réagir » : mon attitude, et la réaction qui part sur son dernier message. */
export const REAGIR: Record<string, string> = { rit: "mdr", larmes: "coeur", choc: "waouh", cache: "front", malin: "check", hurle: "waouh", d34: "applaudir", debout: "applaudir" };
/** (lot PC10) « 💌 Un geste » : cinq gestes du salon. */
export const GESTES_DUO = ["coucou", "bisou", "check", "calin", "cafe"] as const;
/** (lot PC10) Le nombre de jours, sur les sept derniers (heure de Paris), où vous vous êtes écrit tous les deux. */
export function joursSurSept(messages: { moi: boolean; le: string }[], maintenant = Date.now()): number {
  const jour = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));
  const semaine = new Set(Array.from({ length: 7 }, (_, k) => jour(maintenant - k * 86_400_000)));
  const moi = new Set<string>();
  const lui = new Set<string>();
  for (const m of messages) {
    const t = Date.parse(m.le);
    if (!Number.isFinite(t)) continue;
    const j = jour(t);
    if (semaine.has(j)) (m.moi ? moi : lui).add(j);
  }
  return [...moi].filter((j) => lui.has(j)).length;
}
export const PHRASES_DUO = {
  titre: (prenom: string) => `Ta conversation avec ${prenom}`,
  vosConversations: "Vos conversations",
  vosConversationsAide: "Chaque conversation, c’est vous deux assis sur une photo que vous avez choisie.",
  flamme: (n: number) => `🔥 ${n} jour${n > 1 ? "s" : ""} sur 7`,
  reagir: "😂 Réagir",
  geste: "💌 Un geste",
  voix: "🎙️ Ma voix",
  notrePhoto: "🖼️ Notre photo",
  toute: "≡ Toute la conversation",
  piece: "🏠 La pièce en 3D",
  ecrire: (prenom: string) => `Écris à ${prenom}…`,
  envoyer: "Envoyer",
  aChange: (prenom: string) => `${prenom} a changé votre photo`,
  sansPhoto: "Choisissez votre photo : vos deux Mini-moi s’assoient dessus.",
  photoTitre: (prenom: string) => `Votre photo, à ${prenom} et toi`,
  vosPhotos: "📷 Une de vos photos",
  vosPhotosAide: "Celles de vos photos commentées dans Mini-moi.",
  pasDePhotos: "Pas encore de photo commentée : prends-en une.",
  nouvelle: "📸 Une nouvelle photo",
  chacun: (prenom: string) => `Chacun peut la changer. ${prenom} verra que tu l’as changée.`,
  gesteParti: "Tu lui as envoyé un geste",
  reactionPartie: (nom: string) => `Ton Mini-moi : ${nom.toLowerCase()}`,
  pasDAttitude: "Tes attitudes ne sont pas encore tournées.",
  vide: (prenom: string) => `Dis quelque chose à ${prenom} : ton Mini-moi le dira sur votre photo.`,
  vocal: (d: number) => `🎙️ un vocal de 0:${String(Math.round(d)).padStart(2, "0")}`,
  photoMsg: "📷 une photo",
  videoMsg: "🎬 une vidéo",
  fichierMsg: "📎 un fichier",
  memeMsg: "🎭 un mème",
  ici: "📸 Là où je suis, maintenant",
  iciPris: (prenom: string) => `📸 Là où est ${prenom}, maintenant`,
  iciMoi: "📸 Là où tu es, maintenant",
  unFond: "🎨 Un fond",
  fondAuHasard: "Un fond au hasard",
  bonusTitre: "🔓 À 7 jours sur 7",
  bonusFerme: (n: number) => `Les fonds animés s’ouvrent quand vous vous écrivez 7 jours sur 7. Vous en êtes à ${n}.`,
  bonusOuvert: "Ouvert : les fonds animés sont à vous tant que ça dure.",
  souvenirs: "📌 Nos souvenirs",
  souvenirsTitre: (prenom: string) => `Vos souvenirs, à ${prenom} et toi`,
  epingles: "📌 Vos messages épinglés",
  epinglesVide: "Touche un message pour l’épingler : il restera ici.",
  photosDAvant: "🖼️ Vos photos d’avant",
  photosDAvantVide: "Quand vous changerez de photo, l’ancienne restera ici.",
  reprendre: "Reprendre cette photo",
  epingler: "📌 Épingler",
  desepingler: "Retirer de nos souvenirs",
  epingle: "📌 Épinglé dans vos souvenirs",
};

/** (lot PC11, écran 16) Ma maison au format photo : moi assis sur ma photo du moment, puis mes tuiles. */
export const PHRASES_MAISON = {
  titre: "Ma photo du moment",
  changer: "✏️ Ma photo du moment",
  sansPhoto: "Publie une photo dans Mini-moi : ton Mini-moi s’assoit dessus, ici.",
  scenes: "Mes scènes",
  scenesAide: "Mes photos et celles de mes proches, dans Mini-moi",
  attitudes: "Mes attitudes",
  attitudesAide: "Mes rushes, et les packs de la boutique",
  moments: "Mes moments forts",
  momentsAide: "Ce que j’ai gardé des vidéos du jour",
  duels: "Mes «\u00a0Qui a raison\u00a0?\u00a0»",
  duelsAide: "Mes duels en cours",
  souvenirs: "Nos souvenirs",
  angeDemon: "Mon Ange et mon Démon",
  angeDemonAide: "Les faire parler sur une photo",
  bientot: "Bientôt",
  // (🐞 audit B17 : Ma maison sur un seul écran)
  miniMoiDuJour: "Mon Mini-moi du jour",
  fermer: "Fermer",
  momentsVide: "Rien ici pour l’instant : tes moments forts des vidéos du jour se rangeront ici.",
  duelsVide: "Aucun « Qui a raison ? » en cours.",
  regleOuvrir: "Changer",
};

/**
 * (lot PC4, écran 6) SANS PHOTO : une pensée, une question ou deux choix. La phrase fait l'image, sur un fond qui change
 * (une famille, et des variantes au 🎲) ; sa figurine est assise au bord bas et dit sa phrase ; la place « 🪑 Entre ici »
 * attend un ami. La mise en scène automatique choisit le fond et l'attitude selon le genre (règles, pas de modèle).
 */
export const GENRES_SANS = [
  { cle: "pensee", e: "💭", nom: "Pensée", place: "Un ami vient réagir", auto: "calme", etiquette: "Rêverie au calme", attitude: "" },
  { cle: "question", e: "❓", nom: "Question", place: "Un ami vient répondre", auto: "decale", etiquette: "Ambiance décalée", attitude: "d34" },
  { cle: "deux-choix", e: "⚖️", nom: "Deux choix", place: "Un ami choisit son camp", auto: "duel", etiquette: "Duel", attitude: "malin" },
] as const;
export type GenreSans = (typeof GENRES_SANS)[number]["cle"];
export const genreSansValide = (v: unknown): GenreSans | null => GENRES_SANS.find((g) => g.cle === v)?.cle ?? null;
/** Les familles de fonds (« auto » : la mise en scène du genre). */
export const FONDS_SANS = [
  { cle: "auto", nom: "✨ Mise en scène auto" },
  { cle: "degrade", nom: "🌈 Dégradés" },
  { cle: "neon", nom: "💡 Néon" },
  { cle: "sombre", nom: "🖤 Sombre" },
  { cle: "textures", nom: "🧩 Textures" },
  { cle: "anime", nom: "〰️ Animé" },
] as const;
export type FondSans = (typeof FONDS_SANS)[number]["cle"];
export const fondSansValide = (v: unknown): FondSans => FONDS_SANS.find((f) => f.cle === v)?.cle ?? "auto";
const CSS_AUTO: Record<string, string> = {
  calme: "linear-gradient(170deg,#6b5bff 0%,#3a2a8a 45%,#140f2e 100%)",
  decale: "repeating-radial-gradient(circle at 20% 30%,rgba(255,255,255,.12) 0 4px,transparent 4px 22px),linear-gradient(200deg,#3de2a6 0%,#f5a23a 100%)",
  duel: "linear-gradient(90deg,#3a1240 0%,#120c09 50%,#0e2f3a 100%)",
};
const CSS_FONDS: Record<string, string> = {
  degrade: "linear-gradient(150deg,#ff8a3d 0%,#d9346b 50%,#3a1240 100%)",
  neon: "radial-gradient(80% 60% at 50% 40%,#2a0a3a 0%,#0b0614 100%)",
  sombre: "radial-gradient(120% 90% at 10% 0%,#3a2a20 0%,#120c09 60%),#120c09",
  textures: "repeating-linear-gradient(135deg,rgba(255,255,255,.07) 0 3px,transparent 3px 16px),repeating-linear-gradient(45deg,rgba(0,0,0,.12) 0 3px,transparent 3px 16px),linear-gradient(170deg,#2f6f7a,#173038)",
  anime: "linear-gradient(120deg,#ff2e9a,#f5a23a,#3de2a6,#6b5bff,#ff2e9a)",
};
/** Le fond en CSS, et sa variante (une rotation de teinte, 47° par variante). */
export function fondSansCss(genre: GenreSans, fond: FondSans, variante: number): { background: string; filter?: string } {
  const g = GENRES_SANS.find((x) => x.cle === genre) ?? GENRES_SANS[0];
  const background = fond === "auto" ? CSS_AUTO[g.auto] : CSS_FONDS[fond];
  const v = Math.max(0, Math.min(20, Math.floor(Number(variante) || 0)));
  return v ? { background, filter: `hue-rotate(${(v * 47) % 360}deg)` } : { background };
}
export type SansPhoto = { genre: GenreSans; phrase: string; a: string; b: string; fond: FondSans; variante: number };
/** Les deux choix : 40 signes chacun. */
export const CHOIX_MAX = 40;
export const PHRASES_SANS = {
  titre: "Sans photo",
  sousTitre: "Pas de photo ? Lance la conversation",
  phrase: "Ta phrase",
  phraseAide: (genre: GenreSans) => (genre === "question" ? "Ta question, en une ligne" : "Ce que tu penses, en une ligne"),
  choixA: "Premier choix",
  choixB: "Deuxième choix",
  vs: "VS",
  fond: "Le fond",
  variante: "🎲 Une autre variante",
  attitude: "Son attitude",
  assise: "🗣️ Assise",
  dit: "Ce que dit ton Mini-moi",
  entre: "Entre ici",
  publier: "Publier et ouvrir la place",
  sonCamp: "Ton camp",
  ecrisPhrase: "Écris ta phrase.",
  ecrisChoix: "Écris les deux choix.",
};

// ─── 🎬 (lot PC5) COMMENTER UNE VIDÉO DU JOUR (maquette, écran 12) ───
/** Le moment commenté : 6 secondes d'une vidéo du jour, qui tournent en boucle sous la figurine assise. */
export const EXTRAIT_S = 6;
export type Extrait = { youtube: string; titre: string; debut: number; duree: number; haut?: true };
/** Un moment reçu (de la personne ou d'une fiche) : l'identifiant YouTube, le titre, la seconde de départ ; sinon `null`. */
export function extraitValide(v: unknown): Extrait | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const youtube = typeof o.youtube === "string" && /^[\w-]{11}$/.test(o.youtube) ? o.youtube : "";
  const duree = Math.floor(Number(o.duree) || 0);
  const debut = Math.floor(Number(o.debut));
  if (!youtube || !(debut >= 0) || debut > 36_000 || (duree > 0 && debut > Math.max(0, duree - EXTRAIT_S))) return null;
  const titre = (typeof o.titre === "string" ? o.titre : "").replace(/\s+/g, " ").trim().slice(0, 90);
  return { youtube, titre, debut, duree: duree > 0 ? duree : 0, ...(o.haut === true ? { haut: true as const } : {}) };
}
/** « 1:38 » */
export const minuteSeconde = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
export const PHRASES_EXTRAIT = {
  titre: "Commenter une vidéo du jour",
  aucune: "Pas de vidéo du jour pour l’instant. Reviens un peu plus tard.",
  charge: "Les vidéos du jour arrivent…",
  moment: "Le moment que tu commentes",
  auPlus: `${EXTRAIT_S} s`,
  avant: "◀ 1 s",
  apres: "1 s ▶",
  revoir: "▶ Revoir le moment",
  aide: "Glisse sur la frise ou touche ◀ ▶ pour choisir le moment. Il tourne en boucle sous ton Mini-moi.",
  ia: "✨ L’IA regarde le moment",
  iaAngeDemon: "✨ Ils regardent le moment",
  regarde: "Ton Mini-moi regarde le moment…",
  regardent: "Ils regardent le moment…",
  son: "🔇 Touche pour le son",
  lienVideo: "▶ Voir la vidéo",
};

// ─── 👯 (lot PC7, maquette écran 7) L'AMI MIS EN SCÈNE ───
/** Qui peut me mettre en scène sur sa photo (réglage de chacun ; par défaut : avec mon accord à chaque fois). */
export const REGLES_SCENE = [
  { cle: "accord", nom: "Mes proches, avec mon accord à chaque fois" },
  { cle: "libre", nom: "Mes proches, sans me demander" },
  { cle: "personne", nom: "Personne" },
] as const;
export type RegleScene = (typeof REGLES_SCENE)[number]["cle"];
export const regleSceneValide = (v: unknown): RegleScene => (REGLES_SCENE.some((r) => r.cle === v) ? (v as RegleScene) : "accord");
/** Ce qui vaut vraiment entre deux personnes : 15-17 ans et adulte, jamais ; un 15-17 ans, toujours avec son accord. */
export function regleEntre(regle: RegleScene, auteurAdulte: boolean, amiAdulte: boolean): RegleScene {
  if (auteurAdulte !== amiAdulte || regle === "personne") return "personne";
  return amiAdulte ? regle : "accord";
}
export type StatutMise = "demande" | "jeu" | "vrai";
export const PHRASES_AMI = {
  choisir: "Quel ami ?",
  aucunProche: "Il te faut un proche (vous vous êtes ajoutés tous les deux) pour le mettre en scène.",
  nePeutPas: "ne veut pas",
  luiFaireDire: (prenom: string) => `Ce que tu fais dire à ${prenom}`,
  accord: (prenom: string) => `${prenom} reçoit ta demande : rien ne part sans son accord.`,
  libre: (prenom: string) => `${prenom} a dit oui d’avance : ta scène part tout de suite, en pointillés, et une notification lui part.`,
  ilLeFaitParler: (prenom: string) => `🎭 ${prenom} le fait parler`,
  pourDeVrai: (prenom: string) => `✓ ${prenom}, pour de vrai`,
  enAttente: (prenom: string) => `⏳ en attente de ${prenom}`,
  demandeTitre: (prenom: string) => `${prenom} invite ton Mini-moi sur sa photo`,
  accepter: "Accepter",
  aMaFacon: "Le dire à ma façon",
  refuser: "Refuser",
  rienNePart: "Rien ne part sans ton accord.",
  repondrePourDeVrai: "Répondre pour de vrai",
  maPhrase: "Ce que tu dis, toi",
  envoyer: "C’est moi qui le dis",
  regleTitre: "Qui peut me mettre en scène ?",
  regleJeunes: "15-17 ans : seulement entre 15-17 ans, toujours avec l’accord, jamais en public.",
  regleGardee: "C’est noté.",
  miseDe: (prenom: string) => `🎭 mise en scène de ${prenom}`,
};

// ─── 🗂 (lot PC8, maquette écran 8) MES SCÈNES ───
/** Une scène où ma figurine a parlé : la photo (toute sa carte), si c'est à moi de répondre, et la dernière phrase. */
export type SceneVue = { p: PhotoVue; aMoi: boolean; dernier: string };
export const FILTRES_SCENES = [
  { cle: "toutes", nom: "Toutes" },
  { cle: "a-moi", nom: "À toi de répondre" },
  { cle: "miennes", nom: "Mes publications" },
] as const;
export type FiltreScenes = (typeof FILTRES_SCENES)[number]["cle"];
export const PHRASES_SCENES = {
  onglet: "Mes scènes",
  fil: "Le fil",
  aMoi: "À toi de répondre",
  lu: "Lu",
  rencontre: "🤝 Rencontre",
  aucune: "Pas encore de scène. Publie une photo, ou va t’asseoir sur celle d’un proche : elle reste ici deux semaines.",
  aucuneFiltre: "Rien ici pour l’instant.",
  pied: "Chaque scène où ton Mini-moi a parlé reste ici. Tu la rouvres, tu réponds, et ça repart chez l’autre.",
  fermer: "Refermer",
};
