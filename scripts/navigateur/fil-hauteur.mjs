// 🛠️ LE FIL, LOT FV8, SUR UN IPHONE ET SUR UN ORDINATEUR (`app/collection/fil-videos.tsx`, `docs/univers/fil-videos.md`,
// section 12). Il tourne contre le faux Supabase, jamais contre la vraie base, avec un faux lecteur YouTube. La vidéo est en
// hauteur, comme la plupart des vidéos du fil.
//
// Le propriétaire, le 29 novembre 2026 :
// - téléphone : « quand je clique sur Entrer, il n'y a que les figurines, on ne voit plus du tout la vidéo » : en plein
//   écran, la vidéo en hauteur est là, en haut, et le lecteur est posé dessus ;
// - « quand je clique sur les messages, j'arrive sur une toute nouvelle page » : 💬 ouvre la discussion dans une feuille,
//   sans changer de page ; ✕ et Échap la ferment ;
// - ordinateur : « les thèmes prennent trop d'espace » : en colonne, à gauche du fil ; « les figurines sont toutes petites » :
//   plus grandes dans la salle ; « quand je réagis, la figurine est allongée » : elle garde ses proportions ;
//   la discussion : une fenêtre au milieu.
// - « il manque le bouton pause si on veut mettre en pause la vidéo qu'on regarde en cliquant sur la vidéo » : un toucher
//   (un clic) sur la vidéo la met en pause, ▶ au milieu ; un toucher ailleurs ne la relance pas ; ▶ ou un autre toucher
//   la relance.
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

const qui = (n, prenom) => ({ id: `f8f8f8f8-0000-4000-8000-0000000fe80${n}`, jeton: `jeton-fil-hauteur-nav-0${n}`, prenom });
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
const V = "f8Haut00001";
// (🛋️ lot FV8 : une vidéo en hauteur, comme la plupart des vidéos du fil)
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues, hauteur: true });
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


