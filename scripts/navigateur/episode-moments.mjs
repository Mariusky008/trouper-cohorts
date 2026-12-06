// ✨ L'ÉPISODE DES MEILLEURS MOMENTS, DANS UN VRAI NAVIGATEUR — lot L3 (`moments-duel.ts`, `episode-duel.tsx` ; maquette
// validée le 5 décembre 2026, https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1), contre le faux Supabase.
//
// 1. Pendant un duel en direct, Teddy traverse et donne un ❤️ pendant le tour d'Elodie : chaque geste garde le tour
//    regardé et sa seconde (celle que son téléphone a vue ; sinon, en direct, celle du tour qui passe).
// 2. Le débat d'hier : Elodie et Fabiano ont chacun parlé (deux phrases chacun, horodatées par la transcription) ; la
//    salle a traversé et donné des ❤️ à certaines phrases. Une amie arrive par le lien, sans compte, et lance l'épisode :
//    « ✨ ClikMe garde les 3 meilleurs moments » (une seule fois), puis « ✨ Moment 1/3 » … chacun sa phrase entière, sa
//    voix jouée de sa fenêtre (jamais au milieu d'une phrase), et ce que la salle y a fait, sans nom ni visage.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { BASE, D, F, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const lire = async (chemin) => (await fetch(`${STOCK}/figurines-clients/${chemin}`)).json().catch(() => null);
const parisDu = (ms) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const jour = parisDu(Date.now());
// (la clé courte d'un habitant dans les duels : `qui8` de `talkie-serveur.ts`)
const q8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `e3e3e3e3-0000-4000-8000-0000003ee0${n}`, jeton: `jeton-episode-moments-0${n}`, prenom });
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
const V = "dMoments001";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [{ id: V, titre: "La demande au stade", chaine: "La chaîne d’essai", duree: 300, publiee: maintenant, vues: 4000 }] : [], le: maintenant });
const ROUTE = "/api/direct/fil-videos";
const appel = async (x, corps) => {
  const r = await fetch(`${BASE}${ROUTE}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
// (Fabiano, camp 1 : « C'est un piège » ; Elodie, camp 2 : « C'est romantique »)
const camps = [
  { e: "🪤", texte: "C’est un piège" },
  { e: "💍", texte: "C’est romantique" },
];

// ═══ 1. PENDANT LE DUEL EN DIRECT : CHAQUE GESTE DE LA SALLE GARDE SA SECONDE ═══
const ID = "direct0momen";
const t0 = Date.now();
await json(`decouvrir/duels/adultes/${V}/${ID}.json`, {
  id: ID, video: V, titre: "La demande au stade", t: null, question: "Elle a eu raison ?", camps,
  a: { q: q8(FABIANO.id), prenom: "Fabiano", figurine: null, camp: 1 }, b: { q: q8(ELODIE.id), prenom: "Elodie", figurine: null, camp: 2 }, jour, le: t0 - 30_000,
  direct: { lance: t0 - 30_000, accepte: t0 - 28_000 },
  tours: [{ de: "b", arme: "voix", son: `decouvrir/duels/adultes/${V}/son/${ID}-b.webm`, duree: 20, le: t0 - 3_000 }],
  ha: FABIANO.id, hb: ELODIE.id,
});
const passe = await appel(TEDDY, { action: "duel-bouger", id: V, duel: ID, cote: "b", moment: { de: "b", s: 1.4 } });
ok(passe.statut === 200 && passe.enDirect === true, `Teddy traverse pendant le tour d'Elodie (${passe.statut} ${passe.error ?? ""})`);
const moi = q8(TEDDY.id);
ok([...(passe.salle?.tribunes?.b ?? [])].some((x) => x.moi && x.q === moi), "… sa tête dans la tribune d'Elodie");
const coeur = await appel(TEDDY, { action: "duel-bouger", id: V, duel: ID, coeur: "b" });
ok(coeur.statut === 200, "… puis lui donne un ❤️ (sans seconde envoyée)");
const faux = await appel(TEDDY, { action: "duel-bouger", id: V, duel: ID, cote: "a", moment: { de: "a", s: 3 } });
ok(faux.statut === 200, "… puis passe chez Fabiano, avec une seconde d'un tour pas encore joué");
const place = await lire(`decouvrir/duels/adultes/${V}/salle-${ID}/${moi}.json`);
const rx = place?.rx ?? [];
ok(rx.length === 3, `ses trois gestes sont gardés (${JSON.stringify(rx)})`);
ok(rx[0]?.de === "b" && rx[0]?.s === 1.4 && rx[0]?.quoi === "passe" && rx[0]?.vers === "b", "1 · la traversée : le tour d'Elodie, à 1,4 s (la seconde que son téléphone a vue)");
ok(rx[1]?.de === "b" && rx[1]?.quoi === "coeur" && rx[1]?.s >= 2 && rx[1]?.s <= 6, `2 · le ❤️ : en direct, la seconde du tour qui passe (${rx[1]?.s} s)`);
ok(rx[2]?.de === "b" && rx[2]?.vers === "a", "3 · une seconde impossible (un tour pas joué) n'est pas crue : celle du tour qui passe");
ok((await appel(FABIANO, { action: "duel-bouger", id: V, duel: ID, coeur: "b", moment: { de: "b", s: 2 } })).statut === 200, "(un joueur peut donner un ❤️ à l'autre…)");
const placeF = await lire(`decouvrir/duels/adultes/${V}/salle-${ID}/${q8(FABIANO.id)}.json`);
ok(Array.isArray(placeF?.coeurs) && placeF.coeurs.includes("b"), "(son ❤️ est gardé)");
ok(!placeF?.rx?.length, "… mais ses gestes ne comptent pas pour les moments (seule la salle compte)");
// 😂 (la rangée « Réagis ») une réaction pendant le tour : sa seconde, son heure ; douze par minute ; pas les joueurs
const rit = await appel(TEDDY, { action: "duel-bouger", id: V, duel: ID, reaction: "rire", moment: { de: "b", s: 2.2 } });
ok(rit.statut === 200, `😂 Teddy rit pendant le tour d'Elodie (${rit.statut} ${rit.error ?? ""})`);
ok(rit.salle?.reactions?.some((x) => x.cle === "rire" && x.moi && x.prenom === "Teddy"), "… sa réaction revient avec la salle (elle s'envole de sa tête)");
const rxT = (await lire(`decouvrir/duels/adultes/${V}/salle-${ID}/${moi}.json`))?.rx ?? [];
ok(rxT.at(-1)?.quoi === "rire" && rxT.at(-1)?.de === "b" && rxT.at(-1)?.s === 2.2 && typeof rxT.at(-1)?.le === "number", "… gardée avec le tour, sa seconde et son heure");
ok((await appel(FABIANO, { action: "duel-bouger", id: V, duel: ID, reaction: "rire", moment: { de: "b", s: 2 } })).statut === 409, "un joueur ne réagit pas dans la salle du duel");
const vueTeddy = (await appel(ELODIE, { action: "duel-salle", id: V, duel: ID })).salle;
ok(vueTeddy?.reactions?.some((x) => x.cle === "rire" && x.prenom === "Teddy" && !x.moi), "Elodie voit le rire de Teddy (pour le message « 😂 Teddy rit »)");
let n429 = 0;
for (let k = 0; k < 12; k++) if ((await appel(TEDDY, { action: "duel-bouger", id: V, duel: ID, reaction: "bravo", moment: { de: "b", s: 3 + k * 0.1 } })).statut === 429) n429++;
ok(n429 === 1, "douze réactions par minute au plus : la treizième attend (« Doucement »)");

// ═══ 2. LE DÉBAT D'HIER : SES MEILLEURS MOMENTS ═══
const ID2 = "hier0moments";
const hier = parisDu(Date.now() - 86_400_000);
await json(`decouvrir/duels/adultes/${V}/${ID2}.json`, {
  id: ID2, video: V, titre: "La demande au stade", t: null, question: "Elle a eu raison ?", camps,
  a: { q: q8(FABIANO.id), prenom: "Fabiano", figurine: null, camp: 1 }, b: { q: q8(ELODIE.id), prenom: "Elodie", figurine: null, camp: 2 }, jour: hier, le: Date.now() - 86_400_000,
  accord: { a: true, b: true },
  tours: [
    { de: "b", arme: "voix", son: `decouvrir/duels/adultes/${V}/son/${ID2}-b.webm`, duree: 8, texte: "Elle a dit oui, fin du débat ! Un stade entier pour dire je t’aime.", phrases: [{ a: 0.2, b: 3.4, texte: "Elle a dit oui, fin du débat !" }, { a: 3.9, b: 7.5, texte: "Un stade entier pour dire je t’aime." }], le: 1 },
    { de: "a", arme: "voix", son: `decouvrir/duels/adultes/${V}/son/${ID2}-a.webm`, duree: 9, texte: "Devant tout un stade, elle pouvait pas dire non. C’est un piège !", phrases: [{ a: 0.3, b: 4.1, texte: "Devant tout un stade, elle pouvait pas dire non." }, { a: 4.6, b: 8.6, texte: "C’est un piège !" }], le: 2 },
  ],
  ha: FABIANO.id, hb: ELODIE.id,
});
for (const de of ["a", "b"]) await deposer(`decouvrir/duels/adultes/${V}/son/${ID2}-${de}.webm`, Buffer.from("son"), "audio/webm");
const spect = (prenom, cote, r) => ({ h: "x", prenom, figurine: null, cote, le: 1, rx: [r] });
await json(`decouvrir/duels/adultes/${V}/salle-${ID2}/spec0001.json`, spect("Inès", "b", { de: "b", s: 5.5, quoi: "passe", vers: "b" }));
await json(`decouvrir/duels/adultes/${V}/salle-${ID2}/spec0002.json`, spect("Nour", "b", { de: "b", s: 6.2, quoi: "coeur", vers: "b" }));
await json(`decouvrir/duels/adultes/${V}/salle-${ID2}/spec0003.json`, spect("Paul", "a", { de: "a", s: 2.5, quoi: "passe", vers: "a" }));
await json(`decouvrir/duels/adultes/${V}/salle-${ID2}/spec0004.json`, spect("Zoé", "b", { de: "a", s: 7, quoi: "coeur", vers: "a" }));
await json(`decouvrir/duels/adultes/${V}/salle-${ID2}/spec0005.json`, spect("Tom", "a", { de: "a", s: 7.4, quoi: "passe", vers: "a" }));
await json(`decouvrir/duels/adultes/${V}/salle-${ID2}/spec0006.json`, spect("Lou", "b", { de: "a", s: 7.2, quoi: "rire", le: 1 }));
const vueE = (await appel(ELODIE, { action: "duel-salle", id: V, duel: ID2 })).salle;
ok(vueE?.resultat?.bascule === "b", "le verdict d'hier : la salle a basculé chez Elodie");
ok(JSON.stringify(vueE?.montage?.moments) === "[1,2,3]", `les moments : « Un stade entier… », « Devant tout un stade… », « C’est un piège ! » (${JSON.stringify(vueE?.montage?.moments)})`);
ok(vueE?.montage?.phrases?.length === 4 && vueE.montage.phrases[1].rx.map((x) => x.prenom).join() === "Inès,Nour", "… avec les visages de ce que la salle y a fait (Inès, Nour)");
ok(!JSON.stringify(vueE?.montage ?? {}).match(/"(n|score|gens)":/), "… jamais un nombre de réactions");

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
// (chaque voix lancée : d'où elle part — la fenêtre de sa phrase)
await ctx.addInitScript(() => {
  window.__sons = [];
  const jouer = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    window.__sons.push({ src: this.src, t: this.currentTime });
    return jouer.call(this);
  };
});
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(String(e)));
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  return false;
};
const texte = async (loc) => (await loc.first().innerText({ timeout: 4000 }).catch(() => "")).replace(/\s+/g, " ").trim();
const dernierSon = () => p.evaluate(() => window.__sons.at(-1) ?? null);

