// ⏰ « MES PROS », LES HEURES LIBRES (`docs/univers/mes-pros.md` § 7), contre le faux Supabase (aucune image fabriquée).
//
// Kilian, hypnothérapeute, touche ses heures libres et les envoie ; Élodie en prend une, elle est barrée chez Thomas sans dire par qui.
// Et la garde : une heure, une personne, même demandée deux fois à la même seconde ; prise au téléphone ; rendue ; tout effacé.
import sharp from "sharp";
import fs from "node:fs";
import { BASE, D, F, lancer } from "./commun.mjs";
import { FAUX, ID_K, K, ia, kilianPret, mini, poser, poserCarnet, pro, vrai } from "./mini-commun.mjs";

await kilianPret();
await pro("reglages", { metier: "Hypnothérapeute" });
const images = async () => (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
const le = new Date(Date.now() - 5 * 86_400_000).toISOString();
const jeton = (n) => `essai-mini-${n}-0123456789abcdef`;
const gens = [
  ["elod", "aaaaaaaaaaaa", "Élodie", "normal"],
  ["toma", "bbbbbbbbbbbb", "Thomas", "demon"],
];
for (const [n, id, prenom, role] of gens) {
  const avis = `avis${id.slice(0, 6)}`;
  await poserCarnet(jeton(n), { id, prenom, ville: "Dax", role, roles: { [role]: { le, par: "avis" } }, commerces: [{ site: ID_K, nom: "Chez Kilian", avis, le }] }, { [role]: fs.readFileSync(`public/mini/costumes/${role}.webp`) });
  await fetch(`${FAUX}/storage/v1/object/figurines-clients/serie-pro/${ID_K}/avis/c/${avis}.json`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cle: "x", note: 5, texte: "Super", mini: "pret", compliments: [], id: avis, carnet: id, prenom, cree: le, contact: { email: "a@essai.invalid", tel: "", cadeaux: true, le } }) });
}
const [ELODIE, THOMAS] = gens.map(([n]) => jeton(n));
const avant = await images();
// Pour regarder les écrans comme chez un vrai pro (`ESSAI_PHOTOS_PLAT` : le dossier des photos de la maquette) : son vrai Mini-moi.
if (process.env.ESSAI_PHOTOS_PLAT) {
  const patron = (await pro("etat")).serie.personnages.find((p) => p.role === "patron").id;
  await poser(`../serie-pro/${ID_K}/p/${patron}/assis.webp`, fs.readFileSync(`${process.env.ESSAI_PHOTOS_PLAT}/kilian.webp`), "image/webp");
}

