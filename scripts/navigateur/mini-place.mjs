// 🪑 LE PETIT CLIKME : LA PLACE DE L'AMI SANS MINI-MOI (`docs/univers/album.md` § 25), contre le faux Supabase et son faux Stripe (0 $).
//
// Léo a seulement répondu par le lien. Sa place l'attend à côté de Jade, chez les deux ; elle l'invite à s'asseoir, puis lui offre son
// Mini-moi (2,99 €). Il la prend : un selfie, sans rien payer, et il demande à être ami. Puis les gardes : sans la
// case, un adulte et un mineur, deux fois, pas payé, payé puis la page fermée.
import { createHash } from "node:crypto";
import fs from "node:fs";
import sharp from "sharp";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, SELFIE, ia, mini, poserCarnet, poster, vrai } from "./mini-commun.mjs";

const JADE = "essai-place-jade-0123456789abcde";
const an = new Date().getFullYear();
const costume = fs.readFileSync("public/mini/costumes/ange.webp");
await poserCarnet(JADE, { id: "b3b3b3b3b3b3", prenom: "Jade", ville: "Dax", role: "ange", naissance: `${an - 30}-01`, roles: { ange: { le: new Date().toISOString(), par: "achat" } } }, { ange: costume });
const image = `data:image/jpeg;base64,${(await sharp(costume).flatten({ background: "#9ec3ea" }).jpeg().toBuffer()).toString("base64")}`;
/** Un ami répond par le lien ; Jade l'a lu. */
const unAmi = async (prenom, age) => {
  const lettre = (await mini(JADE, "lettre", { phrase: "Coucou toi.", role: "ange", image })).lettre;
  const id = createHash("sha256").update(`clikme-lettre:${lettre}`).digest("hex");
  const r = { action: "repondre-lettre", lettre, texte: "Salut !", prenom, naissance: `${an - age}-01`, appareil: `appareil-place-${prenom.toLowerCase()}`, confirme: true };
  const { cle } = await poster("/api/mini", r);
  await mini(JADE, "reponse", { id, quoi: "lire" });
  return { id, lettre, cle, suite: async () => (await poster("/api/mini", { action: "suite-lettre", lettre, cle })).suite, chezJade: async () => (await mini(JADE, "etat")).carnet.lettres.reponses.find((x) => x.id === id) };
};
const offrir = (x, plus = {}) => mini(JADE, "offrir", { id: x.id, renonce: true, accord: "majeur", ...plus });
const leo = await unAmi("Léo", 30);

