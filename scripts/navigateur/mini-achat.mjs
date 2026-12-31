// 🔓 LE PETIT CLIKME, LOT MC4 (`docs/univers/mini-clikme.md` § 3.7), contre le faux Supabase, ses faux moteurs et son faux Stripe.
//
// Thomas touche un cadenas : un ami vient, il revient au comptoir (un cadenas par semaine), ou tout de suite avec ses crédits (12, ou
// 40 tous les autres) ; il en achète, et revient à ce qu'il voulait. Le trio, lui, se paie 2,99 €, et se fabrique au retour. Et la garde : sans la case, pas de paiement ; pas payé,
// pas de Mini-moi ; payé puis la page fermée, on le retrouve ; un achat ne compte qu'une fois ; son lien privé jamais chez Stripe.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ID_K, ia, kilianPret, mini, poser, poserCarnet, pro, surScene, vrai, versCreer } from "./mini-commun.mjs";

await kilianPret();
const jours = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const THOMAS = "essai-mini-achat-123456789abcdef";
const LEA = "essai-mini-leaa-0123456789abcdef";
const chez = (n) => [{ site: ID_K, nom: "Chez Kilian", avis: "x", le: jours(n) }];
await poserCarnet(THOMAS, { id: "aaaaaaaaaaaa", prenom: "Thomas", ville: "Dax", role: "demon", roles: { demon: { le: jours(3), par: "avis" } }, commerces: chez(3) }, { demon: costume("demon") });
await poserCarnet(LEA, { id: "bbbbbbbbbbbb", prenom: "Léa", ville: "Dax", role: "ange", roles: { ange: { le: jours(0), par: "avis" } }, commerces: chez(0) }, { ange: costume("ange") });
const comptoir = (await pro("avis")).places.comptoir;
const images = async () => (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;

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
  await p.screenshot({ path: `${D}/achat-${nom}.png`, fullPage: true });
};

// ─── les trois façons ───
await p.goto(`${BASE}/m/${THOMAS}`, { waitUntil: "networkidle" });
await versCreer(p);
await surScene(p, "heros");
await p.waitForSelector("[data-a-ouvrir=heros]");
vrai((await p.locator("[data-facon]").evaluateAll((x) => x.map((y) => y.dataset.facon).join())) === "achat,ami,retour" && (await p.textContent("[data-facon=achat]")).match(/12\scrédits \(3\s€\)/), "(52) 12 crédits, ou gratuit avec un ami, ou en y retournant");
await vue("1-facons");
await p.click("[data-facon=retour]");
vrai((await p.textContent("[data-je-reviens]")).includes("Dès maintenant"), "(53) son dernier passage date de trois jours : dès maintenant");
await vue("2-revenir");

// ─── il revient au comptoir ───
await p.goto(`${BASE}/m/comptoir/${comptoir}`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-revenu=gagne]");
await vue("3-te-revoila");
vrai((await mini(THOMAS, "comptoir", { comptoir })).gagne === false, "scanné deux fois : un seul cadenas");
await p.click("[data-choisir-le-mien]");
await p.waitForSelector("[data-ouvrir-lequel=ange]", { timeout: 20_000 });
vrai((await p.textContent("h1")) === "Te revoilà, Thomas !", "il choisit lequel");
await p.click("[data-ouvrir-lequel=ange]");
await p.click("[data-ouvrir-cadenas]");
await p.waitForSelector("[data-il-est-a-toi=ange]", { timeout: 40_000 });
await vue("4-il-est-a-toi");
let c = (await mini(THOMAS, "etat")).carnet;
vrai(c.cles === 0 && Date.parse(c.revenir.quand) > Date.now() + 5 * 86_400_000, "le prochain : dans une semaine");
vrai((await mini(LEA, "comptoir", { comptoir })).gagne === false && (await mini(LEA, "ouvrir", { role: "heros" })).statut === 402, "Léa est venue pour la première fois aujourd'hui : revenir, c'est un autre jour");