// ═══ 📱 SUR UN IPHONE : « ENTRER » — LA VIDÉO EN HAUTEUR RESTE LÀ ═══
await appel(HUGO, ROUTE, { action: "entrer", id: V });
await p.goto(`${BASE}/collection?fil=videos#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const carte = p.locator(`[data-fil-videos] article[data-video="${V}"]`);
ok(await attendre(async () => (await carte.count()) === 1, 45000), "le fil des vidéos s'ouvre");
ok(await attendre(() => p.evaluate((id) => (window.__yt ?? []).some((x) => x.id === id && x.etat === 1 && !x.parti), V)), "la vidéo en hauteur joue");
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.getAttribute("data-pleine")) === "1"), "« Entrer » : la salle en plein écran");
await p.waitForTimeout(700);
const vid = await carte.locator("[data-fv-video]").boundingBox();
ok(vid && vid.height >= 240 && vid.width >= 130 && vid.y >= 0 && vid.y + vid.height <= 600, `🛋️ la vidéo en hauteur est là, en haut (${Math.round(vid?.width ?? 0)} × ${Math.round(vid?.height ?? 0)} ; 0 × 0 avant)`);
ok(vid && Math.abs(vid.width / vid.height - 9 / 16) < 0.03, "… à ses proportions (9/16)");
const hote = await p.locator("[data-apercu-hote]").boundingBox();
ok(hote && vid && Math.abs(hote.x - vid.x) < 3 && Math.abs(hote.y - vid.y) < 3 && Math.abs(hote.width - vid.width) < 3 && Math.abs(hote.height - vid.height) < 3, `… et le lecteur est posé dessus (${Math.round(hote?.width ?? 0)} × ${Math.round(hote?.height ?? 0)})`);
const gr = await carte.locator("[data-gradin]").boundingBox();
ok(gr && vid && gr.y >= vid.y + vid.height - 1 && gr.height >= 120, `… la salle dessous (${Math.round(gr?.height ?? 0)} points)`);
const reacs = await carte.locator('[data-reagir="rire"]').boundingBox();
ok(reacs && reacs.y + reacs.height <= 844, "… et les réactions, à l'écran");
const pense = await carte.locator('[data-reagir="reflexion"]').boundingBox();
ok(pense && pense.x >= 0 && pense.x + pense.width <= 390 && Math.abs(pense.y - (reacs?.y ?? 0)) < 2, "… les sept réactions sur une ligne, 🤔 comprise");
await propre("la salle en plein écran");
await p.screenshot({ path: `${D}/fil-hauteur-1-iphone-salle.png` });

// ═══ 💬 LA DISCUSSION, DANS UNE FEUILLE ═══
const avant = p.url();
await carte.locator("[data-discussion-video]").click();
const feuille = p.locator(`[data-feuille-discussion="${V}"]`);
ok(await attendre(async () => (await feuille.count()) === 1), "💬 : la discussion s'ouvre dans une feuille");
ok(p.url() === avant, "… sans changer de page");
ok(await attendre(async () => (await feuille.locator(`[data-discussion="${V}"]`).count()) === 1, 8000), "… la discussion de cette vidéo, dedans");
const fb = await feuille.locator(".fv-discussion").boundingBox();
ok(fb && Math.abs(fb.y + fb.height - 844) < 2 && fb.height < 844 * 0.85 && fb.height > 844 * 0.6, `… elle monte du bas, la vidéo reste au-dessus (${Math.round(fb?.y ?? 0)} → ${Math.round((fb?.y ?? 0) + (fb?.height ?? 0))})`);
await p.screenshot({ path: `${D}/fil-hauteur-2-iphone-discussion.png` });
await feuille.locator("[data-fermer-discussion]").click();
ok(await attendre(async () => (await feuille.count()) === 0, 2000) && (await carte.getAttribute("data-pleine")) === "1", "✕ : elle se ferme, la salle est toujours là");

// ═══ ⏸ LA PAUSE : UN TOUCHER SUR LA VIDÉO (29 novembre 2026) ═══
const etatDe = (page) => page.evaluate((id) => (window.__yt ?? []).filter((x) => x.id === id && !x.parti).map((x) => x.etat).pop(), V);
const toucherLaVideo = (c) => c.locator("[data-fv-video]").click({ position: { x: 30, y: 70 } });
await toucherLaVideo(carte);
ok(await attendre(async () => (await etatDe(p)) === 2, 3000), "⏸ un toucher sur la vidéo : elle se met en pause");
ok(await attendre(() => carte.locator("[data-reprendre]").isVisible(), 2000), "… ▶ au milieu de la vidéo");
await p.screenshot({ path: `${D}/fil-hauteur-2b-iphone-pause.png` });
// (un toucher ailleurs essaie le son : il ne la relance pas)
await carte.locator("[data-titre-video]").click();
await p.waitForTimeout(1500);
ok((await etatDe(p)) === 2 && (await carte.getAttribute("data-pleine")) === "1", "… rien ne la relance tout seul (un toucher ailleurs, le son)");
await carte.locator("[data-reprendre]").click();
ok(await attendre(async () => (await etatDe(p)) === 1 && (await carte.locator("[data-reprendre]").count()) === 0, 3000), "▶ : elle repart");
await toucherLaVideo(carte);
ok(await attendre(async () => (await etatDe(p)) === 2, 3000), "… un toucher : de nouveau en pause");
await toucherLaVideo(carte);
ok(await attendre(async () => (await etatDe(p)) === 1, 3000) && (await carte.locator("[data-reprendre]").count()) === 0, "… un autre : elle repart (le toucher sur la vidéo, dans les deux sens)");

// ═══ 🖥️ SUR UN ORDINATEUR ═══
const ordi = await b.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
await ordi.addCookies([{ name: "clikme_habitant", value: LEA.jeton, url: BASE }]);
await ordi.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
await ordi.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
await ordi.addInitScript(() => {
  try {
    window.localStorage.setItem("clikme-tuto-bienvenue", "1");
  } catch {
    /* rien */
  }
});
const o = await ordi.newPage();
o.on("pageerror", (e) => erreurs.push(String(e)));
await o.goto(`${BASE}/collection#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(o, "#o-decouvrir");
const carteO = o.locator(`[data-fil-videos] article[data-video="${V}"]`);
await carteO.waitFor({ timeout: 45000 });
const filtres = await o.locator(".fv-filtres").boundingBox();
const col = await carteO.boundingBox();
const boutons = await o.locator(".fv-filtres button").evaluateAll((l) => l.slice(0, 2).map((x) => x.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, h: r.height })));
const empiles = boutons.length === 2 && Math.abs(boutons[0].x - boutons[1].x) < 2 && boutons[1].y >= boutons[0].y + boutons[0].h - 1;
ok(filtres && col && filtres.x + filtres.width <= col.x && empiles, `🖥️ les thèmes en colonne, à gauche du fil (${Math.round(filtres?.width ?? 0)} points de large, les uns sous les autres)`);
ok(col && col.y < 140, `… et la vidéo commence en haut, plus sous trois lignes de thèmes (${Math.round(col?.y ?? 0)})`);
await o.screenshot({ path: `${D}/fil-hauteur-3-ordinateur-fil.png` });
// (la salle, en grand)
await carteO.locator("[data-entrer]").click();
await o.waitForFunction((id) => document.querySelector("[data-fil-videos]")?.getAttribute("data-plein") === id, V, { timeout: 15000 }).catch(() => null);
await o.waitForTimeout(600);
// (💬 sur un ordinateur : une fenêtre au milieu — 🛋️ lot D2d : assis, la carte repliée n'a plus la barre)
await carteO.locator("[data-discussion-video]").click();
const fen = o.locator(`[data-feuille-discussion="${V}"] .fv-discussion`);
ok(await attendre(async () => (await fen.count()) === 1), "💬 sur un ordinateur : une fenêtre");
const fw = await fen.boundingBox();
ok(fw && fw.width <= 641 && Math.abs(fw.x + fw.width / 2 - 640) < 4 && Math.abs(fw.y + fw.height / 2 - 430) < 4, `… au milieu de l'écran (${Math.round(fw?.width ?? 0)} × ${Math.round(fw?.height ?? 0)})`);
await o.screenshot({ path: `${D}/fil-hauteur-4-ordinateur-discussion.png` });
await o.keyboard.press("Escape");
ok(await attendre(async () => (await fen.count()) === 0, 2000), "… Échap la ferme");
const vO = await carteO.locator("[data-fv-video]").boundingBox();
ok(vO && vO.height >= 600, `la salle : la vidéo en hauteur, en grand (${Math.round(vO?.height ?? 0)} points de haut)`);
const fig = await carteO.locator('[data-siege="toi"] .fv-assise').boundingBox();
ok(fig && fig.height >= 120, `… les figurines plus grandes (${Math.round(fig?.height ?? 0)} points ; 96 avant)`);
// (⏸ sur un ordinateur aussi : un clic sur la vidéo)
await toucherLaVideo(carteO);
ok(await attendre(async () => (await etatDe(o)) === 2 && (await carteO.locator("[data-reprendre]").isVisible()), 3000), "⏸ sur un ordinateur : un clic sur la vidéo la met en pause, ▶ au milieu");
await toucherLaVideo(carteO);
ok(await attendre(async () => (await etatDe(o)) === 1, 3000), "… un autre clic : elle repart");
// (elle réagit : sa figurine prend la scène, sans s'étirer)
// (🧪 8 décembre 2026 : la scène ne dure que 3 s ; sur une machine chargée, lire sa taille en plusieurs allers-retours la
// manquait parfois — sur main aussi. Sa taille, son image et la salle sont lues d'un coup, dans la page, une fois l'image
// prête ; si la scène est déjà finie, on réagit de nouveau, une fois la précédente passée — trois fois au plus)
const mesurerLaScene = () =>
  o.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 700));
    const i = document.querySelector('[data-video="f8Haut00001"] [data-moment-salle] [data-vedette] .fvv-corps');
    if (!(i instanceof HTMLImageElement)) return null;
    if (!i.complete || !i.naturalWidth) await i.decode().catch(() => undefined);
    if (!i.isConnected || !i.naturalWidth) return null;
    const r = i.getBoundingClientRect();
    const g = document.querySelector('[data-video="f8Haut00001"] [data-gradin]')?.getBoundingClientRect();
    return { r: { y: r.y, width: r.width, height: r.height }, n: i.naturalWidth / Math.max(1, i.naturalHeight), g: g ? { y: g.y, height: g.height } : null };
  });
