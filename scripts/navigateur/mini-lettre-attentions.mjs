// 🌷 LE PETIT CLIKME : LES ATTENTIONS À VIVRE AVEC UN AMI SANS COMPTE (`docs/univers/album.md` § 36), contre le faux Supabase (0 $).
//
// Jade écrit dans la buée ; Léo, qui n'a que le lien, l'essuie, puis lui sert un café qu'elle remue. « Quand », les gardes (pas lu, sans
// la clé, un gros mot, un adulte et un mineur), rien ne se filme, et tout les suit quand ils deviennent amis.
import { createHash } from "node:crypto";
import fs from "node:fs";
import sharp from "sharp";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poserCarnet, poster, vrai } from "./mini-commun.mjs";

const an = new Date().getFullYear();
const le = new Date().toISOString();
const costume = fs.readFileSync("public/mini/costumes/ange.webp");
const [JADE, LEO] = ["jade", "leoo"].map((x) => `essai-lattn-${x}-0123456789abcde`);
const naissance = `${an - 30}-01`;
await poserCarnet(JADE, { id: "c1c1c1c1c1c1", prenom: "Jade", ville: "Dax", role: "ange", naissance, roles: { ange: { le, par: "achat" } } }, { ange: costume });
const image = `data:image/jpeg;base64,${(await sharp(costume).flatten({ background: "#9ec3ea" }).jpeg().toBuffer()).toString("base64")}`;
/** Une lettre de Jade, et la réponse d'un ami. */
const correspondance = async (prenom, ans, plus = {}) => {
  const { lettre } = await mini(JADE, "lettre", { phrase: "Coucou toi", role: "ange", image });
  const { cle } = await poster("/api/mini", { action: "repondre-lettre", lettre, texte: "Coucou", prenom, naissance: `${an - ans}-01`, appareil: `appareil-attention-${prenom}`, ...plus });
  return { lettre, cle, id: createHash("sha256").update(`clikme-lettre:${lettre}`).digest("hex"), lui: (action, p = {}) => poster("/api/mini", { action, lettre, cle, ...p }) };
};
const leo = await correspondance("Léo", 28);
const max = await correspondance("Max", 16, { confirme: true });
const chezJade = async (x = leo) => (await mini(JADE, "etat")).carnet.lettres.reponses.find((r) => r.id === x.id);
const chezLui = async () => (await leo.lui("suite-lettre")).suite;
const deJade = (envoi, x = leo) => mini(JADE, "attention", { id: x.id, envoi });
const deLui = (envoi) => leo.lui("attention", { envoi });
const cles = (mots) => mots.filter((m) => m.attention).map((m) => m.attention.attention).join();

// ─── les gardes ───
const avant = (await ia()).length;
vrai((await deJade({ attention: "fleurs" })).statut === 410 && (await deLui({ attention: "fleurs" })).statut === 410, "pas encore lu : pas d'attention, d'aucun côté");
for (const x of [leo, max]) await mini(JADE, "reponse", { id: x.id, quoi: "lire" });
vrai((await poster("/api/mini", { action: "attention", lettre: leo.lettre, cle: "autre", envoi: { attention: "fleurs" } })).statut === 410, "sans la clé, le lien ne suffit pas");
vrai((await deLui({ attention: "souffle", mot: "sale pute" })).statut === 400 && (await deLui({ attention: "cafe", mot: "06 12 34 56 78" })).statut === 400 && (await deLui({ attention: "buee", trait: [] })).statut === 400, "un gros mot, un numéro, une buée vide : rien ne part");
vrai((await deJade({ attention: "cafe", mot: "15 h" }, max)).statut === 403 && (await max.lui("attention", { envoi: { attention: "buee", trait: [[1, 2, 3, 4]] } })).statut === 403 && (await deJade({ attention: "fleurs" }, max)).ok, "entre un adulte et un mineur : seulement faire plaisir");

// ─── « quand » ───
await deJade({ attention: "bougies", quand: "ecrit" });
await deJade({ attention: "souffle", mot: "à jeter", quand: "reveil" });
let r = await chezJade();
vrai(r.mots.filter((m) => m.attention).map((m) => m.attention.quand).join() === "ecrit,reveil" && !cles((await chezLui()).mots), "elles attendent : Jade les voit, Léo n'en sait rien");
await mini(JADE, "retirer-piece", { id: leo.id, message: r.mots.find((m) => m.attention?.quand === "reveil").id });
await leo.lui("continuer-lettre", { texte: "Tu fais quoi ?" });
let mots = (await chezLui()).mots;
vrai(mots.at(-1).attention?.attention === "bougies" && !mots.at(-1).attention.quand && cles((await chezJade()).mots) === "bougies", "il lui écrit : les bougies arrivent, juste après ; celle qu'elle a annulée, jamais");
await mini(JADE, "retirer-piece", { id: leo.id, message: mots.at(-1).id });
vrai(cles((await chezLui()).mots) === "bougies", "arrivée, elle ne se reprend plus");

