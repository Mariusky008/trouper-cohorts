/**
 * 🛋️ LES QUATRE HABITUÉS DU SALON (après la phase 1 — `docs/univers/suite.md`, 4.3 ; maquette validée le 3 décembre 2026 :
 * https://claude.ai/artifact/5V3kRqW5TJU1th9bH8xjJc).
 *
 * L'Enthousiaste, le Sceptique, le Chambreur et l'Analyste tiennent compagnie dans la salle du fil quand il y a peu de
 * monde : seul, les quatre ; ils laissent leur place à chaque vraie personne ; au-delà de trois vraies personnes, un au
 * plus. Ils ne font jamais semblant :
 * - badge « Habitué du salon » partout, une fiche qui le dit en clair ;
 * - jamais comptés (ni « qui regarde », ni la frise, ni les camps, ni les pancartes : ils n'existent que sur l'écran) ;
 * - ils répondent à MES gestes, jamais au contenu de la vidéo, qu'ils ne connaissent pas ; répliques écrites d'avance par
 *   nous, sans IA, sans voix ni son de synthèse ; ils ne débattent pas et ne prennent pas de camp.
 * Calmes : un seul bouge à la fois, 1,5 s au plus ; il se penche vers moi ; au plus une réplique toutes les 8 s.
 *
 * Le 3 décembre, le propriétaire : « il faut qu'ils fassent humain » — ils prennent les vraies figurines de ses amis (l'essai
 * du visage, avec leur accord ; `habitues-salle-serveur.ts`), un rôle chacune, et leurs têtes d'expression ; sans
 * figurine prête, pas d'habitué (jamais un bonhomme dessiné).
 * Décidé le 3 décembre : des prénoms toujours montrés avec le rôle (« Jojo · l'Enthousiaste ») ; les mêmes chez les 15-17
 * ans, le Chambreur plus doux (il ne taquine pas leurs émotions) ; partout (la salle du fil d'abord, les salons ouverts ensuite). Rien côté serveur : aucun calcul de plus sur Vercel.
 * Pur, partagé, essayé par `scripts/verifier-habitues.mjs`.
 */
import type { CleReaction } from "./salons-ouverts";
import type { ExpressionVisage } from "./visage-essai";

export type Habitue = {
  k: "enthousiaste" | "sceptique" | "chambreur" | "analyste";
  /** son prénom, toujours montré avec son rôle (décidé le 3 décembre) */
  prenom: string;
  nom: string;
  desc: string;
  /** la tête qu'il fait en me répondant, à chacune de mes réactions (les têtes de la figurine de l'ami qui le joue) */
  tetes: Partial<Record<CleReaction, ExpressionVisage>>;
  /** sa réplique à chacune de mes réactions (`{t}` : la seconde, « 1:14 ») */
  rep: Record<CleReaction, string>;
  /** chez les 15-17 ans, à la place (le Chambreur ne taquine pas leurs émotions) */
  repJeunes?: Partial<Record<CleReaction, string>>;
};

export const HABITUES: readonly Habitue[] = [
  {
    k: "enthousiaste",
    tetes: { rire: "rire", coeur: "sourire", surprise: "surprise", fache: "surprise", triste: "bof", bravo: "rire", reflexion: "sourire" },
    prenom: "Jojo",
    nom: "L’Enthousiaste",
    desc: "Content de tout, il applaudit tes réactions.",
    rep: { rire: "Haha, toi aussi ! 😂", coeur: "Oh oui ❤️", surprise: "Ouh, ça surprend 😱", fache: "Ah, ça t’a énervé ?", triste: "Ça touche, hein", bravo: "Bravo, bien vu 👏", reflexion: "Tu te poses des questions 🤔" },
  },
  {
    k: "sceptique",
    tetes: { rire: "bof", coeur: "bof", surprise: "bof", fache: "grimace", triste: "bof", bravo: "bof", reflexion: "sourire" },
    prenom: "Gus",
    nom: "Le Sceptique",
    desc: "Jamais convaincu, il lève un sourcil.",
    rep: { rire: "Mouais… si tu le dis", coeur: "Carrément ? 🤨", surprise: "Il en faut peu 😏", fache: "Je comprends 😠", triste: "Hmm.", bravo: "On applaudit déjà ?", reflexion: "Bonne question 🤔" },
  },
  {
    k: "chambreur",
    tetes: { rire: "grimace", coeur: "grimace", surprise: "rire", fache: "rire", triste: "sourire", bravo: "rire", reflexion: "grimace" },
    prenom: "Titi",
    nom: "Le Chambreur",
    desc: "Il te taquine gentiment, jamais méchant.",
    rep: { rire: "Tu ris de tout, toi 😄", coeur: "Oh, le cœur fragile", surprise: "Tu as sursauté, avoue", fache: "Calme, calme 😅", triste: "Tiens, un mouchoir", bravo: "Le public est conquis 👏", reflexion: "Le philosophe est là" },
    repJeunes: { coeur: "Joli ❤️", surprise: "Ah ouais, quand même 😮", fache: "Je comprends 😅", triste: "Je suis là 🫶", reflexion: "Bonne question 🤔" },
  },
  {
    k: "analyste",
    tetes: { rire: "sourire", coeur: "sourire", surprise: "surprise", fache: "bof", triste: "bof", bravo: "sourire", reflexion: "sourire" },
    prenom: "Lou",
    nom: "L’Analyste",
    desc: "Il remarque les moments, sans les commenter.",
    rep: { rire: "Noté : 😂 à {t}", coeur: "❤️ à {t}, noté", surprise: "😱 à {t}, noté", fache: "😠 à {t}, noté", triste: "😢 à {t}, noté", bravo: "👏 à {t}, noté", reflexion: "🤔 à {t}, intéressant" },
  },
];

