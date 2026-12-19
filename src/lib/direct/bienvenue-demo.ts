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
/*
 * (🎬 v7, 4 décembre 2026, le soir : dix temps, calés sur la durée des voix de Pablito, plus 1 à 2 s pour respirer —
 * 1 = 8,5 s, 2 = 8,9 s, le salon = 6,5 s, 3 = 9,6 s (l'écran dure 11,6 s), 4 = 9,2 s, 5 = 8,8 s, 6 = 9 s, 7 = 9,1 s,
 * 8 = 9,6 s, « En vrai » = 10,3 s, puis la fin (9 = 5,4 s). Deux temps de plus : « elle prend place dans le salon »,
 * entre les passions et la vidéo, et le grand final « En vrai », avant l'invitation. `docs/univers/suite.md`, 4.6.
 * Après le premier enregistrement, le propriétaire : « entre les scènes c'est trop long, ça manque de rythme » — chaque
 * temps suit sa voix, une demi-seconde après la fin de sa phrase (1 min 37 en tout au lieu de 1 min 46).)
 */
export const ETAPES_DEMO = [
  { cle: "matin", ms: 0 },
  { cle: "passions", ms: 9100 },
  { cle: "salon", ms: 18500 },
  { cle: "rire", ms: 25400 },
  { cle: "desaccord", ms: 35700 },
  { cle: "defi", ms: 45400 },
  { cle: "episode", ms: 54700 },
  { cle: "histoire", ms: 64200 },
  { cle: "video", ms: 73800 },
  { cle: "vrai", ms: 84000 },
] as const;
/** La fin : « À toi ! ». */
export const FIN_DEMO_MS = 97000;

/**
 * 🎙 La voix de Pablito : une phrase par temps, et la fin (`public/collection/pablito/demo-<n>.mp3`). Des fichiers fournis
 * par le propriétaire ; depuis le 4 décembre 2026 (sa décision), une voix ElevenLabs qu'il fabrique lui-même est permise
 * ici (voir `CLAUDE.md`). Tant qu'un fichier manque, ce temps se joue sans voix.
 *
 * (🎬 v7, 4 décembre 2026, l'après-midi : la maquette animée https://claude.ai/artifact/TJYfGQHgpymBh2VvV2rzx9 ; le
 * propriétaire trouvait chaque écran « statique », « une scène morte ». Chaque écran bouge pour une vraie raison : la salle
 * assise sous la vidéo, celle qui réagit grandit et les autres réagissent à sa réaction ; les deux avis en grand ; le face
 * à face où celui qui parle s'avance ; la couverture de l'épisode et ses amis qui tranchent sans compte ; la bibliothèque ;
 * et deux temps de plus : ses passions, et sa figurine en vidéo. Voir `docs/univers/suite.md`, section 4.6.)
 */
export const VOIX_DEMO = ["demo-1", "demo-2", "demo-salon", "demo-3", "demo-4", "demo-5", "demo-6", "demo-7", "demo-8", "demo-vrai", "demo-9"] as const;
export const VOIX_DEMO_PRETES: readonly string[] = VOIX_DEMO;

