// 🎬 L'ÉPISODE D'UN DUEL (phase 3, lot E1, 4 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/episode-duel.ts`.
//
// Ce qui se vérifie ici : pas d'épisode sans les deux tours et le verdict de 21 h ; l'ordre des plans (le générique, le
// passage s'il y en a un, celui qui a été défié d'abord, la salle, le verdict) ; une voix jamais coupée ; environ 45 s ;
// où en est la lecture ; les phrases (jamais le mot « exemple »).
//
//   node scripts/verifier-episode-duel.mjs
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
const E = charger("src/lib/direct/episode-duel.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const joueur = (q, camp) => ({ q, prenom: q, figurine: null, camp, moi: false });
const duel = (tours, o = {}) => ({ t: 74, question: "Ce chat ?", a: joueur("Léa", 1), b: joueur("Hugo", 2), tours, ...o });
const voixB = { de: "b", arme: "voix", duree: 12.4, le: 1 };
const pancarteA = { de: "a", arme: "pancarte", texte: "Le vase était au bord", le: 2 };
const verdict = { resultat: { bascule: "a", mentions: [] } };

ok(E.plansDeLEpisode(duel([voixB]), verdict).length === 0, "un seul tour joué : pas d'épisode");
ok(E.plansDeLEpisode(duel([voixB, pancarteA]), {}).length === 0, "pas encore 21 h (pas de verdict) : pas d'épisode");
ok(E.plansDeLEpisode(duel([voixB, pancarteA], { b: null }), verdict).length === 0, "personne n'a relevé : pas d'épisode");

const plans = E.plansDeLEpisode(duel([pancarteA, voixB]), verdict);
ok(plans.map((p) => p.cle + (p.de ?? "")).join(",") === "generique,passage,tourb,toura,salle,verdict", "générique, passage, le défié d'abord, puis celui qui a lancé, la salle, le verdict");
ok(plans[2].duree === 13.4, "une voix de 12,4 s : jouée en entier, et une seconde de respiration");
ok(plans[3].duree === 6, "une pancarte : 6 s pour la lire");
ok(E.dureeDeLEpisode(plans) === 39, "cette fois, 39 s");
ok(E.plansDeLEpisode(duel([pancarteA, voixB], { t: null }), verdict).every((p) => p.cle !== "passage"), "sans passage disputé : pas de plan du passage");
const longues = E.plansDeLEpisode(duel([{ ...voixB, duree: 30 }, { de: "a", arme: "voix", duree: 30, le: 2 }]), verdict);
ok(E.dureeDeLEpisode(longues) > 45 && longues.filter((p) => p.cle === "tour").every((p) => p.duree === 31), "deux voix de 30 s : jamais coupées, l'épisode dépasse 45 s (décidé le 4 décembre)");
ok(E.dureeDuTour({ arme: "preuve" }) === 4 && E.dureeDuTour({ arme: "voix" }) === 9, "une preuve : 4 s ; une voix sans durée : 8 s et la respiration");

ok(E.ouEnEst(plans, 0).i === 0 && E.ouEnEst(plans, 0).part === 0, "à 0 s : le générique");
ok(E.ouEnEst(plans, 3.5).i === 1, "à 3,5 s : le passage");
ok(E.ouEnEst(plans, 7).i === 2 && E.ouEnEst(plans, 7).part === 0, "à 7 s : le tour de Hugo commence");
ok(E.ouEnEst(plans, 100).fini && E.ouEnEst(plans, 100).i === 5, "après la fin : le verdict reste");
ok(E.debutDuPlan(plans, 3) === 20.4, "le tour de Léa commence à 20,4 s");

// ⚔️ (lot E2) la carte du fil : ceux qui étaient dans la salle, des prénoms, jamais un nombre
const sp = (prenom, moi = false) => ({ q: prenom, prenom, figurine: null, moi });
const la = E.etaientLa({ tribunes: { a: [sp("Tom"), sp("Moi", true)], b: [sp("Sam"), sp("Inès")] } });
ok(la.prenoms.join() === "Tom,Sam" && la.autres, "deux prénoms au plus (pas moi), et « d'autres »");
ok(E.PHRASES_EPISODE.etaientLa(la.prenoms, la.autres) === "Tom, Sam et d’autres étaient dans la salle", "« Tom, Sam et d’autres étaient dans la salle »");
ok(E.PHRASES_EPISODE.etaientLa(["Tom", "Sam"], false) === "Tom et Sam étaient dans la salle", "« Tom et Sam étaient dans la salle »");
ok(E.PHRASES_EPISODE.etaientLa(["Tom"], false) === "Tom était dans la salle", "« Tom était dans la salle »");
ok(E.PHRASES_EPISODE.etaientLa([], false) === "", "personne d'autre : rien");

// ⭐ (lot E3) mes épisodes, rangés par paire
const ep = (id, moiA, autre, le) => ({ titre: "x", salle: {}, duel: { id, a: { q: moiA ? "moi" : autre, prenom: moiA ? "Léa" : autre, figurine: null, moi: moiA }, b: { q: moiA ? autre : "moi", prenom: moiA ? autre : "Léa", figurine: null, moi: !moiA }, tours: [{ le }] } });
const g = E.groupesParPaire([ep("1", true, "Hugo", 10), ep("2", false, "Sam", 30), ep("3", false, "Hugo", 20), { titre: "x", salle: {}, duel: { id: "4", a: { q: "x", moi: false }, b: { q: "y", moi: false }, tours: [] } }]);
ok(g.map((x) => `${x.moi}+${x.avec.prenom}:${x.episodes.map((e) => e.duel.id).join("")}`).join() === "Léa+Sam:2,Léa+Hugo:31", "rangés par paire, le plus récent d'abord ; un duel où je ne joue pas : ignoré");
ok(E.PHRASES_EPISODE.paire("Léa", "Hugo") === "Léa et Hugo" && E.PHRASES_EPISODE.nEpisodes(3) === "3 épisodes" && E.PHRASES_EPISODE.nEpisodes(1) === "1 épisode", "« Léa et Hugo · 3 épisodes »");

// ↗ (lot E5) la carte qui part avec la vidéo
const jj = (moiA, moiB) => ({ a: { prenom: "Léa", moi: moiA }, b: { prenom: "Hugo", moi: moiB } });
ok(E.texteDeLaCarte(jj(true, false), { resultat: { bascule: "a" } }).join(" · ") === "J’ai fait basculer la salle ! · Et toi, tu serais dans quelle tribune ?", "Léa, chez qui la salle a basculé : « J'ai fait basculer la salle ! »");
ok(E.texteDeLaCarte(jj(false, true), { resultat: { bascule: "a" } })[0] === "La salle a basculé chez Léa", "Hugo : ce qui s'est passé, sans rien inventer");
ok(E.texteDeLaCarte(jj(true, false), { resultat: { bascule: "egal" } })[0] === "La salle est restée partagée", "à égalité : « La salle est restée partagée »");

const P = E.PHRASES_EPISODE;
ok(P.ouvrir(39) === "▶ L’épisode · 0:39", "« ▶ L’épisode · 0:39 »");
ok(P.preuve("Léa", 76) === "⏪ La preuve de Léa : 3 s à 1:16", "« ⏪ La preuve de Léa : 3 s à 1:16 »");
ok(E.titreDeLEpisode({ question: "Ce chat ?" }) === "Ce chat ?", "le titre : la question du camp");
ok(!/exemple/i.test(JSON.stringify(P)) && !/\d+ (personnes|votes)/.test(JSON.stringify(P)), "jamais le mot « exemple », jamais un chiffre de votes");

console.log(echecs ? `\n${echecs} échec(s).` : "\nL'épisode d'un duel : tout est bon.");
process.exit(echecs ? 1 : 0);
