// ⭐ LES CHAÎNES DE LA SEMAINE, SANS TÉLÉPHONE — `src/lib/direct/chaines-semaine.ts` (`docs/univers/suite.md`, 4.4).
//
// Ce qui se vérifie ici :
//   · seuls comptent les ❤️ et les 👏 ;
//   · sept jours glissants ; une personne une fois par vidéo ;
//   · une chaîne entre avec deux personnes au moins ; dix au plus ; moins de trois : rien ;
//   · l'ordre, la meilleure vidéo, ceux qui ont aimé (le plus récent d'abord) ;
//   · les mots : jamais « exemple », jamais un chiffre dans les phrases.
//
//   node scripts/verifier-chaines-semaine.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const js = ts.transpileModule(readFileSync("src/lib/direct/chaines-semaine.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const boite = { exports: {} };
new Function("exports", "module", "require", js)(boite.exports, boite, (x) => {
  throw new Error(`import inattendu : ${x}`);
});
const C = boite.exports;

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const J = 86_400_000;
const T = Date.UTC(2026, 11, 9, 12);
const aime = (q, video, chaine, ilYa = 0, titre = `Vidéo ${video}`) => ({ q, video, chaine, titre, le: T - ilYa });

// ═══ LES RÉACTIONS QUI COMPTENT ═══
ok(C.reactionQuiCompte("coeur") && C.reactionQuiCompte("bravo"), "❤️ et 👏 comptent");
ok(!["rire", "surprise", "fache", "triste", "reflexion", "", null].some((x) => C.reactionQuiCompte(x)), "😂 😱 😠 😢 🤔 ne comptent pas");

// ═══ MOINS DE TROIS CHAÎNES : RIEN ═══
ok(C.classerLesChaines([aime("a", "v1", "Alpha"), aime("b", "v1", "Alpha"), aime("a", "v2", "Beta"), aime("b", "v2", "Beta")], T).length === 0, "deux chaînes : rien (ni pastille ni carte)");

// ═══ LE CLASSEMENT ═══
const base = [
  // Alpha : trois personnes, quatre « personne × vidéo »
  aime("a", "v1", "Alpha", 1000),
  aime("b", "v1", "Alpha", 2000),
  aime("c", "v1", "Alpha", 3000),
  aime("a", "v2", "Alpha", 500),
  // Beta : deux personnes, deux fois la même : une seule fois par vidéo
  aime("a", "v3", "Beta", 100),
  aime("a", "v3", "Beta", 200),
  aime("d", "v3", "Beta", 300),
  aime("d", "v10", "Beta", 400),
  // Gamma : deux personnes
  aime("e", "v4", "Gamma", 50),
  aime("f", "v5", "gamma ", 60),
  // Delta : une seule personne, n'entre pas
  aime("a", "v6", "Delta"),
  aime("a", "v7", "Delta"),
  aime("a", "v8", "Delta"),
  // Epsilon : trop vieux (huit jours)
  aime("a", "v9", "Epsilon", 8 * J),
  aime("b", "v9", "Epsilon", 8 * J),
];
const l = C.classerLesChaines(base, T);
ok(l.map((c) => c.nom).join(",") === "Alpha,Beta,Gamma", `l'ordre : Alpha, Beta, Gamma (${l.map((c) => c.nom).join(",")})`);
ok(!l.some((c) => c.nom === "Delta"), "une chaîne aimée par une seule personne n'entre pas");
ok(!l.some((c) => c.nom === "Epsilon"), "sept jours glissants : huit jours, c'est trop vieux");
ok(l[0].meilleure.id === "v1" && l[0].meilleure.qs.join("") === "abc", "la meilleure vidéo : la plus aimée, ceux qui l'ont aimée du plus récent au plus ancien");
ok(l[0].qs.join("") === "abc", "ceux qui ont aimé la chaîne, le plus récent d'abord");
ok(l[1].qs.length === 2 && l[1].meilleure.qs.length === 2, "une personne une fois par vidéo");
ok(l[2].cle === "gamma" && l[2].qs.length === 2, "« Gamma » et « gamma  » : la même chaîne");

// ═══ DIX AU PLUS ═══
const beaucoup = [];
for (let i = 0; i < 14; i++) for (const q of ["a", "b"]) beaucoup.push(aime(q, `w${i}`, `Chaîne ${i}`, i * 1000));
ok(C.classerLesChaines(beaucoup, T).length === C.CHAINES_SEMAINE.max, "dix chaînes au plus");

// ═══ LES MOTS ═══
const P = C.PHRASES_CHAINES_SEMAINE;
const textes = Object.values(P).filter((x) => typeof x === "string");
textes.push(P.compte("❤️", "Alpha"), P.compte("👏", "Alpha"));
ok(!textes.some((x) => /exemple/i.test(x)), "jamais « exemple »");
ok(!textes.some((x) => /\d/.test(x.replace(/15-17/g, ""))), "jamais un chiffre (sauf « 15-17 ans »)");
ok(P.compte("👏", "Alpha") === "⭐ Ton 👏 compte pour Alpha cette semaine", "« Ton 👏 compte pour … cette semaine »");
ok(P.rang(0) === "🥇" && P.rang(3) === "", "le podium a ses médailles, la suite n'a pas de numéro");
ok(C.carteDejaVue("2026-12-09", "2026-12-09") && !C.carteDejaVue("2026-12-08", "2026-12-09"), "la carte du fil : une fois par jour");

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nTout est bon.");
