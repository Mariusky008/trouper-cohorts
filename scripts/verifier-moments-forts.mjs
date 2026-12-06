// ⭐ « MES MOMENTS FORTS », LA BIBLIOTHÈQUE (lot R5, 5 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/moments-forts.ts`.
//
// Ce qui se vérifie ici : à la une (le dernier épisode joué, son rang dans sa série), les couvertures de l'étagère (les
// plus récentes d'abord, séries mêlées), le rang « Épisode n », quand en mots, le verdict et la mention vus par moi, la
// salle (des prénoms, jamais moi), les catégories (seulement celles qui ont quelque chose) ; jamais le mot « exemple ».
//
//   node scripts/verifier-moments-forts.mjs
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
const M = charger(path.resolve("src/lib/direct/moments-forts.ts"));

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const JOUR = 86_400_000;
const maintenant = Date.parse("2026-12-05T20:00:00Z");
const sp = (prenom, moi = false) => ({ q: prenom, prenom, figurine: null, moi });
const ep = (id, le, avec, bascule, mentions = [], salle = { a: [sp("Kilian")], b: [sp("Teddy"), sp("Aurelia"), sp("Inès")] }) => ({
  titre: `Vidéo ${id}`,
  duel: { id, a: { q: "e", prenom: "Elodie", figurine: null, moi: true }, b: { q: avec, prenom: avec, figurine: null, moi: false }, tours: [{ de: "b", le: le - 1000 }, { de: "a", le }] },
  salle: { tribunes: salle, resultat: { bascule, mentions } },
});
const gF = { avec: { q: "Fabiano", prenom: "Fabiano", figurine: null }, moi: "Elodie", episodes: [ep("f3", maintenant - JOUR, "Fabiano", "a", [{ cle: "convaincant", pour: ["a"] }]), ep("f2", maintenant - 3 * JOUR, "Fabiano", "egal", [{ cle: "fairplay", pour: ["b"] }]), ep("f1", maintenant - 9 * JOUR, "Fabiano", "b")] };
const gK = { avec: { q: "Kilian", prenom: "Kilian", figurine: null }, moi: "Elodie", episodes: [ep("k1", maintenant - 2 * JOUR, "Kilian", "b", [], { a: [sp("Moi", true)], b: [] })] };

const une = M.aLaUne([gK, gF]);
ok(une?.d.duel.id === "f3" && une.numero === 3 && une.g === gF, "à la une : le dernier joué (Épisode 3 avec Fabiano)");
ok(M.aLaUne([]) === null, "sans épisode : rien à la une");
ok(M.couvertures([gF, gK]).map((x) => x.d.duel.id).join(",") === "f3,k1,f2,f1", "l'étagère : les plus récentes d'abord, séries mêlées");
ok(M.couvertures([gF, gK], 2).length === 2, "… au plus n couvertures");
ok(M.numeroDans(gF, "f1") === 1 && M.numeroDans(gF, "f3") === 3 && M.numeroDans(gF, "zz") === 0, "« Épisode n » : le plus ancien est le 1");
ok(M.quandLu(maintenant - 60_000, maintenant) === "aujourd’hui" && M.quandLu(maintenant - JOUR, maintenant) === "hier", "« aujourd'hui », « hier »");
ok(M.quandLu(maintenant - 3 * JOUR, maintenant) === "mercredi", `cette semaine : le jour (« ${M.quandLu(maintenant - 3 * JOUR, maintenant)} »)`);
ok(M.quandLu(maintenant - 9 * JOUR, maintenant) === "26 nov.", `plus loin : la date (« ${M.quandLu(maintenant - 9 * JOUR, maintenant)} »)`);
ok(M.depuis(gF) === "depuis le 26 novembre", `« ${M.depuis(gF)} »`);
ok(M.verdictCourt(gF.episodes[0]) === "🏁 chez toi" && M.verdictCourt(gF.episodes[1]) === "🏁 restée partagée" && M.verdictCourt(gF.episodes[2]) === "🏁 chez Fabiano", "le verdict vu par moi : chez toi, partagée, chez Fabiano");
ok(M.mentionCourte(gF.episodes[0]) === "🎯 le plus convaincant : toi", `« ${M.mentionCourte(gF.episodes[0])} »`);
ok(M.mentionCourte(gF.episodes[1]) === "🤝 le plus fair-play : Fabiano", `« ${M.mentionCourte(gF.episodes[1])} »`);
ok(M.mentionCourte(gF.episodes[2]) === "", "sans mention : rien");
ok(M.laSalle(gF.episodes[0]).join(",") === "Kilian,Teddy,Aurelia", "la salle : trois prénoms au plus");
ok(M.laSalle(gK.episodes[0]).length === 0, "… jamais moi");
ok(M.categories([gF]).join() === "duels" && M.categories([]).length === 0, "les catégories : seulement celles qui ont quelque chose");
const P = M.PHRASES_MF;
ok(P.aLaUne(3, "Elodie", "Fabiano") === "À la une · Épisode 3 · Elodie et Fabiano", "« À la une · Épisode 3 · Elodie et Fabiano »");
ok(P.meta("Fabiano", "hier soir", ["Kilian", "Teddy"]) === "Toi et Fabiano · hier soir · la salle : Kilian, Teddy", "la ligne de la une");
ok(P.ligne("Hier", "0:31", "🏁 chez toi", "") === "Hier · 0:31 · 🏁 chez toi", "une ligne d'épisode, sans trou");
ok(!/exemple/i.test(JSON.stringify(Object.values(P).map((x) => (typeof x === "function" ? x(1, "a", ["b"], "c") : x)))), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s)` : "\nMes moments forts : tout est bon.");
process.exit(echecs ? 1 : 0);
