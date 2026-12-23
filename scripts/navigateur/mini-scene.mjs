// 🎬 LE PETIT CLIKME, LOT MC2 (`docs/univers/mini-clikme.md`), contre le faux Supabase (rien ne coûte : aucune génération).
//
// Un carnet posé directement (il a son Démon et son Ange) : « Qu'est-ce que tu veux faire ? », sa scène dans la photo (la
// bulle juste au-dessus de sa tête, il la glisse, il change de Mini-moi), sur le bord, sa photo à lui, une pensée, deux
// choix, Ange et Démon ; partager (l'image exacte), le souvenir, le rouvrir, refaire la même, le retirer ; le souvenir qui
// ressort une semaine après. Et la route : un rôle fermé, un gros mot, une fausse image.
import { createHash } from "node:crypto";
import fs from "node:fs";
import { BASE, D, F, lancer } from "./commun.mjs";

const FAUX = F.replace("/rest/v1", "");
const echec = (m) => {
  console.error(`❌ ÉCHEC ${m}`);
  process.exit(1);
};
const vrai = (c, m) => (c ? console.log(`  ok ${m}`) : echec(m));
const sharp = (await import("sharp")).default;
const ID = "0123456789ab";
const JETON = "essai-mini-scene-0123456789abcde";
const poser = (chemin, octets, type) => fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${chemin}`, { method: "POST", headers: { "content-type": type }, body: octets });
const json = (o) => JSON.stringify(o);
const ilYaUneSemaine = new Date(Date.now() - 7 * 86_400_000).toISOString();
// (les costumes servent de Mini-moi : de vraies silhouettes, sans générer)
for (const r of ["demon", "ange"]) {
  await poser(`${ID}/roles/${r}/mini.webp`, fs.readFileSync(`public/mini/costumes/${r}.webp`), "image/webp");
  await poser(`${ID}/roles/${r}/mini.json`, json({ ratio: 0.6 }), "application/json");
}
const PHOTO = await sharp({ create: { width: 900, height: 1200, channels: 3, background: { r: 30, g: 160, b: 90 } } }).jpeg().toBuffer();
await poser(`${ID}/souvenirs/aaaaaaaaaa.jpg`, PHOTO, "image/jpeg");
await poser(`_liens/${createHash("sha256").update(`clikme-mini:${JETON}`).digest("hex")}.json`, json({ id: ID }), "application/json");
await poser(
  `${ID}/carnet.json`,
  json({ version: 1, id: ID, cree: ilYaUneSemaine, prenom: "Kilian", tel: "", ville: "Bordeaux", role: "demon", roles: { demon: { le: ilYaUneSemaine, par: "avis" }, ange: { le: ilYaUneSemaine, par: "ami" } }, figurant: null, commerces: [{ site: "x", nom: "Le café d’Élodie", avis: "x", le: ilYaUneSemaine }], souvenirs: [{ id: "aaaaaaaaaa", le: ilYaUneSemaine, lieu: "Le café d’Élodie", phrase: "Le meilleur cappuccino de la ville", role: "demon" }] }),
  "application/json",
);
const api = async (action, plus = {}) => {
  const r = await fetch(`${BASE}/api/mini`, { method: "POST", headers: { "content-type": "application/json" }, body: json({ jeton: JETON, action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};

const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", acceptDownloads: true });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  const t = (await p.textContent("body")).toLowerCase();
  vrai(l <= 390 && !t.includes("figurine") && !t.includes("exemple"), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/scene-${nom}.png`, fullPage: true });
};
const dessinee = () => p.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });
const ecart = async () => Number(await p.getAttribute("[data-toile]", "data-ecart"));
const pixels = () => p.evaluate(() => document.querySelector("[data-toile]").toDataURL("image/jpeg", 0.5).length + ":" + document.querySelector("[data-toile]").toDataURL("image/jpeg", 0.3).slice(-400));
const idee = async (cle) => {
  await p.click(`[data-idee=${cle}]`);
  await dessinee();
};
const retour = () => p.getByRole("button", { name: "Retour" }).click();

await p.goto(`${BASE}/m/${JETON}`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-rappel]");
vrai((await p.textContent("[data-rappel]")).includes("Il y a une semaine"), "un souvenir ressort tout seul : « Il y a une semaine »");
await vue("1-jouer");
await p.click("[data-c-est-parti]");
await p.waitForSelector("[data-idee]");
vrai((await p.locator("[data-idee]").count()) === 5 && !(await p.locator("[data-idee][data-ferme]").count()), "(16) cinq choses à faire ; il a son Ange et son Démon : tout est ouvert");
await vue("2-que-faire");

