/**
 * 🌃 LA CHASSE SANS SORTIR : la ville dessinée où l'on joue seul (`docs/univers/chasse.md` § 4). Huit avenues, quatre rues en cercle,
 * et on ne marche que dans les rues. Un pas de la ville dessinée vaut 18,75 m : le terrain de trois cents mètres va jusqu'à la dernière.
 *
 * Et la tête des Mini-moi tenus par le jeu : ils ne savent que ce qu'un joueur saurait à leur place. Pur, essayé par
 * `scripts/verifier-chasse.mjs`.
 */
import type { Lieu } from "./chasse";

export const PAS = 18.75;
/** Les rues en cercle, du bord de la place jusqu'au dernier tour (en pas). */
export const CERCLES = [4, 7.4, 11, 14.6];
const AVENUES = 8;
const angle = (j: number) => ((j + 0.5) * Math.PI) / 4;
/** La caméra qui a pris la photo de la ville : où tombe ce lieu sur l'image (de 0 à 1), et sa taille à cet endroit. */
const CAM = [
  [2.44444, 0, 0],
  [0, 1.9456, 1.751],
  [0, 0.6054, 42.0058],
];
export function surImage(l: Lieu): { u: number; v: number; e: number } {
  const x = l.x / PAS;
  const y = l.y / PAS;
  const w = CAM[2][1] * y + CAM[2][2];
  return { u: ((CAM[0][0] * x) / w + 1) / 2, v: (1 - (CAM[1][1] * y + CAM[1][2]) / w) / 2, e: 42 / w };
}
export function depuisImage(u: number, v: number): Lieu {
  const k = 1 - 2 * v;
  const y = (k * CAM[2][2] - CAM[1][2]) / (CAM[1][1] - k * CAM[2][1]);
  const x = ((2 * u - 1) * (CAM[2][1] * y + CAM[2][2])) / CAM[0][0];
  return { x: x * PAS, y: y * PAS };
}

/** Un endroit de la ville : sur une avenue (le rayon bouge) ou sur une rue en cercle (l'angle bouge). */
export type Place = { a: number; r: number };
const TOUR = Math.PI * 2;
const tourner = (a: number) => ((a % TOUR) + TOUR) % TOUR;
const ecartA = (a: number, b: number) => {
  const d = tourner(b - a);
  return d > Math.PI ? d - TOUR : d;
};
export const enLieu = (p: Place): Lieu => ({ x: p.r * Math.cos(p.a) * PAS, y: p.r * Math.sin(p.a) * PAS });
const avenueLaPlusProche = (a: number) => angle(Math.round(tourner(a) / (Math.PI / 4) - 0.5));
const surAvenue = (p: Place) => Math.abs(ecartA(p.a, avenueLaPlusProche(p.a))) < 1e-6;

/** Le point des rues le plus proche de là où l'on a touché. */
export function dansLaRue(l: Lieu): Place {
  const r = Math.min(CERCLES[3], Math.hypot(l.x, l.y) / PAS);
  const a = tourner(Math.atan2(l.y, l.x));
  const c = CERCLES.reduce((m, x) => (Math.abs(x - r) < Math.abs(m - r) ? x : m));
  const av = avenueLaPlusProche(a);
  const versCercle = Math.abs(c - r);
  const versAvenue = Math.abs(ecartA(a, av)) * r;
  return versAvenue < versCercle && r > CERCLES[0] ? { a: tourner(av), r } : { a, r: c };
}

/** Le chemin le plus court par les rues, en lieux à suivre l'un après l'autre (les arcs sont coupés en petits bouts). */
export function chemin(de: Place, a: Place): { lieux: Place[]; long: number } {
  // (du départ : soit on suit son avenue vers un cercle, soit on suit son cercle vers une avenue)
  const sorties = (p: Place): Place[] => {
    const r: Place[] = [];
    const c = CERCLES.find((x) => Math.abs(x - p.r) < 1e-6);
    if (c !== undefined) for (const s of [Math.floor, Math.ceil]) r.push({ a: tourner(angle(s(tourner(p.a) / (Math.PI / 4) - 0.5))), r: c });
    if (surAvenue(p)) {
      const dessous = CERCLES.findLast((x) => x < p.r - 1e-6);
      const dessus = CERCLES.find((x) => x > p.r + 1e-6);
      for (const x of [dessous, dessus]) if (x !== undefined) r.push({ a: p.a, r: x });
    }
    return r;
  };
  const cout = (p: Place, q: Place) => (Math.abs(p.r - q.r) < 1e-6 ? Math.abs(ecartA(p.a, q.a)) * p.r : Math.abs(p.r - q.r));
  const direct = (p: Place, q: Place) => {
    if (Math.abs(p.r - q.r) < 1e-6 && CERCLES.some((c) => Math.abs(c - p.r) < 1e-6)) return Math.abs(ecartA(p.a, q.a)) <= Math.PI / 4 + 1e-6;
    return Math.abs(ecartA(p.a, q.a)) < 1e-6 && surAvenue(p);
  };
  const noeuds: Place[] = [];
  for (let j = 0; j < AVENUES; j++) for (const r of CERCLES) noeuds.push({ a: tourner(angle(j)), r });
  const P = [de, ...noeuds, a];
  const fin = P.length - 1;
  const voisins = (i: number): number[] => {
    const v: number[] = [];
    if (i === 0 || i === fin) {
      for (const s of sorties(P[i])) v.push(1 + noeuds.findIndex((n) => Math.abs(n.r - s.r) < 1e-6 && Math.abs(ecartA(n.a, s.a)) < 1e-4));
    } else {
      const j = Math.floor((i - 1) / 4);
      const k = (i - 1) % 4;
      v.push(1 + ((j + 1) % 8) * 4 + k, 1 + ((j + 7) % 8) * 4 + k);
      if (k) v.push(i - 1);
      if (k < 3) v.push(i + 1);
    }
    return v.filter((x) => x > 0);
  };
  const versFin = new Set(voisins(fin));
  const d = P.map((_, i) => (i ? Infinity : 0));
  const avant = P.map(() => -1);
  const reste = new Set(P.keys());
  while (reste.size) {
    let i = -1;
    for (const x of reste) if (i < 0 || d[x] < d[i]) i = x;
    reste.delete(i);
    if (i === fin || d[i] === Infinity) break;
    const suite = voisins(i);
    if (versFin.has(i) || (i === 0 && direct(de, a))) suite.push(fin);
    for (const x of suite) {
      const n = d[i] + cout(P[i], P[x]);
      if (n < d[x] - 1e-9) {
        d[x] = n;
        avant[x] = i;
      }
    }
  }
  const ordre: Place[] = [];
  for (let i = fin; i > 0; i = avant[i]) ordre.unshift(P[i]);
  const lieux: Place[] = [];
  let p = de;
  for (const q of ordre) {
    const da = ecartA(p.a, q.a);
    const n = Math.max(1, Math.ceil(Math.abs(da) / 0.12));
    for (let i = 1; i <= n; i++) lieux.push({ a: tourner(p.a + (da * i) / n), r: p.r + ((q.r - p.r) * i) / n });
    p = q;
  }
  return { lieux, long: d[fin] * PAS };
}