// ─── à l'écran ───
const b = await lancer({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const erreurs = [];
const telephone = async () => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await c.addInitScript(([k, v]) => location.protocol === "http:" && localStorage.setItem(k, v), [`clikme-mot-${leo.lettre}`, leo.cle]);
  const p = await c.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  p.setDefaultTimeout(12_000);
  p.doigt = async (points) => {
    await p.mouse.move(points[0][0] * 390, points[0][1] * 844);
    await p.mouse.down();
    for (const [x, y] of points.slice(1)) await p.mouse.move(x * 390, y * 844, { steps: 6 });
    await p.mouse.up();
  };
  p.scene = async (cle) => {
    await p.waitForSelector(`[data-attention-ouverte=${cle}] img[data-a=g]:not([hidden])`);
    await p.waitForTimeout(700);
  };
  p.preparer = async (envie, cle) => {
    await p.click("[data-changer-ciel]");
    await p.click("[data-onglet-ciel=attention]");
    await p.click(`[data-envie=${envie}]`);
    await p.click(`[data-preparer=${cle}]`);
    await p.scene(cle);
  };
  p.vivre = async (cle) => {
    await p.click(`[data-carte-attention=${cle}][data-vecue=false]`);
    await p.scene(cle);
  };
  p.finie = (cle) => p.waitForSelector(`[data-attention-ouverte=${cle}][data-etat=finie]`, { timeout: 15_000 });
  return p;
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390 && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/lettre-attentions-${nom}.png` });
};
const ouvrirJade = async (p) => {
  await p.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.locator("[data-une-reponse]", { hasText: "Léo" }).click();
  await p.waitForSelector("[data-reponse=lue]");
};
const j = await telephone();
await ouvrirJade(j);
await j.preparer("la", "buee");
await j.doigt([[0.3, 0.3], [0.3, 0.45], [0.5, 0.45], [0.5, 0.3]]);
await j.click("[data-choisir-quand]");
vrai((await j.locator("[data-quand]").allInnerTexts()).join() === "Maintenant,À son réveil,Quand Léo t’écrira", "« quand » : pas la pluie, on ne sait pas où il est");
await j.click("[data-quand=maintenant]");
await vue(j, "1-jade-prepare");
await j.click("[data-envoyer-attention]");
await j.waitForSelector("[data-carte-attention=buee]");
await vue(j, "2-jade-carte");

const l = await telephone();
await l.goto(`${BASE}/m/mot/${leo.lettre}`, { waitUntil: "domcontentloaded" });
await l.vivre("buee");
await vue(l, "3-leo-vitre");
await l.doigt(Array.from({ length: 13 }, (_, k) => [k % 2 ? 0.95 : 0.05, 0.12 + k * 0.055]));
await l.finie("buee");
await vue(l, "4-leo-essuyee");
await l.click("[data-fini]");
await l.waitForSelector("[data-carte-attention=buee][data-vecue=true]");
vrai((await chezJade()).mots.find((m) => m.attention?.attention === "buee").attention.vecue, "il l'a essuyée du doigt, Jade le voit");

await l.preparer("voir", "cafe");
await l.fill("[data-attention-mot]", "16 h ?");
await vue(l, "5-leo-prepare");
await l.click("[data-envoyer-attention]");
await l.waitForSelector("[data-carte-attention=cafe]");
await ouvrirJade(j);
await j.vivre("cafe");
await j.doigt(Array.from({ length: 40 }, (_, k) => [0.5 + 0.17 * Math.cos(k / 2.5), 0.46 + 0.08 * Math.sin(k / 2.5)]));
await j.finie("cafe");
await j.click("[data-fini]");
await j.waitForSelector("[data-reponse=oui]");
await vue(j, "6-jade-oui");
r = (await chezLui()).mots;
vrai(r.at(-1).reponse?.oui === true && r.at(-1).reponse.mot === "16 h ?" && r.find((m) => m.attention?.attention === "cafe").attention.oui, "elle remue : c'est oui, il le sait");

// ─── un tour, refusé ; rien ne se filme ───
await deJade({ attention: "balade", mot: "Samedi ?" });
const tour = (await chezLui()).mots.at(-1).id;
vrai((await leo.lui("vivre-attention", { message: tour })).statut === 400 && (await leo.lui("vivre-attention", { message: tour, oui: false })).ok && (await leo.lui("vivre-attention", { message: tour, oui: true })).ok, "un tour : il faut répondre");
r = (await chezJade()).mots;
vrai(r.at(-1).reponse?.oui === false && r.filter((m) => m.reponse).length === 2 && r.find((m) => m.id === tour).attention.oui === false, "la première réponse reste");
vrai((await ia()).length === avant, "tout cela n'a rien coûté");

// ─── ils deviennent amis ───
await deJade({ attention: "fleurs", trait: [[200, 300, 400, 500]], quand: "ecrit" });
await poserCarnet(LEO, { id: "d2d2d2d2d2d2", prenom: "Léo", ville: "Dax", role: "ange", naissance, roles: { ange: { le, par: "achat" } } }, { ange: costume });
await leo.lui("proposer-amis", { jeton: LEO });
await mini(JADE, "reponse", { id: leo.id, quoi: "amis" });
const fil = async (jeton, ami) => (await mini(jeton, "fil", { ami })).fil.messages;
const [a, c] = [await fil(JADE, "d2d2d2d2d2d2"), await fil(LEO, "c1c1c1c1c1c1")];
const noms = (f) => f.filter((m) => m.quoi === "attention").map((m) => `${m.attention}${m.vecue ? "+" : ""}${m.quand ?? ""}`).join();
vrai(noms(a) === "bougies,buee+,cafe+,balade+,fleursecrit" && noms(c) === "bougies,buee+,cafe+,balade+" && c.filter((m) => m.quoi === "reponse").length === 2, `devenus amis : tout les suit, même celle qui attend (${noms(a)} / ${noms(c)})`);
vrai(!erreurs.length, `aucune erreur de page ${erreurs.slice(0, 4).join(" | ")}`);
await b.close();
console.log("✅ Les attentions avec un ami sans compte : tout va bien");
