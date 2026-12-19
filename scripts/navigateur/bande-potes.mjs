// 🪑 MES BANDES ET TA BANDE DE POTES, DANS UN VRAI NAVIGATEUR (8 décembre 2026 ; `docs/univers/mes-bandes.md`,
// `bande-amis.tsx`, `table-bande.tsx`, `app/bande/[id]`, `lib/direct/bande-amis-serveur.ts`), contre le faux Supabase.
//
// - Léa ouvre Mes bandes : le titre, sa table (sa figurine au centre, quatre chaises libres), « Inviter mes 4 amis » ; ce
//   qui est mis de côté n'y est pas (« Proposer », « Avec mes proches »).
// - « Inviter » : la feuille, le lien de l'invitation (WhatsApp, SMS, copier), son mot.
// - Zoé (qui a sa figurine) ouvre le lien : « Ta place t'attend à la table de Léa », « Il reste 4 places », les raisons ;
//   « Prendre ma place » → Mes bandes, assise à la table de Léa.
// - Sam (sans figurine) ouvre le lien : l'invitation est gardée ; sa figurine faite, Mes bandes le fait asseoir.
// - Léa revient : Zoé et Sam à sa table, « Sam a rejoint ta bande », « 💬 Le salon de la bande », « Inviter 2 amis » ; le
//   salon (le même que celui de la bande des inconnus) s'ouvre.
// - Cinq places au plus : la sixième est refusée. L'aperçu du lien (l'image) se fabrique.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const q8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom, coul) => ({ id: `b7b7b7b7-0000-4000-8000-0000007bb0${n}`, jeton: `jeton-bande-potes-0${n}`, prenom, coul });
const LEA = qui(1, "Léa", "#FF2E9A");
const ZOE = qui(2, "Zoé", "#2f6bff");
const SAM = qui(3, "Sam", "#16b37a");
const NOE = qui(4, "Noé", "#ff8a1f");
const IRIS = qui(5, "Iris", "#a142ff");
const TOM = qui(6, "Tom", "#00a3a3");
const GENS = [LEA, ZOE, SAM, NOE, IRIS, TOM];
for (const x of GENS) x.q = q8(x.id);
// (une figurine assise, dessinée : sa couleur la reconnaît)
const figurine = (x) => `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect x="20" y="130" width="160" height="170" rx="40" fill="${x.coul}"/><circle cx="100" cy="80" r="70" fill="#f0c8a0"/></svg>`;
const maintenant = new Date().toISOString();
// (Sam n'a pas encore de compte : il arrive par le lien)
await semer(
  "human_habitants",
  GENS.filter((x) => x !== SAM).map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })),
);
const avecFigurine = async (x) => {
  await deposer(`${x.id}/neutre.svg`, figurine(x), "image/svg+xml");
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prete_le: maintenant, neutre: `${x.id}/neutre.svg` }]);
};
for (const x of GENS.filter((y) => y !== SAM)) await avecFigurine(x);

