// 🎬 LES TROIS DÉMOS COURTES DE PABLITO (18 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/demo-pablito.ts`,
// `src/app/collection/demo-pablito.tsx`, `docs/univers/demo-pablito.md`.
//
// Ce qui se vérifie ici : chaque temps de chaque démo a sa voix (un vrai fichier mp3 enregistré, jamais une voix du
// téléphone) et sa phrase écrite ; chaque image que dessine le lecteur existe ; jamais le mot « exemple » ; les
// durées tiennent dans une démo courte ; le frein des essais (`NEXT_PUBLIC_CLIKME_DEMO_PABLITO=0`) est bien lu.
//
//   node scripts/verifier-demo-pablito.mjs
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const charger = (fichier, env = {}) => {
  const js = ts.transpileModule(readFileSync(fichier, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const boite = { exports: {} };
  new Function("exports", "module", "require", "process", js)(boite.exports, boite, (x) => {
    throw new Error(`import inattendu : ${x}`);
  }, { env });
  return boite.exports;
};

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const D = charger("src/lib/direct/demo-pablito.ts");
const cles = Object.keys(D.DEMOS_PABLITO);
ok(cles.sort().join() === "ange,figurine,photo", `trois démos : la photo commentée, l'ange et le démon, le selfie (${cles.join(", ")})`);

const mots = [];
for (const cle of cles) {
  const d = D.DEMOS_PABLITO[cle];
  mots.push(d.titre, d.bouton);
  ok(d.temps.length >= 2, `« ${d.titre} » : ${d.temps.length} temps`);
  for (const [k, t] of d.temps.entries()) {
    mots.push(t.phrase);
    const f = `public/collection/pablito/${t.voix}.mp3`;
    ok(existsSync(f) && statSync(f).size > 5_000, `« ${d.titre} », temps ${k + 1} : sa voix enregistrée (${f})`);
    ok(t.phrase.trim().length > 10, `« ${d.titre} », temps ${k + 1} : sa phrase écrite sous la scène`);
    ok(t.ms >= 2000 && t.ms <= 12000, `« ${d.titre} », temps ${k + 1} : ${t.ms / 1000} s`);
  }
  const total = D.dureeDemoPablito(cle);
  ok(total <= 30_000, `« ${d.titre} » reste courte (${total / 1000} s, 30 s au plus)`);
  ok(d.temps.at(-1).scene === 7, `« ${d.titre} » finit sur l'écran de la fin (le bouton n'apparaît qu'à la fin)`);
}
mots.push(...Object.values(D.PHRASES_DEMO_PABLITO).flat());

// (les images que le lecteur dessine : `img("…")`)
const lecteur = readFileSync("src/app/collection/demo-pablito.tsx", "utf8");
const images = [...new Set([...lecteur.matchAll(/img\("([a-z0-9-]+)"\)/g)].map((m) => m[1]))];
ok(images.length >= 10, `le lecteur dessine ${images.length} images`);
for (const n of images) ok(existsSync(`public/collection/demo-pablito/${n}.webp`), `l'image « ${n} » existe`);
// (le texte écrit en dur dans le lecteur compte aussi)
mots.push(...[...lecteur.matchAll(/>([^<>{}]*[a-zA-Zé][^<>{}]*)</g)].map((m) => m[1]));

ok(!mots.some((m) => /exemple/i.test(String(m))), "jamais le mot « exemple »");
ok(!/speechSynthesis|SpeechSynthesisUtterance/.test(lecteur), "jamais la voix du téléphone");

// 🔀 le frein des essais
ok(D.DEMOS_PABLITO_ALLUMEES === true && D.DEMO_PHOTO_A_L_ARRIVEE === true, "allumées par défaut");
const F = charger("src/lib/direct/demo-pablito.ts", { NEXT_PUBLIC_CLIKME_DEMO_PABLITO: "0" });
ok(F.DEMOS_PABLITO_ALLUMEES === false && F.DEMO_PHOTO_A_L_ARRIVEE === false, "freinées avec NEXT_PUBLIC_CLIKME_DEMO_PABLITO=0 (les essais d'avant)");

console.log(echecs ? `\n${echecs} échec(s)` : "\nLes démos de Pablito tiennent ✓");
process.exit(echecs ? 1 : 0);