const b = await lancer();
const erreurs = [];
const telephone = async (garde, o = {}) => {
  const x = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", ...o });
  await x.addInitScript((g) => location.protocol === "http:" && !localStorage.getItem("pose") && [...g, ["pose", "1"]].forEach(([k, v]) => localStorage.setItem(k, v)), garde);
  const p = await x.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  p.on("console", (e) => e.type() === "error" && !/Failed to load resource|favicon/i.test(e.text()) && erreurs.push(e.text()));
  return p;
};
const ouvrirJade = async (p, prenom = "Léo") => {
  await p.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click(`[data-une-reponse]:has-text("${prenom}")`);
  await p.waitForSelector("[data-reponse=lue]");
};
const vue = async (p, nom) => {
  await p.waitForTimeout(400);
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/place-${nom}.png` });
};
/** Le milieu du matelas est à la hauteur où l'autre est assis (aux 71 centièmes de son image). */
const aHauteur = (p) =>
  p.evaluate(() => {
    const [m, lui] = [document.querySelector("[data-place]>img"), document.querySelector("[data-au-bord]")].map((x) => x.getBoundingClientRect());
    return Math.abs(m.top + m.height / 2 - (lui.top + lui.height * 0.71)) < 16;
  });

// ─── la place de Léo, et l'inviter sans rien payer ───
const j = await telephone([["clikme-mini", JADE]]);
await ouvrirJade(j);
vrai((await j.innerText("[data-place=sienne]")).replace(/\s+/g, " ").trim() === "La place de Léo Inviter Léo" && (await aHauteur(j)), "chez Jade : la place de Léo, à la hauteur où elle est assise");
await vue(j, "1-chez-jade");
await j.click("[data-place]");
await j.waitForSelector("[data-garder-sa-place=inviter]");
vrai((await j.locator("[data-offrir]").count()) === 1, "elle peut l'inviter, ou le lui offrir");
vrai(decodeURIComponent(await j.getAttribute("[data-lui-dire]", "href")).includes(`/m/mot/${leo.lettre}`) && (await leo.suite()).mots.length === 0, "l'inviter : le message WhatsApp est prêt, avec leur lien ; rien n'est parti tout seul");
const [wa] = await Promise.all([j.context().waitForEvent("page"), j.click("[data-lui-dire]")]);
await wa.close();
await j.waitForSelector("[data-place]:has-text('Invitation envoyée')");
vrai((await j.innerText("[data-lui-dire]")).includes("Relancer") && (await j.locator("[data-offrir]").count()) === 1 && (await leo.suite()).mots.length === 0, "après : relancer ou offrir, toujours ; et rien d'écrit à sa place");

// ─── chez Léo : trois étapes ───
const l = await telephone([[`clikme-mot-${leo.lettre}`, leo.cle]]);
await l.goto(`${BASE}/m/mot/${leo.lettre}`, { waitUntil: "networkidle" });
await l.waitForSelector("[data-place=mienne]");
vrai((await l.innerText("[data-place]")).replace(/\s+/g, " ").trim() === "Ta place Léo Prendre ma place" && (await aHauteur(l)), "chez Léo : « Ta place Léo », et quoi faire");
await vue(l, "2-chez-leo");
await l.click("[data-place]");
await l.waitForSelector("[data-prendre-ma-place=payante]");
vrai((await l.locator(".etapes li").count()) === 3 && (await l.innerText("[data-creer-le-mien]")).includes("2,99 €"), "trois étapes, et le prix");
await vue(l, "3-trois-etapes");

// ─── Jade le lui offre ───
vrai((await offrir(leo, { renonce: false })).statut === 400 && (await offrir(leo, { accord: "" })).statut === 400, "sans la case ou sans son âge : pas de paiement");
await ouvrirJade(j);
await j.click("[data-place]");
await vue(j, "4-inviter-ou-offrir");
await j.click("[data-offrir]");
vrai(await j.isDisabled("[data-payer-cadeau]"), "son âge et la case d'abord");
await j.click("[data-accord=majeur]");
await j.click("[data-renonce]");
await vue(j, "5-payer");
await j.click("[data-payer-cadeau]");
await j.waitForSelector("[data-cadeau=ok]");
vrai((await ia()).includes("STRIPE 299 mini-cadeau"), "payé 2,99 €");
await vue(j, "6-merci");
await j.click("a.pm-btn");
await j.waitForSelector("[data-place]:has-text('Mini-moi offert')");
vrai((await j.innerText("[data-conversation], body")).includes("Tu as offert son Mini-moi à Léo"), "de retour dans leur conversation");
await vue(j, "7-place-offerte");
await j.click("[data-place]");
vrai(decodeURIComponent(await j.getAttribute("[data-lui-dire]", "href")).includes(`/m/mot/${leo.lettre}`), "« Le dire à Léo » porte leur lien");
const code = (await leo.suite()).cadeau;
vrai(/^[A-Z0-9]{8}$/.test(code) && !JSON.stringify((await mini(JADE, "etat")).carnet).includes(code), "Léo a son code ; il ne se montre pas chez Jade");
const courriels = async () => (await (await fetch(`${FAUX}/__courriels`)).json()).filter((x) => /^Ton cadeau sur/.test(x.subject));
let mails = await courriels();
vrai(mails.length === 1 && mails[0].text.includes("2,99 €") && mails[0].text.includes("14 jours") && mails[0].text.includes(code.slice(0, 4)) && !mails[0].text.includes(JADE), "la confirmation : le prix, les 14 jours, le code de secours, jamais son lien privé");
vrai((await offrir(leo)).statut === 409, "deux fois : non");

// ─── Léo s'assoit, sans payer ───
await l.reload({ waitUntil: "networkidle" });
await l.waitForSelector("[data-cadeau-recu]");
await l.click("[data-place]");
await l.waitForSelector("[data-prendre-ma-place=offerte]");
vrai((await l.innerText("[data-creer-le-mien]")).includes("c’est offert"), "chez Léo : c'est offert");
await vue(l, "8-offert");
await l.click("[data-creer-le-mien]");
await l.waitForSelector("input[type=file]", { state: "attached" });
await l.setInputFiles("input[type=file]", { name: "moi.jpg", mimeType: "image/jpeg", buffer: Buffer.from(SELFIE.split(",")[1], "base64") });
await l.fill("[data-mon-prenom]", "Léo");
await l.fill("[data-ma-ville]", "Dax");
await l.click("[data-vers-payer]:enabled");
await l.waitForSelector("[data-payer]:has-text('gratuitement'):enabled");
await vue(l, "9-gratuit");
await l.click("[data-payer]");
await l.waitForURL(/\/m\/[\w-]{32}/);
for (let i = 0; i < 40 && !(await leo.chezJade()).ami; i++) await l.waitForTimeout(1000);
vrai((await leo.chezJade()).ami && (await leo.chezJade()).cadeau === "pris" && (await leo.suite()).cadeau === "", "son Mini-moi est né, il demande à être ami, le code a servi");
await ouvrirJade(j);
await j.click("[data-place]:has-text('Faire asseoir Léo')");
await j.waitForSelector("[data-fil]");
vrai((await mini(JADE, "etat")).carnet.amis.length === 1, "elle le fait asseoir : ils sont amis");

// ─── les gardes ───
const mia = await unAmi("Mia", 16);
vrai((await mia.chezJade()).cadeau === "non" && (await offrir(mia)).statut === 409, "un adulte n'offre rien à un mineur");
const max = await unAmi("Maximilien-Alexandre", 30);
await fetch(`${FAUX}/__stripe?paye=0`);
const r = await offrir(max);
vrai(r.statut === 200 && !r.url.includes(JADE), "son lien privé ne part pas chez Stripe");
await fetch(r.url);
vrai((await max.chezJade()).cadeau === "possible" && (await max.suite()).cadeau === "", "pas payé : pas de cadeau");
await fetch(`${FAUX}/__stripe?paye=1`);
await mini(JADE, "etat");
vrai((await max.chezJade()).cadeau === "offert" && (await max.suite()).cadeau.length === 8, "payé puis la page fermée : le cadeau arrive à sa visite suivante");
const [avant] = [(await max.suite()).cadeau];
await Promise.all([fetch(r.url), fetch(r.url)]);
mails = await courriels();
vrai((await max.suite()).cadeau === avant && mails.length === 2, "le retour rejoué : le même code, un seul e-mail");
await j.goto(`${BASE}/m/cadeau?annule=1`, { waitUntil: "networkidle" });
vrai((await j.innerText("[data-cadeau=non]")).includes("Rien n’a été payé"), "annulé : rien n'a été payé");

// ─── un long prénom, un petit écran, un ordinateur ───
for (const [n, width, height] of [["10-petit", 360, 640], ["11-ordinateur", 1280, 800]]) {
  const p = await telephone([["clikme-mini", JADE]], { viewport: { width, height } });
  await ouvrirJade(p, "Maximilien");
  const [mots, img] = await p.evaluate(() => [".mots>span", "img"].map((s) => document.querySelector(`[data-place] ${s}`).getBoundingClientRect().width));
  vrai(mots <= img, `${n} : un long prénom tient sur son matelas`);
  await vue(p, n);
  await p.click("[data-place]");
  await vue(p, `${n}-feuille`);
}
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ la place de l'ami : tout va bien");
