// 🌡️ LE BAROMÈTRE CLIKME ET LA BANDE (lots L4 et L5, 5 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/bande.ts`.
//
// Ce qui se vérifie ici :
//   · une rafale de la même sorte avec la même personne compte une fois ; les vieux gestes s'oublient ;
//   · la chaleur monte avec les gestes, compte davantage des deux côtés, refroidit avec le temps ;
//   · on ne brûle pas tout seul (brûlant : des deux côtés) ; les quatre places, les plus chaudes d'abord ;
//   · l'identifiant d'une bande est le même pour les cinq ;
//   · les phrases : jamais le prénom d'une figurine floue, jamais de chiffre, jamais le mot interdit ;
//   · 🎬 le générique (lot L6) : ceux qui ont dit oui, dans l'ordre de leur oui, moi en dernier ; « Mon prénom seul » sans
//     étiquette ; le générique entier la première fois, l'entrée seule de qui arrive après, sinon rien.
//
//   node scripts/verifier-bande.mjs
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
const B = charger("src/lib/direct/bande.ts");
const G = charger("src/lib/direct/generique-bande.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const J = 86_400_000;
const T0 = Date.UTC(2026, 11, 5, 10);

console.log("· les gestes");
const un = B.ajouterGeste(undefined, { s: "rire", le: T0 });
ok(un && un.g.length === 1, "un premier rire est noté");
ok(B.ajouterGeste(un, { s: "rire", le: T0 + 60_000 }) === null, "un deuxième rire une minute après : une rafale, rien ne change");
ok(B.ajouterGeste(un, { s: "duel", le: T0 + 60_000 })?.g.length === 2, "un duel juste après : il compte");
ok(B.ajouterGeste(un, { s: "rire", le: T0 + 11 * 60_000 })?.g.length === 2, "un rire onze minutes après : il compte");
ok(B.ajouterGeste({ g: [{ s: "rire", le: T0 - 60 * J }] }, { s: "geste", le: T0 })?.g.length === 1, "un geste de plus de 45 jours s'oublie");
let l;
for (let i = 0; i < 50; i++) l = B.ajouterGeste(l, { s: "geste", le: T0 + i * 3_600_000 }) ?? l;
ok(l.g.length === B.BAROMETRE.gestesGardes, "trente gestes gardés par lien, pas plus");

console.log("· la chaleur");
const duel = [{ s: "duel", le: T0 }];
const rire = [{ s: "rire", le: T0 }];
ok(B.chaleur(duel, [], T0) > B.chaleur(rire, [], T0), "un duel chauffe plus qu'un rire");
ok(B.chaleur(rire, rire, T0) > 2 * B.chaleur(rire, [], T0), "des deux côtés, ça compte davantage que deux fois un seul côté");
ok(B.chaleur(duel, rire, T0) === B.chaleur(rire, duel, T0), "la même chaleur vue de chaque côté");
ok(Math.abs(B.chaleur(duel, [], T0 + B.BAROMETRE.demiVieJours * J) - B.chaleur(duel, [], T0) / 2) < 1e-9, "elle perd la moitié de sa force en une demi-vie");
ok(B.chaleur([{ s: "inconnu", le: T0 }], [], T0) === 0, "un geste inconnu ne compte pas");

console.log("· les niveaux");
ok(B.niveau(0.5, false) === 0, "presque rien : le brouillard");
ok(B.niveau(2, false) === 1, "les premiers gestes : elle s'approche");
ok(B.niveau(6, false) === 2, "ça chauffe : « Qui est-ce ? »");
ok(B.niveau(50, false) === 2, "très chaud d'un seul côté : pas brûlant (on ne brûle pas tout seul)");
ok(B.niveau(12, true) === 3, "brûlant, des deux côtés");
const beaucoup = [];
for (let i = 0; i < 4; i++) beaucoup.push({ s: "duel", le: T0 - i * 3_600_000 });
ok(B.niveau(B.chaleur(beaucoup.slice(0, 2), beaucoup.slice(2), T0), true) === 3, "deux duels de chaque côté : brûlant");

console.log("· les quatre places");
const lien = (q, chaleur, niveau, passions = []) => ({ q, chaleur, niveau, deuxCotes: true, prenom: q, figurine: null, passions });
const quatre = B.lesQuatre([lien("a", 2, 1), lien("b", 20, 3), lien("c", 0.5, 0), lien("d", 6, 2), lien("e", 6, 2, ["foot"]), lien("f", 3, 1), lien("g", 2.5, 1)], ["foot"]);
ok(quatre.length === 4, "quatre places, pas plus");
ok(quatre[0].q === "b", "la plus chaude d'abord");
ok(quatre[1].q === "e" && quatre[2].q === "d", "à chaleur égale, celle qui partage une passion avec moi");
ok(!quatre.some((x) => x.q === "c"), "celle du brouillard ne prend pas de place");
ok(B.temperatureDe([]) === "demarre" && B.temperatureDe([{ niveau: 2 }]) === "chauffe" && B.temperatureDe([3, 3, 3, 3].map((niveau) => ({ niveau }))) === "brulant", "les trois états de la pastille");

console.log("· la bande");
ok(B.idDeBande(["aaaa", "bbbb", "cccc", "dddd", "eeee"]) === B.idDeBande(["eeee", "cccc", "aaaa", "dddd", "bbbb"]), "le même identifiant pour les cinq, dans n'importe quel ordre");
ok(B.idDeBande(["aaaa", "bbbb", "cccc", "dddd", "eeee"]) !== B.idDeBande(["aaaa", "bbbb", "cccc", "dddd", "ffff"]), "une autre bande, un autre identifiant");
ok(B.ID_BANDE.test(B.idDeBande(["x1x1", "y2y2"])), "l'identifiant a la bonne forme");
ok(B.passionCommune([{ s: "rire", le: 1, th: "humour" }, { s: "duel", le: 2, th: "foot" }, { s: "rire", le: 3, th: "humour" }]) === "humour", "la passion commune : le thème qui revient le plus");
ok(B.etiquetteValide("Le blagueur") && !B.etiquetteValide("Le roi"), "l'étiquette du générique : seulement dans la liste");

console.log("· où en est la bande");
const m = (prenom, oui, x = {}) => ({ q: prenom, prenom, figurine: null, oui, ...x });
ok(B.ouEnEstLaBande([m("Toi", true, { moi: true }), m("Fabiano", true), m("Kilian", true), m("Aurélia", false), m("Teddy", false)]) === "✓ Fabiano et Kilian sont déjà dans le salon. On attend Aurélia et Teddy.", "« ✓ Fabiano et Kilian sont déjà dans le salon. On attend Aurélia et Teddy. »");
ok(B.ouEnEstLaBande([m("Toi", true, { moi: true }), m("Fabiano", true), m("Kilian", false, { parti: true })]) === "✓ Fabiano est déjà dans le salon. Toute la bande est là !", "celui qui est parti n'est plus attendu");
ok(!/exemple/i.test(Object.values(B.PHRASES_BANDE).map((x) => (typeof x === "function" ? x("HUMOUR") : x)).join(" ")), "les phrases de la bande : jamais le mot interdit");

console.log("· les messages du salon");
ok(B.ligneMessageBande({ sorte: "vocal" }) === "🎙 Un vocal", "un vocal, en une ligne");
ok(B.ligneMessageBande({ sorte: "meme", meme: { texte: "Coucou", tete: "joie" } }) === "🖼️ « Coucou »", "un mème, en une ligne");
ok(B.ligneMessageBande({ sorte: "tele", tele: { id: "x", titre: "Le clip" } }).includes("Le clip"), "la télé, en une ligne");
ok(!/exemple/i.test(Object.values(B.PHRASES_SALON_BANDE).map((x) => (typeof x === "function" ? x(["Léa", "Sam"]) : x)).join(" ")), "les phrases du salon : jamais le mot interdit");

console.log("· les phrases");
const toutes = [];
for (const s of Object.keys(B.GESTES_CHALEUR)) for (const deMoi of [true, false]) {
  const floue = B.phraseGeste(s, null, deMoi);
  toutes.push(floue, B.phraseGeste(s, "Fabiano", deMoi));
  ok(!/Fabiano/.test(floue), `${s} (${deMoi ? "de moi" : "de l'autre"}), floue : sans prénom — « ${floue} »`);
}
for (const n of [[], [{ niveau: 1 }], [{ niveau: 2 }], [{ niveau: 3, prenom: "Léa" }], [3, 3, 3, 3].map((niveau) => ({ niveau })), [{ niveau: 3 }, { niveau: 3 }, { niveau: 3 }]]) {
  const a = B.appelDuBarometre(n);
  toutes.push(a.cta, a.sous);
}
toutes.push(...Object.values(B.PHRASES_BAROMETRE).flatMap((x) => (typeof x === "string" ? [x] : Array.isArray(x) ? x : Object.values(x))));
ok(!toutes.some((t) => /exemple/i.test(t)), "jamais le mot interdit");
ok(!toutes.filter((t) => !t.startsWith("/")).some((t) => /[0-9]/.test(t)), "jamais de chiffre à l'écran");
ok(B.appelDuBarometre([{ niveau: 3, prenom: "Léa" }]).sous.includes("Léa"), "« Léa sort du brouillard » : le prénom révélé est dit");

console.log("· 🎬 le générique de la bande (lot L6)");
const membre = (q, prenom, x = {}) => ({ q, prenom, figurine: `/f/${q}.png`, oui: true, ...x });
const BANDE = [
  membre("qqelodie", "Toi", { moi: true, ouiLe: T0 + 1000, etiquette: "A toujours raison 😏" }),
  membre("qqkilian", "Kilian", { ouiLe: T0 + 500, etiquette: "Toujours cash" }),
  membre("qqteddy0", "Teddy", { oui: false }),
  membre("qqfabian", "Fabiano", { ouiLe: T0, etiquette: "Le blagueur" }),
  membre("qqaureli", "Aurélia", { ouiLe: T0 + 800, etiquette: "Mon prénom seul" }),
];
const ordre = G.ordreDuGenerique(BANDE).map((m) => m.q);
ok(ordre.join(",") === "qqfabian,qqkilian,qqaureli,qqelodie", `l'ordre de leur oui, moi en dernier, sans qui n'a pas dit oui (${ordre.join(", ")})`);
ok(G.ordreDuGenerique([...BANDE, membre("qqparti0", "Lou", { parti: true, ouiLe: T0 - 5 })]).length === 4, "qui a quitté la bande n'y est pas");
const entier = G.planDuGenerique(BANDE, null);
ok(entier?.sorte === "entier" && entier.pans.length === 4 && entier.bande.length === 4, "jamais vu : le générique entier, puis « LA BANDE » à quatre");
ok(entier?.pans.map((p) => p.nom).join(",") === "FABIANO,KILIAN,AURÉLIA,TOI", `les prénoms en grand, « TOI » en dernier (${entier?.pans.map((p) => p.nom).join(", ")})`);
ok(entier?.pans[2].etiquette === null && entier?.pans[0].etiquette === "Le blagueur" && entier?.pans[3].etiquette === "A toujours raison 😏", "« Mon prénom seul » : le prénom, sans étiquette ; les autres, leur étiquette");
ok(entier?.pans[3].fond === G.FOND_MOI && new Set(entier?.pans.map((p) => p.fond)).size === 4, "chacun son fond, le mien rose");
const vus = G.vusDuGenerique(BANDE);
ok(G.planDuGenerique(BANDE, vus) === null, "déjà vu, personne de nouveau : rien ne se rejoue tout seul");
const avecTeddy = BANDE.map((m) => (m.q === "qqteddy0" ? { ...m, oui: true, ouiLe: T0 + 9000, etiquette: "Le fou rire" } : m));
const arrivee = G.planDuGenerique(avecTeddy, vus);
ok(arrivee?.sorte === "arrivee" && arrivee.pans.length === 1 && arrivee.pans[0].nom === "TEDDY" && arrivee.pans[0].nouveau && arrivee.pans[0].etiquette === "Le fou rire", "Teddy dit oui plus tard : son entrée seule, « ＋ Nouveau dans la bande »");
ok(arrivee?.bande.map((m) => m.q).join(",") === "qqfabian,qqkilian,qqaureli,qqteddy0,qqelodie", "puis « LA BANDE » à cinq, moi en dernier");
ok(G.planDuGenerique(avecTeddy, null)?.pans.length === 5, "Teddy, à sa première entrée : le générique entier, à cinq");
ok(G.generiqueEntier(BANDE)?.sorte === "entier" && G.generiqueEntier(BANDE.map((m) => (m.moi ? m : { ...m, oui: false }))) === null, "« 🎬 Le générique » : entier, à la demande ; rien tant que le salon n'est pas ouvert");
const changee = BANDE.map((m) => (m.moi ? { ...m, etiquette: "La nouvelle de la bande" } : m));
ok(G.generiqueEntier(changee)?.pans.at(-1)?.etiquette === "La nouvelle de la bande", "une étiquette changée compte au prochain générique");
ok(G.ordreDuGenerique([membre("qqancien", "Ancien"), membre("qqnouvel", "Nouvel", { ouiLe: T0 }), membre("qqmoi000", "Toi", { moi: true })]).map((m) => m.q).join(",") === "qqnouvel,qqancien,qqmoi000", "un oui sans date passe après les oui datés");
ok(G.vusValides(["qqfabian", 3, "x", "<script>"])?.join(",") === "qqfabian" && G.vusValides("n'importe quoi") === null, "ce que le téléphone retient est relu sans confiance");
ok(G.dureeDuGenerique(entier) >= 6000 && G.dureeDuGenerique(entier) <= 9000, `environ 8 s (${G.dureeDuGenerique(entier)} ms)`);
ok(G.passionDuGenerique("humour")?.includes("Humour") && G.passionDuGenerique("inconnue") === null, "la passion commune sous « LA BANDE »");
const phrasesG = [...Object.values(G.PHRASES_GENERIQUE).filter((x) => typeof x === "string"), G.PHRASES_GENERIQUE.auProchain("Le blagueur"), G.PHRASES_GENERIQUE.rejoint("Teddy", "Le fou rire"), G.PHRASES_GENERIQUE.tuRejoins(null)];
ok(G.PHRASES_GENERIQUE.rejoint("Teddy", "Le fou rire") === "🎬 Teddy rejoint la bande · Le fou rire" && G.PHRASES_GENERIQUE.rejoint("Aurélia", null) === "🎬 Aurélia rejoint la bande", "« 🎬 Teddy rejoint la bande · Le fou rire »");
ok(!phrasesG.some((t) => /exemple/i.test(t) || /[0-9]/.test(t)), "le générique : jamais de chiffre, jamais le mot interdit");
ok(B.ligneMessageBande({ sorte: "arrivee" }) === "🎬 rejoint la bande", "la ligne courte de Messages : « 🎬 rejoint la bande »");

console.log(echecs ? `\n${echecs} échec(s).` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
