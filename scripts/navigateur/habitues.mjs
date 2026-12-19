// 🛋️ LES QUATRE HABITUÉS DU SALON, DANS UN VRAI NAVIGATEUR (un iPhone) : la salle du fil (`fil-videos.tsx`,
// `habitues-salle.ts` ; `docs/univers/suite.md`, 4.3), contre le faux Supabase et un faux YouTube.
//
// Sam entre seul dans la salle : Jojo est assis (un seul habitué depuis le 14 décembre 2026) — les figurines des amis de l'essai du visage, pas
// des bonshommes dessinés — chacun marqué « Habitué du salon ». Il rit : un seul
// lui répond (« Haha, toi aussi ! 😂 »), puis la salle revient au calme. Il touche Jojo : la fiche le dit en clair.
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

const qui = (n, prenom) => ({ id: `4c4c4c4c-0000-4000-8000-0000004c84${String(n).padStart(2, "0")}`, jeton: `jeton-habitues-nav-${String(n).padStart(2, "0")}`, prenom });
const SAM = qui(2, "Sam");
const GENS = [SAM];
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
const v = (id, titre) => ({ id, titre, chaine: "La chaîne d’essai", duree: 300, publiee: maintenant, vues: 1000 });
const VID = "hAbitueNav1";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(VID, "Le chat et le piano")] : [], le: maintenant });
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};

// (🛋️ les figurines des amis de l'essai du visage — la sienne, puis quatre amis : les habitués du salon les prennent)
{
  const carre = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();
  for (const [k, couleur] of ["#888888", "#e67e22", "#3498db", "#27ae60", "#8e44ad"].entries()) {
    const id = `ab${String(k).padStart(10, "0")}`;
    const d = `essais-visage/${id}`;
    await json(`${d}/fiche.json`, { id, prenom: `Ami ${k}`, moi: k === 0, le: new Date(Date.now() - (10 - k) * 60000).toISOString(), accord: true });
    await json(`${d}/reperes.json`, { ratio: 0.6, reperes: { tete: [0.3, 0.04, 0.4, 0.3], pivot: [0.5, 0.32] }, boite: [0, 0, 1, 1], tetePx: [0, 0, 1, 1], taille: [300, 500] });
    await deposer(`${d}/corps.png`, await carre(300, 500, couleur), "image/png");
    await deposer(`${d}/tete.png`, await carre(120, 150, "#f5cba7"), "image/png");
    for (const e of ["sourire", "rire", "surprise", "bof", "grimace"]) await deposer(`${d}/tete-${e}.png`, await carre(120, 150, e === "rire" ? "#f1948a" : "#fad7a0"), "image/png");
  }
}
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

// ═══ SEUL DANS LA SALLE ═══
const carte = p.locator(`article[data-video="${VID}"]`);
let vu = false;
for (let essai = 0; essai < 2 && !vu; essai++) {
  await p.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-decouvrir");
  vu = await attendre(async () => (await carte.locator("[data-entrer]").count()) === 1, 30000);
}
ok(vu, "la carte du fil est là");
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.locator("[data-gradin]").count()) === 1), "Sam entre : la salle se déplie");
const hab = carte.locator("[data-habitue]");
ok(await attendre(async () => (await hab.count()) === 1), `seul : un seul habitué est assis, 14 décembre 2026 (${await hab.count()})`);
ok((await hab.filter({ hasText: "Habitué du salon" }).count()) === 1, "… marqué « Habitué du salon »");
const tous = await texte(carte.locator("[data-gradin]"));
ok(tous.includes("Jojo") && !["Gus", "Titi", "Lou"].some((x) => tous.includes(x)), "… Jojo, et lui seul");
ok(await attendre(async () => (await hab.locator("[data-vivante] img.fvv-corps").evaluateAll((l) => l.filter((i) => i.complete && i.naturalWidth > 0).length)) === 1), "… avec la vrai Mini-moi d'un ami (son corps, sa tête)");
ok(!/Ami \d/.test(tous), "… jamais le prénom de l'ami : le nom du rôle");
ok(!/dedans/.test(await texte(carte.locator("[data-entrer]"))), "… jamais comptés dans « dedans »");
const salle = await appel(SAM, `/api/direct/fil-videos?video=${VID}`);
ok(!JSON.stringify(salle).includes("Jojo"), "… et rien côté serveur");
await p.screenshot({ path: `${D}/habitues-1-salle.png` });

await carte.locator('[data-reagir="rire"]').click();
ok(await attendre(async () => (await carte.locator("[data-habitue-parle]").count()) === 1, 6000), "Sam rit : un habitué lui répond");
ok((await carte.locator("[data-moment-salle]").count()) === 0, "… une fois son Mini-moi revenue à sa place (elle ne le cache plus)");
ok((await texte(carte.locator("[data-habitue-parle]"))) === "Haha, toi aussi ! 😂", "… Jojo : « Haha, toi aussi ! 😂 »");
ok((await carte.locator("[data-habitue].parle").count()) === 1, "… un seul bouge à la fois");
ok((await carte.locator('[data-habitue="enthousiaste"] [data-vivante]').getAttribute("data-expression")) === "rire", "… avec la tête du rire");
await p.screenshot({ path: `${D}/habitues-2-reponse.png` });
ok(await attendre(async () => (await carte.locator("[data-habitue-parle]").count()) === 0, 3000), "… puis la salle revient au calme");
await carte.locator('[data-reagir="coeur"]').click();
await p.waitForTimeout(1200);
ok((await carte.locator("[data-habitue-parle]").count()) === 0, "un autre geste tout de suite : personne ne répond (une réplique toutes les 8 s)");

await carte.locator('[data-habitue="enthousiaste"]').click();
const fiche = carte.locator("[data-fiche-habitue]");
ok(await attendre(async () => (await fiche.count()) === 1), "Sam touche Jojo : sa fiche s'ouvre");
const tf = await texte(fiche);
ok(tf.includes("Jojo · l’Enthousiaste") && tf.includes("Je ne suis pas une vraie personne") && tf.includes("je ne connais pas la vidéo"), "… « Jojo · l’Enthousiaste », pas une vraie personne, ne connaît pas la vidéo");
await p.screenshot({ path: `${D}/habitues-3-fiche.png` });
await fiche.locator("[data-fermer-habitue]").click();
ok(await attendre(async () => (await fiche.count()) === 0), "« Fermer »");

ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");
ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot « exemple »");
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLes habitués du salon : tout est bon");
process.exit(echecs ? 1 : 0);
