// 🏙️ LA CHASSE, JOUER SEUL, À L'ÉCRAN : sur téléphone et sur ordinateur, on lance une partie sans personne (0 $, aucun serveur).
//   node scripts/navigateur/chasse-seul.mjs
import { BASE, lancer } from "./commun.mjs";

const vrai = (ok, quoi) => {
  console.log(`${ok ? "✅" : "❌"} ${quoi}`);
  if (!ok) throw new Error(quoi);
};
const b = await lancer();
const jouer = async (width, height, ou) => {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const erreurs = [];
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.setDefaultTimeout(30_000);
  await p.goto(`${BASE}/essai-chasse`, { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => Object.keys(document.querySelector("[data-seul]") ?? {}).some((k) => k.startsWith("__reactProps")));
  // (le 2 janvier 2027, la page est partie en ligne en blanc sur beige)
  const fond = await p.evaluate(() => [...document.querySelectorAll("div,main")].map((e) => getComputedStyle(e).backgroundColor));
  vrai(fond.includes("rgb(18, 10, 28)"), `${ou} : le fond sombre est bien là`);
  const bouton = await p.$eval("[data-seul]", (e) => getComputedStyle(e).backgroundColor);
  vrai(bouton === "rgb(255, 210, 63)", `${ou} : le bouton est jaune`);
  await p.click("[data-seul]");
  await p.click("[data-partir]");
  await p.waitForSelector("[data-etat]");
  const temps = () => p.evaluate(() => document.body.innerText.match(/\d:\d\d/)?.[0]);
  const avant = await temps();
  await p.mouse.click(width * 0.5, height * 0.32);
  await p.waitForTimeout(4000);
  vrai((await temps()) !== avant, `${ou} : la partie tourne sans personne (${avant}, puis ${await temps()})`);
  vrai(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${ou} : rien ne dépasse`);
  vrai(!erreurs.length, `${ou} : aucune erreur ${erreurs.join(" ").slice(0, 200)}`);
  await ctx.close();
};
try {
  await Promise.all([jouer(390, 844, "téléphone"), jouer(1280, 800, "ordinateur")]);
} finally {
  await b.close();
}
