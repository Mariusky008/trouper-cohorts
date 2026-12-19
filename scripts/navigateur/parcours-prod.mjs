// 🧭 LE PARCOURS D'UN NOUVEL INSCRIT, COMME EN PRODUCTION (l'audit du 18 décembre 2026 : « la CI tourne avec tous les
// interrupteurs éteints, ce que voient les vrais utilisateurs est peu testé »).
//
// Sur une seconde app, tous les interrupteurs allumés comme en ligne. Léa s'inscrit sur un iPhone ; au 3e jour (tout est
// ouvert), elle touche chaque onglet du menu, sur un iPhone, un Android, une tablette et un ordinateur. À chaque onglet :
// pas d'erreur dans la page, rien qui déborde sur le côté, jamais le mot interdit, et « Mini-moi » à l'écran, jamais
// « figurine » (`docs/univers/mini-moi.md`). Une capture par appareil et par onglet.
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
  port: 3831,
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
    // (la démo de Pablito d'un onglet qu'on découvre : « Passer »)
    const demo = p.locator(".dp [data-passer-demo]").filter({ visible: true }).first();
    if (await demo.count()) {
      await demo.click().catch(() => null);
      await p.waitForTimeout(400);
      continue;
    }
    const passer = p.locator('[role="dialog"] button').filter({ hasText: /^\s*Passer/, visible: true }).first();
    const plusTard = p.locator("button").filter({ hasText: /^\s*(Plus tard|OK)\s*$/, visible: true }).first();
    if (await passer.count()) await passer.click().catch(() => null);
    else if (await plusTard.count()) await plusTard.click().catch(() => null);
    else return;
    await p.waitForTimeout(500);
  }
}
async function inscrire(p, prenom) {
  // (la démo de Pablito, quand la construction la montre : « Passer »)
  await attendre(async () => (await p.locator(".nf-selfie").count()) > 0 || (await p.locator(".dp [data-passer-demo]").count()) > 0, 60000);
  if (await p.locator(".dp [data-passer-demo]").count()) await p.locator(".dp [data-passer-demo]").first().click();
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

console.log("· Léa s'inscrit");
const L = await telephone(IPHONE);
await L.p.goto(`${BASE}/univers/figurine`, { waitUntil: "domcontentloaded" });
await inscrire(L.p, "Léa");
const lea = await idDe(L.ctx);
ok(Boolean(lea), "Léa a son compte");
await vieillirDe(lea, 2);
const etat = await L.ctx.storageState();

const APPAREILS = {
  iphone: IPHONE,
  android: { viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" },
  tablette: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  ordinateur: { viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1 },
};
const MOT_INTERDIT = new RegExp(["ex", "emple"].join(""), "i");
const erreursTout = [];
for (const [nom, appareil] of Object.entries(APPAREILS)) {
  console.log(`· ${nom}`);
  const T = await telephone({ ...appareil, storageState: etat });
  await T.p.addInitScript(() => localStorage.removeItem("clikme-inscrit-le"));
  await T.p.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
  await passerLesAccueils(T.p);
  const menu = T.p.locator(".mc-nav button").filter({ visible: true });
  ok(await attendre(async () => (await menu.count()) >= 4 && Boolean(await menu.last().boundingBox())), `${nom} : le menu et ses onglets`);
  // (les styles sont bien là : le menu tient sur une ligne, en bas de l'écran)
  const [premier, dernier] = [await menu.first().boundingBox(), await menu.last().boundingBox()];
  const vp = T.p.viewportSize();
  ok(Boolean(premier && dernier) && Math.abs(premier.y - dernier.y) < 8 && dernier.y + dernier.height > vp.height - 160, `${nom} : le menu en bas, sur une ligne (les styles sont posés)`);
  const n = await menu.count();
  for (let i = 0; i < n; i++) {
    const bouton = menu.nth(i);
    const titre = ((await bouton.innerText().catch(() => "")) || `onglet ${i + 1}`).replace(/\s+/g, " ").trim();
    await bouton.click();
    await T.p.waitForTimeout(1500);
    await passerLesAccueils(T.p);
    const { deborde, texte } = await T.p.evaluate(() => ({
      deborde: document.scrollingElement.scrollWidth > window.innerWidth + 1,
      texte: document.body.innerText,
    }));
    ok(!deborde, `${nom} · ${titre} : rien ne déborde`);
    ok(!MOT_INTERDIT.test(texte), `${nom} · ${titre} : jamais le mot interdit`);
    const fig = texte.match(/[^\n]*\bfigurines?\b[^\n]*/i);
    ok(!fig, `${nom} · ${titre} : « Mini-moi », jamais « figurine »${fig ? ` (${fig[0].slice(0, 90)})` : ""}`);
    await T.p.screenshot({ path: `${D}/parcours-prod-${nom}-${i + 1}.png` });
  }
  erreursTout.push(...T.erreurs);
  await T.ctx.close();
}

ok(L.erreurs.length + erreursTout.length === 0, `aucune erreur dans les pages${[...L.erreurs, ...erreursTout].length ? ` (${[...L.erreurs, ...erreursTout].slice(0, 3).join(" | ")})` : ""}`);
await b.close();
arreter();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLe parcours comme en production tient ✓");
process.exit(echecs ? 1 : 0);
