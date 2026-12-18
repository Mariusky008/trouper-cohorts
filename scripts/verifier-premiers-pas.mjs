// 👣 LES PREMIERS PAS (le premier jour simplifié, 7 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/premiers-pas.ts`.
//
// Ce qui se vérifie ici :
//   · ceux d'avant les premiers pas (`jour` nul) et l'interrupteur éteint : tout se voit, rien n'est repris ;
//   · le premier jour : seulement l'essentiel (réagir, la salle, le camp) ; la pancarte au jour 2, le duel en direct au 3 ;
//   · ce qui attend quelque chose dedans (un proche, un duel, un moment gardé) s'ouvre avec lui ;
//   · ce qui est mis de côté ne s'ouvre jamais pour un nouveau venu ;
//   · le compte des jours (jour de Paris) ; la fonction annoncée le jour où elle s'ouvre.
//
//   node scripts/verifier-premiers-pas.mjs
import { readFileSync, existsSync } from "node:fs";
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
    const base = x.startsWith("@/") ? path.join("src", x.slice(2)) : x.startsWith(".") ? path.join(path.dirname(fichier), x) : null;
    if (!base) return exige(x);
    const f = [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find((c) => existsSync(c));
    if (!f) throw new Error(`introuvable : ${x}`);
    return charger(f);
  });
  return boite.exports;
}
const P = charger("src/lib/direct/premiers-pas.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const toutes = Object.keys(P.DEBLOCAGE);

console.log("· rien n'est repris");
ok(toutes.every((f) => P.debloque(f, { jour: null })), "ceux d'avant les premiers pas voient tout");
ok(toutes.every((f) => P.debloque(f, null)), "sans état lu : tout se voit");
ok(toutes.every((f) => P.debloque(f, { jour: 1 }, false)), "l'interrupteur éteint : tout se voit, même le premier jour");

console.log("· le premier jour");
const j1 = { jour: 1 };
ok(toutes.every((f) => !P.debloque(f, j1)), "le premier jour, aucune fonction du tableau ne se voit");
ok(P.DEBLOCAGE.pancarte.jour === 2 && P.debloque("pancarte", { jour: 2 }) && !P.debloque("pancarte", j1), "la pancarte au jour 2");
ok(!P.debloque("duelDirect", { jour: 2 }) && P.debloque("duelDirect", { jour: 3 }), "le duel en direct au jour 3");
ok(!P.debloque("creer", { jour: 2 }) && P.debloque("creer", { jour: 3 }), "＋ Créer au jour 3");
ok(!P.debloque("mesCamps", { jour: 6 }) && P.debloque("mesCamps", { jour: 7 }), "Mes camps au jour 7");

console.log("· quand il y a quelque chose dedans");
ok(!P.debloque("conversations", { jour: 30 }) && P.debloque("conversations", { jour: 1, proche: true }), "Messages : avec un proche, quel que soit le jour");
ok(!P.debloque("mesDuels", { jour: 5 }) && P.debloque("mesDuels", { jour: 5, duel: true }), "Mes duels : après un duel");
ok(!P.debloque("momentsForts", { jour: 5 }) && P.debloque("momentsForts", { jour: 5, moment: true }), "Mes moments forts : après un moment gardé");

console.log("· mis de côté");
const cote = toutes.filter((f) => P.DEBLOCAGE[f].cote);
ok(cote.length === 7, `sept fonctions mises de côté (${cote.join(", ")})`);
ok(cote.every((f) => !P.debloque(f, { jour: 400, proche: true, duel: true, moment: true })), "jamais pour un nouveau venu, même un an après");

console.log("· les jours");
ok(P.jourDepuis("2026-12-07", "2026-12-07") === 1, "le jour même : jour 1");
ok(P.jourDepuis("2026-12-07", "2026-12-08") === 2, "le lendemain : jour 2");
ok(P.jourDepuis("2026-03-28", "2026-03-30") === 3, "par-dessus le changement d'heure");
ok(P.jourDepuis("n'importe", "2026-12-08") === null, "une date illisible : rien");
ok(P.nouveauAujourdhui({ jour: 1 }) === null, "le premier jour, rien d'annoncé");
ok(P.nouveauAujourdhui({ jour: 2 }) === "bandeauEclair" && P.nouveauAujourdhui({ jour: 3 }) === "duelDirect", "le jour où elle s'ouvre, une fonction annoncée");
ok(P.nouveauAujourdhui({ jour: null }) === null, "ceux d'avant : rien d'annoncé");

console.log("· sa pièce, d'après ses passions (lot 2)");
const cat = ["salon", "cuisine", "terrasse", "chambre", "cafe", "hangar", "newyork", "rue", "chambre-musicale"];
ok(P.pieceDesPassions(["musique", "foot"], cat) === "chambre-musicale", "sa première passion décide (musique : la chambre musicale)");
ok(P.pieceDesPassions(["societe"], ["salon", "chambre"]) === "salon", "une pièce que son âge ne propose pas : la première de son catalogue");
ok(P.pieceDesPassions(["inconnue", "cuisine"], cat) === "cuisine", "une passion sans pièce : la suivante");
ok(P.pieceDesPassions([], cat) === "salon" && P.pieceDesPassions([], []) === null, "sans passion : la première ; sans catalogue : rien");
ok(Object.values(P.PIECE_DE_LA_PASSION).every((c) => cat.includes(c)), "chaque passion mène à une vraie pièce du catalogue");

console.log("· la salle la plus pleine d'abord (lot 3)");
const v = (id) => ({ id });
const ordre = [v("a"), v("b"), v("c"), v("d")];
ok(P.laPlusPleineDabord(ordre, new Map([["c", 5], ["b", 2]])).map((x) => x.id).join("") === "cabd", "la plus pleine passe devant, le reste garde son ordre");
ok(P.laPlusPleineDabord(ordre, new Map()).map((x) => x.id).join("") === "abcd", "personne nulle part : rien ne bouge");
ok(P.laPlusPleineDabord(ordre, new Map([["a", 3], ["d", 3]])).map((x) => x.id).join("") === "abcd", "à égalité, la première reste devant");
ok(P.laPlusPleineDabord(ordre, new Map([["z", 9]])).length === 4, "une vidéo hors du fil ne compte pas");

console.log("· ce qui s'ouvre, annoncé par son Mini-moi (lot 5)");
const an = (e, vue) => P.annonceDuJour(e, vue, true)?.jour ?? null;
ok(an({ jour: 1 }, 0) === null, "le premier jour : pas de bulle");
ok(an({ jour: 2 }, 0) === 2 && an({ jour: 2 }, 2) === null, "le jour 2 : sa bulle, une seule fois");
ok(an({ jour: 4 }, 0) === 3, "revenu au jour 4 sans avoir vu le 3 : la dernière, celles d'avant comptent comme vues");
ok(an({ jour: 9 }, 3) === 7 && an({ jour: 9 }, 7) === null, "le jour 7 : « Mes camps »");
ok(an({ jour: null }, 0) === null && P.annonceDuJour({ jour: 2 }, 0, false) === null, "ceux d'avant, ou l'interrupteur coupé : rien");
ok(Object.values(P.ANNONCES_PREMIERS_PAS).every((x) => !/exemple/i.test(x.titre + x.texte)), "jamais le mot interdit à l'écran");

console.log(echecs ? `\n${echecs} échec(s).` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
