// 💬 LA QUESTION DU JOUR, EN VISITE (`docs/univers/ma-maison.md`, section 19 ; le lot M5, deuxième partie) — sur un
// iPhone, contre le faux Supabase.
//
// Ce matin, Léa a répondu à sa question du jour (« En vacances, tu es plutôt… » : « 🏔️ Montagne »). Sam, son proche,
// entre chez elle : « 💬 La question du jour de Léa » ; la question, ses réponses à toucher, « Réponds d'abord : tu
// découvriras ensuite la réponse de Léa » — et la sienne, cachée. Il touche « 🏖️ Plage », « Répondre » : « Toi : 🏖️
// Plage », « Léa : 🏔️ Montagne ». Léa rentre : « 💬 Sam a répondu à ta question du jour » ; « 💬 Ta question du jour » :
// « Sam : 🏖️ Plage ». Zoé, qui n'est pas sa proche, ne peut pas y répondre ; une réponse hors des choix est refusée.
// Ni erreur, ni le mot « exemple ».
import sharp from "sharp";
import { poserPiece } from "../piece-en-hauteur.mjs";
import crypto from "node:crypto";
import { BASE, D, F, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const cleProfil = (h) => crypto.createHash("sha256").update(`clikme-profil:${h}`).digest("hex").slice(0, 16);

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await semer("admins", [{ user_id: ADMIN }]);
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const session = {
  access_token: "faux-admin",
  token_type: "bearer",
  expires_in: 86400,
  expires_at: Math.floor(Date.now() / 1000) + 86400,
  refresh_token: "faux",
  user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} },
};
const qui = (n, prenom) => ({ id: `4a150a15-0000-4000-8000-00000000ee0${n}`, jeton: `jeton-ma-maison-question-0${n}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
const ZOE = qui(3, "Zoé");
for (const x of [LEA, SAM, ZOE]) x.cle = cleProfil(x.id);
await semer("human_habitants", [LEA, SAM, ZOE].map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const maintenant = new Date().toISOString();
const assise = await sharp({ create: { width: 800, height: 1200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect y="250" width="400" height="350" rx="60" fill="#7a3e2a"/><circle cx="200" cy="170" r="150" fill="#f0c8a0"/></svg>`), left: 200, top: 400 }])
  .png()
  .toBuffer();
const fiche = (h) => ({ version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${h}/perso/v1/assise.png` } }, historique: [{ version: 1, le: maintenant, raison: "« C’est moi ! »", style: "collection-1" }] });
for (const x of [LEA, SAM, ZOE]) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  await json(`${x.id}/perso/v1/fiche.json`, fiche(x.id));
  await json(`${x.id}/perso/fiche.json`, fiche(x.id));
  await deposer(`${x.id}/neutre-essai.png`, assise, "image/png");
  await json(`profils/${x.cle}.json`, { h: x.id });
}
await semer(
  "clik_ma_figurine",
  [LEA, SAM, ZOE].map((x) => ({ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/neutre-essai.png`, parle: `${x.id}/neutre-essai.png`, prete_le: maintenant })),
);
await json(`${LEA.id}/proches.json`, { ids: [SAM.id] });
await json(`${SAM.id}/proches.json`, { ids: [LEA.id] });
// (sa pièce : le salon, ses emplacements)
await poserPiece(deposer, "salon", {
  fond: "#4a5a6e",
  sol: "#6a5040",
  le: maintenant,
  emplacements: {
    tele: [0.32, 0.2, 0.36, 0.15],
    etagere: [0.76, 0.1, 0.2, 0.34],
    cadres: [[0.06, 0.44, 0.1, 0.09]],
    table: [0.44, 0.78, 0.14, 0.05],
    places: [
      { x: 0.3, y: 0.86, hauteur: 0.3 },
      { x: 0.7, y: 0.86, hauteur: 0.3 },
    ],
  },
});
await json(`${LEA.id}/ma-piece/piece.json`, { piece: "salon", le: maintenant });
// (sa dernière visite chez elle : il y a deux heures)
await json(`${LEA.id}/ma-piece/vu.json`, { le: Date.now() - 2 * 3600_000 });
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const mois = jour.slice(0, 7);
await json(`${LEA.id}/journal/${mois}.json`, { entrees: [{ type: "question", le: maintenant, cle: "vacances", question: "En vacances, tu es plutôt…", texte: "🏔️ Montagne" }] });

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
const tel = async (q, admin = false) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
  await ctx.addCookies([{ name: "clikme_habitant", value: q.jeton, url: BASE }, ...(admin ? [{ name: "sb-127-auth-token", value: `base64-${b64(session)}`, url: BASE }] : [])]);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && erreurs.push(m.text()));
  return p;
};
const attendre = async (p, f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await p.waitForTimeout(120);
  }
  return false;
};
const texte = async (loc) => (await loc.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
const repondre = (p, cle, t) => p.evaluate(async ([cle, t]) => {
  const r = await fetch("/api/direct/ma-piece", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "repondre", chez: cle, texte: t }) });
  return { statut: r.status, j: await r.json().catch(() => ({})) };
}, [cle, t]);

