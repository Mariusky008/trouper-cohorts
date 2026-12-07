// 🗳️ « ET TES POTES ? », DANS UN VRAI NAVIGATEUR — lot L3 (`potes-duel.ts`, `debat-ouvert.tsx`, `potes-duel.tsx` ; maquette
// validée le 5 décembre 2026, https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1, scènes « Vu par Inès » et « Le
// lendemain »), contre le faux Supabase.
//
// Deux duels en direct entre Elodie et Fabiano (pour ne pas dépendre de l'heure) : l'un a rendu son verdict il y a une
// heure (les potes votent encore 23 h), l'autre il y a 26 h (le vote des potes est fermé).
// - Inès arrive par le lien, sans compte : « 🗳️ Et tes potes ? Qui a raison ? », deux gros boutons ; elle ne voit pas où
//   penchent les potes avant d'avoir voté ; un toucher, sa silhouette s'assoit chez Fabiano ; les deux verdicts.
// - Elodie (une joueuse) ouvre le lien : le compteur, « 🔒 Fabiano et toi seuls voyez ce chiffre » ; elle ne vote pas.
//   Dans l'appli, sur le verdict : « 🗳️ Et tes potes ? · 3 votes », « ↗ Partager encore » ouvre le partage de l'épisode.
// - Teddy (spectateur) ne voit jamais le nombre ; le duel fermé : « 🏁 Les potes ont basculé chez Elodie », pour tous.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const parisDu = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const jour = parisDu(Date.now());
const q8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f4f4f4f4-0000-4000-8000-0000004ff0${n}`, jeton: `jeton-potes-duel-0${n}`, prenom });
const ELODIE = qui(1, "Elodie");
const FABIANO = qui(2, "Fabiano");
const TEDDY = qui(3, "Teddy");
const GENS = [ELODIE, FABIANO, TEDDY];
const maintenant = new Date().toISOString();
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 300, height: 450, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="350"><rect y="150" width="200" height="200" rx="40" fill="#7a3e2a"/><circle cx="100" cy="90" r="80" fill="#f0c8a0"/></svg>`), left: 50, top: 50 }])
  .png()
  .toBuffer();
