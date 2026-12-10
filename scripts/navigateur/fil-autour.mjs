// 🧭 LE NOUVEAU FIL, OUVERT À TOUS, SUR UN IPHONE (lot FV4, 29 novembre 2026 ; `app/collection/fil-videos.tsx`,
// `docs/univers/fil-videos.md`, section 8). Il tourne contre le faux Supabase, jamais contre la vraie base ; le lecteur
// YouTube est un faux.
//
// Léa ouvre Découvrir, sans rien allumer : le fil des vidéos, avec ce que le fil « de pièce en pièce » portait déjà.
// - en haut, « 🚪 Sam a frappé à ta porte », puis « Quoi de neuf ? » (les réactions du moment : Sam, 😂 à 0:12), au-dessus du filtre ;
// - la première carte est une vidéo ; juste après, la séance chez Hugo (« Chez Hugo, en direct », « Hugo regarde sa
//   télé ») : « 🙋 Demander à rejoindre Hugo », puis « 🙋 Demande envoyée » ;
// - trois vidéos plus loin, « 📣 On se retrouve ? » : la soirée foot de Zoé ; « Je confirme ma place », puis « ✓ Ma place
//   est prise » ;
// - le filtre « ⚽ » : les vidéos seules ; « Tout » : tout revient ;
// - en glissant, « Quoi de neuf ? » s'en va, le filtre reste collé sous la barre de l'appli, rien ne passe derrière elle ;
// - toucher la réaction de Sam : le moment rejoué, puis « Réagis toi aussi » emmène à la vidéo ;
// - 🙂 les humeurs du jour (Sam, Hugo) sont dans « Ma maison » (sa route).
// Ni débordement, ni erreur, ni le mot interdit.
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";
import { poserPiece } from "../piece-en-hauteur.mjs";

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

