/**
 * ✨ LES MEILLEURS MOMENTS D'UN DUEL (lot L3 — `docs/univers/suite.md`, section 0, décision 3 ; maquette validée par le
 * propriétaire le 5 décembre 2026, https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1).
 *
 * « Pas de montage » : ClikMe garde les trois moments du débat où la salle a le plus réagi, et en fait l'épisode.
 * - Les phrases du débat : la pancarte, la preuve, et chaque phrase d'une voix — ses vraies limites, celles de sa
 *   transcription (des segments horodatés), recollées jusqu'à la fin d'une phrase (. ! ? …) : **une voix n'est jamais
 *   coupée au milieu d'une phrase**. Une voix sans transcription reste une seule phrase.
 * - Ce que la salle y a fait, à la seconde : 🚶 les traversées et ❤️ les cœurs donnés pendant ce tour, à cette seconde-là.
 *   Une personne compte une fois par phrase. Rien n'est jugé : jamais une IA qui note les arguments.
 * - Les trois phrases où le plus de gens ont réagi, **au moins une de chaque joueur**, dans l'ordre du débat.
 * - Si la salle a peu réagi (ou si le débat n'a pas plus de trois phrases) : pas de moments, l'épisode garde les deux
 *   tours entiers, comme avant.
 *
 * Pur, partagé, essayé par `scripts/verifier-episode-duel.mjs`.
 */
import type { ArmeDuel, CoteDuel, TourDuel } from "./duel-eclair";

export const MOMENTS = {
  /** combien de moments */
  n: 3,
  /** on réagit après avoir entendu : une réaction compte pour la phrase dite une seconde avant */
  retardS: 1,
  /** en dessous de tant de réactions (une par personne et par phrase), l'épisode garde les tours entiers */
  seuil: 3,
  /** les phrases d'une voix, au plus */
  phrasesMax: 12,
  /** les réactions gardées par spectateur, au plus */
  reactionsMax: 24,
  /** les visages montrés par phrase */
  visages: 4,
  /** la voix d'un moment commence un peu avant sa phrase et finit un peu après (sans mordre sur la voisine) */
  avantS: 0.2,
  apresS: 0.4,
} as const;

/** Une phrase d'une voix, telle que la transcription l'a horodatée (secondes dans la voix). */
export type PhraseVoix = { a: number; b: number; texte: string };
/** 🚶❤️ Une réaction de la salle pendant un tour : qui, quel tour, à quelle seconde de son passage. */
export type ReactionDuel = { q: string; de: CoteDuel; s: number; quoi: "passe" | "coeur"; vers?: CoteDuel };
/** Une phrase du débat : le tour, l'arme, la fenêtre jouée (secondes dans le tour), ses mots. */
export type PhraseDuel = { de: CoteDuel; arme: ArmeDuel; a: number; b: number; texte?: string };
/** …et, vue de l'épisode, ce que la salle y a fait (quelques visages, jamais un nombre). */
export type VisageReaction = { quoi: "passe" | "coeur"; vers?: CoteDuel; prenom: string; figurine: string | null };
export type PhraseVue = PhraseDuel & { rx: VisageReaction[] };
/** Le montage d'un duel : ses phrases, et les moments gardés (leurs places dans `phrases`, dans l'ordre du débat). */
export type Montage = { phrases: PhraseVue[]; moments: number[] };

