// 🔑 LE PETIT CLIKME, LOT AL2 : MON COMPTE (`docs/univers/album.md` § 3.6), contre le faux Supabase et le faux Resend (rien ne part).
//
// Après sa première histoire, on lui propose de garder son Mini-moi avec son e-mail. Un code à six chiffres, et c'est fait ; sur
// un téléphone neuf, « J'ai déjà un Mini-moi » le lui rend, avec son album. Et la garde : un e-mail inconnu reçoit la même réponse
// et aucun code, cinq essais au plus, un code ne sert qu'une fois, un e-mail ne passe pas d'un Mini-moi à l'autre en silence, et
// « Tout effacer » efface aussi le compte.
import fs from "node:fs";
import { BASE, D, F, lancer } from "./commun.mjs";
import { FAUX, mini, poserCarnet, poster, vrai } from "./mini-commun.mjs";

const [KILIAN, ROSE] = ["essai-mini-kili-0123456789abcdef", "essai-mini-rose-0123456789abcdef"];
const MAIL = "kilian@essai.invalid";
const le = new Date(Date.now() - 86_400_000).toISOString();
const costume = fs.readFileSync("public/mini/costumes/normal.webp");
const carnet = (id, prenom) => ({ id, prenom, ville: "Dax", essaiAlbum: true, role: "normal", roles: { normal: { le, par: "avis" } }, commerces: [{ site: "x", nom: "Chez Kilian", avis: "x", le }] });
await poserCarnet(KILIAN, carnet("aaaaaaaaaaaa", "Kilian"), { normal: costume });
await poserCarnet(ROSE, carnet("cccccccccccc", "Rose"), { normal: costume });
const etat = async (j) => (await mini(j, "etat")).carnet;
const courriels = async (a) => (await (await fetch(`${FAUX}/__courriels`)).json()).filter((m) => [m.to].flat().includes(a));
const dernierCode = async (a) => /\d{6}/.exec((await courriels(a)).at(-1).subject)[0];
const sansLien = (action, plus) => poster("/api/mini", { action, ...plus });

const b = await lancer();
const erreurs = [];
const telephone = async () => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  p.on("dialog", (d) => void d.accept());
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(200);
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  const t = (await p.innerText("body")).toLowerCase();
  vrai(l <= 390 && !t.includes("figurine") && !t.includes("exemple"), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/compte-${nom}.png`, fullPage: true });
};

// ─── la proposition, après la première histoire ───
const p = await telephone();
await p.goto(`${BASE}/m/${KILIAN}?album=1`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-demande-mini]");
vrai(!(await p.locator("[data-proposer-compte]").count()), "rien de collé : on ne lui demande rien");
vrai(!(await p.locator("[data-regle-figurant]").count()), "les réglages ne sont plus sous l'album");
await p.click("[data-demande-mini]");
await p.fill("[data-texte-histoire]", "De Naples !");
await p.click("[data-coller]");
await p.waitForSelector("[data-proposer-compte]");
await vue(p, "1-proposer");
await p.click("[data-garder-avec-email]");

// ─── l'e-mail et son code ───
await p.waitForSelector("[data-email]");
await vue(p, "2-mon-compte");
await p.fill("[data-email]", `  ${MAIL.toUpperCase()} `);
await p.click("[data-envoyer-code]");
await p.waitForSelector("[data-code]");
let code = await dernierCode(MAIL);
await vue(p, "3-code");
await p.fill("[data-code]", code === "000000" ? "111111" : "000000");
await p.click("[data-valider-code]");
await p.waitForFunction(() => document.body.innerText.includes("Ce n’est pas le bon code"));
vrai((await etat(KILIAN)).compte.email === "", "un mauvais code : rien n'est gardé");
await p.fill("[data-code]", code);
await p.click("[data-valider-code]");
await p.waitForSelector("[data-email-garde]");
vrai((await etat(KILIAN)).compte.email === MAIL, "le bon code : son e-mail garde son Mini-moi");

// ─── ses coordonnées et ses réglages ───
await p.fill("[data-ma-ville]", "Bordeaux");
await p.fill("[data-mon-tel]", "12");
await p.click("[data-garder-profil]");
await p.waitForFunction(() => document.body.innerText.includes("Ce numéro n’a pas l’air juste"));
await p.fill("[data-mon-tel]", "06 39 98 00 01");
await p.click("[data-garder-profil]");
await p.waitForFunction(() => document.querySelector("[data-garder-profil]").textContent.includes("C’est noté"));
let c = await etat(KILIAN);
vrai(c.ville === "Bordeaux" && c.compte.tel === "33639980001" && c.prenom === "Kilian", "sa ville et son téléphone changent");
await p.click("[data-regle-figurant]");
await p.waitForSelector("[data-regle-figurant][aria-checked=true]");
const range = async (v) => (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_figurants/v-${v}/aaaaaaaaaaaa.json`)).ok;
await mini(KILIAN, "profil", { prenom: "Kilian", ville: "Dax", tel: "" });
vrai((await range("dax")) && !(await range("bordeaux")), "il déménage : les commerçants le trouvent dans sa nouvelle ville seulement");
await vue(p, "4-compte-garde");
await p.click("[aria-label=Retour]");
await p.waitForSelector("[data-nb-histoires]");
vrai(!(await p.locator("[data-proposer-compte]").count()), "c'est fait : on ne le lui propose plus");

