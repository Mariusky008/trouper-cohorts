// 🧰 CLIKME PRO — TOUS LES MÉTIERS (`src/lib/direct/serie-pro-metiers.ts`, 23 décembre 2026), contre le faux Supabase.
//
// Une hypnothérapeute : sa semaine s'écrit pour un cabinet (pas un produit), avec les deux règles du bien-être et de la
// santé (aucune promesse de guérison ; le secret de ceux qui consultent). Puis « Créer ma série » : les familles de métiers.
import { BASE, D, F, lancer } from "./commun.mjs";

const R = `${BASE}/api/site-internet/pro/serie`;
const FAUX = F.replace("/rest/v1", "");
const echec = (m) => {
  console.error(`❌ ${m}`);
  process.exit(1);
};
const vrai = (c, m) => (c ? console.log(`✅ ${m}`) : echec(m));
const ID_K = "eeeeeeee-0000-4000-8000-000000000008";
const K = "cabinet-aurelia-dax";
await fetch(`${F}/human_vitrine_sites`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify([{ id: ID_K, slug: K, channel: "letter", business_name: "Cabinet Aurélia", city: "Dax", activite: "Hypnothérapeute", address: "", pro_token: "jeton-test", published: true, diagnostic: {}, metadata: { serie_pro: true }, gallery_photos: [], services: [], assistant_kb: {} }]),
});
const pro = async (slug, action, plus = {}, token = "jeton-test") => {
  const r = await fetch(R, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, token, action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const ia = async () => (await (await fetch(`${FAUX}/__ia`)).json()).filter((x) => typeof x === "string");
const sharp = (await import("sharp")).default;
const PHOTO = `data:image/jpeg;base64,${(await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 120, g: 140, b: 160 } } }).jpeg().toBuffer()).toString("base64")}`;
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

// ─── la série d'Aurélia, hypnothérapeute ───
await pro(K, "commencer", { nom: "Cabinet Aurélia", metier: "Hypnothérapeute" });
let s = await serieLancee(K);
vrai(Boolean(s.lancee) && s.commerce.metier === "Hypnothérapeute", "la série d'Aurélia (hypnothérapeute) est lancée");
let r = await pro(K, "photo", { photo: PHOTO });
r = await pro(K, "ecrire");
const consigne = (await ia()).filter((x) => x.startsWith("GTEXTE") && x.includes("Cabinet Aurélia")).pop() ?? "";
vrai(r.statut === 200 && consigne.includes("son métier : Hypnothérapeute"), "✍️ sa semaine s'écrit pour une hypnothérapeute");
vrai(consigne.includes("le cabinet, un fauteuil") && !consigne.includes("(un produit, un objet, le lieu)"), "✍️ la photo montre le cabinet, pas un produit");
vrai(/aucune promesse de résultat, de guérison/.test(consigne) && /LE SECRET : jamais un mot sur la raison pour laquelle un client ou un patient consulte/.test(consigne), "🛡️ aucune promesse de guérison ; le secret de ceux qui consultent");

// ─── « Créer ma série » : les familles de métiers ───
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
await p.goto(`${BASE}/commerce?creer=1`, { waitUntil: "networkidle" });
if (!(await p.isVisible("#ap-nom"))) await p.click("[data-creer]");
await p.waitForSelector("#ap-nom");
vrai((await p.textContent("label[for='ap-nom']")).includes("entreprise"), "📱 « Le nom de votre entreprise »");
vrai((await p.locator("[data-famille]").count()) === 5 && (await p.isVisible("[data-metier='Boulangerie']")), "📱 cinq familles ; les commerces d'abord");
await p.click("[data-famille='sante']");
await p.click("[data-metier='Hypnothérapeute']");
vrai((await p.inputValue("#ap-metier")) === "Hypnothérapeute", "📱 Bien-être et santé → « Hypnothérapeute » d'un toucher");
await p.click("[data-famille='artisan']");
vrai(await p.isVisible("[data-metier='Plombier']"), "📱 les artisans");
await p.screenshot({ path: `${D}/metiers-1-creer.png` });
vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= 390, "📱 rien ne déborde");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🧰 Tous les métiers : tout est bon.");
