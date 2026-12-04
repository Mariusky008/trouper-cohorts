// 🏅 « TES CAMPS » (`src/lib/direct/mes-equipes.ts` ; `docs/univers/choisir-ses-themes.md`, lot T3) : les chaînes proposées
// sont de vrais identifiants YouTube, jamais deux fois la même idole dans une liste, le sport et le style validés, les
// artistes de ses styles d'abord. `node scripts/verifier-mes-equipes.mjs`
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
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
const E = charger("src/lib/direct/mes-equipes.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const toutes = [...E.SPORTS.flatMap((s) => s.idoles), ...Object.values(E.PERSONNALITES).flat()];
ok(toutes.every((i) => /^UC[\w-]{22}$/.test(i.chaine)), `les ${toutes.length} chaînes proposées : des identifiants YouTube (UC…)`);
ok(E.SPORTS.every((s) => new Set(s.idoles.map((i) => i.chaine)).size === s.idoles.length) && Object.values(E.PERSONNALITES).every((l) => new Set(l.map((i) => i.chaine)).size === l.length), "jamais deux fois la même chaîne dans une liste");
ok(new Set(E.SPORTS.map((s) => s.cle)).size === E.SPORTS.length && E.SPORTS.some((s) => s.cle === "ping-pong") && E.SPORTS.some((s) => s.cle === "basket"), "le basket et le ping-pong sont là, chaque sport une fois");
const v = E.equipesValides({ sports: ["basket", "padel"], styles: ["Rap FR"] });
ok(!("error" in v) && v.sports.join() === "basket,padel" && v.styles.join() === "Rap FR", "un sport connu et un sport écrit, un style : gardés");
ok("error" in E.equipesValides({ sports: ["foot", "basket", "rugby"] }), "trois sports : refusé (deux au plus)");
ok("error" in E.equipesValides({ sports: ["<script>"] }), "un sport qui ne se lit pas : refusé");
ok("error" in E.equipesValides({ styles: ["Opéra"] }), "un style inconnu : refusé");
ok(E.artistesPour(["Pop"])[0].nom === "Angèle" || (E.artistesPour(["Pop"])[0].styles ?? []).includes("Pop"), "les artistes de son style d'abord");
ok(E.initiales("Lena Situations") === "LS" && E.initiales("PSG") === "P", "les initiales du rond");
const texte = JSON.stringify(E.PHRASES_EQUIPES);
ok(!/exemple/i.test(texte), "jamais le mot « exemple »");

console.log(echecs ? `\n${echecs} échec(s).` : "\n« Tes camps » : tout est bon.");
process.exit(echecs ? 1 : 0);
