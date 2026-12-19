// 💬 « VOUS FERIEZ QUOI ? » DEPUIS WHATSAPP, SANS COMPTE, DANS UN VRAI NAVIGATEUR — lot DV2b (`docs/univers/bons-plans.md`
// § 6, maquette validée le 18 décembre 2026, écran 15), contre le faux Supabase.
//
// Lou hésite devant sa photo (son ange et son démon ont parlé) et a demandé à Noé, son proche. Elle demande aussi sur
// WhatsApp : le lien `/vous-feriez-quoi/<id>` (le même si elle le redemande). Sami l'ouvre sans compte : la photo, les deux
// bulles, la question, trois camps ; son prénom, un toucher (😈), « Merci ! », « 📸 Crée ton Mini-moi ». Rouvert : sa
// réponse est gardée, il ne peut pas changer. Inès répond 😇. Chez Lou, leurs initiales dans les colonnes, en vert. Lou
// tranche : la page le dit, plus personne ne répond. Un 15-17 ans ne peut pas faire sortir sa question.
import sharp from "sharp";
import { BASE, D, F, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const attendre = async (f, ms = 8000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
};

const qui = (n, prenom) => ({ id: `d2b0d2b0-0000-4000-8000-00000000d20${n}`, jeton: `jeton-vous-feriez-quoi-0${n}`, prenom });
const LOU = qui(1, "Lou");
const NOE = qui(2, "Noé");
const TOM = qui(3, "Tom");
const GENS = [LOU, NOE, TOM];
const maintenant = new Date().toISOString();
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of GENS) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  // (Tom a 16 ans)
  await json(`${x.id}/majeur.json`, x === TOM ? { age: 16, adulte: false, le: maintenant } : { age: 30, adulte: true, le: maintenant });
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant }]);
}
const photo = await sharp({ create: { width: 800, height: 1000, channels: 3, background: { r: 200, g: 120, b: 60 } } }).jpeg().toBuffer();
const PL = "louverdict01";
const PT = "tomverdict01";
const QUESTION = "Une deuxième part de tarte ou je reste sage ?";
const jusqua = new Date(Date.now() + 20 * 3600_000).toISOString();
await deposer(`photos-commentees/${PL}.jpg`, photo, "image/jpeg");
await json(`photos-commentees/${PL}.json`, { h: LOU.id, prenom: "Lou", texte: "Tu as déjà fait du sport cette semaine. Une fois.", texte2: "La tarte ne va pas se manger toute seule.", qui: "ange-demon", ton: null, ia: true, cree: maintenant, question: { texte: QUESTION, pour: [NOE.id], jusqua } });
await json(`${LOU.id}/photo-commentee/photos.json`, { p: [{ id: PL, cree: maintenant }] });
await deposer(`photos-commentees/${PT}.jpg`, photo, "image/jpeg");
await json(`photos-commentees/${PT}.json`, { h: TOM.id, prenom: "Tom", texte: "Sage.", texte2: "Pas sage.", qui: "ange-demon", ton: null, ia: true, cree: maintenant, question: { texte: "Je sors ce soir ?", pour: [], jusqua } });