const fini = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const dixieme = (x: number) => Math.round(x * 10) / 10;
const finDePhrase = (t: string) => /[.!?…]["»”)\s]*$/.test(t.trim());

/**
 * Les phrases d'une voix, depuis les segments de sa transcription : recollés jusqu'à une fin de phrase, bornés à la durée
 * de la voix, dans l'ordre. Rien si la transcription manque.
 */
export function phrasesDeLaTranscription(segments: readonly { start?: unknown; end?: unknown; text?: unknown }[] | null | undefined, duree: number): PhraseVoix[] {
  const l: PhraseVoix[] = [];
  let cours: PhraseVoix | null = null;
  for (const x of segments ?? []) {
    const texte = typeof x.text === "string" ? x.text.replace(/\s+/g, " ").trim() : "";
    if (!texte || !fini(x.start) || !fini(x.end)) continue;
    const a = Math.max(0, Math.min(duree, x.start));
    const b = Math.max(a, Math.min(duree, x.end));
    cours = cours ? { a: cours.a, b, texte: `${cours.texte} ${texte}` } : { a, b, texte };
    if (finDePhrase(texte)) {
      l.push(cours);
      cours = null;
    }
  }
  if (cours) l.push(cours);
  // (trop de phrases : les plus courtes se recollent à leur voisine)
  while (l.length > MOMENTS.phrasesMax) {
    let k = 0;
    for (let i = 1; i < l.length; i++) if (l[i].b - l[i].a < l[k].b - l[k].a) k = i;
    const j = k === l.length - 1 ? k - 1 : k;
    l.splice(j, 2, { a: l[j].a, b: l[j + 1].b, texte: `${l[j].texte} ${l[j + 1].texte}` });
  }
  return l.map((x) => ({ a: dixieme(x.a), b: dixieme(x.b), texte: x.texte.slice(0, 300) }));
}

/** Des phrases gardées avec un tour, relues sans confiance (bornées, dans l'ordre). */
export function phrasesValides(x: unknown, duree: number): PhraseVoix[] {
  if (!Array.isArray(x)) return [];
  const l: PhraseVoix[] = [];
  for (const p of x.slice(0, MOMENTS.phrasesMax) as { a?: unknown; b?: unknown; texte?: unknown }[]) {
    if (!p || !fini(p.a) || !fini(p.b) || typeof p.texte !== "string" || !p.texte.trim()) continue;
    const a = Math.max(0, Math.min(duree, p.a));
    const b = Math.max(a, Math.min(duree, p.b));
    if (l.length && a < l[l.length - 1].a) continue;
    l.push({ a, b, texte: p.texte.slice(0, 300) });
  }
  return l;
}

/**
 * Les phrases du débat, dans son ordre (le défié d'abord) : une pancarte, une preuve, une voix sans transcription = une
 * phrase ; une voix transcrite = ses phrases, chacune jouée de sa fenêtre (un peu avant, un peu après, sans mordre sur
 * la voisine).
 */
export function phrasesDuDebat(tours: readonly Pick<TourDuel, "de" | "arme" | "duree" | "texte" | "phrases">[]): PhraseDuel[] {
  const l: PhraseDuel[] = [];
  for (const de of ["b", "a"] as const) {
    const t = tours.find((x) => x.de === de);
    if (!t) continue;
    const duree = fini(t.duree) && t.duree > 0 ? t.duree : 0;
    const ph = t.arme === "voix" && duree ? phrasesValides(t.phrases, duree) : [];
    if (ph.length < 2) {
      l.push({ de, arme: t.arme, a: 0, b: t.arme === "voix" ? duree : 0, ...(t.texte ? { texte: t.texte } : {}) });
      continue;
    }
    ph.forEach((p, i) => {
      const avant = i > 0 ? ph[i - 1].b : 0;
      const apres = i < ph.length - 1 ? ph[i + 1].a : duree;
      const a = i === 0 ? 0 : Math.max(avant, p.a - MOMENTS.avantS);
      const b = i === ph.length - 1 ? duree : Math.min(apres, p.b + MOMENTS.apresS);
      l.push({ de, arme: "voix", a: dixieme(a), b: dixieme(Math.max(a, b)), texte: p.texte });
    });
  }
  return l;
}

/** La phrase où tombe une réaction (une seconde avant elle) : la dernière de ce tour qui a commencé. */
export function phraseDeLaReaction(phrases: readonly PhraseDuel[], r: Pick<ReactionDuel, "de" | "s">): number {
  const x = Math.max(0, r.s - MOMENTS.retardS);
  let k = -1;
  phrases.forEach((p, i) => {
    if (p.de === r.de && (k < 0 || p.a <= x)) k = i;
  });
  return k;
}

/**
 * Les moments gardés (leurs places dans `phrases`, dans l'ordre du débat) : les trois phrases où le plus de gens ont
 * réagi, au moins une de chaque joueur. Rien (les tours entiers) si le débat n'a pas plus de trois phrases ou si la salle
 * a peu réagi.
 */
export function choisirMoments(phrases: readonly PhraseDuel[], reactions: readonly ReactionDuel[]): number[] {
  if (phrases.length <= MOMENTS.n) return [];
  const gens = phrases.map(() => new Set<string>());
  for (const r of reactions) {
    const k = phraseDeLaReaction(phrases, r);
    if (k >= 0) gens[k].add(r.q);
  }
  const score = gens.map((x) => x.size);
  if (score.reduce((n, x) => n + x, 0) < MOMENTS.seuil) return [];
  const meilleure = (l: number[]) => l.reduce((m, i) => (m < 0 || score[i] > score[m] ? i : m), -1);
  const pris: number[] = [];
  for (const de of ["b", "a"] as const) {
    const i = meilleure(phrases.map((p, k) => (p.de === de ? k : -1)).filter((k) => k >= 0));
    if (i >= 0) pris.push(i);
  }
  while (pris.length < MOMENTS.n) {
    const i = meilleure(phrases.map((_, k) => k).filter((k) => !pris.includes(k)));
    if (i < 0) break;
    pris.push(i);
  }
  return pris.sort((x, y) => x - y);
}

/** Le montage d'un duel, vu de l'épisode : ses phrases, quelques visages de ce que la salle y a fait, les moments. */
export function montageDuDuel(
  tours: readonly Pick<TourDuel, "de" | "arme" | "duree" | "texte" | "phrases">[],
  reactions: readonly (ReactionDuel & { prenom: string; figurine: string | null })[],
): Montage {
  const phrases = phrasesDuDebat(tours);
  const vus = phrases.map(() => new Map<string, VisageReaction>());
  for (const r of reactions) {
    const k = phraseDeLaReaction(phrases, r);
    if (k < 0 || vus[k].size >= MOMENTS.visages) continue;
    const cle = `${r.q}:${r.quoi}`;
    if (!vus[k].has(cle)) vus[k].set(cle, { quoi: r.quoi, ...(r.vers ? { vers: r.vers } : {}), prenom: r.prenom, figurine: r.figurine });
  }
  return { phrases: phrases.map((p, i) => ({ ...p, rx: [...vus[i].values()] })), moments: choisirMoments(phrases, reactions) };
}

/** 🚶❤️ Une réaction envoyée avec un geste de la salle (le tour regardé, la seconde de son passage), relue sans confiance. */
export function momentValide(x: unknown, tours: readonly Pick<TourDuel, "de" | "arme" | "duree">[], montreS: (t: Pick<TourDuel, "arme" | "duree">) => number): { de: CoteDuel; s: number } | null {
  const m = x as { de?: unknown; s?: unknown } | null;
  if (!m || (m.de !== "a" && m.de !== "b") || !fini(m.s)) return null;
  const t = tours.find((y) => y.de === m.de);
  if (!t || m.s < 0 || m.s > montreS(t) + 0.5) return null;
  return { de: m.de, s: dixieme(m.s) };
}

export const PHRASES_MOMENTS = {
  fabrique: "🎬 Votre épisode se fait tout seul",
  garde: "✨ ClikMe garde les 3 meilleurs moments",
  debat: (duree: string) => `Le débat · ${duree} · ce que la salle a fait, à la seconde`,
  coupe: "✂️ Coupé entre deux phrases, jamais au milieu",
  episode: "🎬 L’épisode",
  toutSeul: (duree: string) => `${duree} · il se fait tout seul`,
  juge: "Rien n’est jugé : seulement ce que la salle a fait.",
  passer: "Passer",
  moment: (n: number, total: number) => `✨ Moment ${n}/${total}`,
  passeChez: (prenom: string, chez: string) => (prenom ? `🚶 ${prenom} passe chez ${chez}` : `🚶 passe chez ${chez}`),
  coeurA: (prenom: string, a: string) => (prenom ? `❤️ ${prenom} · à ${a}` : `❤️ à ${a}`),
} as const;
