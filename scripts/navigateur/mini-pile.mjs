// 👆 LE PETIT CLIKME : LES MINI-MOI UN PAR UN (`docs/univers/onglet-mini-moi.md` § 3 bis), contre le faux Supabase (0 $).
//
// Douze Mini-moi au catalogue. Tom les fait glisser, revient, passe d'une croix, garde d'un cœur ; il cherche par famille, en prend un depuis
// la pile, vote. Puis le mois finit : le podium. Et avec 300 Mini-moi, trois cartes seulement dans la page.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, poser, poserCarnet, poster, tournerRush, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const TOM = "essai-pile-tomm-0123456789abcdef";
const LISA = "essai-pile-lisa-0123456789abcdef";
const carnet = (jeton, id, prenom, plus = {}) => poserCarnet(jeton, { id, prenom, ville: "Dax", role: "normal", roles: { normal: { le, par: "achat" } }, naissance: "1990-04", ...plus }, { normal: costume("normal") });
await carnet(TOM, "4a4a4a4a4a4a", "Tom", { amis: [{ id: "4b4b4b4b4b4b", prenom: "Lisa", le }] });
await carnet(LISA, "4b4b4b4b4b4b", "Lisa", { amis: [{ id: "4a4a4a4a4a4a", prenom: "Tom", le }] });
const crees = (jeton, action, plus = {}) => poster("/api/mini/crees", { jeton, action, ...plus });
const catalogue = async (j) => (await crees(j, "catalogue")).catalogue;
await poser("_credits/4a4a4a4a4a4a/offre-essai9_9.json", {});

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/pile-${nom}.png` });
};

// ─── douze Mini-moi, de Lisa ───
const { cle } = (await catalogue(TOM)).concours;
const GENS = [
  ["La diva", "Elle baisse ses lunettes et boude", "raler", "diva"],
  ["Le bébé", "Il fond en larmes", undefined, "bebe"],
  ["Le gros cœur", "Il te tend sa rose", undefined, "normal"],
  ["Le zombie du matin", "Il boit son café et hurle", undefined, "zombie"],
  ["Papi en survêt", "Il te gronde du doigt", undefined, "vieux"],
  ["Le danseur", "Trois pas de danse", undefined, "showman"],
  ["Le mort de rire", "Il éclate de rire", undefined, "normal"],
  ...["Un", "Deux", "Trois", "Quatre", "Cinq"].map((n) => [`Le numéro ${n}`, `Il fait le geste ${n}`, "rire", "heros"]),
];
await p.goto(`${BASE}/m`, { waitUntil: "networkidle" });
const film = await tournerRush(p, "normal");
const idDe = (k) => (0xa1b2c3 + k * 7919).toString(16).padStart(6, "0") + String(k).padStart(10, "0");
const ranger = async (k, [nom, geste, famille, role]) => {
  const id = idDe(k);
  await poser(`_crees/${id}/fiche.json`, { id, de: "4b4b4b4b4b4b", par: "Lisa", le, etat: "pret", public: true, publieLe: new Date(Date.parse(le) + k).toISOString(), nom, geste, famille, personnage: "x", action: "x", double: "", ...(k < 3 ? { concours: cle } : {}) });
  await poser(`_crees/${id}/mini.webp`, costume(role), "image/webp");
  await poser(`_crees/${id}/video.mp4`, film, "video/mp4");
  await poser(`_crees-publics/${id}.json`, {});
  return id;
};
const IDS = await Promise.all(GENS.map((x, k) => ranger(k, x)));
const c = await catalogue(TOM);
vrai(c.minis.length === 12 && c.minis.find((x) => x.id === IDS[1]).famille === "raler" && c.minis.find((x) => x.id === IDS[2]).famille === "amour" && c.minis.find((x) => x.id === IDS[3]).famille === "fatigue", "ceux d'avant les familles sont rangés d'après leur geste");

// ─── il glisse ───
await p.goto(`${BASE}/m/${TOM}#messages`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=minis]");
await p.click("[data-tout-le-catalogue]");
const ici = () => p.getAttribute("[data-carte-mini]", "data-carte-mini");
const devient = (x) => p.waitForSelector(`[data-carte-mini="${x}"]`);
const glisser = async (de, pas = 6) => {
  await p.mouse.move(195 - de / 2, 300);
  await p.mouse.down();
  for (let k = 1; k <= pas; k++) await p.mouse.move(195 - de / 2 + (de * k) / pas, 300);
  await p.mouse.up();
  await p.waitForTimeout(450);
};
await p.waitForSelector("[data-carte-mini] .pm-joue.la", { timeout: 20_000 });
const un = await ici();
await vue("1-la-pile");
vrai((await p.locator("[data-onglet-mini]").count()) === 3 && !(await p.isVisible("[data-precedent]")), "le menu reste ; rien avant le premier");
vrai(await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return r(".ici .mots").bottom <= r(".pm-pile .bas").top + 1 && r(".pm-pile .bas").bottom <= r(".pm-nav").top && r(".ici .lui").bottom <= r(".ici .mots").top && r(".ici .lui").top >= r(".pm-pile .haut").bottom; }), "rien ne se chevauche : boutons, Mini-moi, nom, gros bouton, menu");
await glisser(-200);
const deux = await ici();
vrai(deux !== un, "glisser à gauche : le suivant");
await glisser(-40);
vrai((await ici()) === deux, "un tout petit geste ne change rien");
await glisser(200);
vrai((await ici()) === un, "glisser à droite : on revient");
await p.click("[data-suivant]");
await devient(deux);
await p.click("[data-precedent]");
await devient(un);
await p.click("[data-passer]");
await devient(deux);
vrai(/ne reviendra plus tout seul/.test(await p.innerText(".pm-pile .dit")), "la croix passe au suivant, et le dit une fois");
await p.click("[data-garder-mini]");
vrai((await p.getAttribute("[data-garder-mini]", "aria-pressed")) === "true", "le cœur le garde de côté");
await p.keyboard.press("ArrowRight");
await p.waitForTimeout(400);
await p.click("[data-suivant]");
await p.waitForTimeout(400);
await p.click("[data-suivant]");
await p.waitForSelector("[data-carte-mini=concours]");
vrai((await p.locator(".pm-pile article").count()) === 3, "la carte du concours passe parmi les autres ; trois cartes dans la page");
await vue("2-concours-dans-la-pile");
await p.goto("about:blank");
await p.goto(`${BASE}/m/${TOM}#messages`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=minis]");
await p.click("[data-tout-le-catalogue]");
await p.waitForSelector("[data-carte-mini]");
const revus = [];
for (;;) {
  const x = await ici();
  revus.push(x);
  if (x === "fin") break;
  await p.click("[data-suivant]");
  await p.waitForFunction((y) => document.querySelector("[data-carte-mini]")?.getAttribute("data-carte-mini") !== y, x);
}
vrai(revus.length === 13 && !revus.includes(un) && revus.indexOf(deux) > 7, "le lendemain : les jamais vus d'abord, et celui passé d'une croix ne revient pas");
await vue("3-fin");

