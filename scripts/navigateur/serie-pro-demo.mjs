// 🎬 CLIKME PRO — LA DÉMO DEVANT UN PRO (`src/lib/direct/serie-pro-demo-serveur.ts`, § 12.16 du cahier), contre le faux
// Supabase et ses faux moteurs (rien ne part, rien ne coûte).
//
// Réservée à l'admin. Le téléphone du propriétaire : prénom, métier, selfie, photo de chez lui, l'accord → sa troupe (lui,
// son Ange, son Démon ; pas de client fidèle) → l'épisode 1 monté et joué, « La suite lundi… » → son WhatsApp. Puis la page
// de l'épisode : « Je veux la suite » donne la série au pro (un nouveau jeton, l'ancien ne marche plus, la semaine gratuite
// recommence, le client fidèle arrive), une seule fois.
import { BASE, D, F, lancer } from "./commun.mjs";

const R = `${BASE}/api/site-internet/pro/serie`;
const echec = (m) => {
  console.error(`❌ ${m}`);
  process.exit(1);
};
const vrai = (c, m) => (c ? console.log(`✅ ${m}`) : echec(m));
const pro = async (slug, token, action, plus = {}) => {
  const r = await fetch(R, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, token, action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const sharp = (await import("sharp")).default;
const SELFIE = await sharp({ create: { width: 300, height: 400, channels: 3, background: { r: 210, g: 170, b: 140 } } }).jpeg().toBuffer();
const LIEU = await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 200, g: 140, b: 60 } } }).jpeg().toBuffer();

// sans être admin : rien
const sans = await fetch(`${BASE}/api/admin/humain/serie-pro/demo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prenom: "Nina", metier: "Fleuriste" }) });
vrai(sans.status === 401 || sans.status === 403, "🔒 sans être admin : pas de démo");
vrai((await fetch(`${BASE}/api/serie-pro/demo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton: "faux" }) })).status === 404, "🔒 « Je veux la suite » avec un faux jeton : rien");

