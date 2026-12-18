// 🏠 MA MAISON LES PREMIERS JOURS, COMME EN PRODUCTION (l'audit du 18 décembre 2026, B3 et B18 ;
// `app/collection/ma-maison.tsx`, `app/collection/maison-catalogue.tsx`).
//
// Sur une seconde app, tous les interrupteurs allumés comme en ligne. Zoé s'inscrit ; au 2e jour, sans pièce :
// « Choisis ta pièce » s'ouvre, mais on peut le fermer (✕), et « 🏠 Choisis ta pièce » le rouvre ; pas de « Ma photo du
// moment » avant que l'onglet Figurines s'ouvre (3e jour) ; au 3e jour, elle est là. (`?photos=1` : le format photo.)
import { BASE as BASE_CI, D, F, lancer } from "./commun.mjs";
import { lancerSecondeApp } from "../seconde-app.mjs";

const STOCK = `${F.replace("/rest/v1", "/storage/v1/object")}/figurines-clients`;
const SELFIE = "public/direct/double/content.webp";
let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
};

// (une seconde app, comme en ligne : tous les interrupteurs allumés)
const { base: BASE, arreter } = await lancerSecondeApp({
  port: 3824,
  env: { CLIKME_UNIVERS_POUR_TOUS: "1", CLIKME_MA_MAISON: "1", CLIKME_SALON_DU_DUO: "1", CLIKME_PHOTO_COMMENTEE: "1", CLIKME_PREMIERS_PAS: "1" },
});
void BASE_CI;
const b = await lancer();
const IPHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" };

async function telephone(appareil) {
  const ctx = await b.newContext(appareil);
  // (le lien copié : on le garde au lieu du presse-papiers)
  await ctx.addInitScript(() => {
    window.__copies = [];
    try {
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => void window.__copies.push(t), write: async () => undefined } });
    } catch {
      /* rien */
    }
    navigator.share = async (d) => void window.__copies.push(`${d?.text ?? ""} ${d?.url ?? ""}`);
  });
  const p = await ctx.newPage();
  const erreurs = [];
  p.on("pageerror", (e) => erreurs.push(String(e)));
  return { ctx, p, erreurs };
}
async function passerLesAccueils(p) {
  for (let i = 0; i < 6; i++) {
    const passer = p.locator('[role="dialog"] button').filter({ hasText: /^\s*Passer/, visible: true }).first();
    const plusTard = p.locator("button").filter({ hasText: /^\s*(Plus tard|OK)\s*$/, visible: true }).first();
    if (await passer.count()) await passer.click().catch(() => null);
    else if (await plusTard.count()) await plusTard.click().catch(() => null);
    else return;
    await p.waitForTimeout(500);
  }
}
async function inscrire(p, prenom) {
  await p.waitForSelector(".nf-selfie", { timeout: 60000 });
  await p.locator('.nf-selfie input[name="photo"]').setInputFiles(SELFIE);
  await p.locator('.nf-selfie input[name="moi"]').check();
  await p.locator('.nf-selfie input[name="age"][value="adulte"]').check();
  if (await p.locator('.nf-selfie input[name="ville"]').count()) await p.locator('.nf-selfie input[name="ville"]').fill("Dax");
  await p.locator('.nf-selfie input[name="prenom"]').fill(prenom);
  await p.locator(".nf-selfie .nf-bouton").click();
  await p.waitForSelector(".nf-decouverte .nf-figurine", { timeout: 90000 });
  await p.locator(".nf-gestes .nf-bouton").first().click();
  await p.waitForSelector(".nf-validee", { timeout: 30000 });
}
const idDe = async (ctx) => {
  const jeton = (await ctx.cookies()).find((c) => c.name === "clikme_habitant")?.value;
  return jeton ? (await (await fetch(`${F}/human_habitants?device_token=eq.${jeton}&select=id`)).json())[0]?.id : null;
};


// (le serveur dit son jour ; le téléphone, lui, a noté « inscrit aujourd'hui » : on l'oublie, comme le lendemain)
const vieillirDe = async (id, jours) => {
  const d = new Date(Date.now() - jours * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  await fetch(`${STOCK}/${id}/premiers-pas.json`, { method: "POST", headers: { "content-type": "application/json", "x-upsert": "true" }, body: JSON.stringify({ inscrit_le: d }) });
};

console.log("· Zoé s'inscrit");
const Z = await telephone(IPHONE);
await Z.p.goto(`${BASE}/univers/figurine`, { waitUntil: "domcontentloaded" });
await inscrire(Z.p, "Zoé");
const zoe = await idDe(Z.ctx);
ok(Boolean(zoe), "Zoé a son compte");

console.log("· 2e jour, sans pièce");
await Z.p.evaluate(() => localStorage.removeItem("clikme-inscrit-le"));
await vieillirDe(zoe, 1);
await Z.p.goto(`${BASE}/collection?photos=1#maison`, { waitUntil: "domcontentloaded" });
await passerLesAccueils(Z.p);
const choix = Z.p.locator(".mmc-choix");
// (ses passions d'abord, s'il ne les a pas : « Plus tard »)
const plusTard = Z.p.locator("button").filter({ hasText: /^\s*Plus tard\s*$/, visible: true }).first();
await attendre(async () => (await choix.isVisible()) || (await plusTard.count()) > 0);
if (await plusTard.count()) await plusTard.click();
const vu = await attendre(async () => choix.isVisible());
if (!vu) {
  await Z.p.screenshot({ path: `${D}/ma-maison-premiers-jours-0.png` });
}
ok(vu, "« Choisis ta pièce » s'ouvre");
ok((await Z.p.locator(".mpm").count()) === 0, "pas de « Ma photo du moment » avant l'onglet Figurines");
ok(await choix.locator(".mmc-fermer").isVisible(), "« Choisis ta pièce » a son ✕");
await choix.locator(".mmc-fermer").click();
ok(await attendre(async () => (await choix.count()) === 0 && (await Z.p.locator("[data-sans-piece]").isVisible())), "fermé : « Ton Mini-moi n’a pas encore de pièce », et le bouton pour la choisir");
await Z.p.screenshot({ path: `${D}/ma-maison-premiers-jours-1.png` });
await Z.p.locator("[data-sans-piece] button").click();
ok(await attendre(async () => choix.isVisible()), "« 🏠 Choisis ta pièce » le rouvre");

// (un autre téléphone, déjà au 3e jour : le jour se lit à l'ouverture de l'appli)
console.log("· 3e jour");
const Y = await telephone(IPHONE);
await Y.p.goto(`${BASE}/univers/figurine`, { waitUntil: "domcontentloaded" });
await inscrire(Y.p, "Yann");
const yann = await idDe(Y.ctx);
await Y.p.evaluate(() => localStorage.removeItem("clikme-inscrit-le"));
await vieillirDe(yann, 2);
await Y.p.goto(`${BASE}/collection?photos=1#maison`, { waitUntil: "domcontentloaded" });
ok(await attendre(async () => (await Y.p.locator(".mpm").count()) === 1), "« Ma photo du moment » arrive avec l'onglet Figurines");

ok(Z.erreurs.length + Y.erreurs.length === 0, `aucune erreur dans les pages${[...Z.erreurs, ...Y.erreurs].length ? ` (${[...Z.erreurs, ...Y.erreurs].join(" | ")})` : ""}`);
await b.close();
arreter();
console.log(echecs ? `\n${echecs} échec(s)` : "\nMa maison les premiers jours tient ✓");
process.exit(echecs ? 1 : 0);
