// 🎮 LES JEUX DANS LA SALLE DU FIL, SUR UN IPHONE (lot FV9 ; `app/collection/fil-videos.tsx`, les jeux des salons
// `app/univers/salons/jeux.tsx` ; `docs/univers/fil-videos.md`, section 14). Il tourne contre le faux Supabase, jamais contre
// la vraie base, avec un faux lecteur YouTube. Hugo et Zoé, sur leur téléphone, passent par les routes.
//
// Le propriétaire, le 29 novembre 2026 : « il manque aussi les 2 jeux ». Léa entre dans la salle (en plein écran) ; Hugo et
// Zoé y sont :
// - 🎮 : « 🙋 Qui est d'accord ? » ou « 🎯 Je te mets au défi » ; elle lance sa phrase ; la carte du jeu s'affiche dans la
//   salle (« Tu demandes ») ; 🎮 attend la fin du jeu ; Hugo et Zoé votent : leurs pancartes 👍 / 👎 au-dessus de leurs
//   fauteuils ; elle vote ; le résultat (« La salle a parlé », les têtes de chaque camp, 😎 / 🤷), puis la carte s'en va ;
// - elle touche Hugo : « 🎯 Je te mets au défi » dans sa fiche ; « Défier Hugo », sa question, « dans 30 s » ; « Tu défies
//   Hugo » ; Hugo répond : 🔒 au-dessus de lui ; le moment de vérité (Zoé tranche) ; « Hugo a trouvé ! », « +10 ».
// Ni débordement, ni erreur, ni le mot interdit.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const lire = async (chemin) => (await fetch(`${STOCK}/figurines-clients/${chemin}`)).json().catch(() => ({}));
const qui8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f9f9f9f9-0000-4000-8000-0000000fe90${n}`, jeton: `jeton-fil-jeux-nav-0${n}`, prenom });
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
await json(`${LEA.id}/proches.json`, { ids: [HUGO.id] });
await json(`${HUGO.id}/proches.json`, { ids: [LEA.id] });
const V = "f9Jeux00009";
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(V, 5000)] : [], le: maintenant });

const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};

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
    await p.waitForTimeout(150);
  }
  return false;
};
const propre = async (nom) => {
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${nom} : rien ne déborde`);
  ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), `${nom} : jamais le mot interdit`);
};


const salleDe = `decouvrir/fil-salles/adultes/${V}`;
const avancer = async (x) => json(`${salleDe}/jeu.json`, { ...(await lire(`${salleDe}/jeu.json`)), ...x });
const qH = qui8(HUGO.id);
const qZ = qui8(ZOE.id);

