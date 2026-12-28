// 👄 L'ESSAI DU LIVE, SANS TÉLÉPHONE : la bouche se ferme au silence, s'ouvre plus pour « a » que pour « i », s'arrondit pour
// « ou », s'étire pour « i », suit une syllabe en moins de 40 ms, et marche pareil avec un micro faible.
//   node scripts/verifier-live-bouche.mjs            les vérifications
//   node scripts/verifier-live-bouche.mjs voix.wav   en plus : la bouche d'un vrai enregistrement (wav mono 16 bits, 48 kHz)
import { readFileSync } from "node:fs";
import ts from "typescript";

const code = ts.transpileModule(readFileSync(new URL("../src/lib/direct/live-bouche.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { LecteurDeBouche, caseDeBouche } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);

const F = 48_000;
const N = 1024;
/** Le spectre comme le navigateur le donne (fenêtre de Blackman, décibels). */
function spectreDe(onde) {
  const re = new Float64Array(N);
  const im = new Float64Array(N);
  for (let i = 0, j = 0; i < N; i++) {
    re[j] = onde[i] * (0.42 - 0.5 * Math.cos((2 * Math.PI * i) / N) + 0.08 * Math.cos((4 * Math.PI * i) / N));
    let m = N >> 1;
    while (m >= 1 && j & m) {
      j ^= m;
      m >>= 1;
    }
    j |= m;
  }
  for (let l = 2; l <= N; l <<= 1)
    for (let i = 0; i < N; i += l)
      for (let k = 0; k < l / 2; k++) {
        const c = Math.cos((-2 * Math.PI * k) / l);
        const s = Math.sin((-2 * Math.PI * k) / l);
        const a = i + k;
        const b = a + l / 2;
        const x = re[b] * c - im[b] * s;
        const y = re[b] * s + im[b] * c;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
  return Float32Array.from({ length: N / 2 }, (_, i) => 20 * Math.log10(Math.hypot(re[i], im[i]) / N + 1e-10));
}
/** Passe tout un son, une image toutes les 16 ms. */
function lire(son) {
  const l = new LecteurDeBouche();
  const r = [];
  for (let fin = N; fin <= son.length; fin += 768) {
    const onde = son.subarray(fin - N, fin);
    r.push({ t: (fin / F) * 1000, ...l.lire(onde, spectreDe(onde), F, (fin / F) * 1000 + 1) });
  }
  return r;
}
const VOYELLES = { a: [750, 1300, 2500], i: [280, 2250, 3000], ou: [310, 760, 2250], e: [480, 1700, 2450] };
/** Une voyelle chantée simplement : des harmoniques, plus fortes près de ses trois formants. */
function voyelle(v, ms, force = 0.25) {
  const s = new Float32Array(Math.round((ms * F) / 1000));
  for (let h = 1; h * 130 < 5000; h++) {
    const f = h * 130;
    const g = VOYELLES[v].reduce((x, c, i) => x + [1, 0.5, 0.25][i] * Math.exp(-(((f - c) / 110) ** 2)), 0.002);
    for (let i = 0; i < s.length; i++) s[i] += g * Math.sin((2 * Math.PI * f * i) / F + h);
  }
  const max = s.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  return s.map((x) => (x / max) * force);
}
const silence = (ms) => Float32Array.from({ length: Math.round((ms * F) / 1000) }, (_, i) => Math.sin(i * 12.9898) * 1e-4);
const suite = (...x) => {
  const s = new Float32Array(x.reduce((n, y) => n + y.length, 0));
  let o = 0;
  for (const y of x) {
    s.set(y, o);
    o += y.length;
  }
  return s;
};

let rate = 0;
const ok = (vrai, dit) => {
  console.log(vrai ? "  ✓" : "  ✗", dit);
  if (!vrai) rate++;
};
for (const [nom, force] of [["micro normal", 0.25], ["micro faible", 0.03]]) {
  // d'abord un peu de tout (la voix se fait connaître), puis chaque voyelle seule
  const ordre = ["a", "i", "ou", "e", "a", "i", "ou", "e", "a", "ou", "i"];
  const r = lire(suite(silence(400), ...ordre.flatMap((v) => [voyelle(v, 250, force), silence(200)])));
  const milieu = (n) => r.find((x) => x.t >= 400 + n * 450 + 180);
  const [a, ou, i] = [milieu(8), milieu(9), milieu(10)];
  const debut = r.find((x) => x.t > 400 + 8 * 450 && x.ouverture > 0.3)?.t - (400 + 8 * 450);
  ok(r.find((x) => x.t >= 380).ouverture < 0.05 && r.at(-1).ouverture < 0.08, `${nom} : fermée au silence`);
  ok(a.ouverture > i.ouverture + 0.15 && a.ouverture > 0.5, `${nom} : « a » plus ouverte que « i » (${a.ouverture.toFixed(2)} contre ${i.ouverture.toFixed(2)})`);
  ok(ou.forme < -0.4 && i.forme > 0.6, `${nom} : « ou » ronde (${ou.forme.toFixed(2)}), « i » étirée (${i.forme.toFixed(2)})`);
  ok(debut < 40, `${nom} : une syllabe se voit en ${Math.round(debut)} ms`);
}
ok(caseDeBouche({ ouverture: 0.02, forme: 0 }, [0.16, 0.5, 1]) === null && caseDeBouche({ ouverture: 0.9, forme: -1 }, [0.16, 0.5, 1])?.rang === 0, "la case de la planche");

if (process.argv[2]) {
  const b = readFileSync(process.argv[2]);
  const d = b.indexOf("data") + 8;
  const son = Float32Array.from({ length: (b.length - d) >> 1 }, (_, i) => b.readInt16LE(d + i * 2) / 32768);
  const r = lire(son);
  console.log(r.map((x) => (x.ouverture < 0.1 ? "·" : "▁▂▃▄▅▆▇█"[Math.min(7, Math.floor(x.ouverture * 8))])).join(""));
  console.log(r.map((x) => (x.ouverture < 0.1 ? "·" : x.forme < -0.4 ? "o" : x.forme > 0.6 ? "i" : "a")).join(""));
}
process.exit(rate ? 1 : 0);
