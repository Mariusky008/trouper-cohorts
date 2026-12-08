// 👯 « CE QUE MES PROCHES ONT AIMÉ », DANS UN VRAI NAVIGATEUR (un iPhone) : en haut de « Mes groupes »
// (`proches-ont-aime.tsx`, `FilVideos` avec `proche` ; `docs/univers/mes-groupes.md`), contre le faux Supabase et un faux
// YouTube.
//
// Sam, un proche de Léa, a réagi aujourd'hui à une vidéo du fil et il y a trois jours à une autre. Dans « Mes groupes »,
// tout en haut : « 👯 Ce que mes proches ont aimé », la carte de Sam (sa figurine, « 2 vidéos »). Un toucher : son fil,
// par-dessus tout — « Ce que Sam a aimé », ses deux vidéos seulement, les cartes de Découvrir (« Entrer », les réactions,
// « Dis un mot ») ; la première joue ; sa réaction passe à sa seconde. « ← » : retour à « Mes groupes ».
import crypto from "node:crypto";
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const parisDu = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));
const qui8 = (h) => crypto.createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `4a4a4a4a-0000-4000-8000-0000004a81${String(n).padStart(2, "0")}`, jeton: `jeton-proches-ont-aime-nav-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
const GENS = [LEA, SAM];
const maintenant = new Date().toISOString();
const jour = parisDu(Date.now());
const ilYA3Ms = Date.now() - 3 * 86_400_000;
const ilYA3 = parisDu(ilYA3Ms);
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
await semer("clik_ma_figurine", GENS.map((x) => ({ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of GENS) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
}
await json(`${LEA.id}/proches.json`, { ids: [SAM.id] });
await json(`${SAM.id}/proches.json`, { ids: [LEA.id] });
const v = (id, titre) => ({ id, titre, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues: 1000 });
const AUJ = "pnAujo00001";
const VIEILLE = "pnVieu00001";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"]) {
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(AUJ, "Le chat et le piano"), v("pnAujo00002", "La chute")] : t === "foot" ? [v("pnFoot00001", "Le but")] : [], le: maintenant });
  await json(`decouvrir/selection/${ilYA3}/${t}.json`, { jour: ilYA3, theme: t, jeunes: false, videos: t === "cuisine" ? [v(VIEILLE, "La tarte ratée")] : [], le: maintenant });
}
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
ok((await appel(SAM, "/api/direct/fil-videos", { action: "reagir", id: AUJ, t: 2, cle: "rire" })).statut === 200, "(Sam rit à 0:02 du chat et du piano)");
await json(`decouvrir/fil-aime/${ilYA3}/adultes/${qui8(SAM.id)}.json`, { h: SAM.id, prenom: "Sam", videos: { [VIEILLE]: ilYA3Ms } });

// (un faux lecteur YouTube qui avance d'une seconde par seconde)
const FAUX_YT = `
window.YT = { Player: function (el, o) {
  const moi = { etat: -1, t0: 0 };
  const f = document.createElement("iframe");
  f.setAttribute("data-faux", o.videoId);
  el.replaceWith(f);
  const ev = o.events || {};
  const jouer = () => { moi.etat = 1; moi.t0 = Date.now(); ev.onStateChange && ev.onStateChange({ data: 1 }); };
  this.mute = () => {}; this.unMute = () => {}; this.isMuted = () => true; this.setVolume = () => {};
  this.playVideo = jouer;
  this.pauseVideo = () => { moi.etat = 2; ev.onStateChange && ev.onStateChange({ data: 2 }); };
  this.seekTo = () => { moi.t0 = Date.now(); };
  this.loadVideoById = () => { setTimeout(jouer, 30); };
  this.getPlayerState = () => moi.etat;
  this.getCurrentTime = () => (moi.etat === 1 ? (Date.now() - moi.t0) / 1000 : 0);
  this.destroy = () => { f.remove(); };
  setTimeout(() => ev.onReady && ev.onReady({ target: this }), 60);
} };
window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();
`;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "clikme_habitant", value: LEA.jeton, url: BASE }]);
await ctx.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
await ctx.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
await ctx.addInitScript(() => {
  try {
    window.localStorage.setItem("clikme-tuto-bienvenue", "1");
  } catch {
    /* rien */
  }
});
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(String(e)));
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await p.waitForTimeout(120);
  }
  return false;
};
const texte = async (loc) => (await loc.first().innerText({ timeout: 8000 }).catch(() => "")).replace(/\s+/g, " ").trim();

// ═══ « MES GROUPES » : TOUT EN HAUT, CE QUE MES PROCHES ONT AIMÉ ═══
await p.goto(`${BASE}/collection?v=${Date.now()}&groupes=complet#groupes`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-groupes");
const rang = p.locator("[data-proches-ont-aime]");
ok(await attendre(async () => (await rang.locator("[data-proche-a-aime]").count()) === 1, 30000), "« Mes groupes » : « Ce que mes proches ont aimé »");
const carte = rang.locator("[data-proche-a-aime]").first();
ok(/Ce que mes proches ont aimé/.test(await texte(p.locator(".mg-rubrique").first())), `… tout en haut de la page (« ${await texte(p.locator(".mg-rubrique").first())} »)`);
ok(/Sam/.test(await texte(carte.locator(".mg-t"))) && (await texte(carte.locator("[data-combien]"))) === "2 vidéos" && (await carte.locator(".pa-fig img").count()) === 1, `… la carte de Sam : sa figurine, « ${await texte(carte.locator("[data-combien]"))} »`);
ok(((await carte.locator(".pa-pochette").getAttribute("style")) ?? "").includes(AUJ), "… sa dernière vidéo en vignette");
await p.screenshot({ path: `${D}/proches-ont-aime-1-rangee.png` });