// ─── il cherche ───
await p.click("[data-chercher]");
await p.waitForSelector("[data-famille=amour]");
vrai((await p.locator("[data-famille]").count()) === 5 && !(await p.locator("[data-famille=surprise]").count()), "les familles qui ont quelqu'un");
vrai((await p.locator(`.rangee [data-tuile-mini="${deux}"]`).count()) === 2, "ceux gardés, et ceux qu'il vient de voir");
await vue("4-chercher");
await p.click("[data-famille=raler]");
await p.waitForSelector("[data-pile=raler]");
vrai([IDS[0], IDS[1], IDS[4]].includes(await ici()), "une famille : la pile ne montre qu'elle");
await vue("5-une-famille");
await p.click("[data-sans-filtre]");
await p.waitForSelector("[data-pile=tous]");
await p.click("[data-chercher]");
await p.fill("[data-chercher-mini]", "PAPI");
await p.click(`[data-tuile-mini="${IDS[4]}"]`);
await devient(IDS[4]);

// ─── il le prend, sans quitter la pile ───
await p.click("[data-gros-bouton=prendre]");
await p.waitForSelector("[data-feuille=choix]");
await p.waitForTimeout(350);
await vue("6-le-prendre");
await p.click("[data-choix=emoticone]");
await p.waitForSelector("[data-feuille=pris]");
vrai((await catalogue(TOM)).credits === 8, "1 crédit");
await p.click("[data-continuer-a-voir]");
vrai((await ici()) === IDS[4] && (await p.innerText("[data-gros-bouton=envoyer]")) === "L’envoyer à Lisa", "il est resté sur le même, prêt à partir");

