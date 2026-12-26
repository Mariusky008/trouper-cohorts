/** 🔤 Les lettres de l'immeuble (`immeuble.ts`) : une fenêtre par point, sept étages de haut ; au plus trois lignes à la fois. */

export const COLONNES = 57;
const LETTRES: Record<string, string> = {
  A: "0110 1001 1001 1111 1001 1001 1001",
  B: "1110 1001 1001 1110 1001 1001 1110",
  C: "0111 1000 1000 1000 1000 1000 0111",
  D: "1110 1001 1001 1001 1001 1001 1110",
  E: "1111 1000 1000 1110 1000 1000 1111",
  F: "1111 1000 1000 1110 1000 1000 1000",
  G: "0111 1000 1000 1011 1001 1001 0111",
  H: "1001 1001 1001 1111 1001 1001 1001",
  I: "1 1 1 1 1 1 1",
  J: "0011 0001 0001 0001 0001 1001 0110",
  K: "1001 1001 1010 1100 1010 1001 1001",
  L: "1000 1000 1000 1000 1000 1000 1111",
  M: "10001 11011 10101 10101 10001 10001 10001",
  N: "10001 11001 11001 10101 10011 10011 10001",
  O: "0110 1001 1001 1001 1001 1001 0110",
  P: "1110 1001 1001 1110 1000 1000 1000",
  Q: "0110 1001 1001 1001 1001 1010 0101",
  R: "1110 1001 1001 1110 1010 1001 1001",
  S: "0111 1000 1000 0110 0001 0001 1110",
  T: "11111 00100 00100 00100 00100 00100 00100",
  U: "1001 1001 1001 1001 1001 1001 0110",
  V: "10001 10001 10001 10001 01010 01010 00100",
  W: "10001 10001 10001 10101 10101 11011 10001",
  X: "10001 10001 01010 00100 01010 10001 10001",
  Y: "10001 10001 01010 00100 00100 00100 00100",
  Z: "1111 0001 0010 0100 1000 1000 1111",
  "0": "0110 1001 1001 1001 1001 1001 0110",
  "1": "010 110 010 010 010 010 111",
  "2": "0110 1001 0001 0010 0100 1000 1111",
  "3": "1110 0001 0001 0110 0001 0001 1110",
  "4": "1001 1001 1001 1111 0001 0001 0001",
  "5": "1111 1000 1110 0001 0001 1001 0110",
  "6": "0110 1000 1000 1110 1001 1001 0110",
  "7": "1111 0001 0010 0010 0100 0100 0100",
  "8": "0110 1001 1001 0110 1001 1001 0110",
  "9": "0110 1001 1001 0111 0001 0001 0110",
  "!": "1 1 1 1 1 0 1",
  "?": "0110 1001 0001 0010 0100 0000 0100",
  "'": "1 1 0 0 0 0 0",
  ".": "0 0 0 0 0 0 1",
  ",": "0 0 0 0 0 1 1",
  "-": "000 000 000 111 000 000 000",
  "♥": "0110110 1111111 1111111 1111111 0111110 0011100 0001000",
};
/** (depuis la lettre d'avant : combien à droite, combien plus bas que son haut) */
const ACCENTS: Record<string, [number, number][]> = { "\u0301": [[2, -2], [3, -3]], "\u0300": [[1, -2], [0, -3]], "\u0302": [[0, -2], [1, -3], [2, -3], [3, -2]], "\u0308": [[0, -2], [3, -2]], "\u0327": [[2, 7]] };
const PAR_LIGNE = 11;
const LIGNES = 3;
const ESPACE = 3;
const PLEIN = COLONNES - 3;

const large = (mot: string) => [...mot].reduce((s, x) => s + (LETTRES[x] ? LETTRES[x].indexOf(" ") + 1 : 0), 0) - 1;
const largeLigne = (mots: string[]) => mots.reduce((s, m) => s + large(m) + ESPACE, -ESPACE);
/** Ses mots, tels que l'immeuble sait les écrire. */
function motsDe(texte: string): string[] {
  const propre = texte
    .replace(/[❤💛🧡💚💙💜🖤🤍🤎💕💖💗💓💞💘😍🥰😘]\uFE0F?/gu, " ♥ ")
    .replace(/œ/gi, "oe")
    .replace(/æ/gi, "ae")
    .replace(/[’‘]/g, "'")
    .replace(/…/g, "...")
    .toUpperCase()
    .normalize("NFD");
  const mots = [...propre].map((x) => (LETTRES[x] || ACCENTS[x] || /\s/.test(x) ? x : /\p{M}/u.test(x) ? "" : " ")).join("").split(/\s+/).filter((m) => large(m) > 0 || m === "I");
  // (un mot plus large que l'immeuble : il se coupe)
  return mots.flatMap((m) => {
    const o: string[] = [];
    let reste = m;
    while (large(reste) > PLEIN) {
      let n = reste.length - 1;
      while (large(`${reste.slice(0, n)}-`) > PLEIN || ACCENTS[reste[n]]) n--;
      o.push(`${reste.slice(0, n)}-`);
      reste = reste.slice(n);
    }
    return [...o, reste];
  });
}
/** Des pages de trois lignes, les plus égales possible. */
function pages(mots: string[]): string[][][] {
  const lignes: string[][] = [];
  // (le moins de lignes, puis la plus longue la plus courte possible)
  const coupe = (max: number) => {
    const o: string[][] = [];
    for (const m of mots) {
      const d = o.at(-1);
      if (d && largeLigne([...d, m]) <= max) d.push(m);
      else o.push([m]);
    }
    return o;
  };
  if (mots.length) {
    const combien = coupe(PLEIN).length;
    let max = Math.max(...mots.map(large));
    while (coupe(max).length > combien) max++;
    lignes.push(...coupe(max));
  }
  const o: string[][][] = [];
  for (let i = 0; i < lignes.length; i += LIGNES) o.push(lignes.slice(i, i + LIGNES));
  return o;
}
/** Les fenêtres à allumer, page par page : [colonne, étage], le premier étage de lettres à `haut`. */
export function fenetresDe(texte: string, haut: number): [number, number][][] {
  return pages(motsDe(texte)).map((lignes) => {
    const p: [number, number][] = [];
    // (peu de mots : deux fois plus gros)
    const k = lignes.length <= 2 && lignes.every((l) => largeLigne(l) * 2 <= PLEIN) ? 2 : 1;
    const point = (x: number, y: number) => {
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) p.push([x * k + a, y * k + b]);
    };
    lignes.forEach((l, i) => {
      let x = 0;
      const deb = p.length;
      for (const mot of l) {
        let avant = 0;
        for (const c of mot) {
          if (ACCENTS[c]) {
            for (const [a, b] of ACCENTS[c]) point(avant + a, i * PAR_LIGNE + b);
            continue;
          }
          const rangs = LETTRES[c].split(" ");
          rangs.forEach((r, j) => [...r].forEach((b, n) => b === "1" && point(x + n, i * PAR_LIGNE + j)));
          avant = x;
          x += rangs[0].length + 1;
        }
        x += ESPACE - 1;
      }
      const gauche = Math.round((COLONNES - largeLigne(l) * k) / 2);
      for (let n = deb; n < p.length; n++) p[n] = [p[n][0] + gauche, haut - p[n][1]];
    });
    return p;
  });
}