// l'admin, sur son téléphone
const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await fetch(`${F}/admins`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ user_id: ADMIN }]) });
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@essai.invalid", app_metadata: {}, user_metadata: {} } };
const b = await lancer();
const erreurs = [];
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await c.addCookies([{ name: "sb-127-auth-token", value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`, url: BASE }]);
const p = await c.newPage();
p.on("pageerror", (e) => erreurs.push(e.message));
await p.goto(`${BASE}/admin/humain/serie-pro`, { waitUntil: "networkidle" });
await p.click("[data-lien-demo]");
await p.waitForSelector("[data-demo-infos]");
await p.fill("[data-demo-prenom]", "Marc");
await p.fill("[data-demo-metier]", "Hypnothérapeute");
await p.setInputFiles("[data-demo-selfie]", { name: "selfie.jpg", mimeType: "image/jpeg", buffer: SELFIE });
await p.setInputFiles("[data-demo-lieu]", { name: "lieu.jpg", mimeType: "image/jpeg", buffer: LIEU });
vrai(await p.isDisabled("[data-demo-tourner]"), "🎬 sans son accord : on ne tourne pas");
await p.check("[data-demo-accord]");
await p.screenshot({ path: `${D}/demo-1-infos.png` });
await p.click("[data-demo-tourner]");
await p.waitForSelector("[data-demo-fabrique]");
await p.waitForTimeout(1500);
await p.screenshot({ path: `${D}/demo-2-fabrique.png` });
await p.waitForSelector("[data-demo-pret]", { timeout: 120_000 });
await p.screenshot({ path: `${D}/demo-3-pret.png` });
await p.click("[data-demo-jouer]");
await p.waitForSelector("[data-demo-toile]");
await p.waitForTimeout(2500);
await p.screenshot({ path: `${D}/demo-4-film.png` });
await p.waitForSelector("[data-demo-fin]", { timeout: 90_000 });
await p.waitForFunction(() => document.querySelector("[data-demo-envoyer]")?.getAttribute("data-lien"), null, { timeout: 40_000 });
const lien = await p.getAttribute("[data-demo-envoyer]", "data-lien");
vrai(/\/serie-pro\/episode\/[A-Za-z0-9_-]+$/.test(lien), "📤 l'épisode 1 est rangé, son lien est prêt");
vrai(await p.isDisabled("[data-demo-envoyer]"), "📤 sans son numéro : rien ne part");
await p.fill("[data-demo-numero]", "06 12 34 56 78");
await p.evaluate(() => (window.open = (u) => ((window.__ouvert = u), null)));
await p.click("[data-demo-envoyer]");
const wa = await p.evaluate(() => window.__ouvert);
vrai(wa.startsWith("https://wa.me/33612345678?text=") && decodeURIComponent(wa).includes(lien), "💬 son WhatsApp s'ouvre avec le lien de son épisode (06… → 336…)");
await p.screenshot({ path: `${D}/demo-5-fin.png` });

// ce que la démo a fait, côté serveur
const site = (await (await fetch(`${F}/human_vitrine_sites?select=id,slug,pro_token,metadata,business_name`)).json()).find((x) => x.metadata?.serie_pro_demo);
vrai(site && site.business_name === "Chez Marc" && site.metadata.serie_pro_demo.length === 24, "🎬 une vraie série : « Chez Marc », avec son jeton de démo");
let r = await pro(site.slug, site.pro_token, "etat");
const roles = r.serie.personnages.map((x) => x.role).sort().join(",");
vrai(roles === "ange,demon,patron" && r.serie.personnages.find((x) => x.role === "patron").nom === "Marc", "🎭 sa troupe : lui (Marc), son Ange, son Démon ; pas de client fidèle à payer");
vrai(r.serie.demo && !r.serie.demo.reclamee && r.serie.lancee, "🎬 la série est lancée, pas encore à lui");
const ancien = site.pro_token;

// la page de son épisode, sur son téléphone : « Je veux la suite »
const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const q = await c2.newPage();
q.on("pageerror", (e) => erreurs.push(e.message));
await q.route("https://pro.clikme.fr/**", (x) => x.fulfill({ status: 200, contentType: "text/html", body: "<p data-sa-serie>Ma série</p>" }));
await q.goto(lien, { waitUntil: "networkidle" });
await q.waitForSelector("[data-suite-demo]");
vrai((await q.textContent("[data-suite-demo]")).includes("Marc, ta série a commencé"), "🎬 sous l'épisode : « Marc, ta série a commencé », sa semaine à suivre");
await q.screenshot({ path: `${D}/demo-6-suite.png` });
await q.click("[data-je-veux-la-suite]");
await q.waitForURL(/pro\.clikme\.fr\/[A-Za-z0-9_-]{12}$|\/p\//, { timeout: 20_000 });
const nouveau = q.url().split("/").pop();
vrai(nouveau && nouveau !== ancien, "✋ « Je veux la suite » : il arrive dans SA série, avec un nouveau lien privé");
vrai((await pro(site.slug, ancien, "etat")).statut >= 400, "🔒 le téléphone du propriétaire n'y entre plus");
r = await pro(site.slug, decodeURIComponent(nouveau), "etat");
const lancee = Date.parse(r.serie.lancee);
vrai(r.statut === 200 && r.serie.demo.reclamee && Date.now() - lancee < 60_000, "📅 sa semaine gratuite commence maintenant");
vrai(r.serie.personnages.some((x) => x.role === "client" && x.fabrication === "a-fabriquer"), "🎭 le client fidèle rejoint sa troupe (fabriqué chez lui)");
await q.goto(lien, { waitUntil: "networkidle" });
vrai(!(await q.$("[data-suite-demo]")) && (await q.$("[data-episode-public]")), "🎬 ensuite, la page de l'épisode reste une page d'épisode");
const jetonDemo = site.metadata.serie_pro_demo;
vrai((await fetch(`${BASE}/api/serie-pro/demo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton: jetonDemo }) })).status === 409, "🔒 une seule fois");

await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🎬 La démo devant un pro : tout est bon.");
