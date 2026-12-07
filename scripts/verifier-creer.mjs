// ＋ « CRÉER », DIT CLAIREMENT (lot R7, 5 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/creer.ts`.
//
// Ce qui se vérifie ici : où elle part, en mots (« dans Figurines, à ta bande et ailleurs »), dans l'ordre des choix ;
// cumuler, retirer ; jamais une destination qu'on n'a pas (une bande pas encore formée) ; le bouton qui dit où elle part ;
// les trois lignes ; jamais le mot « exemple ».
//
//   node scripts/verifier-creer.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const js = ts.transpileModule(readFileSync("src/lib/direct/creer.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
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

ok(M.ouElleVa(["figurines"]) === "dans Figurines", "« dans Figurines »");
ok(M.ouElleVa(["bande", "figurines"]) === "dans Figurines et à ta bande", "deux : « dans Figurines et à ta bande » (dans l'ordre des choix)");
ok(M.ouElleVa(["ailleurs", "bande", "figurines"]) === "dans Figurines, à ta bande et ailleurs", "trois : « dans Figurines, à ta bande et ailleurs »");
ok(M.ouElleVa([]) === "", "aucun : rien");
const tous = ["figurines", "bande", "ailleurs"];
ok(M.basculerDestination(["figurines"], "ailleurs", tous).join() === "figurines,ailleurs", "cumuler : Figurines et ailleurs");
ok(M.basculerDestination(["figurines", "ailleurs"], "figurines", tous).join() === "ailleurs", "retirer Figurines");
ok(M.basculerDestination(["figurines"], "bande", ["figurines", "ailleurs"]).join() === "figurines", "sans bande formée : « À ta bande » ne se choisit pas");
const P = M.PHRASES_CREER;
ok(P.envoyer(["figurines", "bande"]) === "Envoyer · dans Figurines et à ta bande", "le bouton dit où elle part");
ok(P.envoyer([]) === "Choisis où l’envoyer", "… sans choix, il le demande");
ok(P.partie(["figurines", "ailleurs"]) === "✓ Elle est partie dans Figurines et ailleurs.", "la confirmation dit où elle est partie");
ok(P.explique.length === 3 && /jamais ton visage/.test(P.explique[2]), "les trois lignes : on ne voit jamais ton visage");
ok(P.bulle === "Dis ce que tu penses. Ta figurine parle pour toi.", "la bulle de la première fois");
ok(!/exemple/i.test(JSON.stringify(P)), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s)` : "\nCréer : tout est bon.");
process.exit(echecs ? 1 : 0);
