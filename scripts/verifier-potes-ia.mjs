// 🤖 LES POTES IA (6 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/potes-ia.ts` (`docs/univers/potes-ia.md`).
//
// Ce qui se vérifie ici : les quatre potes, la fiche d'une vidéo (remise en ordre, ce qui sort de la vidéo retiré), la
// consigne (toujours une IA, la fiche seulement, les 15-17 ans), la conversation lue par le modèle, le nettoyage des
// réponses (les instants inventés retirés, coupé court, un mot interdit), qui répond.
//
//   node scripts/verifier-potes-ia.mjs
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
const P = charger("src/lib/direct/potes-ia.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// les quatre potes
ok(P.POTES_IA.map((p) => p.prenom).join() === "Jojo,Gus,Lou,Titi", "quatre potes IA : Jojo, Gus, Lou, Titi");
ok(P.nomPoteIA(P.POTES_IA[0]) === "Jojo · l’Enthousiaste", "toujours avec leur rôle");
ok(new Set(P.POTES_IA.map((p) => p.couleur)).size === 4, "une casquette de couleur chacun");

// les instants
ok(P.instant(74) === "1:14" && P.instant(5) === "0:05" && P.instant(3723) === "1:02:03", "instant : 1:14, 0:05, 1:02:03");
ok(P.lireInstant("1:14") === 74 && P.lireInstant("1:02:03") === 3723 && P.lireInstant(12) === 12 && P.lireInstant("1:75") === null && P.lireInstant("bof") === null, "lireInstant");

// la fiche
const video = { id: "abcdefghijk", titre: "Le retourné de la 89e", chaine: "Foot", duree: 151 };
const brut = {
  resume: "Un joueur marque d'un retourné à la 89e minute.",
  moments: [{ t: "1:14", quoi: "le retourné" }, { t: "1:10", quoi: "le défenseur ne saute pas" }, { t: "9:00", quoi: "hors de la vidéo" }, { t: "0:30", quoi: "" }],
  citations: [{ t: "2:05", texte: "« J'avais plus de jambes »" }],
  ambiance: "impressionnant",
  delicat: false,
};
const f = P.ficheDepuisModele(brut, video, 1000, "gemini");
ok(f && f.moments.length === 2 && f.moments[0].t === 70 && f.moments[1].t === 74, "fiche : les moments dans l'ordre, ce qui sort de la vidéo ou est vide retiré");
ok(f && f.citations[0].texte === "J'avais plus de jambes" && f.citations[0].t === 125, "fiche : la citation sans guillemets, à sa seconde");
ok(P.ficheDepuisModele({ resume: "", moments: [] }, video, 1) === null && P.ficheDepuisModele({ resume: "x y z", moments: [] }, video, 1) === null, "fiche sans résumé ou sans moment : rien");
ok(P.instantDansLaFiche(76, f) && !P.instantDansLaFiche(100, f), "un instant juste tombe près d'un moment ou d'une citation (± 4 s)");
ok(P.consigneFiche(video).includes("JSON") && P.consigneFiche(video).includes("2:31"), "la consigne de la fiche demande du JSON et donne la durée");

// la consigne d'un pote
const gus = P.potePourCle("gus");
const titi = P.potePourCle("titi");
const c = P.consignePote(gus, f, { prenom: "Elodie", passions: ["Foot"] });
ok(c.includes("pote IA de ClikMe") && c.includes(P.PHRASES_POTES_IA.pasUnVrai), "consigne : il est une IA et le dit");
ok(c.includes("1:14 : le retourné") && c.includes("« J'avais plus de jambes »") && c.includes("QUE ce qui est dans sa fiche"), "consigne : la fiche, et seulement la fiche");
ok(c.includes("Elodie") && c.includes("Foot") && c.includes("Jojo, Lou, Titi"), "consigne : son prénom, ses passions, les autres potes");
const cj = P.consignePote(titi, f, { jeunes: true });
ok(cj.includes("15 et 17 ans") && cj.includes("3114") && cj.includes(titi.caractereJeunes), "15-17 ans : plus doux, l'aide, le Chambreur adouci");
ok(P.consignePote(gus, { ...f, delicat: true }).includes("délicat"), "sujet délicat : sobre");
ok(P.consignePote(gus, null).includes("Aucune vidéo"), "sans vidéo : ses passions, sans inventer");

// la conversation lue par le modèle
const conv = P.conversationPourModele(gus, [
  { qui: "jojo", texte: "LE RETOURNÉ 😱" },
  { qui: "moi", texte: "énorme" },
  { qui: "lou", texte: "à 2:05 il le dit" },
  { qui: "gus", texte: "Mouais." },
  { qui: "moi", texte: "Gus t'es un vrai ?" },
], "Elodie");
ok(conv[0].role === "user" && conv[0].content.startsWith("Jojo : ") && conv[0].content.includes("Elodie : énorme") && conv[0].content.includes("Lou : "), "les autres sont lus, signés, réunis");
ok(conv[1].role === "assistant" && conv[1].content === "Mouais." && conv[2].role === "user" && conv.length === 3, "ses messages à lui sont les siens ; ça finit par un « user »");
ok(P.conversationPourModele(gus, [{ qui: "gus", texte: "salut" }])[0].role === "user", "jamais un « assistant » en premier");

// le nettoyage
const n1 = P.nettoyerReponse("Gus : « Mouais, regarde à 1:10, il dort. Et à 4:44 aussi. »", gus, f);
ok(n1 && n1.texte === "Mouais, regarde à 1:10, il dort. Et aussi." && n1.instants.join() === "70", "sans son prénom ni guillemets ; l'instant inventé (4:44) retiré, le vrai gardé");
const long = "Mouais. ".repeat(60);
ok(P.nettoyerReponse(long, gus, f).texte.length <= P.POTES_IA_REGLES.longueurMax, "coupé à 220 signes");
ok(P.nettoyerReponse("", gus, f) === null && P.nettoyerReponse("   ", gus, f) === null, "vide : rien");
ok(P.nettoyerReponse("1:14 trop bien", gus, null).texte === "trop bien", "sans fiche, aucun instant ne reste");

// qui répond
ok(P.quiRepond("Gus t'en penses quoi ?", null, 0.5).map((p) => p.k).join() === "gus", "on nomme Gus : Gus répond");
ok(P.quiRepond("gus et titi ?", null, 0.5).map((p) => p.k).join() === "gus,titi", "on en nomme deux : les deux");
ok([0.01, 0.3, 0.6, 0.99].every((h) => P.quiRepond("trop bien", "jojo", h)[0].k !== "jojo"), "pas celui qui vient de parler, en premier");
ok([0.05, 0.4, 0.7, 0.95].every((h) => { const r = P.quiRepond("ok", null, h); return r.length >= 1 && r.length <= 2; }), "un ou deux, jamais les quatre");
ok(P.quiRepond("salut", null, 0.5, []).length === 0, "sans pote : personne");

// les règles
ok(P.POTES_IA_REGLES.plafondJour === 40 && P.POTES_IA_REGLES.spontanesJour === 1, "plafond : 40 par jour ; un message d'eux-mêmes par jour");
ok(P.MODELES_POTES.haiku.nom === "Claude Haiku 5.5" && P.MODELES_POTES.gpt.nom === "GPT-5.4 mini", "les deux modèles de l'essai");

// P2 : la bande IA (réglages, qui répond selon le réglage, les phrases)
ok(P.reglageValide("discrets") === "discrets" && P.reglageValide("tous") === null, "réglage : seulement bavards, discrets, en pause");
ok(P.quiRepondSelon("pause", "gus ?", null, 0.5, P.POTES_IA).length === 0, "en pause : personne ne répond");
ok([0.05, 0.4, 0.95].every((h) => P.quiRepondSelon("discrets", "trop bien", null, h, P.POTES_IA).length === 1), "discrets (défaut) : un seul répond");
ok(P.quiRepondSelon("discrets", "gus et titi ?", null, 0.5, P.POTES_IA).map((p) => p.k).join() === "gus,titi", "discrets, on en nomme deux : les deux");
ok(P.quiRepondSelon("bavards", "gus", null, 0.5, P.POTES_IA).map((p) => p.k).join() === "gus", "bavards, on nomme Gus : Gus");
const tout = Object.values(P.PHRASES_BANDE_IA).map((v) => (typeof v === "function" ? v("foot") : Array.isArray(v) ? v.join(" ") : v)).join(" ");
ok(!/exemple/i.test(tout), "jamais le mot « exemple » à l'écran");
ok(P.PHRASES_BANDE_IA.feuille1("foot").includes("IA") && P.PHRASES_BANDE_IA.feuille1("foot").includes("foot"), "la proposition dit que ce sont des IA, et parle de ses passions");
ok(P.versConversation([{ id: "a", de: "moi", texte: "salut", le: 1 }, { id: "b", de: "gus", texte: "mouais", le: 2 }]).map((m) => m.qui + ":" + m.texte).join() === "moi:salut,gus:mouais", "les messages de la bande deviennent la conversation");

// P3 : les vrais potes qui grandissent derrière
const L = (cle, chaleur, niveau) => ({ cle, chaleur, niveau, prenom: "Fabiano", figurine: "f.webp" });
ok(P.grandeur(0) === 0.3 && P.grandeur(10) === 1 && P.grandeur(50) === 1 && P.grandeur(5) > P.grandeur(2), "la taille suit la chaleur, de 0,3 à 1 au seuil « brûlant »");
const pl = P.placerDerriere([L("a", 2, 1), L("b", 6, 2), L("z", 1, 0)], {}, { jojo: 5, gus: 1, lou: 0, titi: 3 });
ok(pl.length === 2 && pl[0].lien.cle === "b" && pl[0].pote === "lou" && pl[1].pote === "gus", "le plus chaud d'abord, derrière le pote avec qui j'ai le moins parlé ; le brouillard (niveau 0) n'apparaît pas");
const pl2 = P.placerDerriere([L("a", 9, 2), L("b", 6, 2)], { a: "titi", b: "titi" }, {});
ok(pl2.find((x) => x.lien.cle === "a").pote === "titi" && pl2.find((x) => x.lien.cle === "b").pote !== "titi", "la place est gardée d'un jour à l'autre, jamais deux derrière le même");
ok(P.placerDerriere([1, 2, 3, 4, 5].map((i) => L(`k${i}`, i + 1, 1)), {}, {}).length === 4, "quatre places au plus");
const v1 = P.vueDerriere(L("a", 2, 1), "lou", undefined);
ok(v1.approche === true && !("prenom" in v1) && v1.niveau === 1, "elle s'approche : sans prénom, « se rapproche » la première fois");
ok(!P.vueDerriere(L("a", 2, 1), "lou", P.grandeur(2)).approche && P.vueDerriere(L("a", 4, 1), "lou", P.grandeur(2)).approche, "« se rapproche » seulement si elle a grandi depuis avant aujourd'hui");
const v3 = P.vueDerriere(L("a", 12, 3), "titi", 0.5);
ok(v3.prenom === "Fabiano" && !v3.approche && v3.taille === 1, "brûlant : son prénom, il passe devant");
ok(P.parlesAvec([{ de: "moi" }, { de: "gus" }, { de: "gus" }, { de: "lou" }]).gus === 2, "on compte les messages de chaque pote");
ok(!/exemple/i.test(Object.values(P.PHRASES_DERRIERE).map((v) => (typeof v === "function" ? v("A", "B") : v)).join(" ")), "jamais le mot « exemple » (derrière)");

// P4 : le duel d'entraînement
const ficheD = P.ficheDepuisModele({ resume: "Un retourné.", moments: [{ t: "1:10", quoi: "le défenseur ne saute pas" }, { t: "1:14", quoi: "le retourné" }], citations: [] }, { id: "abc", titre: "But", duree: 300 });
const tp = P.lireTourPote('voilà {"pancarte": "le défenseur dort 💤 et en plus il est vraiment très lent ce gars", "instant": "1:10", "phrase": "il ne saute même pas"}', gus, ficheD);
ok(tp.pancarte.length <= 40 && tp.preuve === 70 && tp.phrase === "il ne saute même pas", "le tour du pote : pancarte coupée à 40, preuve de la fiche, sa phrase");
const tp2 = P.lireTourPote('{"pancarte": "", "instant": "4:44"}', gus, ficheD);
ok(tp2.pancarte.length > 0 && tp2.preuve === 70, "pancarte vide : celle de secours ; instant inventé : le premier moment de la fiche");
ok(P.lireTourPote("pas du json", gus, ficheD).preuve === 70, "le modèle répond n'importe quoi : un tour de secours");
ok("erreur" in P.monTourValide({ arme: "pancarte", texte: "x".repeat(41) }, 300) && "erreur" in P.monTourValide({ arme: "preuve", t: 400 }, 300) && "erreur" in P.monTourValide({ arme: "lance" }, 300), "mon tour : 40 signes, un moment dans la vidéo, une vraie arme");
ok(P.monTourValide({ arme: "voix", duree: 95 }, 300).duree === 30 && "erreur" in P.monTourValide({ arme: "voix", duree: 0.2 }, 300), "la voix : sa durée seulement, 30 s au plus, une seconde au moins");
ok([0.01, 0.3, 0.6, 0.99].every((h) => { const r = P.salleDuDuel("titi", 1, h); return r.salle.length === 3 && r.gagne && !r.salle.some((x) => x.k === "titi"); }), "les trois autres traversent ; c'est un entraînement : la salle bascule chez moi");
ok(P.salleDuDuel("jojo", 2, 0.1).salle.find((x) => x.k === "gus").camp === 1, "Gus, le sceptique, reste parfois chez son copain");
ok(P.POTES_IA.every((p) => !/nul|perdu|loser|honte/i.test(P.motDeFin(p.k, true) + P.motDeFin(p.k, false))), "le mot de la fin : jamais de moquerie");
ok(P.conseilArmes(["voix", "pancarte", "preuve"]).toutes && P.conseilArmes(["pancarte"]).suivante.cle === "voix", "« Tu connais tes trois armes », sinon celle qu'il reste");
ok(P.campsDuDuel("foot").camps.length === 2 && P.campsDuDuel("inconnu").question.length > 0, "les camps du thème de la vidéo, sinon « Tu es d'accord ? »");
ok(P.PHRASES_DUEL_IA.bandeau.includes("Rien n’est publié") && !/exemple/i.test(Object.values(P.PHRASES_DUEL_IA).map((v) => (typeof v === "function" ? v("A") : v)).join(" ")), "le bandeau dit que rien n'est publié ; jamais le mot « exemple »");

// P5 : le message du jour, la mesure
const md = P.messageDuJour({ titre: "Le but" }, { e: "🏅", nom: "Sport" }, { moments: [{ t: 74, quoi: "x" }] });
ok(md.texte.startsWith("📺 Nouvelle vidéo pour ta passion 🏅 Sport") && md.instants[0] === 74, "le message du jour : la nouvelle vidéo de ma passion, et son moment");
ok(P.quiAnnonce(["gus", "lou"], "2026-12-07") === P.quiAnnonce(["gus", "lou"], "2026-12-07") && P.quiAnnonce([], "2026-12-07") === null, "le même pote toute la journée ; sans pote, personne");
ok(P.ajouterJours("2026-12-31", 1) === "2027-01-01" && P.ajouterJours("2026-03-01", -1) === "2026-02-28", "les jours se comptent juste");
const me = P.mesurePotesIA([
  { choix: "oui", debut: "2026-11-28", visites: ["2026-11-28", "2026-11-29", "2026-12-06"], ecrits: { "2026-12-06": 4, "2026-11-20": 9 }, duelsTotal: 2, vraiDuelApres: true },
  { choix: "non", debut: "2026-12-06", visites: ["2026-12-06"], ecrits: {}, duelsTotal: 0, vraiDuelApres: false },
  { choix: null, debut: "2026-12-07", visites: ["2026-12-07"], ecrits: { "2026-12-07": 2 }, duelsTotal: 0, vraiDuelApres: false },
], "2026-12-07");
ok(me.vus === 3 && me.oui === 1 && me.non === 1 && me.sansReponse === 1, "qui garde ses potes IA");
ok(me.messagesParJour === 3 && me.joursActifs === 2, "messages par jour d'activité, sur 7 jours seulement");
ok(me.j1.sur === 2 && me.j1.revenus === 1 && me.j7.sur === 1 && me.j7.revenus === 1, "revenus le lendemain et à 7 jours, parmi ceux qui ont eu le temps");
ok(me.duels.joueurs === 1 && me.duels.total === 2 && me.duels.vraiDuelApres === 1, "duels d'entraînement, puis vrais duels");

// (7 décembre 2026, Sentry : « Claude refuse : `temperature` is deprecated for this model » — les potes ne répondaient
// plus. Haiku 5.5 refuse `temperature`, `top_p` et `top_k` ; la demande à Claude n'en porte aucun.)
const serveur = readFileSync("src/lib/direct/potes-ia-serveur.ts", "utf8");
const corpsClaude = serveur.slice(serveur.indexOf("/v1/messages`"), serveur.indexOf("Claude ne répond pas"));
ok(corpsClaude.includes("JSON.stringify(") && !/\b(temperature|top_p|top_k)\s*:/.test(corpsClaude), "la demande à Claude ne porte ni temperature, ni top_p, ni top_k");
ok(/thinking:\s*\{\s*type:\s*"disabled"\s*\}/.test(corpsClaude), "la réflexion de Haiku est coupée : la réplique garde ses 220 jetons");

if (echecs) {
  console.error(`\n${echecs} échec(s).`);
  process.exit(1);
}
console.log("\nTout va bien.");