await p.goto(`${BASE}/debat/a.${V}.${ID2}`, { waitUntil: "domcontentloaded" });
const db = p.locator(`[data-debat-ouvert="${ID2}"]`);
ok(await attendre(async () => (await db.getAttribute("data-pret").catch(() => "")) === "1", 30000), "l'amie arrive par le lien, sans compte");
ok(/Épisode · 0:32/.test(await texte(db.locator("[data-jouer-episode]"))), `… l'épisode des meilleurs moments : 0:32 (${await texte(db.locator("[data-jouer-episode] .db-duree"))})`);
await db.locator("[data-jouer-episode]").click();
const ep = p.locator(`[data-episode-duel="${ID2}"]`);
const fab = ep.locator("[data-fabrication-episode]");
ok(await attendre(async () => (await fab.count()) === 1, 5000), "la première fois : « ✨ ClikMe garde les 3 meilleurs moments »");
ok((await fab.locator("[data-phrase-montage]").count()) === 4, "… les phrases du débat, les quatre");
ok(/Le débat · 0:19 · ce que la salle a fait, à la seconde/.test(await texte(fab)), `… « ${await texte(fab.locator(".ep-fab-sous"))} »`);
ok(await attendre(async () => (await fab.locator(".ep-fab-rx i.vu").count()) === 6, 4000) && (await fab.locator('[data-phrase-montage="3"] .ep-fab-rx').innerText()).includes("😂"), "… ce que la salle a fait à chacune (🚶 ❤️ 😂), à la seconde");
ok(await attendre(async () => (await fab.locator("[data-gardee]").count()) === 3, 5000), "… les trois gardées s'allument");
ok((await fab.locator('[data-phrase-montage="0"][data-gardee]').count()) === 0, "… pas « Elle a dit oui… » (personne n'y a réagi)");
ok(/Coupé entre deux phrases, jamais au milieu/.test(await texte(fab)) && /Rien n’est jugé/.test(await texte(fab)), "… « ✂️ Coupé entre deux phrases, jamais au milieu », « Rien n’est jugé »");
ok(!/Inès|Nour|Paul|Zoé|Tom/.test(await texte(ep)), "… sans un nom de la salle (hors de ClikMe)");
await p.screenshot({ path: `${D}/episode-moments-1-fabrication.png` });
ok(await attendre(async () => (await fab.count()) === 0 && (await ep.getAttribute("data-plan")) === "generique", 6000), "puis l'épisode se lance tout seul, sur le générique");

ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "moment", 6000), "✨ le premier moment");
const plan = ep.locator("[data-plan-moment]");
ok((await plan.getAttribute("data-plan-moment")) === "1" && (await plan.getAttribute("data-plan-de")) === "b", "… celui d'Elodie (le défié d'abord)");
ok(/✨ Moment 1\/3/.test(await texte(plan.locator("[data-moment-episode]"))), "… « ✨ Moment 1/3 »");
ok((await texte(plan.locator("[data-sous-titres-episode]"))) === "Un stade entier pour dire je t’aime.", "… sa phrase entière, sous-titrée");
ok(await attendre(async () => /🚶 passe chez Elodie/.test(await texte(plan.locator("[data-reactions-moment]"))) && /❤️ à Elodie/.test(await texte(plan.locator("[data-reactions-moment]"))), 3000), "… et ce que la salle y a fait : « 🚶 passe chez Elodie », « ❤️ à Elodie »");
const s1 = await dernierSon();
ok(s1 && /-b\.webm/.test(s1.src) && Math.abs(s1.t - 3.7) < 0.05, `… sa voix part de sa fenêtre : 3,7 s, juste avant la phrase (${s1?.t})`);
await p.screenshot({ path: `${D}/episode-moments-2-moment.png` });
await ep.locator("[data-suite-episode]").click();
ok(await attendre(async () => (await p.locator("[data-plan-moment]").getAttribute("data-plan-moment")) === "2"), "un toucher : le moment 2");
ok((await p.locator("[data-plan-moment]").getAttribute("data-plan-de")) === "a" && (await texte(p.locator("[data-sous-titres-episode]"))) === "Devant tout un stade, elle pouvait pas dire non.", "… Fabiano : « Devant tout un stade, elle pouvait pas dire non. »");
const s2 = await dernierSon();
ok(s2 && /-a\.webm/.test(s2.src) && s2.t < 0.05, `… sa voix depuis le début (${s2?.t})`);
await ep.locator("[data-suite-episode]").click();
ok(await attendre(async () => (await p.locator("[data-plan-moment]").getAttribute("data-plan-moment")) === "3"), "le moment 3");
ok((await texte(p.locator("[data-sous-titres-episode]"))) === "C’est un piège !" && /✨ Moment 3\/3/.test(await texte(p.locator("[data-moment-episode]"))), "… « C’est un piège ! », « ✨ Moment 3/3 »");
ok(await attendre(async () => /😂 La salle a ri/.test(await texte(p.locator('[data-reaction-moment="😂"]'))), 3000), "… « 😂 La salle a ri » (sans nom, hors de ClikMe)");
const s3 = await dernierSon();
ok(s3 && Math.abs(s3.t - 4.4) < 0.05, `… sa voix part de 4,4 s, entre les deux phrases (${s3?.t})`);
await ep.locator("[data-suite-episode]").click();
ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "salle"), "… puis la salle qui bascule");
await ep.locator("[data-suite-episode]").click();
ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "verdict"), "… et le verdict");
await p.waitForTimeout(2600);
await p.screenshot({ path: `${D}/episode-moments-3-verdict.png` });
ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");
ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot interdit");

await p.locator("[data-fermer-episode]").click();
await db.locator("[data-jouer-episode]").click();
ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "generique", 5000) && (await ep.locator("[data-fabrication-episode]").count()) === 0, "la fois d'après : l'épisode s'ouvre direct (la fabrication ne se montre qu'une fois)");
// (🎬 lot R4 : la vraie couverture — le titre de la vidéo, la question du camp, VS, le ruban des moments)
ok(/✨ Les 3 meilleurs moments du duel/.test(await texte(ep.locator("[data-plan-generique]"))) && /VS/.test(await texte(ep.locator("[data-plan-generique]"))), "… sa couverture : « ✨ Les 3 meilleurs moments du duel », VS");
await p.waitForTimeout(500);
await p.screenshot({ path: `${D}/episode-moments-4-couverture.png` });

ok(!erreurs.length, `aucune erreur dans la page${erreurs.length ? ` : ${erreurs.slice(0, 3).join(" | ")}` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nL'épisode des meilleurs moments : tout est bon.");
process.exit(echecs ? 1 : 0);
