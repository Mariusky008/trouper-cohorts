// ⚔️ LE DUEL ÉCLAIR, DANS UN VRAI NAVIGATEUR (un iPhone) : lancer et jouer son tour (lots D1 et D2 ; `duel-eclair.tsx`,
// `duel-eclair-serveur.ts` ; `docs/univers/suite.md`, 2.4), contre le faux Supabase et un faux YouTube.
//
// « Le chat et le piano » dure 8 s. Léa a trouvé ça pas drôle (😐). Sam arrive à la fin, choisit 😂, puis « ⚔️ Lancer mon
// propre duel » : ClikMe lui propose Léa, « ⚔️ Le défier ». Léa voit « ⚔️ Sam te défie sur ton 😐 » dans Activité, le
// lien ouvre la scène du duel : elle joue une 🪧 pancarte. Sam rouvre le duel et joue ⏪ une preuve : les deux tours sont
// joués. Après 20 h (heure de Paris), les duels du jour sont finis : l'essai vérifie alors seulement le refus.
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

const qui = (n, prenom) => ({ id: `4d4d4d4d-0000-4000-8000-0000004d83${String(n).padStart(2, "0")}`, jeton: `jeton-duel-nav-${String(n).padStart(2, "0")}`, prenom });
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
const v = (id, titre) => ({ id, titre, chaine: "La chaîne d’essai", duree: 8, publiee: maintenant, vues: 1000 });
const VID = "dUelNav0001";
for (const t of ["foot", "series", "musique", "jeux", "tele", "humour", "cuisine", "mode", "manga", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(VID, "Le chat et le piano")] : [], le: maintenant });
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
ok((await appel(LEA, "/api/direct/fil-videos", { action: "camp", id: VID, camp: 2 })).statut === 200, "(Léa a trouvé ça pas drôle)");
const SOIR = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date())) >= 20;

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
const ctxL = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctxL.addCookies([{ name: "clikme_habitant", value: LEA.jeton, url: BASE }]);
await ctxL.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
await ctxL.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
await ctxL.addInitScript(() => {
  try {
    window.localStorage.setItem("clikme-tuto-bienvenue", "1");
  } catch {
    /* rien */
  }
});
const pL = await ctxL.newPage();
pL.on("pageerror", (e) => erreurs.push(String(e)));
p.on("pageerror", (e) => erreurs.push(String(e)));
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  return false;
};
const texte = async (loc) => (await loc.first().innerText({ timeout: 8000 }).catch(() => "")).replace(/\s+/g, " ").trim();

// ═══ SAM, À LA FIN DE LA VIDÉO ═══
const carte = p.locator(`article[data-video="${VID}"]`);
let vu = false;
for (let essai = 0; essai < 2 && !vu; essai++) {
  await p.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-decouvrir");
  vu = await attendre(async () => (await carte.locator("[data-camps]").count()) === 1, 30000);
}
ok(vu, "la vidéo se termine : la carte se retourne");
const ecran = carte.locator("[data-camps]");
await ecran.locator('[data-camp="1"]').click();
ok(await attendre(async () => (await ecran.locator("[data-camps-rejoint]").count()) === 1), "Sam choisit 😂");
const lancerDuel = ecran.locator("[data-lancer-duel]");
ok(await attendre(async () => (await lancerDuel.count()) === 1), "« ⚔️ Lancer mon propre duel »");
await lancerDuel.click();
const prop = p.locator("[data-proposition-duel]");
ok(await attendre(async () => (await prop.locator("[data-adversaire]").count()) === 1), "ClikMe trouve l'adversaire");
ok(/Léa/.test(await texte(prop.locator("[data-adversaire]"))), `… Léa, de l'autre camp (« ${await texte(prop.locator("[data-adversaire]"))} »)`);
await p.screenshot({ path: `${D}/duel-1-proposition.png` });
await prop.locator("[data-defier]").click();