/** Quelqu'un qui marche dans cette ville : on lui dit où aller et à quelle allure (en mètres par seconde de jeu). */
export class Marcheur {
  suite: Place[] = [];
  /** vers la gauche ou vers la droite de l'image, pour le retourner */
  sens = 1;
  constructor(public place: Place, public allure = 1.4) {}
  get lieu(): Lieu {
    return enLieu(this.place);
  }
  get but(): Place | null {
    return this.suite.at(-1) ?? null;
  }
  aller(a: Place) {
    this.suite = chemin(this.place, a).lieux;
  }
  avancer(s: number) {
    let reste = s * this.allure;
    while (reste > 0 && this.suite.length) {
      const ici = this.lieu;
      const q = enLieu(this.suite[0]);
      const d = Math.hypot(q.x - ici.x, q.y - ici.y);
      if (Math.abs(q.x - ici.x) > 0.5) this.sens = q.x > ici.x ? 1 : -1;
      if (d <= reste) {
        this.place = this.suite.shift() as Place;
        reste -= d;
      } else {
        const u = reste / d;
        this.place = { a: tourner(this.place.a + ecartA(this.place.a, this.suite[0].a) * u), r: this.place.r + (this.suite[0].r - this.place.r) * u };
        reste = 0;
      }
    }
  }
}

// ─── les directions qu'on se dit : 0 au nord, puis est, sud, ouest ───
export const CAPS = ["au nord", "à l’est", "au sud", "à l’ouest"] as const;
export const capDe = (l: Lieu): number => Math.round(((Math.atan2(l.x, l.y) * 180) / Math.PI + 360) / 90) % 4;
export const oppose = (c: number): number => (c + 2) % 4;

/** Un endroit au hasard, du côté annoncé, sans sortir du terrain. */
export function versLe(cap: number | null, rayon: number, hasard: () => number): Place {
  const r = Math.max(CERCLES[0], ...CERCLES.filter((c) => c * PAS <= rayon - 8 && hasard() < 0.75));
  const a = cap === null ? hasard() * TOUR : Math.PI / 2 - (cap * Math.PI) / 2 + (hasard() - 0.5) * 1.3;
  return { a: tourner(a), r };
}
/** L'endroit des rues le plus loin de ceux qui me cherchent (et pas trop loin de moi, sinon je n'y arriverai pas). */
export function fuir(ici: Lieu, dangers: readonly Lieu[], rayon: number, hasard: () => number): Place {
  let mieux: Place = { a: 0, r: CERCLES[0] };
  let note = -Infinity;
  for (let j = 0; j < AVENUES * 2; j++)
    for (const r of CERCLES) {
      if (r * PAS > rayon - 8) continue;
      const p = { a: tourner((j * Math.PI) / 8 + Math.PI / 8), r };
      const l = enLieu(p);
      const d = Math.min(220, ...dangers.map((x) => Math.hypot(x.x - l.x, x.y - l.y)));
      // (ne pas passer devant eux pour s'enfuir)
      const frole = Math.min(120, ...dangers.map((x) => Math.hypot(x.x - (ici.x + l.x) / 2, x.y - (ici.y + l.y) / 2)));
      const n = d + frole * 0.8 - Math.hypot(l.x - ici.x, l.y - ici.y) * 0.25 + hasard() * 50;
      if (n > note) {
        note = n;
        mieux = p;
      }
    }
  return mieux;
}
/** Il a dit une direction ; la ville vient de montrer la vraie. Deux points : il s'est trompé de côté ; zéro : il avait presque raison. */
export const ment = (dit: number, vrai: number): boolean => oppose(dit) === vrai;
