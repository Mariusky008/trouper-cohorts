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
};
/** Une vidéo du fil de la démo (sa vignette vient de YouTube). */
export type CarteDemo = { id: string; titre: string; theme: IdTheme };
/** La vidéo de la démo : où elle commence, et la seconde du moment drôle (depuis le début choisi). */
export type VideoDemo = { id: string; titre: string; debut: number; gag: number };
export type DemoBienvenue = { figurines: FigurineDemo[]; cartes: CarteDemo[]; video: VideoDemo | null };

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

/** Les étapes (leur début, en ms) : les points du haut, et les boutons pour revoir une étape. */
export const ETAPES_DEMO = [
  { cle: "fauteuil", ms: 0 },
  { cle: "fil", ms: 2600 },
  { cle: "video", ms: 7300 },
  { cle: "entre", ms: 14300 },
  { cle: "fiche", ms: 20300 },
  { cle: "envoi", ms: 28300 },
] as const;
/** La fin : « À toi ! ». */
export const FIN_DEMO_MS = 37100;

export const PHRASES_DEMO = {
  // (🔁 30 novembre 2026, le soir : revoir la démo depuis l'admin quand elle ne se charge pas — plus un écran vide)
  pasChargee: "La démo n’a pas pu se charger.",
  reessayer: "Réessayer",
  fermer: "Fermer",
  passer: "Passer",
  creer: "Créer ma figurine",
  deja: "J’ai déjà une figurine",
  // (les phrases de Pablito, une par étape — sans voix)
  fauteuil: "Salut ! Moi, c’est Pablito. Viens, je te montre.",
  fil: "Ici, c’est le fil : les vidéos du jour.",
  video: "On entre : on regarde la vidéo ensemble.",
  entre: "Nos figurines réagissent entre elles.",
  fiche: "Touche une figurine pour lui parler.",
  envoi: "Je réagis, et j’envoie le moment à un ami.",
  fin: "À toi ! Crée ta figurine et rejoins-nous.",
  // (ce qui se dit dans le salon : écrit d'avance)
  regardent: (n: number) => `👀 ${n} regardent`,
  entrer: "Entrer",
  ensemble: (n: number) => `${n} ensemble`,
  mots: ["Nooon 😂", "Il l’a fait !", "Trop fort 😂", "😂😂", "Coucou !"],
  ficheLa: "Dans ce salon · prénom et figurine seulement",
  passions: "Ses passions",
  gestes: ["👋 Coucou", "👏 Bravo", "😂 Rire"],
  defi: "🎯 Je te mets au défi",
  proche: "👯 Ajouter en proche",
  maison: "🏠 Voir sa maison",
  nePlusVoir: "Ne plus voir",
  signaler: "Signaler",
  envoyerTa: (t: string) => `Envoyer ta réaction à ${t}`,
  taReaction: (t: string) => `Ta réaction à ${t}`,
  quatreSecondes: "ta figurine, en vidéo de 4 s",
  canaux: ["WhatsApp", "Story", "TikTok", "Autre"],
  enregistrer: "⬇ Enregistrer",
  copier: "🔗 Copier le lien",
  ami: "Sami",
  messageAmi: "Regarde ma tête à ce moment-là 😂",
  reponseAmi: "Mdr 😂 j’arrive dans le salon !",
  // (la fin : ce qui l'attend ; « famille », c'est « groupe »)
  recap: ["🎬 Regarde ensemble", "👥 Retrouve ton groupe", "📸 Partage tes moments"],
  revoir: "Revoir la démo",
} as const;

/** « 0:07 » */
export const minuteDemo = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
