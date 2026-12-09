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
// (la relecture des messages, `salons-ouverts.ts` : ici, une insulte d'essai suffit)
new Function("exports", "module", "require", js)(C.exports, C, (m) => {
  if (m === "./salons-ouverts") return { refusDuMessage: (t) => (/\bconnard\b/i.test(t) ? "pas d’insulte" : null) };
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
// 💌 (9 décembre 2026) à un proche : ses prénoms, jusqu'à cinq
ok(M.ouElleVa(["proche"], ["Léa"]) === "à Léa" && M.ouElleVa(["proche"], ["Léa", "Sam", "Hugo"]) === "à Léa, Sam et Hugo", "à un proche : « à Léa », « à Léa, Sam et Hugo »");
ok(M.ouElleVa(["proche", "figurines"], ["Léa"]) === "dans Figurines et à Léa" && M.ouElleVa(["proche", "figurines"], ["Léa", "Sam"]) === "dans Figurines et à 2 proches", "avec Figurines : « et à Léa », « et à 2 proches »");
ok(M.ouElleVa(["proche"]) === "à un proche" && M.PROCHES_CREER.max === 5, "sans prénom : « à un proche » ; cinq au plus");
ok(M.basculerDestination(["figurines"], "proche", ["figurines", "proche", "ailleurs"]).join() === "figurines,proche", "« À un proche » se cumule");
ok(P.partie(["proche"], ["Léa", "Sam"]) === "✓ Elle est partie à Léa et Sam.", "la confirmation dit à qui");
ok(P.explique.length === 3 && /jamais ton visage/.test(P.explique[2]), "les trois lignes : on ne voit jamais ton visage");
ok(P.bulle === "Dis ce que tu penses. Ta figurine parle pour toi.", "la bulle de la première fois");
ok(!/exemple/i.test(JSON.stringify(P)), "jamais le mot « exemple »");

// 🪧 (lot R8) parler, la pancarte, les gags ; répondre au même format ; la carte toutes les cinq vidéos
ok(M.modeCreer("pancarte") === "pancarte" && M.modeCreer("x") === "parler" && M.modeCreer(undefined) === "parler", "la façon : parler par défaut, la pancarte si demandée");
ok(M.pancarteVideo("  Fermé   depuis 3 mois  ").texte === "Fermé depuis 3 mois", "la pancarte, propre");
ok("refus" in M.pancarteVideo("   "), "… vide : refusée");
ok("refus" in M.pancarteVideo("x".repeat(M.PANCARTE_VIDEO.signes + 1)), `… plus de ${M.PANCARTE_VIDEO.signes} signes : refusée`);
ok("refus" in M.pancarteVideo("quel connard"), "… une insulte : refusée (relue comme la salle)");
ok(M.adresseCreer() === "/collection/creer-video", "la caméra, sans rien");
ok(M.adresseCreer({ mode: "pancarte" }) === "/collection/creer-video?mode=pancarte", "… en pancarte");
ok(M.adresseCreer({ gags: true }) === "/collection/creer-video?gags=1", "… les gags ouverts");
ok(M.adresseRepondre("abc", "pancarte") === "/collection/creer-video?reponse=abc&mode=pancarte", "répondre en pancarte");
ok(M.adresseRepondre("abc", "gags") === "/collection/creer-video?reponse=abc&gags=1", "répondre avec les gags");
ok(M.adresseRepondre("abc", "parler") === "/collection/creer-video?reponse=abc", "répondre en parlant");
ok(M.FACONS_REPONDRE.map((f) => f.cle).join() === "parler,pancarte,gags", "répondre au même format : parler, pancarte, gags");
ok(M.frequenceCarteCreer(0) === 5 && M.frequenceCarteCreer(2) === 5, "la carte : toutes les cinq vidéos");
ok(M.frequenceCarteCreer(3) === 10, "… passée trois fois de suite : toutes les dix");
const R8 = M.PHRASES_R8;
ok(R8.colonne.reagir === "Réagir" && R8.colonne.pancarte === "Pancarte" && R8.colonne.mot === "Un mot" && R8.colonne.camp === "Mon camp" && R8.colonne.repondre === "Répondre", "la colonne de la maquette : Réagir, Pancarte, Un mot, Mon camp, Répondre");
ok(!/exemple/i.test(JSON.stringify(R8)), "jamais le mot « exemple » (R8)");
console.log(echecs ? `\n${echecs} échec(s)` : "\nCréer : tout est bon.");
process.exit(echecs ? 1 : 0);
