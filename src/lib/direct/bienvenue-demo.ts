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

/**
 * Les étapes (leur début, en ms) : les points du haut, et les boutons pour revoir une étape.
 *
 * (🎬 4 décembre 2026, lot E7 de `docs/univers/suite.md` : la démo refaite, maquette validée le jour même,
 * https://claude.ai/artifact/L4SMKMEtkJ99xvfQqMWr6Y. Le propriétaire : « ta vie sociale devient une série » ; pour tout
 * le monde, mais ce sont les jeunes qui partagent d'abord ; un ton court et léger, autour des potes. Cinq temps, environ
 * 30 s : l'accroche ; ma figurine réagit à une vidéo ; je l'envoie à un pote ; sa figurine répond et ça clashe, « Qui a
 * raison ? » ; l'épisode part en story. Le duel, la chaîne et la figurine qui raconte n'y sont pas.
 * Le même jour, 9 h 19, il ajoute l'ouverture : « Pas coiffé ? Pas grave. », la tête du matin (un dessin, jamais une
 * photo) devient la figurine, qui sert aussitôt à faire une vidéo (« ＋ Créer », le fil « 🎭 Figurines ») ; l'accroche
 * passe à la fin, sur l'épisode. Six temps, environ 36 s.)
 */
export const ETAPES_DEMO = [
  { cle: "matin", ms: 0 },
  { cle: "video", ms: 5000 },
  { cle: "reaction", ms: 11000 },
  { cle: "envoi", ms: 17000 },
  { cle: "clash", ms: 21000 },
  { cle: "episode", ms: 29000 },
] as const;
/** La fin : « À toi ! ». */
export const FIN_DEMO_MS = 36000;

export const PHRASES_DEMO = {
  // (🔁 30 novembre 2026, le soir : revoir la démo depuis l'admin quand elle ne se charge pas — plus un écran vide)
  pasChargee: "La démo n’a pas pu se charger.",
  reessayer: "Réessayer",
  fermer: "Fermer",
  passer: "Passer",
  creer: "Créer ma figurine",
  deja: "J’ai déjà une figurine",
  // (l'ouverture : la tête du matin, puis la figurine)
  pasCoiffe: "Pas coiffé ?",
  pasGrave: "Pas grave.",
  parlePourToi: "Ta figurine parle pour toi : tu dis ce que tu penses, sans montrer ta tête.",
  // (la figurine en vidéo)
  figurines: "🎭 Figurines",
  creerVideo: "＋ Créer",
  filme: "Filmé dans la rue",
  ditVideo: "« La boulangerie d’en bas vient de rouvrir, foncez ! »",
  reagir: "😂 Réagir",
  repondre: "↩ Répondre en vidéo",
  // (l'accroche, sur l'épisode)
  serie: "Ta vie sociale devient une série.",
  // (les phrases de Pablito, une par temps — sans voix)
  matin: "Salut ! Ici, personne ne voit ta tête du matin.",
  video: "Tu filmes, c’est ta figurine qui parle.",
  reaction: "Une vidéo drôle : un toucher, ma figurine réagit.",
  envoi: (ami: string) => `Je l’envoie à ${ami}.`,
  clash: (ami: string) => `${ami} n’est pas d’accord. Les potes tranchent !`,
  episode: "Le soir, ça devient un épisode à partager.",
  fin: "À toi ! Crée ta figurine, et lance ta série.",
  // (ce qui se dit dans la démo : écrit d'avance)
  aLaSeconde: "à la même seconde",
  envoyerA: "Envoyer à…",
  envoye: (ami: string) => `✓ Envoyé à ${ami}`,
  quiARaison: "Qui a raison ?",
  campMoi: "😂 Trop drôle",
  campAmi: "😐 Vu 100 fois",
  repliqueAmi: "« Sérieux ? Je l’ai déjà vue 100 fois »",
  avec: (l: string[], qui: string) => `${l.join(" et ")} : avec ${qui}`,
  avecMoi: "moi",
  story: "↗ Story",
  lien: "🔗 Lien",
  // (la fin : ce qui l'attend)
  recap: ["😂 Réagis avec ta figurine", "📤 Envoie à tes potes", "⚔️ Qui a raison ?", "🎬 Ta série"],
  revoir: "Revoir la démo",
} as const;

/** « 0:07 » */
export const minuteDemo = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
