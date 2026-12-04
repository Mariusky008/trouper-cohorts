// ⚖️ CHOISIR SON CAMP (phase 1, lot P4, 3 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/camps.ts`.
//
// Ce qui se vérifie ici : les camps du cahier (2.3), écrits d'avance, seulement pour les thèmes du tableau ; la fin de la
// vidéo (elle boucle) ; les phrases.
//
//   node scripts/verifier-camps.mjs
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
const C = charger("src/lib/direct/camps.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const h = C.campsDuTheme("humour");
ok(h?.question === "Ça t’a fait rire ?" && h.camps[0].texte === "Ça m’a fait rire" && h.camps[1].e === "😐", "Humour : « Ça t’a fait rire ? » 😂 / 😐");
ok(C.campsDuTheme("foot")?.camps.map((x) => x.e).join() === "🟥,✅", "Sport : 🟥 Faute / ✅ Pas faute");
ok(["tele", "musique", "animaux", "cuisine"].every((t) => C.campsDuTheme(t)), "Télé-réalité, Musique, Animaux, Cuisine : leurs camps");
ok(["series", "jeux", "mode", "manga", "revisions", "parents"].every((t) => C.campsDuTheme(t)?.camps.length === 2), "Séries, Jeux vidéo, Mode, Manga, Révisions, Jeunes parents : leurs camps (4 décembre 2026)");
ok(["toString", "inconnu", "", null].every((t) => C.campsDuTheme(t) === null), "un thème inconnu : pas de camps (jamais inventés)");
ok(C.campValide(1) === 1 && C.campValide(2) === 2 && C.campValide(3) === null && C.campValide("1") === null, "un camp : 1 ou 2");

ok(C.finDeLaVideo(147, 148.6, 150), "elle arrive à sa fin : terminée");
ok(C.finDeLaVideo(149.5, 0.4, 150), "elle repart du début juste après sa fin : terminée");
ok(!C.finDeLaVideo(60, 61, 150), "au milieu : pas terminée");
ok(!C.finDeLaVideo(80, 10, 150), "un retour en arrière au milieu : pas terminée");
ok(!C.finDeLaVideo(null, 149, 150), "la première seconde vue : on ne sait pas");
ok(!C.finDeLaVideo(147, 149, 0), "sans durée : jamais");

ok(C.PHRASES_CAMPS.divise(74) === "⚡ à 1:14, ça divise", "« ⚡ à 1:14, ça divise »");
ok(!/exemple/i.test(JSON.stringify([C.PHRASES_CAMPS, C.CAMPS])), "jamais le mot « exemple »");

console.log(echecs ? `\n${echecs} échec(s).` : "\nChoisir son camp : tout est bon.");
process.exit(echecs ? 1 : 0);