// ═══ HUGO ET ZOÉ SONT DANS LA SALLE ; ELLE ENTRE ═══
for (const x of [HUGO, ZOE]) await appel(x, ROUTE, { action: "entrer", id: V });
await p.goto(`${BASE}/collection?fil=videos#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const carte = p.locator(`[data-fil-videos] article[data-video="${V}"]`);
ok(await attendre(async () => (await carte.count()) === 1, 45000), "le fil des vidéos s'ouvre");
ok(await attendre(async () => /dans la salle/.test(await carte.locator("[data-rangee-texte]").innerText()), 15000), "Hugo et Zoé sont dans la salle");
ok((await carte.locator("[data-jouer]").count()) === 0, "pas de 🎮 tant qu'elle n'est pas entrée");
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.getAttribute("data-pleine")) === "1" && (await carte.locator(`[data-voir-fiche="${qH}"]`).count()) === 1), "elle entre : la salle en plein écran");
// (ils restent dans la salle : leur fiche se redit, comme quand la vidéo joue chez eux)
const tenir = setInterval(() => {
  for (const x of [HUGO, ZOE]) void appel(x, ROUTE, { action: "entrer", id: V }).catch(() => undefined);
}, 8000);

// ═══ 🙋 « QUI EST D'ACCORD ? » ═══
ok(await attendre(() => carte.locator("[data-jouer]").isVisible(), 5000), "🎮 dans la barre de la salle");
await carte.locator("[data-jouer]").click();
const menu = carte.locator("[data-menu-jeux]");
ok((await menu.locator("[data-lancer-accord]").count()) === 1 && (await menu.locator("[data-lancer-defi-barre]").count()) === 1, "… « 🙋 Qui est d'accord ? » et « 🎯 Je te mets au défi »");
await menu.locator("[data-lancer-accord]").click();
const fa = p.locator("[data-feuille-jeu] [data-feuille-accord]");
ok(await attendre(async () => (await fa.count()) === 1), "🙋 : la feuille s'ouvre (sa phrase, ou un début)");
ok(/Toute la salle vote/.test(await fa.innerText()) && !/salon/i.test(await fa.innerText()), "… « Toute la salle vote » (la salle, pas le salon)");
await p.screenshot({ path: `${D}/fil-jeux-1-feuille.png` });
await fa.locator("input").fill("Ce chat a tout prévu");
await fa.locator("[data-lancer]").click();
const jeu = carte.locator("[data-jeu-salle] .sj-carte");
ok(await attendre(async () => (await p.locator("[data-feuille-jeu]").count()) === 0 && (await jeu.count()) === 1), "« Lancer la question » : la feuille se ferme, la carte du jeu s'affiche dans la salle");
ok(/Tu demandes/.test(await jeu.innerText()) && /Ce chat a tout prévu/.test(await jeu.innerText()), "… « Tu demandes », « Ce chat a tout prévu »");
ok(await carte.locator("[data-jouer]").isDisabled(), "… 🎮 attend la fin du jeu");
const idA = await jeu.getAttribute("data-jeu");
await appel(HUGO, ROUTE, { action: "jeu-voter", id: V, jeu: idA, v: "oui" });
await appel(ZOE, ROUTE, { action: "jeu-voter", id: V, jeu: idA, v: "non" });
ok(await attendre(async () => (await carte.locator(`[data-siege="${qH}"] [data-vote="👍"]`).count()) === 1 && (await carte.locator(`[data-siege="${qZ}"] [data-vote="👎"]`).count()) === 1, 12000), "Hugo et Zoé votent : 👍 au-dessus de Hugo, 👎 au-dessus de Zoé");
await jeu.locator('[data-voter="oui"]').click();
ok(await attendre(async () => (await carte.locator('[data-siege="toi"] [data-vote="👍"]').count()) === 1, 3000), "elle vote 👍 : sa pancarte au-dessus de son fauteuil");
await propre("le vote");
await p.screenshot({ path: `${D}/fil-jeux-2-vote.png` });
await avancer({ fin: Date.now() - 1000 });
ok(await attendre(async () => /La salle a parlé/.test(await jeu.innerText()) && (await jeu.locator("[data-camp]").count()) === 2, 12000), "le résultat : « La salle a parlé », les têtes de chaque camp");
ok(await attendre(async () => (await carte.locator(`[data-siege="${qH}"] [data-vote="😎"]`).count()) === 1 && (await carte.locator(`[data-siege="${qZ}"] [data-vote="🤷"]`).count()) === 1, 4000), "… 😎 au-dessus du camp le plus fourni, 🤷 pour l'autre");
await p.screenshot({ path: `${D}/fil-jeux-3-resultat.png` });
await avancer({ fin: Date.now() - 60_000 });
ok(await attendre(async () => (await jeu.count()) === 0, 12000), "puis la carte s'en va");

// ═══ 🎯 « JE TE METS AU DÉFI », DEPUIS SA FICHE ═══
await carte.locator(`[data-voir-fiche="${qH}"]`).click();
const fiche = p.locator(`[data-fiche-fil="${qH}"]`);
ok(await attendre(async () => (await fiche.locator(`[data-defier-fiche="${qH}"]`).count()) === 1), "🪪 la fiche de Hugo : « 🎯 Je te mets au défi »");
await fiche.locator(`[data-defier-fiche="${qH}"]`).click();
const fd = p.locator("[data-feuille-jeu] [data-feuille-defi]");
ok(await attendre(async () => (await fd.count()) === 1 && (await fiche.count()) === 0), "… la fiche se ferme, la feuille du défi s'ouvre");
ok(/Défier Hugo/.test(await fd.locator("h2").innerText()) && (await fd.locator("[data-quand-choix]").count()) >= 2, "« 🎯 Défier Hugo » ; quand on le saura");
await fd.locator("input").fill("Il va retomber sur ses pattes ?");
await fd.locator('[data-quand-choix="30"]').click();
await fd.locator("[data-lancer-defi]").click();
const defi = carte.locator('[data-jeu-salle] [data-sorte="defi"]');
ok(await attendre(async () => (await defi.count()) === 1 && /Tu défies Hugo/.test(await defi.innerText())), "« Lancer le défi » : « Tu défies Hugo »");
ok((await defi.locator("[data-voter]").count()) === 0, "… elle, qui défie, ne répond pas");
const idD = await defi.getAttribute("data-jeu");
await appel(HUGO, ROUTE, { action: "jeu-voter", id: V, jeu: idD, v: "oui" });
await appel(ZOE, ROUTE, { action: "jeu-voter", id: V, jeu: idD, v: "oui" });
ok(await attendre(async () => (await carte.locator(`[data-siege="${qH}"] [data-vote="🔒"]`).count()) === 1 && /Hugo a répondu/.test(await defi.innerText()), 12000), "Hugo répond : 🔒 au-dessus de lui (sa réponse reste secrète)");
ok((await carte.locator('[data-siege="toi"] [data-vote="🎯"]').count()) === 1, "… 🎯 au-dessus d'elle, qui défie");
await p.screenshot({ path: `${D}/fil-jeux-4-defi.png` });
await avancer({ fin: Date.now() - 1000, finVerite: Date.now() + 29_000 });
ok(await attendre(async () => /Qu’avez-vous vu/.test(await defi.innerText()), 12000), "le moment de vérité : « Qu’avez-vous vu ? »");
await appel(ZOE, ROUTE, { action: "jeu-temoigner", id: V, jeu: idD, v: "oui" });
await avancer({ fin: Date.now() - 60_000, finVerite: Date.now() - 1000 });
ok(await attendre(async () => (await defi.locator('[data-issue="trouve"]').count()) === 1 && /Hugo a trouvé/.test(await defi.innerText()), 12000), "« Hugo a trouvé ! » (Zoé, qui regarde, a tranché)");
ok(await attendre(async () => (await carte.locator(`[data-siege="${qH}"] [data-vote="+10"]`).count()) === 1, 4000), "… « +10 » au-dessus de Hugo");
await propre("le défi");
await p.screenshot({ path: `${D}/fil-jeux-5-defi-resultat.png` });

clearInterval(tenir);
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLes jeux dans la salle du fil : tout est bon");
process.exit(echecs ? 1 : 0);
