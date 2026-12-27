// 🌷 LE PETIT CLIKME : LES ATTENTIONS À VIVRE (`docs/univers/album.md` § 36), contre le faux Supabase et son faux moteur vidéo (0 $).
//
// Lina écrit à Tom dans la buée, du bout du doigt ; il l'essuie. Un café, qu'il remue : c'est oui ; un tour, qu'il refuse, et leur
// marche ne se filme qu'une fois. Puis « quand » (elle attend, il n'en sait rien), les gardes, et les dix moments s'ouvrent.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const ne = (ans) => `${new Date().getFullYear() - ans}-01`;
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, MAX] = ["lina", "tomm", "maxx"].map((x) => `essai-attention-${x}-0123456789a`);
const ID = { LINA: "7a7a7a7a7a7a", TOM: "8b8b8b8b8b8b", MAX: "9c9c9c9c9c9c" };
const ami = (id, prenom) => ({ id, prenom, le });
const carnet = (id, prenom, ans, role, amis) => ({ id, prenom, ville: "Dax", naissance: ne(ans), role, roles: { [role]: { le, par: "achat" } }, pretes: [role], amis });
await poserCarnet(LINA, carnet(ID.LINA, "Lina", 25, "ange", [ami(ID.TOM, "Tom"), ami(ID.MAX, "Max")]), { ange: costume("ange") });
await poserCarnet(TOM, carnet(ID.TOM, "Tom", 27, "demon", [ami(ID.LINA, "Lina")]), { demon: costume("demon") });
await poserCarnet(MAX, carnet(ID.MAX, "Max", 16, "normal", [ami(ID.LINA, "Lina")]), { normal: costume("normal") });
const chez = (j) => (j === LINA ? ID.TOM : ID.LINA);
const fil = async (j) => (await mini(j, "fil", { ami: chez(j) })).fil;
const envoyer = (j, envoi, a = chez(j)) => mini(j, "attention", { ami: a, envoi });
const attentions = (f) => f.messages.filter((m) => m.quoi === "attention");
const marches = async () => (await ia()).filter((x) => x.includes("WALKS ON THE SPOT")).length;

// ─── ce que le serveur refuse ───
const avant = (await ia()).length;
vrai((await envoyer(LINA, { attention: "chocolat" })).statut === 400 && (await envoyer(LINA, { attention: "buee", trait: [] })).statut === 400 && (await envoyer(LINA, { attention: "cafe", mot: " " })).statut === 400 && (await envoyer(LINA, { attention: "aurore" })).statut === 400, "une attention inconnue, une buée vide, un café sans heure, une aurore sans voix : rien ne part");
vrai((await envoyer(LINA, { attention: "souffle", mot: "sale pute" })).statut === 400, "un gros mot ne se cache pas dans un pissenlit");
vrai((await envoyer(LINA, { attention: "buee", trait: [[1, 2, 3, 4]] }, ID.MAX)).statut === 403 && (await envoyer(MAX, { attention: "cafe", mot: "15 h" }, ID.LINA)).statut === 403 && (await envoyer(LINA, { attention: "fleurs" }, ID.MAX)).ok, "entre un adulte et un mineur : des fleurs, oui ; ni rendez-vous, ni dessin");

// ─── « quand » ───
/** Le temps qu'il fait à Dax (le serveur le garde une heure : on lui rend un vieux relevé, il redemande). */
const temps = async (code) => {
  await fetch(`${FAUX}/open-meteo/regler`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, t: 9, jour: 1 }) });
  await fetch(`${FAUX}/storage/v1/object/figurines-clients/meteo/dax.json`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
};
await temps(0);
await envoyer(LINA, { attention: "bougies", quand: "ecrit" });
await envoyer(LINA, { attention: "fleurs", trait: [[200, 300, 400, 500, 9999, -4]], quand: "pluie" });
await envoyer(LINA, { attention: "souffle", mot: "à jeter", quand: "reveil" });
let [l, t] = [await fil(LINA), await fil(TOM)];
vrai(attentions(l).map((m) => m.quand).join() === "ecrit,pluie,reveil" && !attentions(t).length && l.pluie, "elles attendent : Lina les voit, Tom n'en sait rien");
await mini(LINA, "retirer-piece", { ami: ID.TOM, message: attentions(l).find((m) => m.quand === "reveil").id });
await mini(TOM, "mot", { ami: ID.LINA, texte: "Coucou" });
t = await fil(TOM);
vrai(attentions(t).map((m) => m.attention).join() === "bougies" && !attentions(t)[0].quand, "il lui écrit : les bougies arrivent, juste après");
await temps(63);
t = await fil(TOM);
const venues = attentions(t);
vrai(venues.map((m) => m.attention).join() === "bougies,fleurs" && JSON.stringify(venues[1].trait) === "[[200,300,400,500,1000,0]]" && attentions(await fil(LINA)).length === 2, "il pleut chez lui : les fleurs arrivent ; celle qu'elle a annulée, jamais");
vrai((await ia()).length === avant, "tout cela n'a rien coûté");