export const PHRASES_DEMO = {
  // (🔁 30 novembre 2026, le soir : revoir la démo depuis l'admin quand elle ne se charge pas — plus un écran vide)
  pasChargee: "La démo n’a pas pu se charger.",
  reessayer: "Réessayer",
  fermer: "Fermer",
  passer: "Passer",
  creer: "Créer mon Mini-moi",
  creerTout: "Créer mon Mini-moi tout de suite",
  deja: "J’ai déjà un Mini-moi",
  revoir: "↻ Revoir",
  // (le départ : un toucher, pour que le son parte sur iPhone)
  depart: (heroine: string) => `Pablito te raconte la journée d’${heroine}.`,
  departSans: "Pablito te montre Clikme.",
  regarder: "▶ Regarder",
  regarderSon: "▶ Regarder (avec le son)",
  // (la phrase du haut, une par temps : elle suffit si le son est coupé)
  haut: [
    "Exprime-toi avec ton Mini-moi.",
    "Regarde ce qui te passionne.",
    "Prends place dans le salon de la vidéo.",
    "Montre ce qui t’a fait rire… et qui a ri avec toi.",
    "Et lui, il n’a pas ri du tout.",
    "Pas d’accord ? Confrontez vos Mini-moi !",
    "Votre échange devient un épisode. Tes amis tranchent !",
    "Ta vie sociale devient une série.",
    "Dis ce que tu penses, avec ton Mini-moi.",
    "Et un jour, la série se vit en vrai.",
  ],
  hautFin: "À toi ! Crée ton Mini-moi.",
  // (ce que dit Pablito : les mots de ses enregistrements, `VOIX_DEMO`)
  pablito: [
    "Voici Elodie. Avec son Mini-moi, elle peut être elle-même, s’exprimer, réagir et participer… sans forcément avoir à montrer son visage.",
    "Sur ClikMe, elle retrouve des vidéos sur les sujets qui la passionnent : musique, sport, personnalités, humour… Et elle peut intervenir à tout moment avec son Mini-moi.",
    "Quand une vidéo l’intéresse, elle peut prendre place dans le salon où d’autres Mini-moi visionnent et commentent la même vidéo.",
    "Une vidéo la fait rire. Elle montre précisément le passage qui l’a fait réagir… et découvre que d’autres ont ri avec elle. Certains ont même réagi complètement différemment !",
    "Pour elle, dans cette vidéo, la mise en scène est du génie. Fabiano, lui, n’a pas ri du tout : ça sonne faux, c’est tout ! Intriguée, elle veut comprendre.",
    "Alors elle le défie ! Chacun défend son idée avec sa voix, répond à l’autre… et les spectateurs peuvent écouter, réagir et soutenir leurs favoris.",
    "Le soir, leur échange devient un épisode avec leurs vraies voix et les réactions de la communauté. Elodie peut le partager avec ses amis, même ceux qui ne sont pas encore sur ClikMe !",
    "Épisode après épisode, ses échanges, ses rencontres et ses moments forts construisent son histoire. Et son Mini-moi peut même lui raconter tout ce qu’elle a vécu ici.",
    "Et quand elle a quelque chose à raconter, elle crée ses propres vidéos. C’est son Mini-moi qui prend la parole avec sa voix. Elle peut les partager avec ses amis ou les publier sur ClikMe.",
    "Plus ils partagent de moments, plus leur lien devient fort. Et quand une petite bande se forme autour d’une même passion, leur Mini-moi leur propose de se retrouver… en vrai.",
    "Ta vie sociale devient une série. À toi ! Crée ton Mini-moi et viens écrire la tienne sur ClikMe !",
  ],
  // (ce qui se voit dans les écrans : écrit d'avance, la démo ne se fait jamais passer pour une vraie conversation)
  heure: "7:02 · ce matin",
  avant: "sa vraie tête du matin",
  libre: ["Coiffée ou pas, maquillée ou pas :", "son Mini-moi parle pour elle."],
  passions: "Ce qui la passionne",
  themes: ["🎤 Personnalités", "🎵 Musique", "📺 Séries", "🏅 Sport", "😂 Humour", "🎮 Jeux vidéo"],
  laSalle: "🛋️ La salle · ils regardent en même temps que toi",
  salle: "🛋️ La salle",
  pancarteElle: "Une mise en scène de génie",
  // (🎬 v7.5 : les grands moments de l'appli dans la salle — `lib/direct/grands-moments.ts`)
  gmElle: "MDR !!!",
  gmAussi: "PTDR !",
  memeMoment: "🫶 Au même moment",
  gmChoc: "QUOI ?!",
  gmNon: "MAIS NON !!!",
  // (le salon : elle touche une vidéo, la carte s'ouvre, la salle se remplit, sa figurine prend sa place)
  prendPlace: (qui: string) => `🛋️ ${qui} prend place`,
  question: "Ça t’a fait rire ?",
  bulleElle: "« Une mise en scène de génie ! »",
  bulleLui: "« Ça sonne faux, c’est tout. »",
  campOui: "😂 Ça m’a fait rire",
  campNon: "😐 Pas drôle",
  lancer: "⚔️ Lancer « Qui a raison ? »",
  quiARaison: "⚔️ Qui a raison ?",
  sujet: "Le chat au piano : un génie, ou il joue faux ?",
  sujetCourt: "Le chat au piano",
  tour: (qui: string, t: string) => `🎙 ${qui} · sa voix · ${t}`,
  tourLui: "« Il tape au hasard sur les touches. Il joue faux, c’est tout. »",
  tourElle: "« Au hasard ? Il attend la fin de la mélodie pour taper ! »",
  repondre: "🎙 Répondre avec ma voix",
  ecoute: "La salle écoute · avec elle ←  → avec lui",
  passeChez: (qui: string, chez: string) => `🚶 ${qui} passe chez ${chez}`,
  coeur: (de: string, a: string) => `❤️ ${de}, à ${a}`,
  avec: (qui: string) => `❤️ Je suis avec ${qui}`,
  avecLui: (qui: string) => `Avec ${qui}`,
  parole: "✋ La parole",
  episode: "▶ Épisode · à revoir",
  et: (a: string, b: string) => `${a} et ${b}`,
  bascule: (qui: string) => `🏁 La salle a basculé chez ${qui}`,
  mentions: [
    ["😂", "Le plus drôle"],
    ["🎯", "Le plus convaincant"],
    ["🤝", "Le plus fair-play"],
  ] as const,
  revoirEp: "↻ Revoir",
  scene: "⚔️ Revenir à la scène",
  partager: "↗ Partager",
  amisTitre: "Tes amis, qui a raison ?",
  amisMessage: (a: string, b: string) => `« ${a} ou ${b} : choisis ta tribune ! Pas besoin de compte. »`,
  amisSous: "l’épisode, avec leurs vraies voix · un lien",
  reseaux: ["WhatsApp", "Story Instagram", "TikTok", "Snapchat", "🔗 Le lien"],
  amie: "Une amie, sans compte",
  amieSous: (chez: string) => `s’est assise dans la tribune de ${chez}`,
  momentsForts: "⭐ Mes moments forts",
  momentsFortsSous: "Tes épisodes, rangés avec ceux qui les ont joués avec toi",
  nEpisodes: (n: number) => `${n} épisode${n > 1 ? "s" : ""}`,
  avecQui: (qui: string) => `avec ${qui}`,
  vousDeux: "🔒 vous deux",
  revoirLEp: "▶ Revoir l’épisode",
  categories: ["⚔️ Qui a raison ?", "😂 Réactions"],
  demain: "Et ton Mini-moi peut te raconter les histoires que tu as vécues ici.",
  rec: "REC 0:07",
  maFigurine: "🎭 Mon Mini-moi",
  ditFigurine: "« Ce chat mérite un concert. Je ne retire rien ! »",
  prete: "Ta vidéo est prête",
  preteSous: "C’est ton Mini-moi qui parle, avec ta voix. Ton visage reste chez toi.",
  poster: "🎭 Poster dans Mini-moi",
  postee: "✓ Postée dans 🎭 Mini-moi",
  ailleurs: ["Instagram", "TikTok", "WhatsApp", "Snapchat"],
  fin: "Ta vie sociale devient une série.",
  // (🎬 le grand final, décidé le 4 décembre 2026 : le lien qui chauffe — une lueur, jamais un chiffre —, le casting,
  // la passion commune, « En vrai » entre adultes, la table, la photo souvenir en figurines, l'épisode fort de la saison)
  casting: "🎬 Son casting",
  passion: "😂 Humour",
  passionSous: "leur passion commune",
  // (ce qu'ils ont partagé, qui vole de l'un à l'autre)
  partages: ["😂 PTDR !", "⚔️ Qui a raison ?", "🎬 L’épisode", "🫶 Au même moment"],
  clikme: "clikme",
  maintenant: "maintenant",
  enVrai: "🎬 Épisode spécial : En vrai",
  conditions: "Entre adultes · dans un lieu public · avec l’accord de chacun",
  propose: "Son Mini-moi leur propose de se retrouver",
  // (sa vidéo : là où elle se filme, sa figurine par-dessus, et ses amis qui réagissent comme dans l'appli)
  reagit: (qui: string) => `${qui} a réagi`,
  jEnSuis: "✓ J’en suis",
  cafe: "📍 Au café, en vrai",
  photo: "En vrai · la bande",
  episodeFort: "⭐ L’épisode fort de la saison",
  episodeFortSous: (qui: string) => `🎬 En vrai · avec ${qui}`,
} as const;

/** « 0:07 » */
export const minuteDemo = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
