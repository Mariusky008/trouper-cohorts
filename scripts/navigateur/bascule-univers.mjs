// 🔀 LA BASCULE « UNIVERS POUR TOUS », DANS LE NAVIGATEUR (`lib/direct/univers-pour-tous.ts`) — sur un iPhone, contre le
// faux Supabase (jamais la vraie base), avec une seconde app lancée ici, l'interrupteur allumé (`../seconde-app.mjs`).
//
// Sam a sa figurine d'aujourd'hui. L'interrupteur allumé : l'appli s'ouvre sur « Chez moi » (son univers l'attend ; ses
// conversations comme WhatsApp — Marc ; « ＋ Nouveau », avec « Créer un mème ») ; le menu du bas, à trois : Découvrir ·
// Chez moi (au milieu, sa figurine) · Autour ; « Moi » : ce qui était dans « Créer » (le studio, mes mèmes…) ; Marc, qui a son univers, le voit par une fenêtre, sa figurine au milieu, sa pastille d'humeur, ⚙️ ; « Créer »
// invite Sam à refaire sa figurine au nouveau style ; « Ta figurine » lui propose sa photo d'avant (les deux cases toujours à cocher). Un
// nouveau venu, dans « Créer » : « Crée ta figurine », au nouveau style ; un autre, au bout de la bienvenue : « Je crée ma
// figurine » mène tout droit à l’atelier du nouveau style. 🎁🚪 Sam laisse un bouquet chez Marc, Léa
// frappe à sa porte : en arrivant chez lui, Marc les découvre — le paquet qui se dandine, qu'il ouvre (l'objet, le mot),
// « ✨ Le poser chez moi » ; la porte qui tremble, qu'il ouvre (« C'est Léa ! ») ; le bouquet posé dans sa fenêtre ; ce
// n'est plus nouveau ensuite ; « Mes visites » : le bilan ; la conversation range ce qui s'est passé (visite, cadeau),
// 🎭 et 🎁 dans le « ＋ » de la barre (avec 🪧, lot M1) ; son mème, fait pour Sam, part dans leur conversation, Sam le regarde. Freiné (l'app de la CI,
// `CLIKME_UNIVERS_POUR_TOUS=0`) : l'appli d'avant. Rien ne déborde, jamais le mot interdit, aucune erreur dans la page.
import crypto from "node:crypto";
import fs from "node:fs";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";
import { lancerSecondeApp } from "../seconde-app.mjs";

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

const { base: ALLUME, arreter } = await lancerSecondeApp();

const SAM = { id: "abababab-0000-4000-8000-000000000d01", jeton: "jeton-sam-bascule-nav-000001", prenom: "Sam" };
await semer("human_habitants", [{ id: SAM.id, device_token: SAM.jeton, prenom: SAM.prenom, ville_slug: "dax" }]);
await semer("human_vitrine_sites", [{ slug: "atelier-bascule", business_name: "L’Atelier", city: "40100 Dax", est_client: true }]);
const maintenant = new Date().toISOString();
await deposer(`${SAM.id}/neutre-essai.webp`, fs.readFileSync("public/direct/double/pied/montre.webp"), "image/webp");
await deposer(`${SAM.id}/photo.jpg`, fs.readFileSync("public/direct/atelier-bijoux.jpg"), "image/jpeg");
await json(`${SAM.id}/majeur.json`, { le: maintenant, age: 15 });
await semer("clik_ma_figurine", [{ habitant_id: SAM.id, prenom: SAM.prenom, photo: `${SAM.id}/photo.jpg`, accord_le: maintenant, demande_le: maintenant, neutre: `${SAM.id}/neutre-essai.webp`, parle: `${SAM.id}/neutre-essai.webp`, prete_le: maintenant }]);

