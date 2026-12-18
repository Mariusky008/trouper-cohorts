// 🪧 LA PANCARTE PLANTÉE À LA SECONDE, DANS UN VRAI NAVIGATEUR (un iPhone) : la carte du fil (`fil-videos.tsx`,
// `pancarte.ts` ; `docs/univers/suite.md`, 2.2), contre le faux Supabase et un faux YouTube.
//
// Léa a planté « Il triche ! » à 0:03. Sam ouvre Découvrir : un 🪧 marque 0:03 sur la barre ; à 0:03, la figurine de Léa
// lève sa pancarte (« Léa · à l’instant »). Sam réagit : sa figurine clignote ; il la touche, écrit « Pas d'accord »,
// « 🪧 Planter à 0:05 », donne son accord : plantée. Puis il l'efface.
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const parisDu = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `4b4b4b4b-0000-4000-8000-0000004b82${String(n).padStart(2, "0")}`, jeton: `jeton-pancarte-nav-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
const GENS = [LEA, SAM];
const maintenant = new Date().toISOString();
const jour = parisDu(Date.now());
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
const v = (id, titre) => ({ id, titre, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues: 1000 });
const VID = "pAncarteN01";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(VID, "Le chat et le piano")] : [], le: maintenant });
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
ok((await appel(LEA, "/api/direct/fil-videos", { action: "planter", id: VID, t: 3, texte: "Il triche !", accord: true })).statut === 200, "(Léa plante « Il triche ! » à 0:03)");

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
await ctx.addCookies([{ name: "clikme_habitant", value: SAM.jeton, url: BASE }]);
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

// ═══ DÉCOUVRIR : LA PANCARTE DE LÉA ═══
const carte = p.locator(`article[data-video="${VID}"]`);
// (la page encore froide peut arriver après 0:03 : on la rouvre une fois)
let levee = false;
for (let essai = 0; essai < 2 && !levee; essai++) {
  await p.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-decouvrir");
  await attendre(async () => (await carte.locator('[data-repere="🪧"]').count()) === 1, 30000);
  levee = await attendre(async () => (await carte.locator("[data-pancarte]").count()) === 1, 12000);
}
ok((await carte.count()) === 1, "Découvrir : la carte de la vidéo");
ok((await carte.locator('[data-repere="🪧"]').count()) === 1, "… un 🪧 marque sa seconde sur la barre");
ok(levee, "… à 0:03, la pancarte se lève");
ok((await texte(carte.locator("[data-pancarte-texte]"))) === "Il triche !", `… « ${await texte(carte.locator("[data-pancarte-texte]"))} »`);
ok(/Léa · à l’instant/.test(await texte(carte.locator(".fv-pancarte-qui"))) && (await carte.locator(".fv-pancarte-qui img").count()) === 1, `… avec son Mini-moi : « ${await texte(carte.locator(".fv-pancarte-qui small"))} »`);
ok((await carte.locator('[data-pancarte-enlever="signaler"]').count()) === 1, "… et « Signaler »");
await p.screenshot({ path: `${D}/pancarte-1-levee.png` });

// ═══ SAM PLANTE LA SIENNE ═══
// (🛋️ lot D2d : on réagit assis)
await carte.locator("[data-entrer]").click();
await attendre(async () => (await carte.locator('[data-reagir="rire"]').count()) === 1);
await carte.locator('[data-reagir="rire"]').click();
const bouton = carte.locator("[data-planter]");
ok(await attendre(async () => /clignote/.test((await bouton.getAttribute("class")) ?? "")), "Sam réagit : son Mini-moi clignote doucement");
// (sa réaction est partie : « Ta figurine a réagi… »)
await attendre(async () => (await carte.locator("[data-note]").count()) === 1, 20000);
await bouton.click();
const feuille = carte.locator("[data-planter-feuille]");
ok(await attendre(async () => (await feuille.count()) === 1), "il la touche : « 3 ou 4 mots »");
await feuille.locator("[data-pancarte-texte-saisi]").fill("Pas d'accord");
const libelle = await texte(feuille.locator("[data-planter-ici]"));
ok(/^🪧 Planter à \d+:\d\d$/.test(libelle), `… « ${libelle} »`);
await feuille.locator("[data-planter-ici]").click();
const accord = carte.locator("[data-accord]");
ok(await attendre(async () => (await accord.count()) === 1), "la première fois : son accord");
await accord.locator("[data-accord-publier]").click();
ok(await attendre(async () => /🪧 Plantée à \d+:\d\d/.test(await texte(carte.locator("[data-note]")))), `plantée : « ${await texte(carte.locator("[data-note]"))} »`);
ok(await attendre(async () => (await carte.locator("[data-pancarte-texte]", { hasText: "Pas d'accord" }).count()) === 1), "… elle se lève tout de suite");
ok((await bouton.count()) === 0, "… une seule par vidéo : son Mini-moi ne la propose plus");
await p.screenshot({ path: `${D}/pancarte-2-plantee.png` });
// (Léa la verra)
const vu = await appel(LEA, `/api/direct/fil-videos?video=${VID}`);
ok((vu.details?.pancartes ?? []).some((x) => x.prenom === "Sam" && x.texte === "Pas d'accord"), "Léa la verra");

// ═══ IL L'EFFACE ═══
await carte.locator('[data-pancarte-enlever="effacer"]').click();
ok(await attendre(async () => /Ta pancarte est enlevée/.test(await texte(carte.locator("[data-note]")))), "« Effacer » : enlevée");
ok(await attendre(async () => (await bouton.count()) === 1), "… il peut en planter une autre");

ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");
ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot « exemple »");
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLa pancarte plantée à la seconde : tout est bon");
process.exit(echecs ? 1 : 0);
