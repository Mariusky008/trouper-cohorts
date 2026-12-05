// 🛋️ LA SALLE VIVANTE (lot L1 de `docs/univers/suite.md`, section 0), SANS TÉLÉPHONE — `src/lib/direct/salle-vivante.ts`.
//
// Ce qui se vérifie ici :
//   · « au même moment » : la même réaction, à deux secondes près dans la vidéo, reçue il y a moins de huit secondes ;
//     jamais soi-même ; le plus récent ;
//   · « ça divise » : des réactions opposées au même moment (😂 contre 😠, ❤️ contre 🤔, 👏 contre 😠), une personne une
//     fois (sa dernière réaction) ; sans personne en face, rien ;
//   · les phrases (les places, les annonces, la cartouche), jamais le mot interdit.
//
//   node scripts/verifier-salle-vivante.mjs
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
const S = charger("src/lib/direct/salle-vivante.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const T0 = 1_000_000;
const R = (q, cle, t, recu = T0) => ({ q, prenom: q, figurine: null, cle, t, recu });

// ═══ AU MÊME MOMENT ═══
const vues = [R("hugo", "rire", 74, T0 - 2000), R("zoe", "rire", 75.5, T0 - 1000), R("sam", "coeur", 74, T0 - 500)];
ok(S.memeMoment(vues, R("toi", "rire", 74.5))?.q === "zoe", "la même réaction, à la même seconde (à deux près) : le plus récent (Zoé)");
ok(S.memeMoment(vues, R("toi", "coeur", 74))?.q === "sam", "❤️ avec ❤️");
ok(S.memeMoment(vues, R("toi", "rire", 78)) === null, "trois secondes plus loin dans la vidéo : pas au même moment");
ok(S.memeMoment(vues, R("toi", "rire", 74, T0 + 9000)) === null, "reçue il y a plus de huit secondes : pas au même moment");
ok(S.memeMoment(vues, R("zoe", "rire", 75.5))?.q === "hugo", "jamais avec soi-même");
ok(S.memeMoment([], R("toi", "rire", 74)) === null, "personne d'autre : rien (jamais inventé)");

// ═══ ÇA DIVISE ═══
const d1 = S.divise([R("hugo", "rire", 74), R("fab", "fache", 75), R("sam", "coeur", 74)], R("toi", "rire", 74.5));
ok(d1 && d1.cote.map((x) => x.q).sort().join(",") === "hugo,toi" && d1.face.map((x) => x.q).join(",") === "fab", "😂 contre 😠 au même moment : de mon côté Hugo et moi, en face Fabiano ; ❤️ ne compte pas");
ok(d1?.t === 74, `… le passage commence à la première de ces secondes (${d1?.t})`);
ok(S.divise([R("lea", "reflexion", 30)], R("toi", "coeur", 31))?.face[0]?.q === "lea", "❤️ contre 🤔");
ok(S.divise([R("lea", "fache", 30)], R("toi", "bravo", 30))?.face[0]?.q === "lea", "👏 contre 😠");
ok(S.divise([R("hugo", "rire", 74), R("zoe", "coeur", 74)], R("toi", "rire", 74)) === null, "personne en face : rien");
ok(S.divise([R("fab", "fache", 80)], R("toi", "rire", 74)) === null, "en face, mais six secondes plus loin dans la vidéo : rien");
ok(S.divise([R("fab", "fache", 74, T0 - 1000), R("fab", "rire", 74, T0 - 200)], R("toi", "rire", 74)) === null, "une personne compte une fois : sa dernière réaction (Fabiano a fini par rire)");
ok(S.opposees("fache", "rire") && S.opposees("rire", "fache") && !S.opposees("rire", "coeur"), "les paires du cahier, dans les deux sens");

// ═══ LES PHRASES ═══
const P = S.PHRASES_SALLE_VIVANTE;
ok(P.ici(3, 0) === "🛋️ 3 ici" && P.ici(4, 1) === "🛋️ 4 ici · 1 place libre" && P.ici(2, 3) === "🛋️ 2 ici · 3 places libres", `les places (${P.ici(4, 1)})`);
ok(P.arrive("Aurelia") === "👋 Aurelia vient d’entrer dans la salle", "l'arrivée");
ok(P.memeSeconde("😂", "rire", "Kilian") === "😂 Kilian a ri avec toi, à la même seconde" && P.memeSeconde("❤️", "coeur", "Zoé") === "❤️ Zoé a réagi comme toi, à la même seconde", "à la même seconde");
ok(P.auMemeMoment(74) === "🫶 Au même moment · à 1:14" && P.divise(74) === "⚡ 1:14 · la salle se coupe en deux", "le grand moment à deux, la cartouche");
ok(P.pasDAccord(["Fabiano"]) === "Fabiano n’est pas d’accord avec toi" && P.pasDAccord(["Fabiano", "Léa"]) === "Fabiano et Léa ne sont pas d’accord avec toi", "ceux d'en face");
const tout = JSON.stringify(Object.values(P).map((v) => (typeof v === "function" ? v.toString() : v)));
ok(!/exemple/i.test(tout), "jamais le mot interdit");

// 🔗 le lien de « ＋ Inviter » : la vidéo et sa salle (plus sa discussion)
const L = S;
ok(L.lienSalle("dQw4w9WgXcQ") === "/collection?salle=dQw4w9WgXcQ#decouvrir", "« ＋ Inviter » : la vidéo et sa salle");
ok(L.salleDuLien("dQw4w9WgXcQ") === "dQw4w9WgXcQ" && L.salleDuLien("x") === null && L.salleDuLien(null) === null && L.salleDuLien("dQw4w9WgXcQ/../a") === null, "`?salle=` : une vidéo, sinon rien");

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nla salle vivante : tout est bon");