// ═══ SON FIL ═══
await carte.click();
const fil = p.locator(`[data-fil-proche="${qui8(SAM.id)}"]`);
ok(await attendre(async () => (await fil.locator("article[data-video]").count()) === 2, 20000), "un toucher : son fil, ses deux vidéos seulement");
ok(/Ce que Sam a aimé/.test(await texte(fil.locator("[data-tete-proche]"))), `… « ${await texte(fil.locator("[data-tete-proche] b"))} », en haut`);
const ordre = await fil.locator("article[data-video]").evaluateAll((l) => l.map((x) => x.getAttribute("data-video")));
ok(ordre.join() === `${AUJ},${VIEILLE}`, `… la plus récente d'abord (${ordre.join()})`);
const premiere = fil.locator("article[data-video]").first();
ok((await premiere.locator("[data-entrer]").count()) === 1 && (await premiere.locator("[data-reagir]").count()) === 7 && (await premiere.locator("[data-dire]").count()) === 1, "… les cartes de Découvrir : « Entrer », les réactions, « Dis un mot »");
ok((await fil.locator("[data-filtres], [data-reactions-du-moment]").count()) === 0, "… sans filtre ni « Quoi de neuf ? »");
const r = await fil.boundingBox();
ok(r && r.y === 0 && r.height >= 843 && (await p.evaluate(() => getComputedStyle(document.querySelector("[data-fil-proche]")).zIndex)) === "45", "… par-dessus tout, menu compris");
ok(await attendre(() => p.evaluate((id) => Boolean(document.querySelector(`iframe[data-faux="${id}"]`)), AUJ), 10000), "… la première vidéo joue");
ok(await attendre(async () => (await premiere.locator("[data-pop]", { hasText: "Sam" }).count()) === 1, 12000), "… à 0:02, la figurine de Sam et son 😂 passent sur la vidéo");
await p.screenshot({ path: `${D}/proches-ont-aime-2-son-fil.png` });
ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");

// ═══ RETOUR ═══
await fil.locator("[data-retour-proche]").click();
ok(await attendre(async () => (await p.locator("[data-fil-proche]").count()) === 0 && (await rang.count()) === 1), "« ← » : retour à « Mes groupes »");

ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot « exemple »");
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nCe que mes proches ont aimé : tout est bon");
process.exit(echecs ? 1 : 0);