let prop = null;
let vueRire = false;
for (let essai = 0; essai < 3 && !prop; essai++) {
  // (🛋️ lot D2a : dix secondes au moins entre deux réactions)
  if (essai) await o.waitForTimeout(10_500);
  await carteO.locator('[data-reagir="rire"]').click();
  // (🎭 lot FV10 : sa figurine vivante — son corps, et la tête du fou rire)
  const la = await attendre(async () => (await carteO.locator('[data-moment-salle] [data-vedette] [data-vivante][data-expression="rire"]').count()) === 1, 3000);
  vueRire ||= la;
  if (la) prop = await mesurerLaScene();
}
ok(vueRire, "😂 : sa figurine prend la scène de la salle, avec la tête du fou rire");
const vu = prop ? prop.r.width / Math.max(1, prop.r.height) : 0;
ok(prop && Math.abs(vu - prop.n) < 0.03, `… sans s'étirer (largeur/hauteur ${vu.toFixed(2)}, l'image ${(prop?.n ?? 0).toFixed(2)})`);
const gO = prop?.g;
ok(prop && gO && prop.r.y >= gO.y - 60 && prop.r.y + prop.r.height <= gO.y + gO.height + 2, "… et elle reste dans la salle");
await o.screenshot({ path: `${D}/fil-hauteur-5-ordinateur-moment.png` });
// (🤔 la réflexion : sa bulle de pensée, elle penche la tête)
await o.waitForTimeout(10_500);
await carteO.locator('[data-reagir="reflexion"]').click();
ok(await attendre(async () => (await carteO.locator("[data-moment-salle] .gm-nuage").innerText().catch(() => "")) === "💭" && (await carteO.locator("[data-moment-salle] .gm-fig.penche").count()) === 1, 4000), "🤔 « Ça me fait réfléchir » : la bulle de pensée, elle penche la tête");
await o.waitForTimeout(900);
await o.screenshot({ path: `${D}/fil-hauteur-6-ordinateur-reflexion.png` });
await ordi.close();

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLe fil, lots FV8 et la pause : tout est bon");
process.exit(echecs ? 1 : 0);
