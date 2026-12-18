// 🪪 LA FICHE D'UNE FIGURINE DE LA SALLE, SUR UN IPHONE (lot FV7 ; `app/collection/fil-videos.tsx`,
// `docs/univers/fil-videos.md`, section 11). Il tourne contre le faux Supabase, jamais contre la vraie base, avec un faux
// lecteur YouTube. Hugo (son proche) et Zoé, sur leur téléphone, passent par les routes.
//
// Le propriétaire, le 29 novembre 2026 : « quand je clique sur une figurine, je ne vois pas toutes les options (voir sa
// maison, ses passions, les jeux…) ». Léa entre dans la salle (en plein écran) ; Hugo et Zoé y sont :
// - elle touche Hugo : sa fiche s'ouvre, comme dans les salons — sa figurine en grand, son bonjour, ses passions, les
//   gestes, « 💬 Lui écrire » (ils sont proches), « 🏠 Voir sa maison », ses mots sous la vidéo, ne plus voir, signaler ;
// - 👋 : la fiche se ferme, le coucou passe au-dessus du fauteuil de Hugo, et Hugo le reçoit ;
// - Hugo lui envoie 👏 : il passe sur la vidéo (« Hugo → Toi »), et au-dessus de son fauteuil à elle ;
// - Zoé : « 👯 Ajouter en proche » (la demande part), « Sa maison est fermée aux visites » ;
// - 🚩 signaler Hugo (les motifs) ; 🙈 ne plus voir Zoé : son fauteuil se vide tout de suite.
// Ni débordement, ni erreur, ni le mot interdit.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const qui8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f7f7f7f7-0000-4000-8000-0000000fe70${n}`, jeton: `jeton-fil-fiche-nav-0${n}`, prenom });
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
await json(`${HUGO.id}/passions.json`, { passions: ["animaux", "foot"], poids: {}, le: maintenant });
await json(`${HUGO.id}/ma-piece/visibilite.json`, { v: "tous" });
await deposer(`${HUGO.id}/bonjour/1700000000000.webm`, Buffer.from("faux son"), "audio/webm");
await json(`${HUGO.id}/bonjour.json`, { chemin: `${HUGO.id}/bonjour/1700000000000.webm`, type: "audio/webm", duree: 2.4, le: 1700000000000 });
const V = "f7Humo00009";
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

