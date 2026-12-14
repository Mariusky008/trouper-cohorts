// 📍 LES RUSHES DU LIEU (« Ma vidéo » qui comprend la scène, lot L1, 13 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/rushes-du-lieu.ts`.
//
// Ce qui se vérifie ici : six rushes, offerts avec les douze, chacun sur sa base ; « recule » et « s’assoit » joués à l’envers ;
// les mots du bouton sans accord en genre ni « exemple ».
//
//   node scripts/verifier-rushes-du-lieu.mjs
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
const L = charger("src/lib/direct/rushes-du-lieu.ts");
const P = charger("src/lib/direct/plans-vivants.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const R = L.RUSHES_DU_LIEU;
ok(R.length === 6, "six rushes du lieu");
ok(new Set(L.CLES_RUSHES_DU_LIEU).size === 6, "six clés différentes");
ok(R.every((r) => r.cle.startsWith("lieu-")), "toutes commencent par « lieu- » (jamais confondues avec les douze)");
ok(R.every((r) => ["debout", "cube", "haut", "loin"].includes(r.base)), "chaque rush part d’une base connue");
ok(R.every((r) => ["sol", "assise", "table"].includes(r.surface)), "chaque rush se pose sur une surface connue");
ok(R.every((r) => r.consigne.length > 40 && /Camera static/.test(r.consigne)), "caméra fixe dans chaque consigne (pas de tapis roulant)");
ok(L.rushDuLieu("lieu-recule")?.lecture.envers === true, "« recule » : joué à l’envers");
ok(L.rushDuLieu("lieu-recule")?.base === "loin", "« recule » part de loin (elle vient vers la caméra)");
ok(L.rushDuLieu("lieu-assoit")?.lecture.envers === true, "« s’assoit » : « se lève » joué à l’envers");
ok(L.rushDuLieu("lieu-assoit")?.base === "cube", "« s’assoit » : sur le cube vert");
ok(L.rushDuLieu("lieu-dos")?.lecture.normaliser === true, "« trottine » : gardé à la même taille");
ok(R.filter((r) => r.surface === "table").every((r) => r.base === "haut"), "sur une table : vue d’en haut");
ok(L.rushDuLieu("inconnu") === undefined, "une clé inconnue : rien");
ok(/green/i.test(L.CONSIGNES_BASES_DU_LIEU.cube) && L.CONSIGNES_BASES_DU_LIEU.haut.length > 40, "les consignes des bases cube et vue d’en haut");
ok(L.BASE_LOIN.hauteur > 0 && L.BASE_LOIN.hauteur < 0.5 && L.BASE_LOIN.pieds < 1, "la base au loin : plus petite, les pieds dans l’image");
const mots = R.map((r) => r.nom).join(" | ");
ok(!/exemple/i.test(mots), "jamais le mot « exemple »");
ok(!/\b(assise|assis|debout|seule|seul|elle|lui|prête|prêt)\b/i.test(mots), "les mots du bouton sans accord en genre");

ok(L.rushDuLieu("lieu-assoit")?.lecture.puis === "lieu-assis", "« s’assoit » puis reste assise");
ok(L.PARLE_DU_LIEU.sol === null && L.PARLE_DU_LIEU.assise === "lieu-assis" && L.PARLE_DU_LIEU.table === "lieu-haut-parle", "quand sa voix parle : assise ou vue d’en haut ; en marchant, elle marche");
// (lot L3) la rangée de ＋ Créer
ok(L.CLES_RUSHES_DU_LIEU.every((c) => P.groupeDuPlan(c) === "lieu"), "les six dans le groupe « Le lieu »");
ok(P.groupeDuPlan("rit") === "reactions" && P.groupeDuPlan(P.PLANS_DES_PACKS[0].cle) === "packs", "les douze : Tes réactions ; les packs : Tes packs");
ok(P.GROUPES_PLANS.map((g) => g.nom).join(" / ") === "Le lieu / Tes réactions / Tes packs", "trois groupes, dans l’ordre");
ok(new Set(P.PLANS_VIVANTS.map((p) => p.cle)).size === P.PLANS_VIVANTS.length, "aucune clé de plan en double");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLes rushes du lieu : tout est bon.");
process.exit(echecs ? 1 : 0);