// ─── tout de suite, avec ses crédits ───
const sansSous = async (o = {}) => (await mini(THOMAS, "prendre", { role: "heros", ...o })).statut;
vrai((await mini(THOMAS, "acheter", { role: "heros", renonce: true, accord: "majeur" })).statut === 400, "le Héros ne se paie plus en euros");
vrai((await sansSous()) === 402 && (await sansSous({ role: "ange" })) === 409 && (await sansSous({ role: "normal" })) === 400, "sans crédits : non ; l'Ange est déjà à lui ; le trio reste en euros");
let n = await images();
await p.goto(`${BASE}/m/${THOMAS}`, { waitUntil: "networkidle" });
await versCreer(p);
await surScene(p, "heros");
await p.click("[data-facon=retour]");
vrai((await p.textContent("[data-je-reviens]")).includes("À partir de"), "revenir : il dit quand");
await p.getByRole("button", { name: "Retour" }).click();
await p.click("[data-facon=achat]");
await p.waitForSelector("[data-payer=en-avoir]");
vrai((await p.locator("[data-prix]").evaluateAll((x) => x.map((y) => y.dataset.prix).join())) === "12,40", "(54) 12 crédits celui-là, 40 les quatre");
vrai(/Tu en as 0, il t’en manque 12/.test(await p.innerText("[data-mes-credits]")), "ce qui lui manque");
await vue("5-pas-assez");
await p.click("[data-payer]");
await p.waitForSelector("[data-acheter-credits=choix]");
vrai(/Il te manque 12\scrédits/.test(await p.innerText("[data-acheter-credits] h1")) && (await p.getAttribute("[data-pack='20']", "aria-pressed")) === "true" && (await p.getAttribute("[data-aura]", "data-aura")) === "20", "le plus petit achat qui suffit est déjà choisi : il en aura 20");
await vue("5a-avoir-des-credits");
await p.click("[data-continuer]");
await p.click("[data-accord=parent]");
vrai(await p.isDisabled("[data-payer-credits]"), "son âge seul ne suffit pas");
await p.check("[data-un-parent]");
await p.check("[data-renonce-credits]");
await p.click("[data-payer-credits]");
await p.waitForSelector("[data-credits=ok]");
await vue("5a-merci");
await p.click("a.pm-btn");
await p.waitForSelector("[data-payer=credits]");
vrai(/Tu as 20\scrédits, il t’en restera 8/.test(await p.innerText("[data-mes-credits]")), "de retour : ce qu'il voulait l'attend, il n'a plus qu'à le prendre");
await p.click("[data-payer]");
await p.waitForSelector("[data-il-est-a-toi=heros]", { timeout: 60_000 });
vrai((await ia()).filter((x) => x.startsWith("STRIPE")).at(-1) === "STRIPE 500 mini-credits" && (await images()) === n + 1, "(55) 5 € de crédits, son Héros est fabriqué : une image");
vrai((await mini(THOMAS, "mes-credits")).credits.solde === 8, "il lui en reste 8");
vrai(!p.url().includes("#"), "l'adresse est propre : recharger ne reprend rien");
const courriels = async () => (await (await fetch(`${FAUX}/__courriels`)).json()).filter((x) => x.subject === "Ton achat sur Clikme");

