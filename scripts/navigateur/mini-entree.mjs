// 🚪 L'ENTRÉE PAR CLIKME.FR (`docs/univers/mini-clikme.md` § 3.8), contre le faux Supabase, ses faux moteurs et son faux Stripe.
//
// Sans avis chez un pro, pas de Mini-moi gratuit : l'accueil mène à `/m`, il choisit son rôle, fait son selfie, paie 2,99 €, et
// son Mini-moi se fabrique. La garde : rien sans payer, une seule image, son selfie reste sur le téléphone avant de payer, et il
// se retrouve par l'e-mail du paiement. Puis l'ancienne appli, mise de côté : `/collection` mène à la nouvelle, sauf pour ses gens.
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, SELFIE, ia, mini, poster, selfie, surScene, vrai } from "./mini-commun.mjs";
import { lancerSecondeApp } from "../seconde-app.mjs";

const images = async () => (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
const FICHIER = { name: "moi.jpg", mimeType: "image/jpeg", buffer: selfie };
const b = await lancer();
const erreurs = [];
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  await p.waitForTimeout(150);
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  const t = (await p.innerText("body")).toLowerCase();
  vrai(l <= 390 && !t.includes("figurine") && !t.includes("exemple"), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/entree-${nom}.png`, fullPage: true });
};
const jetonDuTelephone = () => p.evaluate(() => localStorage.getItem("clikme-mini"));

// ─── l'accueil ne mène plus à l'ancienne appli ───
const accueil = await (await fetch(`${BASE}/accueil/index.html`)).text();
vrai(!accueil.includes('href="/collection"') && accueil.includes('href="/m"') && accueil.includes('href="/m/retrouver"'), "l'accueil mène à la nouvelle appli");
await p.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
vrai(await p.locator(".cree").isVisible(), "l'onglet Mini-moi est ouvert : l'accueil dit comment en inventer un");
await p.click("[data-q=policier]");
vrai((await p.innerText("#fil")).includes("Quel dessert ?"), "une dispute, un autre genre");
// (le Chromium libre de la CI ne lit pas le H.264 : la vidéo arrive ; ailleurs, elle se joue et la bulle parle)
vrai(await p.evaluate(async () => { const x = await fetch(document.querySelector("#film").src, { headers: { range: "bytes=0-11" } }); return x.ok && (await x.text()).includes("ftyp"); }), "la scène arrive");
if (await p.evaluate(() => document.createElement("video").canPlayType('video/mp4; codecs="avc1.4d401f"') !== "")) await p.waitForFunction(() => document.querySelector("#film").currentTime > 0.5 && document.querySelector(".ecran .bd").textContent.includes("dessert"));
// les conversations jouées (public/accueil/conversations.js) : l'orage d'Élodie, puis le Super Mini-moi qui lui porte son message
// (cet essai demande moins d'animations : la fin s'affiche tout de suite ; dans une seconde page, elles se jouent pour de vrai)
const anime = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "no-preference" })).newPage();
anime.on("pageerror", (x) => erreurs.push(String(x)));
await anime.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
for (const x of [p, anime]) {
  await x.locator(".s2 .conv").scrollIntoViewIfNeeded();
  await x.waitForFunction(() => document.querySelector(".s2 .ms").textContent.includes("Ça me ferait vraiment du bien."), null, { timeout: 40_000 });
  await x.locator(".s4 .conv").first().scrollIntoViewIfNeeded();
  if (x === anime) await x.waitForSelector(".pm-super", { state: "attached", timeout: 40_000 });
  await x.waitForSelector(".s4 .ms .or", { timeout: 60_000 });
}
await anime.context().close();
vrai(true, "une émotion sans un mot, puis le café ; le Super Mini-moi porte le message à Élodie");
await vue("0-accueil-clikme");

// ─── rôle, selfie, prénom, ville ───
await p.goto(`${BASE}/m`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-creer-le-mien]");
await vue("1-accueil");
await p.click("[data-creer-le-mien]");
vrai(await p.isDisabled("[data-vers-payer]"), "pas de paiement sans selfie ni prénom");
await p.setInputFiles("[data-fichier-selfie]", FICHIER);
await p.fill("[data-mon-prenom]", "Aurélia");
await p.fill("[data-ma-ville]", "Bordeaux");
await vue("3-selfie");
await p.click("[data-vers-payer]");
vrai((await p.locator("[data-prix]").evaluateAll((x) => x.map((y) => y.dataset.prix).join())) === "299" || (await p.textContent("[data-payer]")).includes("2,99 €"), "2,99 €");
vrai((await p.textContent("[data-prix]")).includes("Toi, ton Ange et ton Démon"), "2,99 € : le trio");
vrai(!(await jetonDuTelephone()), "rien d'ouvert avant de payer");
await p.click("[data-renonce]");
await p.click("[data-accord=majeur]");
await vue("4-payer");

// ─── pas payé, puis payé ───
await fetch(`${FAUX}/__stripe?paye=0`);
let n = await images();
await p.click("[data-payer]");
await p.waitForSelector("[data-paye=non]", { timeout: 40_000 });
const J = await jetonDuTelephone();
vrai(/^[\w-]{32}$/.test(J ?? ""), "son petit ClikMe est gardé sur son téléphone");
vrai((await mini(J, "naitre", { selfie: SELFIE })).statut === 402 && (await mini(J, "ouvrir", { role: "ange" })).statut >= 400 && (await images()) === n, "pas payé : aucune image");
vrai((await mini(J, "prendre", { role: "heros", tous: true })).statut === 409, "le premier achat : le trio, pas le lot des six");
await p.goto(`${BASE}/m`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-payer]");
vrai(p.url().endsWith(`/m/${J}`), "il revient : son paiement l'attend");
await vue("5-reprendre");
await fetch(`${FAUX}/__stripe?paye=1`);
let naissances = 0;
p.on("request", (x) => x.url().endsWith("/api/mini") && x.postData()?.includes('"naitre"') && naissances++);
await p.goto(`${BASE}/m/${J}`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-il-est-a-toi=normal]", { timeout: 60_000 });
// (l'Ange et le Démon arrivent en quelques secondes ici : la phrase est lue si elle est encore là)
const attend = await p.locator("[data-trio-arrive]").innerText({ timeout: 1_000 }).catch(() => "");
vrai(!attend || (attend.includes("N’attends pas") && attend.includes("même si tu fermes la page")), "il sait qu'il peut partir sans attendre les deux autres");
vrai((await p.innerText("[data-communique]")).includes("Communique différemment avec tes amis.") && (await p.innerText("[data-vers-messages]")) === "Ouvrir ma messagerie" && !/jouer avec/i.test(await p.innerText("body")), "« Il est à toi » mène à la messagerie, plus de « Jouer avec »");
await p.screenshot({ path: `${D}/entree-6-le-premier.png`, fullPage: true });
await p.waitForSelector("[data-trio-complet]", { timeout: 60_000 });
vrai((await images()) === n + 3 && (await ia()).filter((x) => x.startsWith("STRIPE")).at(-1) === "STRIPE 299 mini-clikme", "payé 2,99 € une fois : lui, puis son Ange et son Démon, nés d'un seul selfie, trois images");
vrai(naissances === 1, `la fabrication part une seule fois (${naissances})`);
vrai(!(await p.evaluate(() => localStorage.getItem("clikme-mini-selfie"))), "son selfie est effacé du téléphone");
await vue("6-ne");
await mini(J, "naitre", { selfie: SELFIE });
vrai((await images()) === n + 3 && (await mini(J, "etat")).carnet.role === "normal", "naître deux fois : non ; c'est lui qui joue");

// ─── chez lui, sans commerçant ───
await p.click("[data-vers-messages]");
vrai((await p.getAttribute("[data-onglet-mini=messages]", "aria-current")) === "page", "« Ouvrir ma messagerie » : il est dans Messages");
await p.goto(`${BASE}/m/${J}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await vue("7-chez-lui");
vrai(!/chez\s*[,.]|chez $/i.test(await p.innerText("body")), "pas de « chez » sans personne");
await p.click("[data-onglet-mini=jouer]");
await surScene(p, "heros");
await p.waitForSelector("[data-a-ouvrir=heros]");
vrai((await p.locator("[data-facon]").evaluateAll((x) => x.map((y) => y.dataset.facon).join())) === "achat", "un autre : 12 crédits, ni comptoir ni ami sans commerçant");
await vue("8-un-autre");
await p.goto(`${BASE}/m/${J}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=messages]");
await vue("9-messages");
vrai(!(await p.locator("[data-surprendre]").count()), "pas d'invitation sans commerçant");

// ─── l'e-mail du paiement le garde ───
const etat = (await mini(J, "etat")).carnet;
vrai(etat.roles.length === 3 && etat.prenom === "Aurélia" && etat.ville === "Bordeaux", "son prénom et sa ville sont gardés");
const mails = (await (await fetch(`${FAUX}/__courriels`)).json()).filter((x) => x.subject === "Ton achat sur Clikme");
vrai(mails.length === 1 && mails[0].text.includes("J’ai déjà un Mini-moi") && !mails[0].text.includes(J), "l'e-mail dit comment le retrouver, jamais son lien privé");
await poster("/api/mini", { action: "retrouver-code", email: "payeur@essai.invalid" });
let code; // (il part après la réponse)
for (let k = 0; k < 40 && !code; k++) {
  await new Promise((ok) => setTimeout(ok, 250));
  code = (await (await fetch(`${FAUX}/__courriels`)).json()).filter((x) => x.subject !== "Ton achat sur Clikme").map((x) => `${x.subject} ${x.text ?? x.html}`).join("\n").match(/\b\d{6}\b/g)?.at(-1);
}
const r = await poster("/api/mini", { action: "retrouver", email: "payeur@essai.invalid", code });
vrai(r.statut === 200, "un autre téléphone : il le retrouve par cet e-mail");

// ─── payé dans un autre navigateur : le selfie n'y est pas ───
const { mini: J2 } = await poster("/api/mini", { action: "commencer", role: "normal", prenom: "Fabiano", ville: "Dax" });
await fetch((await mini(J2, "acheter", { role: "normal", renonce: true, accord: "parent" })).url);
await p.evaluate((j) => localStorage.setItem("clikme-mini", j), J2);
await p.goto(`${BASE}/m/${J2}`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-naitre]");
await vue("10-redonner-selfie");
await p.setInputFiles("[data-fichier-selfie]", FICHIER);
await p.click("[data-naitre]");
await p.waitForSelector("[data-trio-complet]", { timeout: 60_000 });
vrai(true, "il redonne son selfie, son Mini-moi naît");
vrai((await poster("/api/mini", { action: "commencer", role: "roi", prenom: "X", ville: "Dax" })).statut === 400, "un rôle inventé : non");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);

// ─── l'ancienne appli, comme en ligne (les autres essais l'ouvrent librement : CLIKME_COLLECTION_OUVERTE=1) ───
const { base: P, arreter } = process.env.ESSAI_PORTE_BASE ? { base: process.env.ESSAI_PORTE_BASE, arreter: () => undefined } : await lancerSecondeApp({ port: 3824, env: { CLIKME_COLLECTION_OUVERTE: "0" } });
const aller = async (chemin, headers = {}) => {
  const x = await fetch(`${P}${chemin}`, { redirect: "manual", headers });
  return { vers: x.headers.get("location")?.replace(P, "") ?? "", statut: x.status, cookie: (x.headers.get("set-cookie") ?? "").includes("clikme_ancienne=1") };
};
vrai((await aller("/collection")).vers === "/m", "/collection : la nouvelle appli");
const a = await aller("/ancien");
vrai(a.vers === "/collection" && a.cookie, "/ancien : l'ancienne appli, gardée sur ce téléphone");
vrai((await aller("/collection", { cookie: "clikme_ancienne=1" })).statut === 200 && (await aller("/collection", { cookie: "clikme_habitant=x" })).statut === 200, "qui y a déjà affaire l'ouvre toujours");
const i = await aller("/collection?ami=abc");
vrai(i.statut === 200 && i.cookie, "une invitation ou une notification l'ouvre toujours");
vrai((await aller("/collection", { referer: `${P}/scene/abc` })).statut === 200 && (await aller("/collection", { referer: `${P}/` })).vers === "/m", "une page partagée l'ouvre toujours, pas l'accueil");
arreter();
console.log("🚪 L'entrée par clikme.fr : tout est bon.");
