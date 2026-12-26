// 📅 CLIKME PRO — L'ABONNEMENT (29,90 € HT par mois ; `etatAbonnement` dans `src/lib/direct/serie-pro.ts`), contre le faux
// Supabase et son faux Stripe (rien ne part, rien ne coûte ; `CLIKME_PRO_ABONNEMENT=1`).
//
// La route, chez Aurélia : les prix HT encaissés TTC ; l'essai fini → en pause (ce qui fabrique est refusé, le reste
// s'ouvre) ; l'abonnement (35,88 € TTC, vérifié chez Stripe, noté une fois) ; la série qui repart ; « Gérer mon abonnement ».
// Puis l'écran : Compte abonné, le bandeau en pause, l'essai qui finit dans 2 jours.
import { BASE, D, F, lancer } from "./commun.mjs";

const R = `${BASE}/api/site-internet/pro/serie`;
const FAUX = F.replace("/rest/v1", "");
const echec = (m) => {
  console.error(`❌ ${m}`);
  process.exit(1);
};
const vrai = (c, m) => (c ? console.log(`✅ ${m}`) : echec(m));
const ID_K = "eeeeeeee-0000-4000-8000-000000000007";
const K = "chez-aurelia-dax";
await fetch(`${F}/human_vitrine_sites`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify([{ id: ID_K, slug: K, channel: "letter", business_name: "Chez Aurélia", city: "Dax", activite: "Fleuriste", address: "", pro_token: "jeton-test", published: true, diagnostic: {}, metadata: { serie_pro: true }, gallery_photos: [], services: [], assistant_kb: {} }]),
});
const pro = async (slug, action, plus = {}, token = "jeton-test") => {
  const r = await fetch(R, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, token, action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const ia = async () => (await (await fetch(`${FAUX}/__ia`)).json()).filter((x) => typeof x === "string");
const sharp = (await import("sharp")).default;
const SELFIE = `data:image/jpeg;base64,${(await sharp({ create: { width: 300, height: 400, channels: 3, background: { r: 210, g: 170, b: 140 } } }).jpeg().toBuffer()).toString("base64")}`;
const role = (s, r) => s.personnages.find((p) => p.role === r);
const coeurPret = (s) => ["patron", "ange", "demon"].every((r) => role(s, r)?.fabrication === "pret");
async function avancerJusqua(slug, fini, token = "jeton-test") {
  let s;
  for (let i = 0; i < 40; i++) {
    s = (await pro(slug, "avancer", {}, token)).serie;
    if (fini(s)) return s;
  }
  echec(`la fabrique n'a pas fini : ${JSON.stringify(s?.personnages.map((p) => [p.role, p.fabrication, p.erreur ?? ""]))}`);
}
async function serieLancee(slug, token = "jeton-test") {
  const s = (await pro(slug, "etat", {}, token)).serie;
  await pro(slug, "selfie", { id: role(s, "patron").id, selfie: SELFIE, accord: true }, token);
  await avancerJusqua(slug, coeurPret, token);
  return (await pro(slug, "lancer", {}, token)).serie;
}
const cheminSerie = `${FAUX}/storage/v1/object/figurines-clients/serie-pro/${ID_K}/serie.json`;
const ecrire = async (f) => {
  const brut = await (await fetch(cheminSerie)).json();
  await fetch(cheminSerie, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f(brut)) });
};
const jours = (n) => new Date(Date.now() - n * 86_400_000).toISOString();

// ─── la série d'Aurélia : l'essai gratuit ───
await pro(K, "commencer", { nom: "Chez Aurélia", metier: "Fleuriste" });
let s = await serieLancee(K);
vrai(Boolean(s.lancee) && s.aboAllume === true, "la série d'Aurélia est lancée ; l'abonnement est allumé");

// 💶 les prix sont HT, Stripe encaisse le TTC (20 %)
let r = await pro(K, "acheter-credits");
vrai(r.statut === 200 && (await ia()).includes("STRIPE 588 serie-pro-credits"), "💶 5 crédits à 4,90 € HT : 5,88 € TTC chez Stripe");

// ─── l'essai fini : en pause ───
await ecrire((x) => ({ ...x, lancee: jours(8) }));
r = await pro(K, "etat");
vrai(r.statut === 200 && r.serie.lancee, "8 jours plus tard : sa série s'ouvre toujours");
r = await pro(K, "spectacle");
vrai(r.statut === 402 && /en pause/.test(r.error), "⏸️ en pause : le spectacle est refusé (402)");
r = await pro(K, "annonce-nouvelle", { mode: "bord" });
vrai(r.statut === 402, "⏸️ en pause : pas de nouvelle annonce");
r = await pro(K, "avis-invitation");
vrai(r.statut === 402, "⏸️ en pause : pas de nouvelle invitation à laisser un avis");
r = await pro(K, "annonces");
vrai(r.statut === 200, "⏸️ en pause : ce qu'il a déjà reste visible");

