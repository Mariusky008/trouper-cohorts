// 🔳 LE PETIT CLIKME : AJOUTER UN AMI PAR QR CODE (`docs/univers/album.md` § 38, protections du § 6.2), contre le faux Supabase.
//
// Kilian montre son code. Léa n'a pas de Mini-moi : elle arrive dans leur conversation, ferme, rescanne, écrit, crée son Mini-moi en fermant
// la page au milieu, et retrouve Kilian. Tom a déjà le sien : il demande, Kilian dit oui. Puis ce qui ne doit pas passer.
import { createHmac } from "node:crypto";
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, mini, poserCarnet, poster, selfie, vrai } from "./mini-commun.mjs";

const jetonDe = (nom) => `essai-qr-${nom}-0123456789abcdefghijklm`.slice(0, 32);
const [KILIAN, TOM, ANNA, PAUL, NINA] = ["kilian", "tom", "anna", "paul", "nina"].map(jetonDe);
const an = new Date().getFullYear();
const ne = (age) => `${an - age - 1}-01`;
const le = new Date().toISOString();
const normal = { normal: fs.readFileSync("public/mini/costumes/normal.webp") };
const poserUn = (jeton, id, prenom, plus = {}) => poserCarnet(jeton, { id, prenom, ville: "Dax", role: "normal", roles: { normal: { le, par: "achat" } }, ...plus }, normal);
await poserUn(KILIAN, "a1a1a1a1a1a1", "Kilian");
await poserUn(TOM, "b2b2b2b2b2b2", "Tom");
await poserUn(ANNA, "c3c3c3c3c3c3", "Anna", { naissance: ne(16) });
await poserUn(PAUL, "d4d4d4d4d4d4", "Paul", { naissance: ne(13) });
await poserUn(NINA, "e5e5e5e5e5e5", "Nina", { naissance: ne(30) });
const etat = async (j) => (await mini(j, "etat")).carnet;

const b = await lancer();
const erreurs = [];
const telephone = async (jeton, o = {}) => {
  const x = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", ...o });
  const p = await x.newPage();
  p.setDefaultTimeout(20_000);
  p.on("pageerror", (e) => erreurs.push(String(e)));
  p.on("console", (e) => e.type() === "error" && !/Failed to load resource|favicon/i.test(e.text()) && erreurs.push(e.text()));
  p.on("dialog", (d) => void d.accept());
  if (jeton) await x.addInitScript((j) => location.protocol !== "about:" && localStorage.setItem("clikme-mini", j), jeton);
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(300);
  const l = p.viewportSize().width;
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= l && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/qr-${nom}.png` });
};
const qrDe = async (j) => `${BASE}/m/ami/${(await mini(j, "qr")).qr}`;

// ─── Kilian montre son code ───
const k = await telephone(KILIAN);
/** (une ancre seule ne recharge pas la page) */
const ouvrir = async (p, adresse) => {
  await p.goto("about:blank");
  await p.goto(adresse, { waitUntil: "networkidle" });
};
const montrer = async () => {
  await ouvrir(k, `${BASE}/m/${KILIAN}#onglet-moi`);
  await k.click("[data-ajouter-un-ami]");
};
await ouvrir(k, `${BASE}/m/${KILIAN}#onglet-moi`);
await vue(k, "1-moi");
vrai((await mini(KILIAN, "qr")).statut === 409, "sans date de naissance : pas de code");
await k.click("[data-ajouter-un-ami]");
await k.selectOption("[data-naissance-mois]", "01");
await k.selectOption("[data-naissance-annee]", String(an - 26));
await k.click("[data-dire-mon-age]");
await k.waitForSelector("[data-mon-qr] svg");
await vue(k, "2-mon-code");
const code = await k.getAttribute("[data-mon-qr]", "data-mon-qr");
vrai(/\/m\/ami\/[a-z0-9]{12}-[0-9a-z]{8}-[\w-]{22}$/.test(code) && !code.includes(KILIAN), "le code n'est jamais son lien secret");

