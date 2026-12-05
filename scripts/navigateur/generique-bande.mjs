// 🎬 LE GÉNÉRIQUE DE LA BANDE, DANS UN VRAI NAVIGATEUR — lot L6 (`generique-bande.ts`, `generique-bande.tsx`,
// `salon-bande.tsx` ; maquette validée le 5 décembre 2026, https://claude.ai/artifact/8rKNkCj6y3HuLZPBF3Prob), contre le
// faux Supabase.
//
// Une bande de cinq : Fabiano, Kilian, Aurélia et Elodie ont dit oui (dans cet ordre), Teddy pas encore.
// - Elodie ouvre le salon pour la première fois : le générique se joue tout seul, en plein écran — chacun surgit, son
//   étiquette au-dessus, le prénom en grand (Aurélia, « Mon prénom seul » : sans étiquette ; Teddy n'y est pas), « TOI » en
//   dernier, puis « LA BANDE », les têtes, la passion commune. Revenue : il ne se rejoue pas tout seul.
// - « 🎬 Le générique » le rejoue, « Passer » l'arrête ; « 🏷️ Mon étiquette » en change, « au prochain générique ».
// - Teddy dit oui plus tard : « 🎬 Teddy rejoint la bande · Le fou rire » dans le salon ; à la prochaine entrée d'Elodie,
//   son entrée seule (« ＋ Nouveau dans la bande »), puis « LA BANDE » à cinq. Lui voit le générique entier.
import { createHash } from "node:crypto";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const q8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom, coul) => ({ id: `f6f6f6f6-0000-4000-8000-0000006ff0${n}`, jeton: `jeton-generique-0${n}`, prenom, coul });
const ELODIE = qui(1, "Elodie", "#FF2E9A");
const FABIANO = qui(2, "Fabiano", "#2f6bff");
const KILIAN = qui(3, "Kilian", "#ff8a1f");
const AURELIA = qui(4, "Aurélia", "#16b37a");
const TEDDY = qui(5, "Teddy", "#a142ff");
const GENS = [ELODIE, FABIANO, KILIAN, AURELIA, TEDDY];
for (const x of GENS) x.q = q8(x.id);
// (une figurine assise, dessinée : sa couleur la reconnaît)
const figurine = (x) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect x="20" y="130" width="160" height="170" rx="40" fill="${x.coul}"/><circle cx="100" cy="80" r="70" fill="#f0c8a0"/></svg>`)}`;
const maintenant = new Date().toISOString();
const T0 = Date.now() - 3 * 86_400_000;
await semer(
  "human_habitants",
  GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })),
);
for (const x of GENS) {
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
  await json(`bande/liens/${x.q}.json`, { q: x.q, prenom: x.prenom, figurine: figurine(x), liens: {}, le: T0 });
}
const BANDE = "bgenerique01";
await json(`bande/bandes/${BANDE}.json`, { id: BANDE, membres: [ELODIE.q, FABIANO.q, KILIAN.q, AURELIA.q, TEDDY.q], passion: "humour", le: T0 });
for (const x of GENS) await json(`bande/miennes/${x.q}/${BANDE}.json`, { le: T0 });
await json(`bande/accords/${BANDE}/${FABIANO.q}.json`, { q: FABIANO.q, oui: true, ouiLe: T0 + 1000, etiquette: "Le blagueur", le: T0 + 1000 });
await json(`bande/accords/${BANDE}/${KILIAN.q}.json`, { q: KILIAN.q, oui: true, ouiLe: T0 + 2000, etiquette: "Toujours cash", le: T0 + 2000 });
await json(`bande/accords/${BANDE}/${AURELIA.q}.json`, { q: AURELIA.q, oui: true, ouiLe: T0 + 3000, etiquette: "Mon prénom seul", le: T0 + 3000 });
// (Elodie : une fiche d'avant le lot L6, sans date de oui — elle prend celle de sa fiche)
await json(`bande/accords/${BANDE}/${ELODIE.q}.json`, { q: ELODIE.q, oui: true, etiquette: "A toujours raison 😏", le: T0 + 4000 });
await json(`bande/messages/${BANDE}/${T0 + 5000}-${FABIANO.q}-abcdef.json`, { q: FABIANO.q, sorte: "texte", texte: "Café samedi ? ☕", le: T0 + 5000 });