// ─── dans la photo ───
await idee("photo");
vrai((await ecart()) >= 0 && (await ecart()) <= 30, `(17) la bulle est juste au-dessus de sa tête (${await ecart()})`);
await vue("3-dans-la-photo");
const avant = await pixels();
const c = await p.locator("[data-toile]").boundingBox();
await p.mouse.move(c.x + 190, c.y + 280);
await p.mouse.down();
await p.mouse.move(c.x + 90, c.y + 330, { steps: 5 });
await p.mouse.up();
vrai((await pixels()) !== avant && (await ecart()) <= 30, "(17) il le glisse : sa bulle le suit");
await p.click("[data-changer]");
vrai(await p.isDisabled("[data-changer-pour=heros]"), "(20) un rôle fermé ne se prend pas");
await p.click("[data-changer-pour=ange]");
await p.waitForFunction(() => document.querySelector("[data-changer] img")?.src.includes("/ange/"));
await dessinee();
vrai(true, "(20) il change de Mini-moi sans quitter sa scène");
await p.setInputFiles("[data-fichier-photo]", { name: "moi.jpg", mimeType: "image/jpeg", buffer: PHOTO });
await p.waitForSelector("[data-ma-photo][aria-pressed=true]");
await dessinee();
vrai(await p.evaluate(() => { const [r, v] = document.querySelector("[data-toile]").getContext("2d").getImageData(20, 700, 1, 1).data; return v > 130 && r < 60; }), "(17) sa photo à lui est derrière");
await p.click("[data-photo=rooftop]");
await p.click("[data-place=bord]");
await dessinee();
vrai((await p.inputValue("[data-dire='0']")) === "Et personne ne m’a invité ?" && (await ecart()) <= 30, "(18) assis sur le bord, avec sa phrase");
await p.fill("[data-dire='0']", "La vue est à moi.");
await vue("4-sur-le-bord");
const [charge] = await Promise.all([p.waitForEvent("download"), p.click("[data-partager]")]);
const image = await sharp(await charge.path()).metadata();
vrai(image.width === 1080 && image.height === 1350, "il partage l'image exacte (1080 × 1350)");
await p.waitForSelector("[data-garde]");
await vue("5-partagee");
let carnet = (await api("etat")).carnet;
const neuf = carnet.souvenirs[0];
vrai(carnet.souvenirs.length === 2 && neuf.phrase === "La vue est à moi." && neuf.role === "ange" && neuf.scene.place === "bord" && (await fetch(neuf.photo)).ok, "elle est dans ses souvenirs");

// ─── les autres idées ───
await p.click("[data-encore]");
for (const [cle, n] of [["pensee", 1], ["question", 1], ["choix", 2], ["dispute", 2]]) {
  await idee(cle);
  vrai((await p.locator("[data-dire]").count()) === n, `${cle} : ${n} phrase(s) à écrire`);
  if (cle === "choix") {
    const [f] = await Promise.all([p.waitForEvent("filechooser"), p.click("[data-photo-choix='1']")]);
    await f.setFiles({ name: "b.jpg", mimeType: "image/jpeg", buffer: PHOTO });
    await p.waitForFunction(() => { const [r, v] = document.querySelector("[data-toile]").getContext("2d").getImageData(1000, 200, 1, 1).data; return v > 130 && r < 60; }, null, { timeout: 10_000 });
  }
  await vue(`6-${cle}`);
  await retour();
}

// ─── rouvrir un souvenir ───
await retour();
await p.click("[data-onglet-mini=moi]");
await p.click(`[data-souvenir='${neuf.id}']`);
await p.waitForSelector("[data-refaire]");
await vue("7-souvenir");
await p.click("[data-refaire]");
await dessinee();
vrai((await p.inputValue("[data-dire='0']")) === "La vue est à moi." && (await p.getAttribute("[data-place=bord]", "aria-pressed")) === "true", "(46) « Refaire la même » : sa phrase, sur le bord");
await retour();
await retour();
await p.click("[data-onglet-mini=moi]");
await p.click("[data-souvenir='aaaaaaaaaa']");
await dessinee();
vrai((await p.textContent("header")).includes("Il y a une semaine") && !(await p.locator("[data-retirer-souvenir]").count()), "(46) son avis, revu une semaine après");
await vue("8-son-avis");
await retour();
await p.click(`[data-souvenir='${neuf.id}']`);
await p.click("[data-retirer-souvenir]");
await p.waitForSelector("[data-nb-souvenirs]");
vrai((await api("etat")).carnet.souvenirs.length === 1, "un souvenir retiré");

// ─── la route ───
const jpeg = `data:image/jpeg;base64,${PHOTO.toString("base64")}`;
const scene = { idee: "photo", place: "photo", textes: ["Salut"], role: "demon", image: jpeg };
vrai((await api("scene", { ...scene, role: "heros" })).statut === 400, "un rôle fermé : refusé");
vrai((await api("scene", { ...scene, image: "data:image/jpeg;base64,AAAA" })).statut === 400, "une fausse image : refusée");
vrai((await api("scene", { ...scene, idee: "autre" })).statut === 400, "une idée inconnue : refusée");
vrai((await api("scene", { ...scene, textes: ["Quel connard"] })).statut === 400, "un gros mot : refusé");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🎬 Le petit ClikMe, lot 2 : tout est bon.");
