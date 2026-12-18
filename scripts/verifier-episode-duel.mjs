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

// 😇😈 (lot AD5) les côtés nommés dans l'épisode et dans ce qui part sur WhatsApp
ok(E.nomDansLEpisode({ prenom: "Élodie", cote: "ange" }, true) === "😇 L’Ange d’Élodie" && E.nomDansLEpisode({ prenom: "Kilian", cote: "demon" }) === "😈 le Démon de Kilian" && E.nomDansLEpisode({ prenom: "Léa" }) === "Léa", "😇😈 « 😇 L'ange d'Élodie », « 😈 le Démon de Kilian » ; sans côté, son prénom");
ok(E.tribuneDuJoueur({ prenom: "Kilian", cote: "demon" }) === "Tribune du Démon de Kilian" && E.tribuneDuJoueur({ prenom: "Élodie", cote: "ange" }) === "Tribune de l’Ange d’Élodie" && E.tribuneDuJoueur({ prenom: "Léa" }) === "Tribune de Léa", "😇😈 « Tribune du Démon de Kilian », « Tribune de Léa »");
const jc = { a: { q: "a", prenom: "Kilian", figurine: null, camp: 1, moi: false, cote: "demon" }, b: { q: "b", prenom: "Hugo", figurine: null, camp: 2, moi: true } };
ok(E.texteDeLaCarte(jc, { resultat: { bascule: "a" } })[0] === "La salle a basculé chez 😈 le Démon de Kilian", "😇😈 le partage : « La salle a basculé chez 😈 le Démon de Kilian »");
const P = E.PHRASES_EPISODE;
ok(P.ouvrir(39) === "▶ L’épisode · 0:39", "« ▶ L’épisode · 0:39 »");
ok(P.preuve("Léa", 76) === "⏪ La preuve de Léa : 3 s à 1:16", "« ⏪ La preuve de Léa : 3 s à 1:16 »");
ok(E.titreDeLEpisode({ question: "Ce chat ?" }) === "Ce chat ?", "le titre : la question du camp");
ok(!/exemple/i.test(JSON.stringify(P)) && !/\d+ (personnes|votes)/.test(JSON.stringify(P)), "jamais le mot « exemple », jamais un chiffre de votes");

// ✨ (lot L3) les meilleurs moments — `src/lib/direct/moments-duel.ts` (maquette validée le 5 décembre 2026)
const M = charger("src/lib/direct/moments-duel.ts");
ok(M.MOMENTS.n === 3, "trois moments");
// les phrases d'une voix : les segments de sa transcription, recollés jusqu'à une fin de phrase, bornés à la voix
const seg = [
  { start: 0.2, end: 3.6, text: " Elle a dit oui pour pas le vexer !" },
  { start: 3.9, end: 6.1, text: " Devant tout un stade," },
  { start: 6.1, end: 9.4, text: " elle pouvait pas dire non." },
  { start: 9.8, end: 15.9, text: " Moi, je l'aurais demandée en tête-à-tête, au calme." },
  { start: 16.3, end: 31, text: " C'est un piège !" },
];
const ph = M.phrasesDeLaTranscription(seg, 18);
ok(ph.length === 4, "4 phrases : « Devant tout un stade, » se recolle à la suite de sa phrase (jamais coupée au milieu)");
ok(ph[1].texte === "Devant tout un stade, elle pouvait pas dire non." && ph[1].a === 3.9 && ph[1].b === 9.4, "la phrase recollée garde ses vraies limites (3,9 s → 9,4 s)");
ok(ph[3].b === 18, "bornée à la durée de la voix");
ok(M.phrasesDeLaTranscription(null, 10).length === 0 && M.phrasesDeLaTranscription([{ start: 0, end: 4, text: "sans point final" }], 10).length === 1, "sans transcription : rien ; une phrase sans point : une phrase");
const beaucoup = Array.from({ length: 20 }, (_, k) => ({ start: k, end: k + 0.9, text: `Phrase ${k}.` }));
ok(M.phrasesDeLaTranscription(beaucoup, 25).length === M.MOMENTS.phrasesMax, "trop de phrases : les plus courtes se recollent (12 au plus)");
ok(M.phrasesValides([{ a: 0, b: 2, texte: "Un." }, { a: "x" }, { a: 1, b: 9, texte: "Deux." }, { a: 0.5, b: 1, texte: "En arrière." }], 5).length === 2, "des phrases relues sans confiance : bornées, dans l'ordre");