const ROUTE = "/api/direct/mes-groupes";
const appel = async (x, corps) => {
  const r = await fetch(`${BASE}${ROUTE}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const salonDe = async (x) => (await (await fetch(`${BASE}${ROUTE}?salon-bande=${BANDE}`, { headers: { cookie: `clikme_habitant=${x.jeton}` } })).json().catch(() => ({}))).salon;

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
async function telephone(x) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
  await ctx.addCookies([{ name: "clikme_habitant", value: x.jeton, url: BASE }]);
  await ctx.addInitScript(() => {
    try {
      window.localStorage.setItem("clikme-tuto-bienvenue", "1");
    } catch {
      /* rien */
    }
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(`${x.prenom} : ${String(e)}`));
  return p;
}
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 100));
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

/** Ouvre le salon de la bande depuis Mes groupes (le baromètre : « 💬 Le salon de ta bande »). */
async function ouvrirLeSalon(p) {
  await p.goto(`${BASE}/collection?v=${Date.now()}#groupes`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-groupes");
  const cta = p.locator("[data-barometre] button", { hasText: "💬 Le salon de ta bande" });
  await cta.first().waitFor({ state: "visible", timeout: 30000 });
  await cta.first().click();
  await p.locator("[data-salon-bande]").waitFor({ state: "visible", timeout: 10000 });
}

/** Regarde un générique jusqu'au bout : chaque plan vu (son prénom, son étiquette, « Nouveau »), puis « LA BANDE ». */
async function regarder(p, capture) {
  const g = p.locator("[data-generique-bande]");
  const plans = [];
  let titre = null;
  const fin = Date.now() + 20000;
  while (Date.now() < fin) {
    const etape = await g.getAttribute("data-etape", { timeout: 500 }).catch(() => null);
    if (!etape) break;
    if (etape.startsWith("pan-") && !plans.some((x) => x.etape === etape)) {
      const pan = g.locator("[data-pan-generique]");
      plans.push({
        etape,
        q: await pan.getAttribute("data-pan-generique").catch(() => ""),
        nom: await texte(pan.locator(".gbd-nom")),
        etiquette: (await pan.locator(".gbd-etiquette").count()) ? await texte(pan.locator(".gbd-etiquette")) : null,
        nouveau: (await pan.locator(".gbd-nouv").count()) ? await texte(pan.locator(".gbd-nouv")) : null,
      });
      // (une fois l'entrée jouée : le prénom et l'étiquette arrivent un peu après la figurine)
      if (capture && plans.length === 1) {
        await p.waitForTimeout(700);
        await p.screenshot({ path: `${D}/${capture}-1-plan.png` });
      }
    }
    if (etape === "bande" && !titre) {
      const t = g.locator("[data-generique-titre]");
      titre = { texte: await texte(t), tetes: await t.locator(".gbd-rang > span").count() };
      if (capture) await p.screenshot({ path: `${D}/${capture}-2-la-bande.png` });
    }
    await p.waitForTimeout(150);
  }
  return { plans, titre };
}

// ═══ ELODIE, SA PREMIÈRE ENTRÉE ═══
const pE = await telephone(ELODIE);
await ouvrirLeSalon(pE);
ok(await attendre(async () => (await pE.locator('[data-generique-bande="entier"]').count()) === 1, 10000), "première entrée : le générique se joue tout seul, en plein écran");
ok((await texte(pE.locator("[data-passer-generique]"))) === "Passer", "« Passer » à tout moment");
const t0 = Date.now();
const vu1 = await regarder(pE, "generique-elodie");
const duree = Date.now() - t0;
const noms = vu1.plans.map((x) => x.nom).join(", ");
ok(noms === "FABIANO, KILIAN, AURÉLIA, TOI", `chacun surgit, dans l'ordre de son oui, « TOI » en dernier (${noms})`);
ok(!vu1.plans.some((x) => x.q === TEDDY.q), "Teddy, qui n'a pas encore dit oui, n'y est pas");
ok(vu1.plans[0]?.etiquette === "Le blagueur" && vu1.plans[1]?.etiquette === "Toujours cash" && vu1.plans[3]?.etiquette === "A toujours raison 😏", "l'étiquette de chacun au-dessus de son prénom");
ok(vu1.plans[2]?.etiquette === null, "Aurélia, « Mon prénom seul » : son prénom, sans étiquette");
ok(vu1.plans[3]?.q === "moi" && !vu1.plans.some((x) => x.nouveau), "« TOI », c'est moi ; personne n'est « Nouveau » au premier générique");
ok(vu1.titre?.texte.startsWith("LA BANDE") && vu1.titre.tetes === 4 && vu1.titre.texte.includes("Humour"), `puis « LA BANDE », les quatre têtes, la passion commune (${vu1.titre?.texte})`);
ok(duree >= 6000 && duree <= 11000, `environ 8 s (${Math.round(duree / 100) / 10} s)`);
ok((await pE.locator("[data-generique-bande]").count()) === 0 && (await pE.locator("[data-salon-bande]").isVisible()), "fini : le salon");
const retenu = await pE.evaluate((id) => localStorage.getItem(`clikme-generique:${id}`), BANDE);
ok(retenu === JSON.stringify([FABIANO.q, KILIAN.q, AURELIA.q, ELODIE.q]), "ce téléphone retient qui était dans le générique");
ok((await texte(pE.locator("[data-revoir-generique]"))) === "🎬 Le générique" && (await texte(pE.locator("[data-mon-etiquette]"))) === "🏷️ Mon étiquette", "en haut du salon : « 🎬 Le générique » et « 🏷️ Mon étiquette »");
ok((await debordement(pE)) <= 0, "rien ne déborde");
await pE.screenshot({ path: `${D}/generique-elodie-3-salon.png` });

// revenue : rien ne se rejoue tout seul
await ouvrirLeSalon(pE);
await pE.waitForTimeout(3500);
ok((await pE.locator("[data-generique-bande]").count()) === 0, "revenue : le générique ne se rejoue pas tout seul");

// « 🎬 Le générique » : à la demande ; « Passer »
await pE.locator("[data-revoir-generique]").click();
ok(await attendre(async () => (await pE.locator('[data-generique-bande="entier"]').count()) === 1, 3000), "« 🎬 Le générique » : il se rejoue en entier");
await pE.waitForTimeout(600);
await pE.locator("[data-passer-generique]").click();
ok(await attendre(async () => (await pE.locator("[data-generique-bande]").count()) === 0, 2000), "« Passer » : retour au salon tout de suite");

// 🏷️ Mon étiquette
await pE.locator("[data-mon-etiquette]").click();
const feuille = pE.locator("[data-feuille-etiquette]");
await feuille.waitFor({ state: "visible", timeout: 3000 });
ok((await texte(feuille)).includes("🏷️ Ton étiquette pour le générique") && (await feuille.locator("button").count()) === 6, "« 🏷️ Ton étiquette pour le générique » : la liste du lot L5");
ok((await feuille.locator('button[aria-pressed="true"]').innerText()).includes("A toujours raison"), "la mienne est cochée");
await pE.screenshot({ path: `${D}/generique-elodie-4-etiquette.png` });
await feuille.locator("button", { hasText: "La nouvelle de la bande" }).click();
const toast = pE.locator(".gbd-toast");
ok(await attendre(async () => (await texte(toast)) === "✓ « La nouvelle de la bande » · au prochain générique", 5000), "« ✓ « La nouvelle de la bande » · au prochain générique »");
await pE.waitForTimeout(450);
const boite = await toast.evaluate((e) => {
  const r = e.getBoundingClientRect();
  return { h: r.height, g: r.left, d: r.right };
});
// (sur deux lignes au plus, équilibrées, et jamais coincé dans la moitié de l'écran)
ok(boite.h < 64 && boite.g >= 0 && boite.d <= 390 && boite.d - boite.g > 300, `… dans l'écran, sur deux lignes au plus (${Math.round(boite.h)} px de haut, ${Math.round(boite.d - boite.g)} px de large)`);
await pE.screenshot({ path: `${D}/generique-elodie-5-toast.png` });
ok((await salonDe(ELODIE))?.bande?.etiquette === "La nouvelle de la bande", "… gardée par le serveur");
await pE.locator("[data-revoir-generique]").click();
const vu2 = await regarder(pE);
ok(vu2.plans.at(-1)?.etiquette === "La nouvelle de la bande", "au générique suivant : ma nouvelle étiquette");
const mesMembres = (await salonDe(ELODIE))?.bande?.membres ?? [];
ok(mesMembres.find((m) => m.moi)?.ouiLe === T0 + 4000, "ma date de oui ne bouge pas quand je change d'étiquette");

// ═══ TEDDY DIT OUI PLUS TARD ═══
const oui = await appel(TEDDY, { action: "bande", bande: BANDE, reponse: "oui" });
ok(oui.statut === 200 && oui.bande?.membres?.find((m) => m.moi)?.ouiLe > T0 + 4000, "Teddy dit oui : sa date de oui");
ok((await appel(TEDDY, { action: "bande", bande: BANDE, reponse: "etiquette", etiquette: "Le fou rire" })).statut === 200, "… et choisit « Le fou rire »");
await appel(TEDDY, { action: "bande", bande: BANDE, reponse: "oui" });
const arrivees = ((await salonDe(TEDDY))?.messages ?? []).filter((m) => m.sorte === "arrivee");
ok(arrivees.length === 1 && arrivees[0].q === TEDDY.q, "« Teddy rejoint la bande » est écrit une fois (un second oui n'en écrit pas d'autre)");

await ouvrirLeSalon(pE);
ok(await attendre(async () => (await pE.locator('[data-generique-bande="arrivee"]').count()) === 1, 10000), "la prochaine entrée d'Elodie : l'entrée de Teddy");
const vu3 = await regarder(pE, "generique-arrivee");
ok(
  vu3.plans.length === 1 && vu3.plans[0].nom === "TEDDY" && vu3.plans[0].nouveau === "＋ Nouveau dans la bande" && vu3.plans[0].etiquette === "Le fou rire",
  `son entrée seule : « ＋ Nouveau dans la bande », « Le fou rire », TEDDY (${JSON.stringify(vu3.plans[0] ?? {})})`,
);
ok(vu3.titre?.tetes === 5, "puis « LA BANDE » à cinq");
const ligne = pE.locator("[data-arrivee-bande]");
ok(await attendre(async () => (await texte(ligne)) === "🎬 Teddy rejoint la bande · Le fou rire", 5000), `dans le salon : « ${await texte(ligne)} »`);
await pE.screenshot({ path: `${D}/generique-arrivee-3-salon.png` });
const ligneMessages = (await (await fetch(`${BASE}${ROUTE}?ligne-bande=1`, { headers: { cookie: `clikme_habitant=${ELODIE.jeton}` } })).json()).ligne;
ok(ligneMessages?.dernier?.texte === "🎬 rejoint la bande" && ligneMessages.dernier.prenom === "Teddy", "dans Messages : « Teddy · 🎬 rejoint la bande »");

// ═══ TEDDY, SA PREMIÈRE ENTRÉE : LE GÉNÉRIQUE ENTIER ═══
const pT = await telephone(TEDDY);
await ouvrirLeSalon(pT);
ok(await attendre(async () => (await pT.locator('[data-generique-bande="entier"]').count()) === 1, 10000), "Teddy, sa première entrée : le générique entier");
const vu4 = await regarder(pT);
ok(vu4.plans.map((x) => x.nom).join(", ") === "FABIANO, KILIAN, AURÉLIA, ELODIE, TOI" && vu4.plans.at(-1)?.etiquette === "Le fou rire", `à cinq, lui en dernier (${vu4.plans.map((x) => x.nom).join(", ")})`);
ok((await texte(pT.locator("[data-arrivee-bande]"))) === "🎬 Tu rejoins la bande · Le fou rire", "chez lui : « 🎬 Tu rejoins la bande · Le fou rire »");

const tout = (await pE.locator("[data-salon-bande]").textContent()) + (await pT.locator("[data-salon-bande]").textContent());
ok(!/exemple/i.test(tout), "jamais le mot interdit");
ok(!erreurs.length, `aucune erreur dans les pages${erreurs.length ? ` : ${erreurs.slice(0, 3).join(" | ")}` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLe générique de la bande : tout est bon.");
process.exit(echecs ? 1 : 0);