// ─── 🎁 les codes gratuits du propriétaire (§ 12.14) ───
const CODES = `${FAUX}/storage/v1/object/figurines-clients/mini/_codes`;
const poserCode = (code, plus) => fetch(`${CODES}/${code}.json`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ le: new Date().toISOString(), pour: "", ...plus }) });
for (const [code, plus] of [["AAAABBB2", {}], ["AAAABBB3", { pro: "mois" }], ["AAAABBB4", { pro: "mois" }], ["AAAABBB5", { pro: "avis" }], ["AAAABBB6", { pro: "spectacle" }], ["AAAABBB7", { pro: "personnage" }], ["AAAABBB8", { pro: "mois" }]]) await poserCode(code, plus);
const stripes = async () => (await ia()).filter((x) => x.startsWith("STRIPE")).length;
const avant = await stripes();
r = await pro(K, "code", { code: "AAAA-BBB2" });
vrai(r.statut === 409 && /Mini-moi/.test(r.error), "🎁 un code de particulier ne marche pas chez un pro");
r = await pro(K, "code", { code: "AAAA-BBB5" });
vrai(r.statut === 409 && /Garde ce code/.test(r.error), "🎁 en pause : un pack attend, le code lui reste");
r = await pro(K, "code", { code: "Je t’offre un mois de ClikMe Pro. Ton code, valable une seule fois : AAAA-BBB3" });
const finOffert = Date.parse(r.serie?.abonnement?.offertJusqua ?? "");
vrai(r.statut === 200 && r.offre === "mois" && finOffert > Date.now() + 27 * 86_400_000 && finOffert < Date.now() + 32 * 86_400_000 && !r.serie.abonnement.id, "🎁 un mois offert (tout le message collé) : un mois, sans abonnement chez Stripe");
vrai(!/en pause/.test((await pro(K, "spectacle")).error ?? ""), "🎁 sa série repart");
vrai((await pro(K, "code", { code: "AAAA-BBB3" })).statut === 404, "🎁 le même code ne sert qu'une fois");
const deux = await Promise.all([1, 2, 3].map(() => pro(K, "code", { code: "AAAA-BBB4" })));
s = (await pro(K, "etat")).serie;
vrai(deux.filter((x) => x.statut === 200).length === 1 && Date.parse(s.abonnement.offertJusqua) > finOffert + 27 * 86_400_000 && Date.parse(s.abonnement.offertJusqua) < finOffert + 32 * 86_400_000, "🎁 un deuxième mois, touché trois fois : un seul s'ajoute, à la suite");
const restants = s.avis?.restants ?? 0, creditsAvant = s.credits ?? 0, offertsAvant = s.offerts ?? 0;
for (const c of ["AAAA-BBB5", "AAAA-BBB6", "AAAA-BBB7"]) r = await pro(K, "code", { code: c });
vrai(r.serie.avis.restants === restants + 30 && r.serie.credits === creditsAvant + 5 && r.serie.offerts === offertsAvant + 1, "🎁 le pack avis (30), les 5 crédits, le personnage de plus");
vrai((await stripes()) === avant, "🎁 rien n'est passé par Stripe : rien ne sera prélevé");
await ecrire((x) => ({ ...x, abonnement: { ...x.abonnement, offertJusqua: jours(1) } }));
vrai((await pro(K, "spectacle")).statut === 402, "🎁 le mois offert est fini : en pause, sans prélèvement");

