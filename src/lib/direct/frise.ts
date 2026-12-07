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
 *
 * 🎚️ La courbe des émotions (la partie 1 du 1er décembre, `suite.md` 4.4 ; maquette validée le 6 décembre 2026,
 * https://claude.ai/artifact/HyJUNXPXDiGintX39fACXN) : dans la salle ouverte, sous la vidéo, à la place de la barre de
 * lecture. Chaque passage où quelqu'un a réagi y fait une bosse par réaction (ses deux plus partagées), à la couleur de
 * l'émotion, haute de sa part rapportée au passage le plus fourni : une forme, jamais un chiffre. (7 décembre 2026, le
 * propriétaire : « la courbe, je ne la vois pas sur les vidéos » — elle attendait trois personnes sur la vidéo : dans la
 * salle, le téléphone la dessine aussi avec ce qu'il a déjà, ceux d'avant et moi, `friseDeLaSalle`.)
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
  /** 🎚️ la courbe : les passages dessinés, au plus (les plus fournis) */
  passagesCourbe: 80,
  /** 🎚️ … et les réactions par passage (les plus partagées) */
  bossesParPassage: 2,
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
/** 🎚️ Une bosse de la courbe : un passage (`t`), une réaction, sa hauteur de 0 à 1 (rapportée au passage le plus fourni). */
export type BosseCourbe = { t: number; cle: string; p: number };
/** (`courbe`, `unite` : la courbe des émotions ; `unite`, la hauteur d'une seule personne — pour les réactions qui arrivent
 * en direct ; jamais montrée) */
export type Frise = { reperes: RepereFrise[]; fort?: FortFrise; personnes: number; courbe?: BosseCourbe[]; unite?: number };

const emoji = (cle: string) => REACTIONS_SALON.find((r) => r.cle === cle)?.e ?? "";

/** Les seuils de la frise (ceux de la carte par défaut ; la salle en a d'autres, `friseDeLaSalle`). */
export type SeuilsFrise = { personnesMin: number; parRepere: number; reperesMax: number };

/** La frise d'une vidéo, à partir de ses vraies réactions ; `null` : pas assez de monde. */
export function calculerFrise(lignes: LigneFrise[], seuils: SeuilsFrise = FRISE): Frise | null {
  const ok = lignes.filter((l) => l.q && emoji(l.cle) && Number.isFinite(l.t) && l.t >= 0);
  const personnes = new Set(ok.map((l) => l.q)).size;
  if (!personnes || personnes < seuils.personnesMin) return null;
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
    if (tous.size < seuils.parRepere) continue;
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
  // (🎚️ la courbe : chaque passage où quelqu'un a réagi, ses deux réactions les plus partagées, rapportées au passage le plus
  //  fourni)
  const ordre = (cle: string) => REACTIONS_SALON.findIndex((r) => r.cle === cle);
  const fournis = [...passages.entries()].map(([t, parCle]) => ({ t, parCle, n: new Set([...parCle.values()].flatMap((x) => [...x])).size }));
  const max = Math.max(1, ...fournis.map((x) => x.n));
  const courbe = fournis
    .sort((a, b) => b.n - a.n || a.t - b.t)
    .slice(0, FRISE.passagesCourbe)
    .flatMap(({ t, parCle }) =>
      [...parCle.entries()]
        .sort((a, b) => b[1].size - a[1].size || ordre(a[0]) - ordre(b[0]))
        .slice(0, FRISE.bossesParPassage)
        .map(([cle, qs]) => ({ t, cle, p: Math.round((qs.size / max) * 100) / 100 })),
    )
    .sort((a, b) => a.t - b.t || ordre(a.cle) - ordre(b.cle));
  const unite = Math.round((1 / max) * 100) / 100;
  if (!candidats.length) return { reperes: [], personnes, courbe, unite };
  const gardes = [...candidats].sort((a, b) => Number(Boolean(b.divise)) - Number(Boolean(a.divise)) || b.n - a.n || a.t - b.t).slice(0, seuils.reperesMax);
  const fortest = gardes.filter((x) => x.fort).sort((a, b) => b.poids - a.poids || b.n - a.n || a.t - b.t)[0]?.fort;
  return {
    reperes: gardes.sort((a, b) => a.t - b.t).map(({ t, e, divise }) => ({ t, e, ...(divise ? { divise } : {}) })),
    ...(fortest ? { fort: fortest } : {}),
    personnes,
    courbe,
    unite,
  };
}

/**
 * 🎚️ (7 décembre 2026) La frise de la salle ouverte, pour la courbe des émotions : celle de la maison quand elle existe
 * (au moins trois personnes, `calculerFrise`) ; sinon, dessinée sur le téléphone avec ce qu'il a déjà — les réactions de
 * ceux qui l'ont vue avant (rejouées à leur seconde) et les miennes —, dès la première, et six repères au plus. Jamais une
 * réaction inventée.
 */
export function friseDeLaSalle(maison: Frise | null | undefined, avant: readonly { cle: string; reactions: readonly { t: number; cle: string }[] }[], miennes: readonly { t: number; cle: string }[]): Frise | null {
  if (maison) return maison;
  const lignes: LigneFrise[] = [...avant.flatMap((a) => a.reactions.map((r) => ({ q: a.cle, t: r.t, cle: r.cle }))), ...miennes.map((r) => ({ q: "toi", t: r.t, cle: r.cle }))];
  return calculerFrise(lignes, { personnesMin: 1, parRepere: 1, reperesMax: 6 });
}

/** « 1:14 » */
export const minuteFrise = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

export const PHRASES_FRISE = {
  bandeau: (t: number) => `⚡ à ${minuteFrise(t)}, la salle se coupe en deux`,
  repere: (e: string, t: number) => `${e} à ${minuteFrise(t)}`,
  barre: "Les moments de la vidéo",
  /** 🎚️ la courbe des émotions */
  courbe: "Les émotions de la vidéo : touche un moment pour le revoir",
} as const;
