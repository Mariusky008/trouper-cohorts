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
const D = charger("src/lib/direct/decouvrir.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const h = C.campsDuTheme("humour");
ok(h?.question === "Ça t’a fait rire ?" && h.camps[0].texte === "J’ai ri" && h.camps[1].e === "😐", "Humour : « Ça t’a fait rire ? » 😂 J’ai ri / 😐 Pas drôle");
ok(C.campsDuTheme("foot")?.question === "Énorme ou surcoté ?" && C.campsDuTheme("foot")?.camps.map((x) => x.e).join() === "🔥,🥱", "(5 déc.) Sport : « Énorme ou surcoté ? » 🔥 / 🥱");
ok(C.campsDuTheme("tele")?.question === "Tu valides ou ça abuse ?" && C.campsDuTheme("influ")?.question === "Tu valides ou ça abuse ?", "(5 déc.) Télé-réalité, influenceurs : « Tu valides ou ça abuse ? »");
ok(C.campsDuTheme("societe")?.question === "Ça te parle ?" && C.campsDuTheme("animaux")?.question === "Ça t’a fait craquer ?" && C.campsDuTheme("musique")?.question === "Ce son, tu le remets ?", "(5 déc.) Société, animaux, musique : des questions qui ont un sens sans connaître la vidéo");
ok(!D.IDS_THEMES.some((t) => /^(Il|Elle|Ce chat|Tu es d’accord)/.test(C.campsDuTheme(t)?.question ?? "")), "(5 déc.) aucune question ne suppose le contenu de la vidéo (« Il », « Elle », « Ce chat », « Tu es d’accord »)");
// ✨ (lot R2) la voix de chaque camp, la tribune la plus pleine
const qui = (q, o = {}) => ({ q, prenom: q, figurine: null, proche: false, moi: false, ...o });
const pan = (q, texte) => ({ q, texte, t: 74 });
ok(C.voixDuCamp([qui("a"), qui("b", { proche: true })], [])?.q === "b", "voix : sans pancarte, un proche d'abord, sans bulle");
ok(C.voixDuCamp([qui("a"), qui("b", { proche: true })], [])?.texte === undefined, "… sans phrase inventée");
ok(C.voixDuCamp([qui("b", { proche: true }), qui("a")], [pan("a", "Génie")])?.texte === "Génie", "voix : une pancarte passe avant un proche sans pancarte");
ok(C.voixDuCamp([qui("a"), qui("c", { proche: true })], [pan("a", "x"), pan("c", "y")])?.q === "c", "voix : un proche avec pancarte d'abord");
ok(C.voixDuCamp([qui("m", { moi: true })], []) === null && C.voixDuCamp([], []) === null, "voix : moi sans pancarte, ou personne : pas d'avis");
ok(C.voixDuCamp([qui("m", { moi: true })], [pan("m", "La mienne")])?.texte === "La mienne", "voix : ma pancarte, si personne d'autre");
const cv = (a, b) => ({ question: "?", cotes: [{ e: "1", texte: "1", qui: Array.from({ length: a }, (_, i) => qui(`a${i}`)) }, { e: "2", texte: "2", qui: Array.from({ length: b }, (_, i) => qui(`b${i}`)) }] });
ok(C.tribunePleine(cv(3, 1)) === 1 && C.tribunePleine(cv(0, 2)) === 2 && C.tribunePleine(cv(2, 2)) === null, "la lumière penche vers la tribune la plus pleine ; égalité : nulle part");
ok(C.PHRASES_CAMPS.autreCamp(["Léa"]) === "Léa est dans l’autre camp" && C.PHRASES_CAMPS.autreCamp(["Léa", "Sam", "Tom"]) === "Léa, Sam et Tom sont dans l’autre camp", "« Léa est dans l’autre camp », « Léa, Sam et Tom sont… »");
ok(["tele", "musique", "animaux", "cuisine"].every((t) => C.campsDuTheme(t)), "Télé-réalité, Musique, Animaux, Cuisine : leurs camps");
ok(D.IDS_THEMES.every((t) => C.campsDuTheme(t)?.camps.length === 2), "(4 décembre 2026) chaque thème a ses deux camps");
ok(["politique", "toString", "", null].every((t) => C.campsDuTheme(t) === null), "un thème inconnu : pas de camps (jamais inventés)");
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