// ─── à l'écran ───
const b = await lancer({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const erreurs = [];
const telephone = async (jeton) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ["microphone"] })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  p.setDefaultTimeout(12_000);
  p.ouvrir = async () => {
    await p.goto(`${BASE}/m/${jeton}`, { waitUntil: "networkidle" });
    await p.click("[data-onglet-mini=messages]");
    await p.click(`[data-fil="${chez(jeton)}"]`);
    await p.waitForSelector(`[data-conversation="${chez(jeton)}"] > div`);
  };
  /** Le doigt : une suite de points, en parts de l'écran. */
  p.doigt = async (points, tenir = 0) => {
    const [x, y] = points[0];
    await p.mouse.move(x * 390, y * 844);
    await p.mouse.down();
    for (const [a, c] of points.slice(1)) await p.mouse.move(a * 390, c * 844, { steps: 6 });
    if (tenir) await p.waitForTimeout(tenir);
    await p.mouse.up();
  };
  p.preparer = async (envie, cle) => {
    await p.click("[data-changer-ciel]");
    await p.click("[data-onglet-ciel=attention]");
    await p.click(`[data-envie=${envie}]`);
    await p.click(`[data-preparer=${cle}]`);
    await p.waitForSelector(`[data-attention-ouverte=${cle}] img[data-a=g]:not([hidden])`);
    await p.waitForTimeout(700);
  };
  p.vivre = async (cle) => {
    await p.click(`[data-carte-attention=${cle}][data-vecue=false]`);
    await p.waitForSelector(`[data-attention-ouverte=${cle}] img[data-a=g]:not([hidden])`);
    await p.waitForTimeout(700);
  };
  p.finie = (cle) => p.waitForSelector(`[data-attention-ouverte=${cle}][data-etat=finie]`, { timeout: 15_000 });
  return p;
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390 && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/attentions-${nom}.png` });
};
const lina = await telephone(LINA);
await lina.ouvrir();
await lina.click("[data-changer-ciel]");
await lina.click("[data-onglet-ciel=attention]");
vrai((await lina.locator("[data-preparer]").count()) === 3 && !(await lina.locator("[data-poser=tasse],[data-poser=ballons]").count()), "le chocolat et les ballons ont laissé la place aux moments");
await vue(lina, "1-choisir");
await lina.click("[data-fermer-ciel]");

await lina.preparer("la", "buee");
vrai(await lina.locator("[data-envoyer-attention]").isDisabled(), "rien d'écrit dans la buée : rien à envoyer");
await lina.doigt([[0.3, 0.3], [0.3, 0.45], [0.5, 0.45], [0.5, 0.3]]);
await lina.click("[data-choisir-quand]");
vrai((await lina.locator("[data-quand]").allInnerTexts()).join() === "Maintenant,À son réveil,Quand il pleuvra chez Tom,Quand Tom t’écrira", "« quand » : quatre moments");
await lina.click("[data-quand=maintenant]");
await vue(lina, "2-la-vitre");
await lina.click("[data-envoyer-attention]");
await lina.waitForSelector("[data-carte-attention=buee]");
vrai((await lina.innerText("[data-carte-attention=buee]")).includes("Pas encore ouverte") && !(await lina.locator("[data-choisir-ciel]").count()), "elle est partie, et le choix s'est refermé");

const tom = await telephone(TOM);
await tom.goto(`${BASE}/m/${TOM}`, { waitUntil: "networkidle" });
await tom.click("[data-onglet-mini=messages]");
vrai((await tom.innerText(`[data-fil="${ID.LINA}"]`)).includes("Lina t’a écrit dans la buée"), "dans sa liste : « Lina t’a écrit dans la buée »");
await tom.ouvrir();
await tom.vivre("buee");
await tom.waitForTimeout(1500);
await vue(tom, "3-chez-tom");
await tom.doigt([0.12, 0.27, 0.42, 0.57, 0.7].flatMap((y, i) => (i % 2 ? [[0.95, y], [0.05, y]] : [[0.05, y], [0.95, y]])));
await tom.finie("buee");
await tom.waitForTimeout(2600);
await vue(tom, "4-essuyee");
await tom.click("[data-fini]");
await tom.waitForSelector("[data-carte-attention=buee][data-vecue=true]");
vrai(attentions(await fil(LINA)).at(-1).vecue, "Lina sait qu'il l'a vue");

// ─── un café : remuer, c'est oui ───
await lina.preparer("voir", "cafe");
await lina.fill("[data-attention-mot]", "16 h ?");
await lina.waitForTimeout(300);
await vue(lina, "5-le-cafe");
await lina.click("[data-envoyer-attention]");
await lina.waitForSelector("[data-carte-attention=cafe]");
await tom.ouvrir();
await tom.vivre("cafe");
const rond = Array.from({ length: 40 }, (_, i) => [0.5 + 0.17 * Math.cos(i / 2.5), 0.46 + 0.08 * Math.sin(i / 2.5)]);
await tom.doigt(rond);
await tom.finie("cafe");
await tom.waitForTimeout(700);
await vue(tom, "6-j-arrive");
await tom.click("[data-fini]");
await tom.waitForSelector("[data-reponse=oui]");
vrai((await tom.innerText("[data-reponse=oui]")).trim() === "Tu as dit oui pour le café · 16 h ?" && (await fil(LINA)).messages.at(-1).oui === true, "il a remué : « Tu as dit oui pour le café »");
const deja = (await fil(TOM)).messages.length;
await mini(TOM, "vivre-attention", { ami: ID.LINA, message: attentions(await fil(TOM)).at(-1).id, oui: false });
vrai((await fil(TOM)).messages.length === deja && attentions(await fil(TOM)).at(-1).oui === true, "la revivre ne change pas sa réponse");

// ─── un tour : non, et leur marche se filme une seule fois ───
await envoyer(LINA, { attention: "balade", mot: "Samedi ?" });
for (let i = 0; i < 40 && (await marches()) < 2; i++) await new Promise((ok) => setTimeout(ok, 250));
vrai((await marches()) === 2, "leur marche se filme, chacun la sienne");
await envoyer(LINA, { attention: "balade", mot: "Ou dimanche ?" });
await new Promise((ok) => setTimeout(ok, 1500));
vrai((await marches()) === 2, "un deuxième tour : rien de plus à filmer");
await tom.ouvrir();
await tom.locator("[data-carte-attention=balade][data-vecue=false]").first().click();
await tom.waitForSelector("[data-attention-ouverte=balade] img[data-a=g]:not([hidden])");
await tom.click("[data-pas-cette-fois]");
await tom.finie("balade");
await tom.waitForTimeout(500);
await vue(tom, "7-pas-cette-fois");
await tom.click("[data-fini]");
await tom.waitForSelector("[data-reponse=non]");
vrai((await fil(LINA)).messages.at(-1).oui === false, "« Pas cette fois » : Lina le sait");

// ─── l'aurore : sa vraie voix ───
await lina.ouvrir();
await lina.preparer("la", "aurore");
await lina.doigt([[0.5, 0.3]]);
await lina.waitForTimeout(800);
await lina.doigt([[0.5, 0.3]], 1900);
await lina.waitForSelector("[data-envoyer-attention]:not([disabled])");
await lina.click("[data-envoyer-attention]");
await lina.waitForSelector("[data-carte-attention=aurore]");
const aurore = attentions(await fil(TOM)).at(-1);
vrai(aurore.attention === "aurore" && (await fetch(aurore.voix)).ok, "sa voix est partie avec le ciel");

// ─── les autres s'ouvrent, chez elle ───
for (const [envie, cle, geste, tenir] of [["plaisir", "fleurs", [[0.2, 0.3], [0.8, 0.5]]], ["plaisir", "bougies", [[0.3, 0.6], [0.7, 0.6]]], ["plaisir", "souffle", [[0.5, 0.4]], 1500], ["voir", "balade", [[0.5, 0.4]], 1500], ["voir", "soiree", [[0.4, 0.4], [0.2, 0.4]]], ["la", "lucioles", [[0.3, 0.3], [0.7, 0.4]]], ["la", "paume", [[0.5, 0.35]], 2600]]) {
  await lina.preparer(envie, cle);
  await lina.doigt(geste, tenir);
  await lina.waitForTimeout(300);
  vrai(await lina.locator("[data-envoyer-attention]").isEnabled(), `${cle} : prête à partir`);
  await lina.screenshot({ path: `${D}/attentions-8-${cle}.png` });
  await lina.keyboard.press("Escape");
  await lina.waitForSelector("[data-attention-ouverte]", { state: "detached" });
  await lina.click("[data-fermer-ciel]");
}
vrai(!erreurs.length, `aucune erreur de page ${erreurs.slice(0, 4).join(" | ")}`);
await b.close();