// ─── l'abonnement ───
r = await pro(K, "abonner");
vrai(r.statut === 200 && r.url.includes("/serie-pro/paye?commande=") && !r.url.includes("jeton-test") && (await ia()).includes("STRIPE 3588 serie-pro-abonnement"), "📅 la page d'abonnement : 29,90 € HT = 35,88 € TTC par mois, son lien privé ne part pas chez Stripe");
const page = await (await fetch(r.url)).text();
vrai(page.includes("Tu es abonné à ClikMe Pro"), "📅 au retour : abonné, vérifié chez Stripe");
await fetch(r.url);
s = (await pro(K, "etat")).serie;
vrai(s.abonnement?.id?.startsWith("sub_") && s.abonnement.statut === "active" && Date.parse(s.abonnement.jusqua) > Date.now() + 25 * 86_400_000 && s.abonnement.commandes.length === 1, "📅 l'abonnement est noté (actif, payé un mois), une seule fois");
r = await pro(K, "abonner");
vrai(r.statut === 400, "📅 déjà abonné : pas de deuxième abonnement");
r = await pro(K, "code", { code: "AAAA-BBB8" });
vrai(r.statut === 409 && /déjà abonné/.test(r.error), "🎁 déjà abonné : le mois offert attend, le code lui reste");
r = await pro(K, "spectacle");
vrai(!/en pause/.test(r.error ?? ""), "📅 abonné : la série repart");
r = await pro(K, "abonnement-gerer", { retour: `${BASE}/autour-de-moi/assistante?site=${K}&k=jeton-test` });
vrai(r.statut === 200 && r.url.startsWith(BASE) && (await ia()).some((x) => x.startsWith("STRIPE PORTAIL cus_")), "⚙️ « Gérer mon abonnement » : la page Stripe de son client");

// ─── l'écran ───
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon|404|media/i.test(x.text()) && erreurs.push(x.text()));
const ouvrir = async () => {
  await p.goto(`${BASE}/autour-de-moi/assistante?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
  await p.waitForSelector("[data-ma-serie]", { timeout: 20_000 });
  await p.click("[data-ma-serie]");
  await p.waitForSelector("nav.barre", { timeout: 20_000 });
};
await ouvrir();
vrai(!(await p.isVisible("[data-bandeau-abonnement]")), "📱 abonné : pas de bandeau dans Ma série");
await p.click("nav.barre button:has-text('Compte')");
await p.waitForSelector("[data-abonnement='abonne']", { timeout: 20_000 });
vrai((await p.textContent("[data-abonnement]")).includes("35,88 € TTC") && (await p.isVisible("[data-gerer-abonnement]")), "📱 Compte : « Tu es abonné », 29,90 € HT (35,88 € TTC), « Gérer mon abonnement »");
await p.screenshot({ path: `${D}/abonnement-1-abonne.png` });
// (en pause)
await ecrire((x) => ({ ...x, abonnement: { ...x.abonnement, statut: "canceled", verifie: new Date().toISOString() } }));
await ouvrir();
await p.waitForSelector("[data-bandeau-abonnement='pause']", { timeout: 20_000 });
vrai((await p.textContent("[data-abonner-bandeau]")).includes("29,90 € HT"), "📱 en pause : le bandeau « Ta série est en pause » et « M'abonner · 29,90 € HT par mois »");
await p.screenshot({ path: `${D}/abonnement-2-pause.png` });
// (à l'essai, 2 jours avant la fin)
await ecrire((x) => ({ ...x, lancee: jours(5), abonnement: undefined }));
await ouvrir();
await p.waitForSelector("[data-bandeau-abonnement='essai']", { timeout: 20_000 });
vrai((await p.textContent("[data-bandeau-abonnement]")).includes("dans 2 jours"), "📱 l'essai finit dans 2 jours : il le voit");
await p.click("nav.barre button:has-text('Compte')");
await p.waitForSelector("[data-abonnement='essai']");
vrai((await p.textContent("[data-abonnement]")).includes("Essai gratuit jusqu’au"), "📱 Compte : « Essai gratuit jusqu'au … »");
await p.screenshot({ path: `${D}/abonnement-3-essai.png` });
vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390, "📱 rien ne déborde");
// (🎁 il tape son code)
await p.click("[data-j-ai-un-code]");
await p.fill("[data-code-saisie]", "AAAA-BBB9");
await p.click("[data-code-valider]");
await p.waitForSelector("text=Ce code ne marche pas");
await p.screenshot({ path: `${D}/abonnement-4-mauvais-code.png` });
await p.fill("[data-code-saisie]", "aaaa-bbb8");
await p.click("[data-code-valider]");
await p.waitForSelector("[data-abonnement='offert']");
vrai((await p.textContent("[data-abonnement]")).includes("Rien ne sera prélevé") && (await p.textContent("[data-code-recu]")).includes("Un mois offert, jusqu’au") && !(await p.isVisible("[data-abonner]")), "📱 « J'ai un code » : offert jusqu'à sa date, rien de prélevé, rien à payer");
await p.screenshot({ path: `${D}/abonnement-5-offert.png` });
vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390, "📱 rien ne déborde");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("📅 L'abonnement ClikMe Pro : tout est bon.");
