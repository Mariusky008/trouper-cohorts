// ⭐ CLIKME PRO — L'OPTION AVIS (`src/lib/direct/serie-pro-avis.ts`), contre le faux Supabase (et ses faux moteurs et son
// faux Stripe : rien ne part, rien ne coûte).
//
// La route, chez Kilian : le pack payé (9,90 € pour 30 clients, compté une seule fois par commande) ; l'invitation (la photo, deux
// Mini-moi, le procès, trois phrases sans fait inventé, leurs voix, la vidéo gardée et son lien) ; le client (son selfie →
// son Mini-moi et UN rush clin d'œil, sa note et ses mots, les compliments sur SES mots, sa vidéo, ses coordonnées et son
// accord aux cadeaux à part) ; un client en silhouette ; pack vide, la silhouette (rien ne part) ;
// « Mes avis » ; la vidéo-message (seulement à ceux qui ont dit oui), sa page et « Ne plus rien recevoir » ; tout effacer ;
// le parrainage (un pro venu par son lien lance sa série : 3 personnages offerts, une seule fois).
// Puis l'écran : la page du client (sans selfie, quatre étoiles, sa vidéo montée dans le téléphone) et « Mes avis » du pro.
import { BASE, D, F, lancer } from "./commun.mjs";

const R = `${BASE}/api/site-internet/pro/serie`;
const C = `${BASE}/api/serie-pro/avis`;
const FAUX = F.replace("/rest/v1", "");
const echec = (m) => {
  console.error(`❌ ${m}`);
  process.exit(1);
};
const vrai = (c, m) => (c ? console.log(`✅ ${m}`) : echec(m));
const ID_K = "eeeeeeee-0000-4000-8000-000000000005";
const K = "chez-kilian-dax";
await fetch(`${F}/human_vitrine_sites`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify([{ id: ID_K, slug: K, channel: "letter", business_name: "Chez Kilian", city: "Dax", activite: "Boulangerie", address: "", pro_token: "jeton-test", published: true, diagnostic: {}, metadata: { serie_pro: true }, gallery_photos: [], services: [], assistant_kb: {} }]),
});
const pro = async (slug, action, plus = {}, token = "jeton-test") => {
  const r = await fetch(R, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, token, action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const client = async (jeton, action, plus = {}, moi = null) => {
  const r = await fetch(C, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action, ...(moi ? { id: moi.id, cle: moi.cle } : {}), ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const ia = async () => (await (await fetch(`${FAUX}/__ia`)).json()).filter((x) => typeof x === "string");
const deposerVers = async (d, octets, type) => {
  const f = new FormData();
  f.append("", new Blob([octets], { type }), "x");
  return (await fetch(`${FAUX}/storage/v1/object/upload/sign/${d.seau}/${d.chemin}?token=${d.jeton}`, { method: "PUT", body: f })).ok;
};
const sharp = (await import("sharp")).default;
const SELFIE = `data:image/jpeg;base64,${(await sharp({ create: { width: 300, height: 400, channels: 3, background: { r: 210, g: 170, b: 140 } } }).jpeg().toBuffer()).toString("base64")}`;
const PHOTO = `data:image/jpeg;base64,${(await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 200, g: 140, b: 60 } } }).jpeg().toBuffer()).toString("base64")}`;
const role = (s, r) => s.personnages.find((p) => p.role === r);
const coeurPret = (s) => ["patron", "ange", "demon"].every((r) => role(s, r)?.fabrication === "pret");
async function avancerJusqua(slug, fini, token = "jeton-test") {
  let s;
  for (let i = 0; i < 40; i++) {
    s = (await pro(slug, "avancer", {}, token)).serie;
    if (fini(s)) return s;
  }
  echec(`la fabrique n'a pas fini : ${JSON.stringify(s?.personnages.map((p) => [p.role, p.fabrication, p.erreur ?? ""]))}`);
}
async function serieLancee(slug, token = "jeton-test") {
  const s = (await pro(slug, "etat", {}, token)).serie;
  await pro(slug, "selfie", { id: role(s, "patron").id, selfie: SELFIE, accord: true }, token);
  await avancerJusqua(slug, coeurPret, token);
  return (await pro(slug, "lancer", {}, token)).serie;
}
const cheminSerie = `${FAUX}/storage/v1/object/figurines-clients/serie-pro/${ID_K}/serie.json`;

// ─── la série de Kilian ───
await pro(K, "commencer", { nom: "Chez Kilian", metier: "Boulangerie" });
let s = await serieLancee(K);
vrai(Boolean(s.lancee), "la série de Kilian est lancée");
const [pat, dem] = [role(s, "patron").id, role(s, "demon").id];

// ─── l'option ───
let r = await pro(K, "avis");
vrai(r.statut === 200 && r.option.active === false && r.option.prix === 990 && r.avis.length === 0 && !r.invitation, "⭐ l'option n'est pas active ; 9,90 €");
vrai((await pro(K, "avis-invitation", { qui: [pat], scenario: "verdict", photo: PHOTO })).statut === 402, "⭐ sans l'option : pas d'invitation");
r = await pro(K, "avis-acheter");
vrai(r.statut === 200 && r.url.includes("/serie-pro/paye?commande=") && !r.url.includes("jeton-test") && (await ia()).includes("STRIPE 1188 serie-pro-avis"), "💳 la page de paiement : 9,90 €, son lien privé ne part pas chez Stripe");
vrai((await (await fetch(r.url)).text()).includes("Ton pack avis est là"), "💳 au retour : payé, vérifié chez Stripe");
await fetch(r.url);
r = await pro(K, "avis");
vrai(r.option.active && r.option.miniMoiRestants === 30 && r.option.parPack === 30, "💳 un pack : 30 Mini-moi de clients, comptés une seule fois");

// ─── l'invitation ───
vrai((await pro(K, "avis-invitation", { qui: [pat, dem], scenario: "proces" })).statut === 400, "🎬 sans photo (ni photo de la semaine) : refusée");
vrai((await pro(K, "avis-invitation", { qui: [], scenario: "proces", photo: PHOTO })).statut === 400, "🎬 il faut au moins un Mini-moi");
r = await pro(K, "avis-invitation", { qui: [pat, dem, role(s, "ange").id], scenario: "proces", photo: PHOTO });
vrai(r.statut === 400, "🎬 trois Mini-moi : refusé (deux au plus)");
r = await pro(K, "avis-invitation", { qui: [pat, dem], scenario: "proces", photo: PHOTO });
vrai(r.statut === 200 && r.invitation.photoUrl && r.invitation.scenarioNom === "Le procès" && r.invitation.qui.join() === `${pat},${dem}`, "🎬 la photo, Kilian et son Démon, le procès");
r = await pro(K, "avis-proposer");
const consigneInv = (await ia()).filter((x) => x.startsWith("GTEXTE")).pop();
vrai(r.invitation.propositions.length === 3 && consigneInv.includes("Le procès") && consigneInv.includes("N'ajoute AUCUN fait") && consigneInv.includes("Jamais « laisse 5 étoiles »"), "✨ trois phrases, sans fait inventé, son avis libre");
r = await pro(K, "avis-texte", { k: 2 });
vrai(r.invitation.repliques.length === 2 && r.invitation.repliques[1].texte.includes("Faire mon Mini-moi (3)"), "✨ il choisit la troisième");
r = await pro(K, "avis-texte", { lignes: [{ qui: pat, texte: "Viens t'asseoir, toi !" }, { qui: "zzzzzzzz", texte: "intrus" }] });
vrai(r.invitation.repliques.length === 1 && r.invitation.repliques[0].qui === pat, "✎ il écrit lui-même (un inconnu est ignoré)");
await pro(K, "avis-texte", { k: 0 });
const voixAvant = (await ia()).filter((x) => x.startsWith("GVOIX")).length;
r = await pro(K, "avis-voix");
vrai(r.invitation.repliques.every((x) => x.son) && (await ia()).filter((x) => x.startsWith("GVOIX")).length === voixAvant + 2, "🔊 leurs voix");
let d = await pro(K, "avis-depot", { type: "video/webm" });
vrai(d.statut === 200 && (await deposerVers(d, Buffer.alloc(20_000, 1), "video/webm")), "l'invitation montée part du téléphone");
vrai((await pro(K, "avis-garder", { fichier: "invitation-zzz.webm" })).statut === 400, "une vidéo qui n'est pas arrivée : refusée");
r = await pro(K, "avis-garder", { fichier: d.fichier });
const J = r.invitation?.lien;
vrai(r.statut === 200 && r.invitation.video && /^[\w-]{16,64}$/.test(J ?? ""), "✓ gardée, avec son lien");

// ─── le client ───
vrai((await client("x".repeat(30), "etat")).statut === 404, "un faux lien : rien");
r = await client(J, "etat");
vrai(r.statut === 200 && r.scene.commerce === "Chez Kilian" && r.scene.persos.length === 2 && r.scene.miniMoi && r.scene.invitation.video && !r.avis && !JSON.stringify(r).includes("jeton-test"), "🤳 le lien ouvre la scène (sans compte, rien de privé)");
const imagesAvant = (await ia()).filter((x) => x.startsWith("GIMAGE")).length;
r = await client(J, "entrer", { selfie: SELFIE, prenom: "Fabiano" });
const fab = { id: r.id, cle: r.cle };
vrai(r.statut === 200 && fab.id && fab.cle && r.avis.mini === "fabrique" && r.avis.image && r.avis.prenom === "Fabiano", "🤳 son selfie : son Mini-moi, son rush en route");
let consignes = await ia();
vrai(consignes.filter((x) => x.startsWith("GIMAGE")).length === imagesAvant + 1 && consignes.filter((x) => x.startsWith("OMNI")).pop().includes("wink") && consignes.filter((x) => x.startsWith("OMNI")).pop().includes("360p"), "😉 UNE image et UN rush clin d'œil (360p)");
for (let i = 0; i < 20 && r.avis?.mini === "fabrique"; i++) r = await client(J, "suivre", {}, fab);
vrai(r.avis.mini === "pret" && r.avis.clin?.video, "😉 son rush est prêt");
vrai((await client(J, "suivre", {}, { id: fab.id, cle: "x".repeat(32) })).statut === 404, "une mauvaise clé : rien");
vrai((await client(J, "avis", { note: 0 }, fab)).statut === 400, "⭐ sans étoiles : non");
r = await client(J, "avis", { note: 5, texte: "Je recommande le burger maison, une tuerie", accord: true }, fab);
const consigneCompl = (await ia()).filter((x) => x.startsWith("GTEXTE")).pop();
vrai(r.statut === 200 && r.avis.note === 5 && r.avis.compliments.length === 2 && r.avis.compliments.every((x) => x.son) && r.avis.compliments[0].texte.includes("burger maison"), "💛 les compliments, sur SES mots, avec leurs voix");
vrai(consigneCompl.includes("Jamais un mot sur son physique") && consigneCompl.includes("N'invente AUCUN fait"), "💛 jamais son physique, aucun fait inventé");
d = await client(J, "depot", { type: "video/webm" }, fab);
vrai(d.statut === 200 && (await deposerVers(d, Buffer.alloc(20_000, 2), "video/webm")), "sa vidéo part de son téléphone");
r = await client(J, "garder", { fichier: d.fichier }, fab);
vrai(r.avis.video, "🎬 sa vidéo est gardée");
vrai((await client(J, "entrer", { selfie: SELFIE }, fab)).statut === 400, "sa vidéo faite : plus de selfie");
vrai((await client(J, "contact", { email: "pas-un-mail", tel: "12" }, fab)).statut === 400, "🎁 des coordonnées fausses : non");
r = await client(J, "contact", { email: "fabiano@essai.invalid", tel: "06 12 34 56 78", cadeaux: true }, fab);
vrai(r.avis.contact.tel === "33612345678" && r.avis.contact.cadeaux, "🎁 son e-mail, son téléphone (pour WhatsApp), son oui aux cadeaux");
// Sarah, sans selfie
r = await client(J, "entrer", { prenom: "Sarah" });
const sarah = { id: r.id, cle: r.cle };
vrai(r.avis.mini === "silhouette" && !r.avis.image, "👤 Sarah, sans selfie : en silhouette");
r = await client(J, "avis", { note: 3, texte: "Un peu d'attente", accord: true }, sarah);
vrai(r.avis.note === 3 && r.avis.compliments.length >= 1, "👤 son avis (3 étoiles) a ses compliments aussi");
r = await client(J, "contact", { email: "sarah@essai.invalid", cadeaux: false }, sarah);
vrai(r.avis.contact.cadeaux === false, "👤 Sarah ne veut pas de cadeaux (sa vidéo, oui)");
vrai((await pro(K, "avis")).option.miniMoiRestants === 29, "🧮 Fabiano a pris un Mini-moi du pack (29 restants)");
// le pack vide
const brut = await (await fetch(cheminSerie)).json();
await fetch(cheminSerie, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...brut, avis: { ...brut.avis, restants: 0 } }) });
const imagesQuota = (await ia()).filter((x) => x.startsWith("GIMAGE")).length;
r = await client(J, "entrer", { selfie: SELFIE, prenom: "Tom" });
const tom = { id: r.id, cle: r.cle };
vrai(r.avis.mini === "silhouette" && !r.scene.miniMoi && (await ia()).filter((x) => x.startsWith("GIMAGE")).length === imagesQuota, "🧮 le pack est vide : Tom s'assoit en silhouette (rien ne part)");
r = await client(J, "retirer", {}, tom);
vrai(r.retire && !r.avis, "🗑️ Tom efface tout");

// ─── Mes avis ───
r = await pro(K, "avis");
const fabPro = r.avis.find((x) => x.id === fab.id);
vrai(r.avis.length === 2 && fabPro?.contact?.cadeaux && fabPro.video && !("cle" in fabPro) && r.avis.find((x) => x.id === sarah.id)?.note === 3, "⭐ Mes avis : les deux (même le moins bon), sans leurs clés");

// ─── la vidéo-message ───
vrai((await pro(K, "avis-message", { clients: [fab.id, sarah.id], cadeau: "promo", promo: "" })).statut === 400, "💌 une promo sans mots : non");
vrai((await pro(K, "avis-message", { clients: [sarah.id], cadeau: "promo", promo: "un café offert" })).statut === 400, "💌 Sarah n'a pas dit oui aux cadeaux : personne");
r = await pro(K, "avis-message", { clients: [fab.id, sarah.id], cadeau: "promo", promo: "un café offert" });
const m = r.message;
vrai(r.statut === 200 && m.pour.length === 1 && m.pour[0].prenom === "Fabiano" && m.repliques[0].son && m.repliques[0].texte.includes("un café offert"), "💌 pour Fabiano seul ; sa promo, dite par Kilian");
d = await pro(K, "avis-message-depot", { id: m.id, type: "video/webm" });
await deposerVers(d, Buffer.alloc(20_000, 3), "video/webm");
r = await pro(K, "avis-message-garder", { id: m.id, fichier: d.fichier });
const lienMsg = r.message.pour[0].lien;
vrai(/^\/serie-pro\/message\/[\w-]{16,64}$/.test(lienMsg ?? "") && r.message.pour[0].tel === "33612345678", "💌 son lien, et son numéro pour WhatsApp");
const pageMsg = await (await fetch(`${BASE}${lienMsg}`)).text();
vrai(pageMsg.includes("Fabiano, un message pour toi") && pageMsg.includes("un café offert") && pageMsg.includes("data-stop"), "💌 sa page : son prénom, la vidéo, sa promo, « Ne plus rien recevoir »");
vrai((await pro(K, "avis")).avis.find((x) => x.id === fab.id).envois.length === 1, "💌 noté chez lui : un envoi");
vrai((await client("", "stop", { message: lienMsg.split("/").pop() })).statut === 200, "🛑 il ne veut plus rien recevoir");
vrai((await pro(K, "avis-message", { clients: [fab.id], cadeau: "video" })).statut === 400, "🛑 plus de vidéo-message pour lui");

// ─── 🤝 le parrainage ───
r = await (await fetch(`${BASE}/api/serie-pro/creer`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nom: "Fleurs de Lou", metier: "Fleuriste", ville: "Dax", parrain: K }) })).json();
vrai(r.slug && r.token, "🤝 un pro arrive par le lien de Kilian");
const [F2, T2] = [r.slug, r.token];
vrai((await pro(F2, "etat", {}, T2)).serie.parrain === K, "🤝 son parrain est noté");
await serieLancee(F2, T2);
s = (await pro(K, "etat")).serie;
vrai(s.offerts === 3 && s.filleuls.length === 1, "🤝 il lance sa série : 3 Mini-moi offerts à Kilian");
await pro(F2, "lancer", {}, T2);
vrai((await pro(K, "etat")).serie.offerts === 3, "🤝 une seule fois");
for (const nom of ["Élodie", "Aurélia", "Sami", "Rose"]) vrai((await pro(K, "ajouter", { role: "employe", nom, reel: false })).statut === 200, `🤝 ${nom} entre sans payer`);
vrai((await pro(K, "ajouter", { role: "employe", nom: "Max", reel: false })).statut === 402, "🤝 5 compris + 3 offerts : le 9e se paie");