// ═══ HUGO ET ZOÉ SONT DANS LA SALLE ; ELLE ENTRE ═══
for (const x of [HUGO, ZOE]) await appel(x, ROUTE, { action: "entrer", id: V });
// (Hugo a dit un mot sous la vidéo, à sa seconde)
await appel(HUGO, ROUTE, { action: "dire", id: V, t: 4, texte: "Ce chat est trop fort", accord: true });
// (⚔️ lot D3b de « Découvrir simplifié » : Hugo a ri, Zoé et Léa non — Hugo pense le contraire de Léa)
for (const [x, camp] of [[HUGO, 1], [ZOE, 2], [LEA, 2]]) await appel(x, ROUTE, { action: "camp", id: V, camp });
await p.goto(`${BASE}/collection?fil=videos#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const carte = p.locator(`[data-fil-videos] article[data-video="${V}"]`);
ok(await attendre(async () => (await carte.count()) === 1, 45000), "le fil des vidéos s'ouvre");
ok(await attendre(async () => /dans la salle/.test(await carte.locator("[data-rangee-texte]").innerText()), 15000), "Hugo et Zoé sont dans la salle");
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.getAttribute("data-pleine")) === "1" && (await carte.locator(`[data-voir-fiche="${qui8(HUGO.id)}"]`).count()) === 1), "elle entre : la salle en plein écran, Hugo dans son fauteuil");

ok(await attendre(async () => /pense le contraire/.test(await carte.locator(`[data-contraire="${qui8(HUGO.id)}"]`).innerText().catch(() => "")), 8000), "⚔️ sous la place de Hugo : « pense le contraire » (il a choisi l'autre camp)");
ok((await carte.locator(`[data-contraire="${qui8(ZOE.id)}"]`).count()) === 0, "… pas sous celle de Zoé (le même camp)");
await p.screenshot({ path: `${D}/fil-fiche-0-contraire.png` });

// ═══ ELLE TOUCHE HUGO : SA FICHE ═══
await carte.locator(`[data-voir-fiche="${qui8(HUGO.id)}"]`).click();
const fiche = p.locator(`[data-fiche-fil="${qui8(HUGO.id)}"]`);
ok(await attendre(async () => (await fiche.locator("[data-geste]").count()) === 3), "🪪 elle touche Hugo : sa fiche s'ouvre, avec les trois gestes (👋 👏 😂)");
// (depuis le 30 novembre 2026, les gestes sont là tout de suite ; le reste — son bonjour, ses passions, « Lui écrire »,
// sa maison — arrive avec sa fiche : on l'attend, au lieu de prendre les gestes pour le signe qu'elle est arrivée)
ok(await attendre(async () => (await fiche.locator("[data-fiche-attente]").count()) === 0 && (await fiche.locator("[data-lui-ecrire], [data-ajouter-proche]").count()) === 1, 10000), "… puis sa fiche arrive (les cases qui battaient en attendant sont parties)");
ok(/Hugo/.test(await fiche.locator("h2").innerText()) && /Dans cette salle/.test(await fiche.innerText()), "… son prénom, « Dans cette salle · prénom et Mini-moi seulement »");
ok((await fiche.locator("[data-fiche-figurine]").count()) === 1 && ((await fiche.locator("[data-fiche-figurine]").boundingBox())?.height ?? 0) >= 120, "… son Mini-moi en grand");
ok((await fiche.locator("[data-bonjour]").count()) === 1, "… « 🔊 Le bonjour de Hugo »");
const passions = await fiche.locator("[data-passions]").innerText();
ok(/animaux/.test(passions) && /sport/i.test(passions), `… ses passions (${passions.replace(/\s+/g, " ")})`);
ok((await fiche.locator("[data-lui-ecrire]").count()) === 1 && (await fiche.locator("[data-ajouter-proche]").count()) === 0, "… « 💬 Lui écrire » (ils sont proches)");
ok(/^\/univers\/chez\/.+/.test((await fiche.locator("[data-voir-maison]").getAttribute("href")) ?? ""), "… « 🏠 Voir sa maison » (ouverte à tous)");
ok(await attendre(async () => /Ce chat est trop fort/.test(await fiche.locator("[data-ses-mots]").innerText()), 3000), "… ses mots sous la vidéo");
ok((await fiche.locator("[data-ne-plus-voir]").count()) === 1 && (await fiche.locator("[data-signaler]").count()) === 1, "… « 🙈 Ne plus voir » et « 🚩 Signaler »");
const boite = await fiche.locator(".fv-feuille").boundingBox();
ok(boite && boite.y >= 0 && boite.y + boite.height <= 845, `… la fiche tient dans l'écran (${Math.round(boite?.y ?? -1)} → ${Math.round((boite?.y ?? 0) + (boite?.height ?? 0))})`);
await propre("la fiche");
await p.screenshot({ path: `${D}/fil-fiche-1-hugo.png` });

// ═══ 👋 COUCOU ═══
const depuisH = (await appel(HUGO, `${ROUTE}?salle=${V}`)).salle.maintenant;
await fiche.locator('[data-geste="coucou"]').click();
ok(await attendre(async () => (await p.locator("[data-fiche-fil]").count()) === 0, 3000), "👋 : la fiche se ferme");
ok(await attendre(async () => /👋/.test(await carte.locator(`[data-voir-fiche="${qui8(HUGO.id)}"] .fv-bulle`).innerText()), 3000), "… le coucou passe au-dessus du fauteuil de Hugo");
ok(await attendre(async () => (await appel(HUGO, `${ROUTE}?salle=${V}&depuis=${depuisH}`)).salle.evenements.some((e) => e.sorte === "geste" && e.geste === "coucou" && e.aMoi), 5000), "… et Hugo le reçoit, pour lui");
await p.screenshot({ path: `${D}/fil-fiche-2-coucou.png` });

// ═══ HUGO LUI ENVOIE 👏 ═══
await p.waitForTimeout(900);
ok((await appel(HUGO, ROUTE, { action: "geste", id: V, a: qui8(LEA.id), cle: "bravo" })).statut === 200, "(Hugo lui envoie 👏, depuis son téléphone)");
ok(await attendre(async () => /👏/.test(await carte.locator('[data-siege="toi"] .fv-bulle').innerText().catch(() => "")), 12000), "son 👏 arrive en direct, au-dessus de sa place à elle");
ok((await carte.locator(".fv-pops [data-pop]").count()) === 0, "🛋️ … et rien sur la vidéo (lot D2b)");

// ═══ ZOÉ : AJOUTER EN PROCHE ; SA MAISON FERMÉE ═══
await carte.locator(`[data-voir-fiche="${qui8(ZOE.id)}"]`).click();
const fz = p.locator(`[data-fiche-fil="${qui8(ZOE.id)}"]`);
ok(await attendre(async () => (await fz.locator("[data-ajouter-proche]").count()) === 1), "la fiche de Zoé : « 👯 Ajouter en proche »");
ok((await fz.locator("[data-maison-fermee]").count()) === 1 && (await fz.locator("[data-voir-maison]").count()) === 0, "… « Sa maison est fermée aux visites »");
await fz.locator("[data-ajouter-proche]").click();
ok(await attendre(async () => /Demande envoyée/.test(await fz.locator("[data-fiche-note]").innerText()), 5000), "… la demande part (« Demande envoyée »)");
await p.keyboard.press("Escape");
ok(await attendre(async () => (await p.locator("[data-fiche-fil]").count()) === 0, 2000), "Échap ferme la fiche");
ok((await carte.getAttribute("data-pleine")) === "1" && (await carte.locator("[data-gradin]").count()) === 1, "… seulement la fiche : la salle reste en plein écran");

// ═══ 🚩 SIGNALER HUGO ═══
await carte.locator(`[data-voir-fiche="${qui8(HUGO.id)}"]`).click();
await fiche.locator("[data-signaler]").click();
ok(await attendre(async () => (await fiche.locator("[data-motif]").count()) === 4), "🚩 signaler Hugo : les quatre motifs");
await fiche.locator("[data-motif]").first().click();
ok(await attendre(async () => /c’est signalé/.test(await fiche.locator("[data-fiche-note]").innerText()), 5000), "… « Merci, c'est signalé »");
await p.keyboard.press("Escape");

// ═══ 🙈 NE PLUS VOIR ZOÉ ═══
await carte.locator(`[data-voir-fiche="${qui8(ZOE.id)}"]`).click();
await fz.locator("[data-ne-plus-voir]").click();
ok(await attendre(async () => (await p.locator("[data-fiche-fil]").count()) === 0 && (await carte.locator(`[data-voir-fiche="${qui8(ZOE.id)}"]`).count()) === 0, 3000), "🙈 ne plus voir Zoé : la fiche se ferme, son fauteuil se vide tout de suite");
await p.waitForTimeout(4500);
ok((await carte.locator(`[data-voir-fiche="${qui8(ZOE.id)}"]`).count()) === 0, "… et elle ne revient pas au pouls suivant");
await propre("la salle");

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLa fiche de la salle : tout est bon");
process.exit(echecs ? 1 : 0);
