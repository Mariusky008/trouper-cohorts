// 📲 « MON PLAT EN STORY » (`docs/univers/mes-pros.md` § 9), contre le faux Supabase (aucune image fabriquée).
//
// Kilian photographie son plat, choisit parmi trois stories ; chacune se filme pendant qu'il la regarde, avec le son ; il la partage ou
// l'enregistre ; ou il l'envoie à ses clients ClikMe. Rien ne part au serveur, et rien ne déborde, du petit téléphone à l'ordinateur.
import fs from "node:fs";
import sharp from "sharp";
import { BASE, D, F, lancer } from "./commun.mjs";
import { ID_K, K, ia, kilianPret, poser, pro, vrai } from "./mini-commun.mjs";

await kilianPret();
await pro("reglages", { metier: "Restaurant" });
const avant = (await ia()).length;
// (`ESSAI_PHOTOS_PLAT` : les photos de la maquette ; `ESSAI_RUSHES` : un dossier avec de vrais rushes, calme.mp4 et parle.mp4)
const MAQUETTE = process.env.ESSAI_PHOTOS_PLAT;
const RUSHES = process.env.ESSAI_RUSHES;
const patron = (await pro("etat")).serie.personnages.find((p) => p.role === "patron").id;
if (MAQUETTE) await poser(`../serie-pro/${ID_K}/p/${patron}/assis.webp`, fs.readFileSync(`${MAQUETTE}/kilian.webp`), "image/webp");
if (RUSHES) for (const r of ["calme", "parle"]) await poser(`../serie-pro/${ID_K}/p/${patron}/${r}/video.mp4`, fs.readFileSync(`${RUSHES}/${r}.mp4`), "video/mp4");

const b = await lancer();
const erreurs = [];
const ouvrir = async (taille, partage) => {
  const p = await (await b.newContext({ viewport: taille, deviceScaleFactor: 1, acceptDownloads: true })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  if (partage)
    await p.addInitScript(() => {
      navigator.canShare = () => true;
      navigator.share = async ({ files }) => void (window.partage = { nom: files[0].name, type: files[0].type, taille: files[0].size });
    });
  return p;
};
const plat = MAQUETTE ? `${MAQUETTE}/magret.jpg` : { name: "p.jpg", mimeType: "image/jpeg", buffer: await sharp({ create: { width: 1200, height: 900, channels: 3, background: "#a0522d" } }).jpeg().toBuffer() };
const jusquAuxStories = async (p, plats) => {
  await p.goto(`${BASE}/autour-de-moi/assistante/serie?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
  await p.click("[data-creer]");
  await p.click("[data-creer-menu]");
  await p.setInputFiles("[data-photo-du-plat-du-jour]", plat);
  await p.waitForSelector("[data-photo-du-plat]");
  for (const [i, [nom, prix]] of plats.entries()) {
    if (i) await p.click("[data-un-plat-de-plus]");
    await p.fill(`[data-nom-du-plat='${i}']`, nom);
    await p.fill(`[data-prix-du-plat='${i}']`, prix);
  }
  await p.click("[data-voir-mes-stories]");
  await p.waitForSelector("[data-story]");
};
const vue = async (p, nom) => {
  const dehors = await p.evaluate(() =>
    [...document.querySelectorAll(".sy button, .sy canvas, .sy h2")].filter((x) => {
      const r = x.getBoundingClientRect();
      return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1;
    }).length,
  );
  vrai(!dehors && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : tout tient dans l'écran`);
  await p.screenshot({ path: `${D}/plat-story-${nom}.png` });
};
/** Ce que la toile montre : assez de couleurs différentes pour une scène. */
const couleurs = (p) =>
  p.evaluate(() => {
    const c = document.querySelector("[data-story]");
    const px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    const vues = new Set();
    for (let i = 0; i < px.length; i += 4001 * 4) vues.add(`${px[i] >> 4},${px[i + 1] >> 4},${px[i + 2] >> 4}`);
    return vues.size;
  });

// ─── sur son téléphone : les trois, filmées, partagées ───
const PLATS = [["Magret grillé, frites maison", "19"], ["Burger du chef", "14,50"], ["Crème brûlée", "6"], ["Café gourmand", "8"]];
const k = await ouvrir({ width: 390, height: 700 }, true);
await jusquAuxStories(k, PLATS);
await k.waitForSelector("[data-se-filme]");
for (const cle of ["cloche", "gros", "ardoise"]) {
  await k.click(`[data-choisir-story=${cle}]`);
  await k.waitForTimeout(6600);
  vrai((await couleurs(k)) > 20, `« ${cle} » se dessine`);
  await vue(k, cle);
  await k.waitForSelector(`[data-story=${cle}][data-filmee]`, { timeout: 40_000 });
}
await k.click("[data-mettre-en-story]");
await k.waitForSelector("[data-mot-story]");
const parti = await k.evaluate(() => window.partage);
vrai(/^chez-kilian-story\.(mp4|webm)$/.test(parti.nom) && parti.taille > 100_000, `la vidéo part à son téléphone (${parti.nom}, ${Math.round(parti.taille / 1000)} ko)`);
await k.click("[data-choisir-story=cloche]");
await k.waitForSelector("[data-mettre-en-story]");
vrai(!(await k.locator("[data-se-filme]").count()), "une story déjà filmée est prête tout de suite");
await k.click("[data-choisir-mes-clients]");
await k.waitForSelector("[data-groupe=tous], [data-aucun-client]");
vrai(true, "et ses clients ClikMe restent à un toucher");

// ─── petit téléphone, un seul plat sans prix ; ordinateur : il enregistre ───
const petit = await ouvrir({ width: 360, height: 600 }, true);
await jusquAuxStories(petit, [["Garbure", ""]]);
const pc = await ouvrir({ width: 1280, height: 800 }, false);
await jusquAuxStories(pc, []);
await pc.waitForTimeout(6000);
await vue(petit, "petit");
await vue(pc, "ordinateur");
await petit.close();
await pc.waitForSelector("[data-filmee]", { timeout: 40_000 });
const [fichier] = await Promise.all([pc.waitForEvent("download"), pc.click("[data-mettre-en-story]")]);
await fichier.saveAs(`${D}/plat-story-film.${fichier.suggestedFilename().split(".").pop()}`);
vrai(/^chez-kilian-story\./.test(fichier.suggestedFilename()), "sur un ordinateur, la vidéo s'enregistre");
vrai((await ia()).length === avant, "aucune image, aucune vidéo fabriquée : 0 €");
vrai(!erreurs.length, `aucune erreur dans la page ${erreurs.join(" | ")}`);
await b.close();
