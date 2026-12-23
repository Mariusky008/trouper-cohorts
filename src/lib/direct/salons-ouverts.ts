/**
 * 🛋️ LES SALONS OUVERTS — les lots D3 et D4 de Découvrir (`docs/univers/decouvrir.md`, sections 5, 6, 13 et 18).
 *
 * Une pièce par passion, ouverte à tous ceux qui l'aiment : on entre, sa figurine (dans son fauteuil) s'assoit sur une
 * place libre ; la télé du salon passe la sélection du jour du thème, à la même seconde pour tous ; on écrit (des
 * bulles), on réagit (😂 ❤️ 😮 😱 👏), on fait un geste à quelqu'un (👋 👏 😂).
 *
 * - **8 places par salon** ; plein, un deuxième s'ouvre (« Le salon du foot · 2 ») ; on entre toujours dans le plus
 *   rempli qui a une place. Présent : vu depuis moins de 2 min 30 (comme le duo).
 * - **Deux maisons de salons** : les adultes, et les 15-17 ans — **ils ne se croisent jamais**. Le salon des jeunes
 *   parents est réservé aux adultes.
 * - **Le prénom et la figurine seulement** : jamais la ville, le nom, ni la maison.
 * - **Ce qui est écrit passe la modération avant d'apparaître** (`refusDuMessage`) : ni lien, ni numéro, ni adresse, ni
 *   réseau social, ni question personnelle, ni gros mot, rien d'alcoolisé ; un message refusé ne part pas, et son
 *   auteur voit pourquoi.
 * - **Pas de vocal, pas de photo** dans un salon ouvert (le propriétaire, 17 novembre 2026).
 * - **La conversation est gardée 48 h** ; « 💬 » la relit.
 * - **« Signaler »** : trois personnes différentes en une heure, et la personne quitte les salons ouverts pour 24 h
 *   (l'administrateur le voit sur `/admin/humain/salons`). **« Ne plus voir »** : ses bulles disparaissent, partout.
 *
 * FICHIER PARTAGÉ (l'écran et le serveur).
 */
import { motInterdit } from "./mots-interdits";
import type { Ornements } from "./ornements";
import { parleDAlcool } from "./meme-surprise";
import { THEMES_DECOUVRIR, type IdTheme, type ThemeDecouvrir } from "./decouvrir";
import type { PieceDuo, Zone } from "./pieces-duo";
import type { ImageSalon } from "./salon";

export const PLACES_SALON = 8;
/** Présent : vu depuis moins de 2 min 30 (la présence du duo, `LA_MS`). */
export const PRESENCE_MS = 150_000;
/** Le téléphone redit qu'il est là toutes les 30 secondes (pas à chaque pouls : moins d'écritures). */
export const REDIRE_MS = 30_000;
/** La conversation d'un salon est gardée 48 heures. */
export const CONSERVE_MS = 48 * 3600_000;
export const TEXTE_SALON_MAX = 90;
/** Trois signalements de personnes différentes en une heure : 24 heures hors des salons ouverts. */
export const SIGNALEMENTS_SEUIL = 3;
export const SIGNALEMENTS_FENETRE_MS = 3600_000;
export const EXCLUSION_MS = 24 * 3600_000;

export type MaisonSalons = "adultes" | "jeunes";
export const maisonDe = (adulte: boolean | null): MaisonSalons | null => (adulte === true ? "adultes" : adulte === false ? "jeunes" : null);

/** Le nom de chaque salon, et le décor (une pièce du catalogue) qu'il préfère. */
export const SALONS: Record<IdTheme, { nom: string; decor: PieceDuo }> = {
  influ: { nom: "Le salon des influenceurs", decor: "chambre" },
  foot: { nom: "Le salon du sport", decor: "salon" },
  societe: { nom: "Le salon des vrais débats", decor: "cafe" },
  sciences: { nom: "Le salon des sciences", decor: "cafe" },
  livres: { nom: "Le salon des livres", decor: "cafe" },
  series: { nom: "Le salon des séries", decor: "salon" },
  musique: { nom: "Le salon de la musique", decor: "chambre-musicale" },
  jeux: { nom: "Le salon des jeux vidéo", decor: "chambre" },
  tele: { nom: "Le salon de la télé-réalité", decor: "salon" },
  humour: { nom: "Le salon de l’humour", decor: "cafe" },
  cuisine: { nom: "Le salon de la cuisine", decor: "cuisine" },
  mode: { nom: "Le salon de la mode", decor: "newyork" },
  manga: { nom: "Le salon des mangas", decor: "chambre" },
  animaux: { nom: "Le salon des animaux", decor: "terrasse" },
  revisions: { nom: "Le salon des révisions", decor: "cafe" },
  parents: { nom: "Le salon des jeunes parents", decor: "salon" },
};

