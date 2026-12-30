// 🥇 LES 50 PREMIERS (`docs/accueil.md`), contre le faux Supabase et ses faux moteurs, dans une seconde app où il n'y a que huit places.
//
// Tant qu'il en reste, l'accueil le dit à la place du prix, et le trio naît sans payer, avec une place pour un ami. La garde : jamais une
// place de trop, même à plusieurs au même instant ; trois par connexion et par jour ; la place d'un ami ne sert qu'une fois, et seulement à
// qui n'a pas de Mini-moi ; toutes prises, le prix revient partout.
import { createHash } from "node:crypto";
import { D, lancer } from "./commun.mjs";
import { ia, selfie, vrai } from "./mini-commun.mjs";
import { lancerSecondeApp } from "../seconde-app.mjs";

const { base: P, arreter } = process.env.ESSAI_PREMIERS_BASE ? { base: process.env.ESSAI_PREMIERS_BASE, arreter: () => undefined } : await lancerSecondeApp({ port: 3825, env: { CLIKME_PREMIERS: "8" } });
const poster = async (corps, ip = "10.0.0.1") => {
  const r = await fetch(`${P}/api/mini`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(corps) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const commencer = (plus, ip) => poster({ action: "commencer", role: "normal", prenom: "Fabiano", ville: "Dax", ...plus }, ip);
const reste = async () => (await (await fetch(`${P}/api/mini/premiers`)).json()).reste;
const etat = async (jeton) => (await poster({ jeton, action: "etat" })).carnet;
const images = async () => (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;

const b = await lancer();
const erreurs = [];
const page = async (ip) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", extraHTTPHeaders: { "x-forwarded-for": ip } })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(150);
  const t = (await p.innerText("body")).toLowerCase();
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390 && !t.includes("figurine") && !t.includes("exemple"), `${nom} : rien ne déborde`);
  await p.screenshot({ path: `${D}/premiers-${nom}.png`, fullPage: true });
};
const jusquAuSelfie = async (p, prenom) => {
  await p.goto(`${P}/m`, { waitUntil: "networkidle" });
  await p.click("[data-creer-le-mien]");
  await p.setInputFiles("[data-fichier-selfie]", { name: "moi.jpg", mimeType: "image/jpeg", buffer: selfie });
  await p.fill("[data-mon-prenom]", prenom);
  await p.fill("[data-ma-ville]", "Bordeaux");
};

// ─── l'accueil : seulement tout en bas ───
const p = await page("10.0.0.1");
await p.goto(`${P}/`, { waitUntil: "domcontentloaded" });
await p.waitForSelector(".premiers:not([hidden])", { state: "attached" });
vrai((await p.innerText(".premiers")).includes("Il reste 8 places sur 8.") && (await p.locator(".places svg").count()) === 8 && !(await p.locator("[data-prix]").isVisible()), "en bas de l'accueil, l'offre prend la place du prix");
vrai(!/offert/i.test(await p.innerText(".s1")), "rien en haut de l'accueil");
vrai(await p.locator(".trio figure:not(.pol) img").evaluateAll((x) => Promise.all(x.map((i) => i.decode().then(() => Math.abs(i.clientWidth / i.clientHeight / (i.naturalWidth / i.naturalHeight) - 1) < 0.03)))).then((x) => x.every(Boolean)), "personne n'est écrasé sur un téléphone");
await p.locator(".s5").screenshot({ path: `${D}/premiers-0-accueil.png` });

// ─── Aurélia prend sa place ───
let n = await images();
await p.goto(`${P}/m`, { waitUntil: "networkidle" });
vrai((await p.innerText("body")).includes("Il reste 8 places sur 8."), "l'entrée le dit aussi");
await jusquAuSelfie(p, "Aurélia");
vrai((await reste()) === 8, "regarder et faire son selfie ne prennent aucune place");
await vue(p, "1-selfie");
await p.click("[data-vers-payer]");
await p.waitForSelector("[data-trio-complet]", { timeout: 60_000 });
vrai((await images()) === n + 3 && !(await ia()).some((x) => x.startsWith("STRIPE")) && (await reste()) === 7, "son trio est né sans payer, une place de moins");
const A = await p.evaluate(() => localStorage.getItem("clikme-mini"));

// ─── sa place pour un ami ───
await p.click("[data-vers-messages]");
const code = await p.getAttribute("[data-place-ami]", "data-place-ami");
vrai(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code), "elle a une place à donner");
await vue(p, "2-place-ami");
await p.click("[data-place-ami-plus-tard]");
await p.waitForSelector("[data-donner-sa-place]");
await vue(p, "3-messages");
const leo = await commencer({ prenom: "Léo", code }, "10.0.0.2");
vrai(leo.statut === 200 && (await reste()) === 7, "Léo la prend : son trio est offert, en plus des autres places");
vrai((await etat(A)).amis.map((x) => x.prenom).join() === "Léo" && (await etat(leo.mini)).amis.map((x) => x.prenom).join() === "Aurélia" && (await etat(A)).placeAmi === "", "ils sont amis tout de suite, et la place a servi");
vrai((await commencer({ code }, "10.0.0.3")).statut === 404, "une seule fois");
vrai((await poster({ jeton: A, action: "place-offerte" })).statut === 409, "pas deux places pour la même personne");

