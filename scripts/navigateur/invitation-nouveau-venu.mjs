// 🎟️ L'INVITATION D'UN NOUVEAU VENU, DE BOUT EN BOUT, COMME EN PRODUCTION (l'audit du 18 décembre 2026, bug B1 ;
// `app/bande/[id]/a/[ba]/portail.tsx`, `app/collection/bande-amis.tsx`, `app/univers/figurine`).
//
// Sur une seconde app, TOUS les interrupteurs allumés comme en ligne (univers, Ma maison, salon du duo, photo
// commentée, premiers pas) — la CI fait tourner les autres essais freinés, et ce parcours-là y passait inaperçu.
// Deux téléphones vraiment distincts, deux inscriptions par le vrai parcours (selfie, prénom, ville, âge, « C'est moi ! ») :
// Léa publie une photo, prépare l'invitation « 🪑 Inviter un ami » pour Nina et copie le lien. Nina, sans compte, ouvre
// le lien, passe la bande-annonce, « Crée ta figurine » mène tout droit au selfie avec l'invitation dans l'adresse ; sa
// figurine faite, « Va t'asseoir » : Léa et Nina sont proches toutes les deux, assises à la même table. Nina voit la
// photo de Léa, s'assoit à côté avec sa phrase ; Léa voit « + Nina ». Aucune erreur dans les pages.
//
// 🔒 Puis Zoé (le 3e parcours de l'audit, refait après chaque lot) : inscrite, mais pas proche de Léa — elle ne voit pas
// sa photo, ne peut ni la commenter, ni répondre dessous, ni y garder une place ; sans compte, rien ne s'ouvre ; les
// photos du fil ne sont données qu'en adresses signées.
import { BASE as BASE_CI, D, F, lancer } from "./commun.mjs";
import { lancerSecondeApp } from "../seconde-app.mjs";

const STOCK = `${F.replace("/rest/v1", "/storage/v1/object")}/figurines-clients`;
const SELFIE = "public/direct/double/content.webp";
const PHOTO = "public/commercants/direct-14.jpg";
let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
};

// (une seconde app, comme en ligne : tous les interrupteurs allumés)
const { base: BASE, arreter } = await lancerSecondeApp({
  port: 3823,
  env: { CLIKME_UNIVERS_POUR_TOUS: "1", CLIKME_MA_MAISON: "1", CLIKME_SALON_DU_DUO: "1", CLIKME_PHOTO_COMMENTEE: "1", CLIKME_PREMIERS_PAS: "1" },
});
void BASE_CI;
const b = await lancer();
const IPHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" };
const ANDROID = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" };

async function telephone(appareil) {
  const ctx = await b.newContext(appareil);
  // (le lien copié : on le garde au lieu du presse-papiers)
  await ctx.addInitScript(() => {
    window.__copies = [];
    try {
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => void window.__copies.push(t), write: async () => undefined } });
    } catch {
      /* rien */
    }
    navigator.share = async (d) => void window.__copies.push(`${d?.text ?? ""} ${d?.url ?? ""}`);
  });
  const p = await ctx.newPage();
  const erreurs = [];
  p.on("pageerror", (e) => erreurs.push(String(e)));
  return { ctx, p, erreurs };
}
const visible = (p, sel, texte) => p.locator(sel).filter({ hasText: texte, visible: true }).first();
async function passerLesAccueils(p) {
  for (let i = 0; i < 6; i++) {
    const passer = p.locator('[role="dialog"] button').filter({ hasText: /^\s*Passer/, visible: true }).first();
    const plusTard = p.locator("button").filter({ hasText: /^\s*(Plus tard|OK)\s*$/, visible: true }).first();
    if (await passer.count()) await passer.click().catch(() => null);
    else if (await plusTard.count()) await plusTard.click().catch(() => null);
    else return;
    await p.waitForTimeout(500);
  }
}
async function inscrire(p, prenom) {
  await p.waitForSelector(".nf-selfie", { timeout: 60000 });
  await p.locator('.nf-selfie input[name="photo"]').setInputFiles(SELFIE);
  await p.locator('.nf-selfie input[name="moi"]').check();
  await p.locator('.nf-selfie input[name="age"][value="adulte"]').check();
  if (await p.locator('.nf-selfie input[name="ville"]').count()) await p.locator('.nf-selfie input[name="ville"]').fill("Dax");
  await p.locator('.nf-selfie input[name="prenom"]').fill(prenom);
  await p.locator(".nf-selfie .nf-bouton").click();
  await p.waitForSelector(".nf-decouverte .nf-figurine", { timeout: 90000 });
  await p.locator(".nf-gestes .nf-bouton").first().click();
  await p.waitForSelector(".nf-validee", { timeout: 30000 });
}
const idDe = async (ctx) => {
  const jeton = (await ctx.cookies()).find((c) => c.name === "clikme_habitant")?.value;
  return jeton ? (await (await fetch(`${F}/human_habitants?device_token=eq.${jeton}&select=id`)).json())[0]?.id : null;
};
const proches = async (id) => (await (await fetch(`${STOCK}/${id}/proches.json`)).json().catch(() => ({}))).ids ?? [];

