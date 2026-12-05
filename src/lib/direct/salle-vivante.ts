/**
 * 🛋️ LA SALLE VIVANTE (lot L1 de `docs/univers/suite.md`, section 0 ; maquette validée par le propriétaire le 5 décembre
 * 2026, https://claude.ai/artifact/8ZYGnbxUNQdaFqxc9nqe9c ; à l'écran : `app/collection/fil-videos.tsx`).
 *
 * La salle du fil, refaite sur le modèle de la bienvenue en 40 s :
 * - la réaction d'un autre prend la scène en grand, comme la mienne (le même grand moment), une seule à la fois ; à son
 *   retour, la salle se tourne vers lui ;
 * - deux qui réagissent pareil au même moment montent ensemble (« 🫶 Au même moment »), un fil de lumière relie leurs
 *   fauteuils ; si c'est moi, « 😂 Kilian a ri avec toi, à la même seconde » ;
 * - un passage qui divise (des réactions opposées, la règle 2.1 du cahier) : « ⚡ 1:14 · la salle se coupe en deux » sur la
 *   vidéo, les têtes de chaque côté ; si j'en suis, « 🔥 Tu as réagi à un passage qui divise » et « ⚔️ Lancer un duel » ;
 * - les places libres en vrais fauteuils (« ＋ Inviter »), les arrivées annoncées, les mots aussi en liste.
 *
 * Rien n'est inventé : seules de vraies réactions comptent (en direct, ou celles d'avant, rejouées à leur seconde) ; une
 * figurine ne prend l'émotion que de sa propre réaction. « Au même moment » : à la même seconde de la vidéo (à deux près),
 * et reçues il y a peu — chacun regarde la vidéo de son côté, c'est la seconde de la vidéo qui les réunit.
 */
import { OPPOSEES, minuteFrise } from "./frise";

export const SALLE_VIVANTE = {
  /** « au même moment » : à deux secondes près dans la vidéo… */
  ecartSecondes: 2,
  /** … et reçues il y a moins de huit secondes */
  fraicheMs: 8000,
  /** le grand moment d'un autre, dans la salle */
  momentAutreMs: 2400,
  /** entre deux grands moments des autres, au moins (la salle ne devient pas un feu d'artifice) */
  ecartMomentsMs: 3500,
  /** la salle tournée vers celui qui vient de réagir */
  salleReagitMs: 2400,
  /** le fil de lumière entre deux fauteuils */
  lienMs: 3200,
  /** une annonce en haut de la salle (une arrivée, « à la même seconde ») */
  annonceMs: 3200,
  /** celui qui arrive se pose dans son fauteuil */
  arriveeMs: 1100,
  /** la cartouche « ça divise » sur la vidéo */
  diviseMs: 6500,
  /** la carte « Tu as réagi à un passage qui divise » */
  carteDiviseMs: 14000,
  /** un « ça divise » au plus toutes les vingt secondes */
  diviseEcartMs: 20000,
  /** les têtes montrées de chaque côté */
  tetesParCote: 3,
  /** les mots de la salle, en liste sous les fauteuils */
  motsMontres: 2,
} as const;

/** Une réaction vue dans la salle : la sienne (`q` « toi »), en direct ou rejouée ; `t` la seconde de la vidéo, `recu` quand. */
export type ReactionVue = { q: string; prenom: string; figurine: string | null; cle: string; t: number; recu: number };

/** Deux réactions qui s'opposent (😂 contre 😠, ❤️ contre 🤔, 👏 contre 😠). */
export const opposees = (a: string, b: string) => OPPOSEES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

const ensemble = (a: Pick<ReactionVue, "t" | "recu">, b: Pick<ReactionVue, "t" | "recu">) => Math.abs(a.t - b.t) <= SALLE_VIVANTE.ecartSecondes && Math.abs(a.recu - b.recu) <= SALLE_VIVANTE.fraicheMs;