// ─── l'écran : le client ───
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon|404|media/i.test(x.text()) && erreurs.push(x.text()));
await p.goto(`${BASE}/serie-pro/avis/${J}`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-faire-mon-mini-moi]", { timeout: 20_000 });
vrai((await p.innerText("body")).includes("Chez Kilian te garde une place") && !(await p.innerText("body")).toLowerCase().includes("figurine"), "📱 l'invitation : « Chez Kilian te garde une place » (et jamais « figurine »)");
await p.screenshot({ path: `${D}/avis-1-invitation.png` });
await p.click("[data-faire-mon-mini-moi]");
await p.waitForSelector("[data-plus-de-mini-moi]");
vrai(true, "📱 plus de Mini-moi dans le pack : il le voit");
await p.fill("[data-prenom-client]", "Inès");
await p.click("[data-s-asseoir]");
await p.waitForSelector("[data-etoile='4']");
await p.click("[data-etoile='4']");
await p.fill("[data-texte-client]", "Le pain est top");
await p.screenshot({ path: `${D}/avis-2-etoiles.png` });
await p.click("[data-valider-avis]");
await p.waitForSelector("[data-montage-client]", { timeout: 20_000 });
await p.waitForSelector("[data-recevoir]", { timeout: 60_000 });
vrai(await p.isVisible("[data-video-client]"), "📱 sa vidéo est montée dans le téléphone, et gardée");
await p.screenshot({ path: `${D}/avis-3-fin.png` });
await p.fill("[data-tel-client]", "0611223344");
await p.click("[data-cadeaux-client]");
vrai((await p.textContent("[data-recevoir]")).includes("Recevoir ma vidéo et les cadeaux de Chez Kilian"), "📱 « Recevoir ma vidéo et les cadeaux de Chez Kilian »");
await p.click("[data-recevoir]");
await p.waitForSelector("[data-contact-ok]");
const largeur = await p.evaluate(() => document.documentElement.scrollWidth);
vrai(largeur <= 390, `rien ne déborde (${largeur} px)`);
await p.reload({ waitUntil: "networkidle" });
await p.waitForSelector("[data-video-client]", { timeout: 20_000 });
vrai(true, "📱 rouvert sur ce téléphone : il retrouve sa vidéo");

