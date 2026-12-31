// 👯 LE PETIT CLIKME, LOT MC5 (`docs/univers/mini-clikme.md` § 3.4 et 3.5), contre le faux Supabase (rien ne se fabrique).
//
// Thomas et Aurélia connaissent le même commerce : le lien de l'un en fait des amis. Elle prête son Ange ; il écrit tout ce
// qu'elle dit et lui envoie la surprise. Elle la voit d'abord (lui n'a que l'image cachée), se venge, écrit, retire. Et la
// garde : rien de prêté sans son oui, un inconnu n'ouvre rien, une surprise retirée ou un ami quitté disparaissent partout.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ID_K, ia, kilianPret, mini, poserCarnet, creer, surScene, vrai, versCreer } from "./mini-commun.mjs";

await kilianPret();
const images = async () => (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
const avant = await images();
const le = new Date(Date.now() - 86_400_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [THOMAS, AURELIA, ROSE] = ["essai-mini-toma-0123456789abcdef", "essai-mini-aure-0123456789abcdef", "essai-mini-rose-0123456789abcdef"];
const chez = [{ site: ID_K, nom: "Chez Kilian", avis: "x", le }];
await poserCarnet(THOMAS, { id: "aaaaaaaaaaaa", prenom: "Thomas", ville: "Dax", role: "demon", roles: { demon: { le, par: "avis" } }, commerces: chez }, { demon: costume("demon") });
await poserCarnet(AURELIA, { id: "bbbbbbbbbbbb", prenom: "Aurélia", ville: "Dax", role: "ange", roles: { ange: { le, par: "avis" }, heros: { le, par: "ami" } }, commerces: chez }, { ange: costume("ange"), heros: costume("heros") });
await poserCarnet(ROSE, { id: "cccccccccccc", prenom: "Rose", ville: "Dax", role: "normal", roles: { normal: { le, par: "avis" } }, commerces: chez }, { normal: costume("normal") });
const etat = async (j) => (await mini(j, "etat")).carnet;

const b = await lancer();
const erreurs = [];
const telephone = async (jeton) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", acceptDownloads: true })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  p.on("dialog", (d) => void d.accept());
  await p.addInitScript((j) => localStorage.setItem("clikme-mini", j), jeton);
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(200);
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  const t = (await p.innerText("body")).toLowerCase();
  vrai(l <= p.viewportSize().width && !t.includes("figurine") && !t.includes("exemple"), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/amis-${nom}.png`, fullPage: true });
};
const [t, a] = [await telephone(THOMAS), await telephone(AURELIA)];

// ─── ils deviennent amis ───
const place = (await mini(THOMAS, "places")).carnet.places[0].jeton;
await a.goto(`${BASE}/m/place/${place}`, { waitUntil: "networkidle" });
await a.click("[data-reserver-ma-place]");
await a.waitForSelector("[data-ami=aaaaaaaaaaaa]", { timeout: 20_000 });
vrai((await etat(THOMAS)).amis[0]?.prenom === "Aurélia" && (await etat(THOMAS)).places[0].etat === "libre", "Aurélia connaît déjà Chez Kilian : les voilà amis, la place reste libre");
await vue(a, "1-mes-amis");

// ─── prêter ───
let c = await etat(THOMAS);
vrai(c.amis[0].prets.length === 0 && c.amis[0].fermes.join() === "ange,heros", "rien n'est prêté sans son oui : il voit seulement ce qu'il peut demander");
vrai((await mini(THOMAS, "demander", { ami: "cccccccccccc", role: "normal" })).statut === 404, "Rose n'est pas son amie : non");
await t.goto(`${BASE}/m/${THOMAS}`, { waitUntil: "networkidle" });
await versCreer(t);
await surScene(t);
await t.click("[data-ami=bbbbbbbbbbbb]");
await t.click("[data-voir-lequel=ange]");
await t.click("[data-demander=ange]");
await t.waitForFunction(() => document.body.innerText.includes("Demandé !"));
await vue(t, "2-demander");
await a.goto(`${BASE}/m/${AURELIA}`, { waitUntil: "networkidle" });
await a.waitForSelector("[data-pastille]");
await a.click("[data-onglet-mini=messages]");
await a.click("[data-fil=aaaaaaaaaaaa]");
await a.click("[data-dire-oui]");
await a.waitForFunction(() => document.body.innerText.includes("Tu le prêtes"));
await vue(a, "3-la-demande");
await a.goto(`${BASE}/m/${AURELIA}`, { waitUntil: "networkidle" });
await a.click("[data-onglet-mini=moi]");
await a.click("[data-mon-compte]");
await a.click("[data-preter-les-miens]");
vrai((await a.getAttribute("[data-preter=ange]", "aria-checked")) === "true" && (await a.getAttribute("[data-preter=heros]", "aria-checked")) === "false", "(41) son Ange est prêté, pas son Héros");
await vue(a, "4-preter");

// ─── la surprise ───
await t.goto(`${BASE}/m/${THOMAS}`, { waitUntil: "networkidle" });
await versCreer(t);
await creer(t, "photo");
await t.click("[data-avec-un-ami]");
await t.click("[data-avec=bbbbbbbbbbbb]");
await t.waitForSelector("[data-dire='1']");
await t.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });
await t.fill("[data-dire='1']", "Thomas danse mieux que moi.");
vrai(await t.isDisabled("[data-partager]"), "il prête le sien aussi, sinon elle ne peut pas se venger");
await t.click("[data-preter-aussi]");
await t.waitForSelector("[data-partager]:not([disabled])");
const ecart = Number(await t.getAttribute("[data-toile]", "data-ecart"));
vrai(ecart >= 0 && ecart < 40, `à deux, la bulle est juste au-dessus de sa tête (${ecart})`);
await vue(t, "5-a-deux");
await t.click("[data-partager]");
await t.waitForSelector("[data-surprise-partie]", { timeout: 20_000 });
await vue(t, "7-partie");
const lien = decodeURIComponent(await t.getAttribute("[data-prevenir]", "href")).match(/\/m\/surprise\/([\w-]{32})/)[1];
let r = await mini(THOMAS, "voir-surprise", { surprise: lien });
vrai(r.vue.visible === false && r.vue.image.includes("-flou"), "tant qu'elle ne l'a pas vue, Thomas n'a que l'image cachée");
vrai((await mini(ROSE, "voir-surprise", { surprise: lien })).statut === 410, "le lien ouvert par une autre : rien");
const html = await (await fetch(`${BASE}/m/surprise/${lien}`, { headers: { "user-agent": "WhatsApp/2.23.20" } })).text();
// (les scripts à part : en développement, Next y écrit tout ce que le serveur a lu)
vrai(html.includes("Thomas te fait parler") && /og:image" content="[^"]*\/api\/mini\/apercu\?s=/.test(html) && !html.replace(/<script[\s\S]*?<\/script>/g, "").includes("danse mieux"), "dans WhatsApp : l'image cachée, jamais les mots");
await a.goto(`${BASE}/m/${AURELIA}`, { waitUntil: "networkidle" });
vrai((await a.innerText("[data-fil=aaaaaaaaaaaa]")).includes("Thomas te fait parler"), "dans Messages : « Thomas te fait parler »");
await vue(a, "8-une-surprise-pour-toi");
await a.goto(`${BASE}/m/surprise/${lien}`, { waitUntil: "networkidle" });
await a.waitForSelector("[data-surprise=visible]", { timeout: 20_000 });
vrai((await a.textContent("h1")) === "Regarde ce que Thomas te fait dire", "(38) elle la découvre en premier");
await vue(a, "9-la-surprise");
c = await etat(THOMAS);
vrai(c.amis[0].vue === lien && c.souvenirs[0]?.avec?.join() === "Aurélia" && (await etat(AURELIA)).souvenirs[0]?.avec?.join() === "Thomas", "vue : un souvenir pour chacun, et Thomas le sait");
await t.goto(`${BASE}/m/${THOMAS}`, { waitUntil: "networkidle" });
await t.click("[data-fil=bbbbbbbbbbbb]");
await t.waitForSelector("[data-partager-partout]", { timeout: 20_000 });
await vue(t, "10-elle-a-vu");

// ─── se venger, écrire ───
await a.click("[data-me-venger]");
await a.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });
await a.click("[data-partager]");
await a.waitForSelector("[data-conversation] [data-carte-surprise=cachee]", { timeout: 20_000 });
vrai((await etat(THOMAS)).amis[0].surprise, "elle s'est vengée");
await a.goto(`${BASE}/m/${AURELIA}`, { waitUntil: "networkidle" });
await a.click("[data-onglet-mini=messages]");
await a.click("[data-fil=aaaaaaaaaaaa]");
await a.fill("[data-mot]", "Tu vas voir, toi !");
await a.click("[data-envoyer-mot]");
await a.waitForSelector(".pm-mot.moi");
vrai((await a.locator("[data-carte-surprise=visible]").count()) === 1 && (await a.locator("[data-carte-surprise=cachee]").count()) === 1, "(43) la conversation : celle qu'elle a vue, et la sienne, pas encore vue");
await vue(a, "11-conversation");
vrai((await mini(AURELIA, "mot", { ami: "aaaaaaaaaaaa", texte: "connard" })).statut === 400, "un gros mot : non");
await a.goto(`${BASE}/m/${AURELIA}`, { waitUntil: "networkidle" });
await a.click("[data-onglet-mini=messages]");
await a.waitForSelector("[data-fil]");
await vue(a, "12-messages");

// ─── une scène à lui, chez un ami de Messages ───
for (const [largeur, bouton] of [[390, "[data-autre-appli]"], [1264, "[data-par-whatsapp]"]]) {
  await t.setViewportSize({ width: largeur, height: 830 });
  await t.goto(`${BASE}/m/${THOMAS}`, { waitUntil: "networkidle" });
  await t.evaluate(() => {
    navigator.canShare = () => true;
  });
  await versCreer(t);
  await creer(t, "photo");
  await t.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });
  await t.click("[data-partager]");
  await t.waitForSelector("[data-envoyer-chez=bbbbbbbbbbbb]", { timeout: 20_000 });
  vrai(await t.locator(bouton).count(), `${largeur} px : ses amis de Messages, et WhatsApp`);
  await t.click("[data-envoyer-chez=bbbbbbbbbbbb]");
  await t.waitForTimeout(300);
  await t.screenshot({ path: `${D}/amis-13-envoyer-${largeur}.png` });
  await t.click("[data-envoyer-aux='1']");
  await t.waitForSelector("[data-conversation] [data-carte-scene]", { timeout: 20_000 });
  vrai(true, `${largeur} px : envoyée, et la conversation s'ouvre`);
  // (elle part aussi hors de ses conversations)
  await t.locator("[data-carte-scene] [data-partager-ailleurs]").last().click();
  await t.waitForSelector("[data-choix-partage]");
  vrai((await t.locator(bouton).count()) === 1 && !(await t.locator("[data-envoyer-chez]").count()) && Boolean(await t.locator("[data-mes-reseaux]").count()) === largeur > 900, `${largeur} px : la même, partagée ailleurs`);
  await t.waitForTimeout(300);
  await t.screenshot({ path: `${D}/amis-13b-ailleurs-${largeur}.png` });
  if (largeur > 900) {
    await t.context().route("https://www.instagram.com/**", (x) => x.fulfill({ body: "Instagram" }));
    await t.click("[data-mes-reseaux]");
    const [charge, page] = await Promise.all([t.waitForEvent("download"), t.context().waitForEvent("page"), t.click("[data-reseau=instagram]")]);
    vrai(charge.suggestedFilename() === "mon-mini-moi.jpg", "Instagram : l'image s'enregistre, son site s'ouvre");
    await page.close();
  }
  await t.click("[data-fermer-partage]");
}

// ─── « Créer » depuis leur conversation : pour elle, un seul bouton ───
const vengeance = (await etat(THOMAS)).amis[0].surprise;
for (const x of [THOMAS, AURELIA]) await mini(x, "voir-surprise", { surprise: vengeance });
await mini(AURELIA, "fil", { ami: "aaaaaaaaaaaa" });
for (const [l, h] of [[390, 844], [360, 640], [1264, 830]]) {
  await t.setViewportSize({ width: l, height: h });
  await t.goto(`${BASE}/m/${THOMAS}`, { waitUntil: "networkidle" });
  await t.click("[data-fil=bbbbbbbbbbbb]");
  await t.waitForSelector("[data-creer-pour]");
  await t.waitForTimeout(400);
  await vue(t, `15-conversation-${l}`);
  await t.click("[data-creer-pour]");
  await t.waitForSelector("[data-pour=bbbbbbbbbbbb]");
  vrai((await t.innerText("[data-pour]")) === "Pour Aurélia" && (await t.locator(".pm-nav:visible").count()) === (l > 900 ? 1 : 0) && (await t.locator("[data-fil]:visible").count()) === (l > 900 ? 1 : 0), `${l} px : « Pour Aurélia » ; la liste et le menu restent là sur un ordinateur`);
  await t.waitForTimeout(500);
  await vue(t, `16-pour-elle-${l}`);
  await creer(t, "pensee");
  await t.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });
  await t.waitForTimeout(400);
  vrai((await t.innerText("[data-partager]")).trim() === "Envoyer à Aurélia", "un gros bouton : « Envoyer à Aurélia »");
  await vue(t, `17-l-envoyer-${l}`);
  if (l === 390) {
    await t.click("[data-partager-ailleurs]");
    await t.waitForSelector("[data-choix-partage]");
    vrai(!(await t.locator("[data-envoyer-chez]").count()) && (await t.locator("[data-enregistrer]").count()) === 1, "le petit rond : ailleurs que dans leur conversation");
    await t.click("[data-fermer-partage]");
    await t.waitForSelector("[data-garde]");
    const combien = (await etat(THOMAS)).souvenirs.length;
    await t.click("[data-partager]");
    await t.waitForSelector("[data-conversation]", { timeout: 20_000 });
    await t.waitForFunction(() => document.querySelectorAll("[data-carte-scene]").length === 3);
    vrai((await etat(THOMAS)).souvenirs.length === combien, "partie d'un toucher ; un seul souvenir, même partagée deux fois");
  } else {
    await t.click(".pm-cr [aria-label=Retour]");
    await t.click(".pm-cr [aria-label=Retour]");
    await t.waitForSelector("[data-conversation=bbbbbbbbbbbb]");
    vrai(true, `${l} px : la flèche ramène à leur conversation`);
  }
}
await t.setViewportSize({ width: 390, height: 844 });
await a.goto(`${BASE}/m/${AURELIA}`, { waitUntil: "networkidle" });
vrai((await a.innerText("[data-pastille]")) !== "", "elle a une pastille");
await a.click("[data-onglet-mini=messages]");
await a.waitForSelector("[data-fil]");
vrai((await a.innerText("[data-fil=aaaaaaaaaaaa]")).includes("T’a envoyé une scène"), "dans Messages : « T'a envoyé une scène »");
await a.click("[data-fil=aaaaaaaaaaaa]");
await a.waitForFunction(() => [...document.querySelectorAll("[data-carte-scene] img")].filter((i) => i.naturalWidth > 200).length === 3);
await vue(a, "14-la-scene-recue");
// (elle prête son Ange : elle est déjà dans la photo, et la surprise l'attend dans leur conversation)
await t.setViewportSize({ width: 390, height: 844 });
await t.click("[data-creer-pour]");
await creer(t, "photo");
await t.waitForSelector("[data-dire='1']");
await t.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });
await vue(t, "18-avec-elle");
vrai((await t.innerText("[data-partager]")).trim() === "Envoyer à Aurélia", "avec elle dans la photo : le même bouton");
await t.click("[data-partager]");
await t.waitForSelector("[data-conversation] [data-carte-surprise=cachee]", { timeout: 20_000 });
vrai((await mini(ROSE, "envoyer-scene", { ami: "aaaaaaaaaaaa", image: "data:image/jpeg;base64,AAAA" })).statut === 410, "pas son ami : rien ne part");
vrai((await mini(THOMAS, "envoyer-scene", { ami: "bbbbbbbbbbbb", image: "data:image/jpeg;base64,AAAA" })).statut === 400, "pas une image : rien ne part");

