// 🎭 LE PETIT CLIKME : « JOUER » DANS LE DÉCOR (`docs/univers/album.md` § 13), contre le faux Supabase (rien ne coûte).
//
// Zoé a son Ange, son Démon et « Moi » : le décor change avec celui qu'elle touche, même fermé. Un gros bouton toujours visible.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, poserCarnet, vrai } from "./mini-commun.mjs";

const ZOE = "essai-jouer-zoe-00123456789abcde";
const le = new Date().toISOString();
const images = Object.fromEntries(["normal", "ange", "demon"].map((r) => [r, fs.readFileSync(`public/mini/costumes/${r}.webp`)]));
const vieux = { id: "aaaaaaaaaa", le: new Date(Date.now() - 7 * 86_400_000).toISOString(), lieu: "", phrase: "Bonjour", role: "ange" };
await poserCarnet(ZOE, { id: "acacacacacac", prenom: "Zoé", ville: "Dax", role: "ange", roles: Object.fromEntries(Object.keys(images).map((r) => [r, { le, par: "achat" }])), souvenirs: [vieux] }, images);
const avant = (await ia()).length;

const b = await lancer();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  await p.waitForTimeout(350);
  const { width, height } = p.viewportSize();
  const m = await p.evaluate(() => {
    const [titre, bulle, lui, choix, bouton, menu] = [".pm-bord h1", "[data-bulle]", "[data-au-bord]", ".pm-deux", "[data-c-est-parti],[data-comment-l-ouvrir]", ".pm-nav"].map((s) => document.querySelector(s).getBoundingClientRect());
    return { large: document.documentElement.scrollWidth, titre: bulle.top - titre.bottom, bulle: lui.top - bulle.bottom, jambes: choix.top - lui.bottom, bouton: menu.top - bouton.bottom };
  });
  vrai(m.large <= width && m.titre >= 0 && m.bulle >= 0 && (width > 800 || m.jambes >= 0) && (m.bouton >= 0 || nom === "3-heros-ferme"), `${nom} (${width}×${height}) : titre, bulle, jambes et gros bouton à leur place ${JSON.stringify(m)}`);
  await p.screenshot({ path: `${D}/jouer-${nom}.png` });
};
const decor = () => p.getAttribute("[data-decor]", "data-decor");

await p.goto(`${BASE}/m/${ZOE}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
vrai((await decor()) === "ange" && (await p.innerText("[data-c-est-parti]")) === "Créer ma scène", "son Ange dans son ciel, « Créer ma scène »");
await vue("1-ange");
await p.click("[data-coffre=demon]");
await p.waitForSelector("[data-decor=demon]");
await vue("2-demon");
await p.click("[data-coffre=heros]");
await p.waitForSelector("[data-decor=heros]");
vrai((await p.innerText("[data-bulle]")) === "Sors-moi de là !" && (await p.locator("[data-comment-l-ouvrir]").count()), "le Héros, fermé : sa ville, et « L'ouvrir »");
await vue("3-heros-ferme");
await p.click("[data-voir=amis]");
await p.waitForSelector("[data-decor=demon]");
await vue("4-amis");
await p.click("[data-voir=miens]");
await p.setViewportSize({ width: 360, height: 640 });
await vue("5-petit-telephone");
await p.setViewportSize({ width: 1264, height: 830 });
await p.click("[data-coffre=normal]");
await p.waitForSelector("[data-decor=normal]");
await vue("6-ordinateur");
const cote = await p.evaluate(() => document.querySelector("[data-coffre]").getBoundingClientRect().left - document.querySelector(".pm-bord").getBoundingClientRect().right);
vrai(cote >= 20, "sur un ordinateur : la scène à gauche, le choix à droite");
await p.click("[data-c-est-parti]");
await p.waitForSelector("[data-c-est-parti]", { state: "detached" });
vrai(true, "« Créer ma scène » : qu'est-ce qu'on fait ?");
vrai((await ia()).length === avant && !erreurs.length, `0 $, aucune erreur ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ « Jouer » dans le décor : tout va bien");