/** Les salons qu'il peut voir : sans le salon des jeunes parents chez les 15-17 ans. */
export const themesDesSalons = (maison: MaisonSalons): ThemeDecouvrir[] => THEMES_DECOUVRIR.filter((t) => !(t.adultes && maison !== "adultes"));

/** L'identifiant d'un salon : son thème et son numéro (« foot-2 »). */
export const idSalon = (theme: IdTheme, n: number) => `${theme}-${n}`;
export function salonDe(id: unknown): { theme: IdTheme; n: number } | null {
  const m = /^([a-z]+)-(\d{1,3})$/.exec(String(id ?? ""));
  if (!m) return null;
  const theme = THEMES_DECOUVRIR.find((t) => t.id === m[1])?.id;
  const n = Number(m[2]);
  return theme && n >= 1 ? { theme, n } : null;
}
/** « ⚽ Le salon du foot », « ⚽ Le salon du foot · 2 ». */
export function nomDuSalon(theme: IdTheme, n = 1): string {
  const t = THEMES_DECOUVRIR.find((x) => x.id === theme);
  return `${t?.e ?? "🛋️"} ${SALONS[theme].nom}${n > 1 ? ` · ${n}` : ""}`;
}

// ─── ce qu'on y fait ───
// (🎆 27 novembre 2026, les grands moments, `lib/direct/grands-moments.ts` : six émotions, chacune son grand moment ;
// 😠 et 😢 arrivent — les têtes de la colère et de la tristesse existent déjà ; 😮 « Oh ! » s'en va, 😱 la remplace)
export const REACTIONS_SALON = [
  { cle: "rire", e: "😂", nom: "Rire" },
  { cle: "coeur", e: "❤️", nom: "J’adore" },
  { cle: "surprise", e: "😱", nom: "Le choc" },
  { cle: "fache", e: "😠", nom: "La colère" },
  { cle: "triste", e: "😢", nom: "La tristesse" },
  { cle: "bravo", e: "👏", nom: "Bravo" },
  // (🤔 29 novembre 2026, le propriétaire : « ça nous fait réfléchir » — sa tête, son grand moment)
  { cle: "reflexion", e: "🤔", nom: "Ça me fait réfléchir" },
] as const;
export type CleReaction = (typeof REACTIONS_SALON)[number]["cle"];
export const GESTES_SALON = [
  { cle: "coucou", e: "👋", nom: "Coucou" },
  { cle: "bravo", e: "👏", nom: "Bravo" },
  { cle: "rire", e: "😂", nom: "Rire" },
] as const;
export type CleGeste = (typeof GESTES_SALON)[number]["cle"];
export const reactionDe = (x: unknown) => REACTIONS_SALON.find((r) => r.cle === x);
export const gesteDe = (x: unknown) => GESTES_SALON.find((g) => g.cle === x);

export const MOTIFS_SIGNALEMENT = ["Des insultes ou des moqueries", "Demande des choses personnelles", "Ce qu’on montre ou dit est choquant", "Autre chose"] as const;

/**
 * Quelqu'un dans le salon (`q` : son identifiant court, jamais son compte) ; (lot D5) ses passions, et la clé de sa
 * maison si elle est ouverte à tous (« 🏠 Voir sa maison »).
 */
/**
 * (✨ « Ma figurine », 25 novembre 2026) `tete` : sa tête du jour posée sur son corps sans sa tête (de 0 à 1 dans le cadre
 * du corps) — sinon sa figurine d'une seule image ; `pancarte` : la phrase qu'elle porte partout.
 */
export type PresentSalon = { q: string; prenom: string; figurine: ImageSalon | null; place: number; arrive: number; passions?: string[]; maison?: string; tete?: { src: string; corps: string; ratio: number; boite: Zone; /** 🗣️ sa tête la bouche ouverte (si elle est prête) : sa bouche suit son bonjour (`useBoucheDuBonjour`) */ parle?: string }; pancarte?: string; ornements?: Ornements; bonjour?: string;
  /** 👯 (l'entrée au salon, 26 novembre 2026) c'est un de MES proches — vu seulement par moi (le check à son entrée) */
  proche?: true;
  /** 💬 (les jeux du salon) la clé de notre conversation, s'il est mon proche (`/collection?parler=<clé>`) */
  cle?: string };

