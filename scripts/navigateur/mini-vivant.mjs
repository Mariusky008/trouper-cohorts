// 🌇 LE PETIT CLIKME : LA PAGE « MOI » QUI VIT (`docs/univers/album.md` § 10), contre le faux Supabase et ses faux moteurs
// (rien ne coûte).
//
// Kilian ouvre « Moi » : son Mini-moi est assis sur le muret de son décor, et ses deux rushes (il écoute, il parle) se
// commandent, une seule fois, en 360p. « Changer » : l'Ange arrive avec son ciel et son nuage, le Héros fermé montre la ville
// et mène aux façons de l'ouvrir. Et la garde : sans l'album ouvert, rien ne se commande ; raté deux fois, on ne paie plus.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, vrai } from "./mini-commun.mjs";

const [KILIAN, ROSE] = ["essai-mini-vivk-0123456789abcdef", "essai-mini-vivr-0123456789abcdef"];
const ID = "abababababab";
const le = new Date(Date.now() - 86_400_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const carnet = (id, prenom, plus = {}) => ({ id, prenom, ville: "Dax", role: "normal", roles: { normal: { le, par: "avis" }, ange: { le, par: "ami" } }, commerces: [{ site: "x", nom: "Chez Kilian", avis: "x", le }], ...plus });
await poserCarnet(KILIAN, carnet(ID, "Kilian"), { normal: costume("normal"), ange: costume("ange") });
await poserCarnet(ROSE, carnet("bcbcbcbcbcbc", "Rose", { vivants: { normal: { etat: "rate", le, essais: 2, boite: [0.2, 0.2, 0.6, 0.6] } } }), { normal: costume("normal"), ange: costume("ange") });

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
/** Une vraie petite vidéo tournée dans la page : un bonhomme rouge assis à la bonne place, sur le vert. */
const tourner = () =>
  p.evaluate(async () => {
    const c = document.createElement("canvas");
    [c.width, c.height] = [360, 640];
    const g = c.getContext("2d");
    const t = setInterval(() => {
      g.fillStyle = "#00ff00";
      g.fillRect(0, 0, 360, 640);
      g.fillStyle = "#d02020";
      g.fillRect(130, 250 + (Date.now() % 200) / 50, 100, 300);
    }, 30);
    const r = new MediaRecorder(c.captureStream(30), { mimeType: "video/webm" });
    const m = [];
    r.ondataavailable = (e) => m.push(e.data);
    r.start();
    await new Promise((ok) => setTimeout(ok, 1200));
    await new Promise((ok) => ((r.onstop = ok), r.stop()));
    clearInterval(t);
    return [...new Uint8Array(await new Blob(m).arrayBuffer())];
  });
const film = Buffer.from(await tourner());
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  await p.waitForTimeout(900);
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  vrai(l <= 390 && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/vivant-${nom}.png`, fullPage: true });
};
const avant = (await ia()).length;
const films = async () => (await ia()).slice(avant).filter((x) => x.startsWith("OMNI"));

// ─── l'album fermé : rien ne se commande ───
vrai((await mini(KILIAN, "donner-vie")).carnet.seFilme === false && (await films()).length === 0, "sans l'album : aucune vidéo commandée");

// ─── « Moi » s'ouvre : il se filme ───
await p.goto(`${BASE}/m/${KILIAN}?album=1`, { waitUntil: "load" });
await p.waitForSelector("[data-decor=normal]");
const assis = await p.evaluate(() => {
  const [muret, lui] = ["img.pm-muret", "[data-vivant]"].map((s) => document.querySelector(s).getBoundingClientRect());
  return (muret.top - lui.top) / lui.height;
});
vrai(Math.abs(assis - 0.71) < 0.03, `il est assis sur l'arête du muret, les jambes devant (${assis.toFixed(2)})`);
vrai(await p.evaluate(() => document.querySelector("[data-decor] video").muted), "le décor est muet");
for (let i = 0; i < 40 && !(await mini(KILIAN, "suivre-vies")).carnet.vies.length; i++) await p.waitForTimeout(500);
let f = await films();
vrai(f.length === 2 && f.every((x) => /360p/.test(x) && /green/.test(x)) && f.some((x) => /listens/.test(x)) && f.some((x) => /talking/.test(x)), "deux rushes assis : il écoute, il parle ; 360p, fond vert");
await Promise.all([mini(KILIAN, "donner-vie"), mini(KILIAN, "donner-vie")]);
vrai((await films()).length === 2, "rouvrir la page ne les repaie pas");
for (const k of ["ecoute", "parle"]) await poser(`${ID}/roles/normal/${k}/video.mp4`, film, "video/mp4");
await p.reload({ waitUntil: "load" });
await p.click("[data-onglet-mini=moi]");
await p.waitForFunction(() => document.querySelector("[data-au-bord]")?.style.opacity === "0", null, { timeout: 15_000 });
vrai((await p.getAttribute("[data-vivant]", "data-vivant")) === "rushes" && (await p.locator("[data-rush-vert]").count()) === 2, "il vit : ses rushes prennent la place de son image");
await vue("1-moi");

// ─── « Changer » ───
await p.click("[data-qui-joue]");
await p.waitForSelector("[data-qui=normal][aria-pressed=true]");
await p.click("[data-qui=ange]");
await p.waitForSelector("[data-decor=ange]");
vrai((await p.locator(".pm-nuage").count()) === 1 && !(await p.locator(".pm-muret").count()), "l'Ange : son ciel, assis sur son nuage");
await vue("2-ange");
await p.click("[data-qui=heros]");
await p.waitForSelector("[data-decor=heros]");
vrai((await p.innerText("[data-bulle]")).includes("Débloque-moi") && !(await p.locator("[data-c-est-moi]").count()), "le Héros, fermé : on voit sa ville avant de l'ouvrir");
await vue("3-heros");
for (const r of ["demon", "detective", "showman"]) {
  await p.click(`[data-qui=${r}]`);
  await p.waitForSelector(`[data-decor=${r}]`);
  await vue(`4-${r}`);
}
await p.click("[data-debloquer]");
await p.waitForSelector("[data-facon]");
vrai(true, "« L'ouvrir » mène aux façons d'ouvrir un cadenas");
vrai((await mini(KILIAN, "etat")).carnet.role === "ange", "l'Ange joue maintenant ; un rôle fermé ne se choisit pas");
await p.reload({ waitUntil: "load" });
await p.click("[data-onglet-mini=moi]");
await p.waitForSelector("[data-decor=ange]");
for (let i = 0; i < 20 && (await films()).length < 4; i++) await p.waitForTimeout(500);
vrai((await films()).length === 4, "l'Ange se filme à son tour, quand « Moi » s'ouvre avec lui");

// ─── raté deux fois : on ne paie plus ───
await mini(ROSE, "essayer-album");
vrai((await mini(ROSE, "donner-vie")).carnet.aFilmer === false && (await films()).length === 4, "raté deux fois : plus rien ne se commande, son image respire");

// ─── 🧪 l'essai du propriétaire : un bouton, un seul rôle en tout ───
const TOM = "essai-mini-vivt-0123456789abcdef";
await poserCarnet(TOM, carnet("cdcdcdcdcdcd", "Tom"), { normal: costume("normal"), ange: costume("ange") });
await p.goto(`${BASE}/m/${TOM}?album=1`, { waitUntil: "load" });
await p.waitForSelector("[data-donner-vie]:enabled");
await p.waitForTimeout(1500);
vrai((await films()).length === 4, "l'essai : rien ne se filme tout seul");
await vue("5-donne-lui-vie");
await p.click("[data-donner-vie]");
for (let i = 0; i < 40 && !(await mini(TOM, "suivre-vies")).carnet.vies.length; i++) await p.waitForTimeout(500);
vrai((await films()).length === 6, "« Donne-lui vie » : ses deux rushes");
vrai((await mini(TOM, "role", { role: "ange" })).carnet.role === "ange" && !(await mini(TOM, "donner-vie")).carnet.filmable && (await films()).length === 6, "un seul rôle en tout : le bouton a disparu");

// ─── tout effacer ───
await mini(KILIAN, "effacer");
vrai(!(await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${ID}/roles/normal/parle/video.mp4`)).ok, "« Tout effacer » : ses rushes aussi");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ la page « Moi » vit : tout va bien");
