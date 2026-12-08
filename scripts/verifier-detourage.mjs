// ✂️ LE DÉTOURAGE DE LA FIGURINE NETTOYÉ (8 décembre 2026), SANS TÉLÉPHONE — `src/app/essai-video/nettoyer-detourage.ts`.
//
// Une figurine dessinée en pixels : un corps brun, deux jambes, un trou blanc fermé entre elles, un liseré blanc autour,
// une basket blanche ombrée qui touche le dehors, un tee-shirt blanc ombré. Ce qui doit partir : le trou, le liseré.
// Ce qui doit rester : le corps, la basket, le tee-shirt.
//
//   node scripts/verifier-detourage.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const js = ts.transpileModule(readFileSync("src/app/essai-video/nettoyer-detourage.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const C = { exports: {} };
new Function("exports", "module", "require", js)(C.exports, C, () => {
  throw new Error("import inattendu");
});
const { nettoyerDetourage } = C.exports;

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const W = 100;
const H = 160;
const d = new Uint8ClampedArray(W * H * 4);
const poser = (x0, y0, x1, y1, rgba) => {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.set(rgba, (y * W + x) * 4);
};
const a = (x, y) => d[(y * W + x) * 4 + 3];
// (le liseré blanc autour du corps, puis le corps)
poser(28, 18, 72, 152, [252, 252, 250, 255]);
poser(30, 20, 70, 150, [120, 80, 50, 255]);
// (le tee-shirt blanc, ombré : des gris clairs, rarement au-dessus de 240)
for (let y = 30; y < 70; y++) for (let x = 35; x < 65; x++) d.set([226 + ((x + y) % 18), 226 + ((x + y) % 18), 228 + ((x + y) % 16), 255], (y * W + x) * 4);
// (entre les jambes : un trou blanc franc, fermé par le corps)
poser(44, 95, 56, 140, [253, 253, 253, 255]);
// (la basket blanche, ombrée, qui touche le dehors en bas à gauche)
for (let y = 140; y < 156; y++) for (let x = 24; x < 40; x++) d.set([215 + ((x * 3 + y) % 22), 214 + ((x * 3 + y) % 22), 212 + ((x * 3 + y) % 22), 255], (y * W + x) * 4);

const n = nettoyerDetourage(d, W, H);
ok(n > 0, `des pixels effacés (${n})`);
ok(a(50, 110) === 0 && a(45, 96) === 0, "le trou blanc entre les jambes : effacé");
ok(a(28, 80) === 0 && a(71, 80) === 0, "le liseré blanc autour : effacé");
ok(a(40, 25) === 255 && a(60, 148) === 255, "le corps : intact");
ok(a(50, 50) === 255 && a(40, 40) === 255, "le tee-shirt blanc ombré : intact");
let basket = 0;
for (let y = 142; y < 154; y++) for (let x = 27; x < 37; x++) if (a(x, y) === 255) basket++;
ok(basket >= 100, `la basket blanche ombrée : gardée (${basket}/120 au cœur)`);
// (une image vide, ou trop courte : rien ne casse)
ok(nettoyerDetourage(new Uint8ClampedArray(0), 0, 0) === 0, "une image vide : rien");
ok(!readFileSync("src/app/essai-video/nettoyer-detourage.ts", "utf8").includes("exemple"), "jamais le mot « exemple »");

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