export const HABITUES_REGLES = {
  /** une figurine bouge 1,5 s au plus, puis la salle revient au calme */
  animeMs: 1_500,
  /** il répond un instant après mon geste */
  delaiMs: 500,
  /** au plus une réplique d'habitué toutes les 8 s */
  ecartMs: 8_000,
} as const;

/**
 * Combien d'habitués, selon les vraies personnes dans la salle (moi non compris) : UN au plus, toujours (14 décembre 2026,
 * le propriétaire : « pour les figurines IA il en faut maximum qu'une seule sur les 5 places » ; avant : 4 seul, puis un de
 * moins par personne). Il s'assoit seulement s'il reste un fauteuil après les vraies personnes (`habituesAssis`).
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- (la signature reste : la règle a dépendu du nombre, elle peut y revenir)
export const combienDHabitues = (_autresVrais: number): number => 1;

/** Les habitués assis : autant que la règle le dit, dans les fauteuils restés libres, et seulement ceux qui ont une figurine (`figurines` : combien d'amis prêts). */
export const habituesAssis = (autresVrais: number, fauteuilsLibres: number, figurines = HABITUES.length): Habitue[] => HABITUES.slice(0, Math.max(0, Math.min(combienDHabitues(autresVrais), fauteuilsLibres, figurines)));

/** La tête qu'il fait en me répondant ; le sourire, sinon. */
export const teteDHabitue = (h: Habitue, cle: string): ExpressionVisage => (h.tetes as Record<string, ExpressionVisage | undefined>)[cle] ?? "sourire";

/** Qui répond à mon geste : chacun son tour (`tour` : combien ont déjà répondu). */
export const quiRepond = (assis: readonly Habitue[], tour: number): Habitue | null => (assis.length ? assis[((tour % assis.length) + assis.length) % assis.length] : null);

/** « Jojo · l'Enthousiaste » */
export const nomComplet = (h: Habitue) => `${h.prenom} · ${h.nom.charAt(0).toLowerCase()}${h.nom.slice(1)}`;

/** Sa réplique à ma réaction, à cette seconde (`jeunes` : la maison des 15-17 ans) ; `null` pour une réaction inconnue. */
export function repliqueDHabitue(h: Habitue, cle: string, t: number, jeunes = false): string | null {
  const r = (jeunes ? (h.repJeunes as Record<string, string> | undefined)?.[cle] : undefined) ?? (h.rep as Record<string, string>)[cle];
  if (!r) return null;
  const s = Math.max(0, Math.floor(t));
  return r.replace("{t}", `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
}

export const PHRASES_HABITUES = {
  badge: "Habitué du salon",
  fiche: "Je ne suis pas une vraie personne présente : je tiens compagnie quand la salle est calme, avec la figurine d’un ami de ClikMe qui l’a prêtée. Je réponds à tes gestes avec des phrases écrites d’avance, je ne connais pas la vidéo, et je ne compte jamais parmi ceux qui regardent.",
  fermer: "Fermer",
  voir: (nom: string) => `Qui est ${nom} ?`,
} as const;
