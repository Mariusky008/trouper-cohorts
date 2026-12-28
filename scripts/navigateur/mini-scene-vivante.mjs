// 🎭 LE PETIT CLIKME : LA SCÈNE JOUE CE QUI S'ÉCRIT (`docs/univers/album.md` § 35), contre le faux Supabase et son faux moteur vidéo (0 $).
//
// Lina écrit « bonne nuit » : la lune se lève et son Mini-moi s'endort, d'abord en image, puis pour de vrai quand son geste est filmé
// (une seule fois). Tom écrit pendant qu'elle est ailleurs : sa scène se joue quand elle ouvre, une fois. Un message grave ne fait
// rien. La boule de neige ne filme rien et n'écrit rien. Puis : l'ami sans Mini-moi, le téléphone sans dessin 3D, le mouvement réduit.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { jourDeParis, sceneDuJour } from "../../src/lib/direct/mini-jour.ts";
import { ia, mini, poser, poserCarnet, tournerRush, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, ZOE] = ["lina", "tomm", "zoee"].map((x) => `essai-vivant-${x}-0123456789abcd`);
const ID = { LINA: "1c1c1c1c1c1c", TOM: "", ZOE: "3e3e3e3e3e3e" };
// (la scène du jour change chaque jour, et certaines se jouent dans un lieu photographié, sans ciel peint : un Tom qui a le soleil aujourd'hui)
ID.TOM = Array.from({ length: 256 }, (_, i) => `2d2d2d2d2d${i.toString(16).padStart(2, "0")}`).find((x) => sceneDuJour(ID.LINA, x, jourDeParis()).fond === "soleil");
const ami = (id, prenom) => ({ id, prenom, le });
const roles = (r) => ({ [r]: { le, par: "achat" } });
await poserCarnet(LINA, { id: ID.LINA, prenom: "Lina", ville: "Dax", role: "ange", roles: roles("ange"), pretes: ["ange"], amis: [ami(ID.TOM, "Tom"), ami(ID.ZOE, "Zoé")] }, { ange: costume("ange") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", role: "heros", roles: roles("heros"), pretes: ["heros"], amis: [ami(ID.LINA, "Lina")] }, { heros: costume("heros") });
await poserCarnet(ZOE, { id: ID.ZOE, prenom: "Zoé", ville: "Dax", role: "normal", roles: {}, amis: [ami(ID.LINA, "Lina")] }, {});
const avant = (await ia()).length;
const films = async () => (await ia()).slice(avant).filter((x) => x.startsWith("OMNI")).length;
const mots = async () => (await mini(LINA, "fil", { ami: ID.TOM })).fil.messages.length;

const erreurs = [];
const telephone = async (b, o = {}) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => (x.type() === "error" || /\[scène\]/.test(x.text())) && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  return p;
};
const ouvrir = async (p, qui = ID.TOM) => {
  await p.goto(`${BASE}/m/${LINA}`, { waitUntil: "load" });
  await p.click("[data-onglet-mini=messages]");
  await p.click(`[data-fil="${qui}"]`);
  await p.waitForSelector("[data-scene-joue]");
};
const joue = (p, quoi, timeout = 12_000) => p.waitForFunction((q) => document.querySelector("[data-scene-joue]")?.dataset.sceneJoue === q, quoi, { timeout }).then(() => true, () => false);
const ecrire = async (p, texte) => {
  await p.fill("[data-mot]", texte);
  await p.click("[data-envoyer-mot]");
};
const ciel = (p) => p.locator("[data-ciel-vivant]").getAttribute("data-ciel-vivant");
/** (il flotte avec le nuage : on le touche là où il est) */
const toucher = async (p, s) => {
  const r = await p.locator(s).boundingBox();
  await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/vivante-${nom}.png` });
};
const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

// ─── son mot à lui l'attendait ───
await mini(TOM, "mot", { ami: ID.LINA, texte: "Il neige chez moi !" });
const l = await telephone(b);
await ouvrir(l);
// (le ciel change un instant après le début de la scène)
vrai((await joue(l, "froid")) && (await l.waitForSelector("[data-ciel-vivant=neige]", { timeout: 5000 }).then(() => true, () => false)), "Tom avait écrit « il neige » : en ouvrant, il neige");
await vue(l, "1-neige");
vrai(await joue(l, "", 20_000), "la scène rend la main");
await ouvrir(l);
await l.waitForTimeout(1500);
vrai(!(await joue(l, "froid", 500)), "rouverte, elle ne se rejoue pas");
const depart = await films();

// ─── le ciel suit les mots, et le geste se filme une seule fois ───
await ecrire(l, "Bonne nuit");
vrai((await joue(l, "nuit")) && (await l.waitForSelector("[data-ciel-vivant=nuit] canvas").then(() => true, () => false)), "« Bonne nuit » : la nuit tombe, peinte derrière eux");
await vue(l, "2-nuit");
vrai(await joue(l, "", 20_000), "puis elle rend la main");
vrai((await ciel(l)) === "nuit" && !(await mini(LINA, "fil", { ami: ID.TOM })).fil.monde?.fond, "la nuit reste, sans toucher au ciel choisi à deux");
await l.waitForTimeout(500);
vrai((await films()) - depart === 1, "un seul geste est parti se filmer : le sien");
await mini(LINA, "mot", { ami: ID.TOM, texte: "je suis crevée" });
await l.waitForTimeout(700);
vrai((await films()) - depart === 1, "le même geste ne se filme pas deux fois ; « crevée » s'envoie");
await poser(`${ID.LINA}/gestes/ange-dort.mp4`, await tournerRush(l, "ange"), "video/mp4");
await ouvrir(l);
await ecrire(l, "Trop fatiguée");
vrai((await joue(l, "fatigue")) && (await l.waitForSelector("[data-rush-geste]", { timeout: 9000 }).then(() => true, () => false)), "une fois filmé, il s'endort pour de vrai");
await vue(l, "3-dort");
await joue(l, "", 20_000);

// ─── grave : rien ───
const [cielAvant, filmsAvant] = [await ciel(l), await films()];
await ecrire(l, "Mon chat est mort");
await l.waitForTimeout(2200);
vrai((await l.locator("[data-scene-joue]").getAttribute("data-scene-joue")) === "" && (await ciel(l)) === cielAvant && (await films()) === filmsAvant, "« Mon chat est mort » : la scène ne fait rien");

// ─── ❄️ la boule de neige ───
const [nb, filmsBoule] = [await mots(), await films()];
await toucher(l, "[data-boule]");
vrai(await joue(l, "boule"), "la boule part");
await l.waitForSelector("[data-se-cacher]", { timeout: 9000 });
await vue(l, "4-gare");
await l.dispatchEvent("[data-se-cacher]", "pointerdown");
vrai(await joue(l, "", 20_000), "elle revient, on se cache, et c'est fini");
await toucher(l, '[data-toucher="1"]');
vrai(await joue(l, "touche"), "on touche Tom : il réagit");
await joue(l, "", 15_000);
vrai((await mots()) === nb && (await films()) === filmsBoule, "rien ne s'est écrit, rien ne s'est filmé");

// ─── ✈️ le voyage ───
await ecrire(l, "On va à Tokyo ?");
vrai((await joue(l, "voyage")) && (await joue(l, "", 20_000)) && (await l.locator("[data-rebord]").getAttribute("src")).includes("tokyo"), "« On va à Tokyo ? » : ils y sont, assis sur le rebord");
await vue(l, "5-tokyo");

// ─── l'ami sans Mini-moi, le mouvement réduit ───
const r = await telephone(b, { reducedMotion: "reduce", viewport: { width: 360, height: 640 } });
await ouvrir(r, ID.ZOE);
await ecrire(r, "Bonjour !");
vrai((await joue(r, "matin")) && (await joue(r, "", 20_000)) && !(await r.locator("[data-boule]").count()), "Zoé n'a pas de Mini-moi : sa scène à elle se joue quand même, sans boule de neige ; mouvement réduit, petit téléphone");
await vue(r, "6-zoe");
await b.close();

// ─── le téléphone qui ne sait pas dessiner en 3D ───
const b2 = await lancer({ args: ["--disable-gpu", "--disable-3d-apis"] });
const s = await telephone(b2);
await ouvrir(s);
await ecrire(s, "Il pleut");
vrai((await joue(s, "pluie")) && (await s.locator("[data-peint=non]").count()) === 1 && (await joue(s, "", 20_000)), "sans dessin 3D : le ciel d'avant, et la pluie tombe");
await vue(s, "7-sans-3d");
await b2.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.slice(0, 2).join(" | ")})`);
console.log("✅ la scène joue ce qui s'écrit");