const qui = (n, prenom) => ({ id: `f4f4f4f4-0000-4000-8000-0000000fa0${n}`, jeton: `jeton-fil-autour-nav-0${n}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
const HUGO = qui(3, "Hugo");
const ZOE = qui(4, "Zoé");
const GENS = [LEA, SAM, HUGO, ZOE];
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
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
  await json(`${x.id}/passions.json`, { passions: ["foot", "cuisine"], poids: {}, le: maintenant });
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant }]);
}
// (Sam et Hugo sont ses proches, des deux côtés ; leur humeur du jour ; leurs pièces)
await json(`${LEA.id}/proches.json`, { ids: [SAM.id, HUGO.id] });
for (const x of [SAM, HUGO]) await json(`${x.id}/proches.json`, { ids: [LEA.id] });
await json(`${SAM.id}/humeur.json`, { jour, visage: "tristesse", le: maintenant });
await json(`${HUGO.id}/humeur.json`, { jour, visage: "rire", le: maintenant });
for (const x of [LEA, HUGO]) await json(`${x.id}/ma-piece/piece.json`, { piece: "salon" });
await poserPiece(deposer, "salon", { le: maintenant });

// (les vidéos du jour : sept, foot et cuisine d'abord, ses passions)
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues });
const SEL = {
  foot: [v("faFoot00001", 900), v("faFoot00002", 500), v("faFoot00003", 100)],
  cuisine: [v("faCuis00001", 300), v("faCuis00002", 200)],
  humour: [v("faHumo00001", 5000), v("faHumo00002", 4000)],
};
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"]) await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: SEL[t] ?? [], le: maintenant });

// (autour de Léa, par les routes, comme sur leurs téléphones : la séance chez Hugo, la soirée de Zoé, Sam qui frappe)
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const CLE_LEA = (await appel(LEA, "/api/direct/proches")).cle;
const seance = await appel(HUGO, "/api/direct/salons-ouverts", { action: "entrer-chez", chez: "moi" });
ok(seance.statut === 200, "(Hugo a ouvert la séance chez lui)");
const prop = await appel(ZOE, "/api/direct/mes-groupes", { action: "proposer", nom: "Soirée foot", theme: "foot", quand: Date.now() + 3 * 3600_000, pour: "tous", places: 4, mot: "On regarde le match ensemble" });
ok(prop.statut === 200, "(Zoé propose une soirée foot, pour tout le monde)");
ok((await appel(SAM, "/api/direct/visites", { action: "frapper", cle: CLE_LEA })).statut === 200, "(Sam a frappé à la porte de Léa)");
// (☀️ 30 novembre 2026 : Sam rit à 0:12 d'une vidéo du fil — sa réaction du moment)
ok((await appel(SAM, "/api/direct/fil-videos", { action: "reagir", id: "faCuis00001", t: 12, cle: "rire" })).statut === 200, "(Sam rit à 0:12 de la vidéo faCuis00001)");

// (un faux lecteur YouTube qui avance d'une seconde par seconde)
const FAUX_YT = `
window.YT = { Player: function (el, o) {
  const moi = { etat: -1, t0: 0 };
  const f = document.createElement("iframe");
  f.setAttribute("data-faux", o.videoId);
  if (o.playerVars && o.playerVars.mute) f.setAttribute("data-muet", "1");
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
const propre = async (nom) => {
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${nom} : rien ne déborde`);
  ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), `${nom} : jamais le mot interdit`);
};

// ═══ DÉCOUVRIR, SANS RIEN ALLUMER ═══
await p.goto(`${BASE}/collection#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const fil = p.locator("[data-fil-videos]");
ok(await attendre(async () => (await fil.locator("article[data-video]").count()) === 7, 45000), `le fil des vidéos du jour, pour tous (${await fil.locator("article[data-video]").count()} vidéos)`);
ok((await p.locator("#o-decouvrir .fd").count()) === 0, "… pas le fil « de pièce en pièce »");

// ═══ EN HAUT : « QUOI DE NEUF ? » (LES RÉACTIONS DU MOMENT), PUIS LE FILTRE ═══
// (☀️ 30 novembre 2026, le propriétaire : « en haut de Quoi de neuf, les extraits des réactions plutôt que les humeurs »)
const qdn = fil.locator("[data-reactions-du-moment]");
ok(await attendre(async () => (await qdn.count()) === 1 && (await qdn.locator("[data-reaction-du-moment]").count()) === 1), "« Quoi de neuf ? » : les réactions du moment, en haut du fil");
const carteSam = qdn.locator("[data-reaction-du-moment]").first();
ok(/^Sam à 0:12$/.test(await texte(carteSam.locator(".rdm-qui"))) && (await texte(carteSam.locator(".rdm-emoji"))) === "😂" && (await carteSam.getAttribute("data-proche")) === "1" && /faCuis00001/.test(await texte(carteSam.locator(".rdm-titre"))), `… Sam, 😂 à 0:12, la vidéo à laquelle il a réagi (un proche : le liseré doré) — « ${await texte(carteSam)} »`);
ok((await carteSam.locator(".rdm-vignette img").first().getAttribute("src"))?.includes("faCuis00001") && (await carteSam.locator(".rdm-fig").count()) === 1, "… la vignette de la vidéo, sa figurine dessus");
ok((await fil.locator("[data-quoi-de-neuf]").count()) === 0, "… et plus les humeurs en haut de Découvrir (elles sont dans « Ma maison »)");
// (30 novembre 2026, le propriétaire : « "Jean Philippe a frappé à ta porte" en haut de Découvrir : sûrement un bug ») la
// surprise d'une visite n'est plus en haut du fil (elle attend dans Messages)
ok((await fil.locator("[data-surprise]").count()) === 0, "plus de « Sam a frappé à ta porte » en haut du fil");
const yDe = async (loc) => (await loc.boundingBox())?.y ?? -1;
const [yQdn, yFiltres, yVideo] = [await yDe(qdn), await yDe(fil.locator("[data-filtres]")), await yDe(fil.locator("article[data-video]").first())];
ok(yQdn >= 56 && yQdn < yFiltres && yFiltres < yVideo, `… dans l'ordre, sous la barre de l'appli : « Quoi de neuf ? » (${Math.round(yQdn)}), le filtre (${Math.round(yFiltres)}), la première vidéo (${Math.round(yVideo)})`);
await p.screenshot({ path: `${D}/fil-autour-1-haut.png` });
await propre("le haut du fil");

// ═══ ENTRE LES VIDÉOS : LA SÉANCE CHEZ HUGO, LA SOIRÉE DE ZOÉ ═══
// (＋ lot R8 : la carte « Crée ta vidéo avec ta figurine », toutes les cinq vidéos — à part de l'ordre des cartes d'autour)
const ordre = await fil.locator(":scope > article:not([data-carte-creer])").evaluateAll((l) => l.map((x) => x.getAttribute("data-autour") ?? "video"));
ok((await fil.locator(":scope > article[data-carte-creer]").count()) === 0, "＋ plus de carte « Crée ta vidéo » dans le fil (10 décembre 2026 : « ＋ Créer » est dans l'onglet Figurines)");
ok(ordre.slice(0, 6).join() === "video,seance,video,video,video,rdv" && ordre.length === 9, `après la première vidéo, la séance ; trois vidéos plus loin, le rendez-vous (${ordre.join()})`);
const carteS = fil.locator('article[data-autour="seance"]');
ok((await texte(carteS.locator("[data-seance-etiquette]"))) === "Chez Hugo, en direct" && (await texte(carteS.locator("[data-titre-seance]"))) === "Hugo regarde sa télé", `« Chez Hugo, en direct », « ${await texte(carteS.locator("[data-titre-seance]"))} »`);
ok((await carteS.locator(".fv-devant-fig").count()) === 1 && (await texte(carteS.locator(".fv-devant-fig small"))) === "Hugo", "… sa figurine devant sa télé");
await carteS.scrollIntoViewIfNeeded();
await p.screenshot({ path: `${D}/fil-autour-2-seance.png` });
const rejoindre = carteS.locator("[data-rejoindre]");
ok((await texte(rejoindre)) === "🙋 Demander à rejoindre Hugo", `« ${await texte(rejoindre)} »`);
await rejoindre.click();
ok(await attendre(async () => (await carteS.getAttribute("data-demande")) === "1" && (await texte(carteS.locator("[data-demande-envoyee]"))) === "🙋 Demande envoyée" && /Demande envoyée à Hugo/.test(await texte(carteS.locator(".fv-autour-bas p")))), "« 🙋 Demande envoyée à Hugo »");

const carteR = fil.locator('article[data-autour="rdv"]');
ok((await texte(carteR.locator(".fv-tete"))) === "📣 On se retrouve ?" && /^🏅 Soirée foot · /.test(await texte(carteR.locator("[data-titre-rdv]"))), `« 📣 On se retrouve ? », « ${await texte(carteR.locator("[data-titre-rdv]"))} »`);
ok(/On regarde le match ensemble/.test(await texte(carteR.locator(".fv-rdv-mot"))) && (await carteR.locator(".fv-place").count()) === 4 && (await carteR.locator(".fv-place.libre").count()) === 3, "… le mot de Zoé, quatre places dont trois libres");
ok(/Zoé propose de se retrouver/.test(await texte(carteR.locator(".fv-autour-bas > p"))) && /1\/4 confirmé/.test(await texte(carteR.locator(".fv-autour-bas > p"))), `… « ${await texte(carteR.locator(".fv-autour-bas > p"))} »`);
await carteR.scrollIntoViewIfNeeded();
await p.screenshot({ path: `${D}/fil-autour-3-rendez-vous.png` });
await carteR.locator("[data-confirmer]").click();
ok(await attendre(async () => (await texte(carteR.locator("[data-ma-place]"))) === "✓ Ma place est prise" && /2\/4 confirmés/.test(await texte(carteR.locator(".fv-autour-bas > p")))), "« Je confirme ma place » : « ✓ Ma place est prise », 2/4 confirmés");
ok((await carteR.locator("[data-voir-groupes]").getAttribute("href")) === "#groupes", "« Voir dans Mes groupes »");
await propre("les cartes entre les vidéos");

// ═══ EN GLISSANT : LE FILTRE RESTE COLLÉ SOUS LA BARRE DE L'APPLI ═══
await fil.evaluate((x) => x.scrollTo({ top: 1600 }));
await p.waitForTimeout(400);
const haut = await p.evaluate(() => {
  const f = document.querySelector("[data-filtres]")?.getBoundingClientRect();
  const q = document.querySelector("[data-reactions-du-moment]")?.getBoundingClientRect();
  const m = document.querySelector(".fv-masque")?.getBoundingClientRect();
  return { f: f?.top ?? -1, q: q?.bottom ?? -1, m: m ? [m.top, m.bottom] : [-1, -1] };
});
ok(haut.f >= 56 && haut.f <= 64 && haut.q < 60 && haut.m[0] === 0 && haut.m[1] >= 56, `le filtre reste collé sous la barre de l'appli (${Math.round(haut.f)}), « Quoi de neuf ? » est parti, le haut reste sombre (${haut.m.map(Math.round).join("-")})`);
await p.screenshot({ path: `${D}/fil-autour-4-glisse.png` });

// ═══ LE FILTRE : LES VIDÉOS SEULES ; « TOUT » : TOUT REVIENT ═══
await fil.locator('[data-filtre="foot"]').click();
ok(await attendre(async () => (await fil.locator("article[data-autour]").count()) === 0 && (await fil.locator("article[data-video]").count()) === 3), "« ⚽ » : les vidéos du foot seules, sans les cartes d'autour");
ok((await fil.evaluate((x) => x.scrollTop)) > 0 && (await yDe(fil.locator("[data-filtres]"))) < 70, "… on revient au début des vidéos, sans remonter jusqu'à « Quoi de neuf ? »");
await fil.locator('[data-filtre="tout"]').click();
ok(await attendre(async () => (await fil.locator("article[data-autour]").count()) === 2), "« Tout » : la séance et le rendez-vous reviennent");

// ═══ TOUCHER LA RÉACTION DE SAM : LE MOMENT REJOUÉ, PUIS « RÉAGIS TOI AUSSI » ═══
await fil.evaluate((x) => x.scrollTo({ top: 0 }));
await carteSam.click();
const feuille = p.locator("[data-feuille-reaction]");
ok(await attendre(async () => (await feuille.count()) === 1 && /Sam a réagi à 0:12/.test(await texte(feuille.locator("h3")))), `un toucher : « ${await texte(feuille.locator("h3"))} »`);
ok(await attendre(async () => (await feuille.locator('[data-rejouer="lecture"], [data-rejouer="moment"]').count()) === 1, 5000), "… le moment se rejoue tout de suite (la vidéo quatre secondes avant)");
// (30 novembre 2026, le propriétaire : « il me faut appuyer sur play pour que la vidéo se lance ») un téléphone ne laisse
// partir seule qu'une vidéo muette : elle part muette, « 🔊 Le son » le remet
ok(await attendre(async () => (await feuille.locator("iframe[data-faux][data-muet]").count()) === 1 && (await feuille.locator("[data-le-son]").isVisible()), 4000), "… la vidéo part toute seule, muette, et « 🔊 Le son » est là");
await p.screenshot({ path: `${D}/fil-autour-5-reaction.png` });
await feuille.locator("[data-le-son]").click();
ok(await attendre(async () => (await feuille.locator("[data-le-son]").count()) === 0, 2000), "… un toucher : le son revient");
await feuille.locator("[data-reagis-aussi]").click();
ok(await attendre(async () => (await feuille.count()) === 0 && Math.abs((await yDe(fil.locator('article[data-video="faCuis00001"]'))) - 130) < 90, 6000), `« 🛋️ Réagis toi aussi » : la vidéo, dans le fil (${Math.round(await yDe(fil.locator('article[data-video="faCuis00001"]')))})`);
await propre("les réactions du moment");

// ═══ 🙂 LES HUMEURS DU JOUR : DANS « MA MAISON » (ce que sa rangée demande) ═══
// (l'onglet « Ma maison » n'existe qu'avec l'univers pour tous, éteint ici : la route qu'il appelle)
const hum = await appel(LEA, "/api/direct/fil-videos?humeurs=1");
ok(hum.statut === 200 && (hum.humeurs?.quoiDeNeuf?.proches ?? []).map((x) => x.prenom).join() === "Sam,Hugo" && hum.humeurs.quoiDeNeuf.mienne === null && Boolean(hum.humeurs.moi), `🙂 « Les humeurs du jour », pour « Ma maison » : Sam (une tristesse, d'abord) et Hugo, et « Ton humeur » (${(hum.humeurs?.quoiDeNeuf?.proches ?? []).map((x) => x.prenom).join()})`);

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLe nouveau fil, pour tous : tout est bon");
process.exit(echecs ? 1 : 0);