// ─── l'écran : le pro ───
await p.goto(`${BASE}/autour-de-moi/assistante?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-ma-serie]", { timeout: 20_000 });
await p.click("[data-ma-serie]");
await p.waitForSelector("[data-carte-avis]", { timeout: 20_000 });
await p.click("[data-carte-avis]");
await p.waitForSelector("[data-option-avis='active']", { timeout: 20_000 });
await p.waitForSelector("[data-qr-avis], [data-qr-comptoir]");
vrai(await p.isVisible("[data-diffuser-avis]"), "⭐ son invitation, à diffuser (story + lien, WhatsApp, QR)");
vrai(await p.isVisible("[data-activer-avis]"), "⭐ pack vide : « Reprendre un pack »");
await p.screenshot({ path: `${D}/avis-4-pro.png` });
await p.click("[data-mes-avis]");
await p.waitForSelector(`[data-avis-client='${fab.id}']`);
vrai((await p.locator("[data-avis-client]").count()) === 3 && (await p.locator("[data-choisir-client]").count()) === 1, "⭐ Mes avis : trois, une seule case (Inès ; Fabiano ne veut plus rien, Sarah pas de cadeaux)");
await p.screenshot({ path: `${D}/avis-5-mes-avis.png` });

// ─── 🎁 l'admin lui offre cinq Mini-moi de clients (essayer sans payer) ; personne d'autre ne le peut ───
const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await fetch(`${F}/admins`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ user_id: ADMIN }]) });
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@essai.invalid", app_metadata: {}, user_metadata: {} } };
const sans = await (await fetch(`${BASE}/admin/humain/serie-pro`)).text();
vrai(!sans.includes("data-offrir"), "🎁 sans être admin : pas de bouton");
const cAdmin = await b.newContext({ viewport: { width: 1100, height: 800 } });
await cAdmin.addCookies([{ name: "sb-127-auth-token", value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`, url: BASE }]);
const pa = await cAdmin.newPage();
await pa.goto(`${BASE}/admin/humain/serie-pro`, { waitUntil: "networkidle" });
const avantCadeau = (await pro(K, "avis")).option.miniMoiRestants;
await pa.click(`[data-serie="${K}"] [data-offrir]`);
await pa.waitForSelector(`[data-serie="${K}"] [data-clients="${avantCadeau + 5}"]`, { timeout: 20_000 });
await pa.screenshot({ path: `${D}/avis-6-admin.png` });
vrai((await pro(K, "avis")).option.miniMoiRestants === avantCadeau + 5, "🎁 l'admin offre cinq Mini-moi de clients à Kilian");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("⭐ L'option avis : tout est bon.");
