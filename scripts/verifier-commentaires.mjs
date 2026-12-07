// 📺 COMMENTER UN MOMENT D'UNE VIDÉO DU JOUR (lot R9, 7 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/commentaires.ts`.
//
// Ce qui se vérifie ici : les trois façons (pancarte, écrit, voix) ; les textes relus (vide, trop long, une insulte) ; les
// gags gardés (connus, une fois, cinq au plus) ; la seconde dans la vidéo ; la durée d'une voix ; combien de temps la vidéo
// reste en pause ; l'adresse de la page ; jamais le mot « exemple ».
//
//   node scripts/verifier-commentaires.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const charger = (fichier, imports = {}) => {
  const js = ts.transpileModule(readFileSync(fichier, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const C = { exports: {} };
  new Function("exports", "module", "require", js)(C.exports, C, (m) => {
    if (imports[m]) return imports[m];
    throw new Error(`import inattendu : ${m}`);
  });
  return C.exports;
};
const gags = charger("src/lib/direct/gags.ts");
const salons = { refusDuMessage: (t) => (/connard/i.test(t) ? "pas d'insulte" : null) };
const M = charger("src/lib/direct/commentaires.ts", { "./gags": gags, "./salons-ouverts": salons });

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

ok(M.SORTES_COMMENTAIRE.map((s) => s.cle).join(",") === "pancarte,ecrit,voix", "trois façons : pancarte, écrit, voix");
ok(M.sorteCommentaire("voix") === "voix" && M.sorteCommentaire("video") === null, "une façon inconnue : refusée");
ok(M.texteDeCommentaire("pancarte", "  Trop   fort  ").texte === "Trop fort", "une pancarte : propre");
ok("refus" in M.texteDeCommentaire("pancarte", "   "), "… vide : refusée");
ok("refus" in M.texteDeCommentaire("pancarte", "a".repeat(M.COMMENTAIRE.signesPancarte + 1)), `… plus de ${M.COMMENTAIRE.signesPancarte} signes : refusée`);
ok("texte" in M.texteDeCommentaire("ecrit", "a".repeat(M.COMMENTAIRE.signesPancarte + 1)), "un écrit peut être plus long qu'une pancarte");
ok("refus" in M.texteDeCommentaire("ecrit", "quel connard"), "… une insulte : refusée");
ok(M.gagsDuCommentaire(["lunettes", "lunettes", "inconnu", "nuage"]).join(",") === "lunettes,nuage", "les gags : connus, chacun une fois");
ok(M.gagsDuCommentaire(gags.GAGS.map((g) => g.cle)).length === M.COMMENTAIRE.gags, `… ${M.COMMENTAIRE.gags} au plus`);
ok(M.gagsDuCommentaire("lunettes").length === 0, "… pas une liste : aucun");
ok(M.secondeDuCommentaire(74.26, 120) === 74.3, "la seconde : arrondie au dixième");
ok(M.secondeDuCommentaire(200, 120) === null, "… après la fin de la vidéo : refusée");
ok(M.secondeDuCommentaire(-1, 120) === null && M.secondeDuCommentaire("12", 120) === null, "… négative ou pas un nombre : refusée");
ok(M.dureeDeLaVoix(12.34) === 12.3, "la voix : sa durée");
ok(M.dureeDeLaVoix(0.4) === null && M.dureeDeLaVoix(40) === null, `… moins d'une seconde ou plus de ${M.COMMENTAIRE.voixMax} : refusée`);
ok(M.pauseDuCommentaire({ sorte: "pancarte" }) === M.COMMENTAIRE.pauseMs, "une pancarte : la vidéo reste en pause le temps de la lire");
ok(M.pauseDuCommentaire({ sorte: "voix", duree: 8 }) === 8600, "une voix : le temps de sa voix");
ok(M.minuteDe(74.9) === "1:14", "« 1:14 »");
ok(M.adresseCommenter("abc_DEF-123") === "/collection/commenter?video=abc_DEF-123" && M.adresseCommenter() === "/collection/commenter", "l'adresse de la page (la vidéo déjà choisie, ou non)");
ok(!/exemple/i.test(JSON.stringify(M.PHRASES_COMMENTAIRE) + M.PHRASES_COMMENTAIRE.apercuSous(12) + M.PHRASES_COMMENTAIRE.qui("Léa", 12)), "jamais le mot « exemple »");

if (echecs) {
  console.error(`\n${echecs} échec(s).`);
  process.exit(1);
}
console.log("\nTout est bon.");
