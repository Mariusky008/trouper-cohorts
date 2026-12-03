/**
 * ⚡ LA FRISE DES MOMENTS (phase 1, lot P2 — `docs/univers/suite.md`, 2.1 ; 3 décembre 2026).
 *
 * La barre de lecture de la carte porte de petits repères 😂 ❤️ ⚡ aux secondes où les gens ont réagi, comme les
 * chapitres d'une vidéo : on voit où, jamais ce qui s'y passe. Un ⚡ marque un moment qui divise : au même passage, des
 * réactions opposées (😂 contre 😠, ❤️ contre 🤔, 👏 contre 😠). Le plus fort des ⚡ est annoncé pendant les premières
 * secondes (« ⚡ à 1:14, la salle se coupe en deux »).
 *
 * Jamais un chiffre inventé : ce sont les vraies réactions ClikMe de la maison (une personne compte une fois par passage
 * et par réaction) ; sans assez de monde sur la vidéo, pas de frise. Pur, partagé, essayé par `scripts/verifier-frise.mjs`.
 */
import { REACTIONS_SALON, type CleReaction } from "./salons-ouverts";

export const FRISE = {
  /** la largeur d'un passage, en secondes : les réactions qui suivent la première de moins de 3 s se regroupent */
  passage: 3,
  /** sans au moins autant de personnes différentes sur la vidéo, pas de frise */
  personnesMin: 3,
  /** un repère : au moins autant de personnes sur ce passage */
  parRepere: 2,
  /** les repères montrés, au plus (les plus fournis) */
  reperesMax: 12,
  /** le bandeau des premières secondes : montré jusqu'à cette seconde de la vidéo */
  bandeauJusqua: 6,
  /** les têtes montrées de chaque côté, dans le bandeau */
  tetesParCote: 3,
} as const;

/** Les paires qui s'opposent (la règle 2.1 du cahier). */
export const OPPOSEES: readonly (readonly [CleReaction, CleReaction])[] = [
  ["rire", "fache"],
  ["coeur", "reflexion"],
  ["bravo", "fache"],
];

export type LigneFrise = { q: string; t: number; cle: string };
export type RepereFrise = { t: number; e: string; divise?: true };
export type FortFrise = { t: number; cotes: [{ e: string; qs: string[] }, { e: string; qs: string[] }] };
export type Frise = { reperes: RepereFrise[]; fort?: FortFrise; personnes: number };

const emoji = (cle: string) => REACTIONS_SALON.find((r) => r.cle === cle)?.e ?? "";

/** La frise d'une vidéo, à partir de ses vraies réactions ; `null` : pas assez de monde. */
export function calculerFrise(lignes: LigneFrise[]): Frise | null {
  const ok = lignes.filter((l) => l.q && emoji(l.cle) && Number.isFinite(l.t) && l.t >= 0);
  const personnes = new Set(ok.map((l) => l.q)).size;
  if (personnes < FRISE.personnesMin) return null;
  // (par passage : les réactions qui se suivent à moins de `passage` secondes de la première du passage ; qui a eu quelle
  //  réaction — une personne compte une fois par réaction)
  const passages = new Map<number, Map<string, Set<string>>>();
  let debut = -Infinity;
  for (const l of [...ok].sort((a, b) => a.t - b.t)) {
    const s = Math.floor(l.t);
    if (s > debut + FRISE.passage) debut = s;
    const parCle = passages.get(debut) ?? new Map<string, Set<string>>();
    const qs = parCle.get(l.cle) ?? new Set<string>();
    qs.add(l.q);
    parCle.set(l.cle, qs);
    passages.set(debut, parCle);
  }
  const candidats: (RepereFrise & { n: number; fort?: FortFrise; poids: number })[] = [];
  for (const [t, parCle] of passages) {
    const tous = new Set([...parCle.values()].flatMap((x) => [...x]));
    if (tous.size < FRISE.parRepere) continue;
    // (⚡ la paire opposée la plus fournie, chaque côté avec au moins une personne qui n'est pas de l'autre)
    let fort: FortFrise | undefined;
    let poids = 0;
    for (const [a, b] of OPPOSEES) {
      const qa = [...(parCle.get(a) ?? [])].filter((q) => !parCle.get(b)?.has(q));
      const qb = [...(parCle.get(b) ?? [])].filter((q) => !parCle.get(a)?.has(q));
      if (!qa.length || !qb.length) continue;
      const w = qa.length + qb.length;
      if (w > poids) {
        poids = w;
        fort = { t, cotes: [{ e: emoji(a), qs: qa.sort() }, { e: emoji(b), qs: qb.sort() }] };
      }
    }
    // (sinon, la réaction la plus partagée du passage ; à égalité, l'ordre des réactions)
    const dominante = [...parCle.entries()].sort((x, y) => y[1].size - x[1].size || REACTIONS_SALON.findIndex((r) => r.cle === x[0]) - REACTIONS_SALON.findIndex((r) => r.cle === y[0]))[0];
    candidats.push(fort ? { t, e: "⚡", divise: true, n: tous.size, fort, poids } : { t, e: emoji(dominante[0]), n: tous.size, poids: 0 });
  }
  if (!candidats.length) return { reperes: [], personnes };
  const gardes = [...candidats].sort((a, b) => Number(Boolean(b.divise)) - Number(Boolean(a.divise)) || b.n - a.n || a.t - b.t).slice(0, FRISE.reperesMax);
  const fortest = gardes.filter((x) => x.fort).sort((a, b) => b.poids - a.poids || b.n - a.n || a.t - b.t)[0]?.fort;
  return {
    reperes: gardes.sort((a, b) => a.t - b.t).map(({ t, e, divise }) => ({ t, e, ...(divise ? { divise } : {}) })),
    ...(fortest ? { fort: fortest } : {}),
    personnes,
  };
}

/** « 1:14 » */
export const minuteFrise = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export const PHRASES_FRISE = {
  bandeau: (t: number) => `⚡ à ${minuteFrise(t)}, la salle se coupe en deux`,
  repere: (e: string, t: number) => `${e} à ${minuteFrise(t)}`,
  barre: "Les moments de la vidéo",
} as const;