// les phrases du débat : le défié d'abord ; une pancarte = une phrase ; une voix transcrite = ses phrases
const pancarteB = { de: "b", arme: "pancarte", texte: "ELLE A DIT OUI. FIN DU DÉBAT.", le: 1 };
const voixA = { de: "a", arme: "voix", duree: 18, son: "x", texte: ph.map((x) => x.texte).join(" "), phrases: ph, le: 2 };
const debat = M.phrasesDuDebat([voixA, pancarteB]);
ok(debat.length === 5 && debat[0].de === "b" && debat[0].arme === "pancarte", "le défié d'abord : sa pancarte, puis les 4 phrases de la voix");
ok(debat[1].a === 0 && debat[4].b === 18, "la voix entière est couverte, du début à la fin");
ok(ph.every((x, j) => debat[j + 1].b <= (ph[j + 1]?.a ?? 18) + 1e-9 && debat[j + 1].a >= (ph[j - 1]?.b ?? 0) - 1e-9), "aucune fenêtre ne mord sur la phrase voisine (elles se touchent dans le silence entre deux phrases)");
ok(debat[2].a === 3.7 && debat[2].b === 9.8, "une fenêtre : un peu avant sa phrase (0,2 s), un peu après (0,4 s), sans dépasser la voisine");
ok(M.phrasesDuDebat([{ de: "a", arme: "voix", duree: 12, son: "x", texte: "Sans phrases", le: 1 }]).length === 1, "une voix sans phrases horodatées : une seule phrase (jamais coupée)");

// une réaction compte pour la phrase dite une seconde avant elle
ok(M.phraseDeLaReaction(debat, { de: "a", s: 4.2 }) === 1, "à 4,2 s de la voix (3,2 s une seconde avant) : la 1re phrase");
ok(M.phraseDeLaReaction(debat, { de: "a", s: 5.2 }) === 2, "à 5,2 s : la 2e phrase");
ok(M.phraseDeLaReaction(debat, { de: "b", s: 3 }) === 0, "pendant la pancarte : la pancarte");

// les moments : là où le plus de gens ont réagi, au moins un de chaque joueur, dans l'ordre du débat
const r = (q, de, s, quoi = "passe") => ({ q, de, s, quoi });
const rx = [r("kilian", "b", 2), r("aurelia", "b", 3, "coeur"), r("teddy", "a", 6), r("aurelia", "a", 7), r("kilian", "a", 17.5), r("teddy", "a", 17.8), r("aurelia", "a", 18.2, "coeur")];
ok(JSON.stringify(M.choisirMoments(debat, rx)) === JSON.stringify([0, 2, 4]), "la pancarte, « Devant tout un stade… », « C'est un piège ! »");
ok(JSON.stringify(M.choisirMoments(debat, [r("kilian", "a", 6), r("teddy", "a", 6.5), r("aurelia", "a", 7), r("lou", "a", 17.5), r("max", "a", 17.6)])).includes("0"), "même sans réaction sur elle, la pancarte du défié reste : au moins un moment de chaque joueur");
ok(M.choisirMoments(debat, [r("kilian", "a", 6), r("kilian", "a", 6.4), r("kilian", "a", 6.8)]).length === 0, "une seule personne qui réagit trois fois compte une fois : trop peu, les tours entiers");
ok(M.choisirMoments(debat, rx.slice(0, 2)).length === 0, "la salle a peu réagi : pas de moments (les tours entiers)");
ok(M.choisirMoments(debat.slice(0, 3), rx).length === 0, "pas plus de trois phrases : les tours entiers");
const mont = M.montageDuDuel([voixA, pancarteB], rx.map((x) => ({ ...x, prenom: x.q, figurine: null, vers: "a" })));
ok(mont.moments.length === 3 && mont.phrases[4].rx.length === 3 && mont.phrases[3].rx.length === 0, "le montage : les phrases, quelques visages de ce que la salle y a fait, les moments");
ok(!("n" in mont.phrases[0]) && !JSON.stringify(mont).includes("score"), "jamais un nombre de réactions dans le montage");
// un geste de la salle, relu sans confiance
const montre = (t) => (t.arme === "voix" ? t.duree + 1 : 6);
ok(JSON.stringify(M.momentValide({ de: "a", s: 7.34 }, [voixA, pancarteB], montre)) === JSON.stringify({ de: "a", s: 7.3 }), "un geste pendant un tour : son tour, sa seconde");
ok(M.momentValide({ de: "a", s: 40 }, [voixA], montre) === null && M.momentValide({ de: "b", s: 1 }, [voixA], montre) === null && M.momentValide({ de: "c", s: 1 }, [voixA], montre) === null, "hors du tour, un tour pas joué, un côté inconnu : rien");

