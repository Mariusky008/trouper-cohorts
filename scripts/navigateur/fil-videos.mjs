// 🎞️ LE FIL DES VIDÉOS DU JOUR, SUR UN IPHONE (lot FV1 ; `app/collection/fil-videos.tsx`, `docs/univers/fil-videos.md`).
// Il tourne contre le faux Supabase, jamais contre la vraie base. Le lecteur YouTube est un faux qui avance d'une seconde
// par seconde, pour voir les autres réagir à leur seconde.
//
// Le fil de tous depuis le lot FV4 (avant : `?fil=videos` l'allumait). Léa ouvre Découvrir :
// - les vidéos du jour, en pleine largeur ; en tête, « Hugo a réagi » ;
// - la première joue : à 0:01, la figurine de Hugo et son 😂 passent ; à 0:01,5, le mot de Zoé ;
// - elle touche ❤️ : sa figurine prend la scène, « Ta figurine a réagi… », « Toi » dans la rangée, et Hugo la verra ;
// - « Dis un mot » : l'accord la première fois, puis son mot passe sur la vidéo et arrive dans la discussion (💬 2) ;
// - le filtre (🍳 cuisine, puis « Tout ») ; « ⤢ Plus grand » ; la vidéo en hauteur ; 💬 ouvre la discussion ;
// - `?fil=pieces` : le fil « de pièce en pièce » revient, et le reste sur ce téléphone ; `?fil=videos` le remet.
// Ni débordement, ni erreur, ni le mot interdit.
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f1f1f1f1-0000-4000-8000-0000000fn0${n}`, jeton: `jeton-fil-videos-nav-0${n}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
const ZOE = qui(3, "Zoé");
const maintenant = new Date().toISOString();
await semer("human_habitants", [LEA, HUGO, ZOE].map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of [LEA, HUGO, ZOE]) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant }]);
}
await json(`${LEA.id}/passions.json`, { passions: ["foot", "cuisine", "jeux"], poids: {}, le: maintenant });
await json(`${LEA.id}/proches.json`, { ids: [HUGO.id] });
await json(`${HUGO.id}/proches.json`, { ids: [LEA.id] });

const v = (id, vues, plus = {}) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues, ...plus });
const SEL = {
  foot: [v("fvFoot00001", 900), v("fvFoot00002", 500), v("fvFoot00003", 100, { hauteur: true })],
  cuisine: [v("fvCuis00001", 300), v("fvCuis00002", 200)],
  humour: [v("fvHumo00001", 5000), v("fvHumo00002", 4000)],
  musique: [v("fvMusi00001", 8000)],
};
for (const t of ["foot", "series", "musique", "jeux", "tele", "humour", "cuisine", "mode", "manga", "animaux", "revisions", "parents"]) await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: SEL[t] ?? [], le: maintenant });

// (avant Léa : Hugo réagit à 0:01, Zoé dit un mot à 0:01,5 — par les routes, comme sur leur téléphone)
const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const VID = "fvHumo00002";
ok((await appel(HUGO, ROUTE, { action: "reagir", id: VID, t: 1, cle: "rire" })).statut === 200, "(Hugo a réagi à 0:01, 😂)");
ok((await appel(ZOE, ROUTE, { action: "dire", id: VID, t: 1.5, texte: "Le passage est fou", accord: true })).statut === 200, "(Zoé a dit un mot à 0:01,5)");

// (un faux lecteur YouTube qui avance d'une seconde par seconde ; `__yt` : ce qu'il joue)
const FAUX_YT = `
window.__yt = [];
window.YT = { Player: function (el, o) {
  const moi = { id: o.videoId, muet: true, etat: -1, parti: false, t0: 0 };
  window.__yt.push(moi);
  const f = document.createElement("iframe");
  f.setAttribute("data-faux", o.videoId);
  el.replaceWith(f);
  const ev = o.events || {};
  const jouer = () => { moi.etat = 1; moi.t0 = Date.now(); ev.onStateChange && ev.onStateChange({ data: 1 }); };
  this.mute = () => { moi.muet = true; };
  this.unMute = () => { moi.muet = false; };
  this.isMuted = () => moi.muet;
  this.setVolume = () => {};
  this.playVideo = jouer;
  this.pauseVideo = () => { moi.etat = 2; ev.onStateChange && ev.onStateChange({ data: 2 }); };
  this.seekTo = () => { moi.t0 = Date.now(); };
  this.loadVideoById = (id) => { moi.id = id; setTimeout(jouer, 30); };
  this.getPlayerState = () => moi.etat;
  this.getCurrentTime = () => (moi.etat === 1 ? (Date.now() - moi.t0) / 1000 : 0);
  this.destroy = () => { moi.parti = true; f.remove(); };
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
const propre = async (nom) => {
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${nom} : rien ne déborde`);
  ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), `${nom} : jamais le mot interdit`);
};