for (const x of GENS) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant }]);
}
const V = "dPotes00001";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [{ id: V, titre: "La demande au stade", chaine: "La chaîne d’essai", duree: 300, publiee: maintenant, vues: 4000 }] : [], le: maintenant });
const ROUTE = "/api/direct/fil-videos";
const appel = async (x, corps) => {
  const r = await fetch(`${BASE}${ROUTE}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const voter = async (cle, cote, x = null) => {
  const r = await fetch(`${BASE}/api/direct/debat/${cle}`, { method: "POST", headers: { "content-type": "application/json", ...(x ? { cookie: `clikme_habitant=${x.jeton}` } : {}) }, body: JSON.stringify({ cote }) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};

// (deux duels en direct : le verdict tombe 28 s après le défi)
const H = 3_600_000;
const camps = [
  { e: "🪤", texte: "C’est un piège" },
  { e: "💍", texte: "C’est romantique" },
];
const duelEnDirect = (id, t0) => ({
  id, video: V, titre: "La demande au stade", t: null, question: "Elle a eu raison ?", camps,
  a: { q: q8(FABIANO.id), prenom: "Fabiano", figurine: null, camp: 1 }, b: { q: q8(ELODIE.id), prenom: "Elodie", figurine: null, camp: 2 }, jour: parisDu(t0), le: t0,
  direct: { lance: t0, accepte: t0 + 2000 }, accord: { a: true, b: true },
  tours: [{ de: "b", arme: "pancarte", texte: "ELLE A DIT OUI. FIN DU DÉBAT.", le: t0 + 5000 }, { de: "a", arme: "pancarte", texte: "C’EST UN PIÈGE", le: t0 + 12_000 }],
  ha: FABIANO.id, hb: ELODIE.id,
});
const OUVERT = "potes0ouvert";
const FERME = "potes00ferme";
await json(`decouvrir/duels/adultes/${V}/${OUVERT}.json`, duelEnDirect(OUVERT, Date.now() - H));
await json(`decouvrir/duels/adultes/${V}/${FERME}.json`, duelEnDirect(FERME, Date.now() - 26 * H));
// (la salle de chacun : elle a basculé chez Elodie — deux chez elle, un chez Fabiano)
for (const id of [OUVERT, FERME]) {
  await json(`decouvrir/duels/adultes/${V}/salle-${id}/spec0001.json`, { h: "x", prenom: "Kilian", figurine: null, cote: "b", le: 1 });
  await json(`decouvrir/duels/adultes/${V}/salle-${id}/spec0002.json`, { h: "x", prenom: "Aurelia", figurine: null, cote: "b", le: 1 });
  await json(`decouvrir/duels/adultes/${V}/salle-${id}/spec0003.json`, { h: "x", prenom: "Nour", figurine: null, cote: "a", le: 1 });
}
// (le duel fermé : ses potes avaient voté — deux chez Elodie, un chez Fabiano)
await json(`decouvrir/duels/adultes/${V}/apres-${FERME}/vpote0001.json`, { cote: "b", le: 1 });
await json(`decouvrir/duels/adultes/${V}/apres-${FERME}/vpote0002.json`, { cote: "b", le: 1 });
await json(`decouvrir/duels/adultes/${V}/apres-${FERME}/vpote0003.json`, { cote: "a", le: 1 });
const CLE = `a.${V}.${OUVERT}`;
const CLE_F = `a.${V}.${FERME}`;

const FAUX_YT = `
window.__yt = [];
window.YT = { Player: function (el, o) {
  const moi = { id: o.videoId, etat: -1, parti: false, t0: 0, cale: null };
  window.__yt.push(moi);
  const f = document.createElement("iframe");
  f.setAttribute("data-faux", o.videoId);
  el.replaceWith(f);
  const ev = o.events || {};
  const jouer = () => { moi.etat = 1; moi.t0 = Date.now(); ev.onStateChange && ev.onStateChange({ data: 1 }); };
  this.mute = () => {}; this.unMute = () => {}; this.isMuted = () => true; this.setVolume = () => {};
  this.playVideo = jouer;
  this.pauseVideo = () => { moi.etat = 2; ev.onStateChange && ev.onStateChange({ data: 2 }); };
  this.seekTo = (s) => { moi.cale = s; moi.t0 = Date.now() - (Number(s) || 0) * 1000; };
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
async function telephone(x) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
  if (x) await ctx.addCookies([{ name: "clikme_habitant", value: x.jeton, url: BASE }]);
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
  p.on("pageerror", (e) => erreurs.push(`${x?.prenom ?? "visiteuse"} : ${String(e)}`));
  return p;
}
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
};
const texte = async (loc) => (await loc.first().innerText({ timeout: 4000 }).catch(() => "")).replace(/\s+/g, " ").trim();
const propre = async (p, nom) => {
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${nom} : rien ne déborde`);
  ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), `${nom} : jamais le mot interdit`);
};
const ouvrirLien = async (p, cle, id) => {
  await p.goto(`${BASE}/debat/${cle}`, { waitUntil: "domcontentloaded" });
  const db = p.locator(`[data-debat-ouvert="${id}"]`);
  await attendre(async () => (await db.getAttribute("data-pret").catch(() => "")) === "1", 30000);
  return db;
};

// ═══ INÈS ARRIVE PAR LE LIEN, SANS COMPTE ═══
const pI = await telephone(null);
const db = await ouvrirLien(pI, CLE, OUVERT);
ok((await db.getAttribute("data-potes")) === "ouvert", "Inès arrive par le lien, sans compte : les potes votent");
const potesI = db.locator("[data-et-tes-potes]");
ok(/🗳️ Et tes potes \? Qui a raison \?/.test(await texte(potesI.locator("h1"))) && /Pas besoin de compte · jusqu’à (demain )?\d+ h/.test(await texte(potesI.locator("h1"))), `… « ${await texte(potesI.locator("h1"))} »`);
ok((await db.locator("[data-tribune-debat]").count()) === 2 && /C’est un piège/.test(await texte(db.locator('[data-tribune-debat="a"]'))) && /avec Elodie/.test(await texte(db.locator('[data-tribune-debat="b"]'))), "… deux gros boutons, un camp chacun");
ok((await db.locator("[data-potes-tetes]").count()) === 0 && /celui des potes compte à part/.test(await texte(potesI)), "… elle ne voit pas où penchent les potes avant d'avoir voté");
ok(/🏁 La salle · chez Elodie/.test(await texte(db.locator("[data-verdict-salle]"))) && /son verdict ne bouge pas/.test(await texte(db.locator("[data-verdict-salle]"))), "… « 🏁 La salle · chez Elodie · son verdict ne bouge pas »");
await pI.screenshot({ path: `${D}/potes-1-lien.png` });
await db.locator('[data-tribune-debat="a"]').click();
ok(await attendre(async () => (await db.getAttribute("data-ma-tribune")) === "a"), "un toucher : elle vote pour Fabiano");
ok(/✓ Ta silhouette s’assoit chez Fabiano/.test(await texte(db.locator("[data-assis]"))), "… « ✓ Ta silhouette s’assoit chez Fabiano »");
ok((await db.locator('[data-potes-tetes="a"] i.moi').count()) === 1, "… et elle voit maintenant où penchent les potes : sa tête, chez Fabiano");
ok(!/\d+ votes?/.test(await texte(potesI)), "… jamais un chiffre de votes");
await pI.screenshot({ path: `${D}/potes-2-vote.png` });
await propre(pI, "Inès");
await pI.reload({ waitUntil: "domcontentloaded" });
await attendre(async () => (await pI.locator("[data-debat-ouvert]").getAttribute("data-pret").catch(() => "")) === "1", 30000);
ok((await pI.locator("[data-debat-ouvert]").getAttribute("data-ma-tribune")) === "a", "elle revient : son vote est gardé (un par téléphone)");

// (deux autres potes, chez Elodie)
ok((await voter(CLE, "b")).statut === 200 && (await voter(CLE, "b")).statut === 200, "(deux autres potes votent pour Elodie)");
ok((await voter(CLE, "a", ELODIE)).statut === 409 && /Tu joues ce duel/.test((await voter(CLE, "a", ELODIE)).error ?? ""), "une joueuse ne vote pas : « Tu joues ce duel : ce sont tes potes qui votent. »");

// ═══ ELODIE, UNE DES JOUEUSES : LE COMPTEUR ═══
const vueE = (await appel(ELODIE, { action: "duel-salle", id: V, duel: OUVERT })).salle;
ok(vueE?.potes?.ouvert === true && vueE.potes.total === 3 && typeof vueE.potes.penche === "number", `Elodie : « 🗳️ Et tes potes ? · 3 votes », la jauge (${JSON.stringify(vueE?.potes ?? {})})`);
const vueT = (await appel(TEDDY, { action: "duel-salle", id: V, duel: OUVERT })).salle;
ok(vueT?.potes?.ouvert === true && !("total" in vueT.potes) && !("tetes" in vueT.potes) && !("penche" in vueT.potes), "Teddy (spectateur) : ni le nombre, ni où penchent les potes");
ok(vueE?.resultat?.bascule === "b", "le verdict de la salle ne bouge pas (chez Elodie)");
const pE = await telephone(ELODIE);
const dbE = await ouvrirLien(pE, CLE, OUVERT);
ok(/🗳️ Et tes potes \? · 3 votes/.test(await texte(dbE.locator("[data-potes-joueurs]"))) && /🔒 Fabiano et toi seuls voyez ce chiffre/.test(await texte(dbE.locator("[data-potes-joueurs]"))), "Elodie ouvre son lien : « 🗳️ Et tes potes ? · 3 votes · 🔒 Fabiano et toi seuls voyez ce chiffre »");
ok((await dbE.locator("[data-tribune-debat]").count()) === 0, "… sans boutons pour voter");
await pE.screenshot({ path: `${D}/potes-3-joueuse-lien.png` });
// (dans l'appli, sur le verdict)
await pE.goto(`${BASE}/collection?duel=${V}.${OUVERT}&v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(pE, "#o-decouvrir");
const bloc = pE.locator('[data-potes-joueurs="ouvert"]').first();
ok(await attendre(async () => (await bloc.count()) === 1, 45000), "dans l'appli, sur le verdict du duel : « Et tes potes ? »");
ok(/🗳️ Et tes potes \? · 3 votes/.test(await texte(bloc)) && /🔒 Fabiano et toi seuls voyez ce chiffre · jusqu’à/.test(await texte(bloc)), `… « ${await texte(bloc)} »`);
ok(Number(await bloc.locator("[data-jauge-potes]").getAttribute("data-jauge-potes")) > 50, "… la jauge penche vers Elodie (à droite), sans chiffre");
await pE.screenshot({ path: `${D}/potes-4-verdict.png` });
await bloc.locator("[data-partager-encore]").click();
const part = pE.locator("[data-partage-episode]");
ok(await attendre(async () => (await part.count()) === 1, 6000), "« ↗ Partager encore » : le partage de l'épisode");
ok(/Tes potes le voient et votent, sans compte · jusqu’à/.test(await texte(part.locator("[data-feuille-potes]"))), `… « ${await texte(part.locator("[data-feuille-potes]"))} »`);
await pE.screenshot({ path: `${D}/potes-5-partager.png` });
await propre(pE, "Elodie");

// ═══ LE DUEL D'IL Y A 26 H : LE VOTE DES POTES EST FERMÉ ═══
const pS = await telephone(null);
const dbF = await ouvrirLien(pS, CLE_F, FERME);
ok((await dbF.getAttribute("data-potes")) === "ferme" && /Le vote des potes est fermé/.test(await texte(dbF.locator("[data-et-tes-potes] h1"))), "26 h après : « Le vote des potes est fermé. »");
ok((await dbF.locator("[data-tribune-debat]").count()) === 0, "… plus de boutons");
ok(/🗳️ Les potes · chez Elodie/.test(await texte(dbF.locator("[data-verdict-potes]"))) && /🏁 La salle · chez Elodie/.test(await texte(dbF.locator("[data-verdict-salle]"))), "… les deux verdicts : la salle et les potes, chez Elodie");
ok(!/\d+ votes?/.test(await texte(dbF.locator("[data-et-tes-potes]"))), "… sans le nombre");
ok((await voter(CLE_F, "a")).statut === 409, "on ne vote plus");
const vueEF = (await appel(ELODIE, { action: "duel-salle", id: V, duel: FERME })).salle;
ok(vueEF?.potes?.ouvert === false && vueEF.potes.bascule === "b" && vueEF.potes.total === 3, "Elodie : « 🏁 Les potes ont basculé chez toi · 3 votes »");
const vueTF = (await appel(TEDDY, { action: "duel-salle", id: V, duel: FERME })).salle;
ok(vueTF?.potes?.bascule === "b" && !("total" in vueTF.potes), "Teddy : le verdict des potes, sans le nombre");
await pS.screenshot({ path: `${D}/potes-6-ferme.png` });
await propre(pS, "la visiteuse");

ok(!erreurs.length, `aucune erreur dans les pages${erreurs.length ? ` : ${erreurs.slice(0, 3).join(" | ")}` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\n« Et tes potes ? » : tout est bon.");
process.exit(echecs ? 1 : 0);
