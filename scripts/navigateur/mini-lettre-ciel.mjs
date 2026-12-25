// 🌤️ LE PETIT CLIKME : LEUR CIEL, AVEC UN AMI SANS MINI-MOI (`docs/univers/album.md` § 24), contre le faux Supabase (0 $).
//
// Jade écrit à Léo, qui a seulement répondu par le lien. Elle change leur ciel, il le voit changer sur son téléphone, et répond par un
// lieu. Puis les gardes : l'essai, les mots, sans la clé, une seule ligne ; et leur monde les suit s'ils deviennent amis.
import { createHash } from "node:crypto";
import fs from "node:fs";
import sharp from "sharp";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poserCarnet, poster, vrai } from "./mini-commun.mjs";

const [JADE, LEO] = ["jade", "leoo"].map((x) => `essai-lciel-${x}-0123456789abcde`);
const an = new Date().getFullYear();
const le = new Date().toISOString();
const costume = fs.readFileSync("public/mini/costumes/ange.webp");
const naissance = `${an - 30}-01`;
await poserCarnet(JADE, { id: "b1b1b1b1b1b1", prenom: "Jade", ville: "Dax", role: "ange", naissance, roles: { ange: { le, par: "achat" } } }, { ange: costume });
const avant = (await ia()).length;
const lettre = (await mini(JADE, "lettre", { phrase: "J’ai un truc à te dire…", role: "ange", image: `data:image/jpeg;base64,${(await sharp(costume).flatten({ background: "#9ec3ea" }).jpeg().toBuffer()).toString("base64")}` })).lettre;
const id = createHash("sha256").update(`clikme-lettre:${lettre}`).digest("hex");
const reponse = await poster("/api/mini", { action: "repondre-lettre", lettre, texte: "Quoi ?", prenom: "Léo", naissance, appareil: "appareil-de-leo-ciel" });
const { cle } = reponse;
vrai(cle, "Léo a répondu par le lien, sans compte");
const chezJade = async () => (await mini(JADE, "etat")).carnet.lettres.reponses[0];
const deLeo = (action, plus = {}) => poster("/api/mini", { action, lettre, cle, ...plus });
const pose = (monde) => mini(JADE, "ciel", { id, monde });

