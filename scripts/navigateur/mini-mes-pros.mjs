// 🍽️ « MES PROS » (`docs/univers/mes-pros.md`), contre le faux Supabase (aucune image fabriquée).
//
// Kilian pose son menu du jour (deux photos, des prix), choisit ses clients, l'envoie ; Élodie le reçoit dans Messages, lève la cloche,
// prend une heure ; Kilian la voit arriver. Et la garde : personne sans son oui, personne ne voit les autres, complet, deux menus par jour.
import fs from "node:fs";
import sharp from "sharp";
import { BASE, D, F, lancer } from "./commun.mjs";
import { ID_K, K, SELFIE, ia, kilianPret, mini, poser, poserCarnet, pro, vrai } from "./mini-commun.mjs";

await kilianPret();
await pro("reglages", { metier: "Restaurant" });
const images = async () => (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
const FAUX = F.replace("/rest/v1", "");
const il = (jours) => new Date(Date.now() - jours * 86_400_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const jeton = (n) => `essai-mini-${n}-0123456789abcdef`;
const poserAvis = (a) => fetch(`${FAUX}/storage/v1/object/figurines-clients/serie-pro/${ID_K}/avis/c/${a.id}.json`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cle: "x", note: 5, texte: "Super", mini: "pret", compliments: [], ...a }) });
const oui = { contact: { email: "a@essai.invalid", tel: "", cadeaux: true, le: il(2) } };
/** nom, carnet, prénom, rôle, avis, ce que dit l'avis */
const gens = [
  ["elod", "aaaaaaaaaaaa", "Élodie", "normal", "avisaaaaa1", { cree: il(2), ...oui }],
  ["toma", "bbbbbbbbbbbb", "Thomas", "demon", "avisbbbbb1", { cree: il(200), ...oui }],
  ["rose", "cccccccccccc", "Rose", "ange", "aviscccccc", { cree: il(5) }],
  ["stop", "dddddddddddd", "Jean", "heros", "avisdddddd", { cree: il(5), ...oui, stop: il(1) }],
];
for (const [n, id, prenom, role, avis, plus] of gens) {
  await poserCarnet(jeton(n), { id, prenom, ville: "Dax", role, roles: { [role]: { le: il(2), par: "avis" } }, commerces: [{ site: ID_K, nom: "Chez Kilian", avis, le: plus.cree }] }, { [role]: costume(role) });
  await poserAvis({ id: avis, carnet: id, prenom, ...plus });
}
const [ELODIE, THOMAS, ROSE, JEAN] = gens.map(([n]) => jeton(n));
const SEULE = jeton("seul");
await poserCarnet(SEULE, { id: "eeeeeeeeeeee", prenom: "Nora", ville: "Dax", role: "normal", roles: { normal: { le: il(2), par: "achat" } } }, { normal: costume("normal") });
const avant = await images();
// Pour regarder les écrans comme chez un vrai pro (`ESSAI_PHOTOS_PLAT` : le dossier des photos de la maquette) : son vrai Mini-moi.
const MAQUETTE = process.env.ESSAI_PHOTOS_PLAT;
if (MAQUETTE) {
  const patron = (await pro("etat")).serie.personnages.find((p) => p.role === "patron").id;
  await poser(`../serie-pro/${ID_K}/p/${patron}/assis.webp`, fs.readFileSync(`${MAQUETTE}/kilian.webp`), "image/webp");
}

