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
 * Décidé le 3 décembre : des prénoms toujours montrés avec le rôle (« Jojo · l'Enthousiaste ») ; les mêmes chez les 15-17
 * ans, le Chambreur plus doux (il ne taquine pas leurs émotions) ; partout (la salle du fil d'abord, les salons ouverts ensuite). Rien côté serveur : aucun calcul de plus sur Vercel.
 * Pur, partagé, essayé par `scripts/verifier-habitues.mjs`.
 */
import type { CleReaction } from "./salons-ouverts";

export type Habitue = {
  k: "enthousiaste" | "sceptique" | "chambreur" | "analyste";
  /** son prénom, toujours montré avec son rôle (décidé le 3 décembre) */
  prenom: string;
  nom: string;
  desc: string;
  /** les couleurs de sa figurine dessinée : peau, habit, cheveux */
  peau: string;
  habit: string;
  cheveux: string;
  /** sa réplique à chacune de mes réactions (`{t}` : la seconde, « 1:14 ») */
  rep: Record<CleReaction, string>;
  /** chez les 15-17 ans, à la place (le Chambreur ne taquine pas leurs émotions) */
  repJeunes?: Partial<Record<CleReaction, string>>;
};

export const HABITUES: readonly Habitue[] = [
  {
    k: "enthousiaste",
    prenom: "Jojo",
    nom: "L’Enthousiaste",
    desc: "Content de tout, il applaudit tes réactions.",
    peau: "#f6c39a",
    habit: "#FF7A2E",
    cheveux: "#7a3b12",
    rep: { rire: "Haha, toi aussi ! 😂", coeur: "Oh oui ❤️", surprise: "Ouh, ça surprend 😱", fache: "Ah, ça t’a énervé ?", triste: "Ça touche, hein", bravo: "Bravo, bien vu 👏", reflexion: "Tu te poses des questions 🤔" },
  },
  {
    k: "sceptique",
    prenom: "Gus",
    nom: "Le Sceptique",
    desc: "Jamais convaincu, il lève un sourcil.",
    peau: "#e8b48f",
    habit: "#4F7DD8",
    cheveux: "#2b2b2b",
    rep: { rire: "Mouais… si tu le dis", coeur: "Carrément ? 🤨", surprise: "Il en faut peu 😏", fache: "Je comprends 😠", triste: "Hmm.", bravo: "On applaudit déjà ?", reflexion: "Bonne question 🤔" },
  },
  {
    k: "chambreur",
    prenom: "Titi",
    nom: "Le Chambreur",
    desc: "Il te taquine gentiment, jamais méchant.",
    peau: "#c98f6a",
    habit: "#2FB57A",
    cheveux: "#1d1d1d",
    rep: { rire: "Tu ris de tout, toi 😄", coeur: "Oh, le cœur fragile", surprise: "Tu as sursauté, avoue", fache: "Calme, calme 😅", triste: "Tiens, un mouchoir", bravo: "Le public est conquis 👏", reflexion: "Le philosophe est là" },
    repJeunes: { coeur: "Joli ❤️", surprise: "Ah ouais, quand même 😮", fache: "Je comprends 😅", triste: "Je suis là 🫶", reflexion: "Bonne question 🤔" },
  },
  {
    k: "analyste",
    prenom: "Lou",
    nom: "L’Analyste",
    desc: "Il remarque les moments, sans les commenter.",
    peau: "#f1cfb0",
    habit: "#8E5BD8",
    cheveux: "#a0a0a0",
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

/** Combien d'habitués, selon les vraies personnes dans la salle (moi non compris) : 4, puis un de moins par personne, 1 au plus au-delà de 3. */
export const combienDHabitues = (autresVrais: number): number => (autresVrais <= 0 ? 4 : autresVrais >= 3 ? 1 : 4 - autresVrais);

/** Les habitués assis : autant que la règle le dit, dans les fauteuils restés libres. */
export const habituesAssis = (autresVrais: number, fauteuilsLibres: number): Habitue[] => HABITUES.slice(0, Math.max(0, Math.min(combienDHabitues(autresVrais), fauteuilsLibres)));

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
  fiche: "Je ne suis pas une vraie personne : je tiens compagnie quand la salle est calme. Je réponds à tes gestes avec des phrases écrites d’avance, je ne connais pas la vidéo, et je ne compte jamais parmi ceux qui regardent.",
  fermer: "Fermer",
  voir: (nom: string) => `Qui est ${nom} ?`,
} as const;
