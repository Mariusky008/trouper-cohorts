/**
 * 👋 LA BIENVENUE EN DÉMO (l'audit UX du 28 novembre 2026, lot 2 ; `docs/audit-ux.md`, section 15 ; maquette validée le
 * 29 novembre : https://claude.ai/artifact/R67u7nGnvyLxxAi42EuXmB).
 *
 * Le propriétaire, le 29 novembre 2026 : « cette petite présentation doit être entièrement tournée vers une démo de
 * l'application, en montrant ce qu'on peut faire concrètement à partir du visionnage d'une vidéo (une vidéo marrante),
 * ensuite quelques interactions entre figurines, le clic sur une figurine pour montrer les interactions possibles avec
 * elle, et enfin l'envoi d'une réaction à un ami sur WhatsApp » ; « fais défiler le fil d'actu : deux ou trois vidéos,
 * swipe vers le bas, arrête-toi à la troisième et la démo commence » ; « sans voix » ; « famille, c'est groupe » ; les
 * figurines : la sienne, assise dans son fauteuil, et celles de l'essai du visage (ses amis sont d'accord).
 *
 * Une démo muette d'environ 37 s, jouée toute seule, un doigt qui montre chaque toucher, une phrase de Pablito par étape :
 *   1. Pablito dans son fauteuil (0 à 2,5 s) ;
 *   2. le fil : deux vidéos passent, la troisième, « Entrer » (2,5 à 7 s) ;
 *   3. la vidéo, à huit : au moment drôle, tout le gradin rit ou sursaute (7 à 14 s) ;
 *   4. entre figurines : un applaudissement, un cœur, des réponses (14 à 20 s) ;
 *   5. toucher une figurine : sa fiche, un coucou, sa réponse (20 à 28 s) ;
 *   6. envoyer à un ami : Pablito prend la scène, « Envoyer ta réaction », WhatsApp, l'ami répond (28 à 36 s) ;
 *   puis « À toi ! » et le bouton qui appelle. « Créer ma figurine » et « Passer » sont là dès la première seconde.
 *
 * Ce qui est montré est écrit d'avance (les mots, les gestes, la réponse de l'ami) : la démo ne se fait jamais passer pour
 * une vraie conversation. La vidéo est une vraie vidéo YouTube, lue sans le son (choisie par l'administrateur, sinon la
 * première vidéo animaux du jour).
 *
 * Ce fichier : ce que le téléphone reçoit, le minutage, les phrases. Le serveur : `bienvenue-demo-serveur.ts`.
 */
import type { ExpressionVisage } from "./visage-essai";
import type { IdTheme } from "./decouvrir";

/** Une figurine de la démo, telle que le téléphone la reçoit (des adresses publiques de la démo, jamais une photo). */
export type FigurineDemo = {
  id: string;
  prenom: string;
  /** la figurine du propriétaire (Pablito) */
  moi: boolean;
  ratio: number;
  corps: string;
  tete: string;
  /** la boîte de la tête dans le cadre du corps (fractions), et son pivot */
  boite: [number, number, number, number];
  pivot: [number, number];
  expressions: Partial<Record<ExpressionVisage, string>>;
  /** (🎬 4 décembre 2026, v6) le corps avec sa tête, d'un seul tenant : sans changer d'expression, plus de raccord au visage */
  corpsEntier: string;
};
/** Une vidéo du fil de la démo (sa vignette vient de YouTube). */
export type CarteDemo = { id: string; titre: string; theme: IdTheme };
/** La vidéo de la démo : où elle commence, et la seconde du moment drôle (depuis le début choisi). */
export type VideoDemo = { id: string; titre: string; debut: number; gag: number };
/**
 * (🎬 4 décembre 2026, v6) L'histoire : l'héroïne et celui qui n'est pas d'accord, trouvés par leur prénom dans l'essai du
 * visage (les phrases enregistrées de Pablito les nomment) ; sans eux, la démo se joue sans sa voix, avec les premières
 * figurines prêtes. `matin` : la photo du matin de l'héroïne (déposée par l'administrateur, avec son accord).
 */
export type HistoireDemo = { heroine: string; pote: string };
export type DemoBienvenue = { figurines: FigurineDemo[]; cartes: CarteDemo[]; video: VideoDemo | null; histoire?: HistoireDemo | null; matin?: string | null };

