// ⚔️ LE DUEL ÉCLAIR (phase 2, lots D1 à D4, 3 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/duel-eclair.ts`.
//
// Ce qui se vérifie ici : 20 h à Paris (heure d'hiver comme d'été), l'état d'un duel (l'adversaire d'abord, un seul tour
// chacun, éteint sans réponse avant 20 h ou après « Pas aujourd'hui »), à qui le tour (le défi ouvert compris), la
// pancarte de 40 signes relue, la preuve de 3 s, le lien d'invitation, les phrases.
//
//   node scripts/verifier-duel-eclair.mjs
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

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// 20 h à Paris
ok(D.heureDeParis("2026-12-03", 20) === Date.UTC(2026, 11, 3, 19), "3 décembre, 20 h à Paris = 19 h UTC (heure d'hiver)");
ok(D.heureDeParis("2026-07-14", 20) === Date.UTC(2026, 6, 14, 18), "14 juillet, 20 h à Paris = 18 h UTC (heure d'été)");

const vingt = D.heureDeParis("2026-12-03", 20);
const avant = vingt - 3600_000;
const apres = vingt + 60_000;
const joueur = (q, camp) => ({ q, prenom: q, figurine: null, camp });
const duel = (tours, b = joueur("bb", 2), refuse) => ({
  id: "abcdefabcdef", video: "abcdefghijk", titre: "T", t: 74, question: "?", camps: [{}, {}],
  a: joueur("aa", 1), b, jour: "2026-12-03", le: 0, tours, ...(refuse ? { refuse: true } : {}),
});
const tb = { de: "b", arme: "pancarte", texte: "non", le: 1 };
const ta = { de: "a", arme: "preuve", t: 70, le: 2 };

ok(D.etatDuel(duel([]), avant) === "attend-b", "lancé : l'adversaire d'abord");
ok(D.etatDuel(duel([]), apres) === "eteint", "sans réponse à 20 h : il s'éteint");
ok(D.etatDuel(duel([], undefined, true), avant) === "eteint", "« Pas aujourd'hui » : il s'éteint");
ok(D.etatDuel(duel([tb]), avant) === "attend-a", "l'adversaire a joué : à celui qui a lancé");
ok(D.etatDuel(duel([tb]), apres) === "fini", "à 20 h, un seul tour joué : fini quand même");
ok(D.etatDuel(duel([tb, ta]), avant) === "fini", "un tour chacun : fini");

ok(D.monTour(duel([]), "bb", 2, avant) === "b", "l'adversaire voit son tour");
ok(D.monTour(duel([]), "aa", 1, avant) === null, "celui qui a lancé attend");
ok(D.monTour(duel([tb]), "aa", 1, avant) === "a", "puis c'est à lui");
ok(D.monTour(duel([tb]), "bb", 2, avant) === null, "un seul tour chacun");
ok(D.monTour(duel([], null), "cc", 2, avant) === "b", "défi ouvert : quelqu'un de l'autre camp peut le prendre");
ok(D.monTour(duel([], null), "cc", 1, avant) === null, "défi ouvert : pas quelqu'un du même camp");
ok(D.monTour(duel([], null), "cc", null, avant) === null, "défi ouvert : pas sans camp");
ok(D.monTour(duel([]), "bb", 2, apres) === null, "après 20 h : plus personne");

// la pancarte
ok(D.texteDePancarteDuel("  C'était   une faute ! ")?.texte === "C'était une faute !", "une pancarte : les espaces resserrés");
ok("refus" in D.texteDePancarteDuel("   "), "une pancarte vide : refusée");
ok("refus" in D.texteDePancarteDuel("a".repeat(41)) && "texte" in D.texteDePancarteDuel("a".repeat(40)), "40 signes au plus");
ok("refus" in D.texteDePancarteDuel("va sur www.site.fr"), "un lien : refusé (relue comme le reste)");
ok("refus" in D.texteDePancarteDuel(42), "pas un texte : refusé");

// la preuve
ok(D.debutDePreuve(74, 150) === 74, "une preuve à 1:14");
ok(D.debutDePreuve(149, 150) === 147, "les 3 s tiennent dans la vidéo");
ok(D.debutDePreuve(-1, 150) === null && D.debutDePreuve("74", 150) === null && D.debutDePreuve(NaN, 150) === null, "une seconde fausse : refusée");

// l'identifiant et le lien
ok(D.idDuelValide("abc123def456") && !D.idDuelValide("ABC123def456") && !D.idDuelValide("abc"), "un identifiant de duel : 12 signes");
const lien = D.lienDuel("dQw4w9WgXcQ", "abc123def456");
ok(lien === "/collection?duel=dQw4w9WgXcQ.abc123def456#decouvrir", "le lien de l'invitation");
const lu = D.duelDuLien(new URL(lien, "https://clikme.fr").searchParams.get("duel"));
ok(lu?.video === "dQw4w9WgXcQ" && lu?.id === "abc123def456", "le lien relu : la vidéo et le duel");
ok(D.duelDuLien("nimporte") === null && D.duelDuLien(null) === null, "un lien faux : rien");

