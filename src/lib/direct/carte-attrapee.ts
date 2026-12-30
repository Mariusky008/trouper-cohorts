/**
 * ✋ LA CARTE QU'ON ATTRAPE (`docs/univers/onglet-mini-moi.md` § 4 bis, maquette https://claude.ai/artifact/FPhjPXBi5m4CeH8YZ1GRsd, validée
 * par le propriétaire le 29 décembre 2026) : un Mini-moi dont le geste attrape un message est filmé avec une carte vierge, rose fluo
 * (#FF00FF). Comme le fond vert, ce rose se retrouve dans l'image : on le repeint de la couleur du message, on sait où il est, et ce
 * qui passe devant lui, ce sont ses doigts. Rien n'est calculé sur le serveur.
 */
/** Le rose qui dépasse le vert : au-delà de `PLEIN`, c’est la carte. Mesuré sur une vraie vidéo (30 décembre 2026) : demandée en #FF00FF, elle sort en (216, 48, 158), entre 74 et 118. Sans carte, rien ne passe 12. */
export const ROSE = { DEBUT: 35, PLEIN: 72 } as const;
/** Moins que ça dans l'image : pas de carte. */
const PART = 0.003;

export type Carte = { g: number; d: number; haut: number; bas: number };
/** Là où la carte touchait le vert, les deux se mêlent en un trait gris : une fois tous les deux partis, il part aussi. */
function sansLisere(p: Uint8ClampedArray, w: number, h: number) {
  const vide = new Uint8Array(w * h);
  for (let k = 0; k < vide.length; k++) vide[k] = p[k * 4 + 3] < 40 ? 1 : 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (vide[k]) continue;
      // (du vide des deux côtés, à trois points au plus : trop fin pour être lui)
      const [g, d] = [Math.max(0, x - 3), Math.min(w - 1, x + 3)];
      const [a, b] = [Math.max(0, y - 3), Math.min(h - 1, y + 3)];
      if ((vide[y * w + g] && vide[y * w + d]) || (vide[a * w + x] && vide[b * w + x])) p[k * 4 + 3] = 0;
    }
}
/** Repeint la carte (RGBA, sur place) et dit où elle est. `cachee` : le message n'est pas encore arrivé, sa main est vide. */
export function repeindreCarte(p: Uint8ClampedArray, w: number, h: number, couleur: readonly [number, number, number], cachee = false): Carte | null {
  const { DEBUT, PLEIN } = ROSE;
  const lignes = new Uint16Array(h);
  const colonnes = new Uint16Array(w);
  let n = 0;
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      if (!p[i + 3]) continue;
      const m = Math.min(p[i], p[i + 2]) - p[i + 1];
      if (m <= DEBUT) continue;
      const t = Math.min(1, (m - DEBUT) / (PLEIN - DEBUT));
      if (t === 1) {
        n++;
        lignes[y]++;
        colonnes[x]++;
      }
      const clair = Math.max(0.84, Math.max(p[i], p[i + 2]) / 255);
      // (au bord : ce qui reste, sans le rose)
      for (const k of [0, 1, 2] as const) p[i + k] = couleur[k] * clair * t + (k === 1 ? p[i + 1] : p[i + k] - m) * (1 - t);
      if (cachee) p[i + 3] *= 1 - t;
    }
  if (n < PART * w * h) return null;
  if (cachee) sansLisere(p, w, h);
  // (quelques points perdus ne font pas une carte plus grande)
  const [g, d, haut, bas] = [colonnes.findIndex((c) => c > 3), colonnes.findLastIndex((c) => c > 3), lignes.findIndex((c) => c > 3), lignes.findLastIndex((c) => c > 3)];
  return g < 0 || haut < 0 ? null : { g, d, haut, bas };
}

/** Elle passe devant lui : autour d'elle, plus de la moitié est lui (mesuré : 0,28 tenue à côté, 0,4 en l'air, 0,6 à 0,68 devant sa tête). À lire AVANT de la repeindre. */
export function devantLui(p: Uint8ClampedArray, w: number, h: number): boolean {
  const estCarte = (k: number) => p[k * 4 + 3] > 0 && Math.min(p[k * 4], p[k * 4 + 2]) - p[k * 4 + 1] >= ROSE.PLEIN;
  let [lui, tour] = [0, 0];
  for (let y = 5; y < h - 5; y++)
    for (let x = 5; x < w - 5; x++) {
      const k = y * w + x;
      if (!estCarte(k)) continue;
      for (const v of [k - 5, k + 5, k - 5 * w, k + 5 * w]) {
        if (estCarte(v)) continue;
        tour++;
        if (p[v * 4 + 3] > 128) lui++;
      }
    }
  return lui > tour * 0.56;
}

/** Ses doigts : ce qui, entre deux bords de la carte, n'est pas elle. À lire AVANT de la repeindre. */
export function doigtsDevant(p: Uint8ClampedArray, w: number, h: number): { points: Uint8ClampedArray<ArrayBuffer>; g: number; haut: number; l: number; h: number; de: number; a: number } | null {
  const estCarte = (i: number) => p[i + 3] > 0 && Math.min(p[i], p[i + 2]) - p[i + 1] >= ROSE.PLEIN;
  const [g0, d0] = [new Int16Array(h).fill(-1), new Int16Array(h)];
  const [h0, b0] = [new Int16Array(w).fill(-1), new Int16Array(w)];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (estCarte((y * w + x) * 4)) {
        if (g0[y] < 0) g0[y] = x;
        d0[y] = x;
        if (h0[x] < 0) h0[x] = y;
        b0[x] = y;
      }
  const devant: number[] = [];
  const la = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // (un doigt qui vient du bord coupe la carte dans un seul sens)
      if (!(g0[y] >= 0 && x > g0[y] && x < d0[y]) && !(h0[x] >= 0 && y > h0[x] && y < b0[x])) continue;
      const i = (y * w + x) * 4;
      if (p[i + 3] < 60 || estCarte(i)) continue;
      devant.push(i);
      la[i / 4] = 1;
    }
  }
  // (le bord flou de la carte fait un trait fin : un doigt est plus épais)
  let [g, d, haut, bas] = [w, -1, h, -1];
  let epais = 0;
  for (const i of devant) {
    const k = i / 4;
    const [x, y] = [k % w, Math.floor(k / w)];
    if (x < 2 || y < 2 || x > w - 3 || y > h - 3 || !la[k - 2] || !la[k + 2] || !la[k - 2 * w] || !la[k + 2 * w]) continue;
    epais++;
    if (x - 2 < g) g = x - 2;
    if (x + 2 > d) d = x + 2;
    if (y - 2 < haut) haut = y - 2;
    if (y + 2 > bas) bas = y + 2;
  }
  if (epais < 6) return null;
  const [l, hh] = [d - g + 1, bas - haut + 1];
  const points = new Uint8ClampedArray(l * hh * 4);
  for (const i of devant) {
    const [x, y] = [(i / 4) % w, Math.floor(i / 4 / w)];
    if (x < g || x > d || y < haut || y > bas) continue;
    const k = ((y - haut) * l + x - g) * 4;
    const m = Math.max(0, Math.min(p[i], p[i + 2]) - p[i + 1] - ROSE.DEBUT);
    points.set([p[i] - m, p[i + 1], p[i + 2] - m, m ? 255 * (1 - m / (ROSE.PLEIN - ROSE.DEBUT)) : p[i + 3]], k);
  }
  return { points, g, haut, l, h: hh, de: haut, a: bas };
}
