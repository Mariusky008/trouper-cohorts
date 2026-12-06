// ⭐ « MES MOMENTS FORTS », LA BIBLIOTHÈQUE (lot R5 : `app/collection/moments-forts.tsx`, `lib/direct/moments-forts.ts` ;
// maquette validée le 5 décembre 2026) — sur un iPhone, à l'adresse d'essai `/univers/maison`, contre le faux Supabase.
//
// Léa a trois épisodes avec Sam et un avec Tom (la route des épisodes est servie par l'essai : ses verdicts, ses mentions
// sont vérifiés par `duel-eclair.mjs`). Dans Ma maison : l'étagère, les couvertures debout, la plus récente d'abord ;
// « Tout voir › » : à la une le dernier épisode (« À la une · Épisode 3 · Léa et Sam »), « ▶ Lire », qui y était, « 🔒
// vous deux » ; les séries en piles ; « Bientôt » ; une catégorie seule : pas de puces. La série avec Sam : ses épisodes
// numérotés (« Épisode 1 · … » en bas), « 🔒 Vous deux ▾ » (les proches et tout le monde attendent l'accord de Sam) ; un
// toucher lit l'épisode, « Épisode 2 · Léa et Sam » sur sa couverture. Ni débordement, ni erreur, ni le mot « exemple ».
import sharp from "sharp";
import { poserPiece } from "../piece-en-hauteur.mjs";
import { BASE, D, F, duLecteurYouTube, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await semer("admins", [{ user_id: ADMIN }]);
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const session = {
  access_token: "faux-admin",
  token_type: "bearer",
  expires_in: 86400,
  expires_at: Math.floor(Date.now() / 1000) + 86400,
  refresh_token: "faux",
  user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} },
};
const LEA = { id: "4a150a15-0000-4000-8000-00000000ee01", jeton: "jeton-moments-forts-0001", prenom: "Léa" };
await semer("human_habitants", [{ id: LEA.id, device_token: LEA.jeton, prenom: LEA.prenom, ville_slug: "dax" }]);
const maintenant = new Date().toISOString();
const assise = await sharp({ create: { width: 800, height: 1200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect y="250" width="400" height="350" rx="60" fill="#7a3e2a"/><circle cx="200" cy="170" r="150" fill="#f0c8a0"/></svg>`), left: 200, top: 400 }])
  .png()
  .toBuffer();
await deposer(`${LEA.id}/perso/v1/assise.png`, assise, "image/png");
const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${LEA.id}/perso/v1/assise.png` } }, historique: [] };
await json(`${LEA.id}/perso/v1/fiche.json`, fiche);
await json(`${LEA.id}/perso/fiche.json`, fiche);
await deposer(`${LEA.id}/neutre-essai.png`, assise, "image/png");
await semer("clik_ma_figurine", [{ habitant_id: LEA.id, prenom: LEA.prenom, photo: `${LEA.id}/photo.jpg`, accord_le: maintenant, neutre: `${LEA.id}/neutre-essai.png`, parle: `${LEA.id}/neutre-essai.png`, prete_le: maintenant }]);
await poserPiece(deposer, "salon", { fond: "#4a5a6e", sol: "#6a5040", le: maintenant, emplacements: { tele: [0.32, 0.2, 0.36, 0.15], etagere: [0.76, 0.1, 0.2, 0.34], cadres: [[0.06, 0.44, 0.1, 0.09]], table: [0.44, 0.78, 0.14, 0.05], places: [{ x: 0.3, y: 0.86, hauteur: 0.3 }, { x: 0.7, y: 0.86, hauteur: 0.3 }] } });
await json(`${LEA.id}/ma-piece/piece.json`, { piece: "salon", le: maintenant });
await json(`${LEA.id}/ma-piece/vu.json`, { le: Date.now() });

// (les épisodes, tels que la route les rend : un duel fini, sa salle à 21 h)
const H = 3600_000;
const camps = [{ e: "😂", texte: "J’ai ri" }, { e: "😐", texte: "Pas drôle" }];
const sp = (prenom) => ({ q: prenom.toLowerCase(), prenom, figurine: null, moi: false });
const ep = (id, titre, avec, ilYa, bascule, mentions = []) => ({
  titre,
  duel: {
    id,
    video: "vIdeoEssai1",
    titre,
    t: null,
    question: "Ça t’a fait rire ?",
    camps,
    a: { q: "lea", prenom: "Léa", figurine: null, camp: 1, moi: true },
    b: { q: avec.toLowerCase(), prenom: avec, figurine: null, camp: 2, moi: false },
    etat: "fini",
    tours: [
      { de: "b", arme: "pancarte", texte: "Pas drôle du tout", le: Date.now() - ilYa - 60_000 },
      { de: "a", arme: "pancarte", texte: "Le chat joue juste !", le: Date.now() - ilYa },
    ],
    accord: { a: true, b: true },
  },
  salle: { tribunes: { a: [sp("Inès"), sp("Nour")], b: [sp("Paul")] }, passages: [], coeurs: { a: [], b: [] }, mesCoeurs: [], ouvert: false, penche: 0, mesMentions: {}, resultat: { bascule, mentions } },
});
const groupes = [
  { avec: { q: "sam", prenom: "Sam", figurine: null }, moi: "Léa", episodes: [ep("aaaaaaaaaaa3", "Le chat et le piano", "Sam", 20 * H, "a", [{ cle: "convaincant", pour: ["a"] }]), ep("aaaaaaaaaaa2", "Le but de la soirée", "Sam", 70 * H, "egal"), ep("aaaaaaaaaaa1", "Le clash de la villa", "Sam", 200 * H, "b")] },
  { avec: { q: "tom", prenom: "Tom", figurine: null }, moi: "Léa", episodes: [ep("bbbbbbbbbbb1", "La recette ratée", "Tom", 40 * H, "a")] },
];

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "clikme_habitant", value: LEA.jeton, url: BASE }, { name: "sb-127-auth-token", value: `base64-${b64(session)}`, url: BASE }]);
await ctx.route(/\/api\/direct\/fil-videos\?episodes=1/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ groupes }) }));
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(String(e)));
p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && !duLecteurYouTube(m) && erreurs.push(m.text()));
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await p.waitForTimeout(120);
  }
  return false;
};
const texte = async (loc) => (await loc.first().innerText({ timeout: 8000 }).catch(() => "")).replace(/\s+/g, " ").trim();

