// 👥 LES COMPTES DANS L'ADMIN (`src/lib/direct/comptes-serveur.ts`), contre le faux Supabase et son faux Stripe.
//
// Le propriétaire voit les Mini-moi, les séries Pro et l'ancienne appli. Il protège Jade, libère l'e-mail de Fabiano, efface Léo :
// tout Léo part (son lien, son e-mail, ses crédits, sa place chez son amie), et rien d'autre. Une série abonnée : Stripe d'abord ;
// s'il ne répond pas, rien ne part. Un commerce qui était déjà client garde sa page.
import { createHash } from "node:crypto";
import fs from "node:fs";
import { BASE, D, F, lancer } from "./commun.mjs";
import { FAUX, ID_K, K, ia, mini, poser, poserCarnet, poster, pro, vrai } from "./mini-commun.mjs";

const ADMIN = "00000000-0000-4000-8000-0000000ad001";
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const S3 = `${FAUX}/storage/v1/object/figurines-clients`;
const existe = async (c) => (await fetch(`${S3}/${c}`)).status === 200;
const deposer = (c, o) => fetch(`${S3}/${c}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) });
await semer("admins", [{ user_id: ADMIN }]);
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };

// ─── les Mini-moi : Jade et Léo sont amis, Fabiano est seul, Aurélia a les crédits offerts ───
const [JADE, LEO, FABIANO, AURELIA] = ["a1a1a1a1a1a1", "b2b2b2b2b2b2", "c3c3c3c3c3c3", "d4d4d4d4d4d4"];
const lien = (n) => `essai-comptes-${n}-`.padEnd(32, "0");
const compte = (m) => `_comptes/${createHash("sha256").update(`clikme-compte:${m}`).digest("hex")}.json`;
const image = { normal: fs.readFileSync("public/mini/costumes/normal.webp") };
const le = new Date().toISOString();
const un = { ville: "Dax", role: "normal", roles: { normal: { le, par: "achat" } } };
await poserCarnet(lien("jade"), { ...un, id: JADE, prenom: "Jade", email: "jade@essai.invalid", commerces: [{ site: ID_K, nom: "Chez Kilian", avis: "avisjade01", le }], amis: [{ id: LEO, prenom: "Léo", le }] }, image);
await poserCarnet(lien("leo"), { ...un, id: LEO, prenom: "Léo", email: "leo@essai.invalid", amis: [{ id: JADE, prenom: "Jade", le }] }, image);
await poserCarnet(lien("fabiano"), { ...un, id: FABIANO, prenom: "Fabiano", email: "fabiano@essai.invalid" }, image);
await poserCarnet(lien("aurelia"), { ...un, id: AURELIA, prenom: "Aurélia", essaiGestes: true }, image);
for (const [m, id] of [["jade", JADE], ["leo", LEO], ["fabiano", FABIANO]]) await poser(compte(`${m}@essai.invalid`), { id });
await poser(`_credits/${LEO}/achat-x_8.json`, { le });

// ─── les pros : Kilian (né avec sa série, abonné), Élodie (déjà cliente de ClikMe) ───
const ELODIE = "eeeeeeee-0000-4000-8000-000000000009";
const site = (id, slug, nom, plus) => ({ id, slug, channel: "letter", business_name: nom, city: "Dax", activite: "Boulangerie", address: "", pro_token: "jeton-test", published: true, diagnostic: {}, metadata: { serie_pro: true, serie_pro_email: "pro@essai.invalid" }, gallery_photos: [], services: [], assistant_kb: {}, ...plus });
await semer("human_vitrine_sites", [site(ID_K, K, "Chez Kilian"), site(ELODIE, "chez-elodie", "Chez Élodie", { est_client: true })]);
await pro("commencer", { nom: "Chez Kilian", metier: "Boulangerie" });
await poster("/api/site-internet/pro/serie", { slug: "chez-elodie", token: "jeton-test", action: "commencer", nom: "Chez Élodie", metier: "Fleuriste" });
// (payé, mais la page de retour jamais ouverte : l'appli ne sait pas qu'il est abonné, Stripe si)
await pro("abonner");
await deposer("serie-pro/_avis/jetonkilian.json", { site: ID_K });
await deposer("serie-pro/_avis/jetonelodie.json", { site: ELODIE });
await deposer(`serie-pro/${ID_K}/semaines/2026-12-21/semaine.json`, {});

// ─── l'ancienne appli ───
const HUGO = "abababab-0000-4000-8000-000000000e02";
await semer("human_habitants", [{ id: HUGO, device_token: "jeton-hugo-comptes-000001", prenom: "Hugo", email: "hugo@essai.invalid", ville: "Lyon", ville_slug: "lyon", created_at: le }]);

const b = await lancer();
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
p.on("pageerror", (x) => erreurs.push(String(x)));
const vue = async (nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390, `${nom} : rien ne déborde`);
  await p.screenshot({ path: `${D}/comptes-${nom}.png` });
};
const carte = (id) => p.locator(`[data-compte="${id}"]`);
const fini = () => p.waitForFunction(() => !document.querySelector("dialog")?.open && document.querySelector("[data-dit]"), null, { timeout: 30_000 });
const effacer = async (...ids) => {
  for (const id of ids) await carte(id).locator("input").check();
  await p.click("[data-effacer]");
  vrai(await p.isDisabled("[data-confirmer]"), "rien ne part sans « Je comprends que c'est définitif »");
};
const confirmer = async () => {
  await p.check("[data-sur]");
  await p.click("[data-confirmer]");
  await fini();
};

vrai(!(await (await fetch(`${BASE}/admin/humain/comptes`, { redirect: "manual" })).text()).includes("data-compte="), "personne d'autre ne voit les comptes");
await ctx.addCookies([{ name: "sb-127-auth-token", value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`, url: BASE }]);
await p.goto(`${BASE}/admin/humain/codes`, { waitUntil: "networkidle" });
await p.click("[data-vers-comptes]");
await p.waitForSelector("[data-total='4']");
vrai((await carte(AURELIA).getAttribute("data-protege")) === "true" && (await carte(AURELIA).locator("input").isDisabled()), "depuis les codes gratuits ; les crédits offerts sont protégés d'office");