// ─── le concours : aucun score avant la fin ───
await p.click("[data-chercher]");
await p.click("[data-vers-concours]");
await p.waitForSelector("[data-candidats] .tuile");
await p.waitForSelector(".pm-co .attend");
await vue("7-candidats");
await p.click(`[data-candidats] [data-tuile-mini="${IDS[2]}"]`);
await p.click("[data-gros-bouton=voter]");
await p.waitForSelector("[data-gros-bouton=prendre]");
vrai((await catalogue(TOM)).minis.find((x) => x.vote)?.id === IDS[2], "voter depuis la pile du concours");
const brut = await crees(TOM, "concours");
vrai(brut.palmares.resultat === null && !/"votes":[1-9]/.test(JSON.stringify([brut, await catalogue(TOM)])), "aucun score ne sort avant la fin");
await p.click("[data-chercher]");
await p.click("[data-vers-concours]");
vrai(/Ton vote/.test(await p.innerText(`[data-candidats] [data-tuile-mini="${IDS[2]}"]`)), "son vote se voit parmi les candidats");

// ─── le mois finit ───
const [a, m] = cle.split("-").map(Number);
const avant = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
for (const [k, x] of [[0, 1], [1, 3], [2, 2]]) {
  const f = await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_crees/${IDS[k]}/fiche.json`)).json();
  await poser(`_crees/${IDS[k]}/fiche.json`, { ...f, concours: avant });
  for (let n = 0; n < x; n++) await poser(`_concours/${avant}/votes/${String(k * 10 + n).padStart(12, "0")}_${IDS[k]}.json`, {});
}
await fetch(`${FAUX}/storage/v1/object/figurines-clients`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefixes: [`mini/_concours/${avant}/gagnant.json`] }) });
await p.goto("about:blank");
await p.goto(`${BASE}/m/${TOM}#messages`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=minis]");
await p.click("[data-tout-le-catalogue]");
await p.click("[data-chercher]");
await p.click("[data-vers-concours]");
await p.waitForSelector(`[data-resultat="${IDS[1]}"]`);
vrai((await p.locator(".barres em").allInnerTexts()).join() === "3 votes,2 votes,1 vote" && /6 votes/.test(await p.innerText("[data-resultat]")), "le résultat : les trois premiers, avec leurs votes");
await vue("8-resultat");

// ─── 300 Mini-moi, sur un petit téléphone ───
for (let k = 0; k < 288; k += 24) await Promise.all(Array.from({ length: 24 }, (_, n) => ranger(20 + k + n, [`Le numéro ${k + n}`, "Il salue", "feter", "normal"])));
await p.setViewportSize({ width: 360, height: 640 });
await p.goto("about:blank");
await p.goto(`${BASE}/m/${TOM}#messages`, { waitUntil: "networkidle" });
const debut = Date.now();
await p.click("[data-onglet-mini=minis]");
await p.click("[data-tout-le-catalogue]");
await p.waitForSelector("[data-carte-mini] .pm-joue.la", { timeout: 30_000 });
vrai((await catalogue(TOM)).minis.length === 300 && (await p.locator(".pm-pile article").count()) <= 3, `300 au catalogue, trois cartes au plus dans la page (${Date.now() - debut} ms)`);
await p.waitForTimeout(300);
await vue("9-petit");

// ─── le propriétaire : un nom et un geste sur deux lignes, la diva et le héros refait qui arrivent tout seuls ───
const MAX = "essai-pile-maxx-0123456789abcdef";
const HEROS = "e1a5e1a5e1a5e1a5";
await carnet(MAX, "4c4c4c4c4c4c", "Max", { essaiGestes: true });
vrai(!(await catalogue(MAX)).minis.some((x) => x.nom === "La diva" && x.par === "Max"), "rien n'arrive tant qu'il n'a personne au catalogue");
await poser(`_crees/${HEROS}/fiche.json`, { id: HEROS, de: "4c4c4c4c4c4c", par: "Max", le, etat: "pret", public: true, publieLe: le, nom: "Un héros de manga élastique", geste: "Cheveux bleus, veste orange. Son bras s'étire, attrape le message et le ramène", personnage: "x", action: "x", double: "" });
await poser(`_crees/${HEROS}/mini.webp`, costume("normal"), "image/webp");
await poser(`_crees/${HEROS}/video.mp4`, film, "video/mp4");
await poser(`_crees-publics/${HEROS}.json`, {});
await poser("4c4c4c4c4c4c/crees/" + HEROS + "_cree.json", {});
const { miens } = await catalogue(MAX);
const [diva, refait] = ["La diva", "Le héros élastique"].map((n) => miens.find((x) => x.nom === n));
vrai(diva?.par === "Max" && diva.public && !diva.concourt && diva.assise > 0.5, "la diva est à lui, au catalogue, hors concours");
vrai(refait?.par === "Max" && refait.public && refait.attrape && !refait.assise, "le héros refait aussi, et il attrape les messages");
vrai((await catalogue(TOM)).minis.filter((x) => [diva.id, refait.id].includes(x.id)).length === 2, "et tout le monde les voit");
const h264 = await p.evaluate(() => document.createElement("video").canPlayType('video/mp4; codecs="avc1.42E01E"') !== "");
for (const [large, haut] of [[442, 902], [390, 844], [360, 640]]) {
  await p.setViewportSize({ width: large, height: haut });
  for (const [qui, nom] of [[HEROS, "heros"], [diva.id, "diva"], [refait.id, "refait"]]) {
    await p.goto("about:blank");
    await p.goto(`${BASE}/m/${MAX}#messages`, { waitUntil: "networkidle" });
    await p.click("[data-onglet-mini=minis]");
    await p.click("[data-tout-le-catalogue]");
    await p.click("[data-chercher]");
    await p.click(`[data-tuile-mini="${qui}"]`);
    // (la diva et le héros refait sont de vraies vidéos H.264 : le Chromium de la CI ne les lit pas, il s'arrête alors à leur image)
    await p.waitForSelector(`[data-carte-mini="${qui}"] ${qui === HEROS || h264 ? ".pm-joue.la" : ".lui img"}`, { timeout: 30_000 });
    await p.waitForFunction(() => document.querySelector(".ici .lui")?.getBoundingClientRect().height > 100);
    const m = await p.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { pieds: r(".ici .lui").bottom, mots: r(".ici .mots h1").top, tete: r(".ici .lui").top, boutons: r(".pm-pile .haut").bottom, fleche: r("[data-suivant]").bottom }; });
    vrai(m.pieds <= m.mots - 12 && m.tete >= m.boutons && m.fleche <= m.mots, `${nom}, ${large} × ${haut} : ses pieds, sa tête et les flèches ne touchent ni les mots ni les boutons (${Math.round(m.mots - m.pieds)} px)`);
    await vue(`10-${nom}-${large}`);
  }
}
await fetch(`${FAUX}/storage/v1/object/figurines-clients`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefixes: [`mini/_crees/${diva.id}/fiche.json`, `mini/_crees-publics/${diva.id}.json`, `mini/4c4c4c4c4c4c/crees/${diva.id}_cree.json`] }) });
await catalogue(MAX);
vrai(!(await catalogue(MAX)).miens.some((x) => x.id === diva.id), "effacée, elle ne revient pas");
vrai(!erreurs.length, `aucune erreur dans la page (${erreurs.join(" | ").slice(0, 300)})`);
await b.close();
console.log("✅ Les Mini-moi un par un : tout passe.");