await p.goto(`${BASE}/univers/maison`, { waitUntil: "domcontentloaded" });
const etagere = p.locator("[data-moments-forts]");
ok(await attendre(async () => (await etagere.count()) === 1, 20000), "⭐ l'étagère « Mes moments forts » dans Ma maison");
const debout = etagere.locator("[data-episode-etagere]");
ok((await debout.count()) === 4, `… les couvertures debout (${await debout.count()})`);
ok((await debout.first().getAttribute("data-episode-etagere")) === "aaaaaaaaaaa3" && (await debout.nth(1).getAttribute("data-episode-etagere")) === "bbbbbbbbbbb1", "… la plus récente d'abord, séries mêlées");
ok(/Le chat et le piano/i.test(await texte(debout.first())), "… le titre de la vidéo sur la couverture");
await etagere.scrollIntoViewIfNeeded();
await p.screenshot({ path: `${D}/moments-forts-1-etagere.png` });

await etagere.locator("[data-tout-voir]").click();
const bib = p.locator("[data-bibliotheque]");
ok(await attendre(async () => (await bib.count()) === 1), "« Tout voir › » : la bibliothèque");
const une = bib.locator("[data-a-la-une]");
ok((await une.getAttribute("data-a-la-une")) === "aaaaaaaaaaa3", "à la une : le dernier épisode");
ok(/À la une · Épisode 3 · Léa et Sam/i.test(await texte(une)), `… « ${await texte(une.locator(".mf-une-ep"))} »`);
ok(/🏁 chez toi/.test(await texte(une)) && /▶ Lire · 0:\d\d/.test(await texte(une)), "… « 🏁 chez toi », « ▶ Lire »");
ok(/Toi et Sam · hier · la salle : Inès, Nour, Paul/.test(await texte(une)) || /Toi et Sam · aujourd’hui · la salle : Inès, Nour, Paul/.test(await texte(une)), `… qui y était (« ${await texte(une.locator(".mf-meta"))} »)`);
ok(/🔒 vous deux/.test(await texte(une.locator("[data-prive]"))), "… « 🔒 vous deux »");
ok((await bib.locator(".mf-puces").count()) === 0, "une seule catégorie : pas de puces");
ok((await bib.locator("[data-ouvrir-serie]").count()) === 2 && /Léa et Sam/.test(await texte(bib.locator('[data-ouvrir-serie="sam"]'))) && /3 épisodes/.test(await texte(bib.locator('[data-ouvrir-serie="sam"]'))), "les séries : « Léa et Sam · 3 épisodes », « Léa et Tom »");
ok(/Bientôt/.test(await texte(bib.locator("[data-bientot-raconte]"))), "la figurine qui raconte : « Bientôt »");
await p.screenshot({ path: `${D}/moments-forts-2-bibliotheque.png` });

await bib.locator('[data-ouvrir-serie="sam"]').click();
const serie = bib.locator('[data-serie="sam"]');
ok(await attendre(async () => (await serie.count()) === 1), "la série avec Sam");
const eps = serie.locator("[data-episode-serie]");
ok((await eps.count()) === 3 && (await eps.first().getAttribute("data-episode-serie")) === "3" && (await eps.last().getAttribute("data-episode-serie")) === "1", "… ses épisodes numérotés, du dernier au premier");
ok(/Épisode 3 · Le chat et le piano/.test(await texte(eps.first())) && /🎯 le plus convaincant : toi/.test(await texte(eps.first())), `… « ${await texte(eps.first())} »`);
ok(/🏁 restée partagée/.test(await texte(eps.nth(1))) && /🏁 chez Sam/.test(await texte(eps.last())), "… les vrais verdicts");
await serie.locator("[data-cadre-serie]").click();
ok(/Il faut que Sam soit d’accord/.test(await texte(serie.locator("[data-menu-cadre]"))), "« 🔒 Vous deux ▾ » : les proches et tout le monde attendent l'accord de Sam");
await p.screenshot({ path: `${D}/moments-forts-3-serie.png` });

await eps.nth(1).click();
const epi = p.locator('[data-episode-duel="aaaaaaaaaaa2"]');
ok(await attendre(async () => (await epi.count()) === 1), "un toucher lit l'épisode");
await p.screenshot({ path: `${D}/moments-forts-4-episode.png` });
ok(await attendre(async () => /Épisode 2 · Léa et Sam/i.test(await texte(epi.locator("[data-numero-episode]"))), 4000), "… « Épisode 2 · Léa et Sam » sur sa couverture");
await epi.locator("[data-fermer-episode]").click();
await serie.locator("[data-retour-bibliotheque]").click();
ok(await attendre(async () => (await bib.locator("[data-a-la-une]").count()) === 1), "« ‹ Mes moments forts » : retour à la bibliothèque");

ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");
ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot « exemple »");
ok(!erreurs.length, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nMes moments forts : tout est bon.");
process.exit(echecs ? 1 : 0);