// ─── ce qui ne passe pas ───
const jourDans = (n) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const envoyer = (quand) => pro("table-envoyer", { quand, clients: ["aaaaaaaaaaaa", "bbbbbbbbbbbb"] });
vrai((await envoyer({ jour: jourDans(1), heures: [] })).statut === 400 && (await envoyer({ jour: jourDans(1), heures: ["25:00", "../x"] })).statut === 400 && (await envoyer({ jour: jourDans(-1), heures: ["14:00"] })).statut === 400 && (await envoyer({ jour: jourDans(1), heures: ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"] })).statut === 400, "sans heure, une heure qui n'existe pas, hier, ou plus de six : refusé");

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
  const [l, ici, pieds, haut, fin, bas] = await p.evaluate(() => {
    const [q, c, f] = [".tb-qui.pro", ".tb-carte", ".tb-pied"].map((x) => document.querySelector(x)?.getBoundingClientRect());
    const dedans = [...document.querySelectorAll(".tb-carte > *")].map((e) => e.getBoundingClientRect());
    return [document.documentElement.scrollWidth, window.innerWidth, c ? q.bottom : 0, c ? dedans[0].top : 0, c ? dedans.at(-1).bottom : 0, c ? f.top : 0].map(Math.round);
  });
  vrai(l <= ici && pieds <= haut + 2 && fin <= bas + 1 && !/figurine|exemple|menu/i.test(await p.innerText(".tb, body")), `${nom} : rien ne déborde ni ne se chevauche (${[pieds, haut, fin, bas]})`);
  await p.screenshot({ path: `${D}/mes-heures-${nom}.png` });
};
const chezKilian = async (p) => {
  await p.goto(`${BASE}/autour-de-moi/assistante/serie?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
  await p.click("[data-creer]");
  vrai(!(await p.locator("[data-creer-menu]").count()), "pas de cloche pour un hypnothérapeute");
  await p.click("[data-creer-heures]");
};

// ─── le pro touche ses heures ───
const petit = await ouvrir({ width: 360, height: 600 });
await chezKilian(petit);
await petit.click("[data-mon-heure='14:00']");
await vue(petit, "0-petit-prepare");
const k = await ouvrir();
await chezKilian(k);
await k.waitForSelector("[data-mon-heure]");
vrai(await k.locator("[data-choisir-mes-clients]").isDisabled(), "sans heure, on ne va pas plus loin");
for (const h of ["10:00", "14:00", "17:00"]) await k.click(`[data-mon-heure='${h}']`);
await k.fill("[data-autre-heure]", "18:30");
await k.locator("[data-autre-heure]").blur();
await k.waitForSelector("[data-mon-heure='18:30'][aria-pressed=true]");
await k.click("[data-mon-heure='10:00']");
vrai((await k.getAttribute("[data-reveil]", "data-reveil")) === "18:30", "le réveil se règle sur l'heure touchée");
await vue(k, "1-prepare");
await k.click("[data-choisir-mes-clients]");
await k.click("[data-groupe=tous]");
await k.click("[data-envoyer-le-menu]");
await k.waitForSelector("[data-heure-envoyee]");
vrai((await k.locator("[data-heure-envoyee]").allInnerTexts()).map((x) => x.replace(/\s+/g, " ")).join() === "14 h libre,17 h libre,18 h 30 libre", "ses trois heures sont parties, libres");
await vue(k, "2-envoye");

// ─── elle en prend une ───
const e = await ouvrir();
await e.goto(`${BASE}/m/${ELODIE}#messages`, { waitUntil: "networkidle" });
await e.click("[data-mes-pros]");
await e.waitForSelector("[data-menu-recu][data-neuf]");
await e.waitForTimeout(300);
await e.screenshot({ path: `${D}/mes-heures-3-mes-pros.png` });
await e.click("[data-menu-recu]");
await e.waitForSelector("[data-heure='17:00']");
await e.click("[data-heure='17:00']");
vrai((await e.getAttribute("[data-reveil]", "data-reveil")) === "17:00" && /Je prends 17\sh/.test(await e.innerText("[data-je-prends]")), "elle touche 17 h : le réveil tourne, rien n'est encore pris");
await vue(e, "4-elle-choisit");
await e.click("[data-je-prends]");
await e.waitForSelector("[data-mon-rendez-vous='17:00']");
await vue(e, "5-elle-a-pris");
await k.waitForSelector("[data-heure-envoyee='17:00'].pris", { timeout: 15_000 });
vrai(/Élodie/.test(await k.innerText("[data-heure-envoyee='17:00']")), "Kilian voit Élodie à 17 h");
await vue(k, "6-il-la-voit");

// ─── une heure, une personne ───
const lui = async () => (await mini(THOMAS, "pros")).mesPros.tables[0];
const { id, prises, heure } = await lui();
vrai(prises.join() === "17:00" && heure === "" && !/lodie|aaaaaaaaaaaa/.test(JSON.stringify(await lui())), "chez Thomas, 17 h est prise, sans dire par qui");
const t = await ouvrir({ width: 360, height: 600 });
await t.goto(`${BASE}/m/${THOMAS}#pro-${id}`, { waitUntil: "networkidle" });
await t.waitForSelector("[data-heure='17:00']:disabled");
await vue(t, "7-barree-petit");
const refus = await mini(THOMAS, "pro-heure", { table: id, heure: "17:00" });
vrai(refus.statut === 409 && refus.mesPros.tables[0].prises.includes("17:00"), "17 h, déjà prise : refusée, et il voit laquelle");
await mini(ELODIE, "pro-heure", { table: id, heure: "" });
vrai((await lui()).prises.length === 0, "elle annule : 17 h est de nouveau libre");
const course = await Promise.all([mini(ELODIE, "pro-heure", { table: id, heure: "14:00" }), mini(THOMAS, "pro-heure", { table: id, heure: "14:00" })]);
vrai(course.map((x) => x.statut).sort().join() === "200,409", "tous les deux à la même seconde : un seul l'a");
const [gagnant, perdant] = course[0].statut === 200 ? [ELODIE, THOMAS] : [THOMAS, ELODIE];
await mini(gagnant, "pro-heure", { table: id, heure: "18:30" });
vrai((await mini(perdant, "pros")).mesPros.tables[0].prises.join() === "18:30", "il change d'heure : l'ancienne est rendue");

// ─── prise au téléphone ───
await k.click("[data-heure-envoyee='17:00']");
await k.waitForSelector("[data-heure-envoyee='17:00'].fermee");
vrai((await mini(perdant, "pro-heure", { table: id, heure: "17:00" })).statut === 409, "fermée par le pro : personne ne la prend");
vrai((await pro("table-heure", { id, heure: "18:30", oui: true })).statut === 409 && (await pro("table-heure", { id, heure: "18:30", oui: false })).statut === 200 && (await mini(perdant, "pros")).mesPros.tables[0].prises.includes("18:30"), "l'heure d'un client reste à son client");
await vue(k, "8-fermee");
await mini(gagnant, "effacer");
vrai(!(await mini(perdant, "pros")).mesPros.tables[0].prises.includes("18:30"), "tout effacé : son heure est rendue");

const o = await ouvrir({ width: 1280, height: 860 });
const reste = perdant;
await o.goto(`${BASE}/m/${reste}#pro-${id}`, { waitUntil: "networkidle" });
await o.waitForSelector("[data-heure='14:00']");
await vue(o, "9-ordinateur");
// ─── 🍽️ le propriétaire de ClikMe : la carte des restaurants en plus (ses stories, rien pour ses clients) ───
const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await fetch(`${F}/admins`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ user_id: ADMIN }]) });
await pro("email", { email: "autre@essai.invalid" });
vrai(!(await pro("etat")).serie.menuAussi, "un autre hypnothérapeute, avec son adresse : pas de menu du jour");
await pro("email", { email: "admin@example.invalid" });
vrai((await pro("etat")).serie.menuAussi === true, "le propriétaire est reconnu à l'adresse de son compte");
await pro("email", { email: "" });
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };
const moi = await ouvrir();
await moi.context().addCookies([{ name: "sb-127-auth-token", value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`, url: BASE }]);
await moi.goto(`${BASE}/autour-de-moi/assistante/serie?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
await moi.click("[data-creer]");
await moi.waitForSelector("[data-creer-heures]");
await moi.click("[data-creer-menu]");
await moi.setInputFiles("[data-photo-du-plat-du-jour]", { name: "p.jpg", mimeType: "image/jpeg", buffer: await sharp({ create: { width: 800, height: 600, channels: 3, background: "#a0522d" } }).jpeg().toBuffer() });
await moi.click("[data-voir-mes-stories]");
await moi.waitForSelector("[data-se-filme]");
vrai(!(await moi.locator("[data-choisir-mes-clients]").count()), "ou à sa session d'admin : ses heures libres et ses stories, sans rien envoyer à ses clients");
await moi.screenshot({ path: `${D}/mes-heures-10-proprietaire.png` });
await moi.close();

await pro("reglages", { metier: "Fleuriste" });
await k.goto(`${BASE}/autour-de-moi/assistante/serie?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
await k.click("[data-creer]");
await k.waitForSelector("[data-creer-express]");
vrai(!(await k.locator("[data-creer-heures], [data-creer-menu]").count()) && (await envoyer({ jour: jourDans(1), heures: ["14:00"] })).statut === 409, "un fleuriste : ni cloche, ni réveil");
vrai((await images()) === avant, "aucune image fabriquée");
vrai(erreurs.length === 0, `aucune erreur (${erreurs.join(" | ")})`);
await b.close();
console.log("⏰ Mes heures libres : tout est bon.");