/** Les deux prénoms de l'histoire, tels que Pablito les dit (le propriétaire, le 4 décembre 2026). */
export const HISTOIRE_DEMO = { heroine: "Elodie", pote: "Fabiano" } as const;

export const DEMO_BIENVENUE = {
  /** sous ce nombre de figurines prêtes, la démo ne se joue pas (l'ancienne bienvenue la remplace) */
  figurinesMin: 3,
  /** le gradin : huit fauteuils au plus */
  fauteuils: 8,
  /** le moment drôle, si l'administrateur n'en a pas choisi : quelques secondes après l'entrée dans le salon */
  gagParDefaut: 6,
  /** la fin d'une vidéo choisie par l'administrateur : le début et le gag tiennent dans les dix premières minutes */
  secondesMax: 600,
} as const;

/**
 * Les étapes (leur début, en ms) : les points du haut, et les boutons pour revoir une étape.
 *
 * (🎬 4 décembre 2026, lot E7 de `docs/univers/suite.md`, refaite l'après-midi : maquette v6 validée,
 * https://claude.ai/artifact/L4SMKMEtkJ99xvfQqMWr6Y ; scénario https://claude.ai/artifact/DGADrtHprzyN9eyaCs9Dr9.
 * Le propriétaire trouvait la démo d'avant incompréhensible (un dessin de tête raté, la bulle du bas qu'on ne lit pas, pas
 * de transition, des décors qui ne ressemblent pas à l'appli) ; l'analyse d'un ami : raconter une histoire, pas une suite
 * de fonctions, et dire ce que ça apporte. Une seule histoire, « la journée d'Elodie », racontée par Pablito avec la voix
 * enregistrée du propriétaire, une seule phrase courte en haut, des écrans qui reprennent ceux de l'appli :
 *   1. sa vraie tête du matin, puis sa figurine ; 2. une vidéo la fait rire, elle plante sa réaction à la seconde et voit
 *   qui a ri avec elle ; 3. Fabiano n'a pas ri du tout (une scène drôle, deux lectures) ; 4. elle le défie, chacun défend
 *   son idée avec sa voix, les autres soutiennent l'un ou l'autre ; 5. leur échange devient un épisode, qu'elle partage ;
 *   6. il se range dans « ⭐ Mes moments forts », et « Et demain, ta figurine pourra te raconter… » (dit au futur : la
 *   figurine qui raconte n'existe pas encore). Le salon et le café ne sont pas dans la démo.)
 */
export const ETAPES_DEMO = [
  { cle: "matin", ms: 0 },
  { cle: "rire", ms: 8500 },
  { cle: "desaccord", ms: 16500 },
  { cle: "defi", ms: 25000 },
  { cle: "episode", ms: 34000 },
  { cle: "histoire", ms: 40500 },
] as const;
/** La fin : « À toi ! ». */
export const FIN_DEMO_MS = 49000;

/**
 * 🎙 La voix de Pablito (le propriétaire, enregistrée ; jamais une voix de synthèse) : une phrase par temps, et la fin.
 * `public/collection/pablito/demo-<n>.mp3`. Tant qu'un fichier manque, ce temps se joue sans voix. `voixPrete` dit
 * lesquels sont arrivés.
 */
export const VOIX_DEMO = ["demo-1", "demo-2", "demo-3", "demo-4", "demo-5", "demo-6", "demo-7"] as const;
export const VOIX_DEMO_PRETES: readonly string[] = VOIX_DEMO; // (🎙 arrivés le 4 décembre 2026 ; chaque temps dure le temps de sa phrase)