// l'épisode avec ses moments
const avecMontage = { ...verdict, montage: mont };
const plansM = E.plansDeLEpisode(duel([voixA, pancarteB]), avecMontage);
ok(JSON.stringify(plansM.map((x) => x.cle)) === JSON.stringify(["generique", "passage", "moment", "moment", "moment", "salle", "verdict"]), "les moments à la place des deux tours");
ok(plansM[2].de === "b" && plansM[2].n === 1 && plansM[4].n === 3, "dans l'ordre du débat, numérotés 1, 2, 3");
ok(Math.abs(plansM[3].duree - (9.8 - 3.7 + 1)) < 1e-9, "un moment de voix : sa fenêtre entière et une respiration");
ok(plansM[2].duree === E.EPISODE.pancarte, "une pancarte : le temps de la lire");
ok(E.dureeDeLEpisode(plansM) < E.dureeDeLEpisode(E.plansDeLEpisode(duel([voixA, pancarteB]), verdict)), "plus court que les tours entiers");
ok(JSON.stringify(E.plansDeLEpisode(duel([voixA, pancarteB]), { ...verdict, montage: { phrases: mont.phrases, moments: [] } }).map((x) => x.cle)).includes('"tour","tour"'), "sans moments : les tours entiers, comme avant");
const PM = M.PHRASES_MOMENTS;
ok(PM.moment(2, 3) === "✨ Moment 2/3" && PM.passeChez("Kilian", "Elodie") === "🚶 Kilian passe chez Elodie" && PM.passeChez("", "Fabiano") === "🚶 passe chez Fabiano", "« ✨ Moment 2/3 », « 🚶 Kilian passe chez Elodie », sans nom hors de ClikMe");
ok(!/exemple/i.test(JSON.stringify(PM)), "jamais le mot « exemple »");

