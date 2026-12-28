// 🎁 LES CODES GRATUITS (`docs/univers/mini-clikme.md` § 3.9), contre le faux Supabase et ses faux moteurs.
//
// Le propriétaire crée des codes dans son admin et les envoie. Aurélia ouvre son lien : 0 €, son Mini-moi se fabrique sans passer
// par le paiement. La garde : un code ne sert qu'une fois, même à deux au même instant ; un mauvais code n'ouvre rien ; un code
// supprimé ne marche plus ; vingt essais ratés par jour au plus ; personne d'autre que lui ne voit ses codes.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poserCarnet, poster, selfie, surScene, vrai } from "./mini-commun.mjs";

const images = async () => (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await fetch(`${FAUX}/rest/v1/admins`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ user_id: ADMIN }]) });
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };

const b = await lancer();
const erreurs = [];
const page = async () => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  return { ctx, p };
};
const vue = async (p, nom) => {
  await p.waitForTimeout(150);
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390, `${nom} : rien ne déborde`);
  await p.screenshot({ path: `${D}/codes-${nom}.png`, fullPage: true });
};

// ─── chez le propriétaire ───
const { ctx, p: a } = await page();
vrai(!(await (await fetch(`${BASE}/admin/humain/codes`, { redirect: "manual" })).text()).includes("data-creer-codes"), "personne d'autre ne voit ses codes");
await ctx.addCookies([{ name: "sb-127-auth-token", value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`, url: BASE }]);
await a.goto(`${BASE}/admin/humain/codes`, { waitUntil: "networkidle" });
await a.fill("[data-pour]", "Aurélia");
await a.fill("[data-combien]", "4");
await a.click("[data-creer-codes]");
await a.waitForSelector("[data-libres='4']");
await vue(a, "1-admin");
const codes = await a.locator("[data-libre]").evaluateAll((x) => x.map((y) => y.dataset.libre));
vrai(codes.length === 4 && codes.every((c) => /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c)), "quatre codes, faciles à recopier");
vrai(decodeURIComponent(await a.getAttribute("[data-whatsapp]", "href")).includes(`/m?code=${codes[0]}`), "le message porte le lien et le code");
const message = decodeURIComponent(await a.getAttribute("[data-whatsapp]", "href")).split("?text=")[1];
await a.click(`[data-libre="${codes[3]}"] [data-annuler]`);
await a.waitForSelector("[data-libres='3']");

// ─── Aurélia ouvre son lien ───
const { p } = await page();
let n = await images();
await p.goto(`${BASE}/m?code=${codes[0]}`, { waitUntil: "networkidle" });
await p.click("[data-creer-le-mien]");
await p.setInputFiles("[data-fichier-selfie]", { name: "moi.jpg", mimeType: "image/jpeg", buffer: selfie });
await p.fill("[data-mon-prenom]", "Aurélia");
await p.fill("[data-ma-ville]", "Bordeaux");
await p.click("[data-vers-payer]");
await p.waitForSelector("[data-prix] s");
vrai((await p.inputValue("[data-mon-code]")) === codes[0] && (await p.textContent("[data-prix]")).includes("0,00 €") && !(await p.locator("[data-renonce]").count()), "son code est déjà là : 0 €, rien à cocher");
await vue(p, "2-offert");
await p.fill("[data-mon-code]", "");
vrai((await p.isDisabled("[data-payer]")) && (await p.textContent("[data-payer]")).includes("2,99 €"), "sans code : 2,99 €, comme avant");
await vue(p, "3-sans-code");
await p.fill("[data-mon-code]", "abcd-efgh");
await p.waitForFunction(() => document.querySelector("[data-mot-code]")?.textContent.includes("Ce code ne marche pas"));
vrai((await p.textContent("[data-prix]")).trim().endsWith("2,99 €") && !(await p.locator("[data-prix] s").count()) && (await p.isDisabled("[data-payer]")), "un mauvais code : le prix reste à 2,99 €, et il le dit");
await vue(p, "3-mauvais-code");
await p.fill("[data-mon-code]", "Je t’offre ton Mini-moi");
vrai((await p.textContent("[data-mot-code]")).includes("huit lettres"), "un texte sans code : il dit à quoi un code ressemble");
vrai(!(await p.evaluate(() => localStorage.getItem("clikme-mini"))) && (await images()) === n, "un mauvais code n'ouvre rien");
await p.fill("[data-mon-code]", codes[0].toLowerCase().replace("-", " "));
await p.waitForSelector("[data-prix] s");
// (l'erreur du propriétaire, le 24 décembre 2026 : tout le message WhatsApp collé dans le champ)
await p.fill("[data-mon-code]", message);
vrai((await p.inputValue("[data-mon-code]")) === codes[0], "tout le message collé : le code y est retrouvé");
await p.waitForSelector("[data-prix] s");
await p.click("[data-payer]");
await p.waitForSelector("[data-trio-complet]", { timeout: 60_000 });
vrai((await images()) === n + 3 && !(await ia()).some((x) => x.startsWith("STRIPE")), "son trio est né, sans passer par le paiement");
const J = await p.evaluate(() => localStorage.getItem("clikme-mini"));

// ─── une seule fois ───
const nouveau = (code) => poster("/api/mini", { action: "commencer", role: "normal", prenom: "Fabiano", ville: "Dax", code });
vrai((await nouveau(codes[0])).statut === 404, "un code qui a servi ne marche plus");
vrai((await nouveau(codes[3])).statut === 404, "un code supprimé non plus");
const ensemble = await Promise.all([1, 2, 3, 4].map(() => nouveau(codes[1])));
vrai(ensemble.filter((x) => x.statut === 200).length === 1, "quatre personnes au même instant : une seule l'a");
vrai((await mini(J, "utiliser-code", { role: "ange", code: codes[2] })).statut === 409, "un Mini-moi déjà à elle ne gâche pas le code");

// ─── un autre Mini-moi, avec un autre code ───
await p.goto(`${BASE}/m/${J}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await surScene(p, "heros");
await p.waitForSelector("[data-a-ouvrir=heros]");
await p.click("[data-facon=achat]");
n = await images();
await p.fill("[data-mon-code]", codes[2]);
await p.waitForSelector("[data-prix] s");
await vue(p, "4-un-autre");
await p.click("[data-payer]");
await p.waitForSelector("[data-il-est-a-toi=heros]", { timeout: 60_000 });
vrai((await images()) === n + 1, "un code ouvre aussi un autre Mini-moi");

// ─── il voit lesquels ont servi ───
await a.reload({ waitUntil: "networkidle" });
vrai((await a.getAttribute("[data-libres]", "data-libres")) === "0" && (await a.getAttribute("[data-servis]", "data-servis")) === "3" && (await a.textContent(`[data-servi="${codes[0]}"]`)).includes("Aurélia (Bordeaux), Toi, ton Ange et ton Démon"), "il voit qui s'est servi de quel code");
await vue(a, "5-admin-servis");

// ─── (26 décembre 2026) d'autres types : des crédits de film, avec leur prix et leur coût ───
await a.fill("[data-combien]", "2");
await a.click("[data-offre='6']");
vrai(/1,50\s€/.test(await a.textContent("[data-offre='6']")) && (await a.textContent("[data-cout]")).includes("Ces 2 codes te coûtent environ 0,84 $"), "un film : 1,50 €, et ce que deux codes lui coûtent au plus");
await a.fill("[data-combien]", "1");
await a.click("[data-offre='autre']");
vrai(await a.isDisabled("[data-creer-codes]"), "un autre nombre, vide : rien à créer");
await a.fill("[data-autre]", "12");
vrai(/3\s€/.test(await a.textContent("[data-offre='autre']")), "12 crédits : 3 €");
await vue(a, "7-types");
await a.click("[data-creer-codes]");
await a.waitForSelector("[data-libres='1']");
vrai((await a.textContent("[data-offre-du-code]")).includes("12") && decodeURIComponent(await a.getAttribute("[data-whatsapp]", "href")).replace(/\s/g, " ").includes("(3 €)"), "le code et son message disent ce qu'il offre");
await a.waitForFunction(() => document.querySelector("[data-cout]").textContent.includes("si la personne filme"));
vrai((await a.isChecked("[data-offre=trio] input")) && (await a.inputValue("[data-autre]")) === "", "une fois créé, le formulaire repart du trio, avec son coût");
await vue(a, "8-un-code-credits");
const douze = await a.getAttribute("[data-libre]", "data-libre");
const refuse = await mini(J, "utiliser-code", { role: "detective", code: douze });
vrai(refuse.statut === 409 && JSON.stringify(refuse).includes("crédits de film"), "un code de crédits n'ouvre pas un Mini-moi");

// ─── (27 décembre 2026) un seul code pour plusieurs personnes ───
await a.check("[data-plusieurs]");
vrai((await a.inputValue("[data-combien]")) === "30" && (await a.textContent("[data-cout]")).includes("Les 30 premières personnes"), "un seul code pour plusieurs : trente, et ce qu'il coûte au plus");
await a.fill("[data-combien]", "3");
await a.click("[data-creer-codes]");
await a.waitForSelector("[data-places-servies='0']");
const carteTrois = a.locator("[data-libre]", { has: a.locator("[data-places-servies]") });
const trois = await carteTrois.getAttribute("data-libre");
vrai(decodeURIComponent(await carteTrois.locator("[data-whatsapp]").getAttribute("href")).includes("pour les 3 premières personnes"), "son message dit pour combien de personnes");
await vue(a, "11-plusieurs");
const premier = await nouveau(trois);
vrai(premier.statut === 200, "une première personne s'en sert");
const cinq = await Promise.all([1, 2, 3, 4, 5].map(() => nouveau(trois)));
vrai(cinq.filter((x) => x.statut === 200).length === 2, "cinq au même instant, deux places : deux l'ont");
const plein = await poster("/api/mini", { action: "voir-code", code: trois });
vrai(plein.statut === 409 && JSON.stringify(plein).includes("tous ses Mini-moi"), "plus de place : il le dit, et ça redevient payant");
await a.reload({ waitUntil: "networkidle" });
vrai((await a.locator(`[data-servi="${trois}"] [data-places-servies='3']`).count()) === 1, "il voit les trois personnes");
await vue(a, "12-plusieurs-servis");
await a.check("[data-plusieurs]");
await a.fill("[data-combien]", "2");
await a.click("[data-creer-codes]");
await a.waitForSelector("[data-libre] [data-places-servies='0']");
const arrete = await carteTrois.getAttribute("data-libre");
await carteTrois.locator("[data-annuler]").click();
await a.waitForFunction(() => !document.querySelector("[data-libre] [data-places-servies]"));
vrai((await nouveau(arrete)).statut === 404, "supprimé : les places restantes ne marchent plus");

// ─── les codes des pros, à part ───
await a.click("[data-pour-qui=Pros]");
await a.waitForSelector("[data-offre=mois]");
vrai((await a.locator("[data-libre], [data-servi], [data-offre=trio]").count()) === 0, "l'onglet des pros ne montre que les leurs");
await a.click("[data-offre=avis]");
vrai(/9,90\s€ HT/.test(await a.textContent("[data-offre=avis]")) && (await a.textContent("[data-cout]")).includes("au plus 3,99 $"), "un pack avis : 9,90 € HT, et ce qu'il lui coûte au plus");
await vue(a, "9-pros");
await a.click("[data-offre=mois]");
await a.click("[data-creer-codes]");
await a.waitForSelector("[data-libres='1']");
const auPro = decodeURIComponent(await a.getAttribute("[data-whatsapp]", "href"));
vrai(auPro.includes("un mois de ClikMe Pro") && auPro.includes("Rien ne sera prélevé à la fin") && auPro.includes("pro.clikme.fr"), "un mois offert : le message le dit, sans prélèvement");
await vue(a, "10-un-code-pro");
const unMois = await a.getAttribute("[data-libre]", "data-libre");
const chezMoi = await mini(J, "utiliser-code", { role: "detective", code: unMois });
vrai(chezMoi.statut === 409 && JSON.stringify(chezMoi).includes("commerçant"), `un code de pro n'ouvre pas un Mini-moi (${JSON.stringify(chezMoi).slice(0, 160)})`);
await a.click("[data-pour-qui=Particuliers]");
await a.waitForSelector("[data-offre=trio]");

// ─── ceux d'avant le trio : combien, combien ça coûterait, puis il le leur offre ───
const AVANT = "essai-mini-avant-0123456789abcde";
await poserCarnet(AVANT, { id: "abababababab", prenom: "Jade", ville: "Dax", role: "normal", naissances: 1, roles: { normal: { le: new Date().toISOString(), par: "achat" } }, achats: [{ commande: "x", roles: ["normal"], centimes: 299, le: new Date().toISOString() }] }, { normal: fs.readFileSync("public/mini/costumes/normal.webp") });
await a.reload({ waitUntil: "networkidle" });
// (Fabiano a un code servi, pas encore de selfie : son trio est déjà à lui, il ne compte pas)
vrai((await a.getAttribute("[data-trios]", "data-trios")) === "1" && (await a.textContent("[data-trios]")).includes("2 images, soit environ 0,10 $"), "une personne d'avant : deux images, 0,10 $, rien de dépensé");
await vue(a, "6-admin-trio");
n = await images();
await a.click("[data-offrir-trios]");
await a.waitForFunction(() => !document.querySelector("[data-trios]"));
vrai((await mini(AVANT, "etat")).carnet.droits.join() === "ange,demon" && (await images()) === n, "offert : ils l'attendent, aucune image encore");
await mini(AVANT, "ouvrir", { role: "demon" });
vrai((await mini(AVANT, "etat")).carnet.roles.length === 3 && (await images()) === n + 2, "elle ouvre son Démon : son Ange sort avec");
for (let i = 0; i < 20; i++) await nouveau("ABCDEFGH");
vrai((await nouveau("ABCDEFGH")).statut === 429, "trop d'essais ratés : on s'arrête là pour aujourd'hui");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🎁 Les codes gratuits : tout est bon.");