// 🏡 Marc : sa figurine du nouveau style, son univers, et Sam pour proche (« Chez moi »)
const cleProfil = (h) => crypto.createHash("sha256").update(`clikme-profil:${h}`).digest("hex").slice(0, 16);
const MARC = { id: "abababab-0000-4000-8000-000000000d02", jeton: "jeton-marc-bascule-nav-00001", prenom: "Marc" };
await semer("human_habitants", [{ id: MARC.id, device_token: MARC.jeton, prenom: MARC.prenom, ville_slug: "dax" }]);
await json(`${MARC.id}/majeur.json`, { le: maintenant, age: 15 });
const P1 = `${MARC.id}/perso/v1`;
// (rangée comme en vrai : l'image assise est la proposition validée, `perso/images/<id>.png`)
const ASSISE_MARC = `${MARC.id}/perso/images/a1b2c3d4e5f6.png`;
await deposer(ASSISE_MARC, fs.readFileSync("public/direct/double/ecoute.webp"), "image/webp");
for (const n of ["assise_parle", "debout"]) await deposer(`${P1}/${n}.png`, fs.readFileSync("public/direct/double/ecoute.webp"), "image/webp");
const perso = {
  version: 1,
  style: "collection-1",
  creee_le: maintenant,
  validee_le: maintenant,
  references: { assise: { chemin: ASSISE_MARC }, assise_parle: { chemin: `${P1}/assise_parle.png` }, debout: { chemin: `${P1}/debout.png` } },
  historique: [{ version: 1, le: maintenant, raison: "« C’est moi ! »", style: "collection-1" }],
};
await json(`${P1}/fiche.json`, perso);
await json(`${MARC.id}/perso/fiche.json`, perso);
const M1 = `${MARC.id}/monde/v1`;
await deposer(`${M1}/decor.png`, fs.readFileSync("public/direct/atelier-bijoux.jpg"), "image/jpeg");
await deposer(`${M1}/vedette.png`, fs.readFileSync("public/direct/atelier-bijoux.jpg"), "image/jpeg");
const monde = {
  version: 1,
  style: "film-chaleureux-1",
  creee_le: maintenant,
  validee_le: maintenant,
  proposition: "Je t'imagine dans un atelier ouvert sur la mer.",
  ambiance: { lumiere: "fin d'après-midi dorée", palette: ["#e8b06a", "#2f5d73", "#f3ead9"] },
  elements: [{ id: "e1", quoi: "un établi", pourquoi: "je bricole tous les dimanches", source: "dit", valide: true }],
  regles: [],
  inconnus: [],
  scene: { sol: 0.8, places: [{ id: "hote", x: 0.32, y: 0.84, echelle: 1 }, { id: "invite", x: 0.7, y: 0.86, echelle: 1 }], lumiere: { vient_de: "gauche", couleur: "#ffd9a0" } },
  references: { decor: { chemin: `${M1}/decor.png` }, vedette: { chemin: `${M1}/vedette.png` } },
  visibilite: "proches",
  souvenirs: [],
  historique: [{ version: 1, le: maintenant, raison: "sa conversation avec Pablito", style: "film-chaleureux-1" }],
};
await json(`${M1}/fiche.json`, monde);
await json(`${MARC.id}/monde/fiche.json`, monde);
await json(`${MARC.id}/monde/creation.json`, { version: 1, etape: "fini", mesure: 1 });
// 🎬 son salon, entier et vivant (l'essai « Une pièce entière, vivante ») : sa vue, ses vedettes repérées
const S1 = `${MARC.id}/pieces-entieres/salon`;
await deposer(`${S1}/vue.webp`, fs.readFileSync("public/direct/atelier-bijoux.jpg"), "image/jpeg");
await json(`${S1}/objets.json`, { objets: [{ cle: "platine", x: 60, y: 50, l: 25, h: 14 }, { cle: "feu", x: 8, y: 40, l: 28, h: 22 }, { cle: "fenetre", x: 30, y: 10, l: 40, h: 25 }], place: { x: 30, y: 72, l: 40, h: 16 }, ecran: null });
for (const x of [SAM, MARC]) await json(`profils/${cleProfil(x.id)}.json`, { h: x.id });
await json(`${MARC.id}/proches.json`, { ids: [SAM.id] });
await json(`${SAM.id}/proches.json`, { ids: [MARC.id] });

const b = await lancer();
const erreurs = [];
async function tel(base, qui) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
  if (qui) await ctx.addCookies([{ name: "clikme_habitant", value: qui.jeton, url: base }]);
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(`${qui?.prenom ?? "nouveau"} : ${String(e)}`));
  return p;
}
const texte = async (p, sel) => (await p.locator(sel).first().innerText({ timeout: 15000 }).catch(() => "")).replace(/\s+/g, " ").trim();
const debordement = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const sansMotInterdit = async (p) => !/exemple/i.test(await p.evaluate(() => document.body.innerText));
const menu = async (p) => (await p.locator(".mc-nav button small").allInnerTexts()).join(" · ");

// ═══ ÉTEINT : l'appli d'aujourd'hui ═══
const avant = await tel(BASE, SAM);
await avant.goto(`${BASE}/collection#figurine`, { waitUntil: "networkidle" });
await fermerPablito(avant);
ok((await menu(avant)) === "Découvrir · Autour · Créer · Mes mèmes · Proches" && (await avant.locator(".pn").count()) === 0, `éteint : le menu d'aujourd'hui, pas d'invitation (${await menu(avant)})`);