// 😂 la rangée « Réagis » d'un duel (maquette validée le 5 décembre 2026)
ok(M.REACTIONS_DUEL.map((x) => x.e).join("") === "😂😱😠👏🤔" && !M.REACTIONS_DUEL.some((x) => x.cle === "coeur"), "cinq réactions (😂 😱 😠 👏 🤔), sans ❤️ (le cœur reste sous le Mini-moi)");
ok(M.reactionDuelValide("rire") && !M.reactionDuelValide("coeur") && M.quoiValide("passe") && M.quoiValide("bravo") && !M.quoiValide("triste"), "les gestes connus : 🚶, ❤️, et les cinq réactions");
ok(M.REACTIONS_PAR_MINUTE === 12, "douze réactions par minute au plus, comme dans le fil");
ok(M.listePrenoms(["Teddy"]) === "Teddy" && M.listePrenoms(["Teddy", "Kilian"]) === "Teddy et Kilian" && M.listePrenoms(["Teddy", "Kilian", "Aurelia"]) === "Teddy, Kilian et Aurelia" && M.listePrenoms(["A", "B", "C", "D"]) === "A, B et d’autres", "« Teddy, Kilian et Aurelia », « A, B et d’autres » (jamais un nombre)");
ok(M.PHRASES_MOMENTS.ontReagi("rire", ["Teddy", "Kilian", "Aurelia"]) === "😂 Teddy, Kilian et Aurelia ont ri" && M.PHRASES_MOMENTS.ontReagi("bravo", ["Lou"]) === "👏 Lou a applaudi", "« 😂 Teddy, Kilian et Aurelia ont ri », « 👏 Lou a applaudi » (sans accord de genre)");
ok(M.PHRASES_MOMENTS.reagissent("rire", ["Teddy", "Kilian"]) === "😂 Teddy et Kilian rient" && M.PHRASES_MOMENTS.reagissent("surprise", ["Teddy"]) === "😱 Teddy sursaute", "aux joueurs, pendant leur tour : « 😂 Teddy et Kilian rient »");
ok(M.PHRASES_MOMENTS.salleA("rire") === "😂 La salle a ri", "hors de ClikMe : « 😂 La salle a ri »");
const vis = (prenom, quoi, vers) => ({ quoi, vers, prenom, figurine: null });
const lignes = M.lignesDuMoment([vis("Kilian", "passe", "a"), vis("Teddy", "rire"), vis("Aurelia", "rire"), vis("Lou", "coeur", "a")], (c) => (c === "a" ? "Fabiano" : "Elodie"), "a");
ok(lignes.length === 3 && lignes[0].texte === "🚶 Kilian passe chez Fabiano" && lignes[1].texte === "❤️ Lou · à Fabiano" && lignes[2].texte === "😂 Teddy et Aurelia ont ri" && lignes[2].e === "😂" && lignes[2].visages.length === 2, "dans un moment : 🚶 et ❤️ un par un, les rires ensemble");
ok(M.lignesDuMoment([vis("", "rire"), vis("", "rire")], () => "Fabiano", "a")[0].texte === "😂 La salle a ri", "… sans nom : « 😂 La salle a ri »");
ok(M.iconeGeste("passe") === "🚶" && M.iconeGeste("coeur") === "❤️" && M.iconeGeste("reflexion") === "🤔", "les icônes de la fabrication");
// (les rires comptent pour les moments, une personne une fois par phrase)
const rires = [r("lou", "a", 17.5, "rire"), r("max", "a", 17.7, "rire"), r("zoe", "a", 18, "bravo"), r("lou", "a", 18.2, "rire")];
ok(JSON.stringify(M.choisirMoments(debat, rires)) === JSON.stringify([0, 1, 4]), "les rires choisissent « C'est un piège ! » (la pancarte du défié reste, au moins une de chaque joueur)");
ok(M.montageDuDuel([voixA, pancarteB], rires.map((x) => ({ ...x, prenom: x.q, figurine: null }))).phrases[4].rx.length === 3, "… et leurs visages (Lou une fois)");

