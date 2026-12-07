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
 * 🌬️ La partie 1 du 1er décembre (`suite.md` 4.4 ; maquette validée le 6 décembre 2026,
 * https://claude.ai/artifact/HyJUNXPXDiGintX39fACXN) :
 * - la salle respire : au calme, chacun respire à peine, à son rythme ; une réaction dans son fauteuil dure 1,5 s, un geste
 *   selon l'émotion et le badge « 😱 0:19 », une seule à la fois (les suivantes attendent leur tour, 4 s au plus) ;
 * - la cartouche du moment : sous les fauteuils, les mots et les pancartes avec leur seconde, et « ⏪ » (deux secondes avant) ;
 * - « 🔥 Tu as réagi à un passage qui divise » attend la fin de la vidéo (« regarder sans être dérangé ») : pendant la vidéo,
 *   seule la cartouche ⚡ ; à la fin, la carte, avec « ⏪ Revoir 0:40 » et « ⚔️ Lancer un duel » ;
 * - 🌅 l'ambiance autour des fauteuils (jamais sur la vidéo) : la réaction la plus fréquente des 15 dernières secondes
 *   change la lumière de la salle (😂 elle monte, 😢 il pleut à la fenêtre, 🤔 le tableau…) ; à égalité, elle ne change
 *   pas ; sans réaction pendant 15 s, la salle revient au calme. Seulement de vraies réactions, la mienne comprise ; jamais
 *   les répliques des habitués.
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
  /** un « ça divise » au plus toutes les vingt secondes */
  diviseEcartMs: 20000,
  /** les têtes montrées de chaque côté */
  tetesParCote: 3,
  /** les mots de la salle, en liste sous les fauteuils */
  motsMontres: 2,
  /** 🌬️ une réaction dans son fauteuil (son geste, sa tête, son badge), une seule à la fois */
  siegeMs: 1500,
  /** 🌬️ une réaction qui attend son tour plus longtemps ne passe plus dans le fauteuil (son émoji reste dans la rangée) */
  attenteMaxMs: 4000,
  /** 🗂️ « ⏪ » relance la vidéo autant de secondes avant le moment */
  retourS: 2,
  /** 🗂️ le signe « ⏪ 0:26 » sur la vidéo */
  retourMs: 900,
  /** 🗂️ (7 décembre 2026, le propriétaire : « les messages, comme sur la maquette, n'apparaissent pas ») une cartouche reste
   * sous les fauteuils (les deux dernières), au lieu de s'effacer avec le mot sur la vidéo */
  cartoucheMs: 25_000,
} as const;

/**
 * 🌬️ Le rythme de la respiration de chacun (toujours le même pour la même personne) : entre 3,8 et 4,9 s, décalé, pour que
 * la salle ne respire jamais d'un seul bloc.
 */
export function respiration(cle: string): { duree: number; decalage: number } {
  let h = 7;
  for (const c of cle) h = (h * 31 + c.charCodeAt(0)) % 1_000_003;
  return { duree: (38 + (h % 12)) / 10, decalage: -((h >> 4) % 49) / 10 };
}

/** 🌅 L'ambiance autour des fauteuils : la fenêtre regardée. */
export const AMBIANCE = { fenetreMs: 15_000 } as const;
/** Une ambiance par réaction. */
export const AMBIANCES = ["rire", "coeur", "surprise", "fache", "triste", "bravo", "reflexion"] as const;
/** L'ambiance de la salle : la réaction ; `t`, la seconde de la dernière (le tableau du 🤔 la montre). */
export type Ambiance = { cle: (typeof AMBIANCES)[number]; t: number };
/**
 * 🌅 L'ambiance de la salle, maintenant : la réaction la plus fréquente des 15 dernières secondes (de vraies réactions,
 * vues dans la salle) ; à égalité, celle d'avant reste (`actuelle`), sinon la plus récente ; sans réaction : le calme.
 */