// ═══ SAM ENTRE CHEZ LÉA ═══
const sam = await tel(SAM);
await sam.goto(`${BASE}/univers/chez/${LEA.cle}?piece=1`, { waitUntil: "domcontentloaded" });
const scene = sam.locator('.mmc-visite[data-visite="ouvert"] .mmc-scene');
const puce = scene.locator('[data-geste="question"]');
// (🚪 la maquette, section 23 : on frappe d'abord, sa figurine ouvre)
ok(await attendre(sam, async () => (await scene.locator('[data-geste="frapper"]').count()) === 1), "sa porte : « ✊ Toc toc »");
await scene.locator('[data-geste="frapper"]').click();
ok(await attendre(sam, async () => (await scene.locator("[data-porte]").count()) === 0), "… on entre");
ok(await attendre(sam, async () => /❓ Question/.test(await texte(puce)) && (await puce.getAttribute("title")) === "💬 La question du jour de Léa"), "« ❓ Question » en bas (« La question du jour de Léa »)");
await sam.screenshot({ path: `${D}/ma-maison-question-1-puce.png` });
await puce.click();
const bulle = scene.locator('.mmc-bulle[data-bulle="question"]');
ok(await attendre(sam, async () => /En vacances, tu es plutôt…/.test(await texte(bulle))), "… la question");
ok((await bulle.locator("[data-choix]").count()) === 4, "… ses quatre réponses à toucher");
ok(/Réponds d’abord : tu découvriras ensuite la réponse de Léa/.test(await texte(bulle)), "« Réponds d'abord : tu découvriras ensuite la réponse de Léa »");
const avant = await sam.evaluate(async (cle) => (await (await fetch(`/api/direct/ma-piece?chez=${cle}`)).json()).visite?.question, LEA.cle);
ok((await bulle.locator("[data-sa-reponse]").count()) === 0 && avant?.cle === "vacances" && !("saReponse" in avant), "… la sienne, cachée (ni à l'écran, ni envoyée)");
ok((await scene.locator('.mmc-actions-visite [data-geste="surprise"]').isVisible()), "… « Une surprise » reste en bas");
await bulle.locator('[data-choix="🏖️ Plage"]').click();
ok((await bulle.locator('[data-choix="🏖️ Plage"]').getAttribute("aria-pressed")) === "true", "« 🏖️ Plage » choisi");
await sam.waitForTimeout(300);
await sam.screenshot({ path: `${D}/ma-maison-question-2-repondre.png` });
await bulle.locator("[data-repondre]").click();
ok(await attendre(sam, async () => /Toi : 🏖️ Plage/.test(await texte(bulle.locator("[data-ma-reponse]")))), "« Répondre » : « Toi : 🏖️ Plage »");
ok(/Léa : 🏔️ Montagne/.test(await texte(bulle.locator("[data-sa-reponse]"))), "… puis « Léa : 🏔️ Montagne »");
await sam.screenshot({ path: `${D}/ma-maison-question-3-decouverte.png` });
const horsChoix = await repondre(sam, LEA.cle, "Les deux");
ok(horsChoix.statut === 400 && /Choisis une des réponses/.test(horsChoix.j.error ?? ""), "une réponse hors des choix : refusée");
await bulle.getByRole("button", { name: "Fermer" }).click();
ok(await attendre(sam, async () => (await bulle.count()) === 0), "✕ : la bulle se ferme");
await sam.reload({ waitUntil: "domcontentloaded" });
ok(await attendre(sam, async () => (await puce.count()) === 1 && (await scene.locator("[data-porte]").count()) === 0), "Sam revient : il a déjà frappé aujourd'hui (la porte est ouverte), la question est toujours là");
await puce.click();
ok(await attendre(sam, async () => /Toi : 🏖️ Plage/.test(await texte(bulle)) && /Léa : 🏔️ Montagne/.test(await texte(bulle))), "… avec sa réponse et celle de Léa");

// ═══ ZOÉ, QUI N'EST PAS SA PROCHE ═══
const zoe = await tel(ZOE);
await zoe.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
const refus = await repondre(zoe, LEA.cle, "🏖️ Plage");
ok(refus.statut === 403, `Zoé ne peut pas y répondre (${refus.statut})`);

