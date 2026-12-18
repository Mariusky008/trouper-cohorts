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
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"]) await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: SEL[t] ?? [], le: maintenant });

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
// (🧭 lot FV4 : le fil de tous, sans rien allumer ; 🍿 lot FV5 : le serveur est lent (3 s de plus, ici) — la toute première
// fois, une animation fait patienter)
let lent = 3000;
await ctx.route(/\/api\/direct\/fil-videos$/, async (r) => {
  if (r.request().method() === "GET" && lent) await new Promise((ok) => setTimeout(ok, lent));
  await r.continue();
});
await p.goto(`${BASE}/collection#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const filEl = p.locator("[data-fil-videos]");
const cartes = filEl.locator("article[data-video]");
const phraseAttente = await p
  .locator("[data-chargement] [data-attente-phrase]")
  .first()
  .innerText({ timeout: 4000 })
  .catch(() => "");
ok(/On allume la télé|pop-corn|figurines s’installent|vidéos du jour arrivent/.test(phraseAttente) && (await p.locator("[data-chargement] .fv-attente-siege").count()) === 3, `🍿 la toute première attente : la télé, le pop-corn, trois spectateurs, « ${phraseAttente} »`);
await p.screenshot({ path: `${D}/fil-videos-0-attente.png` });
ok(await attendre(async () => (await cartes.count()) === 8, 45000), `Découvrir : le fil des vidéos du jour, pour tous (${await cartes.count()} vidéos)`);
lent = 0;
// (📱 lot FV5 : le menu du bas tient tout le bas de l'écran)
const nav = await p.locator(".mc-nav").boundingBox();
ok(nav && Math.abs(nav.y + nav.height - 844) < 1 && nav.x === 0 && Math.abs(nav.width - 390) < 1, `📱 le menu collé au bas de l'écran, d'un bord à l'autre (${Math.round(nav?.x ?? -1)}, ${Math.round((nav?.y ?? 0) + (nav?.height ?? 0))} sur 844)`);
const premiere = cartes.first();
ok((await premiere.getAttribute("data-video")) === VID, "en tête : la vidéo que Hugo a aimée");
const boiteVideo = await premiere.locator("[data-fv-video]").boundingBox();
// (🃏 lot FV10, le propriétaire : « le titre est en dessous de la zone de message au lieu d'être sous la vidéo » ; « Pour
// toi : 🎵 Musique, en haut de chaque vidéo, à supprimer » ; « Sois le premier à réagir, à supprimer »)
const boiteTitre = await premiere.locator("[data-titre-video]").boundingBox();
// (🛋️ lot D2d de « Découvrir simplifié », la maquette : sous le titre, une seule ligne pour le canapé — ses têtes, ses
// places, « 🛋️ M'asseoir » ; ni réactions ni « Dis un mot » sur la carte : on réagit assis)
const boiteLigne = await premiere.locator("[data-ligne-canape]").boundingBox();
ok(boiteVideo && boiteTitre && boiteLigne && boiteTitre.y >= boiteVideo.y + boiteVideo.height && boiteTitre.y - (boiteVideo.y + boiteVideo.height) < 24 && boiteTitre.y < boiteLigne.y, `le titre juste sous la vidéo, puis la ligne du canapé (${Math.round((boiteTitre?.y ?? 0) - ((boiteVideo?.y ?? 0) + (boiteVideo?.height ?? 0)))} points sous elle)`);
ok((await premiere.locator(".fv-actions").count()) === 0 && (await premiere.locator("[data-dire]").count()) === 0, "… ni réactions ni « Dis un mot » sur la carte repliée");
const entrerB = await premiere.locator("[data-ligne-canape] [data-entrer]").boundingBox();
ok(entrerB && entrerB.height >= 40 && /M’asseoir/.test(await premiere.locator("[data-entrer]").innerText()), `« 🛋️ M'asseoir » dans la ligne du canapé (${Math.round(entrerB?.width ?? 0)} × ${Math.round(entrerB?.height ?? 0)})`);
ok((await premiere.locator("header").count()) === 0 && !/Pour toi|Tendance aujourd/.test(await premiere.innerText()), "plus d'en-tête « Pour toi : … » au-dessus de la vidéo");
ok(!/Sois le premier/.test(await p.locator("[data-fil-videos]").innerText()), "plus de « Sois le premier à réagir »");
// (chaque carte, un bloc à elle : un fond plus clair que le fil, un espace avant la suivante)
const separation = await p.evaluate(() => {
  const l = [...document.querySelectorAll("[data-fil-videos] article[data-video]")].slice(0, 2).map((x) => ({ r: x.getBoundingClientRect(), fond: getComputedStyle(x).backgroundColor }));
  const fil = getComputedStyle(document.querySelector("[data-fil-videos]")).backgroundColor;
  return l.length === 2 ? { ecart: Math.round(l[1].r.top - l[0].r.bottom), fond: l[0].fond, fil } : null;
});
ok(separation && separation.ecart >= 10 && separation.fond !== separation.fil, `chaque vidéo, un bloc à elle : ${separation?.ecart} points avant la suivante, un fond à elle (${separation?.fond} sur ${separation?.fil})`);
ok(boiteVideo && boiteVideo.width >= 389 && Math.abs(boiteVideo.height - (boiteVideo.width * 9) / 16) < 3, `la vidéo en pleine largeur (${Math.round(boiteVideo?.width ?? 0)} × ${Math.round(boiteVideo?.height ?? 0)})`);
ok(await attendre(async () => /Hugo/.test(await premiere.locator("[data-rangee-texte]").innerText()), 15000), `la rangée : « ${await premiere.locator("[data-rangee-texte]").innerText()} »`);
ok(/Il reste \d places?\./.test(await premiere.locator("[data-rangee-texte]").innerText()), "… et les places qui restent");
ok(await attendre(() => p.evaluate((id) => (window.__yt ?? []).some((x) => x.id === id && x.etat === 1 && !x.parti), VID)), "elle joue (une seule dans la page)");

// ═══ LES AUTRES, À LEUR SECONDE ═══
// (la vidéo repart du début, maintenant que ce qui vit sur elle est là)
await p.evaluate(() => (window.__yt ?? []).forEach((x) => (x.t0 = Date.now())));
ok(await attendre(async () => (await premiere.locator("[data-pop]", { hasText: "Hugo" }).count()) === 1, 5000), "à 0:01 : le Mini-moi de Hugo et son 😂 passent sur la vidéo");
ok(/😂/.test(await premiere.locator("[data-pop]").first().innerText().catch(() => "")), "… avec son émoji");
ok(await attendre(async () => /Zoé.*Le passage est fou/.test(await premiere.locator("[data-dit]").first().innerText()), 5000), "à 0:01,5 : le mot de Zoé passe en bas");
await p.screenshot({ path: `${D}/fil-videos-1-replay.png` });
await propre("le fil");

// ═══ LÉA S'ASSOIT ET RÉAGIT ═══
await premiere.locator("[data-entrer]").click();
ok(await attendre(async () => (await premiere.locator("[data-gradin]").count()) === 1 && (await premiere.locator('[data-reagir="coeur"]').count()) === 1), "🛋️ M'asseoir : le canapé, et les réactions");
await premiere.locator('[data-reagir="coeur"]').click();
ok(await attendre(async () => (await premiere.locator('[data-moment-toi="coeur"]').count()) === 1, 3000), "❤️ : son Mini-moi prend la scène (le grand moment)");
// (🛋️ lot D2c de « Découvrir simplifié » : réagir depuis la carte, c'est s'asseoir — le canapé s'ouvre, elle jaillit de sa
// place, rien sur la vidéo, les autres places s'assombrissent)
ok((await premiere.locator('[data-moment-toi="coeur"][data-moment-salle]').count()) === 1, "… elle jaillit de sa place");
ok((await premiere.locator(".fv-moment:not([data-moment-salle])").count()) === 0, "… rien sur la vidéo");
ok(await premiere.locator(".fv-gradin.projecteur").count() === 1, "… les autres places s'assombrissent");
await p.screenshot({ path: `${D}/fil-videos-2-grand-moment.png` });
ok(await attendre(async () => /Ton Mini-moi a réagi : ceux qui le regarderont après toi le verront/.test(await premiere.locator("[data-note]").innerText()), 5000), "« Ton Mini-moi a réagi : ceux qui le regarderont après toi le verront. »");
ok(/^Toi/.test(await premiere.locator("[data-rangee-texte]").innerText()), `la rangée commence par elle : « ${await premiere.locator("[data-rangee-texte]").innerText()} »`);
// (📤 lot FV5 : après son grand moment, « Envoyer ta réaction » — son image s'est préparée pendant le moment)
ok(await attendre(async () => (await premiere.locator("[data-envoyer-ce-moment]").count()) === 1, 6000), "📤 à la fin de son grand moment : « Envoyer ta réaction », sur la vidéo");
ok(/Envoyer ta réaction/.test(await premiere.locator("[data-envoyer-ce-moment]").innerText()) && /à 0:0\d/.test(await premiere.locator("[data-envoyer-ce-moment]").innerText()), `… « ${(await premiere.locator("[data-envoyer-ce-moment]").innerText()).replace(/\s+/g, " ")} »`);
// (son image se prépare pendant son grand moment — 2 à 3 s ; la pastille reste ensuite 6 s : elle est prête avant qu'on la touche)
const lireBrouillon = async () => (await fetch(`${STOCK}/figurines-clients/moments/brouillons/${LEA.id}.json`)).json().catch(() => null);
let brouillon = null;
ok(await attendre(async () => /^[a-z0-9]{10}$/.test((brouillon = await lireBrouillon())?.id ?? ""), 4000), "… son image s'est déjà préparée (un brouillon)");
await p.screenshot({ path: `${D}/fil-videos-2b-envoyer.png` });
await premiere.locator("[data-envoyer-ce-moment]").click();
const feuille = p.locator("[data-feuille-envoi]");
ok(await attendre(async () => (await feuille.locator("[data-image-moment]").count()) === 1, 6000), "… la feuille « Envoie ta réaction » : son image, tout de suite");
ok((await feuille.locator("[data-whatsapp]").count()) === 1 && (await feuille.locator("[data-story]").count()) === 1 && (await feuille.locator("[data-tiktok]").count()) === 1 && (await feuille.locator("[data-copier]").count()) === 1, "… WhatsApp, Story, TikTok, Copier le lien");
ok(((await feuille.locator("[data-lien-moment]").getAttribute("data-lien-moment")) ?? "").endsWith(`/moment/${brouillon?.id}`), "… le lien de son moment (le brouillon, gardé)");
await p.screenshot({ path: `${D}/fil-videos-2c-feuille.png` });
// (🎭 lot D4 de « Découvrir simplifié » : un seul toucher — WhatsApp s'ouvre ET sa réaction part dans son fil Figurines)
ok((await feuille.locator("[data-aussi-dans-mon-fil] input").isChecked().catch(() => false)) === true, "🎭 « Aussi dans mon fil », cochée d'office");
await p.evaluate(() => { window.__ouvert = []; window.open = (u) => { window.__ouvert.push(String(u)); return null; }; });
await feuille.locator("[data-whatsapp]").click();
ok(await attendre(async () => /wa\.me|whatsapp/i.test((await p.evaluate(() => window.__ouvert.join(" "))) ?? ""), 3000), "… 📤 WhatsApp : WhatsApp s'ouvre");
ok(await attendre(async () => /Dans ton fil/.test(await feuille.locator("[data-aussi-dans-mon-fil]").innerText().catch(() => "")), 5000), "… et du même toucher : « ✓ Dans ton fil 🎭 »");
const reactionVue = async () => ((await appel(HUGO, `${ROUTE}?video=${VID}`)).details?.commentaires ?? []).some((x) => x.sorte === "reaction" && x.reaction === "coeur" && x.prenom === "Léa");
ok(await attendre(reactionVue, 5000), "… Hugo voit sa réaction ❤️ dans la vidéo (un moment commenté, dans le fil Mini-moi)");
await feuille.locator("[data-fermer-envoi]").click();
ok(await attendre(async () => (await feuille.count()) === 0), "… ✕ la referme");
const vuParHugo = await appel(HUGO, `${ROUTE}?video=${VID}`);
ok((vuParHugo.details?.avant ?? []).some((a) => a.prenom === "Léa" && a.reactions.some((r) => r.cle === "coeur")), "… et Hugo la verra réagir, à sa seconde");
await premiere.locator("[data-entrer]").click();
ok(await attendre(async () => (await premiere.locator("[data-gradin]").count()) === 0), "« Replier » : retour au fil");

// ═══ « DIS UN MOT » (assise) ═══
await premiere.locator("[data-entrer]").click();
ok(await attendre(async () => (await premiere.locator("[data-dire]").count()) === 1), "assise de nouveau : « Dis un mot »");
await premiere.locator("[data-dire]").fill("Je l’avais dit");
await premiere.locator(".fv-dire button[type=submit]").click();
ok(await attendre(async () => (await premiere.locator("[data-accord]").count()) === 1), "la première fois : l'accord (« 🌍 Lu par tous ceux qui la regardent »)");
await premiere.locator("[data-accord-publier]").click();
ok(await attendre(async () => /Je l’avais dit/.test(await premiere.locator('[data-siege="toi"] [data-parole]').innerText().catch(() => "")), 5000), "« Publier » : assise, son mot passe au-dessus de sa place (rien sur la vidéo)");
ok(await attendre(async () => /💬\s*2/.test(await premiere.locator("[data-discussion-video]").innerText()), 5000), "… et la discussion compte deux mots (💬 2)");
const disc = await appel(HUGO, `/api/direct/discussion-video?video=${VID}`);
ok((disc.discussion?.ecrits ?? []).some((e) => e.texte === "Je l’avais dit"), "… le même mot dans la discussion de la vidéo");
ok((await premiere.locator("[data-discussion-video]").getAttribute("href")) === `/univers/discussion?video=${VID}`, "💬 ouvre la discussion de la vidéo");
await p.screenshot({ path: `${D}/fil-videos-3-mot.png` });
await premiere.locator("[data-entrer]").click();
ok(await attendre(async () => (await premiere.locator("[data-gradin]").count()) === 0), "… « Replier »");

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
// (lot FV5, le propriétaire : « la réaction est déformée et s'allonge » — sur une vidéo en hauteur, sa figurine reste à la
// mesure de la largeur)
// (⚖️ 10 décembre 2026 : quitter une vidéo vue 3 s fait monter la carte « Ton avis ? » — ✕ la range)
if (await p.locator("[data-camp-en-partant-fermer]").count()) await p.locator("[data-camp-en-partant-fermer]").click();
await haute.locator("[data-entrer]").click();
ok(await attendre(async () => (await haute.locator('[data-reagir="rire"]').count()) === 1), "assise sur la vidéo en hauteur");
await haute.locator('[data-reagir="rire"]').click();
ok(await attendre(async () => (await haute.locator('[data-moment-toi="rire"] [data-vedette]').count()) === 1, 3000), "😂 sur la vidéo en hauteur : son grand moment");
await p.waitForTimeout(700);
const star = await haute.locator('[data-moment-toi="rire"] [data-vedette]').boundingBox();
ok(star && bh && star.height <= bh.width * 1.1 * 0.64 * 1.05 + 2, `… son Mini-moi à la mesure de la largeur, pas des deux tiers de la hauteur (${Math.round(star?.height ?? 0)} pt pour une vidéo de ${Math.round(bh?.width ?? 0)} × ${Math.round(bh?.height ?? 0)})`);
await p.screenshot({ path: `${D}/fil-videos-4b-hauteur-reaction.png` });
await propre("le fil, plus bas");

// ═══ ⚡ (lot FV5) EN REVENANT : LE FIL DE LA DERNIÈRE FOIS, TOUT DE SUITE ═══
lent = 6000;
const t0Retour = Date.now();
await p.goto(`${BASE}/collection?r=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
ok(await attendre(async () => (await cartes.count()) === 8, 4000), `en revenant, le serveur lent : le fil de la dernière fois est là en ${Date.now() - t0Retour} ms (sans attendre le serveur)`);
ok((await p.locator("[data-chargement]").count()) === 0, "… sans l'attente");
lent = 0;

// ═══ 📅 (1er décembre 2026, « j'ai les mêmes vidéos qu'hier ») UNE MÉMOIRE D'HIER NE SE MONTRE JAMAIS ═══
const vieillie = await p.evaluate(() => {
  let n = 0;
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (!k || !k.startsWith("clikme-memoire-fil-videos-1:")) continue;
    const x = JSON.parse(window.localStorage.getItem(k));
    x.v.jour = "2020-01-01";
    x.v.cartes = x.v.cartes.slice(0, 2);
    window.localStorage.setItem(k, JSON.stringify(x));
    n++;
  }
  return n;
});
ok(vieillie === 1, "(la mémoire du fil, réécrite comme si elle datait d'un autre jour)");
lent = 3000;
await p.goto(`${BASE}/collection?h=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(1500);
ok((await cartes.count()) !== 2, "une mémoire d'un autre jour ne se montre pas, même avec le serveur lent");
ok(await attendre(async () => (await cartes.count()) === 8, 15000), "… le fil du jour arrive à sa place");
lent = 0;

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
