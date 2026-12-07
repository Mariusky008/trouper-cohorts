// 🎭 LES GAGS DE « ＋ CRÉER » (lot R8, 7 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/gags.ts`.
//
// Ce qui se vérifie ici : quarante gags en quatre rayons de dix, chacun une clé unique et un emoji ; jamais une voix parmi
// les sons (des bruitages) ; qui joue à quel instant (un gag touché deux fois : le dernier) ; les finis oubliés ; le
// résumé d'une vidéo ; jamais le mot « exemple ».
//
//   node scripts/verifier-gags.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const js = ts.transpileModule(readFileSync("src/lib/direct/gags.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const C = { exports: {} };
new Function("exports", "module", "require", js)(C.exports, C, () => {
  throw new Error("import inattendu");
});
const M = C.exports;

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

ok(M.GAGS.length === 40, "quarante gags");
ok(new Set(M.GAGS.map((g) => g.cle)).size === 40, "… chacun sa clé");
for (const r of M.RAYONS_GAGS) ok(M.gagsDuRayon(r.cle).length === 10, `le rayon « ${r.nom} » : dix gags`);
ok(M.GAGS.every((g) => g.e && g.nom && g.ms > 0), "chacun un emoji, un nom, une durée");
ok(!M.gagsDuRayon("sons").some((g) => /voix|parle|dit|chante/i.test(g.nom)), "les sons : des bruitages, jamais une voix");
let l = M.toucherGag([], "lunettes", 1000);
l = M.toucherGag(l, "nuage", 1500);
l = M.toucherGag(l, "lunettes", 2000);
const en = M.gagsEnCours(l, 2100);
ok(en.length === 2 && en.find((x) => x.gag.cle === "lunettes").debut === 2000, "un gag touché deux fois : le dernier seulement");
ok(M.gagsEnCours(l, 2000 + 2800 + 1).every((x) => x.gag.cle !== "lunettes"), "… fini après sa durée");
ok(M.toucherGag(l, "inconnu", 3000).length === l.length, "un gag inconnu : rien");
ok(M.toucherGag(l, "ding", 99_999).length === 1, "les finis sont oubliés");
ok(M.resumeDesGags(["lunettes", "nuage", "lunettes", "boum"]) === "🕶️ 🌧️ 💥", "le résumé d'une vidéo : chacun une fois, dans l'ordre");
ok(!/exemple/i.test(JSON.stringify(M.GAGS)), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s)` : "\nGags : tout est bon.");
process.exit(echecs ? 1 : 0);