const appel = async (x, corps, route = "/api/direct/vous-feriez-quoi") => {
  const r = await fetch(`${BASE}${route}`, { method: "POST", headers: { "content-type": "application/json", ...(x ? { cookie: `clikme_habitant=${x.jeton}` } : {}) }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};

console.log("· 💬 le lien (DV2b)");
const l1 = await appel(LOU, { action: "lien", photo: PL });
ok(l1.statut === 200 && /^w[0-9a-z]{11}$/.test(l1.id ?? ""), `Lou demande le lien de sa question (${l1.statut} ${l1.id ?? l1.error ?? ""})`);
ok((await appel(LOU, { action: "lien", photo: PL })).id === l1.id, "redemandé : le même lien");
ok((await appel(NOE, { action: "lien", photo: PL })).statut === 403, "Noé ne peut pas faire sortir la question de Lou");
ok((await appel(TOM, { action: "lien", photo: PT })).statut === 403, "Tom, 16 ans : sa question reste entre proches");
ok((await appel(null, { action: "lien", photo: PL })).statut === 401, "sans figurine : non");
const ID = l1.id;
ok((await fetch(`${BASE}/vous-feriez-quoi/wzzzzzzzzzzz`)).status === 200, "un lien inconnu : la page le dit (sans planter)");
const og = await fetch(`${BASE}/vous-feriez-quoi/${ID}/opengraph-image`);
ok(og.status === 200 && og.headers.get("content-type") === "image/jpeg", "l'aperçu WhatsApp : une image");
const html = await (await fetch(`${BASE}/vous-feriez-quoi/${ID}`)).text();
ok(/og:image/.test(html) && /Lou hésite\. Tu ferais quoi \?/.test(html), "la page annonce « Lou hésite. Tu ferais quoi ? »");

const b = await lancer();
try {
  console.log("· 👆 Sami répond sans compte");
  const ctxS = await b.newContext({ viewport: { width: 390, height: 844 } });
  const s = await ctxS.newPage();
  await s.goto(`${BASE}/vous-feriez-quoi/${ID}`, { waitUntil: "domcontentloaded" });
  const page = s.locator(`[data-vous-feriez-quoi="${ID}"]`);
  ok(await attendre(async () => (await page.count()) === 1), "la page s'ouvre, sans compte");
  ok((await page.locator("[data-ange]").textContent())?.includes("du sport") && (await page.locator("[data-demon]").textContent())?.includes("La tarte"), "les bulles de son ange et de son démon");
  ok((await page.locator("[data-question]").textContent())?.includes(QUESTION), "sa question");
  ok((await page.locator("[data-camp]").count()) === 3, "trois camps : 😇 · 😈 · 🤤");
  ok(!/exemple/i.test((await s.locator("body").textContent()) ?? ""), "jamais le mot « exemple »");
  await s.screenshot({ path: `${D}/vous-feriez-quoi-1.png` });
  await page.locator("input").fill("Sami");
  await page.locator('[data-camp="demon"]').click();
  ok(await attendre(async () => (await page.locator("[data-mon-camp]").getAttribute("data-mon-camp")) === "demon"), "un toucher : « Merci ! 😈 Tu es avec le démon »");
  ok((await page.locator("[data-creer]").count()) === 1, "… et « 📸 Crée ton Mini-moi »");
  await s.screenshot({ path: `${D}/vous-feriez-quoi-2.png` });
  await s.reload({ waitUntil: "domcontentloaded" });
  ok(await attendre(async () => (await page.locator("[data-mon-camp]").getAttribute("data-mon-camp")) === "demon" && (await page.locator("[data-camp]").count()) === 0), "rouvert : sa réponse est gardée, pas de nouveau choix");
  const re = await s.evaluate(async (id) => (await fetch("/api/direct/vous-feriez-quoi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "repondre", id, camp: "ange", prenom: "Sami" }) })).json(), ID);
  ok(re.question?.monCamp === "demon", "il ne change pas de camp");

  console.log("· 👆 Inès aussi");
  const ctxI = await b.newContext({ viewport: { width: 390, height: 844 } });
  const i = await ctxI.newPage();
  await i.goto(`${BASE}/vous-feriez-quoi/${ID}`, { waitUntil: "domcontentloaded" });
  await i.locator("input").fill("Inès");
  await i.locator('[data-camp="ange"]').click();
  ok(await attendre(async () => (await i.locator("[data-mon-camp]").getAttribute("data-mon-camp")) === "ange"), "Inès : 😇");

  console.log("· 🤔 chez Lou");
  const ctxL = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctxL.addCookies([{ name: "clikme_habitant", value: LOU.jeton, url: BASE }]);
  const lou = await ctxL.newPage();
  await lou.goto(`${BASE}/collection?photos=1#figurines`, { waitUntil: "domcontentloaded" });
  ok(await attendre(async () => (await lou.locator("#o-figurines [data-demander-whatsapp]").count()) === 1, 45000), "« 💬 Demander aussi sur WhatsApp » sous sa question");
  ok((await lou.locator('#o-figurines [data-wa-reponse="demon"]').count()) === 1 && (await lou.locator('#o-figurines [data-wa-reponse="ange"]').count()) === 1, "Sami chez le démon, Inès chez l'ange, en vert (par WhatsApp)");
  ok((await lou.locator('#o-figurines [data-wa-reponse="demon"]').getAttribute("title"))?.startsWith("Sami"), "… avec leur prénom");
  await lou.screenshot({ path: `${D}/vous-feriez-quoi-3-lou.png` });

  console.log("· ⚖️ Lou tranche");
  ok((await appel(LOU, { action: "trancher", id: PL, verdict: "demon" }, "/api/direct/photo-commentee")).statut === 200, "(Lou tranche : 😈)");
  await s.reload({ waitUntil: "domcontentloaded" });
  ok(await attendre(async () => (await page.locator("[data-verdict]").getAttribute("data-verdict")) === "demon"), `la page le dit : « ${await page.locator("[data-verdict]").textContent().catch(() => "")} »`);
  const ctxT = await b.newContext({ viewport: { width: 390, height: 844 } });
  const t = await ctxT.newPage();
  await t.goto(`${BASE}/vous-feriez-quoi/${ID}`, { waitUntil: "domcontentloaded" });
  ok(await attendre(async () => (await t.locator("[data-verdict]").count()) === 1 && (await t.locator("[data-camp]").count()) === 0), "tranché : plus personne ne répond");
  const tard = await t.evaluate(async (id) => (await fetch("/api/direct/vous-feriez-quoi", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "repondre", id, camp: "deux", prenom: "Zoé" }) })).status, ID);
  ok(tard === 409, "… même par la route");
} finally {
  await b.close();
}

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nTout est bon.");
