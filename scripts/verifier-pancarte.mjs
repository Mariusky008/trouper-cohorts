// 🪧 LA PANCARTE PLANTÉE À LA SECONDE (phase 1, lot P3, 3 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/pancarte.ts`.
//
// Ce qui se vérifie ici : 3 ou 4 mots (28 signes au plus), relue comme le reste (l'insulte part, le désaccord reste) ;
// « Sami · ce matin » : quand elle a été plantée, à l'heure de Paris.
//
//   node scripts/verifier-pancarte.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
// (le fichier et ce qu'il importe de `src/lib/direct/`, transpilés à la volée — rien d'autre)
const charges = new Map();
function charger(fichier) {
  if (charges.has(fichier)) return charges.get(fichier).exports;
  const js = ts.transpileModule(readFileSync(fichier, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const boite = { exports: {} };
  charges.set(fichier, boite);
  new Function("exports", "module", "require", js)(boite.exports, boite, (x) => {
    if (!x.startsWith("./")) throw new Error(`import inattendu : ${x}`);
    return charger(path.join(path.dirname(fichier), `${x}.ts`));
  });
  return boite.exports;
}
const P = charger("src/lib/direct/pancarte.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

ok(P.texteDePancarte("  Il a  raison ! ").texte === "Il a raison !", "le texte, propre (espaces resserrés)");
ok("refus" in P.texteDePancarte(""), "vide : refusée");
ok("refus" in P.texteDePancarte("x".repeat(29)), "29 signes : refusée");
ok(P.texteDePancarte("x".repeat(28)).texte?.length === 28, "28 signes : plantée");
ok(P.texteDePancarte("😂".repeat(28)).texte !== undefined, "28 émojis comptent pour 28 signes");
ok("refus" in P.texteDePancarte("connard"), "une insulte : refusée");
ok(P.texteDePancarte("Pas d'accord du tout").texte === "Pas d'accord du tout", "un désaccord : planté");

// (à Paris : le 3 décembre 2026, 9 h = 8 h UTC)
const at = (iso) => Date.parse(iso);
const maintenant = at("2026-12-03T17:30:00Z"); // 18 h 30 à Paris
ok(P.quandPlantee(maintenant - 30_000, maintenant) === "à l’instant", "il y a 30 s : à l’instant");
ok(P.quandPlantee(maintenant - 12 * 60_000, maintenant) === "il y a 12 min", "il y a 12 min");
ok(P.quandPlantee(at("2026-12-03T08:00:00Z"), maintenant) === "ce matin", "9 h à Paris : ce matin");
ok(P.quandPlantee(at("2026-12-03T13:00:00Z"), maintenant) === "cet après-midi", "14 h à Paris : cet après-midi");
ok(P.quandPlantee(at("2026-12-03T21:00:00Z"), at("2026-12-03T22:30:00Z")) === "ce soir", "22 h à Paris, vue à 23 h 30 : ce soir");
ok(P.quandPlantee(at("2026-12-02T20:00:00Z"), maintenant) === "hier", "la veille : hier");
ok(P.quandPlantee(at("2026-11-29T10:00:00Z"), maintenant) === "il y a 4 jours", "quatre jours avant");
ok(P.PHRASES_PANCARTE.planter(74) === "🪧 Planter à 1:14", "« 🪧 Planter à 1:14 »");
ok(P.PHRASES_PANCARTE.qui("Sami", "ce matin") === "Sami · ce matin", "« Sami · ce matin »");
ok(!/exemple/i.test(JSON.stringify(P.PHRASES_PANCARTE)), "jamais le mot « exemple »");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLa pancarte plantée à la seconde : tout est bon.");
process.exit(echecs ? 1 : 0);
