// 📅 LE PETIT CLIKME : L'ABONNEMENT (`docs/univers/album.md` § 22 bis), contre le faux Supabase et le faux Stripe (0 €).
//
// Lina s'abonne depuis l'écran d'achat ; ses crédits arrivent une fois par mois payé, jamais deux ; elle arrête, reprend, arrête ; sa carte
// est refusée ; Tom, 16 ans, ne peut pas ; « Tout effacer » arrête Stripe d'abord, et n'efface rien si Stripe ne répond pas.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM] = ["lina", "tomm"].map((x) => `essai-abos-${x}-0123456789abcdef`);
const ID = { LINA: "a5a5a5a5a5a5", TOM: "a6a6a6a6a6a6" };
const carnet = (id, prenom, role, ami, naissance) => ({ id, prenom, ville: "Dax", naissance, role, roles: { [role]: { le, par: "achat" } }, pretes: [role], amis: [{ id: ami[0], prenom: ami[1], le }] });
await poserCarnet(LINA, carnet(ID.LINA, "Lina", "ange", [ID.TOM, "Tom"], "1990-04"), { ange: costume("ange") });
await poserCarnet(TOM, carnet(ID.TOM, "Tom", "demon", [ID.LINA, "Lina"], "1991-04"), { demon: costume("demon") });
const studio = async (j = LINA) => (await mini(j, "fil", { ami: j === LINA ? ID.TOM : ID.LINA })).fil.studio;
const stripe = (q) => fetch(`${FAUX}/__stripe${q}`).then((r) => r.json());
const passage = () => fetch(`${BASE}/api/cron/mini-abonnements`).then((r) => r.json());
const fiche = (id) => fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_abos/${id}.json`).then((r) => (r.ok ? r.json() : null));
const courriels = async () => (await (await fetch(`${FAUX}/__courriels`)).json()).filter((m) => [m.to].flat().includes("payeur@essai.invalid"));

const b = await lancer();
const erreurs = [];
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("dialog", (x) => x.accept());
const vue = async (nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390 && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/abo-${nom}.png` });
};

// ─── s'abonner ───
vrai((await studio()).abonnement === true && (await studio()).solde === 0, "avant : pas abonnée, aucun crédit");
await p.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=messages]");
await p.click(`[data-fil="${ID.TOM}"]`);
await p.click("[data-changer-ciel]");
await p.click("[data-onglet-ciel=film]");
await p.fill("[data-idee-film]", "On danse sous la pluie");
await p.click("[data-tourner]");
await p.click("[data-autres-prix]");
vrai(/20\scrédits\s+5,99\s€ par mois\s+et le Mini-moi du mois, qui vaut 3\s€/.test(await p.innerText("[data-formule=petite]")) && /40\scrédits\s+9,99\s€ par mois/.test(await p.innerText("[data-formule=grande]")) && (await p.locator("[data-pack]").count()) === 2, "les crédits, puis les deux abonnements");
await p.click("[data-formule=petite]");
await vue("1-choix");
await p.click("[data-continuer]");
const payer = p.locator("[data-payer-credits]");
await p.check("[data-renonce-credits]");
await p.click("[data-accord=parent]");
vrai((await payer.isDisabled()) && (await p.locator("[data-abonnement-majeurs]").count()) === 1, "15 à 17 ans : pas d'abonnement, des crédits à la place");
await vue("2-mineur");
await p.click("[data-accord=majeur]");
vrai(/Payer 5,99\s€ par mois/.test(await payer.innerText()) && (await payer.isEnabled()), "18 ans ou plus : « Payer 5,99 € par mois »");
await vue("3-payer");
await payer.click();
await p.waitForSelector("[data-credits=ok]");
await vue("4-merci");
await p.reload();
await p.waitForSelector("[data-credits=ok]");
vrai((await studio()).solde === 20 && (await studio()).abonnement === false && (await studio()).premier === false, "abonnée : 20 crédits, une seule fois ; on ne lui propose plus de s'abonner");
vrai((await ia()).filter((x) => x.startsWith("STRIPE")).at(-1) === "STRIPE 599 mini-abonnement", "Stripe : 5,99 €");
let mails = await courriels();
vrai(mails.length === 1 && /5,99\s€ par mois/.test(mails[0].text) && /Tu l’arrêtes quand tu veux/.test(mails[0].text) && !mails[0].text.includes(LINA), "la confirmation écrite : le prix, et comment arrêter ; sans son lien privé");
const sAbonner = (j, o = {}) => mini(j, "s-abonner", { formule: "petite", accord: "majeur", renonce: true, ...o });
vrai((await sAbonner(LINA)).statut === 409, "déjà abonnée : pas deux fois");
vrai((await sAbonner(TOM, { accord: "parent" })).statut === 403 && (await sAbonner(TOM, { renonce: undefined })).statut === 400 && (await sAbonner(TOM, { formule: "autre" })).statut === 400, "sans avoir 18 ans, sans la case, une autre formule : refusés");