// ─── il était parti avant de payer ───
const { mini: E } = await commencer({ prenom: "Élodie" }, "10.0.0.4");
const e = await page("10.0.0.4");
await e.goto(`${P}/m/${E}`, { waitUntil: "networkidle" });
await e.click("[data-place-offerte]");
await e.waitForSelector("[data-naitre]");
vrai((await reste()) === 6 && (await etat(E)).droits.length === 3, "elle revient : sa place est offerte aussi");
const { placeAmi } = await etat(E);
vrai((await poster({ jeton: A, action: "utiliser-code", role: "heros", code: placeAmi })).statut === 409 && (await etat(E)).placeAmi === placeAmi, "la place d'un ami n'ouvre rien à qui a déjà son Mini-moi");

// ─── « Faire venir » un ami, dans une conversation : ce qui est gratuit passe avant ───
const photo = `data:image/jpeg;base64,${selfie.toString("base64")}`;
await poster({ jeton: E, action: "naitre", selfie: photo });
await poster({ jeton: E, action: "dire-age", naissance: "1996-01" });
const unAmi = async (prenom) => {
  const { lettre } = await poster({ jeton: E, action: "lettre", phrase: "Coucou toi.", role: "normal", image: photo });
  const id = createHash("sha256").update(`clikme-lettre:${lettre}`).digest("hex");
  const { cle } = await poster({ action: "repondre-lettre", lettre, texte: "Salut !", prenom, naissance: "1996-01", appareil: `appareil-premiers-${prenom.toLowerCase()}`, confirme: true });
  await poster({ jeton: E, action: "reponse", id, quoi: "lire" });
  return { id, lettre, cle, suite: async () => (await poster({ action: "suite-lettre", lettre, cle })).suite };
};
const [noe, zoe] = [await unAmi("Noé"), await unAmi("Zoé")];
const faireVenir = async (prenom) => {
  await e.goto(`${P}/m/${E}`, { waitUntil: "networkidle" });
  await e.click("[data-onglet-mini=messages]");
  await e.click(`[data-une-reponse]:has-text("${prenom}")`);
  await e.click("[data-place]");
  await e.waitForSelector("[data-garder-sa-place=inviter]");
};
await faireVenir("Noé");
await e.waitForSelector("[data-offrir=gratuit]:enabled");
vrai(!(await e.innerText("[data-garder-sa-place]")).includes("€"), "il lui reste un trio à offrir : gratuit, aucun prix");
await vue(e, "4-offrir-gratuit");
await e.click("[data-offrir]");
await e.waitForSelector("[data-payer-cadeau=gratuit]:enabled");
await vue(e, "5-gratuit-confirmer");
await e.click("[data-payer-cadeau]");
await e.waitForSelector("[data-garder-sa-place=offerte]");
const recu = (await noe.suite()).cadeau;
vrai(/^[A-Z0-9]{8}$/.test(recu) && (await etat(E)).placeAmi === "" && (await reste()) === 6, "Noé a son code, sans crédits ni place de moins ; elle n'en a plus à donner");
vrai((await poster({ jeton: E, action: "offrir", id: zoe.id, gratuit: true })).statut === 409 && (await zoe.suite()).cadeau === "", "une seule fois : rien pour Zoé");
vrai((await commencer({ code: placeAmi }, "10.0.0.8")).statut === 404, "son lien d'avant ne sert plus");
await faireVenir("Zoé");
await e.waitForSelector("[data-places-gratuites='6']");
vrai((await e.locator("[data-offrir]").count()) === 0 && decodeURIComponent(await e.getAttribute("[data-lui-dire]", "href")).includes("offert aux 8 premiers"), "il reste des places : Zoé n'a qu'à venir, rien à payer");
await vue(e, "6-places-gratuites");
vrai((await commencer({ prenom: "Noé", code: recu }, "10.0.0.9")).statut === 200, "et le code de Noé marche");

// ─── trois par connexion, et jamais une de trop ───
const memes = [];
for (let k = 0; k < 4; k++) memes.push((await commencer({ offre: true }, "10.0.0.5")).statut);
vrai(memes.join() === "200,200,200,429" && (await reste()) === 3, "trois places par connexion et par jour");
const d = await page("10.0.0.6");
await jusquAuSelfie(d, "Kilian");
const ensemble = await Promise.all(Array.from({ length: 7 }, (_, k) => commencer({ offre: true }, `10.0.1.${k}`)));
vrai(ensemble.filter((x) => x.statut === 200).length === 3 && (await reste()) === 0, "sept personnes au même instant pour trois places : trois l'ont");

// ─── toutes prises ───
await d.click("[data-vers-payer]");
await d.waitForSelector("[data-complet=tout]");
vrai(!(await d.evaluate(() => localStorage.getItem("clikme-mini"))), "la dernière est partie pendant son selfie : on le lui dit");
await vue(d, "4-complet");
await d.click("[data-continuer-payer]");
vrai((await d.textContent("[data-payer]")).includes("2,99 €"), "et le prix revient, son selfie gardé");
await d.goto(`${P}/`, { waitUntil: "networkidle" });
vrai((await d.locator("[data-prix]").isVisible()) && !(await d.locator(".premiers").isVisible()), "l'accueil redevient comme avant");
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
await b.close();
arreter();
console.log("🥇 Les 50 premiers : tout est bon.");
process.exit(0);
