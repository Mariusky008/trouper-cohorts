// ⚔️ LE DUEL EN DIRECT DANS LE SALON (lot L2, 5 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/duel-direct.ts`.
//
// Ce qui se vérifie ici : les règles validées avec la maquette (20 s pour accepter, un seul tour chacun de 30 s au plus,
// le défié d'abord, 10 s de dernier mot, le verdict tout de suite, les mentions deux minutes), chaque étape du duel, un
// temps passé sans réponse (le duel continue à distance), l'heure qui ne compte pas en direct (ni 20 h, ni 21 h), le vote
// et les mentions, les sous-titres qui s'écrivent, la bande et la jauge, les phrases.
//
//   node scripts/verifier-duel-direct.mjs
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
const X = charger("src/lib/direct/duel-direct.ts");
const D = charger("src/lib/direct/duel-eclair.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// les règles de la maquette validée
ok(X.DUEL_DIRECT.accepterMs === 20_000, "20 s pour accepter le défi");
ok(X.DUEL_DIRECT.tourS === 30, "un seul tour chacun, 30 s au plus");
ok(X.DUEL_DIRECT.dernierMotMs === 10_000, "10 s de dernier mot à la salle");
ok(X.DUEL_DIRECT.mentionsMs === 120_000, "les mentions, deux minutes après le verdict");

// un duel lancé en direct à 22 h (Paris) : l'heure ne compte pas
const jour = "2026-12-05";
const l = D.heureDeParis(jour, 22);
const joueur = (q, camp) => ({ q, prenom: q, figurine: null, camp });
const duel = (o = {}) => ({ id: "abcdefabcdef", video: "abcdefghijk", titre: "T", t: 74, question: "?", camps: [{}, {}], a: joueur("aa", 1), b: joueur("bb", 2), jour, le: l, tours: [], direct: { lance: l }, ...o });
const pancarte = (de, le) => ({ de, arme: "pancarte", texte: "ELLE A DIT OUI", le });
const voix = (de, le, duree) => ({ de, arme: "voix", son: "x", duree, texte: "Elle a dit oui pour pas le vexer", le });
const ph = (d, t) => X.phaseDirect(d, t);

ok(ph(duel(), l + 1000)?.etape === "defi" && ph(duel(), l + 1000).fin === l + 20_000, "lancé : le défi attend sa réponse, 20 s");
ok(ph(duel(), l + 20_000) === null, "sans réponse en 20 s : plus en direct");
ok(D.etatDuel(duel(), l + 20_000) === "eteint", "… et à 22 h, plus de défi à distance non plus (après 20 h)");
const midi = D.heureDeParis(jour, 12);
ok(D.etatDuel(duel({ le: midi, direct: { lance: midi } }), midi + 25_000) === "attend-b", "à midi, le défi non accepté redevient un défi à distance (jusqu'à 20 h)");
ok(D.etatDuel(duel(), l + 1000) === "attend-b" && D.voteOuvert(duel(), l + 1000), "en direct à 22 h : le défi attend, la salle peut déjà choisir");

const acc = duel({ direct: { lance: l, accepte: l + 4000 } });
ok(ph(acc, l + 5000)?.etape === "tour-b" && ph(acc, l + 5000).fin === l + 34_000, "accepté : le tour du défié, 30 s");
ok(D.monTour(acc, "bb", 2, l + 5000) === "b" && D.monTour(acc, "aa", 1, l + 5000) === null, "le défié d'abord, celui qui a lancé attend");
ok(ph(acc, l + 34_000 + 14_000)?.etape === "tour-b", "le chrono fini, le serveur attend encore un peu (la voix part)");
ok(ph(acc, l + 34_000 + 15_000) === null, "puis le tour n'est pas venu : le duel continue à distance");

const tb = duel({ direct: { lance: l, accepte: l + 4000 }, tours: [pancarte("b", l + 12_000)] });
ok(ph(tb, l + 13_000)?.etape === "montre-b" && ph(tb, l + 13_000).fin === l + 18_000, "sa pancarte passe devant la salle (le temps de la lire, 6 s)");
ok(ph(tb, l + 18_000)?.etape === "tour-a" && ph(tb, l + 18_000).fin === l + 48_000, "puis le tour de celui qui a lancé, 30 s");
ok(D.monTour(tb, "aa", 1, l + 18_000) === "a" && D.monTour(tb, "bb", 2, l + 18_000) === null, "un seul tour chacun");

const deux = duel({ direct: { lance: l, accepte: l + 4000 }, tours: [pancarte("b", l + 12_000), voix("a", l + 30_000, 8)] });
ok(ph(deux, l + 31_000)?.etape === "montre-a" && ph(deux, l + 31_000).fin === l + 39_000, "sa voix passe en entier (8 s et une respiration)");
ok(ph(deux, l + 39_000)?.etape === "dernier-mot" && ph(deux, l + 39_000).fin === l + 49_000, "puis 10 s de dernier mot à la salle");
ok(D.voteOuvert(deux, l + 48_000), "pendant le dernier mot, on traverse encore");
ok(ph(deux, l + 49_000)?.etape === "verdict" && ph(deux, l + 49_000).fin === l + 169_000, "puis le verdict, tout de suite ; les mentions deux minutes");
ok(!D.voteOuvert(deux, l + 49_000), "au verdict, le vote est fini (plus d'attente jusqu'à 21 h)");
ok(D.mentionsOuvertes(deux, l + 100_000) && !D.mentionsOuvertes(deux, l + 169_000), "les mentions se donnent encore deux minutes");
ok(D.etatDuel(deux, l + 49_000) === "fini" && ph(deux, l + 86_400_000)?.etape === "verdict", "le verdict reste, des jours après");

// joué pendant le défi : ça vaut acceptation
const direct = duel({ tours: [pancarte("b", l + 3000)] });
ok(ph(direct, l + 4000)?.etape === "montre-b", "un tour joué pendant le défi vaut acceptation");
// joué trop tard : plus en direct
const tard = duel({ direct: { lance: l, accepte: l + 1000 }, tours: [pancarte("b", l + 60_000)] });
ok(ph(tard, l + 61_000) === null, "un tour joué après le temps : plus en direct");
// joué avant la fin de l'autre : il passe après lui
const tot = duel({ direct: { lance: l, accepte: l }, tours: [voix("b", l + 10_000, 9), pancarte("a", l + 12_000)] });
ok(ph(tot, l + 13_000)?.etape === "montre-b" && ph(tot, l + 20_000)?.etape === "montre-a", "un tour joué pendant que l'autre passe : il attend son tour");
// refusé : plus rien
ok(ph(duel({ refuse: true }), l + 1000) === null && D.etatDuel(duel({ refuse: true }), l + 1000) === "eteint", "« Pas aujourd'hui » : il s'éteint, sans rien de blessant");
// un duel éclair : rien ne change
const eclair = duel({ direct: undefined, le: midi });
ok(ph(eclair, midi + 1000) === null && D.voteOuvert(eclair, midi + 1000) && !D.voteOuvert(eclair, D.heureDeParis(jour, 21)), "un duel éclair : le vote jusqu'à 21 h, comme avant");

// l'écran : le chrono, les sous-titres, la bande, la jauge
ok(X.resteS({ fin: 30_000 }, 6_500) === 24 && X.resteS({ fin: 30_000 }, 40_000) === 0, "le chrono : les secondes qui restent, jamais moins de zéro");
ok(X.chrono(23) === "0:23" && X.chrono(30) === "0:30", "« 0:23 »");
ok(X.motsDits("un deux trois quatre", 8, 0) === "un" && X.motsDits("un deux trois quatre", 8, 4) === "un deux" && X.motsDits("un deux trois quatre", 8, 9) === "un deux trois quatre", "ses mots s'écrivent pendant qu'il parle");
ok(X.motsDits("un deux", 0, 0) === "un deux", "sans durée : tout de suite");
ok(X.placeDansLaBande("b", 0, 1) < 42 && X.placeDansLaBande("a", 0, 1) > 58 && X.placeDansLaBande(null, 0, 1) === 50, "la bande : le défié à gauche, celui qui a lancé à droite, le milieu au milieu");
ok(X.curseurDeLaJauge(1) < 50 && X.curseurDeLaJauge(-1) > 50 && X.curseurDeLaJauge(0) === 50, "la jauge penche vers la tribune la plus pleine");
ok(X.quiJoue({ etape: "tour-b" }) === "b" && X.quiJoue({ etape: "montre-a" }) === "a" && X.quiJoue({ etape: "verdict" }) === null, "à qui le chrono");
ok(X.seJoue({ etape: "defi" }) && !X.seJoue({ etape: "verdict" }) && !X.seJoue(null), "se joue : du défi au dernier mot");

// les phrases
const P = X.PHRASES_DUEL_DIRECT;
ok(P.defiPourToi("Fabiano") === "⚔️ Fabiano te lance un duel !", "« ⚔️ Fabiano te lance un duel ! »");
ok(P.unTourChacun.includes("30 s"), "« Un tour chacun · 30 s au plus »");
ok(P.tourDe("Elodie") === "Le tour d’Elodie" && P.tourDe("Fabiano") === "Le tour de Fabiano", "« Le tour d’Elodie », « Le tour de Fabiano »");
ok(P.basculeChez("toi") === "🏁 La salle a basculé chez toi" && !P.basculeChez("Elodie").includes("21 h"), "le verdict, sans « 21 h »");
ok(P.coeurA("Elodie").includes("personne d’autre"), "le nombre de ❤️ : à celui qui les reçoit seulement");
const toutes = Object.values(P).map((v) => (typeof v === "function" ? v("Léa", "Hugo") : v)).join(" ");
ok(!/exemple/i.test(toutes), "jamais le mot « exemple »");
ok(!/\d+ (votes?|personnes?)/.test(toutes), "jamais un chiffre de vote ni de cœurs");

// ═══ ⚔️ LA SCÈNE DU DUEL À DISTANCE (lot L2, suite) — `src/lib/direct/duel-distance.ts` ═══
const Z = charger("src/lib/direct/duel-distance.ts");
const pb = pancarte("b", 1);
const va = voix("a", 2, 8);
ok(Z.DUEL_DISTANCE.entreeMs === 1500, "à distance : l'entrée « Fabiano ⚔️ Elodie », 1,5 s");
ok(Z.emission([pb, va], 500).etape === "entree", "l'émission commence par l'entrée");
const e1 = Z.emission([va, pb], 2000);
ok(e1.etape === "tour" && e1.tour.de === "b" && e1.debut === 1500, "puis le tour du défié d'abord (même rangé après)");
const e2 = Z.emission([pb, va], 1500 + 6000 + 100);
ok(e2.etape === "tour" && e2.tour.de === "a" && e2.debut === 7500, "sa pancarte lue (6 s), le tour de celui qui a lancé");
ok(Z.emission([pb, va], 1500 + 6000 + 9000).etape === "fin", "sa voix passée en entier (8 s et une respiration) : fini");
ok(Z.dureeEmission([pb, va]) === 16_500 && Z.dureeEmission([]) === 1500, "la durée de l'émission");
ok(Z.emission([pb], 0, 0).etape === "tour", "« ↻ Revoir », après mon tour : sans l'entrée");
ok(Z.emission([], 2000).etape === "fin", "aucun tour joué : rien à rejouer");
const PZ = Z.PHRASES_DUEL_DISTANCE;
ok(PZ.tonTour === "Ton tour, le seul · jusqu’à 20 h" && PZ.voteJusqua.includes("21 h"), "« Ton tour, le seul · jusqu’à 20 h », « 🗳️ Vote jusqu’à 21 h »");
ok(PZ.salleVote("pancarte").endsWith("verra ta pancarte") && PZ.salleVote("voix").endsWith("entendra ta voix"), "« chacun verra ta pancarte », « chacun entendra ta voix »");
ok(PZ.tuPasses("Elodie") === "🚶 Tu passes chez Elodie · ta traversée s’ajoute à la salle", "« ta traversée s’ajoute à la salle »");
const toutesZ = Object.values(PZ).map((v) => (typeof v === "function" ? v("pancarte", "Hugo") : v)).join(" ");
ok(!/exemple/i.test(toutesZ), "à distance : jamais le mot « exemple »");
ok(!/\d+ (votes?|personnes?|cœurs?)/.test(toutesZ), "à distance : jamais un chiffre de vote ni de cœurs");

// 👂 (R3) celui qui écoute réagit pour de vrai ; ✋ « Répondre à … »
const EC = { b: [{ s: 1.6, cle: "reflexion" }, { s: 3.4, cle: "fache" }] };
ok(Z.reactionDeLEcoute(EC, "b", 1.0) === null, "avant sa première réaction, celui qui écoute n'a pas d'émotion");
ok(Z.reactionDeLEcoute(EC, "b", 2.0)?.cle === "reflexion", "à 2 s du tour d'Elodie, Fabiano réfléchit (sa réaction de 1,6 s)");
ok(Z.reactionDeLEcoute(EC, "b", 3.5)?.cle === "fache", "à 3,5 s : sa réaction suivante prend la place");
ok(Z.reactionDeLEcoute(EC, "b", 6.5) === null, "longtemps après : il écoute, sans émotion inventée");
ok(Z.reactionDeLEcoute(EC, "a", 2.0) === null && Z.reactionDeLEcoute(undefined, "b", 2.0) === null, "pas de réaction pendant l'autre tour, ni sans rien");
ok(Z.joueurARepondre({ a: 1, b: 2 }, 1) === "b" && Z.joueurARepondre({ a: 1, b: 2 }, 2) === "a", "✋ on défie le joueur de l'autre camp");
ok(Z.joueurARepondre({ a: 1, b: 2 }, undefined) === null && Z.joueurARepondre({ a: 1 }, 2) === null, "✋ sans camp (ou sans adversaire), on ne sait pas encore qui");
ok(PZ.repondreA("Elodie") === "✋ Répondre à Elodie" && PZ.defier("Elodie") === "⚔️ Défier Elodie", "« ✋ Répondre à Elodie », « ⚔️ Défier Elodie »");

// ❓ (R3b) la question de la salle, et la réponse du joueur, rejouées après les tours
const QD = Z.QUESTION_DUEL;
const finTours = 1500 + 6000 + 9000;
const rep = { b: { arme: "ecrit" }, a: { arme: "voix", duree: 4 } };
ok(Z.emission([pb, va], finTours - 10, 1500, rep).etape === "tour", "avec des réponses, les tours passent d'abord");
const q1 = Z.emission([pb, va], finTours + 100, 1500, rep);
ok(q1.etape === "question" && q1.de === "b" && q1.debut === finTours, "puis « ❓ La question de … » posée au défié d'abord");
const r1 = Z.emission([pb, va], finTours + QD.carteMs + 100, 1500, rep);
ok(r1.etape === "reponse" && r1.de === "b", "… puis sa réponse");
const q2 = Z.emission([pb, va], finTours + QD.carteMs + QD.ecritMs + 100, 1500, rep);
ok(q2.etape === "question" && q2.de === "a", "puis la question posée à l'autre, et sa réponse");
ok(Z.dureeReponseMs({ arme: "voix", duree: 4 }) === 4800 && Z.dureeReponseMs({ arme: "ecrit" }) === QD.ecritMs, "une voix entière et une respiration ; un écrit, le temps de le lire");
const total = Z.dureeEmission([pb, va], 1500, rep);
ok(total === finTours + 2 * QD.carteMs + QD.ecritMs + 4800 && Z.emission([pb, va], total + 10, 1500, rep).etape === "fin", "la durée de l'émission compte les réponses ; ensuite, fini");
ok(Z.emission([pb, va], finTours + 100).etape === "fin" && Z.dureeEmission([pb, va]) === finTours, "sans réponse : rien ne change");
ok("refus" in Z.texteDeQuestion("   ") && "refus" in Z.texteDeQuestion("a".repeat(91)) && "refus" in Z.texteDeQuestion("va voir https://exemple.invalid"), "❓ une question vide, trop longue ou avec un lien : refusée");
ok(Z.texteDeQuestion("  Et si   elle avait dit non ? ").texte === "Et si elle avait dit non ?", "… sinon, propre");
ok(PZ.demandeA("Teddy", "Elodie") === "❓ Teddy demande à Elodie" && PZ.repondA("Elodie", "Teddy", true) === "🎙 Elodie répond à Teddy" && PZ.laQuestionDe("Teddy") === "❓ La question de Teddy", "« ❓ Teddy demande à Elodie », « 🎙 Elodie répond à Teddy »");

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