// ─── un téléphone neuf ───
const neuf = await telephone();
await neuf.goto(`${BASE}/m/retrouver`, { waitUntil: "networkidle" });
await vue(neuf, "5-retrouver");
await neuf.fill("[data-email]", MAIL);
await neuf.click("[data-envoyer-code]");
await neuf.waitForSelector("[data-code]");
for (let i = 0; i < 30 && (await courriels(MAIL)).length < 2; i++) await neuf.waitForTimeout(200);
vrai((await courriels(MAIL)).length === 2, "le code est parti");
code = await dernierCode(MAIL);
await neuf.fill("[data-code]", code);
await neuf.click("[data-valider-code]");
await neuf.waitForSelector("[data-onglet-mini=moi]", { timeout: 20_000 });
await neuf.click("[data-onglet-mini=moi]");
vrai((await neuf.locator("[data-histoire]").count()) === 1, "son Mini-moi et son album sont revenus");
vrai(!neuf.url().includes(KILIAN) && Boolean(await etat(KILIAN)), "un nouveau lien, l'ancien marche toujours");
vrai((await sansLien("retrouver", { email: MAIL, code })).statut === 400, "un code ne sert qu'une fois");

// ─── la garde ───
const inconnu = await sansLien("retrouver-code", { email: "personne@essai.invalid" });
const connu = await sansLien("retrouver-code", { email: MAIL });
vrai(JSON.stringify(inconnu) === JSON.stringify(connu), "e-mail connu ou non : la même réponse");
for (let i = 0; i < 30 && (await courriels(MAIL)).length < 3; i++) await p.waitForTimeout(200);
vrai((await courriels("personne@essai.invalid")).length === 0, "un inconnu ne reçoit rien");
code = await dernierCode(MAIL);
const faux = code === "000000" ? "111111" : "000000";
const [a1, a2] = [await sansLien("retrouver", { email: MAIL, code: faux }), await sansLien("retrouver", { email: "personne@essai.invalid", code: faux })];
vrai(a1.statut === 400 && a1.error === a2.error, "un mauvais code dit la même chose dans les deux cas");
for (let i = 0; i < 4; i++) await sansLien("retrouver", { email: MAIL, code: faux });
vrai((await sansLien("retrouver", { email: MAIL, code })).statut === 400, "cinq essais ratés : même le bon code ne vaut plus rien");
vrai((await mini(ROSE, "code", { email: MAIL })).statut === 429, "trois codes par quart d'heure, pas un de plus");
vrai((await mini(ROSE, "code", { email: "pas-un-mail" })).statut === 400, "une adresse incomplète : refusée");

// (l'e-mail de Kilian, donné chez Rose : le sien s'ouvre, rien n'est écrasé)
await fetch(`${F}/human_habitant_codes?email=eq.${encodeURIComponent(MAIL)}`, { method: "DELETE" });
await mini(ROSE, "code", { email: MAIL });
const r = await mini(ROSE, "poser-email", { email: MAIL, code: await dernierCode(MAIL) });
vrai(r.autre && (await etat(r.autre)).prenom === "Kilian" && (await etat(ROSE)).compte.email === "", "cet e-mail garde déjà un Mini-moi : on l'ouvre, on n'écrase rien");

// ─── tout effacer ───
await p.click("[data-mon-compte]");
await p.click("[data-effacer-mini]");
await p.waitForFunction(() => document.body.innerText.includes("Ce lien n’est plus valable"));
const n = (await courriels(MAIL)).length;
await sansLien("retrouver-code", { email: MAIL });
await p.waitForTimeout(800);
const codes = await (await fetch(`${F}/human_habitant_codes?email=eq.${encodeURIComponent(MAIL)}`)).json();
vrai((await courriels(MAIL)).length === n && codes.length === 0, "« Tout effacer » : le compte et ses codes aussi");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ mon compte : tout va bien");
