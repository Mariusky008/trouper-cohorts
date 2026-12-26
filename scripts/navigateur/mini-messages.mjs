// 💌 LE PETIT CLIKME : « MESSAGES » SANS AUCUN AMI (`docs/univers/album.md` § 11), contre le faux Supabase (rien ne coûte).
//
// Jade a 12 ans et a créé son Mini-moi sur clikme.fr : ni commerçant, ni ami, et pas de réponse dans l'appli avant 15 ans (dès
// 15 ans, c'est un lien : `mini-lettres.mjs`). « Messages » lui montre son Ange dans son ciel, de quoi écrire,
// trois idées, et un gros bouton : l'image part par la feuille de partage de son téléphone (ou s'enregistre sur un ordinateur).
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const JADE = "essai-mini-jade-0123456789abcdef";
const le = new Date().toISOString();
const images = Object.fromEntries(["normal", "ange", "demon", "heros", "detective", "showman"].map((r) => [r, fs.readFileSync(`public/mini/costumes/${r}.webp`)]));
await poserCarnet(JADE, { id: "dadadadadada", prenom: "jade", ville: "Dax", naissance: `${new Date().getFullYear() - 13}-01`, role: "ange", roles: Object.fromEntries(Object.keys(images).map((r) => [r, { le, par: "achat" }])) }, images);
const avant = (await ia()).length;

const b = await lancer();
const page = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", acceptDownloads: true });
const p = await page.newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom, l = 390) => {
  await p.waitForTimeout(300);
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= l && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/messages-${nom}.png` });
};
const ouvrir = async () => {
  await p.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click("[data-ecrire-ailleurs]");
  await p.waitForSelector("[data-ma-phrase]");
};

// ─── le téléphone : la feuille de partage ───
await page.addInitScript(() => {
  if (window.innerWidth > 800) return;
  navigator.canShare = () => true;
  navigator.share = async ({ files }) => {
    window.__carte = await new Promise((ok) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.readAsDataURL(files[0]);
    });
  };
});
await ouvrir();
vrai((await p.innerText("[data-bulle]")) === "Je lui dis quoi ?" && (await p.locator("[data-envoyer-a-un-ami]").isDisabled()), "son Ange attend son message");
const ou = await p.evaluate(() => {
  const [bouton, menu, lui, titre] = ["[data-envoyer-a-un-ami]", ".pm-nav", "[data-au-bord]", ".pm-message"].map((s) => document.querySelector(s).getBoundingClientRect());
  // (en écrivant, le menu s'efface : le bouton doit alors tenir dans l'écran)
  return { bouton: (menu.height ? menu.top : innerHeight) - bouton.bottom, jambes: titre.top - lui.bottom };
});
vrai(ou.bouton >= 0 && ou.jambes >= 0, `le gros bouton se voit sans défiler, ses jambes ne cachent rien (${JSON.stringify(ou)})`);
await vue("1-personne");
await p.click("[data-idee-message='1']");
vrai((await p.innerText("[data-bulle]")) === "Ta pire honte ?" && (await p.inputValue("[data-ma-phrase]")) === "Ta pire honte ?", "une idée : il la dit aussitôt");
await p.fill("[data-ma-phrase]", "Tu viens courir dimanche ?");
vrai((await p.innerText("[data-bulle]")) === "Tu viens courir dimanche ?" , "la sienne aussi");
await p.waitForSelector("[data-envoyer-a-un-ami]:enabled");
await p.click("[data-envoyer-a-un-ami]");
await p.waitForSelector("[data-suite=partage]", { state: "attached" });
const carte = Buffer.from((await p.evaluate(() => window.__carte)).split(",")[1], "base64");
const { width, height } = await (await import("sharp")).default(carte).metadata();
vrai(width === 1080 && height === 1350, "l'image part : son Mini-moi, son décor, sa phrase");
fs.writeFileSync(`${D}/messages-carte-ange.jpg`, carte);
vrai(!(await p.locator("[data-previens]").count()), "avant 15 ans : rien ne lui répondra ici, on ne demande pas son e-mail");
await vue("2-partie");

// ─── les autres rôles, chacun sa phrase et son décor ───
for (const role of ["normal", "demon", "heros", "detective", "showman"]) {
  await mini(JADE, "role", { role });
  await ouvrir();
  await p.fill("[data-ma-phrase]", "On se voit quand ?");
  await p.waitForSelector("[data-envoyer-a-un-ami]:enabled", { timeout: 20_000 });
  await p.click("[data-envoyer-a-un-ami]");
  await p.waitForFunction(() => window.__carte);
  fs.writeFileSync(`${D}/messages-carte-${role}.jpg`, Buffer.from((await p.evaluate(() => window.__carte)).split(",")[1], "base64"));
}
vrai(true, "les cinq autres : leur carte aussi");

// ─── l'ordinateur : notre fenêtre, WhatsApp d'abord ───
await mini(JADE, "role", { role: "ange" });
await p.setViewportSize({ width: 1264, height: 830 });
await ouvrir();
await vue("3-ordinateur", 1264);
const cote = await p.evaluate(() => document.querySelector("[data-ma-phrase]").getBoundingClientRect().left - document.querySelector(".pm-cote-liste").getBoundingClientRect().right);
vrai(cote >= 20, "sur un ordinateur : ses conversations à gauche, son message à droite");
await p.click("[data-idee-message='0']");
await p.waitForSelector("[data-envoyer-a-un-ami]:enabled");
await page.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
await page.route(/whatsapp\.com|wa\.me/, (r) => r.fulfill({ body: "ok" }));
await p.click("[data-envoyer-a-un-ami]");
await p.waitForSelector("[data-choix-partage]");
await vue("4-ordinateur-partage", 1264);
const [wa] = await Promise.all([page.waitForEvent("page"), p.click("[data-par-whatsapp]")]);
await wa.waitForURL(/whatsapp/); // (la fenêtre naît vide)
vrai(wa.url().startsWith("https://web.whatsapp.com"), "sur un ordinateur : « Envoyer sur WhatsApp » l'ouvre");
await p.bringToFront();
const copiee = await p.evaluate(async () => (await (await navigator.clipboard.read())[0].getType("image/png")).size);
vrai(copiee > 50_000 && (await p.innerText("[data-partage-dit]")).includes("copiée"), "l'image est copiée, et on dit de la coller");
await vue("5-ordinateur-copiee", 1264);
const [charge] = await Promise.all([p.waitForEvent("download"), p.click("[data-enregistrer]")]);
vrai(charge.suggestedFilename() === "mon-mini-moi.jpg", "ou elle s'enregistre");
await p.keyboard.press("Escape");
vrai(!(await p.locator("[data-choix-partage]").count()), "Échap la referme");
vrai((await ia()).length === avant, "rien ne se fabrique : 0 $");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ « Messages » sans ami : tout va bien");