// 🚶 la salle qui traverse (lot D4)
ok(D.voteOuvert({ jour: "2026-12-03" }, D.heureDeParis("2026-12-03", 21) - 1000) && !D.voteOuvert({ jour: "2026-12-03" }, D.heureDeParis("2026-12-03", 21)), "on traverse jusqu'à 21 h (Paris)");
ok(!D.voteOuvert({ jour: "2026-12-03", refuse: true }, D.heureDeParis("2026-12-03", 12)), "un défi refusé : pas de salle");
ok(D.penche(0, 0) === 0 && D.penche(3, 3) === 0, "la lumière : au milieu quand c'est égal ou vide");
ok(D.penche(3, 1) < 0 && D.penche(1, 3) > 0 && D.penche(0, 5) === 1, "… elle penche vers la tribune la plus pleine");
ok(D.coteValide("a") && D.coteValide("b") && !D.coteValide("c") && !D.coteValide(1), "une tribune : « a » ou « b »");
ok(D.PHRASES_DUEL.passe("Tom", "Léa") === "🚶 Tom passe chez Léa" && D.PHRASES_DUEL.coeur("Léa") === "❤️ à Léa", "« 🚶 Tom passe chez Léa », « ❤️ à Léa »");
ok(!/\d/.test(D.PHRASES_DUEL.taTribune("Léa") + D.PHRASES_DUEL.traverser("Léa") + D.PHRASES_DUEL.voteJusqua.replaceAll("21 h", "")), "la salle : jamais un chiffre (sauf l'heure)");

// 🏁 21 h, le résultat (lot D5)
ok(D.bascule(3, 1) === "a" && D.bascule(1, 3) === "b" && D.bascule(2, 2) === "egal" && D.bascule(0, 0) === "egal", "la salle a basculé du côté le plus plein (ou elle reste partagée)");
ok(D.mentionGagnee(2, 1).join() === "a" && D.mentionGagnee(0, 1).join() === "b", "une mention : à qui en a reçu le plus");
ok(D.mentionGagnee(1, 1).join() === "a,b" && D.mentionGagnee(0, 0).length === 0, "… les deux à égalité, personne sans mention");
ok(D.MENTIONS_DUEL.map((m) => m.e).join() === "😂,🎯,🤝" && D.mentionValide("fairplay") && !D.mentionValide("niveau"), "trois mentions : 😂 🎯 🤝");
ok(D.PHRASES_DUEL.basculeChez("Léa") === "🏁 À 21 h, la salle a basculé chez Léa", "« 🏁 À 21 h, la salle a basculé chez Léa »");
ok(/personne d’autre ne voit ce chiffre/.test(D.PHRASES_DUEL.vusParMoi(3)) && D.PHRASES_DUEL.vusParMoi(1).includes("1 personne a vu"), "combien l'ont vu : au joueur seul");

// les armes, les phrases
ok(D.ARMES_DUEL.map((a) => a.e).join() === "🎙,🪧,⏪" && D.armeValide("voix") && !D.armeValide("photo"), "les armes : 🎙 sa voix, 🪧, ⏪");

// 🎙 la voix (lot D3)
ok(D.dureeDeVoix(12.34) === 12.3, "une voix de 12 s");
ok(D.dureeDeVoix(31) === 30, "30 s au plus (un peu d'air au relâché)");
ok(D.dureeDeVoix(0.5) === null && D.dureeDeVoix(40) === null && D.dureeDeVoix("12") === null && D.dureeDeVoix(NaN) === null, "trop courte, trop longue, fausse : refusée");
ok(D.PHRASES_DUEL.voixEcoute(12.4) === "🎙 0:12", "« 🎙 0:12 »");
ok(D.PHRASES_DUEL.invitation("Léa", "😠", 74) === "⚔️ Léa te défie sur ton 😠 à 1:14", "« ⚔️ Léa te défie sur ton 😠 à 1:14 »");
ok(!/exemple/i.test(JSON.stringify(D.PHRASES_DUEL)) && !/exemple/i.test(D.PHRASES_DUEL.envoye("Sam")), "jamais le mot « exemple »");

// 🤝 (phase 3, lot E4) ce qu'on voit d'un joueur dans un partage hors de ClikMe
const acc = { a: true, b: false };
ok(JSON.stringify(D.dansLePartage(acc, "b", "a", false)) === '{"figurine":false,"voix":false}', "Hugo sans accord, partagé par Léa : silhouette, sans sa voix");
ok(JSON.stringify(D.dansLePartage(acc, "a", "b", false)) === '{"figurine":true,"voix":true}', "Léa d'accord, partagé par Hugo : son Mini-moi et sa voix");
ok(JSON.stringify(D.dansLePartage(acc, "a", "b", true)) === '{"figurine":true,"voix":false}', "15-17 ans : jamais la voix de l'autre, même d'accord");
ok(JSON.stringify(D.dansLePartage(acc, "b", "b", true)) === '{"figurine":true,"voix":true}', "sa propre voix, toujours");
ok(JSON.stringify(D.dansLePartage(acc, "a", null, false)) === '{"figurine":true,"voix":true}' && D.dansLePartage(acc, "b", null, false).voix === false, "partagé par un spectateur : chacun selon son accord");

// ↗ (lot E6) le lien de la page du débat
ok(D.lienDebat(false, "dUelNav0001", "abcdefghijkl") === "/debat/a.dUelNav0001.abcdefghijkl" && D.lienDebat(true, "dUelNav0001", "abcdefghijkl").startsWith("/debat/j."), "le lien : /debat/<a|j>.<vidéo>.<id>");
ok(JSON.stringify(D.debatDuLien("j.dUelNav0001.abcdefghijkl")) === '{"jeunes":true,"video":"dUelNav0001","id":"abcdefghijkl"}', "… relu : la maison des 15-17 ans, la vidéo, le duel");
ok(D.debatDuLien("x.dUelNav0001.abcdefghijkl") === null && D.debatDuLien("a.court.abcdefghijkl") === null && D.debatDuLien(null) === null, "… un lien faux : rien");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLe duel éclair : tout est bon.");
process.exit(echecs ? 1 : 0);