// ─── mon abonnement : arrêter, reprendre ───
await p.waitForSelector("[data-voir-abonnement]");
await p.click("[data-voir-abonnement]");
await p.waitForSelector("[data-abonnement=actif]");
vrai(/Prochain paiement\s+5,99\s€, le \d+/.test(await p.innerText("[data-abonnement]")), "le prochain paiement, et sa date");
await vue("5-mon-abonnement");
await p.click("[data-arreter-abonnement]");
await p.waitForSelector("[data-abonnement=arrete]");
await vue("6-arrete");
vrai(/est arrêté/.test((await courriels()).at(-1).subject), "l'arrêt est écrit dans un e-mail");
await p.click("[data-reprendre-abonnement]");
await p.waitForSelector("[data-abonnement=actif]");
await p.click("[aria-label=Retour]");
await p.waitForSelector("[data-regle-abonnement]");
await p.locator("[data-regle-abonnement]").scrollIntoViewIfNeeded();
await vue("7-mon-compte");

// ─── les mois passent ───
const { id } = await fiche(ID.LINA);
let r = await passage();
vrai(r.ok && r.relus === 0, "loin de la fin du mois : on ne demande rien à Stripe");
await stripe(`/abo?id=${id}&jours=3.5`);
await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_abos/${ID.LINA}.json`, { method: "POST", headers: { "content-type": "application/json", "x-upsert": "true" }, body: JSON.stringify({ ...(await fiche(ID.LINA)), jusqua: new Date(Date.now() + 3.5 * 86_400_000).toISOString() }) });
mails = await courriels();
r = await passage();
await passage();
vrai((await courriels()).length === mails.length + 1 && /seront pris le/.test((await courriels()).at(-1).text), "trois jours avant : prévenue, une seule fois");
vrai(r.relus === 1 && (await studio()).solde === 20, "trois jours avant : relu, et aucun crédit de plus");
await stripe(`/abo?id=${id}&jours=34&facture=1`);
await passage();
await passage();
vrai((await studio()).solde === 40, "un mois de plus, payé : 20 crédits, une seule fois");
await stripe(`/abo?id=${id}&statut=past_due`);
await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_abos/${ID.LINA}.json`, { method: "POST", headers: { "content-type": "application/json", "x-upsert": "true" }, body: JSON.stringify({ ...(await fiche(ID.LINA)), statut: "past_due" }) });
await p.click("[data-regle-abonnement]");
await p.waitForSelector("[data-abonnement=impaye]");
await vue("8-carte-refusee");
vrai((await mini(LINA, "changer-carte")).url?.endsWith("#abonnement"), "sa carte est refusée : elle peut la changer");
await stripe(`/abo?id=${id}&statut=active`);

// ─── deux pages de paiement ouvertes ; tout effacer ───
await stripe("?paye=0");
await sAbonner(TOM);
await sAbonner(TOM);
vrai((await ia()).filter((x) => x.startsWith("STRIPE EXPIRE")).length === 1, "une deuxième page de paiement ferme la première");
await stripe("?panne=1&paye=1");
vrai((await mini(LINA, "effacer")).statut === 500 && (await mini(LINA, "etat")).carnet?.prenom === "Lina", "Stripe ne répond pas : rien n'est effacé");
await stripe("?paye=1");
vrai((await mini(LINA, "effacer")).efface && (await ia()).includes(`STRIPE ARRET ${id}`) && !(await fiche(ID.LINA)), "« Tout effacer » : l'abonnement s'arrête d'abord");
vrai(!erreurs.length, `aucune erreur dans la page ${erreurs.join(" | ")}`);
await b.close();
