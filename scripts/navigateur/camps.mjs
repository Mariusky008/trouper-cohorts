// ⚖️ CHOISIR SON CAMP, DANS UN VRAI NAVIGATEUR (un iPhone) : la carte du fil (`fil-videos.tsx`, `camps.ts` ;
// `docs/univers/suite.md`, 2.3), contre le faux Supabase et un faux YouTube.
//
// « Le chat et le piano » dure 8 s. À sa fin, la carte se retourne : « Vidéo terminée », « Ça t’a fait rire ? », la tête de
// Léa côté 😐. Sam choisit 😂 : « ✓ Ta figurine a rejoint sa tribune ». « Plus tard » referme.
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

const qui = (n, prenom) => ({ id: `4c4c4c4c-0000-4000-8000-0000004c83${String(n).padStart(2, "0")}`, jeton: `jeton-camps-nav-${String(n).padStart(2, "0")}`, prenom });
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
const VID = "cAmpsNav001";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(VID, "Le chat et le piano")] : [], le: maintenant });
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
ok((await appel(LEA, "/api/direct/fil-videos", { action: "camp", id: VID, camp: 2 })).statut === 200, "(Léa a trouvé ça pas drôle)");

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

// ═══ LA FIN DE LA VIDÉO ═══
const carte = p.locator(`article[data-video="${VID}"]`);
let vu = false;
for (let essai = 0; essai < 2 && !vu; essai++) {
  await p.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-decouvrir");
  vu = await attendre(async () => (await p.locator("[data-ecran-camps]").count()) === 1, 30000);
}
ok(vu, "la vidéo se termine : la carte se retourne");
const ecran = p.locator("[data-ecran-camps]");
ok(/Ton avis \?/.test(await texte(ecran.locator(".ec-haut"))), "… « Ton avis ? » (10 décembre 2026 : une carte en bas, plus un écran entier)");
ok((await texte(ecran.locator("[data-camps-question]"))) === "Ça t’a fait rire ?", "… « Ça t’a fait rire ? »");
ok((await ecran.locator('[data-camp="2"] [data-camp-tetes] .ec-rond').count()) === 1 && (await ecran.locator('[data-camp="1"] [data-camp-tetes] .ec-rond').count()) === 0, "… la tête de Léa côté 😐, rien côté 😂");
ok(!/\d/.test(await texte(ecran.locator(".ec-tribunes"))), "… jamais un chiffre");
await p.screenshot({ path: `${D}/camps-1-question.png` });

await ecran.locator('[data-camp="1"]').click();
ok(await attendre(async () => (await ecran.locator("[data-camps-rejoint]").count()) === 1), "Sam choisit 😂 : « ✓ Tu es dans le camp 😂 J’ai ri »");
ok((await ecran.locator('[data-camp="1"].mien [data-camp-tetes] .ec-rond').count()) === 1, "… sa tête rejoint le camp 😂");
await p.waitForTimeout(1200);
await p.screenshot({ path: `${D}/camps-2-choisi.png` });
const lu = await appel(LEA, `/api/direct/fil-videos?video=${VID}`);
ok(lu.details?.camps?.cotes[0].qui.some((x) => x.prenom === "Sam"), "Léa le verra dans l'autre camp");

await ecran.locator("[data-camps-fermer]").click();
ok(await attendre(async () => (await p.locator("[data-ecran-camps]").count()) === 0), "« Plus tard » : la carte revient");

ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");
ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot « exemple »");
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nChoisir son camp : tout est bon");
process.exit(echecs ? 1 : 0);