const ROUTE = "/api/direct/bande-amis";
const appel = async (x, corps) => {
  const r = await fetch(`${BASE}${ROUTE}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const vue = async (x) => (await (await fetch(`${BASE}${ROUTE}`, { headers: { cookie: `clikme_habitant=${x.jeton}` } })).json().catch(() => ({}))).bande;

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
async function telephone(x) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
  if (x) await ctx.addCookies([{ name: "clikme_habitant", value: x.jeton, url: BASE }]);
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem("clikme-tuto-bienvenue", "1");
    } catch {
      /* rien */
    }
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(`${x?.prenom ?? "sans compte"} : ${String(e)}`));
  return { p, ctx };
}
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
};
const texte = async (loc) =>
  (
    await loc
      .first()
      .innerText({ timeout: 8000 })
      .catch(() => "")
  )
    .replace(/\s+/g, " ")
    .trim();
const debordement = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
async function mesBandes(p) {
  await p.goto(`${BASE}/collection?v=${Date.now()}#groupes`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-groupes");
  await p.locator("#o-groupes [data-bande-amis]").waitFor({ state: "visible", timeout: 30000 });
}

// ═══ LÉA, MES BANDES ═══
console.log("· Léa ouvre Mes bandes");
const { p: pL } = await telephone(LEA);
await mesBandes(pL);
const carte = pL.locator("#o-groupes [data-bande-amis]");
ok((await texte(pL.locator("#o-groupes .mg-tete h1"))) === "Mes bandes", "le titre : « Mes bandes »");
ok((await carte.getAttribute("data-bande-amis")) === "0" && (await texte(carte.locator("h2"))) === "Ta bande de proches", "🧭 (lot L3) « Ta bande de proches » : personne encore");
ok((await carte.locator(".tb-place.tb-libre").count()) === 4 && (await carte.locator(".tb-place:not(.tb-libre)").count()) === 1, "son Mini-moi au centre, quatre chaises libres");
ok((await texte(carte.locator("[data-inviter-amis]"))) === "＋ Ajouter un proche", "« ＋ Ajouter un proche », le seul lien");
ok((await pL.locator("#o-groupes [data-proposer], #o-groupes [data-avec-mes-proches], #o-groupes [data-tous-mes-groupes]").count()) === 0, "mis de côté : ni « Proposer », ni « Avec mes proches », ni « Tous mes groupes »");
ok((await texte(pL.locator("#o-groupes [data-barometre] h2"))) === "Tes futurs potes", "le baromètre s'appelle « Tes futurs potes »");
ok((await debordement(pL)) <= 1, "rien ne déborde sur le côté");
await carte.scrollIntoViewIfNeeded();
await pL.screenshot({ path: `${D}/bande-potes-1-mes-bandes.png` });

console.log("· 🤖 Tes potes IA : leur salon s'ouvre en plein écran");
await fetch(`${BASE}/api/direct/potes-ia`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${LEA.jeton}` }, body: JSON.stringify({ action: "choisir", choix: "oui" }) });
await mesBandes(pL);
const ia = pL.locator('#o-groupes [data-bande-ia="carte"]');
await ia.waitFor({ state: "visible", timeout: 20000 });
ok((await texte(ia.locator("h2"))) === "Tes potes IA", "« Tes potes IA », la grande carte");
await ia.locator(".mb-bouton.ia").click();
const salonIA = pL.locator('[data-bande-ia="salon"]');
await salonIA.waitFor({ state: "visible", timeout: 10000 });
const boite = await salonIA.evaluate((el) => ({ pos: getComputedStyle(el).position, l: el.getBoundingClientRect().width, h: el.getBoundingClientRect().height }));
ok(boite.pos === "fixed" && Math.abs(boite.l - 390) < 2 && Math.abs(boite.h - 844) < 2, `le salon des potes IA s'ouvre par-dessus, en plein écran (${JSON.stringify(boite)})`);
await pL.screenshot({ path: `${D}/bande-potes-1b-salon-ia.png` });
await salonIA.locator(".bia-retour").click();

console.log("· « Inviter » : la feuille");
await carte.locator("[data-inviter-amis]").click();
const wa = pL.locator("[data-envoyer-whatsapp]");
ok(await attendre(async () => /\/bande\/b[0-9a-z]+/.test(decodeURIComponent((await wa.getAttribute("href")) ?? ""))), "la table naît : le lien de l'invitation part par WhatsApp");
const href = decodeURIComponent((await wa.getAttribute("href")) ?? "");
const ID = href.match(/\/bande\/(b[0-9a-z]+)/)?.[1] ?? "";
ok(href.includes("je te garde une place à ma table (il reste 4 places)") && href.includes("« Il manque que toi pour les duels du soir 😏 »"), "le message : la place gardée, les places qui restent, son mot");
ok(decodeURIComponent((await pL.locator("[data-envoyer-sms]").getAttribute("href")) ?? "").includes(`/bande/${ID}`), "… et par SMS");
await pL.locator("#ba-mot").fill("Ce soir on regarde la vidéo du jour ensemble ?");
await pL.screenshot({ path: `${D}/bande-potes-2-feuille.png` });
await pL.context().route("https://api.whatsapp.com/**", (r) => r.fulfill({ status: 200, body: "ok" }));
await wa.click();
ok(await attendre(async () => (await (await fetch(`${BASE}${ROUTE}?invitation=${ID}`)).json()).invitation?.mot === "Ce soir on regarde la vidéo du jour ensemble ?"), "son mot est gardé avec l'invitation");

// ═══ ZOÉ, QUI A SA FIGURINE ═══
console.log("· Zoé ouvre le lien");
const { p: pZ } = await telephone(ZOE);
await pZ.goto(`${BASE}/bande/${ID}`, { waitUntil: "domcontentloaded" });
await pZ.locator("[data-prendre-place][data-pret]").waitFor({ timeout: 30000 });
ok((await texte(pZ.locator("h1"))) === "Ta place t’attend à la table de Léa", "« Ta place t'attend à la table de Léa »");
ok((await texte(pZ.locator(".ib-reste"))) === "Il reste 4 places" && (await pZ.locator(".tb-place.tb-libre").count()) === 4, "« Il reste 4 places » : Léa assise, quatre chaises qui s'allument");
ok((await pZ.locator(".ib-raisons li").count()) === 3 && (await texte(pZ.locator(".ib-raisons"))).includes("Chaque soir, un truc à vivre ensemble"), "les raisons : chaque soir un truc à vivre ensemble, les duels, le salon");
ok((await pZ.title()).startsWith("Léa te garde une place dans sa bande"), "le titre de l'aperçu du lien");
ok((await debordement(pZ)) <= 1, "l'invitation ne déborde pas");
await pZ.screenshot({ path: `${D}/bande-potes-3-invitation.png`, fullPage: true });
await pZ.locator("[data-prendre-place]").click();
ok(await attendre(async () => pZ.url().includes("/collection")), "« Prendre ma place » : direction Mes bandes");
await fermerPablito(pZ, "#o-groupes");
ok(await attendre(async () => (await pZ.locator("#o-groupes [data-bande-amis]").getAttribute("data-bande-amis")) === "2", 30000), "Zoé est à la table de Léa (deux à table)");

// ═══ SAM, SANS FIGURINE ═══
console.log("· Sam, sans Mini-moi, ouvre le lien");
const { p: pS, ctx: cS } = await telephone(null);
await pS.goto(`${BASE}/bande/${ID}`, { waitUntil: "domcontentloaded" });
await pS.locator("[data-prendre-place][data-pret]").waitFor({ timeout: 30000 });
ok((await texte(pS.locator(".ib-reste"))) === "Il reste 3 places" && (await texte(pS.locator(".ib-sous").first())) === "Zoé est déjà là.", "« Il reste 3 places », « Zoé est déjà là. »");
await pS.locator("[data-prendre-place]").click();
ok(await attendre(async () => pS.url().includes(`bande-amis=${ID}`)), "sans Mini-moi : vers la création, l'invitation gardée");
ok((await pS.evaluate(() => window.localStorage.getItem("clikme-bande-amis-invitation"))) === ID, "… gardée sur son téléphone");
// (sa figurine est faite)
await semer("human_habitants", [{ id: SAM.id, device_token: SAM.jeton, prenom: SAM.prenom, ville_slug: "dax" }]);
await avecFigurine(SAM);
await cS.addCookies([{ name: "clikme_habitant", value: SAM.jeton, url: BASE }]);
await mesBandes(pS);
ok(await attendre(async () => (await pS.locator("#o-groupes [data-bande-amis]").getAttribute("data-bande-amis")) === "3", 30000), "son Mini-moi faite : Sam prend sa place (trois à table)");
ok((await pS.evaluate(() => window.localStorage.getItem("clikme-bande-amis-invitation"))) === null, "l'invitation gardée est oubliée");

// ═══ LÉA REVIENT ═══
console.log("· Léa revient");
await mesBandes(pL);
const c2 = pL.locator("#o-groupes [data-bande-amis]");
ok(await attendre(async () => (await c2.getAttribute("data-bande-amis")) === "3"), "Zoé et Sam sont à sa table");
const vuToast = [];
ok(await attendre(async () => { const t = await texte(c2.locator(".ba-toast")); vuToast.push(t); return /Sam (a|ont) rejoint ta bande|et Sam ont rejoint ta bande/.test(t); }, 5000), `« 🎉 … Sam a rejoint ta bande » (avec Zoé si elle n'avait pas encore été vue), son Mini-moi s'assoit (${[...new Set(vuToast)].join(" / ")})`);
ok((await c2.locator(".tb-arrive").count()) >= 1, "… sa chaise flashe");
ok((await texte(c2.locator("[data-inviter-amis]"))) === "＋ Ajouter un proche" && (await texte(c2.locator(".ba-etat"))) === "2 places libres · 3 à table", "« ＋ Ajouter un proche », « 2 places libres · 3 à table »");
await c2.scrollIntoViewIfNeeded();
await pL.waitForTimeout(400);
await pL.screenshot({ path: `${D}/bande-potes-4-trois-a-table.png` });
await c2.locator("[data-salon-bande-amis]").click();
ok(await attendre(async () => (await pL.locator("[data-salon-bande]").count()) === 1, 15000), "« 💬 Le salon de la bande » s'ouvre (le salon de la bande, le même)");
await pL.waitForTimeout(1500);
await pL.screenshot({ path: `${D}/bande-potes-5-salon.png` });

// ═══ CINQ PLACES AU PLUS ═══
console.log("· Cinq places au plus");
ok((await appel(NOE, { action: "rejoindre", bande: ID })).bande?.assis.length === 4, "Noé : quatre à table");
ok((await appel(IRIS, { action: "rejoindre", bande: ID })).bande?.libres === 0, "Iris : la table est complète");
const tom = await appel(TOM, { action: "rejoindre", bande: ID });
// 🧭 (lot L3) un seul lien : la table pleine, Tom devient le proche de Léa, sans s'asseoir
// (lu dans le stockage : la liste de l'appli ne montre que ceux qui ont une figurine complète)
const idsProches = async (x) => (await (await fetch(`${STOCK}/figurines-clients/${x.id}/proches.json`)).json().catch(() => ({}))).ids ?? [];
const proches2 = async (x, y) => (await idsProches(x)).includes(y.id) && (await idsProches(y)).includes(x.id);
ok(tom.statut === 200 && tom.procheSeulement === true && (await vue(TOM)) === null, "Tom : pas de sixième place, mais…");
ok(await proches2(TOM, LEA), "… Tom et Léa sont proches, des deux côtés");
ok(await proches2(ZOE, LEA), "Zoé, assise par le lien, est aussi la proche de Léa");
ok((await vue(LEA))?.assis.map((a) => a.prenom).join(", ") === "Toi, Zoé, Sam, Noé, Iris", "dans l'ordre d'arrivée, Léa (l'hôte) d'abord");
const img = await fetch(`${BASE}/bande/${ID}/opengraph-image`);
const avant = Buffer.from(await img.arrayBuffer());
ok(img.ok && (img.headers.get("content-type") ?? "").includes("image/jpeg"), "l'aperçu du lien : une image se fabrique");
// (🐛 8 décembre 2026, en production : la figurine d'Iris est un fichier du salon — adresse relative, en webp, derrière
// une session — et l'aperçu plantait : « Image source must be an absolute URL »)
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(figurine(IRIS)), left: 100, top: 150 }])
  .png()
  .toBuffer();
