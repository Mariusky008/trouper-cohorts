// 🚶 « UNE BALADE » (lot AB2, 17 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/balade.ts`.
//
// Ce qui se vérifie ici : les quatre duos dans l'ordre de la maquette (« Ange + démon » d'abord) ; le rush de chacun (sa
// figurine reprend « marche » et « dos ») ; un duo seulement quand chacun a ses deux rushes ; « Moi seul » sans bascule ;
// jamais le mot « exemple ».
//
//   node scripts/verifier-balade.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const source = readFileSync("src/lib/direct/balade.ts", "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const C = { exports: {} };
new Function("exports", "module", "require", js)(C.exports, C, () => {
  throw new Error("import inattendu");
});
const M = C.exports;
let rate = 0;
const ok = (v, quoi) => {
  console.log(`${v ? "✓" : "✗"} ${quoi}`);
  if (!v) rate += 1;
};

ok(M.DUOS.map((d) => d.cle).join(",") === "ad,md,ma,m", "les quatre duos, « Ange + démon » d'abord");
ok(M.DUOS.find((d) => d.cle === "m").persos.length === 1, "« Moi seul » : un seul personnage, pas de bascule");
ok(M.planBalade("moi", "marche") === "marche" && M.planBalade("moi", "dos") === "dos", "sa figurine reprend « marche » et « dos »");
ok(M.planBalade("ange", "dos") === "ange-dos" && M.planBalade("demon", "marche") === "demon-marche", "l'ange et le démon : leurs rushes de balade");
const siens = ["marche", "dos"];
ok(M.duoPossible("m", siens) && !M.duoPossible("ad", siens) && !M.duoPossible("md", siens), "sans l'ange et le démon : lui seul");
ok(!M.duoPossible("ad", [...siens, "ange-marche", "ange-dos", "demon-marche"]), "un rush qui manque : pas ce duo");
ok(["ad", "md", "ma", "m"].every((d) => M.duoPossible(d, [...siens, ...M.CLES_BALADE])), "tout tourné : les quatre duos");
ok(!/exemple/i.test(JSON.stringify(M.PHRASES_BALADE)) && !/exemple/i.test(JSON.stringify(M.DUOS)), "jamais le mot « exemple »");

if (rate) {
  console.error(`${rate} vérification(s) ratée(s)`);
  process.exit(1);
}
console.log("Une balade : tout est bon.");