// ─── qui peut écrire à qui ───
let m = (await pro("tables")).mesTables;
vrai(m.clients.map((c) => c.prenom).join() === "Élodie,Thomas", "le pro ne voit que ceux qui lui ont dit oui (pas Rose, ni Jean qui a dit stop)");
vrai(m.clients[0].groupes.join() === "nouveaux" && m.clients[1].groupes.join() === "perdus" && m.pro, "ses groupes viennent des vraies visites, et son Mini-moi est là");
const quand = { jour: new Date(Date.now() + 86_400_000).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" }), service: "midi" };
const envoyer = (plus) => pro("table-envoyer", { plat: SELFIE, plats: [{ nom: "Magret", prix: "19" }], quand, clients: ["aaaaaaaaaaaa"], ...plus });
vrai((await envoyer({ clients: ["cccccccccccc", "dddddddddddd", "eeeeeeeeeeee"] })).statut === 400, "à Rose, à Jean, à une inconnue : refusé");
vrai((await envoyer({ plat: "" })).statut === 400 && (await envoyer({ quand: { jour: "2020-01-01", service: "midi" } })).statut === 409, "sans photo, ou pour hier : refusé");

const b = await lancer();
const erreurs = [];
const ouvrir = async (taille = { width: 390, height: 844 }) => {
  const p = await (await b.newContext({ viewport: taille, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(300);
  const [l, ici] = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  vrai(l <= ici && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/mes-pros-${nom}.png` });
};

// ─── le pro prépare et envoie ───
const photo = async (l, h, c) => ({ name: "p.jpg", mimeType: "image/jpeg", buffer: await sharp({ create: { width: l, height: h, channels: 3, background: c } }).jpeg().toBuffer() });
const k = await ouvrir();
await k.goto(`${BASE}/autour-de-moi/assistante/serie?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
await k.click("[data-creer]");
await k.click("[data-creer-menu]");
await k.waitForSelector("[data-photo-du-plat-du-jour]", { state: "attached" });
await vue(k, "1-prepare-vide");
vrai(await k.locator("[data-voir-mes-stories]").isDisabled(), "sans la photo du plat, on ne va pas plus loin");
await k.setInputFiles("[data-photo-du-plat-du-jour]", MAQUETTE ? `${MAQUETTE}/magret.jpg` : await photo(1200, 900, "#a0522d"));
await k.setInputFiles("[data-photo-du-menu]", MAQUETTE ? `${MAQUETTE}/menu.jpg` : await photo(900, 1200, "#f4ead2"));
await k.waitForSelector("[data-photo-du-plat]");
await k.fill("[data-nom-du-plat='0']", "Magret grillé");
await k.fill("[data-prix-du-plat='0']", "19");
await k.click("[data-un-plat-de-plus]");
await k.fill("[data-nom-du-plat='1']", "Burger maison");
await k.fill("[data-prix-du-plat='1']", "14,50");
await k.locator("[data-quand]").last().click();
vrai((await k.inputValue("[data-prix-du-plat='1']")) === "14,50\u00a0€", "« 14,50 » devient « 14,50 € »");
await vue(k, "2-prepare");
// (ses stories : `mini-plat-en-story.mjs`)
await k.click("[data-voir-mes-stories]");
await k.click("[data-choisir-mes-clients]");
await vue(k, "3-a-qui");
await k.click("[data-groupe=tous]");
await k.click("[data-client=bbbbbbbbbbbb]");
vrai(/à 1 client$/.test(await k.innerText("[data-envoyer-le-menu]")), "un groupe d'un toucher, puis on décoche un visage");
await k.click("[data-groupe=tous]");
await k.click("[data-envoyer-le-menu]");
await k.waitForSelector("[data-qui-vient='0']");
await vue(k, "4-envoye");

// ─── elle le reçoit ───
const e = await ouvrir();
await e.goto(`${BASE}/m/${ELODIE}#messages`, { waitUntil: "networkidle" });
await e.waitForSelector("[data-mes-pros]");
vrai((await e.innerText("[data-pastille]")) === "1", "la pastille du menu compte le pro");
await e.click("[data-mes-pros]");
await e.waitForSelector("[data-menu-recu][data-neuf]");
await vue(e, "5-mes-pros");
await e.click("[data-menu-recu]");
await e.waitForSelector("[data-lever-la-cloche]");
await vue(e, "6-la-cloche");
await e.click("[data-lever-la-cloche]");
await e.waitForSelector("[data-heure]");
vrai(/Magret grillé[\s\S]*19\s€/.test(await e.innerText("[data-la-carte]")), "les plats et leurs prix");
await vue(e, "7-le-plat");
await e.click("[data-lire-le-menu]");
await e.click("[data-menu-en-grand]");
await e.click("[data-heure='12:30']");
await e.waitForSelector("[data-ma-table]");
await e.waitForFunction(() => /garde une table/.test(document.querySelector("[data-dit]")?.textContent ?? ""));
await vue(e, "8-ma-table");
await e.click("[data-retour-des-pros]");
vrai(/Ta table à 12\sh\s30/.test(await e.innerText("[data-menu-recu]")) && !(await e.locator("[data-menu-recu][data-neuf]").count()), "sa carte dit son heure");
await vue(e, "9-carte-lue");

// ─── il la voit arriver ; personne d'autre ne la voit ───
await k.waitForSelector("[data-qui-vient='1']", { timeout: 15_000 });
vrai(/Élodie/.test(await k.innerText("[data-qui-vient]")) && /2 envoyés, 1 cloche levée/.test(await k.innerText("[data-ouverts]")), "Kilian : Élodie vient à 12 h 30");
await vue(k, "10-elle-vient");
let t = (await mini(THOMAS, "pros")).mesPros;
vrai(t.tables.length === 1 && !/lodie|aaaaaaaaaaaa/.test(JSON.stringify(t)), "Thomas a le menu, et rien ne lui dit qui d'autre vient");
const { id } = t.tables[0];
vrai((await mini(ROSE, "pro-heure", { table: id, heure: "12:00" })).statut === 410 && (await mini(SEULE, "pro-vu", { table: id })).statut === 410, "qui ne l'a pas reçu n'y répond pas");
vrai((await mini(THOMAS, "pro-heure", { table: id, heure: "15:00" })).statut === 400, "une heure qui n'existe pas : refusée");
await k.click("[data-complet]");
await k.waitForFunction(() => document.querySelector("[data-complet]")?.textContent === "Rouvrir");
vrai((await mini(THOMAS, "pro-heure", { table: id, heure: "12:00" })).statut === 409, "complet : on ne prend plus d'heure");
vrai((await mini(ELODIE, "pro-heure", { table: id, heure: "" })).mesPros.tables[0].heure === "", "elle peut toujours annuler");

// ─── qui peut m'écrire ───
const r = await ouvrir({ width: 360, height: 640 });
await r.goto(`${BASE}/m/${ROSE}#messages`, { waitUntil: "networkidle" });
await r.click("[data-mes-pros]");
await r.click("[data-peut-m-ecrire]");
await r.waitForSelector("[data-rien-des-pros]");
await vue(r, "11-elle-dit-oui");
vrai((await pro("tables")).mesTables.clients.some((c) => c.prenom === "Rose"), "Rose a dit oui : il peut lui écrire");
await e.click("[data-qui-peut-m-ecrire]");
await vue(e, "12-qui-peut");
await e.click("[data-peut-m-ecrire]");
await e.waitForFunction(() => !document.querySelector("[data-menu-recu]"));
vrai(!(await pro("tables")).mesTables.clients.some((c) => c.prenom === "Élodie"), "Élodie a dit non : plus rien, et il ne la voit plus");

// ─── le petit écran, l'ordinateur ───
await envoyer({ clients: ["cccccccccccc"], menu: SELFIE, plats: ["Magret grillé au miel", "Burger maison", "Lasagnes", "Axoa de veau"].map((nom) => ({ nom, prix: "19" })) });
vrai((await envoyer({ clients: ["cccccccccccc"] })).statut === 429, "deux menus par jour, pas plus");
const rid = (await mini(ROSE, "pros")).mesPros.tables[0].id;
for (const [nom, p] of [["petit", r], ["ordinateur", await ouvrir({ width: 1280, height: 860 })]]) {
  await p.goto("about:blank");
  await p.goto(`${BASE}/m/${ROSE}#pro-${rid}`, { waitUntil: "networkidle" });
  if (nom === "petit") {
    await p.click("[data-lever-la-cloche]");
  }
  await p.waitForSelector("[data-heure]");
  const [pieds, haut, fin, bas] = await p.evaluate(() => {
    const [q, l, f] = [".tb-qui.client", ".tb-ligne", ".tb-pied"].map((x) => [...document.querySelectorAll(x)].map((e) => e.getBoundingClientRect()));
    return [q[0].bottom, l[0].top, l.at(-1).bottom, f[0].top];
  });
  vrai(pieds <= haut + 2 && fin <= bas + 1, `${nom} : quatre plats, rien ne se chevauche (${[pieds, haut, fin, bas].map(Math.round)})`);
  await vue(p, `13-${nom}`);
  if (nom === "ordinateur") {
    const libres = await p.evaluate(() => [".pm-cote-liste h1", ".pm-nav [data-onglet-mini=messages]"].every((x) => {
      const e = document.querySelector(x);
      const c = e.getBoundingClientRect();
      return e.contains(document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2));
    }));
    await p.click(".pm-nav [data-onglet-mini=messages]");
    await p.waitForSelector(".pm-cote-liste.ici");
    vrai(libres && !(await p.locator(".tb").count()), "ordinateur : la liste et le menu restent à gauche du menu du jour, et on en sort");
  }
}
const s = await ouvrir();
await s.goto(`${BASE}/m/${SEULE}#messages`, { waitUntil: "networkidle" });
vrai(!(await s.locator("[data-mes-pros]").count()), "sans pro, Messages reste comme avant");
await pro("reglages", { metier: "Fleuriste" });
await k.goto(`${BASE}/autour-de-moi/assistante/serie?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
await k.click("[data-creer]");
vrai(!(await k.locator("[data-creer-menu]").count()), "la cloche n'est que pour les métiers où l'on mange");
await mini(THOMAS, "effacer");
vrai(!(await pro("tables")).mesTables.clients.some((c) => c.prenom === "Thomas"), "tout effacé : il ne le voit plus");
vrai((await images()) === avant, "aucune image fabriquée");
vrai(erreurs.length === 0, `aucune erreur (${erreurs.join(" | ")})`);
void JEAN;
await b.close();
console.log("🍽️ Mes pros : tout est bon.");