/**
 * 😴 (26 novembre 2026, demandé par le propriétaire) PARTI AVANT LA FIN : sa figurine s'endort à sa place. On voit où il
 * en était de la vidéo (`t`, en secondes) ; elle s'en va à la fin de la vidéo (`fin`, au plus une demi-heure), tout de
 * suite s'il entre dans un autre salon, ou si quelqu'un arrive et qu'il n'y a plus d'autre place.
 */
export type DormeurSalon = { q: string; prenom: string; figurine: ImageSalon | null; place: number; t: number; fin: number };
export const SOMMEIL_MIN_MS = 2 * 60_000;
export const SOMMEIL_MAX_MS = 30 * 60_000;
/** « 4:12 », « 1:02:05 » */
export const minuteVideo = (t: number): string => {
  const x = Math.max(0, Math.floor(t));
  const h = Math.floor(x / 3600);
  const m = Math.floor((x % 3600) / 60);
  const sec = String(x % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

// ─── 🛋️ D2 : la séance chez moi (ma pièce, ma télé, jusqu'à trois proches) ───
export const PLACES_SEANCE = 4;
export const INVITES_MAX = PLACES_SEANCE - 1;
/** Une invitation tient six heures. */
export const INVITATION_MS = 6 * 3600_000;
/** La télé de la séance : celle que l'hôte mène — la vidéo, l'heure où elle a commencé, sa pause (en secondes), `n`. */
export type TeleSeance = { video: VideoSalon; depart: number; pause?: number; n: number };
/** Où en est la vidéo de la séance à cet instant (en secondes). */
export const positionSeance = (t: TeleSeance, ms: number): number => Math.max(0, Math.min(t.video.duree || 1e6, t.pause ?? (ms - t.depart) / 1000));
/** 🙋 (lot F3) Un proche qui demande, depuis le fil, à rejoindre ma séance : sa clé, son prénom, sa figurine. */
export type DemandeRejoindre = { cle: string; prenom: string; figurine?: string };
/** 👋 (lot F3) Celui qui vient d'arriver : on peut lui faire signe d'un toucher pendant une minute et demie. */
export const SIGNE_MS = 90_000;
/** Une invitation reçue (« 🎬 Léa t'invite devant sa télé »). */
export type InvitationTele = {
  cle: string;
  prenom: string;
  le: number;
  /** 🎬 (« Regarder à deux ») la vidéo qu'il propose */
  titre?: string;
  /** 🎞️ (21 novembre 2026, « il garde sa vidéo ») la vidéo elle-même : l'invité la regarde depuis le début */
  video?: VideoSalon;
  /** 👥 (21 novembre 2026) le prénom de l'invité qui l'invite à la place libre, chez l'hôte (`prenom`) */
  par?: string;
};
/** 👯 (lot D5) une demande de proche reçue dans un salon ouvert. */
export type DemandeProche = { q: string; prenom: string; salon: string; le: number };
/** 🗄️ (lot D5) un moment de l'étagère d'un salon : un message aimé par trois personnes au moins. */
export type MomentSalon = { id: string; texte: string; prenom: string; le: number; n: number };
export const AIMES_POUR_ETAGERE = 3;
export const DEMANDES_PAR_JOUR = 10;
/** 🏠 (lot D5) « Mes salons » : les salons que je fréquente, en fanions dans ma pièce. */
export type MonSalon = { theme: IdTheme; e: string; nom: string };
/** Un message du salon : un texte (une bulle), une réaction, ou un geste à quelqu'un (`a`). */
export type MessageSalon = { id: string; de: string; prenom: string; le: number; sorte: "texte" | "reaction" | "geste"; texte?: string; cle?: string; a?: string;
  /** 🎆 (les grands moments, lot R2) une réaction touchée encore, vite : ×2, ×3 */
  n?: number;
  /** 📺 (27 novembre 2026) une réaction dans un salon ouvert : la vidéo et sa seconde (chacun sa vidéo, à son rythme) */
  ou?: { video: string; t: number } };
/** 🛋️ (maquette « Salon toujours rempli », validée le 27/11) ceux qui ont vu la vidéo avant moi, assis dans mon salon. */
export const SPECTATEURS_AVANT = {
  /** cinq fauteuils au plus (un reste toujours libre, pour inviter) */
  places: 5,
  /** les sept derniers jours */
  jours: 7,
  /** les fiches lues (les plus récentes) */
  lus: 40,
  /** réactions gardées par personne et par vidéo */
  reactions: 80,
} as const;
/** Un salon, sur l'accueil de Découvrir. */
export type CarteSalon = { theme: IdTheme; e: string; nom: string; presents: number; salons: number; mien: boolean; decor: { src: string; flou: string } | null; teles?: number };
/**
 * 🟢 LA VITRINE DE DÉCOUVRIR (21 novembre 2026, le propriétaire choisit la maquette B : « la vitrine en direct ») : le
 * salon où il se passe le plus de choses en ce moment — ce qui passe à sa télé, les figurines de ceux qui y sont ; sans
 * personne nulle part, le premier de ses salons, et ce qui y passe.
 */
export type VitrineSalon = { theme: IdTheme; e: string; nom: string; presents: number; video?: { id: string; titre: string }; figurines: string[] };
/** La télé du salon : la sélection du jour du thème, en boucle, à la même seconde pour tous. */
export type VideoSalon = { id: string; titre: string; chaine: string; duree: number; publiee?: string; vues?: number };
/** 🎞️ (maquette « Salon et réactions », validée le 27/11) ce qu'on montre sous la vidéo, comme YouTube */
export type InfosVideo = { id: string; titre: string; chaine?: string; publiee?: string; vues?: number };

/** « 812 vues », « 15 k vues », « 1,2 M de vues » (comme YouTube) — rien sans le vrai chiffre. */
export function vuesYouTube(n: number | undefined): string {
  if (n == null || !Number.isFinite(n) || n < 0) return "";
  const virgule = (x: number) => (x < 10 ? (Math.floor(x * 10) / 10).toString().replace(".", ",") : String(Math.floor(x)));
  if (n < 1000) return `${n} vue${n > 1 ? "s" : ""}`;
  if (n < 1_000_000) return `${virgule(n / 1000)} k vues`;
  if (n < 1_000_000_000) return `${virgule(n / 1_000_000)} M de vues`;
  return `${virgule(n / 1_000_000_000)} Md de vues`;
}

/** « il y a 10 j », « il y a 3 h », « hier » : depuis sa mise en ligne. */
export function depuisLaMiseEnLigne(iso: string | undefined, maintenant = Date.now()): string {
  const d = maintenant - Date.parse(iso ?? "");
  if (!Number.isFinite(d) || d < 0) return "";
  const h = Math.floor(d / 3_600_000);
  if (h < 1) return "à l’instant";
  if (h < 24) return `il y a ${h} h`;
  const j = Math.floor(h / 24);
  if (j === 1) return "hier";
  if (j < 31) return `il y a ${j} j`;
  const m = Math.floor(j / 30.4);
  return m < 12 ? `il y a ${m} mois` : `il y a ${Math.floor(m / 12)} an${m >= 24 ? "s" : ""}`;
}

/** La ligne sous le titre : « Chaîne · 15 k vues · il y a 10 j » (ce qu'on sait seulement). */
export const ligneInfosVideo = (v: InfosVideo, maintenant = Date.now()) => [v.chaine, vuesYouTube(v.vues), depuisLaMiseEnLigne(v.publiee, maintenant)].filter(Boolean).join(" · ");

// ─── 🛡️ la modération de ce qu'on écrit ───
const aPlat = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`]/g, "'");
const LIEN = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|fr|net|org|io|be|ch|ly|gg|me|tv|app|link|co)\b)/;
const COURRIEL = /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/;
const NUMERO = /(\d[\s.\-/]?){6,}/;
const RESEAU = /\b(insta(gram)?|snap(chat)?|sc|tiktok|tik tok|whats ?app|wsp|telegram|discord|facebook|fb|messenger|twitter|onlyfans|wa\.me|signal)\b|(^|\s)@[a-z0-9_.]{2,}/;
const PERSONNEL =
  /\b(quel age|t'?as quel|tu as quel|ton age|tu habites|t'?habites|ou tu habites|ou t'?habites|tu vis ou|t'?es d'?ou|tu es d'?ou|tu viens d'?ou|t'?es ou|tu es ou|ton adresse|ta ville|ton numero|ton num|ton tel|ton telephone|ton nom de famille|ton vrai nom|en prive|en mp|mp moi|dm moi|ecris moi en|photo de toi|envoie (moi )?(une |des )?photos?|montre (moi )?(ta|ton)|on se voit|on se rejoint|rendez[- ]vous|ton ecole|ton college|ton lycee)\b/;

/** 📵 Un lien, une adresse e-mail, un numéro ou un réseau social dans ce qu'il écrit (aussi pour l'album du petit ClikMe). */
export const joindreAilleurs = (texte: string): boolean => {
  const p = aPlat(texte);
  return [LIEN, COURRIEL, NUMERO, RESEAU].some((x) => x.test(p));
};
/** Ce qui l'empêche de partir (dit à son auteur), ou `null` : il part. */
export function refusDuMessage(texte: string): string | null {
  const t = texte.replace(/\s+/g, " ").trim();
  if (!t) return "il est vide";
  if ([...t].length > TEXTE_SALON_MAX) return `${TEXTE_SALON_MAX} signes au plus`;
  const p = aPlat(t);
  if (LIEN.test(p)) return "un lien ne part pas ici";
  if (COURRIEL.test(p)) return "une adresse ne part pas ici";
  if (NUMERO.test(p)) return "un numéro ne part pas ici";
  if (RESEAU.test(p)) return "un réseau social ne part pas ici";
  if (PERSONNEL.test(p)) return "on ne demande rien de personnel dans un salon";
  if (motInterdit(t)) return "ces mots ne passent pas";
  if (parleDAlcool(t)) return "rien d’alcoolisé ici";
  return null;
}

// ─── 📺 la télé du salon : la même seconde pour tous ───
/**
 * Où en est la télé du salon à cet instant : la sélection du jour en boucle, depuis minuit (heure de Paris) — tout le
 * monde calcule la même chose, sans rien se dire.
 */
export function positionTele(videos: readonly Pick<VideoSalon, "duree">[], ms: number): { i: number; t: number } | null {
  const durees = videos.map((v) => Math.max(1, Math.round(v.duree)));
  const total = durees.reduce((a, b) => a + b, 0);
  if (!total) return null;
  const depuisMinuit = Math.floor((ms - minuitDeParis(ms)) / 1000);
  let reste = ((depuisMinuit % total) + total) % total;
  for (let i = 0; i < durees.length; i++) {
    if (reste < durees[i]) return { i, t: reste };
    reste -= durees[i];
  }
  return { i: 0, t: 0 };
}
/** Minuit à Paris (ms), le jour de `ms`. */
function minuitDeParis(ms: number): number {
  const d = new Date(ms);
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(d));
  const m = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", minute: "2-digit" }).format(d));
  const s = d.getUTCSeconds();
  return ms - ((h * 60 + m) * 60 + s) * 1000 - d.getUTCMilliseconds();
}

/**
 * Les huit places d'un salon, sur la bande de la pièce (en fractions de la largeur visible, et de la hauteur de la
 * bande) : quatre au fond, plus petites, quatre devant — chacun dans son fauteuil.
 */
export const PLACES_DU_SALON: readonly { x: number; y: number; h: number }[] = [
  // (devant, du milieu vers les bords : les premiers arrivés au centre)
  { x: 0.375, y: 0.95, h: 0.37 },
  { x: 0.625, y: 0.95, h: 0.37 },
  { x: 0.125, y: 0.95, h: 0.37 },
  { x: 0.875, y: 0.95, h: 0.37 },
  // (au fond, plus petites — leur prénom reste au-dessus des têtes de devant)
  { x: 0.4, y: 0.585, h: 0.27 },
  { x: 0.6, y: 0.585, h: 0.27 },
  { x: 0.2, y: 0.585, h: 0.27 },
  { x: 0.8, y: 0.585, h: 0.27 },
]

export const PHRASES_SALONS = {
  titre: "Les salons ouverts",
  sousTitre: "par passion",
  chapo: "Tes passions d’abord. Tu entres, ton Mini-moi s’assoit, on parle.",
  chapoJeunes: "Les salons des 15-17 ans : tu n’y croises jamais d’adulte. ",
  autres: "Les autres salons",
  /** (la maquette B) la vitrine, puis deux rangées */
  direct: "En direct maintenant",
  tesPassions: "Tes passions",
  aDecouvrir: "À découvrir",
  personne: "Personne",
  icCourt: (n: number) => (n ? `${n} ici` : "Personne"),
  vitrineVide: "Personne pour l’instant : entre le premier",
  ici: (n: number) => (n ? `${n} ici` : "Personne pour l’instant"),
  entrer: "Entrer",
  slogan: "Regarde tes vidéos avec ceux que tu aimes, même quand ils sont loin.",
  age: "Avant d’entrer : as-tu 18 ans ou plus ? Les 15-17 ans ont leurs salons à eux.",
  adulte: "J’ai 18 ans ou plus",
  jeune: "J’ai entre 15 et 17 ans",
  sansFigurine: "Pour entrer, il te faut ton Mini-moi assis dans son fauteuil.",
  /** (27 novembre 2026) sa figurine était là tout à l'heure : le salon n'a pas répondu, ce n'est pas elle qui manque */
  panne: "Le salon ne répond pas pour l’instant. Ton Mini-moi t’attend : réessaie dans un instant.",
  reessayer: "Réessayer",
  bienvenue: "Tu t’assois. Ici, on ne voit que ton prénom et ton Mini-moi.",
  plein: (nom: string) => `Le premier ${nom} est complet : tu t’assois dans le suivant.`,
  regles: "Relu avant d’apparaître · ni vocal ni photo ici · on ne voit que ton prénom et ton Mini-moi",
  /** 📺 (27 novembre 2026) ma télé à mon rythme : pause, suivante, l'entracte entre deux vidéos */
  videoSuivante: "⏭ Vidéo suivante",
  lancerMaintenant: "⏭ Lancer maintenant",
  enPause: "⏸ En pause",
  cestFini: "C’est fini",
  aSuivre: (titre: string) => `À suivre : « ${titre} »`,
  dansN: (n: number) => `dans ${n} s`,
  enAttente: "Quand tu veux",
  allumer: "▶ Allumer la télé du salon",
  /** 🔊 (21 novembre 2026) la vidéo part toute seule, en silence : un toucher sur l'image met le son */
  son: "🔊 Touche pour le son",
  /** (en pause : l'hôte la lance d'un toucher ; chez ses proches, on attend) */
  lancer: "▶ Lancer la vidéo",
  attendLancer: (prenom: string) => `${prenom} va lancer la vidéo`,
  /** ➕ (21 novembre 2026, le lot B) une place libre de ma télé : mon carnet, ou un lien WhatsApp qui la réserve */
  placeLibre: "Une place libre : invite quelqu’un",
  whatsappPlace: "📲 Inviter par WhatsApp",
  whatsappPlaceDit: "Pour quelqu’un qui n’est pas encore sur ClikMe, ou pas encore ton proche : il s’assoit à la place libre, et vous devenez proches.",
  textePlace: (prenom: string) => `🎬 ${prenom ? `${prenom} t’invite` : "Je t’invite"} à regarder des vidéos avec moi sur ClikMe : une place t’attend devant ma télé 👉`,
  placePrise: (prenom: string) => `🎬 ${prenom} a pris ta place libre`,
  placePriseCorps: "Il est devant ta télé : viens regarder avec lui.",
  placePerimee: "Ce lien a déjà servi, ou il a plus de six heures : demande-en un autre.",
  aRegarde: "l’a vue",
  /** 🛋️ (« salon toujours rempli ») quand il l'a vue, sous sa figurine */
  ilYaVu: (ms: number) => (ms < 3600_000 ? `il y a ${Math.max(1, Math.round(ms / 60_000))} min` : ms < 86_400_000 ? `il y a ${Math.round(ms / 3600_000)} h` : ms < 2 * 86_400_000 ? "hier" : `il y a ${Math.floor(ms / 86_400_000)} j`),
  partiA: (t: number) => `😴 parti à ${minuteVideo(t)}`,
  pasDeTele: "La télé du salon s’allume avec la sélection du jour.",
  ecrire: "Écris au salon",
  refus: (r: string) => `🚫 Ce message ne part pas : ${r}.`,
  conversation: "💬 La conversation du salon",
  conversationChapo: "Tout ce qui s’est dit ces dernières 48 heures.",
  avant: "Avant ton arrivée",
  depuis: "Depuis que tu es là",
  rien: "Rien encore.",
  fiche: "Dans ce salon · prénom et Mini-moi seulement",
  nePlusVoir: "🙈 Ne plus voir",
  nePlusVu: (p: string) => `🙈 Tu ne verras plus les bulles de ${p}, nulle part`,
  signaler: "🚩 Signaler",
  signalerTitre: (p: string) => `Signaler ${p}`,
  signalerChapo: "Ça reste entre toi et ClikMe.",
  signale: "🚩 Merci, c’est signalé. Au troisième signalement en une heure, la personne quitte les salons ouverts pendant 24 h.",
  exclu: "Tu ne peux plus entrer dans les salons ouverts pour l’instant (des signalements). Reviens demain.",
  sortir: "‹",
  /** 🛋️ (« salon toujours rempli ») ceux qui sont là, et ceux qui l'ont vue avant */
  icEtAvant: (n: number, avant: number) => `${n} ici · ${avant} l’${avant > 1 ? "ont" : "a"} vue`,
  places: (n: number, total: number = PLACES_SALON) => `${n} ici · ${total - n > 0 ? `${total - n} place${total - n > 1 ? "s" : ""} libre${total - n > 1 ? "s" : ""}` : "complet"} · ${total} places`,
  indice: "Touche un Mini-moi : son prénom, un coucou, un bravo…",
  // 🎭 (section 27) seul dans un gradin
  reagis: "Réagis :",
  ouTouche: "ou touche un Mini-moi",
  // 🛋️ D2 : la séance chez moi
  chezMoi: "👥 Regarder avec mes proches",
  chez: (p: string) => `🏠 Chez ${p}`,
  inviter: "👥 Inviter",
  inviterTitre: "Inviter à regarder avec toi",
  inviterChapo: `Jusqu’à ${INVITES_MAX} proches.`,
  inviterEnvoyer: "Inviter",
  sansProches: "Pas encore de proches à inviter : ajoute-les depuis « Proches ».",
  invites: (n: number) => (n > 1 ? `Invitations envoyées à ${n} proches : chacun arrive en touchant « Venir »` : "Invitation envoyée : ton proche arrive en touchant « Venir »"),
  choisir: "📺 Choisir",
  choisirTitre: "Ta télé du jour",
  sansVideos: "Ta télé du jour est vide : choisis d’abord tes passions dans Découvrir.",
  seuls: "Invite tes proches : ils s’assoient à côté de toi.",
  aime: "❤️ Aimé",
  surEtagere: "🗄️ Aimé par 3 personnes : il monte sur l’étagère du salon !",
  dejaProches: "Vous êtes déjà proches 🙂",
  invitationsTitre: "🎬 On t’attend devant la télé",
  demandesTitre: "👯 On veut t’ajouter en proche",
  accepte: (p: string) => `🎉 ${p} et toi êtes proches : votre conversation est ouverte dans « Proches »`,
  invitation: (p: string) => `🎬 ${p} t’invite devant sa télé`,
  venir: "Venir",
  pasMaintenant: "Pas maintenant",
  // 🙋 (lot F3) un proche demande, depuis le fil, à rejoindre ma séance
  rejoindreDemande: (prenom: string) => `🙋 ${prenom} aimerait vous rejoindre`,
  faireEntrer: "Lui faire une place",
  entre: (prenom: string) => `Invitation envoyée à ${prenom} : sa place l’attend`,
  // 👋 (lot F3) faire signe, d'un toucher, à celui qui vient d'arriver
  faireSigne: (prenom: string) => `Faire signe à ${prenom}`,
  ecouterBonjour: (prenom: string) => `Écouter le bonjour de ${prenom}`,
  invite: (p: string) => `C’est ${p} qui mène la télé.`,
  // 🎞️ (21 novembre 2026, le propriétaire : « il garde sa vidéo ») l'invité garde la vidéo de son invitation
  tuGardes: (p: string) => `${p} regarde autre chose : tu gardes ta vidéo, à ton rythme.`,
  taVideo: (p: string) => `Ta vidéo, à ton rythme · ${p} regarde autre chose`,
  ensemble: (p: string) => `Vous regardez ensemble, en direct, avec ${p}.`,
  rejoindre: (p: string) => `👀 Rejoindre ${p}`,
  aussi: (p: string) => `👀 ${p} est sur ta vidéo · Regarder ensemble`,
  tuRejoins: (p: string) => `Ta vidéo est finie : tu rejoins ${p}.`,
  invitePause: "Ensemble : une pause, et elle s’arrête pour tout le monde.",
  // 👥 (21 novembre 2026, « l'invité invite ») une place libre chez un proche : j'y invite un de MES proches
  inviterChapoChez: (hote: string) => `Un de tes proches s’assoit à côté de toi, chez ${hote}. ${hote} est prévenu.`,
  whatsappPlaceDitChez: (hote: string) => `Pour quelqu’un qui n’est pas encore sur ClikMe : il s’assoit à côté de toi, chez ${hote}, et vous devenez proches (toi et lui).`,
  textePlaceChez: (par: string, hote: string) => `🎬 ${par || "Je"} t’invite à regarder des vidéos avec nous chez ${hote} sur ClikMe : une place t’attend 👉`,
  invitationPar: (par: string, hote: string) => `🎬 ${par} t’invite devant la télé de ${hote}`,
  invitePar: (par: string, n: number) => (n > 1 ? `👥 ${par} a invité ${n} proches devant ta télé` : `👥 ${par} a invité un proche devant ta télé`),
  inviteParCorps: "Ils arrivent à côté de vous : tu peux les ajouter en proches depuis leur fiche.",
  placePriseChez: (prenom: string, par: string) => `🎬 ${prenom} a pris une place devant ta télé (invité par ${par})`,
  placePriseChezCorps: "Touche son Mini-moi pour l’ajouter en proche.",
  ficheSeance: "Devant la télé · prénom et Mini-moi",
  // 📷 (21 novembre 2026, « tout pour tous ») la carte de la caméra, mot pour mot comme la maquette (`maquettes/decouvrir.html`)
  cameraTitre: "📷 Ton Mini-moi fait ta tête",
  cameraChapo: "Pendant la vidéo, ta caméra regarde ton visage. Ton téléphone reconnaît sur place un sourire, un rire, une surprise, une grimace, et ton Mini-moi les refait à côté de tes proches.",
  cameraPoints: ["🙈 Rien n’est filmé, rien n’est envoyé.", "📝 On ne garde que « rire à 0:21 ».", "🔴 Une pastille reste visible tant qu’elle marche ; un toucher l’arrête.", "👀 Si tes proches regardent en même temps, ton Mini-moi copie ta tête en direct."],
  cameraCitation: "« Ton téléphone voit que tu ris. Il ne garde que ça. »",
  cameraOui: "Je l’allume",
  cameraNon: "Pas maintenant",
  cameraAllumee: "📷 Allumée : ton Mini-moi fait ta tête",
  cameraEteinte: "📷 Éteinte : ta caméra ne regarde plus",
  pastille: "📷 Ton Mini-moi fait ta tête",
  enDirect: "en direct",
  vocalSalon: (t: string) => `🎙️ Un vocal à ${t} · dans « 💬 Ce qui s’est dit »`,
  pause: "❚❚ Pause",
  reprendre: "▶ Reprendre",
  suivante: "⏭ Suivante",
  pasInvite: "Cette séance est réservée à ceux qui y sont invités.",
  // 🗄️ D5 : l'étagère du salon, ajouter en proche
  etagere: "🗄️ L’étagère du salon",
  etagereChapo: `Les moments que ${AIMES_POUR_ETAGERE} personnes ou plus ont aimés, sans limite de temps. « 📌 Garder » : il va dans ta maison.`,
  etagereVide: "Rien encore : touche une bulle pour l’aimer ❤️",
  garder: "📌 Garder",
  garde: "📌 Gardé : il est chez toi",
  proche: "👯 Ajouter en proche",
  procheEnvoye: (p: string) => `👯 Demande envoyée : si ${p} t’ajoute aussi, votre conversation s’ouvre dans « Proches »`,
  procheFait: (p: string) => `🎉 ${p} et toi êtes proches : votre conversation est ouverte`,
  demandeProche: (p: string, salon: string) => `👯 ${p} (${salon}) veut t’ajouter en proche`,
  accepter: "Accepter",
  refuser: "Non merci",
  voirMaison: "🏠 Voir sa maison",
  // (💬 les jeux du salon, 26 novembre 2026 : entre proches seulement)
  luiEcrire: "💬 Lui écrire",
  maisonFermee: "🏠 Sa maison est fermée aux visites",
  sesPassions: "Ses passions",
  mesSalons: "Mes salons",
} as const;