// 🗳️ (lot L3) « Et tes potes ? » — `src/lib/direct/potes-duel.ts` (maquette validée le 5 décembre 2026)
const T = charger("src/lib/direct/potes-duel.ts");
const D = charger("src/lib/direct/duel-eclair.ts");
const H = 3_600_000;
ok(T.POTES.dureeMs === 24 * H, "les potes votent 24 h");
// à distance : le verdict à 21 h, les potes jusqu'au lendemain 21 h (l'heure de Paris, même au changement d'heure)
const joues = [{ de: "b", arme: "pancarte", le: 1 }, { de: "a", arme: "pancarte", le: 2 }];
const distance = { jour: "2026-12-05", tours: joues, b: { q: "x" } };
const f1 = T.fenetreDesPotes(distance, D.heureDeParis("2026-12-05", 22));
ok(f1 && f1.verdict === D.heureDeParis("2026-12-05", 21) && f1.fin === D.heureDeParis("2026-12-06", 21), "à distance : du verdict de 21 h au lendemain 21 h");
ok(T.fenetreDesPotes({ ...distance, jour: "2026-10-24" }, 0).fin - T.fenetreDesPotes({ ...distance, jour: "2026-10-24" }, 0).verdict === 25 * H, "… le soir du passage à l'heure d'hiver, la nuit dure une heure de plus : jusqu'au lendemain 21 h quand même");
ok(!T.potesOuverts(distance, D.heureDeParis("2026-12-05", 20)) && T.potesOuverts(distance, D.heureDeParis("2026-12-05", 21)) && T.potesOuverts(distance, D.heureDeParis("2026-12-06", 20)) && !T.potesOuverts(distance, D.heureDeParis("2026-12-06", 21)), "ouverts du verdict à la fin, fermés avant et après");
ok(T.fenetreDesPotes({ ...distance, tours: joues.slice(0, 1) }, 0) === null && T.fenetreDesPotes({ ...distance, refuse: true }, 0) === null, "sans les deux tours, ou refusé : pas de vote des potes");
// en direct : 24 h après le verdict, qui tombe tout de suite
const t0 = Date.UTC(2026, 11, 5, 17, 0);
const direct = { jour: "2026-12-05", b: { q: "x" }, direct: { lance: t0, accepte: t0 + 2000 }, tours: [{ de: "b", arme: "pancarte", le: t0 + 5000 }, { de: "a", arme: "pancarte", le: t0 + 12_000 }] };
const vd = t0 + 12_000 + 6000 + 10_000; // (le tour de « a », joué à 12 s, passe 6 s ; puis 10 s de dernier mot)
const f2 = T.fenetreDesPotes(direct, t0 + H);
ok(f2 && f2.verdict === vd && f2.fin === vd + 24 * H, "en direct : 24 h après le verdict (tombé tout de suite)");
ok(T.fenetreDesPotes(direct, t0 + 20_000) === null, "… pas avant le verdict (le duel se joue encore)");
// qui voit quoi
const votes = new Map([["vInes", "a"], ["vSarah", "b"], ["vLou", "a"]]);
const fin = { fin: 99 };
const ines = T.potesVus(votes, fin, true, "vInes", false);
ok(ines.mien === "a" && ines.tetes.a.length === 2 && ines.tetes.a[0].moi && ines.penche < 0 && !("total" in ines) && !("bascule" in ines), "Inès a voté : son vote, des têtes (la sienne d'abord), la jauge ; jamais le nombre, pas encore de verdict");
const nouveau = T.potesVus(votes, fin, true, "vNoe", false);
ok(!nouveau.mien && !nouveau.tetes && !("penche" in nouveau), "un pote qui n'a pas voté ne voit pas où penchent les autres");
const vuJoueur = T.potesVus(votes, fin, true, null, true);
ok(vuJoueur.total === 3 && vuJoueur.tetes && typeof vuJoueur.penche === "number", "un joueur : le compteur (3 votes) et la jauge");
const ferme = T.potesVus(votes, fin, false, "vNoe", false);
ok(ferme.bascule === "a" && ferme.tetes && !("total" in ferme), "fermé : le verdict des potes (chez « a ») pour tous, jamais le nombre");
ok(T.potesVus(new Map([["v1", "a"], ["v2", "b"]]), fin, false, null, false).bascule === "egal", "autant de chaque côté : à égalité");
ok(JSON.stringify(T.potesVus(votes, fin, true, "vInes", false).tetes).includes('"prenom":""'), "des têtes sans nom");
// l'heure, à Paris
ok(T.jusquA(D.heureDeParis("2026-12-06", 21), D.heureDeParis("2026-12-05", 22)) === "jusqu’à demain 21 h", "« jusqu’à demain 21 h »");
ok(T.jusquA(Date.UTC(2026, 11, 5, 17, 42), Date.UTC(2026, 11, 5, 9, 0)) === "jusqu’à 18 h 42", "« jusqu’à 18 h 42 »");
const PP = T.PHRASES_POTES;
ok(PP.compteur(47) === "🗳️ Et tes potes ? · 47 votes" && PP.compteur(1) === "🗳️ Et tes potes ? · 1 vote", "« 🗳️ Et tes potes ? · 47 votes », « · 1 vote »");
ok(PP.seuls("Fabiano") === "🔒 Fabiano et toi seuls voyez ce chiffre" && PP.basculeChez("Fabiano") === "🏁 Les potes ont basculé chez Fabiano", "« 🔒 Fabiano et toi seuls voyez ce chiffre », « 🏁 Les potes ont basculé chez Fabiano »");
ok(!/exemple/i.test(JSON.stringify(PP)), "jamais le mot « exemple »");

console.log(echecs ? `\n${echecs} échec(s).` : "\nL'épisode d'un duel : tout est bon.");
process.exit(echecs ? 1 : 0);