if (SOIR) {
  ok(await attendre(async () => /finis à 20 h/.test(await texte(prop.locator(".de-note")))), "après 20 h : « Les duels du jour sont finis à 20 h »");
} else {
  ok(await attendre(async () => (await p.locator('[data-scene-duel][data-etat-duel="attend-b"]').count()) === 1), "Sam lance : la scène du duel, en attente de Léa");
  ok(await attendre(async () => /Défi envoyé à Léa : jusqu’à 20 h pour te répondre/.test(await p.evaluate(() => document.body.innerText))), "« ⚔️ Défi envoyé à Léa : jusqu’à 20 h pour te répondre. »");
  await p.screenshot({ path: `${D}/duel-2-envoye.png` });
  const r1 = await appel(LEA, `/api/direct/fil-videos?video=${VID}`);
  const duel = r1.details?.duels?.[0];
  ok(duel?.etat === "attend-b" && duel?.aMoi === "b", "Léa : c'est à elle (l'adversaire d'abord)");
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-lancer", id: VID, ouvert: true })).statut === 409, "un seul duel lancé par vidéo");

  // ═══ LÉA : L'INVITATION, PUIS SON TOUR ═══
  // (la cloche 🛎️ demande un compte et l'univers allumé : ce qu'Activité reçoit, puis le lien qu'elle donne)
  const act = await appel(LEA, "/api/direct/activite");
  const invit = act.duels?.[0];
  ok(act.duels?.length === 1 && act.nouveau >= 1, "Activité : l'invitation de Léa, comptée dans la cloche");
  ok(invit?.de === "Sam" && invit?.e === "😐" && invit?.titre === "Le chat et le piano", `… « ⚔️ Sam te défie sur ton 😐 » (${JSON.stringify(invit ?? {}).slice(0, 120)})`);
  const lien = `/collection?duel=${VID}.${invit?.id}#decouvrir`;
  await pL.goto(`${BASE}${lien}`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pL, "#o-decouvrir");
  const scene = pL.locator("[data-scene-duel]");
  ok(await attendre(async () => (await scene.locator('[data-mon-tour="b"]').count()) === 1, 30000), "le lien ouvre la scène du duel : à Léa de jouer");
  await scene.locator('[data-arme="pancarte"]').click();
  await scene.locator("[data-texte-duel]").fill("Le chat joue faux, c'est tout");
  await pL.screenshot({ path: `${D}/duel-4-pancarte.png` });
  await scene.locator("[data-jouer-duel]").click();
  ok(await attendre(async () => (await scene.getAttribute("data-etat-duel")) === "attend-a"), "Léa joue sa 🪧 : à Sam");
  ok(/Le chat joue faux/.test(await texte(scene.locator('[data-tour="b"]'))), "… sa pancarte, en gros");
  ok((await appel(LEA, "/api/direct/fil-videos", { action: "duel-jouer", id: VID, duel: duel?.id, arme: "pancarte", texte: "Encore" })).statut === 409, "un seul tour chacun");

  // ═══ SAM : SA PREUVE ═══
  const r2 = await appel(SAM, `/api/direct/fil-videos?video=${VID}`);
  ok(r2.details?.duels?.[0]?.aMoi === "a", "Sam : son tour");
  const r3 = await appel(SAM, "/api/direct/fil-videos", { action: "duel-jouer", id: VID, duel: duel?.id, arme: "preuve", t: 4 });
  ok(r3.duel?.etat === "fini" && r3.duel?.tours?.length === 2, "Sam joue ⏪ une preuve : les deux tours sont joués");
  const r4 = await appel(LEA, "/api/direct/activite");
  ok(!(r4.duels ?? []).length, "Activité : plus d'invitation");
  ok((await pL.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde chez Léa");
  ok(!/exemple/i.test(await pL.evaluate(() => document.body.innerText)), "jamais le mot « exemple » chez Léa");
}

ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");
ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot « exemple »");
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLe duel éclair : tout est bon");
process.exit(echecs ? 1 : 0);