/** Celui qui a réagi pareil, au même moment que cette réaction (le plus récent ; jamais elle-même ni la même personne). */
export function memeMoment(vues: readonly ReactionVue[], r: Pick<ReactionVue, "q" | "cle" | "t" | "recu">): ReactionVue | null {
  let mieux: ReactionVue | null = null;
  for (const x of vues) if (x.q !== r.q && x.cle === r.cle && ensemble(x, r) && (!mieux || x.recu > mieux.recu)) mieux = x;
  return mieux;
}

/**
 * Un passage qui divise, autour de cette réaction : ceux qui ont réagi au même moment, de son côté et du côté opposé (une
 * personne une fois, sa dernière réaction), et la seconde où il commence. Sans personne en face : rien.
 */
export function divise(vues: readonly ReactionVue[], r: ReactionVue): { t: number; cote: ReactionVue[]; face: ReactionVue[] } | null {
  const proches = [...vues, r].filter((x) => ensemble(x, r));
  const derniere = new Map<string, ReactionVue>();
  for (const x of proches) if (!derniere.has(x.q) || (derniere.get(x.q) as ReactionVue).recu <= x.recu) derniere.set(x.q, x);
  const l = [...derniere.values()];
  const face = l.filter((x) => opposees(x.cle, r.cle));
  if (!face.length) return null;
  const cote = l.filter((x) => x.cle === r.cle);
  return { t: Math.min(...[...cote, ...face].map((x) => x.t)), cote, face };
}

/**
 * 🔗 Le lien de « ＋ Inviter » : la vidéo dans le fil, sa salle ouverte (5 décembre 2026 : il menait à la discussion de la
 * vidéo, alors que le bouton dit « Inviter quelqu'un dans cette salle »). Celui qui le suit pendant un duel en direct en
 * devient un spectateur comme les autres ; les potes appelés pour voter, eux, voteront dans « Et tes potes ? » (lot L3).
 */
export const lienSalle = (video: string) => `/collection?salle=${encodeURIComponent(video)}#decouvrir`;
/** `?salle=<vidéo>` : la vidéo dont il faut ouvrir la salle ; sinon rien. */
export const salleDuLien = (x: string | null | undefined): string | null => (/^[A-Za-z0-9_-]{11}$/.test(x ?? "") ? (x as string) : null);

export const PHRASES_SALLE_VIVANTE = {
  /** combien sont là (de vraies personnes, toi compris) ; les places libres */
  ici: (n: number, libres: number) => `🛋️ ${n} ici${libres > 0 ? ` · ${libres} place${libres > 1 ? "s" : ""} libre${libres > 1 ? "s" : ""}` : ""}`,
  inviter: "＋ Inviter",
  inviterAria: "Inviter quelqu’un dans cette salle",
  invitation: (titre: string) => `Viens regarder « ${titre} » avec moi sur ClikMe`,
  lienCopie: "Lien copié : envoie-le à qui tu veux.",
  arrive: (prenom: string) => `👋 ${prenom} vient d’entrer dans la salle`,
  auMemeMoment: (t: number) => `🫶 Au même moment · à ${minuteFrise(t)}`,
  memeSeconde: (e: string, cle: string, prenom: string) => (cle === "rire" ? `${e} ${prenom} a ri avec toi, à la même seconde` : `${e} ${prenom} a réagi comme toi, à la même seconde`),
  divise: (t: number) => `⚡ ${minuteFrise(t)} · la salle se coupe en deux`,
  tuAsReagiDivise: "🔥 Tu as réagi à un passage qui divise",
  pasDAccord: (prenoms: string[]) => (prenoms.length > 1 ? `${prenoms.slice(0, -1).join(", ")} et ${prenoms[prenoms.length - 1]} ne sont pas d’accord avec toi` : `${prenoms[0]} n’est pas d’accord avec toi`),
  lancerDuel: "⚔️ Lancer un duel",
  fermer: "Fermer",
} as const;