export const PHRASES_DEMO = {
  // (🔁 30 novembre 2026, le soir : revoir la démo depuis l'admin quand elle ne se charge pas — plus un écran vide)
  pasChargee: "La démo n’a pas pu se charger.",
  reessayer: "Réessayer",
  fermer: "Fermer",
  passer: "Passer",
  creer: "Créer ma figurine",
  creerTout: "Créer ma figurine tout de suite",
  deja: "J’ai déjà une figurine",
  revoir: "↻ Revoir",
  // (le départ : un toucher, pour que le son parte sur iPhone)
  depart: (heroine: string) => `Pablito te raconte la journée d’${heroine}.`,
  departSans: "Pablito te montre Clikme.",
  regarder: "▶ Regarder",
  regarderSon: "▶ Regarder (avec le son)",
  // (la phrase du haut, une par temps : elle suffit si le son est coupé)
  haut: [
    "Exprime-toi avec ta figurine.",
    "Montre ce qui t’a fait rire… et qui a ri avec toi.",
    "Et lui, il n’a pas ri du tout.",
    "Pas d’accord ? Confrontez vos figurines !",
    "Votre échange devient un épisode.",
    "Ta vie sociale devient une série.",
  ],
  hautFin: "À toi ! Crée ta figurine.",
  // (ce que dit Pablito : les mots de ses enregistrements, `VOIX_DEMO`)
  pablito: [
    "Voici Elodie, ce matin. Pas coiffée, pas réveillée… mais elle a des choses à dire. Ici, elle s’exprime avec sa figurine.",
    "Une vidéo la fait rire. Elle partage précisément le passage qui l’a fait rire… et découvre qui a ri avec elle.",
    "Pour elle, ce chat est un génie. Fabiano, lui, n’a pas ri du tout : il joue faux, c’est tout ! Intriguée, elle veut comprendre.",
    "Alors elle le défie. Chacun défend son idée, avec sa voix, et répond à l’autre. Et les autres peuvent réagir et soutenir l’un ou l’autre.",
    "Le soir, leur échange devient un épisode. Elle le garde… et elle le partage.",
    "Épisode après épisode, on découvre sa personnalité. Et demain, sa figurine pourra même lui raconter les histoires qu’elle a vécues ici.",
    "Ta vie sociale devient une série. À toi ! Crée ta figurine.",
  ],
  // (ce qui se voit dans les écrans : écrit d'avance, la démo ne se fait jamais passer pour une vraie conversation)
  heure: "7:02",
  creerApp: "＋ Créer",
  tout: "Tout",
  plusGrand: "⤢ Plus grand",
  laSalle: "🛋️ La salle",
  dansLaSalle: (l: string[]) => `${l.join(" et ")} sont dans la salle`,
  ecrire: "Dis un mot sur cette vidéo…",
  plantee: (t: string) => `🪧 Plantée à ${t}`,
  pancarteElle: "Ce chat est un génie",
  pancarteLui: "Il joue faux, c’est tout",
  aussi: (t: string) => `😂 à ${t} aussi`,
  question: "Ça t’a fait rire ?",
  campOui: "Ça m’a fait rire",
  campNon: "Pas drôle",
  rejoint: "✓ Ta figurine a rejoint sa tribune",
  quiARaison: "⚔️ Qui a raison ?",
  tourLui: "« Il tape au hasard sur les touches. Il joue faux, c’est tout. »",
  tourElle: "« Au hasard ? Il attend la fin de la mélodie pour taper ! »",
  maVoix: "🎙 Ma voix",
  passeChez: (qui: string, chez: string) => `🚶 ${qui} passe chez ${chez}`,
  coeur: (chez: string) => `❤️ à ${chez}`,
  emission: "Clikme · Qui a raison ?",
  vs: (a: string, b: string) => `${a} ⚔️ ${b}`,
  verdict: "21 h · le verdict",
  bascule: (qui: string) => `La salle a basculé chez ${qui}`,
  mentions: [
    ["😂", "Le plus drôle"],
    ["🎯", "Le plus convaincant"],
    ["🤝", "Le plus fair-play"],
  ] as const,
  et: (a: string, b: string) => `${a} et ${b}`,
  revoirEp: "↻ Revoir",
  scene: "⚔️ Revenir à la scène",
  partager: "↗ Partager",
  momentsForts: "⭐ Mes moments forts",
  momentsFortsSous: "Tes épisodes, rangés avec ceux qui les ont joués avec toi",
  nEpisodes: (n: number) => `${n} épisode${n > 1 ? "s" : ""}`,
  vousDeux: "🔒 vous deux",
  demain: "Et demain, ta figurine pourra te raconter les histoires que tu as vécues ici.",
  fin: "Ta vie sociale devient une série.",
} as const;

/** « 0:07 » */
export const minuteDemo = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