// ═══ LE FIL S'OUVRE ═══
// (🧭 lot FV4 : le fil de tous, sans rien allumer)
await p.goto(`${BASE}/collection#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const filEl = p.locator("[data-fil-videos]");
const cartes = filEl.locator("article[data-video]");
ok(await attendre(async () => (await cartes.count()) === 8, 45000), `Découvrir : le fil des vidéos du jour, pour tous (${await cartes.count()} vidéos)`);
const premiere = cartes.first();
ok((await premiere.getAttribute("data-video")) === VID && /Hugo a réagi/.test(await premiere.locator("[data-raison-texte]").innerText()), "en tête : la vidéo que Hugo a aimée, « Hugo a réagi »");
const boiteVideo = await premiere.locator("[data-fv-video]").boundingBox();
ok(boiteVideo && boiteVideo.width >= 389 && Math.abs(boiteVideo.height - (boiteVideo.width * 9) / 16) < 3, `la vidéo en pleine largeur (${Math.round(boiteVideo?.width ?? 0)} × ${Math.round(boiteVideo?.height ?? 0)})`);
ok(await attendre(async () => /Hugo/.test(await premiere.locator("[data-rangee-texte]").innerText()), 15000), `la rangée : « ${await premiere.locator("[data-rangee-texte]").innerText()} »`);
ok(await attendre(() => p.evaluate((id) => (window.__yt ?? []).some((x) => x.id === id && x.etat === 1 && !x.parti), VID)), "elle joue (une seule dans la page)");

// ═══ LES AUTRES, À LEUR SECONDE ═══
// (la vidéo repart du début, maintenant que ce qui vit sur elle est là)
await p.evaluate(() => (window.__yt ?? []).forEach((x) => (x.t0 = Date.now())));
ok(await attendre(async () => (await premiere.locator("[data-pop]", { hasText: "Hugo" }).count()) === 1, 5000), "à 0:01 : la figurine de Hugo et son 😂 passent sur la vidéo");
ok(/😂/.test(await premiere.locator("[data-pop]").first().innerText().catch(() => "")), "… avec son émoji");
ok(await attendre(async () => /Zoé.*Le passage est fou/.test(await premiere.locator("[data-dit]").first().innerText()), 5000), "à 0:01,5 : le mot de Zoé passe en bas");
await p.screenshot({ path: `${D}/fil-videos-1-replay.png` });
await propre("le fil");

// ═══ LÉA RÉAGIT ═══
await premiere.locator('[data-reagir="coeur"]').click();
ok(await attendre(async () => (await premiere.locator('[data-moment-toi="coeur"]').count()) === 1, 3000), "❤️ : sa figurine prend la scène (le grand moment)");
await p.screenshot({ path: `${D}/fil-videos-2-grand-moment.png` });
ok(await attendre(async () => /Ta figurine a réagi : ceux qui la regarderont après toi le verront/.test(await premiere.locator("[data-note]").innerText()), 5000), "« Ta figurine a réagi : ceux qui la regarderont après toi le verront. »");
ok(/^Toi/.test(await premiere.locator("[data-rangee-texte]").innerText()), `la rangée commence par elle : « ${await premiere.locator("[data-rangee-texte]").innerText()} »`);
const vuParHugo = await appel(HUGO, `${ROUTE}?video=${VID}`);
ok((vuParHugo.details?.avant ?? []).some((a) => a.prenom === "Léa" && a.reactions.some((r) => r.cle === "coeur")), "… et Hugo la verra réagir, à sa seconde");

// ═══ « DIS UN MOT » ═══
await premiere.locator("[data-dire]").fill("Je l’avais dit");
await premiere.locator(".fv-dire button[type=submit]").click();
ok(await attendre(async () => (await premiere.locator("[data-accord]").count()) === 1), "la première fois : l'accord (« 🌍 Lu par tous ceux qui la regardent »)");
await premiere.locator("[data-accord-publier]").click();
ok(await attendre(async () => (await premiere.locator("[data-dit]", { hasText: "Je l’avais dit" }).count()) === 1, 5000), "« Publier » : son mot passe sur la vidéo, signé « Toi »");
ok(await attendre(async () => /💬\s*2/.test(await premiere.locator("[data-discussion-video]").innerText()), 5000), "… et la discussion compte deux mots (💬 2)");
const disc = await appel(HUGO, `/api/direct/discussion-video?video=${VID}`);
ok((disc.discussion?.ecrits ?? []).some((e) => e.texte === "Je l’avais dit"), "… le même mot dans la discussion de la vidéo");
ok((await premiere.locator("[data-discussion-video]").getAttribute("href")) === `/univers/discussion?video=${VID}`, "💬 ouvre la discussion de la vidéo");
await p.screenshot({ path: `${D}/fil-videos-3-mot.png` });

// ═══ LE FILTRE, « PLUS GRAND », LA VIDÉO EN HAUTEUR ═══
await filEl.locator('[data-filtre="cuisine"]').click();
ok(await attendre(async () => (await cartes.count()) === 2 && (await cartes.evaluateAll((l) => l.every((x) => x.getAttribute("data-theme") === "cuisine")))), "🍳 cuisine : ses deux vidéos de cuisine, rien d'autre");
await filEl.locator('[data-filtre="tout"]').click();
ok(await attendre(async () => (await cartes.count()) === 8), "« Tout » : toutes les vidéos reviennent");
const grand = cartes.first().locator("[data-grand]");
await grand.click();
const recadree = await cartes.first().locator("[data-fv-video]").boundingBox();
ok(recadree && Math.abs(recadree.height - (recadree.width * 5) / 4) < 3 && (await grand.getAttribute("aria-pressed")) === "true", `« ⤢ Plus grand » : recadrée en 4:5 (${Math.round(recadree?.width ?? 0)} × ${Math.round(recadree?.height ?? 0)})`);
const haute = filEl.locator('article[data-video="fvFoot00003"]');
await haute.scrollIntoViewIfNeeded();
const bh = await haute.locator("[data-fv-video]").boundingBox();
ok(bh && bh.height > bh.width * 1.5 && (await haute.locator("[data-grand]").count()) === 0, `la vidéo en hauteur prend l'écran en hauteur (${Math.round(bh?.width ?? 0)} × ${Math.round(bh?.height ?? 0)}), sans « Plus grand »`);
await p.screenshot({ path: `${D}/fil-videos-4-hauteur.png` });
await propre("le fil, plus bas");

// ═══ ?fil=pieces : LE FIL « DE PIÈCE EN PIÈCE » REVIENT ═══
await p.goto(`${BASE}/collection?fil=pieces#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
ok(await attendre(async () => (await p.locator("#o-decouvrir .fd").count()) > 0, 30000), "?fil=pieces : le fil « de pièce en pièce » revient");
ok((await p.locator("[data-fil-videos]").count()) === 0, "… et le fil des vidéos est parti");
await p.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
ok(await attendre(async () => (await p.locator("#o-decouvrir .fd").count()) > 0, 30000), "… le choix reste sur ce téléphone");
// ═══ ?fil=videos : LE FIL DES VIDÉOS REVIENT ═══
await p.goto(`${BASE}/collection?fil=videos#decouvrir`, { waitUntil: "domcontentloaded" });
ok(await attendre(async () => (await p.locator("[data-fil-videos] article[data-video]").count()) > 0, 30000) && (await p.locator("#o-decouvrir .fd").count()) === 0, "?fil=videos : le fil des vidéos revient");

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLe fil des vidéos : tout est bon");
process.exit(echecs ? 1 : 0);