// ─── Léa scanne, sans Mini-moi ───
const l = await telephone("");
await l.goto(code, { waitUntil: "networkidle" });
await l.waitForURL(/\/m\/mot\/[\w-]{32}$/);
const conversation = l.url();
vrai((await l.innerText("body")).includes("Kilian"), "elle arrive dans une conversation avec Kilian");
await vue(l, "3-lea-arrive");
await l.goto("about:blank");
await l.goto(await qrDe(KILIAN), { waitUntil: "networkidle" });
await l.waitForURL(/\/m\/mot\//);
vrai(l.url() === conversation, "elle ferme et rescanne, avant d'avoir écrit : la même conversation");
await l.fill(".pm-barre input", "Coucou, c’est Léa !");
await l.keyboard.press("Enter");
await l.fill("[data-mon-prenom]", "Léa");
await l.selectOption("[data-naissance-mois]", "01");
await l.selectOption("[data-naissance-annee]", String(an - 25));
await l.click("[data-envoyer-reponse]");
await l.waitForSelector("[data-vue=partie]");
await k.waitForSelector("[data-nouveau-mot]", { timeout: 20_000 });
await vue(k, "4-lea-a-ecrit");
await k.click("[data-lire-son-mot]");
await k.click("button:text-is('Lire')");
await l.goto(await qrDe(KILIAN), { waitUntil: "networkidle" });
await l.waitForURL(/\/m\/mot\//);
vrai(l.url() === conversation, "elle rescanne après avoir écrit : la même conversation");
await l.waitForSelector("[data-vue=conversation]", { timeout: 20_000 });

// ─── elle crée son Mini-moi, et ferme la page au milieu ───
await l.click("[data-place]");
await l.click("[data-creer-le-mien]");
await l.waitForSelector("[data-fichier-selfie]", { state: "attached" });
await l.goto("about:blank");
await l.goto(`${BASE}/m#selfie`, { waitUntil: "networkidle" });
await l.setInputFiles("[data-fichier-selfie]", { name: "moi.jpg", mimeType: "image/jpeg", buffer: selfie });
await l.fill("[data-mon-prenom]", "Léa");
await l.fill("[data-ma-ville]", "Dax");
await l.click("[data-vers-payer]:enabled");
await l.click("[data-renonce]");
await l.click("[data-accord=majeur]");
await fetch(`${FAUX}/__stripe?paye=0`);
await l.click("[data-payer]:enabled");
await l.waitForSelector("[data-paye=non]", { timeout: 40_000 });
await l.goto("about:blank");
await fetch(`${FAUX}/__stripe?paye=1`);
// (le réseau coupe au moment où il propose d'être amis)
let coupe = 0;
await l.route("**/api/mini", (r) => (r.request().postData()?.includes('"proposer-amis"') && !coupe++ ? r.abort() : r.continue()));
await l.goto(`${BASE}/m`, { waitUntil: "networkidle" });
await l.waitForSelector("[data-retrouver-son-ami]", { timeout: 60_000 });
vrai((await l.innerText("[data-retrouver-son-ami]")) === "Retrouver Kilian" && coupe === 1, "parti en plein paiement, revenu plus tard, né : « Retrouver Kilian »");
await vue(l, "5-retrouver");
const LEA = await l.evaluate(() => localStorage.getItem("clikme-mini"));
await l.click("[data-retrouver-son-ami]");
await l.waitForSelector("[data-vue=conversation]");
vrai(l.url() === conversation, "de retour dans leur conversation");
await vue(l, "6-de-retour");
await ouvrir(l, `${BASE}/m/${LEA}#messages`);
await l.waitForSelector("[data-en-route]");
await vue(l, "7-ses-messages");
for (let i = 0; i < 20 && !(await etat(KILIAN)).lettres.reponses[0].ami; i++) await l.waitForTimeout(300);
vrai((await etat(KILIAN)).lettres.reponses[0].ami, "la demande d'ami repart, malgré la coupure");
// (elle rescanne avec son Mini-moi : il dit oui, et leurs mots les suivent)
await montrer();
await l.goto(await qrDe(KILIAN), { waitUntil: "networkidle" });
await l.click("[data-devenir-amis]");
// (de quelqu'un sans compte, on ne garde pas la date de naissance : son Mini-moi la demande une fois)
await l.selectOption("[data-naissance-mois]", "01");
await l.selectOption("[data-naissance-annee]", String(an - 25));
await l.click("[data-dire-mon-age]");
await l.waitForSelector("[data-scanne=demande]");
await vue(l, "8-kilian-doit-dire-oui");
await k.waitForSelector("[data-veut]", { timeout: 20_000 });
await vue(k, "9-lea-veut");
await k.click("[data-dire-oui-ami]");
await k.waitForSelector("[data-nouvel-ami]");
await vue(k, "10-amis");
await l.waitForSelector("[data-fil][aria-current=true]", { state: "attached" });
await l.waitForFunction(() => document.body.innerText.includes("Coucou, c’est Léa !"), null, { timeout: 20_000 });
vrai((await etat(KILIAN)).lettres.reponses.length === 0, "leur conversation continue entre amis, avec ce qu'ils s'étaient dit");
await vue(l, "11-leur-conversation");
await ouvrir(l, `${BASE}/m/${LEA}#messages`);
await l.waitForFunction(() => !document.querySelector("[data-en-route]"));
vrai(true, "amis : le raccourci s'en va");

// ─── Tom a déjà un Mini-moi ───
const t = await telephone(TOM);
await montrer();
await t.goto(await qrDe(KILIAN), { waitUntil: "networkidle" });
await vue(t, "12-tom");
await t.click("[data-devenir-amis]");
await t.selectOption("[data-naissance-mois]", "01");
await t.selectOption("[data-naissance-annee]", String(an - 30));
await t.click("[data-dire-mon-age]");
await t.waitForSelector("[data-scanne=demande]");
await k.waitForSelector("[data-veut]", { timeout: 20_000 });
await ouvrir(k, `${BASE}/m/${KILIAN}#messages`);
await k.waitForSelector("[data-qui-veut]");
await vue(k, "13-il-avait-ferme");
await k.click("[data-qui-veut]");
await k.click("[data-dire-oui-ami]");
await t.waitForSelector("[data-fil][aria-current=true]", { state: "attached" });
vrai((await etat(TOM)).amis.some((a) => a.prenom === "Kilian") && (await etat(KILIAN)).amis.length === 2, "Tom et Kilian sont amis");
await t.goto(await qrDe(TOM), { waitUntil: "networkidle" });
await t.click("[data-devenir-amis]");
await t.waitForSelector("[data-scanne=moi]");

// ─── ce qui ne doit pas passer ───
const demander = async (j, de, plus = {}) => mini(j, "qr-demander", { qr: (await mini(de, "qr")).qr, ...plus });
vrai((await demander(PAUL, KILIAN)).etat === "jeune" && (await mini(PAUL, "qr")).statut === 409, "moins de 15 ans : ni scanner, ni montrer");
vrai((await demander(ANNA, KILIAN)).etat === "adulte" && (await etat(KILIAN)).veulent.length === 0, "Anna a 16 ans : elle lit d'abord que Kilian a 18 ans ou plus");
const a = await telephone(ANNA);
await a.goto(await qrDe(KILIAN), { waitUntil: "networkidle" });
await a.click("[data-devenir-amis]");
await a.waitForSelector("[data-scanne=adulte]");
await vue(a, "14-un-adulte");
await a.click("[data-demander-quand-meme]");
await a.waitForSelector("[data-scanne=demande]");
vrai((await etat(KILIAN)).veulent[0].majeur === false, "Kilian n'apprend pas qu'elle est mineure");
const vieux = (await mini(KILIAN, "qr")).qr;
await mini(KILIAN, "qr-repondre", { id: "c3c3c3c3c3c3", oui: false });
vrai((await mini(ANNA, "qr-demander", { qr: vieux, confirme: true })).etat === "demande" && (await etat(KILIAN)).veulent.length === 0, "refusée : elle n'en sait rien, et ne revient pas avec le même code");
await demander(NINA, ANNA);
vrai((await etat(ANNA)).veulent[0].majeur === true, "chez Anna, un adulte se dit : « 18 ans ou plus »");
const an1 = await telephone(ANNA);
await ouvrir(an1, `${BASE}/m/${ANNA}#amis-qr`);
await an1.waitForSelector("[data-majeur]");
await vue(an1, "15-dix-huit-ans-ou-plus");
vrai((await etat(NINA)).amis.length === 0, "et rien ne se fait sans son oui");
const signe = (x) => `${x}-${createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || "faux").update(`clikme-qr:${x}`).digest("base64url").slice(0, 22)}`;
const perime = signe(`a1a1a1a1a1a1-${(Date.now() - 20 * 60_000).toString(36)}`);
vrai((await poster("/api/mini", { action: "qr-ouvrir", qr: perime })).statut === 410 && (await mini(NINA, "qr-demander", { qr: perime })).statut === 410, "un code d'il y a vingt minutes ne sert plus");
vrai((await poster("/api/mini", { action: "qr-ouvrir", qr: `${vieux.slice(0, -4)}aaaa` })).statut === 410, "un code inventé : rien");
const z = await telephone("");
await z.goto(`${BASE}/m/ami/${perime}`, { waitUntil: "networkidle" });
await z.waitForSelector("[data-qr-perime]");
await vue(z, "16-perime");
await l.goto(`${BASE}/m/ami/${perime}`, { waitUntil: "networkidle" });
await l.click("[data-devenir-amis]");
await l.waitForSelector("[data-fil][aria-current=true]", { state: "attached" });
vrai(true, "déjà amis : même un vieux code rouvre leur conversation");
for (let i = 0; i < 19; i++) await poster("/api/mini", { action: "qr-ouvrir", qr: vieux });
vrai((await poster("/api/mini", { action: "qr-ouvrir", qr: vieux })).statut === 429, "vingt conversations par jour, pas plus");

// ─── un petit écran, un ordinateur ───
for (const [n, width, height] of [["17-petit", 360, 640], ["18-ordinateur", 1280, 800]]) {
  const p = await telephone(KILIAN, { viewport: { width, height } });
  await p.goto(`${BASE}/m/${KILIAN}#amis-qr`, { waitUntil: "networkidle" });
  await p.waitForSelector("[data-mon-qr] svg");
  await vue(p, n);
}
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ le QR code : tout va bien");