// ═══ ALLUMÉ : l'appli s'ouvre sur le fil de Découvrir (décision du propriétaire, 25 novembre 2026 ; avant : « Messages ») ═══
// (Marc a déjà ouvert l'appli : sa figurine du nouveau style y est passée — le pont — et Sam peut lui parler)
await fetch(`${ALLUME}/api/direct/ma-figurine`, { headers: { cookie: `clikme_habitant=${MARC.jeton}` } });
const p = await tel(ALLUME, SAM);
// (🧭 30 novembre 2026, le propriétaire : « quand j'arrive sur Découvrir, plusieurs écrans se superposent une seconde » :
// à chaque image, dès le début de la page, on regarde si « Créer » se montre avant Découvrir)
await p.addInitScript(() => {
  window.__creerVu = false;
  const tour = () => {
    const f = document.getElementById("o-figurine");
    if (f && !f.hidden && getComputedStyle(f).visibility === "visible" && f.getBoundingClientRect().height > 0) window.__creerVu = true;
    if (!document.querySelector("#o-decouvrir:not([hidden]) [data-fil-videos]")) requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
});
await p.goto(`${ALLUME}/collection`, { waitUntil: "networkidle" });
await fermerPablito(p, "#o-decouvrir");
await p.waitForFunction(() => location.hash === "#decouvrir", null, { timeout: 20000 }).catch(() => null);
ok(new URL(p.url()).hash === "#decouvrir" && (await p.locator("#o-decouvrir [data-fil-videos]").isVisible()) && (await p.locator(".mc-nav-decouvrir.pris.mc-nav-centre").count()) === 1, `🎞️ l'appli s'ouvre sur le fil de Découvrir, son gros bouton au milieu (${new URL(p.url()).pathname}${new URL(p.url()).hash})`);
ok((await p.evaluate(() => window.__creerVu)) === false && (await p.locator("[data-ouverture]").count()) === 0, "🧭 … sans que « Créer » passe avant, le temps d'un éclair (rien ne se superpose à l'ouverture)");
// 💬 (menu à 4, 12 décembre 2026) « Vos conversations », d'un toucher sur 💬 en haut
await p.locator(".mc-barre [data-conversations]").click();
await p.waitForSelector(".cm-tete", { timeout: 20000 }).catch(() => null);
ok(new URL(p.url()).hash === "#proches" && (await texte(p, "#o-proches .cm-titre h2")) === "Vos conversations" && (await p.locator("#o-proches .cm-fenetre, #o-proches .cm-attend").count()) === 0, `💬 « Vos conversations », sans la fenêtre sur son univers (${new URL(p.url()).pathname}${new URL(p.url()).hash})`);
ok((await menu(p)) === "Découvrir · Figurines · Mes bandes · Ma maison" && (await p.locator(".mc-nav-figurines.pris.mc-nav-centre").count()) === 1 && (await p.locator(".mc-barre [data-conversations].pris").count()) === 1 && (await p.locator(".mc-nav-decouvrir.mc-nav-centre").count()) === 0 && (await p.locator(".mc-nav-maison.mc-nav-centre").count()) === 0 && (await p.locator(".mc-nav-maison.mc-nav-moi img").count()) === 1, `🧭 le menu du bas, à quatre (12 décembre 2026) : les conversations sont rangées avec « Figurines », son gros bouton, « Ma maison » garde sa figurine en petit (22 novembre 2026) : ${await menu(p)}`);
await p.locator(".mc-nav-maison").click();
await p.waitForSelector("#o-maison .cm-attend", { timeout: 20000 }).catch(() => null);
ok((await p.locator(".mc-nav-maison.mc-nav-centre").count()) === 1 && (await p.locator(".mc-nav-figurines.mc-nav-centre").count()) === 0 && (await p.locator(".mc-barre [data-conversations].pris").count()) === 0, "… « Ma maison » touchée : c'est elle qui devient le gros bouton, « Figurines » et 💬 redeviennent normaux");
ok(new URL(p.url()).hash === "#maison" && (await texte(p, "#o-maison .cm-titre h2")) === "Ma maison" && (await texte(p, "#o-maison .cm-attend b")) === "Ta maison t’attend 🏡" && (await p.locator('#o-maison .cm-attend[href="/univers"]').count()) === 1, `🏠 « Ma maison », sans univers encore : ce qui l'attend (${await texte(p, "#o-maison .cm-attend b")})`);
await p.locator(".mc-barre [data-conversations]").click();
await p.waitForSelector(".cm-liste li[data-cle]", { timeout: 20000 }).catch(() => null);
const ligneMarc = await texte(p, ".cm-liste li[data-cle] .cm-ligne");
ok(ligneMarc.includes("Marc") && ligneMarc.includes("Dis-lui bonjour") && (await p.locator(".pr-grille, .pr-wa, .pr-lien").count()) === 0, `ses conversations, comme WhatsApp : Marc (${ligneMarc}) ; plus de cartes ni de blocs`);
ok((await p.locator(".cm-memes").count()) === 0 && /mes conversations/i.test(await texte(p, ".cm-tete-liste")), "« Mes conversations », et plus de ligne « Mes mèmes » (elle est dans « Moi »)");
await p.locator(".cm-nouveau").click();
await p.waitForSelector(".cm-actions", { timeout: 10000 }).catch(() => null);
const actions = (await p.locator(".cm-actions b").allInnerTexts()).join(" · ");
ok(actions === "Parler à un proche · Créer un mème · Par WhatsApp · Ajouter un proche", `« ＋ Nouveau » : ${actions}`);
await p.locator(".cm-actions button", { hasText: "Parler à un proche" }).click();
ok((await p.locator(".cm-qui button", { hasText: "Marc" }).count()) === 1, "« Parler à un proche » : à qui ? Marc");
await p.screenshot({ path: `${D}/bascule-1-chez-moi-plus.png` });
await p.keyboard.press("Escape");
ok((await debordement(p)) <= 1 && (await sansMotInterdit(p)), "rien ne déborde, jamais le mot interdit");
await p.screenshot({ path: `${D}/bascule-1-chez-moi.png` });
// 🎭 « Créer un mème » : le studio de toujours
await p.locator(".cm-nouveau").click();
await p.locator(".cm-actions button", { hasText: "Créer un mème" }).click();
await p.waitForFunction(() => location.hash === "#creer", null, { timeout: 10000 }).catch(() => null);
ok(new URL(p.url()).hash === "#creer" && !(await p.locator("#o-figurine").isHidden()), "« Créer un mème » ouvre le studio");
// 🙂 « Moi » (refait le 26 novembre 2026) : sa figurine, « ✨ Ma figurine », ses réglages ; plus de raccourcis vers le studio
await p.locator(".mc-barre button.mc-moi").click();
await p.waitForSelector("#o-personnage .pm", { timeout: 10000 }).catch(() => null);
ok((await p.locator(".cm-moi-raccourcis").count()) === 0 && (await p.locator("#o-personnage [data-ma-figurine]").count()) === 1 && (await p.locator('#o-personnage [data-ligne="refaire"][href="/univers/figurine"]').count()) === 1, "« Moi » : « ✨ Ma figurine », « Refaire ma figurine » (l'atelier), plus de raccourcis vers le studio");
await p.locator("#o-personnage [data-ma-figurine]").click();
await p.waitForSelector("[data-mon-double]", { timeout: 10000 }).catch(() => null);
ok((await texte(p, "[data-mon-double] [data-retour-maison]")) === "‹ Moi", "« ✨ Ma figurine » ouvre son double du jour, « ‹ Moi » pour revenir");
await p.locator("[data-mon-double] [data-retour-maison]").click();
await p.waitForSelector("[data-mon-double]", { state: "detached", timeout: 10000 }).catch(() => null);
await p.locator(".mc-barre [data-conversations]").click();

// ═══ 🏡 MARC, QUI A SON UNIVERS : « Ma maison » (son univers en entier, ⚙️) ; sa pastille d'humeur, dans « Messages » ═══
const m = await tel(ALLUME, MARC);
await m.goto(`${ALLUME}/collection#proches`, { waitUntil: "networkidle" });
await fermerPablito(m);
await m.waitForSelector("#o-proches .cm-tete", { timeout: 20000 }).catch(() => null);
await m.locator(".mc-nav-maison").click();
await m.waitForSelector("#o-maison .cm-fenetre .cm-place img", { timeout: 20000 }).catch(() => null);
const fen = await m.evaluate(() => {
  const f = document.querySelector("#o-maison .cm-fenetre")?.getBoundingClientRect();
  const fig = document.querySelector("#o-maison .cm-place img")?.getBoundingClientRect();
  return f && fig ? { h: f.height / f.width, dedans: fig.top >= f.top - 2 && fig.bottom <= f.bottom + 40, figH: fig.height / f.height } : null;
});
ok(Boolean(fen) && fen.h > 1.4 && fen.dedans && fen.figH > 0.2, `🏠 « Ma maison » : son univers en entier, sa figurine chez elle (${JSON.stringify(fen)})`);
ok((await m.locator('#o-maison .cm-reglages[href="/univers/monde"]').count()) === 1, "⚙️ : les réglages de son univers");
await m.waitForSelector("#o-maison .mm-bouton[href^='/univers/chez/']", { timeout: 10000 }).catch(() => null);
ok((await m.locator("#o-maison .mm-bouton").first().getAttribute("href")) === `/univers/chez/${cleProfil(MARC.id)}`, "« 👀 Comme la voient mes visiteurs » : sa page de visite");
// 🎬 ses pièces : son univers, puis son salon — on glisse ; un toucher, on entre (sa figurine, ses vedettes)
await m.waitForSelector("#o-maison .mm-piece", { timeout: 10000 }).catch(() => null);
ok((await m.locator("#o-maison .mm-page").count()) === 2 && (await texte(m, "#o-maison .mm-points span")).includes("Glisse pour visiter tes pièces"), "🎬 « Ma maison » : son univers, puis son salon (« Glisse pour visiter tes pièces → »)");
await m.locator("#o-maison .mm-points button").nth(1).click();
await m.waitForFunction(() => document.querySelector("#o-maison .mm-points span")?.textContent === "Le salon", null, { timeout: 5000, polling: 150 }).catch(() => null);
ok((await texte(m, "#o-maison .mm-points span")) === "Le salon", "on glisse : « Le salon »");
await m.locator("#o-maison .mm-piece").click();
await m.waitForSelector(".pv-plein .pv-objet", { timeout: 5000 }).catch(() => null);
ok((await m.locator(".pv-plein .pv-objet").count()) === 3 && (await texte(m, ".pv-plein .pv-nom")) === "Le salon" && (await m.locator(".pv-plein .pv-figurine").count()) === 1, "un toucher : dedans, en plein écran — sa figurine, ses trois vedettes");
await m.locator('.pv-plein .pv-objet[data-objet="platine"]').click();
await m.waitForSelector(".pv-plein .pv-carte", { timeout: 3000 }).catch(() => null);
ok((await texte(m, ".pv-plein .pv-carte")).includes("Le tourne-disque") && (await m.locator(".pv-plein .pv-scene.vise").count()) === 1, "il touche le tourne-disque : la caméra s'en approche, sa carte monte");
await m.screenshot({ path: `${D}/bascule-2c-piece-vivante.png` });
await m.keyboard.press("Escape");
await m.keyboard.press("Escape");
await m.waitForSelector(".pv-plein", { state: "detached", timeout: 3000 }).catch(() => null);
ok((await m.locator(".pv-plein").count()) === 0, "Échap, Échap : il ressort");
await m.locator("#o-maison .mm-points button").first().click();
await m.screenshot({ path: `${D}/bascule-2-ma-maison.png` });
await m.locator(".mc-barre [data-conversations]").click();
await m.waitForSelector("#o-proches .cm-humeur", { timeout: 10000 }).catch(() => null);
ok((await texte(m, "#o-proches .cm-humeur")) === "☀️ Ton humeur ?" && (await m.locator("#o-proches .cm-fenetre").count()) === 0, "💬 « Vos conversations » : la pastille « Ton humeur ? », sans la fenêtre");
await m.locator("#o-proches .cm-humeur").click();
await m.waitForSelector(".cm-feuille .rt-bloc", { timeout: 10000 }).catch(() => null);
ok((await m.locator(".cm-feuille .rt-bloc").count()) >= 1, "la pastille ouvre son humeur du jour (la feuille de toujours)");
await m.screenshot({ path: `${D}/bascule-2-chez-moi-univers.png` });
await m.keyboard.press("Escape");
await m.goto(`${ALLUME}/univers/monde`, { waitUntil: "networkidle" });
await m.waitForSelector(".um-retour", { timeout: 20000 }).catch(() => null);
ok((await m.locator('.um-retour[href="/collection#maison"]').count()) === 1, "ses réglages : « ← Ma maison » en haut");
await m.goto(`${ALLUME}/collection#figurine`, { waitUntil: "networkidle" });
await fermerPablito(m);
await m.waitForSelector(".tf-moi, .tf", { timeout: 20000 }).catch(() => null);
ok((await m.locator(".pn").count()) === 0, "Marc, sa figurine déjà du nouveau style : plus de « Ta figurine fait peau neuve » dans « Créer »");

// ═══ 🎁🚪 SAM LUI LAISSE UN BOUQUET, LÉA FRAPPE À SA PORTE : MARC LES DÉCOUVRE EN ARRIVANT CHEZ LUI ═══
const LEA = { id: "abababab-0000-4000-8000-000000000d03", jeton: "jeton-lea-bascule-nav-000001", prenom: "Léa" };
await semer("human_habitants", [{ id: LEA.id, device_token: LEA.jeton, prenom: LEA.prenom, ville_slug: "dax" }]);
await deposer(`${LEA.id}/neutre-essai.webp`, fs.readFileSync("public/direct/double/pied/montre.webp"), "image/webp");
await semer("clik_ma_figurine", [{ habitant_id: LEA.id, prenom: LEA.prenom, photo: `${LEA.id}/photo.jpg`, accord_le: maintenant, neutre: `${LEA.id}/neutre-essai.webp`, parle: `${LEA.id}/neutre-essai.webp`, prete_le: maintenant }]);
await json(`profils/${cleProfil(LEA.id)}.json`, { h: LEA.id });
await json(`${MARC.id}/proches.json`, { ids: [SAM.id, LEA.id] });
await json(`${LEA.id}/proches.json`, { ids: [MARC.id] });
const visiter = (qui, corps) => fetch(`${ALLUME}/api/direct/visites`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${qui.jeton}` }, body: JSON.stringify({ ...corps, cle: cleProfil(MARC.id) }) });
ok((await visiter(SAM, { action: "souvenir", objet: "fleurs", mot: "Pour ton atelier !" })).status === 200 && (await visiter(LEA, { action: "frapper" })).status === 200, "Sam laisse un bouquet chez Marc ; Léa frappe à sa porte");
// (🎁 la surprise attend dans « Messages » : depuis le 25 novembre 2026, l'appli s'ouvre sur le fil)
await m.goto(`${ALLUME}/collection#proches`, { waitUntil: "networkidle" });
await fermerPablito(m);
// (📐 lot 2 : la ligne de chacun dit ce qui s'est passé — lue derrière la découverte, qui s'ouvre par-dessus)
await m.waitForFunction(() => [...document.querySelectorAll(".cm-liste li[data-cle] .cm-texte")].some((x) => x.textContent.includes("cadeau")), null, { timeout: 20000, polling: 200 }).catch(() => null);
const ligne = async (qui) => (await m.locator(`.cm-liste li[data-cle="${cleProfil(qui.id)}"] .cm-texte span`).first().textContent({ timeout: 10000 }).catch(() => "")) ?? "";
const lSam = await ligne(SAM);
const lLea = await ligne(LEA);
ok(lSam.includes("t’a laissé un cadeau") && lLea.includes("a frappé à ta porte"), `📐 rangé par personne : Sam « ${lSam} », Léa « ${lLea} »`);
ok((await m.locator(".cm-rituel, .cm-visites").count()) === 0, "plus de lignes à part (« Les figurines », « Mes visites ») : tout est dans la ligne de chacun");
await m.waitForSelector(".vr .vr-boite", { timeout: 20000 }).catch(() => null);
ok((await texte(m, ".vr-qui")).includes("Sam t’a laissé un cadeau") && (await m.locator(".vr-points i").count()) === 2 && (await texte(m, ".vr-indice")).includes("Touche le paquet"), "en arrivant chez lui : « Sam t'a laissé un cadeau ! », un paquet à ouvrir (et une autre découverte après)");
await m.screenshot({ path: `${D}/bascule-3a-cadeau-ferme.png` });
await m.locator(".vr-boite").click();
await m.waitForSelector(".vr-objet", { timeout: 5000 }).catch(() => null);
await m.waitForTimeout(1300);
ok((await texte(m, ".vr-nom")).includes("Un bouquet") && (await texte(m, ".vr-nom")).includes("de Sam") && (await texte(m, ".vr-mot")).includes("Pour ton atelier !") && (await m.locator(".vr-confettis i").count()) > 10, "il l'ouvre : des confettis, « Un bouquet, de Sam », son mot");
await m.screenshot({ path: `${D}/bascule-3b-cadeau-ouvert.png` });
await m.locator(".vr-bouton", { hasText: "Le poser chez moi" }).click();
await m.waitForSelector(".vr-pose", { timeout: 10000 }).catch(() => null);
ok((await m.locator(".vr-pose").count()) === 1 && (await m.locator(".vr-bouton", { hasText: "Lui dire merci" }).count()) === 1, "« ✨ Le poser chez moi » : posé ; « 💬 Lui dire merci »");
await m.locator(".vr-bouton", { hasText: "Suivant" }).click();
await m.waitForSelector(".vr-porte", { timeout: 5000 }).catch(() => null);
ok((await texte(m, ".vr-titre")) === "Toc toc ! Qui est là ?" && (await m.locator(".vr-tocs b").count()) === 2, "puis : « Toc toc ! Qui est là ? », la porte qui tremble");
await m.screenshot({ path: `${D}/bascule-3c-porte.png` });
await m.locator(".vr-porte").click();
await m.waitForTimeout(1500);
ok((await texte(m, ".vr-titre")).includes("C’est Léa") && (await texte(m, ".vr-nom")).includes("aujourd’hui") && (await m.locator(".vr-bouton", { hasText: "Lui parler" }).count()) === 1 && (await m.locator('a.vr-bouton[href^="/univers/chez/"]').count()) === 0, "il ouvre : « C'est Léa ! », aujourd'hui ; « 💬 Lui parler » (pas d'univers à visiter)");
await m.screenshot({ path: `${D}/bascule-3d-porte-ouverte.png` });
await m.locator(".vr-lien", { hasText: "Fermer" }).click();
await m.waitForSelector(".vr", { state: "detached", timeout: 5000 }).catch(() => null);
// (ses visites, marquées vues puis relues : la pastille part avec la réponse)
await m.waitForSelector(".cm-badge-visites", { state: "detached", timeout: 8000 }).catch(() => null);
ok((await m.locator(".vr").count()) === 0 && (await m.locator(".cm-badge-visites").count()) === 0, `refermé : plus rien ne l'attend${(await m.locator(".cm-badge-visites").count()) ? ` (encore : « ${await m.locator(".cm-badge-visites").first().textContent()} »)` : ""}`);
await m.locator(".mc-nav-maison").click();
await m.waitForSelector("#o-maison .cm-fenetre .cm-souvenir", { timeout: 10000 }).catch(() => null);
ok((await m.locator("#o-maison .cm-fenetre .cm-souvenir").count()) === 1, "🏠 le bouquet est posé chez lui, dans « Ma maison »");
await m.screenshot({ path: `${D}/bascule-3e-bouquet-pose.png` });
await m.goto(`${ALLUME}/collection#proches`, { waitUntil: "networkidle" });
await m.waitForSelector(".cm-visites", { timeout: 20000 }).catch(() => null);
await m.waitForTimeout(1200);
ok((await m.locator(".vr").count()) === 0 && (await texte(m, ".cm-puce-visites")).includes("Mes visites"), "en revenant : plus de découverte (c'est vu) ; « 🚪 Mes visites », en pastille");
await m.locator(".cm-puce-visites").click();
await m.waitForSelector(".vr-carte.bilan", { timeout: 5000 }).catch(() => null);
const bilan = await texte(m, ".vr-carte.bilan");
ok(bilan.includes("Qui est passé chez toi") && bilan.includes("Sam") && bilan.includes("Léa") && bilan.includes("Un bouquet, de Sam"), `« Mes visites » : qui est passé, ce qui est posé chez lui (${bilan.slice(0, 120)})`);
ok((await debordement(m)) <= 1 && (await sansMotInterdit(m)), "la découverte : rien ne déborde, jamais le mot interdit");
await m.locator(".vr-fermer").click();

// ═══ 👋 NINA, UNE INCONNUE, FRAPPE (l'univers de Marc est ouvert à tous) : une demande, en haut de « Chez moi » ═══
await json(`${MARC.id}/adulte.json`, { le: maintenant });
for (const c of [`${M1}/fiche.json`, `${MARC.id}/monde/fiche.json`]) await json(c, { ...monde, visibilite: "tous" });
const NINA = { id: "abababab-0000-4000-8000-000000000d04", jeton: "jeton-nina-bascule-nav-00001", prenom: "Nina" };
await semer("human_habitants", [{ id: NINA.id, device_token: NINA.jeton, prenom: NINA.prenom, ville_slug: "dax" }]);
await deposer(`${NINA.id}/neutre-essai.webp`, fs.readFileSync("public/direct/double/pied/montre.webp"), "image/webp");
await semer("clik_ma_figurine", [{ habitant_id: NINA.id, prenom: NINA.prenom, photo: `${NINA.id}/photo.jpg`, accord_le: maintenant, neutre: `${NINA.id}/neutre-essai.webp`, parle: `${NINA.id}/neutre-essai.webp`, prete_le: maintenant }]);
await json(`profils/${cleProfil(NINA.id)}.json`, { h: NINA.id });
ok((await visiter(NINA, { action: "frapper" })).status === 200, "Nina, qui ne connaît pas Marc, frappe à sa porte");
await m.reload({ waitUntil: "networkidle" });
await m.waitForSelector(".vr .vr-porte", { timeout: 20000 }).catch(() => null);
await m.locator(".vr-fermer").click().catch(() => null);
await m.waitForSelector(".cm-demande", { timeout: 10000 }).catch(() => null);
ok((await texte(m, ".cm-demandes h3")) !== "" && (await texte(m, ".cm-demande")).includes("Nina a frappé chez toi") && (await m.locator(".cm-demande .cm-ajouter-demande", { hasText: "Ajouter Nina" }).count()) === 1, `👋 « Une demande » : ${await texte(m, ".cm-demande")}`);
await m.screenshot({ path: `${D}/bascule-3f-demande.png` });
await m.locator(".cm-ajouter-demande").click();
await m.waitForSelector(`.cm-liste li[data-cle="${cleProfil(NINA.id)}"]`, { timeout: 10000 }).catch(() => null);
ok((await m.locator(".cm-demande").count()) === 0 && (await ligne(NINA)).includes("En attente"), `« Ajouter Nina » : la demande s'en va, Nina est dans la liste (${await ligne(NINA)})`);

// ═══ 📐 LOT 3 : LA CONVERSATION RANGE CE QUI S'EST PASSÉ ENTRE NOUS ; 🎭 ET 🎁 À CÔTÉ DE « LUI RÉPONDRE » ═══
await m.locator(`.cm-liste li[data-cle="${cleProfil(SAM.id)}"] .cm-ligne`).click();
await m.waitForSelector(".pr-plein .pr-evt", { timeout: 15000 }).catch(() => null);
const evts = (await m.locator(".pr-plein .pr-evt").allInnerTexts()).join(" | ");
ok(evts.includes("Sam a frappé à ta porte") && evts.includes("Un bouquet, de Sam : posé chez toi"), `📐 la conversation avec Sam : sa visite, son bouquet posé chez Marc (${evts})`);
// (lot M1 : 🎭 et 🎁 sont dans le « ＋ » de la barre, avec 🪧)
const plusDe = async (t) => {
  await t.locator(".pr-plein .pr-ecrire-plus").click();
  await t.waitForSelector(".pr-feuille-plus.ouverte .pr-plus-choix", { timeout: 10000 }).catch(() => null);
  return t.locator(".pr-feuille-plus .pr-plus-choix").evaluateAll((b) => b.map((x) => x.dataset.plus));
};
const choixPlus = await plusDe(m);
ok(choixPlus.join("|") === "photo|video|meme|panneau|cadeau" && (await m.locator(".pr-plein .pr-son-univers").count()) === 0, `« ＋ » : 📷 une photo, 🎬 une vidéo, 🎭 un mème, 🪧 un panneau, 🎁 un cadeau ; Sam n'a pas d'univers : pas de « Son univers » (${choixPlus.join(" · ")})`);
await m.locator('.pr-feuille-plus .pr-plus-choix[data-plus="cadeau"]').click();
ok((await texte(m, ".pr-plein .pr-info")).includes("n’a pas encore d’univers"), "🎁 : Sam n'a pas encore d'univers où poser un cadeau");
await m.screenshot({ path: `${D}/bascule-3g-conversation.png` });
await plusDe(m);
await m.locator('.pr-feuille-plus .pr-plus-choix[data-plus="meme"]').click();
await m.waitForFunction(() => location.hash === "#creer" && !document.querySelector(".pr-plein"), null, { timeout: 10000, polling: 200 }).catch(() => null);
ok(new URL(m.url()).hash === "#creer" && (await m.locator(".pr-plein").count()) === 0, "🎭 Mème : le studio");

// ═══ 🎭 LOT 4 : LE MÈME, FAIT DANS LE STUDIO, PART DANS LEUR CONVERSATION ═══
await m.waitForSelector(".tf-moi .tf-texte textarea", { timeout: 30000 }).catch(() => null);
await m.locator(".tf-moi .tf-texte textarea").fill("Moi le lundi matin");
await m.locator(".tf-envoyer").click();
await m.waitForSelector(".tf-meme-pret video", { timeout: 90000 }).catch(() => null);
await m.waitForSelector(".mp-bloc .mp-bouton", { timeout: 15000 }).catch(() => null);
ok((await texte(m, ".mp-bloc .mp-bouton")) === "🎭 Envoyer à Sam", `son mème prêt : « ${await texte(m, ".mp-bloc .mp-bouton")} » (celui pour qui il l'a fait)`);
await m.screenshot({ path: `${D}/bascule-3i-meme-pour-sam.png` });
await m.locator(".mp-bloc .mp-bouton").click();
await m.waitForSelector(".mp-parti", { timeout: 10000 }).catch(() => null);
ok((await texte(m, ".mp-parti")).includes("Envoyé à Sam"), "« ✓ Envoyé à Sam : il est dans votre conversation »");
await m.locator(".mp-bloc .mp-bouton", { hasText: "Voir notre conversation" }).click();
await m.waitForSelector(".pr-plein .pr-meme.moi", { timeout: 15000 }).catch(() => null);
ok((await texte(m, ".pr-plein .pr-meme.moi")).includes("Moi le lundi matin"), "« Voir notre conversation » : son mème, dans leur fil");
await m.locator(".pr-plein .pr-retour").click();

// 🎁 Sam laisse un livre chez Marc, depuis leur conversation (Marc a son univers : « 🏡 Son univers »)
await p.goto(`${ALLUME}/collection?v=${Date.now()}#proches`, { waitUntil: "networkidle" });
await fermerPablito(p);
// (🎭 lot 4 : chez Sam, la ligne de Marc dit son mème)
await p.waitForFunction((c) => document.querySelector(`.cm-liste li[data-cle="${c}"] .cm-texte`)?.textContent?.includes("mème"), cleProfil(MARC.id), { timeout: 15000, polling: 200 }).catch(() => null);
const ligneMeme = await texte(p, `.cm-liste li[data-cle="${cleProfil(MARC.id)}"] .cm-texte`);
ok(ligneMeme.includes("🎭 t’a envoyé un mème"), `🎭 chez Sam : « Marc — 🎭 t'a envoyé un mème »${ligneMeme.includes("mème") ? "" : ` (la ligne dit : « ${ligneMeme} »)`}`);
await p.locator(`.cm-liste li[data-cle="${cleProfil(MARC.id)}"] .cm-ligne`).click();
await p.waitForSelector(".pr-plein .pr-meme.lui", { timeout: 15000 }).catch(() => null);
await p.locator(".pr-plein .pr-meme.lui button").click();
await p.waitForSelector(".pr-regarde video", { timeout: 10000 }).catch(() => null);
ok((await p.locator(".pr-regarde video").count()) === 1 && (await p.locator(".pr-regarde .pr-bouton", { hasText: "Répondre avec un mème" }).count()) === 1, "Sam regarde le mème de Marc, en grand ; « 🎭 Répondre avec un mème »");
await p.screenshot({ path: `${D}/bascule-3j-meme-recu.png` });
await p.locator(".pr-regarde-fermer").click();
await p.waitForSelector(".pr-plein .pr-son-univers", { timeout: 15000 }).catch(() => null);
ok((await p.locator(".pr-plein .pr-son-univers").getAttribute("href").catch(() => "")) === `/univers/chez/${cleProfil(MARC.id)}` && (await texte(p, ".pr-plein .pr-son-univers")) === "🏠 Chez Marc" && (await p.locator(`.pr-plein a.pr-avatar[href="/univers/chez/${cleProfil(MARC.id)}"]`).count()) === 1, "chez Sam, la conversation avec Marc : « 🏠 Chez Marc », et sa figurine y mène aussi");
await plusDe(p);
await p.locator('.pr-feuille-plus .pr-plus-choix[data-plus="cadeau"]').click();
await p.waitForSelector(".pr-feuille-cadeau .pr-objets button", { timeout: 10000 }).catch(() => null);
await p.locator('.pr-feuille-cadeau .pr-objets button[aria-label="Un livre"]').click();
await p.locator(".pr-feuille-cadeau .pr-bouton.grand").click();
await p.waitForSelector(".pr-plein .pr-evt.moi", { timeout: 10000 }).catch(() => null);
ok((await texte(p, ".pr-plein .pr-evt.moi")).includes("Tu as laissé un livre chez Marc") && (await texte(p, ".pr-plein .pr-info")).includes("Déposé devant chez Marc"), "🎁 un livre, depuis la conversation : déposé devant chez Marc, dans le fil");
await p.screenshot({ path: `${D}/bascule-3h-cadeau-laisse.png` });
await p.locator(".pr-plein .pr-retour").click();

// ═══ « Créer » : l'invitation à refaire sa figurine au nouveau style ═══
await p.goto(`${ALLUME}/collection#figurine`, { waitUntil: "networkidle" });
await fermerPablito(p);
await p.waitForSelector(".pn", { timeout: 20000 }).catch(() => null);
ok((await texte(p, "#o-figurine .pn b")) === "Ta figurine fait peau neuve" && (await p.locator('#o-figurine .pn a[href="/univers/figurine"]').innerText()) === "La refaire au nouveau style", `« Créer » l'invite à refaire sa figurine (${await texte(p, "#o-figurine .pn")})`);
ok((await p.locator(".tf-moi, .tf").count()) > 0, "son studio reste là, en dessous");
await p.screenshot({ path: `${D}/bascule-3-creer.png` });

// ═══ « Ta figurine » : sa photo d'avant ═══
await p.goto(`${ALLUME}/univers/figurine`, { waitUntil: "networkidle" });
await p.waitForSelector(".nf-selfie", { timeout: 20000 }).catch(() => null);
ok((await p.locator(".nf-lien", { hasText: "Reprendre ma photo d’avant" }).count()) === 1 && (await p.locator(".nf-photo img").count()) === 0, "« 🖼️ Reprendre ma photo d’avant » lui est proposé");
await p.locator(".nf-lien", { hasText: "Reprendre ma photo d’avant" }).click();
ok((await p.locator(".nf-photo img").count()) === 1 && (await p.locator(".nf-selfie .nf-bouton").isDisabled()), "sa photo d'avant s'affiche ; les deux cases restent à cocher");
await p.locator('.nf-case input[name="moi"]').check();
await p.locator('.nf-case input[name="age"][value="adulte"]').check();
ok(!(await p.locator(".nf-selfie .nf-bouton").isDisabled()), "« C’est bien moi » coché, « J’ai 18 ans ou plus » choisi : « Créer ma figurine »");
await p.screenshot({ path: `${D}/bascule-4-photo-d-avant.png` });
await p.locator(".nf-selfie .nf-bouton").click();
await p.waitForSelector(".nf-selfie", { state: "detached", timeout: 20000 }).catch(() => null);
ok((await p.locator(".nf-selfie").count()) === 0, "sa figurine du nouveau style part à l'atelier, d'après sa photo d'avant");

// ═══ UN NOUVEAU VENU : « Crée ta figurine », au nouveau style ═══
const n = await tel(ALLUME, null);
await n.goto(`${ALLUME}/collection#figurine`, { waitUntil: "networkidle" });
await fermerPablito(n);
await n.waitForSelector(".pn", { timeout: 20000 }).catch(() => null);
ok((await texte(n, ".pn b")) === "Crée ta figurine" && (await n.locator('.pn a[href="/univers/figurine"]').count()) === 1 && (await n.locator(".tf-envoi-photo, input[type=file]").count()) === 0, `un nouveau venu : « Crée ta figurine », au nouveau style (${await texte(n, ".pn")})`);
await n.screenshot({ path: `${D}/bascule-5-nouveau.png` });

// ═══ UN AUTRE NOUVEAU VENU : la bienvenue (`bienvenue.tsx`, 13 novembre 2026) mène tout droit à l'atelier du nouveau style ═══
const n2 = await tel(ALLUME, null);
await n2.goto(`${ALLUME}/collection`, { waitUntil: "networkidle" });
await n2.waitForSelector(".tu.bv", { timeout: 30000 });
for (let k = 1; k < 6; k++) {
  await n2.locator('.tu.bv[data-dit="oui"] .bv-repondre').click({ timeout: 20000 });
  await n2.waitForSelector(`.tu.bv[data-rang="${k + 1}"]`, { timeout: 10000 });
}
await n2.locator(".tu .tu-creer").click({ timeout: 20000 });
await n2.waitForURL(/\/univers\/figurine/, { timeout: 20000 }).catch(() => null);
ok(new URL(n2.url()).pathname === "/univers/figurine", `allumé : « Je crée ma figurine » mène tout droit à l'atelier du nouveau style (${n2.url()})`);

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.join(" | ")})` : ""}`);
await b.close();
arreter();
console.log(echecs ? `\n${echecs} échec(s)` : "\nla bascule tient, dans le navigateur ✓");
process.exit(echecs ? 1 : 0);