export function ambianceDeLaSalle(vues: readonly { cle: string; t: number; recu: number }[], maintenant: number, actuelle: string | null): Ambiance | null {
  const l = vues.filter((x) => maintenant - x.recu < AMBIANCE.fenetreMs && (AMBIANCES as readonly string[]).includes(x.cle));
  if (!l.length) return null;
  const n = new Map<string, number>();
  for (const x of l) n.set(x.cle, (n.get(x.cle) ?? 0) + 1);
  const max = Math.max(...n.values());
  const entete = [...n].filter(([, k]) => k === max).map(([c]) => c);
  const recentes = [...l].sort((a, b) => b.recu - a.recu);
  const cle = actuelle && entete.includes(actuelle) ? actuelle : (recentes.find((x) => entete.includes(x.cle)) as (typeof l)[number]).cle;
  return { cle: cle as Ambiance["cle"], t: (recentes.find((x) => x.cle === cle) as (typeof l)[number]).t };
}

/** 🌬️ Le geste d'une réaction dans son fauteuil (😂 sautille, 😱 recule, 😠 tremble…) ; une pancarte : il hoche la tête. */
export const GESTES_SIEGE = ["rire", "coeur", "surprise", "fache", "triste", "bravo", "reflexion", "pancarte"] as const;
export const gesteDuSiege = (cle: string): (typeof GESTES_SIEGE)[number] | null => ((GESTES_SIEGE as readonly string[]).includes(cle) ? (cle as (typeof GESTES_SIEGE)[number]) : null);

/**
 * 🔥 Un passage qui divise de plus, où j'étais : le même passage (à quelques secondes près) n'est gardé qu'une fois, avec tous
 * ceux qui y étaient en face (une personne une fois).
 */
export function ajouterCoupe<C extends CoupeVue>(coupes: readonly C[], x: C): C[] {
  const i = coupes.findIndex((y) => Math.abs(y.t - x.t) <= SALLE_VIVANTE.ecartSecondes * 2);
  if (i < 0) return [...coupes, x];
  const y = coupes[i];
  const contre = [...y.contre, ...x.contre.filter((z) => !y.contre.some((w) => w.q === z.q))];
  return coupes.map((c, j) => (j === i ? { ...y, t: Math.min(y.t, x.t), contre } : c));
}

/** Un passage qui divise où j'étais (`contre` : ceux d'en face) ; `t` : la seconde où il commence. */
export type CoupeVue = { t: number; contre: Pick<ReactionVue, "q" | "prenom" | "figurine">[] };
/**
 * 🔥 Le passage de la carte de la fin, parmi ceux où j'étais : celui où le plus de monde était en face (une personne une
 * fois) ; à égalité, le premier de la vidéo. Sans personne en face : rien.
 */
export function coupeDeLaFin<C extends CoupeVue>(coupes: readonly C[]): C | null {
  const l = coupes.filter((x) => x.contre.length > 0);
  if (!l.length) return null;
  return [...l].sort((a, b) => new Set(b.contre.map((x) => x.q)).size - new Set(a.contre.map((x) => x.q)).size || a.t - b.t)[0];
}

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
  /** 🔥 à la fin de la vidéo */
  pasDAccordA: (t: number, prenoms: string[]) =>
    `À ${minuteFrise(t)}, ${prenoms.length > 1 ? `${prenoms.slice(0, -1).join(", ")} et ${prenoms[prenoms.length - 1]} n’étaient pas d’accord avec toi` : `${prenoms[0]} n’était pas d’accord avec toi`}`,
  revoir: (t: number) => `⏪ Revoir ${minuteFrise(t)}`,
  /** 🌬️ le badge d'une réaction dans son fauteuil, 🗂️ la seconde d'un mot ou d'une pancarte */
  badge: (e: string, t: number) => `${e} ${minuteFrise(t)}`,
  rejouer: (t: number) => `⏪ ${minuteFrise(t)}`,
  rejouerAria: (t: number) => `Revoir la vidéo à ${minuteFrise(t)}`,
  /** 🌅 le tableau du 🤔 : la seconde où l'on réfléchit, rien d'autre */
  tableau: (t: number) => `🤔 ${minuteFrise(t)}`,
  lancerDuel: "⚔️ Lancer un duel",
  fermer: "Fermer",
} as const;