// ═══ LÉA RENTRE ═══
const lea = await tel(LEA, true);
// (🧭 menu à 4, lot L4 : l'humeur, « Pendant ton absence » et « Mes proches » sont mis de côté ; `?maison=complete` les remet sur ce téléphone)
await lea.goto(`${BASE}/univers/maison?maison=complete`, { waitUntil: "domcontentloaded" });
const chez = lea.locator('.mmc-scene[data-piece="salon"]');
ok(await attendre(lea, async () => /Sam a répondu à ta question du jour/.test(await texte(chez.locator("[data-arrivee]"))), 10000), "💬 « Sam a répondu à ta question du jour »");
await lea.screenshot({ path: `${D}/ma-maison-question-4-arrivee.png` });
ok(await attendre(lea, async () => (await chez.locator("[data-arrivee]").count()) === 0, 12000), "… l'arrivée finie");
// (✨ « Ma figurine », 25 novembre 2026 : chez elle, la page s'épure — sa question du jour est dans « Pendant ton absence »)
await chez.locator('[data-geste="absence"]').click();
const sienne = lea.locator('.acm-toujours [data-geste="question"]');
ok(await attendre(lea, async () => /❓ Question/.test(await texte(sienne))), "« Pendant ton absence » : « ❓ Question », sa question du jour");
await sienne.click();
const reponses = chez.locator('.mmc-bulle[data-bulle="question"]');
ok(await attendre(lea, async () => /En vacances, tu es plutôt…/.test(await texte(reponses)) && /Sam : 🏖️ Plage/.test(await texte(reponses.locator("[data-reponse]")))), "… « Sam : 🏖️ Plage »");
await lea.screenshot({ path: `${D}/ma-maison-question-5-reponses.png` });
await lea.reload({ waitUntil: "domcontentloaded" });
await lea.waitForTimeout(4000);
ok(!/a répondu à ta question du jour/.test(await lea.evaluate(() => document.body.innerText)), "elle revient : déjà vu, plus d'annonce");

// ═══ ❓ ELLE N'A PAS ENCORE RÉPONDU ═══
// (22 novembre 2026, « je n'ai pas comme sur la maquette : … questions » — sa question est là même si elle n'y a pas
// encore répondu : on répond, et l'on découvrira la sienne en revenant)
// (« vacances » reste au journal, répondue il y a deux jours : sinon, les jours où le hasard lui redonne « vacances »
// comme question du jour — le 16 décembre 2026 —, la réponse de Sam de tout à l'heure y serait déjà)
await json(`${LEA.id}/journal/${mois}.json`, { entrees: [{ type: "question", le: new Date(Date.now() - 2 * 86_400_000).toISOString(), cle: "vacances", question: "En vacances, tu es plutôt…", texte: "🏔️ Montagne" }] });
const sansElle = await sam.evaluate(async (cle) => (await (await fetch(`/api/direct/ma-piece?chez=${cle}`)).json()).visite?.question, LEA.cle);
ok(Boolean(sansElle?.q) && sansElle.attente === true && !("maReponse" in sansElle) && !("saReponse" in sansElle), `elle n'a pas encore répondu : sa question du jour est là quand même (« ${sansElle?.q} »), la sienne absente`);
const choix = sansElle?.choix?.[0] ?? "Des pâtes";
const r2 = await repondre(sam, LEA.cle, choix);
ok(r2.statut === 200, `… Sam peut y répondre (« ${choix} »)`);
await sam.reload({ waitUntil: "domcontentloaded" });
ok(await attendre(sam, async () => (await puce.count()) === 1), "… « ❓ Question » toujours en bas");
await puce.click();
ok(await attendre(sam, async () => new RegExp(`Toi : ${choix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(await texte(bulle)) && /Léa n’a pas encore répondu : tu découvriras sa réponse en revenant/.test(await texte(bulle.locator("[data-pas-encore]")))), "… « Toi : … », « Léa n'a pas encore répondu : tu découvriras sa réponse en revenant »");
const apres = await sam.evaluate(async (cle) => (await (await fetch(`/api/direct/ma-piece?chez=${cle}`)).json()).visite?.question, LEA.cle);
ok(apres?.maReponse === choix && !("saReponse" in apres), "… et la sienne n'est toujours pas envoyée");

for (const p of [lea, sam]) ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot « exemple »");
ok(!erreurs.length, `aucune erreur${erreurs.length ? ` : ${erreurs.slice(0, 3).join(" | ")}` : ""}`);

await b.close();
console.log(echecs ? `\n${echecs} ÉCHEC(S)` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