await deposer(`${IRIS.id}/perso/v1/assise.png`, assise, "image/png");
const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${IRIS.id}/perso/v1/assise.png` } }, historique: [] };
for (const c of [`${IRIS.id}/perso/v1/fiche.json`, `${IRIS.id}/perso/fiche.json`]) await deposer(c, JSON.stringify(fiche), "application/json");
const figIris = (await vue(IRIS))?.assis.find((a) => a.prenom === "Iris" || a.moi)?.figurine ?? "";
ok(figIris.startsWith("/api/direct/salon/fichier/"), `le Mini-moi d'Iris est un fichier du salon (${figIris.slice(0, 40)})`);
const img2 = await fetch(`${BASE}/bande/${ID}/opengraph-image?v=iris`);
const apres = Buffer.from(await img2.arrayBuffer());
ok(img2.ok && (img2.headers.get("content-type") ?? "").includes("image/jpeg") && !apres.equals(avant), "l'aperçu se fabrique encore, avec le Mini-moi d'Iris (relative, en webp)");

// ═══ QUITTER ═══
ok((await appel(ZOE, { action: "quitter" })).statut === 200 && (await vue(LEA))?.libres === 1 && (await vue(ZOE)) === null, "Zoé quitte la bande : sa place se libère");
// 🧭 (lot L3) deux proches réciproques s'assoient à la même table : Zoé « ajoute » Léa de nouveau, la place libre est pour elle
const cleLea = createHash("sha256").update(`clikme-profil:${LEA.id}`).digest("hex").slice(0, 16);
await deposer(`profils/${cleLea}.json`, JSON.stringify({ h: LEA.id }), "application/json");
const re = await fetch(`${BASE}/api/direct/proches`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${ZOE.jeton}` }, body: JSON.stringify({ action: "proche", cle: cleLea, oui: true }) });
ok(re.ok && (await vue(LEA))?.libres === 0 && (await vue(ZOE))?.assis.length === 5, "un proche réciproque prend la place libre de sa table");

ok(erreurs.length === 0, `aucune erreur dans les pages${erreurs.length ? ` : ${erreurs.join(" | ")}` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s).` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