const b = await lancer();
const erreurs = [];
const telephone = async (o = {}) => {
  const x = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o });
  await x.addInitScript(([k, v]) => location.protocol === "http:" && localStorage.setItem(k, v), [`clikme-mot-${lettre}`, cle]);
  const p = await x.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  p.on("console", (e) => e.type() === "error" && !/Failed to load resource|favicon/i.test(e.text()) && erreurs.push(e.text()));
  return p;
};
const ouvrirJade = async (p) => {
  await p.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click("[data-une-reponse]");
  await p.waitForSelector("[data-reponse=lue]");
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/lettre-ciel-${nom}.png` });
};

// ─── l'essai d'abord ───
vrai((await pose({ fond: "lune" })).statut === 410, "pas encore lu : pas de monde à deux");
await mini(JADE, "reponse", { id, quoi: "lire" });
vrai((await pose({ fond: "lune" })).statut === 409 && !(await chezJade()).ciel && !(await deLeo("suite-lettre")).suite.ciel && (await deLeo("ciel", { monde: { fond: "lune" } })).statut === 409, "hors de l'essai : fermé, des deux côtés");
await mini(JADE, "essayer-gestes");

// ─── Jade change leur ciel ───
const j = await telephone();
await ouvrirJade(j);
await j.click("[data-changer-ciel]");
await j.click("[data-onglet-ciel=film]");
vrai((await j.innerText("[data-film-a-deux]")).includes("dès que Léo a son Mini-moi"), "le film : on lui dit ce qu'il attend");
await vue(j, "1-film");
await j.click("[data-onglet-ciel=ciel]");
await j.click("[data-poser=etoiles]");
vrai((await deLeo("suite-lettre")).suite.monde === null, "elle essaie : Léo ne voit rien");
await j.click("[data-onglet-ciel=attention]");
await j.click("[data-poser=tasse]");
await j.click("[data-poser=mot]");
await j.fill("[data-petit-mot-champ]", "Un chocolat ?");
await j.click("[data-envoyer-ciel]");
await j.waitForSelector("[data-ligne-ciel=etoiles]");
vrai((await j.innerText("[data-ligne-ciel]")).trim() === "Tu as changé votre ciel" && (await j.locator("[data-objet=tasse]").count()) === 1, "c'est posé, à côté de son Mini-moi seul");
await j.waitForTimeout(1600);
await vue(j, "2-pose");

// ─── Léo le voit changer, sans compte ───
const l = await telephone();
await l.goto(`${BASE}/m/mot/${lettre}`, { waitUntil: "domcontentloaded" });
await l.waitForSelector("[data-ligne-ciel]");
vrai((await l.locator("[data-fond]").count()) === 0, "il ouvre : d'abord le décor d'avant");
await l.waitForSelector("[data-fond=etoiles]");
vrai((await l.innerText("[data-ligne-ciel]")).trim() === "Jade a changé votre ciel" && (await l.innerText("[data-petit-mot]")).includes("Un chocolat"), "puis les étoiles, le chocolat et le petit mot");
await l.waitForTimeout(1600);
await vue(l, "3-chez-leo");
vrai((await deLeo("suite-lettre")).suite.monde.neuf === false, "déjà vu : il est là tout de suite, la prochaine fois");

// ─── il répond par un lieu ───
await j.goto("about:blank");
await l.click("[data-changer-ciel]");
await l.click("[data-onglet-ciel=film]");
vrai((await l.innerText("[data-film-a-deux]")).includes("dès que tu as ton Mini-moi"), "chez lui aussi, le film dit ce qu'il attend");
await l.click("[data-onglet-ciel=lieu]");
await l.click("[data-poser=lune]");
await l.click("[data-envoyer-ciel]");
await l.waitForSelector("[data-ligne-ciel=lune]");
let x = await chezJade();
vrai(x.nouveaux === 1 && x.monde.neuf && x.monde.la.fond === "lune" && x.monde.avant.fond === "etoiles", "chez Jade : du nouveau, la Lune");
await j.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
await j.click("[data-onglet-mini=messages]");
vrai((await j.innerText("[data-une-reponse]")).includes("Léo a changé votre ciel"), "dans sa liste : « Léo a changé votre ciel »");
await j.click("[data-une-reponse]");
await j.waitForSelector("[data-fond=etoiles]");
await j.waitForSelector("[data-fond=lune]");
vrai(true, "elle ouvre : les étoiles, puis la Lune qui se lève");
await j.waitForTimeout(1600);
await vue(j, "4-la-lune");

// ─── les gardes ───
await pose({ fond: "pluie" });
await pose({ fond: "orage" });
x = await chezJade();
vrai(x.mots.filter((m) => m.ciel).length === 3 && x.monde.la.fond === "orage" && x.monde.avant.fond === "lune", "deux de suite sans que Léo ait vu : une seule ligne");
await pose({ fond: "lune" });
vrai((await pose({ fond: "lune", mot: "connard" })).statut === 400 && (await pose({ fond: "lune", mot: "Mon insta" })).statut === 400 && (await deLeo("ciel", { monde: { fond: "lune", mot: "06 12 34 56 78" } })).statut === 400, "un gros mot, un réseau, un numéro : refusés, des deux côtés");
vrai((await poster("/api/mini", { action: "ciel", lettre, cle: "une-autre-cle", monde: { fond: "plage" } })).statut === 410 && (await mini(JADE, "ciel", { id: "f".repeat(64), monde: { fond: "plage" } })).statut === 410, "sans la clé, ou une autre conversation : rien");

// ─── un petit écran, un ordinateur ───
for (const [n, width, height] of [["5-petit", 360, 640], ["6-ordinateur", 1280, 800]]) {
  const p = await telephone({ viewport: { width, height } });
  await ouvrirJade(p);
  await p.click("[data-changer-ciel]");
  await p.waitForTimeout(900);
  await vue(p, n);
}

// ─── Léo crée son Mini-moi : ils deviennent amis, leur monde les suit ───
await poserCarnet(LEO, { id: "c2c2c2c2c2c2", prenom: "Léo", ville: "Dax", role: "ange", naissance, roles: { ange: { le, par: "achat" } } }, { ange: costume });
await poster("/api/mini", { action: "proposer-amis", lettre, cle, jeton: LEO });
await mini(JADE, "reponse", { id, quoi: "amis" });
const { fil } = await mini(JADE, "fil", { ami: "c2c2c2c2c2c2" });
vrai(fil.monde?.la.fond === "lune" && fil.messages.some((m) => m.quoi === "mot" && m.texte === "Quoi ?") && !fil.messages.some((m) => m.quoi === "mot" && !m.texte), "amis : leurs mots et leur ciel les suivent");
vrai((await ia()).length === avant, "rien ne s'est généré : 0 $");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ leur ciel, avec un ami sans Mini-moi : tout va bien");
