// 🤡 LE PETIT CLIKME : LES MINI-MOI POUR RIRE (`docs/univers/mini-clikme.md` § 3.12), contre le faux Supabase, ses faux moteurs et son
// faux Stripe (0 $).
//
// Rose essaie le bébé (gratuit, un jour, un seul des quatre) : une image, puis son numéro filmé une fois, qui se joue tout seul. Le jour
// passe : il s'en va, et le garder ne refabrique rien. Les quatre d'un coup : 28 crédits. Puis les gardes.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, surScene, tournerRush, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [ROSE, TOM, LEA] = ["rose", "tomm", "leaa"].map((x) => `essai-rire-${x}-0123456789abcdef`);
const ID = { ROSE: "5d5d5d5d5d5d", TOM: "6d6d6d6d6d6d", LEA: "7d7d7d7d7d7d" };
const roles = (...r) => Object.fromEntries(r.map((x) => [x, { le, par: "achat" }]));
const amis = (id, prenom) => [{ id, prenom, le }];
await poserCarnet(ROSE, { id: ID.ROSE, prenom: "Rose", ville: "Dax", role: "normal", roles: roles("normal"), amis: amis(ID.TOM, "Tom") }, { normal: costume("normal") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", role: "heros", roles: roles("heros"), amis: amis(ID.ROSE, "Rose") }, { heros: costume("heros") });
await poserCarnet(LEA, { id: ID.LEA, prenom: "Léa", ville: "Dax", role: "ange", roles: { ange: { le, par: "avis" } } }, { ange: costume("ange") });
const images = async () => (await ia()).filter((x) => x.startsWith("GIMAGE")).length;
const films = async () => (await ia()).filter((x) => x.startsWith("OMNI"));
const jusqua = async (f) => {
  for (let i = 0; i < 40; i++) {
    if (await f()) return true;
    await new Promise((ok) => setTimeout(ok, 300));
  }
  return false;
};
const etat = async (j) => (await mini(j, "etat")).carnet;
const lire = async (id) => (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${id}/carnet.json`)).json();
const deja = { images: await images(), films: (await films()).length };

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/rire-${nom}.png` });
};
const ouvrir = async (j) => {
  await p.goto(`${BASE}/m/${j}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=jouer]");
  await p.evaluate((x) => localStorage.setItem("clikme-mini", x), j);
  await p.click("[data-onglet-mini=jouer]");
  await p.waitForSelector("[data-qui-joue]");
};

// ─── la galerie, puis l'essai ───
await ouvrir(ROSE);
await surScene(p);
vrai((await p.locator(".pm-cr-six.quatre [data-coffre]").evaluateAll((x) => x.map((y) => y.dataset.coffre).join())) === "vieux,bebe,zombie,diva", "« Pour rire » : les quatre, à part des six");
await vue("1-galerie");
await p.click("[data-coffre=bebe]");
await p.waitForSelector("[data-pour-rire=bebe]");
vrai((await p.innerText("[data-le-garder]")).match(/8\scrédits \(2\s€\)/) && (await p.locator("[data-essayer]").count()) === 1, "l'essayer, ou le garder pour 8 crédits");
await vue("2-l-essayer");
await p.click("[data-essayer]");
await p.waitForSelector("[data-il-est-a-toi=bebe]", { timeout: 60_000 });
vrai(/avec toi/.test(await p.innerText("[data-il-est-a-toi]")) && /^Jusqu’à demain, \d+ h \d\d$/.test((await p.innerText("[data-jusqua]")).trim()), "il est avec elle, jusqu'à demain");
vrai((await images()) === deja.images + 1, "une seule image");
const consigne = (await ia()).filter((x) => x.startsWith("GIMAGE")).at(-1);
vrai(/BABY/.test(consigne) && /SAME person/.test(consigne), "la même personne, en bébé");
await vue("3-avec-toi");
vrai(await jusqua(async () => (await films()).length === deja.films + 1), "son numéro se commande");
const f = (await films()).at(-1);
vrai(/360p/.test(f) && / 3s /.test(f) && /tantrum/.test(f), "3 s, 360p, le bébé qui pleure");
vrai(await jusqua(async () => (await etat(ROSE)).gestes.some((g) => g.role === "bebe" && g.geste === "numero")), "il arrive");
await poser(`${ID.ROSE}/gestes/bebe-numero.mp4`, await tournerRush(p, "bebe"), "video/mp4");
await ouvrir(ROSE);
await p.waitForSelector(".pm-joue.la", { timeout: 15_000 });
await vue("4-son-numero");
await p.waitForSelector(".pm-joue", { state: "detached", timeout: 12_000 });
vrai(true, "fini : il se rassoit");
await surScene(p, "bebe");
await p.waitForSelector(".pm-joue.la", { timeout: 15_000 });
vrai((await films()).length === deja.films + 1, "le toucher le rejoue, sans rien refilmer");
vrai((await p.locator("[data-garder-l-essai]").count()) === 1, "« Avec toi jusqu'à demain » : le garder");
await vue("4b-le-garder");

// ─── les gardes de l'essai ───
let r = await mini(ROSE, "essayer-rire", { role: "diva" });
vrai(r.statut === 409 && (await images()) === deja.images + 1, "un seul essai, un seul des quatre");
vrai((await mini(ROSE, "ouvrir", { role: "zombie" })).statut === 402 && (await mini(ROSE, "essayer-rire", { role: "heros" })).statut === 400, "ni par un cadenas, ni un des six");
vrai((await mini(ROSE, "preter", { role: "bebe", oui: true })).statut === 400, "celui de l'essai ne se prête pas");
vrai((await mini(TOM, "acheter", { role: "vieux", accord: "majeur", renonce: true })).statut === 400 && (await mini(TOM, "prendre", { role: "vieux" })).statut === 402, "plus rien pour rire en euros ; et sans crédits, non");

// ─── avec un ami : il ne sait faire que son numéro ───
vrai((await mini(ROSE, "reagir", { ami: ID.TOM, geste: "bisou", role: "bebe" })).statut === 400, "pas de bisou avec le bébé");
r = await mini(ROSE, "reagir", { ami: ID.TOM, geste: "numero", role: "bebe" });
const recu = (await mini(TOM, "fil", { ami: ID.ROSE })).fil.messages.at(-1);
vrai(r.statut === 200 && recu.quoi === "geste" && Boolean(recu.clip), "son numéro part chez Tom, déjà filmé");

// ─── le jour est passé ───
await poser(`_credits/${ID.ROSE}/offre-essai_9.json`, {});
await poser(`_credits/${ID.TOM}/offre-essai_30.json`, {});
const c = await lire(ID.ROSE);
const hier = new Date(Date.now() - 1000).toISOString();
c.roles.bebe.fin = c.essaiRire.fin = hier;
await poser(`${ID.ROSE}/carnet.json`, c);
let e = await etat(ROSE);
vrai(e.role === "normal" && !e.roles.some((x) => x.cle === "bebe") && !e.rire.peut && Boolean(e.rire.essai.image), "il s'en va, elle redevient elle-même ; pas de deuxième essai");
vrai(Boolean((await mini(TOM, "fil", { ami: ID.ROSE })).fil.messages.at(-1).clip), "ce qu'elle a envoyé à Tom reste");
await ouvrir(ROSE);
await vue("5-le-lendemain");
await surScene(p, "bebe");
await p.waitForSelector("[data-pour-rire=bebe]");
vrai(!(await p.locator("[data-essayer]").count()), "le garder, ou rien");
await vue("6-le-garder");
await p.click("[data-le-garder]");
vrai((await p.locator("[data-prix]").evaluateAll((x) => x.map((y) => y.dataset.prix).join())) === "8,28", "8 crédits celui-là, 28 les quatre");
await p.waitForSelector("[data-payer=credits]");
vrai(/Tu as 9\scrédits, il t’en restera 1/.test(await p.innerText("[data-mes-credits]")) && !(await p.locator("[data-renonce]").count()), "ce qu'elle a, ce qu'il lui restera ; pas de page de paiement");
await vue("7-payer");
await p.click("[data-payer]");
await p.waitForSelector("[data-il-est-a-toi=bebe]", { timeout: 60_000 });
vrai((await p.innerText("[data-il-est-a-toi]")).includes("Il est à toi") && (await images()) === deja.images + 1 && (await films()).length === deja.films + 1, "payé : à elle tout de suite, rien ne se refabrique");
vrai((await mini(ROSE, "mes-credits")).credits.solde === 1 && !(await ia()).some((x) => x.startsWith("STRIPE")), "8 crédits de moins, rien chez Stripe");
e = await etat(ROSE);
vrai(e.roles.some((x) => x.cle === "bebe") && e.rire.essai === null, "il est vraiment à elle");
await mini(ROSE, "etat");

// ─── les quatre, sans essai ───
await ouvrir(TOM);
await surScene(p, "vieux");
await p.click("[data-le-garder]");
await p.click("[data-prix='28']");
await p.waitForSelector("[data-payer=credits]");
vrai(/Prendre pour 28\scrédits/.test(await p.innerText("[data-payer]")), "« Prendre pour 28 crédits »");
await p.click("[data-payer]");
await p.waitForSelector("[data-il-est-a-toi=vieux]", { timeout: 60_000 });
e = await etat(TOM);
vrai((await mini(TOM, "mes-credits")).credits.solde === 2 && e.droits.join() === "bebe,zombie,diva" && (await images()) === deja.images + 2, "28 crédits : le premier sort, les trois autres l'attendent");
vrai(/SAME person/.test((await ia()).filter((x) => x.startsWith("GIMAGE")).at(-1)) && (await jusqua(async () => (await films()).length === deja.films + 2)), "et son numéro se filme");
await ouvrir(TOM);
await surScene(p, "diva");
await p.click("[data-ouvrir-paye]");
await p.waitForSelector("[data-il-est-a-toi=diva]", { timeout: 60_000 });
vrai((await etat(TOM)).droits.join() === "bebe,zombie", "chacun quand il l'ouvre");

// ─── ailleurs dans l'appli ───
vrai((await mini("", "commencer", { role: "bebe", prenom: "Zoé", ville: "Dax" })).statut === 400, "le tout premier ne peut pas être un Mini-moi pour rire");
await poser(`_credits/${ID.LEA}/offre-essai_40.json`, {});
r = await mini(LEA, "prendre", { role: "heros", tous: true });
vrai(r.statut === 200 && (await mini(LEA, "mes-credits")).credits.solde === 0, "tous les autres : 40 crédits");
vrai((await etat(LEA)).droits.length === 5, "les cinq autres, aucun pour rire");
vrai((await mini(TOM, "effacer")).statut === 200 && !(await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${ID.TOM}/roles/vieux/mini.webp`)).ok, "tout effacer : eux aussi");
// ─── petit téléphone, et qui joue dans « Moi » ───
await ouvrir(ROSE);
await p.setViewportSize({ width: 360, height: 640 });
await surScene(p, "bebe");
await p.waitForTimeout(400);
await vue("8-petit-en-bas");
vrai(!erreurs.length, `aucune erreur dans la page (${erreurs.join(" | ").slice(0, 300)})`);
await b.close();
console.log("✅ Les Mini-moi pour rire : tout passe.");
