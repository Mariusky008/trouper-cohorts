/**
 * ✂️ NETTOYER LE DÉTOURAGE D'UNE FIGURINE (8 décembre 2026, le propriétaire, sur la caméra de « 🎥 Ma vidéo » : « ma figurine
 * est mal détourée : on voit du blanc entre les jambes, et autour de la figurine ce n'est pas parfait non plus »).
 *
 * Le moteur d'image rend sa figurine debout sur un fond transparent, mais il laisse parfois le blanc de son fond : un liseré
 * clair tout autour, et des trous fermés (entre les jambes, sous un bras) restés blancs. Trois passes, sur les pixels :
 *   1. le blanc relié au transparent devient transparent : le blanc franc (le fond) de proche en proche, aussi loin qu'il va
 *      (un trou entre les jambes qui touche le dehors) ; le simplement clair, seulement sur deux pixels (le liseré) — une
 *      basket blanche, ombrée, n'est jamais mangée ;
 *   2. un grand trou blanc fermé, très blanc et sans relief (le fond, pas un vêtement : un tee-shirt blanc a des ombres),
 *      devient transparent ;
 *   3. le bord : un pixel clair et pâle qui touche le transparent est presque effacé (plus de halo).
 *
 * Pur (des octets RGBA, largeur, hauteur), essayé par `scripts/verifier-detourage.mjs`.
 */

export const DETOURAGE = {
  /** passe 1 : le blanc franc du fond (aussi loin qu'il va), et le liseré clair (deux pixels au plus) */
  clairFond: 240,
  paleFond: 16,
  clairDehors: 218,
  paleDehors: 34,
  lisere: 2,
  /** passe 2 : un trou fermé — bien plus blanc, sans couleur, et assez grand */
  clairTrou: 238,
  paleTrou: 18,
  moyenneTrou: 245,
  trouMin: 0.0012,
  /** passe 3 : le bord */
  clairBord: 196,
  paleBord: 46,
} as const;

/** Nettoie en place ; rend le nombre de pixels effacés. */
export function nettoyerDetourage(d: Uint8ClampedArray, w: number, h: number): number {
  const n = w * h;
  if (d.length < n * 4 || n === 0) return 0;
  const min3 = (i: number) => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const pale = (i: number) => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) - min3(i);
  const vide = (i: number) => d[i * 4 + 3] < 16;
  let effaces = 0;
  const pile = new Int32Array(n);
  const vu = new Uint8Array(n);

  // 1. depuis tout le transparent : le blanc qui le touche, de proche en proche
  let haut = 0;
  for (let i = 0; i < n; i++)
    if (vide(i)) {
      vu[i] = 1;
      pile[haut++] = i;
    }
  // (une image sans aucun transparent : ses bords comptent comme le dehors)
  if (haut === 0)
    for (let i = 0; i < n; i++) {
      const x = i % w;
      const y = (i - x) / w;
      if ((x === 0 || y === 0 || x === w - 1 || y === h - 1) && min3(i) >= DETOURAGE.clairDehors && pale(i) <= DETOURAGE.paleDehors) {
        vu[i] = 1;
        d[i * 4 + 3] = 0;
        effaces++;
        pile[haut++] = i;
      }
    }
  // (`prof` : à combien de pixels clairs du dehors ; le blanc franc la remet à zéro)
  const prof = new Uint8Array(n);
  while (haut > 0) {
    const i = pile[--haut];
    const x = i % w;
    const voisins = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
    for (const j of voisins) {
      if (j < 0 || j >= n || vu[j] || vide(j)) continue;
      const fond = min3(j) >= DETOURAGE.clairFond && pale(j) <= DETOURAGE.paleFond;
      const clair = min3(j) >= DETOURAGE.clairDehors && pale(j) <= DETOURAGE.paleDehors;
      const p = fond ? 0 : prof[i] + 1;
      if (!fond && (!clair || p > DETOURAGE.lisere)) continue;
      vu[j] = 1;
      prof[j] = p;
      d[j * 4 + 3] = 0;
      effaces++;
      pile[haut++] = j;
    }
  }

  // 2. les trous blancs fermés, grands, très blancs et sans relief
  const groupe = new Uint8Array(n);
  const seuil = Math.max(60, Math.round(n * DETOURAGE.trouMin));
  const membres: number[] = [];
  const blancTrou = (i: number) => !vide(i) && min3(i) >= DETOURAGE.clairTrou && pale(i) <= DETOURAGE.paleTrou;
  for (let i0 = 0; i0 < n; i0++) {
    if (groupe[i0] || !blancTrou(i0)) continue;
    membres.length = 0;
    let somme = 0;
    groupe[i0] = 1;
    haut = 0;
    pile[haut++] = i0;
    while (haut > 0) {
      const i = pile[--haut];
      membres.push(i);
      somme += min3(i);
      const x = i % w;
      const voisins = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of voisins) {
        if (j < 0 || j >= n || groupe[j] || !blancTrou(j)) continue;
        groupe[j] = 1;
        pile[haut++] = j;
      }
    }
    if (membres.length >= seuil && somme / membres.length >= DETOURAGE.moyenneTrou) {
      for (const i of membres) d[i * 4 + 3] = 0;
      effaces += membres.length;
    }
  }

  // 3. le bord : clair, pâle, contre le transparent — presque effacé
  const bord: number[] = [];
  for (let i = 0; i < n; i++) {
    if (vide(i) || min3(i) < DETOURAGE.clairBord || pale(i) > DETOURAGE.paleBord) continue;
    const x = i % w;
    if ((x > 0 && vide(i - 1)) || (x < w - 1 && vide(i + 1)) || (i >= w && vide(i - w)) || (i + w < n && vide(i + w))) bord.push(i);
  }
  for (const i of bord) d[i * 4 + 3] = Math.round(d[i * 4 + 3] * 0.25);
  return effaces + bord.length;
}