// ─── protéger, libérer ───
await carte(JADE).locator("[data-proteger]").click();
await p.waitForSelector(`[data-compte="${JADE}"][data-protege=true]`);
await carte(FABIANO).locator("[data-liberer]").click();
await p.click("[data-confirmer]");
await fini();
vrai(!(await existe(`mini/${compte("fabiano@essai.invalid")}`)) && (await mini(lien("fabiano"), "etat")).carnet.compte.email === "", "l'e-mail de Fabiano est libre, son Mini-moi est toujours là");

// ─── effacer Léo ───
await vue("1-liste");
await effacer(LEO);
vrai((await p.textContent("[data-credits]")).includes("8 crédits"), "il voit les 8 crédits qui partent");
await vue("2-confirmer");
await confirmer();
await p.waitForSelector("[data-total='3']");
vrai(!(await existe(`mini/${LEO}/carnet.json`)) && !(await existe(`mini/${LEO}/roles/normal/mini.webp`)) && !(await existe(`mini/${compte("leo@essai.invalid")}`)) && !(await existe(`mini/_credits/${LEO}/achat-x_8.json`)), "Léo est parti, son e-mail est libre");
vrai(!(await existe(`mini/_liens/${createHash("sha256").update(`clikme-mini:${lien("leo")}`).digest("hex")}.json`)), "son lien aussi");
const jade = (await mini(lien("jade"), "etat")).carnet;
vrai(jade.prenom === "Jade" && !jade.amis.length && (await existe(`mini/${compte("jade@essai.invalid")}`)), "Jade a tout gardé, sauf Léo");

// ─── une série abonnée ───
await p.click("[data-onglet=pro]");
await p.waitForSelector("[data-total='2']");
await fetch(`${FAUX}/__stripe?panne=1`);
await effacer(ID_K);
await confirmer();
vrai((await p.textContent("[data-dit]")).includes("rien n’est effacé") && (await existe(`serie-pro/${ID_K}/semaines/2026-12-21/semaine.json`)), "Stripe ne répond pas : rien n'est effacé");
await fetch(`${FAUX}/__stripe`);
await effacer(ID_K, ELODIE);
await vue("3-pro");
await confirmer();
await p.waitForSelector("[data-total='0']");
await vue("4-pro-efface");
vrai((await ia()).filter((x) => x.startsWith("STRIPE ARRET")).length === 1, "l'abonnement que l'appli ignorait est arrêté chez Stripe");
const sites = await (await fetch(`${F}/human_vitrine_sites`)).json();
vrai(!sites.some((x) => x.id === ID_K) && sites.find((x) => x.id === ELODIE)?.metadata.serie_pro_email === undefined, "la page de Kilian part ; Élodie, déjà cliente, garde la sienne");
vrai(!(await existe(`serie-pro/${ID_K}/serie.json`)) && !(await existe(`serie-pro/${ID_K}/semaines/2026-12-21/semaine.json`)) && !(await existe("serie-pro/_avis/jetonkilian.json")), "sa série et ses liens aussi");

vrai((await mini(lien("jade"), "etat")).carnet?.commerce === "Chez Kilian" && (await fetch(`${BASE}/m/${lien("jade")}`)).status === 200, "Jade, venue par Kilian, s'ouvre toujours");

// ─── l'ancienne appli ───
await p.click("[data-onglet=ancien]");
await p.waitForSelector("[data-total='1']");
await effacer(HUGO);
await confirmer();
await p.waitForSelector("[data-total='0']");
vrai(!(await (await fetch(`${F}/human_habitants`)).json()).length, "le compte de l'ancienne appli est parti");

// ─── protégé, même en changeant d'avis dans un autre onglet du navigateur ───
await p.click("[data-onglet=mini]");
await p.waitForSelector("[data-total='3']");
await carte(FABIANO).locator("input").check();
await deposer(`comptes-proteges/mini-${FABIANO}.json`, { oui: true });
await p.click("[data-effacer]");
await confirmer();
vrai((await p.textContent("[data-dit]")).includes("protégé") && (await existe(`mini/${FABIANO}/carnet.json`)), "le serveur refuse d'effacer un compte protégé");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("👥 Les comptes : tout est bon.");