// ═══ LÉA S'INSCRIT ET PUBLIE UNE PHOTO ═══
console.log("· Léa s'inscrit et publie une photo");
const L = await telephone(IPHONE);
await L.p.goto(`${BASE}/univers/figurine`, { waitUntil: "domcontentloaded" });
await inscrire(L.p, "Léa");
const lea = await idDe(L.ctx);
ok(Boolean(lea), "Léa a son compte");
await L.p.goto(`${BASE}/collection#figurines`, { waitUntil: "domcontentloaded" });
await passerLesAccueils(L.p);
await visible(L.p, "button", "Créer").click();
// (B16 : son Ange et son Démon ne sont pas faits — « Ange et Démon » et « Le Double Verdict » ne mènent plus à une impasse)
await visible(L.p, "button", "Une photo").waitFor();
ok((await L.p.locator(".pcm-creer-choix").filter({ hasText: /Ange et Démon|Le Double Verdict/, visible: true }).count()) === 0, "« ＋ Créer » sans « Ange et Démon » ni « Le Double Verdict » tant qu'ils ne sont pas faits");
await visible(L.p, "button", "Une photo").click();
const [choix] = await Promise.all([L.p.waitForEvent("filechooser"), visible(L.p, "button", "Choisir une photo").click()]);
await choix.setFiles(PHOTO);
await visible(L.p, "button", "J'écris").click();
await L.p.locator("textarea:visible").first().fill("Ce café a un sacré style");
await visible(L.p, "button", "Publier").click();
ok(await attendre(async () => (await L.p.locator("body").innerText()).includes("Ce café a un sacré style")), "sa photo est publiée, sa phrase dessus");

// ═══ LÉA INVITE NINA ═══
console.log("· Léa invite Nina");
await visible(L.p, "button", "👯").click();
await visible(L.p, "button", "Inviter un ami").click();
await L.p.locator('[role="dialog"] input:visible').first().fill("Nina");
await visible(L.p, "button", "Préparer sa bande-annonce").click();
await visible(L.p, "button", "Copier").click();
ok(await attendre(async () => (await L.p.evaluate(() => window.__copies.length)) > 0), "« 🔗 Copier » : le lien de la bande-annonce");
const lien = ((await L.p.evaluate(() => window.__copies.join(" "))).match(/https?:\/\/\S+\/bande\/\S+/) ?? [""])[0];
ok(/\/bande\/[a-z0-9]+\/a\/[a-z0-9]+$/.test(lien), `le lien mène à la bande-annonce (${lien})`);
const table = lien.split("/bande/")[1]?.split("/")[0] ?? "";

// ═══ NINA, SANS COMPTE, OUVRE LE LIEN ═══
console.log("· Nina ouvre le lien");
const N = await telephone(ANDROID);
await N.p.goto(lien.replace(/^https?:\/\/[^/]+/, BASE), { waitUntil: "domcontentloaded" });
// (B2) la figurine de Léa s'affiche vraiment chez Nina, qui n'a pas encore de compte
ok(await attendre(async () => N.p.locator("img.po-hote").first().evaluate((i) => i.complete && i.naturalWidth > 0)), "la figurine de Léa s'affiche sur le portail (sans compte)");
await N.p.locator("[data-passer]").click();
await visible(N.p, "button", "Crée ton Mini-moi").click();
ok(await attendre(async () => N.p.url().includes(`/univers/figurine?invite=${table}`)), `« Crée ton Mini-moi » : tout droit au selfie, l'invitation dans l'adresse (${N.p.url().replace(BASE, "")})`);
await N.p.screenshot({ path: `${D}/invitation-nouveau-venu-1-selfie.png` });
// (B5) son prénom, que Léa a mis sur l'invitation, est déjà écrit
await N.p.waitForSelector(".nf-selfie", { timeout: 60000 });
ok((await N.p.locator('.nf-selfie input[name="prenom"]').inputValue()) === "Nina", "son prénom est déjà écrit (celui de l'invitation)");
await inscrire(N.p, "Nina");
const nina = await idDe(N.ctx);
ok(Boolean(nina) && nina !== lea, "Nina a son propre compte");
ok((await N.p.locator("[data-suite=place]").count()) === 1 && (await N.p.locator(".nf-validee").innerText()).includes("Ton ami t’a gardé une place"), "« Ton ami t’a gardé une place. Va t’asseoir ! »");
await N.p.locator("[data-suite=place]").click();
ok(await attendre(async () => (await proches(nina)).includes(lea) && (await proches(lea)).includes(nina), 30000), "Léa et Nina sont proches, toutes les deux");
await passerLesAccueils(N.p);
ok(await attendre(async () => Number(await N.p.locator("#o-groupes [data-bande-amis]").getAttribute("data-bande-amis")) >= 2, 30000), "Nina est assise à la table de Léa");
await N.p.screenshot({ path: `${D}/invitation-nouveau-venu-2-a-table.png` });

