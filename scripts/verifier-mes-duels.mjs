// ⚔️ « MES DUELS » DANS MA MAISON (6 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/mes-duels.ts`.
//
// Ce qui se vérifie ici : où en est chacun de mes duels (à jouer, en attente, au vote de 21 h, en direct), ceux qui
// quittent la liste (éteints, « Pas aujourd'hui », votés : ils sont sur l'étagère), l'ordre, et les phrases.
//
//   node scripts/verifier-mes-duels.mjs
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
const D = charger("src/lib/direct/duel-eclair.ts");
const M = charger("src/lib/direct/mes-duels.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const vingt = D.heureDeParis("2026-12-03", 20);
const avant = vingt - 3600_000;
const entre = vingt + 30 * 60_000; // 20 h 30 : le vote
const apres = D.heureDeParis("2026-12-03", 21) + 60_000;
const joueur = (q, camp) => ({ q, prenom: q === "aa" ? "Léa" : "Sam", figurine: null, camp });
const duel = (tours, b = joueur("bb", 2), extra = {}) => ({
  id: "abcdefabcdef", video: "abcdefghijk", titre: "Le chat au piano", t: 74, question: "?", camps: [{}, {}],
  a: joueur("aa", 1), b, jour: "2026-12-03", le: 5, tours, ...extra,
});
const tb = { de: "b", arme: "pancarte", texte: "non", le: 1 };
const ta = { de: "a", arme: "preuve", t: 70, le: 2 };
const S = M.statutDeMonDuel;

ok(S(duel([]), "bb", avant) === "a-jouer", "on m'a défié : à moi de jouer");
ok(S(duel([]), "aa", avant) === "attend", "j'ai lancé : j'attends l'autre");
ok(S(duel([tb]), "aa", avant) === "a-jouer", "l'autre a répondu : à moi");
ok(S(duel([tb]), "bb", avant) === "attend", "j'ai répondu : j'attends l'autre");
ok(S(duel([], null), "aa", avant) === "attend", "mon défi ouvert : en attente");
ok(S(duel([tb, ta]), "aa", avant) === "vote" && S(duel([tb, ta]), "bb", entre) === "vote", "les deux tours joués : au vote jusqu'à 21 h");
ok(S(duel([tb]), "aa", entre) === "vote", "à 20 h, un seul tour joué : au vote quand même");
ok(S(duel([tb, ta]), "aa", apres) === null, "après 21 h : il quitte la liste (il est sur l'étagère)");
ok(S(duel([]), "bb", entre) === null, "sans réponse à 20 h : éteint, rien de blessant");
ok(S(duel([], undefined, { refuse: true }), "aa", avant) === null, "« Pas aujourd'hui » : il n'y est pas");
ok(S(duel([]), "cc", avant) === null, "un duel qui n'est pas le mien : rien");
ok(S(duel([], undefined, { direct: { lance: avant - 5000 } }), "aa", avant) === "direct", "lancé en direct dans le salon : en direct");

const m = M.monDuel(duel([]), "bb", avant);
ok(m && m.moi === "b" && m.defie === true && m.contre.prenom === "Léa" && m.lien === D.lienDuel("abcdefghijk", "abcdefabcdef"), "vu par Sam : Léa le défie, le lien ouvre la scène");
ok(!("ha" in (M.monDuel({ ...duel([]), ha: "secret", hb: "x" }, "bb", avant) ?? {})), "jamais les `h` des joueurs");
ok(M.etatEnMots(m) === "Léa te défie, jusqu’à 20 h" && M.boutonEnMots(m) === "Relever le défi", "« Léa te défie, jusqu’à 20 h » · « Relever le défi »");
const ouvert = M.monDuel(duel([], null), "aa", avant);
ok(ouvert.contre === null && M.etatEnMots(ouvert) === M.PHRASES_MES_DUELS.attendOuvert && M.boutonEnMots(ouvert) === "▶ Voir", "mon défi ouvert : en attente de l'autre camp, « ▶ Voir »");
const aMoi = M.monDuel(duel([tb]), "aa", avant);
ok(M.etatEnMots(aMoi) === "À toi de jouer, avant 20 h" && M.boutonEnMots(aMoi) === "Jouer mon tour", "à moi après lui : « Jouer mon tour »");
ok(M.etatEnMots(M.monDuel(duel([tb]), "bb", avant)) === "Léa joue son tour (jusqu’à 20 h)", "j'ai répondu : « Léa joue son tour »");
ok(M.etatEnMots(M.monDuel(duel([]), "aa", avant)) === "Sam n’a pas encore répondu (jusqu’à 20 h)", "j'ai lancé : « Sam n'a pas encore répondu »");
ok(M.etatEnMots(M.monDuel(duel([tb, ta]), "aa", entre)) === "🗳️ La salle vote jusqu’à 21 h", "au vote : « 🗳️ La salle vote jusqu'à 21 h »");
ok(M.PHRASES_MES_DUELS.sur("Le chat au piano", 74) === "sur « Le chat au piano » à 1:14", "la vidéo et sa seconde");

const l = M.trierMesDuels([
  { id: "1", statut: "vote", le: 9 },
  { id: "2", statut: "attend", le: 9 },
  { id: "3", statut: "a-jouer", le: 1 },
  { id: "4", statut: "a-jouer", le: 8 },
  { id: "5", statut: "direct", le: 0 },
]);
ok(l.map((x) => x.id).join("") === "54321", "l'ordre : en direct, à jouer (les plus récents d'abord), en attente, au vote");
ok(M.trierMesDuels(Array.from({ length: 20 }, (_, i) => ({ id: String(i), statut: "attend", le: i }))).length === M.MES_DUELS.montres, "huit au plus");

const tout = JSON.stringify(M.PHRASES_MES_DUELS);
ok(!/exemple/i.test(tout), "jamais le mot « exemple »");

console.log(echecs ? `\n${echecs} échec(s).` : "\nMes duels : tout est bon.");
process.exit(echecs ? 1 : 0);
