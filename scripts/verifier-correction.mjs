// ✏️ LA CORRECTION DE L'ÉCRIT, SANS TÉLÉPHONE — `src/lib/direct/correction.ts` (décidée le 6 décembre 2026).
//
// Ce qui se vérifie ici :
//   · les passages : les mots corrigés, regroupés quand ils se suivent ; le texte choisi mot par mot ;
//   · la garde : une correction passe (« sa » → « ça », « jai » → « j'ai », une virgule) ; une phrase réécrite, un mot
//     changé pour un autre, un mot ajouté, un émoji ou un lien touché, un texte trop long : jetés ;
//   · les phrases : sans le mot interdit ; les limites (30 par jour, deux mots pour le crayon).
//
//   node scripts/verifier-correction.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const charger = (chemin) => {
  const js = ts.transpileModule(readFileSync(path.resolve(chemin), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const boite = { exports: {} };
  new Function("exports", "module", "require", js)(boite.exports, boite, (x) => {
    throw new Error(`import inattendu : ${x}`);
  });
  return boite.exports;
};
const C = charger("src/lib/direct/correction.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// ═══ LES PASSAGES ═══
const avant = "jsp si sa vaut le cou mais jai trop rit 😂";
const apres = "jsp si ça vaut le coup mais j'ai trop ri 😂";
const p = C.passages(avant, apres);
const changes = p.filter((x) => x.a !== x.b);
ok(changes.length === 4 && changes.map((x) => x.b.trim()).join("|") === "ça|coup|j'ai|ri", `quatre mots corrigés (${changes.map((x) => `${x.a.trim()}→${x.b.trim()}`).join(", ")})`);
ok(C.texteChoisi(p) === apres && C.texteChoisi(p, new Set(p.map((_, k) => k))) === avant, "tout pris : la correction ; tout gardé : ses mots");
const k = p.findIndex((x) => x.b.trim() === "j'ai");
ok(C.texteChoisi(p, new Set([k])) === "jsp si ça vaut le coup mais jai trop ri 😂", "un mot gardé : le sien, le reste corrigé");
const q = C.passages("Sa ces du jamais vu !!", "Ça, c’est du jamais vu !!");
ok(q.filter((x) => x.a !== x.b).length === 1 && q[0].a.trim() === "Sa ces" && q[0].b.trim() === "Ça, c’est", "deux mots qui se suivent : un seul passage");
ok(C.texteChoisi(C.passages("salut\nça va ?", "Salut\nça va ?")) === "Salut\nça va ?", "les retours à la ligne restent");

// ═══ LA GARDE ═══
const max = 1000;
ok(C.correctionAcceptable(avant, apres, max), "des fautes corrigées : acceptée");
ok(C.correctionAcceptable("Sa ces du jamais vu !!", "Ça, c’est du jamais vu !!", 28), "« Sa ces » → « Ça, c'est » : acceptée");
ok(C.correctionAcceptable("on se voit demain", "On se voit demain.", max), "une majuscule, un point : acceptée");
ok(!C.correctionAcceptable("t nul", "tu es vraiment génial", max), "une phrase réécrite : jetée");
ok(!C.correctionAcceptable("j'aime pas ce film", "je déteste ce film", max), "un mot changé pour un autre : jeté");
ok(!C.correctionAcceptable("on va au ciné", "on va au ciné ce soir", max), "des mots ajoutés : jeté");
ok(!C.correctionAcceptable("mdr trop bien 😂", "mdr trop bien", max), "un émoji retiré : jeté");
ok(!C.correctionAcceptable("regarde https://youtu.be/AbC", "regarde https://youtu.be/abc", max), "un lien touché : jeté");
ok(!C.correctionAcceptable("sa va", "ça va", 4), "plus long que la limite du champ : jeté");
ok(!C.correctionAcceptable("sa va", "   ", max), "vide : jeté");
ok(C.correctionAcceptable("trop bien", "trop bien !", max), "de la ponctuation ajoutée : acceptée");

// ═══ LES PHRASES ET LES LIMITES ═══
ok(C.nombreDeMots("  salut  ") === 1 && C.nombreDeMots("salut toi") === 2, "les mots se comptent (le crayon à partir de deux)");
ok(C.CORRECTION.parJour === 30 && C.CORRECTION.motsMin === 2, "30 relectures par jour ; le crayon dès deux mots");
const phrases = Object.values(C.PHRASES_CORRECTION);
ok(C.PHRASES_CORRECTION.bouton === "✏️ Corriger" && phrases.every((x) => !/exemple/i.test(x)), "« ✏️ Corriger » ; jamais le mot interdit");

console.log(echecs ? `\n${echecs} échec(s)` : "\nla correction de l'écrit tient ✓");
process.exit(echecs ? 1 : 0);