// ═══ LA PREMIÈRE INTERACTION ═══
console.log("· Nina s'assoit sur la photo de Léa");
await N.p.goto(`${BASE}/collection#figurines`, { waitUntil: "domcontentloaded" });
await passerLesAccueils(N.p);
ok(await attendre(async () => (await N.p.locator("body").innerText()).includes("Ce café a un sacré style")), "Nina voit la photo de Léa dans Figurines");
await N.p.locator("[data-repondre]").filter({ visible: true }).first().click();
await visible(N.p, "button", "J'écris").click();
await N.p.locator("textarea:visible").first().fill("Je valide à fond");
await N.p.locator("button").filter({ hasText: /^\s*M'asseoir\s*$/, visible: true }).first().click();
ok(await attendre(async () => (await N.p.locator("body").innerText()).includes("Je valide à fond")), "sa phrase est assise à côté de celle de Léa");
await L.p.reload({ waitUntil: "domcontentloaded" });
await passerLesAccueils(L.p);
ok(await attendre(async () => /\+\s*Nina/.test(await L.p.locator("body").innerText())), "Léa voit « + Nina » sur sa photo");
await L.p.screenshot({ path: `${D}/invitation-nouveau-venu-3-lea.png` });

// (📸 l'audit du 18 décembre 2026, B12 : Léa le voit dans Activité ; Nina aussi quand Léa lui répond)
console.log("· Activité : le commentaire de Nina, puis la réponse de Léa");
await L.p.goto(`${BASE}/univers/activite`, { waitUntil: "domcontentloaded" });
const ligneL = L.p.locator('[data-ligne-activite^="photo:"]').first();
ok(await attendre(async () => /Nina[\s\S]*a commenté ta photo[\s\S]*Je valide à fond/.test(await ligneL.innerText())), "Activité de Léa : « Nina a commenté ta photo », sa phrase");
const idPhoto = ((await ligneL.getAttribute("href")) ?? "").match(/photo=([a-z0-9]{12})/)?.[1] ?? "";
await ligneL.click();
ok(await attendre(async () => L.p.url().includes("/collection") && (await L.p.locator(`[data-photo="${idPhoto}"]`).isVisible())), "un toucher ouvre Figurines sur sa photo");
const coms = await (await fetch(`${STOCK}/photos-commentees/${idPhoto}-commentaires.json`)).json().catch(() => ({}));
const deNina = (coms.c ?? []).find((c) => c.h === nina);
const rep = await L.p.evaluate(async ({ id, a }) => (await fetch("/api/direct/photo-commentee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "repondre", id, a, texte: "Merci, viens le goûter !", ton: null, ia: false }) })).status, { id: idPhoto, a: deNina?.id });
ok(rep === 200, `Léa répond à Nina (${rep})`);
await N.p.goto(`${BASE}/univers/activite`, { waitUntil: "domcontentloaded" });
ok(await attendre(async () => /Léa[\s\S]*t’a répondu sous la photo[\s\S]*Merci, viens le goûter/.test(await N.p.locator('[data-ligne-activite^="photo:"]').first().innerText())), "Activité de Nina : « Léa t’a répondu sous la photo », sa réponse");
await N.p.screenshot({ path: `${D}/invitation-nouveau-venu-4-activite.png` });

// (📰 lot F3 : la réponse de Léa est un nouveau message pour Nina ; la discussion se lit comme une messagerie)
console.log("· 📰 Nina voit le nouveau message et lit la discussion");
await N.p.goto(`${BASE}/collection#figurines`, { waitUntil: "domcontentloaded" });
await passerLesAccueils(N.p);
const carteN = N.p.locator(`[data-photo="${idPhoto}"]`).first();
ok(await attendre(async () => (await carteN.locator("[data-nouveaux]").count()) === 1 && /1 nouveau/.test(await carteN.locator("[data-nouveaux]").innerText())), "la carte de Léa : « 1 nouveau » en rose");
ok(await attendre(async () => (await N.p.locator("[data-bandeau-nouveaux]").count()) === 1), "le bandeau rose en haut du fil");
await carteN.locator("[data-discussion]").click();
const msgs = N.p.locator("[data-messagerie]").filter({ visible: true }).first();
ok(await attendre(async () => /Je valide à fond[\s\S]*Nouveau[\s\S]*Merci, viens le goûter/i.test(await msgs.innerText())), "la discussion dans l'ordre, « Nouveau » avant la réponse de Léa");
ok((await msgs.locator(".pcm-msg.moi").filter({ hasText: "Je valide à fond" }).count()) === 1 && (await msgs.locator(".pcm-msg.lui").filter({ hasText: "Merci, viens le goûter" }).count()) === 1, "ma bulle à droite, celle de Léa à gauche");
ok((await msgs.locator("[data-repondre-message]").count()) >= 1, "« ↩︎ Répondre » sous le message de Léa");
await N.p.waitForTimeout(700);
await N.p.screenshot({ path: `${D}/invitation-nouveau-venu-5-discussion.png` });
await N.p.reload({ waitUntil: "domcontentloaded" });
await passerLesAccueils(N.p);
ok(await attendre(async () => (await N.p.locator(`[data-photo="${idPhoto}"]`).count()) > 0), "le fil revient");
ok((await N.p.locator(`[data-photo="${idPhoto}"] [data-nouveaux]`).count()) === 0 && (await N.p.locator("[data-bandeau-nouveaux]").count()) === 0, "lu : plus de rose");


// ═══ ZOÉ, INSCRITE MAIS PAS PROCHE DE LÉA ═══
console.log("· Zoé (pas proche de Léa) ne voit ni ne touche sa photo");
const Z = await telephone(IPHONE);
await Z.p.goto(`${BASE}/univers/figurine`, { waitUntil: "domcontentloaded" });
await inscrire(Z.p, "Zoé");
const zoe = await idDe(Z.ctx);
ok(Boolean(zoe) && zoe !== lea && zoe !== nina && !(await proches(zoe)).includes(lea), "Zoé a son compte, et n'est pas proche de Léa");
const filDe = (t) => t.p.evaluate(async () => (await fetch("/api/direct/photo-commentee", { cache: "no-store" })).json().catch(() => ({})));
const filZoe = JSON.stringify(await filDe(Z));
ok(!filZoe.includes(idPhoto) && !filZoe.includes("Ce café a un sacré style"), "Zoé ne voit pas la photo de Léa");
const poster = (t, corps) =>
  t.p.evaluate(async (c) => (await fetch("/api/direct/photo-commentee", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(c) })).status, corps);
const sCom = await poster(Z, { action: "commenter", id: idPhoto, texte: "Coucou", ton: null, ia: false });
ok(sCom === 404, `Zoé ne peut pas la commenter (${sCom})`);
const sRep = await poster(Z, { action: "repondre", id: idPhoto, a: deNina?.id, texte: "Moi aussi", ton: null, ia: false });
ok(sRep === 403 || sRep === 404, `ni répondre dessous (${sRep})`);
const sPlace = await poster(Z, { action: "garder-place", id: idPhoto, cle: "zoe" });
ok(sPlace === 403 || sPlace === 404, `ni y garder une place (${sPlace})`);
const comsApres = await (await fetch(`${STOCK}/photos-commentees/${idPhoto}-commentaires.json`)).json().catch(() => ({}));
ok(!(comsApres.c ?? []).some((c) => c.h === zoe), "rien de Zoé n'a été écrit sous la photo");
const V = await telephone(ANDROID);
await V.p.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
const sSans = await V.p.evaluate(async () => (await fetch("/api/direct/photo-commentee", { cache: "no-store" })).status);
ok(sSans === 403, `sans compte, le fil des photos ne s'ouvre pas (${sSans})`);
const filLea = await filDe(L);
const sienne = (filLea.photos ?? []).find((x) => x.id === idPhoto);
ok(Boolean(sienne) && /[?&]token=/.test(JSON.stringify(sienne)), "chez Léa, sa photo n'est donnée qu'en adresse signée");

ok(L.erreurs.length === 0 && N.erreurs.length === 0 && Z.erreurs.length === 0, `aucune erreur dans les pages${[...L.erreurs, ...N.erreurs, ...Z.erreurs].length ? ` (${[...L.erreurs, ...N.erreurs, ...Z.erreurs].join(" | ")})` : ""}`);
await b.close();
arreter();
console.log(echecs ? `\n${echecs} échec(s)` : "\nl'invitation d'un nouveau venu tient ✓");
process.exit(echecs ? 1 : 0);