// ─── la boutique : la liste des prix, et son solde ───
await p.goto(`${BASE}/m/${THOMAS}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=minis]");
await p.waitForSelector("[data-mon-solde='8']");
await vue("5e-mini-moi");
await p.click("[data-mon-solde]");
await p.waitForSelector("[data-boutique]");
vrai((await p.locator("[data-article]").evaluateAll((x) => x.map((y) => y.dataset.article).join())) === "mini,mouvement,super,rire,quatre,film-normale,film-haute", "tout ce qui se prend, avec son prix ; « tous » n'y est plus : il n'y gagnerait rien");
vrai(/12\scrédits\s+3\s€/.test(await p.innerText("[data-article=mini]")), "les crédits, et les euros");
await vue("5f-boutique");
await p.click("[data-article=quatre]");
await p.waitForSelector("[data-payer=en-avoir]");
vrai(/il t’en manque 20/.test(await p.innerText("[data-mes-credits]")) && (await p.getAttribute("[data-prix='28']", "aria-pressed")) === "true", "les quatre pour rire sont déjà choisis");

// ─── touché deux fois au même instant : payé une fois ───
await poser(`_credits/aaaaaaaaaaaa/offre-a_16.json`, {});
const deux = await Promise.all([mini(THOMAS, "prendre", { role: "detective" }), mini(THOMAS, "prendre", { role: "detective" })]);
vrai(deux.every((x) => [200, 409].includes(x.statut)) && (await mini(THOMAS, "mes-credits")).credits.solde === 12, "deux touchers : 12 crédits, une fois");
vrai((await mini(THOMAS, "prendre", { role: "detective" })).statut === 409 && (await mini(THOMAS, "etat")).carnet.droits.join() === "detective", "il l'attend ; le reprendre : non");

// ─── (24 décembre 2026) après un avis : les deux autres du trio pour 2,99 € ───
const ROSE = "essai-mini-rose-0123456789abcdef";
await poserCarnet(ROSE, { id: "cccccccccccc", prenom: "Rose", ville: "Dax", role: "demon", roles: { demon: { le: jours(0), par: "avis" } }, commerces: chez(0) }, { demon: costume("demon") });
await p.evaluate((j) => localStorage.setItem("clikme-mini", j), ROSE);
await p.goto(`${BASE}/m/${ROSE}`, { waitUntil: "networkidle" });
await versCreer(p);
await surScene(p, "ange");
vrai((await p.textContent("[data-a-ouvrir=ange]")).includes("Toi et ton Ange"), "après un avis : les deux autres ensemble");
await vue("5b-les-deux-autres");
await p.click("[data-facon=achat]");
vrai((await p.textContent("[data-prix='299']")).includes("Toi et ton Ange"), "2,99 € les deux");
await p.click("[data-renonce]");
await p.click("[data-accord=majeur]");
await vue("5c-payer-les-deux");
n = await images();
await p.click("[data-payer]");
await p.waitForSelector("[data-trio-complet]", { timeout: 60_000 });
vrai((await images()) === n + 2 && (await mini(ROSE, "etat")).carnet.roles.length === 3, "payé une fois : les deux sortent ensemble, deux images");
await vue("5d-trio");
const mail = (await courriels()).at(-1);
vrai([mail?.to].flat().includes("payeur@essai.invalid") && mail.text.includes("2,99 €") && mail.text.includes("délai de 14 jours") && !mail.text.includes(ROSE), "la confirmation écrite est partie : le prix, les 14 jours, jamais son lien privé");
const mails = (await courriels()).length;

// ─── pas payé ; payé puis la page fermée ───
await fetch(`${FAUX}/__stripe?paye=0`);
const r = await mini(LEA, "acheter", { role: "normal", renonce: true, accord: "majeur" });
vrai(r.statut === 200 && /\/m\/paye\?commande=[a-z0-9]{16}$/.test(r.url) && !r.url.includes(LEA), "son lien privé ne part pas chez Stripe");
await p.goto(r.url, { waitUntil: "networkidle" });
await p.waitForSelector("[data-paye=non]");
await vue("6-pas-paye");
vrai((await mini(LEA, "etat")).carnet.droits.length === 0 && (await mini(LEA, "ouvrir", { role: "heros" })).statut === 402, "pas payé : rien");
await fetch(`${FAUX}/__stripe?paye=1`);
c = (await mini(LEA, "etat")).carnet;
vrai(c.droits.join() === "normal,demon", "payé 2,99 € puis la page fermée : les deux autres du trio l'attendent à sa visite suivante");
await fetch(r.url);
vrai((await mini(LEA, "etat")).carnet.droits.length === 2 && (await courriels()).length === mails + 1, "le retour rejoué : rien de plus, un seul e-mail");
n = await images();
await p.evaluate((j) => localStorage.setItem("clikme-mini", j), LEA);
await p.goto(`${BASE}/m/${LEA}`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-onglet-mini=minis] [data-a-ouvrir]");
await p.click("[data-onglet-mini=minis]");
await p.waitForSelector("[data-droits]");
await vue("7-deux-a-ouvrir");
await versCreer(p);
await surScene(p, "demon");
await p.click("[data-ouvrir-paye]");
await p.waitForSelector("[data-il-est-a-toi=demon]", { timeout: 40_000 });
vrai((await images()) >= n + 1, "il se fabrique quand elle l'ouvre");
await p.goto(`${BASE}/m/paye?annule=1`, { waitUntil: "networkidle" });
vrai((await p.textContent("[data-paye=non]")).includes("Rien n’a été payé"), "annulé : rien n'a été payé");
vrai((await fetch(`${BASE}/m/dax`, { redirect: "manual" })).headers.get("location")?.endsWith("/ville/dax"), "les anciennes adresses /m/<ville> vont toujours au catalogue");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🔓 Le petit ClikMe, lot 4 : tout est bon.");