// ─── retirer, quitter ───
await mini(AURELIA, "retirer-surprise", { surprise: vengeance });
await a.goto(`${BASE}/m/surprise/${lien}`, { waitUntil: "networkidle" });
await a.click("[data-retirer-surprise]");
await a.waitForSelector("[data-fil]", { timeout: 20_000 });
vrai(!(await etat(THOMAS)).souvenirs.some((x) => x.avec?.length) && (await etat(AURELIA)).souvenirs.length === 0 && (await mini(THOMAS, "voir-surprise", { surprise: lien })).statut === 410, "retirée : disparue partout, des souvenirs de Thomas aussi");
vrai((await fetch(`${BASE}/api/mini/apercu?s=${lien}`)).status === 404, "son aperçu aussi");
await mini(AURELIA, "preter", { role: "ange", oui: false });
r = await mini(THOMAS, "surprise", { place: "bord", textes: ["a", "b"], role: "demon", amis: [{ id: "bbbbbbbbbbbb", role: "ange" }], image: "data:image/jpeg;base64,AAAA" });
vrai(r.statut === 409, "elle ne le prête plus : plus de surprise avec");
await mini(THOMAS, "effacer");
c = await etat(AURELIA);
vrai(c.amis.length === 0 && c.souvenirs.length === 0, "🗑️ Thomas efface tout : il n'est plus chez Aurélia, leurs surprises non plus");
const reste = await fetch(`${FAUX}/storage/v1/object/list/figurines-clients`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefix: "mini/_fils", limit: 100 }) }).then((x) => x.json());
const surprises = await fetch(`${FAUX}/storage/v1/object/list/figurines-clients`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefix: "mini/_surprises", limit: 100 }) }).then((x) => x.json());
vrai(reste.length === 0 && surprises.length === 0, "plus aucun message ni aucune image rangés");
vrai((await images()) === avant, "rien ne s'est fabriqué : 0 €");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("👯 Le petit ClikMe, lot 5 : tout est bon.");
