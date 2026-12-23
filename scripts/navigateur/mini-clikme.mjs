// 🎭 LE PETIT CLIKME, LOT MC1 (`docs/univers/mini-clikme.md`), contre le faux Supabase et ses faux moteurs (rien ne coûte).
//
// L'écran, chez Kilian : le client choisit son rôle avant son selfie (une seule image, déjà en Démon), laisse son avis,
// garde son Mini-moi (prénom, ville, les cadeaux à part), répond à la question du figurant, et arrive dans son petit ClikMe :
// Jouer (ses six rôles, cinq fermés), Moi (ses souvenirs, le réglage du figurant). Puis la route : un deuxième avis ajoute un
// rôle au même carnet, le jeton n'est écrit nulle part, le pro ne voit rien du carnet, et « Tout effacer » efface vraiment.
import { BASE, D, F, lancer } from "./commun.mjs";

const FAUX = F.replace("/rest/v1", "");
const echec = (m) => {
  console.error(`❌ ÉCHEC ${m}`);
  process.exit(1);
};
const vrai = (c, m) => (c ? console.log(`  ok ${m}`) : echec(m));
const K = "chez-kilian-dax";
const ID_K = "eeeeeeee-0000-4000-8000-000000000005";
const poster = async (chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const pro = (action, plus = {}) => poster("/api/site-internet/pro/serie", { slug: K, token: "jeton-test", action, ...plus });
const mini = (jeton, action, plus = {}) => poster("/api/mini", { jeton, action, ...plus });
const ia = async () => (await (await fetch(`${FAUX}/__ia`)).json()).filter((x) => typeof x === "string");
const sharp = (await import("sharp")).default;
const carton = async (l, h, r) => sharp({ create: { width: l, height: h, channels: 3, background: { r, g: 150, b: 110 } } }).jpeg().toBuffer();
const selfie = await carton(300, 400, 210);
const SELFIE = `data:image/jpeg;base64,${selfie.toString("base64")}`;
const PHOTO = `data:image/jpeg;base64,${(await carton(800, 600, 200)).toString("base64")}`;

// ─── Kilian : sa série, son pack, son invitation ───
await fetch(`${F}/human_vitrine_sites`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify([{ id: ID_K, slug: K, channel: "letter", business_name: "Chez Kilian", city: "Dax", activite: "Boulangerie", address: "", pro_token: "jeton-test", published: true, diagnostic: {}, metadata: { serie_pro: true }, gallery_photos: [], services: [], assistant_kb: {} }]),
});
await pro("commencer", { nom: "Chez Kilian", metier: "Boulangerie" });
let s = (await pro("etat")).serie;
const patron = s.personnages.find((p) => p.role === "patron").id;
await pro("selfie", { id: patron, selfie: SELFIE, accord: true });
for (let i = 0; i < 40; i++) {
  s = (await pro("avancer")).serie;
  if (["patron", "ange", "demon"].every((r) => s.personnages.find((p) => p.role === r)?.fabrication === "pret")) break;
}
await pro("lancer");
await fetch((await pro("avis-acheter")).url);
await pro("avis-invitation", { qui: [patron], scenario: "verdict", photo: PHOTO });
await pro("avis-proposer");
await pro("avis-voix");
let d = await pro("avis-depot", { type: "video/webm" });
const f = new FormData();
f.append("", new Blob([Buffer.alloc(20_000, 1)], { type: "video/webm" }), "x");
await fetch(`${FAUX}/storage/v1/object/upload/sign/${d.seau}/${d.chemin}?token=${d.jeton}`, { method: "PUT", body: f });
const J = (await pro("avis-garder", { fichier: d.fichier })).invitation?.lien;
vrai(/^[\w-]{16,64}$/.test(J ?? ""), "l'invitation de Kilian est prête");

// ─── l'écran ───
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon|404|media/i.test(x.text()) && erreurs.push(x.text()));
const sansDeborder = async (ou) => {
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  vrai(l <= 390, `${ou} : rien ne déborde (${l} px)`);
  const t = (await p.textContent("body")).toLowerCase();
  vrai(!t.includes("figurine") && !t.includes("exemple"), `${ou} : ni « figurine » ni « exemple »`);
};
// (l'image n'a plus de bords vides : son haut, c'est sa tête)
const bulleSurSaTete = async (ou) => {
  await p.waitForFunction(() => {
    const img = document.querySelector(".pm-pop");
    if (!img?.complete || !img.naturalWidth) return false;
    const t = document.createElement("canvas");
    t.width = img.naturalWidth;
    t.height = 3;
    const x = t.getContext("2d");
    try {
      x.drawImage(img, 0, 0);
      return x.getImageData(0, 0, t.width, 3).data.some((v, i) => i % 4 === 3 && v > 24);
    } catch {
      return true;
    }
  }, null, { timeout: 10_000 });
  const ecart = await p.evaluate(() => Math.round(document.querySelector(".pm-pop").getBoundingClientRect().top - document.querySelector("[data-bulle]").getBoundingClientRect().bottom));
  vrai(ecart >= 0 && ecart <= 24, `${ou} la bulle est juste au-dessus de sa tête (${ecart} px)`);
};
await p.goto(`${BASE}/serie-pro/avis/${J}`, { waitUntil: "networkidle" });
await p.click("[data-faire-mon-mini-moi]");
await p.waitForSelector("[data-role-mini]");
vrai((await p.locator("[data-role-mini]").count()) === 6, "(2) six rôles, avant le selfie");
await p.click("[data-role-mini=demon]");
await sansDeborder("(2) son rôle");
await p.screenshot({ path: `${D}/mini-1-role.png` });
await p.click("[data-mettre-ma-tete]");
await p.waitForSelector("[data-costume=demon]");
await p.fill("[data-prenom-client]", "Fabiano");
const avant = (await ia()).filter((x) => x.startsWith("GIMAGE")).length;
await p.setInputFiles("input[type=file]", { name: "moi.jpg", mimeType: "image/jpeg", buffer: selfie });
await p.waitForTimeout(500);
await p.screenshot({ path: `${D}/mini-2-selfie.png` });
await p.check("[data-accord-client]");
await p.click("[data-creer-mini-moi]");
await p.waitForSelector("[data-etoile='4']", { timeout: 30_000 });
const images = (await ia()).filter((x) => x.startsWith("GIMAGE"));
vrai(images.length === avant + 1 && images.at(-1).includes("a small DEVIL"), "(3) son selfie : UNE image, déjà en Démon");
await p.click("[data-etoile='4']");
await p.fill("[data-texte-client]", "Le croissant est une tuerie");
await p.click("[data-valider-avis]");
await p.waitForSelector("[data-garder-mon-mini-moi]", { timeout: 90_000 });
vrai(!(await p.locator("[data-recevoir]").count()), "(5) sa vidéo est montée ; un seul bouton : garder son Mini-moi");
await p.screenshot({ path: `${D}/mini-3-fin.png` });
await p.click("[data-garder-mon-mini-moi]");
await p.waitForSelector("[data-garder-ville]");
vrai((await p.inputValue("[data-garder-prenom]")) === "Fabiano" && !(await p.locator("[data-garder-tel]").count()), "(6) son prénom est déjà là ; le téléphone, seulement pour les cadeaux");
vrai(await p.isDisabled("[data-garder]"), "(6) sans ville : pas encore");
await p.fill("[data-garder-ville]", "Bordeaux");
await p.check("[data-garder-cadeaux]");
vrai(await p.isDisabled("[data-garder]"), "(6) les cadeaux demandent son téléphone");
await p.fill("[data-garder-tel]", "12");
await p.click("[data-garder]");
await p.waitForSelector("[role=alert]");
await p.fill("[data-garder-tel]", "06 12 34 56 78");
await sansDeborder("(6) garder");
await p.screenshot({ path: `${D}/mini-4-garder.png`, fullPage: true });
await p.click("[data-garder]");
await p.waitForSelector("[data-figurant=oui]", { timeout: 20_000 });
vrai((await p.textContent("h1")).includes("d’autres commerçants de Bordeaux"), "(6 bis) la question du figurant, dans SA ville (Bordeaux, pas Dax)");
await bulleSurSaTete("(6 bis)");
await sansDeborder("(6 bis) figurant");
await p.screenshot({ path: `${D}/mini-5-figurant.png` });
await p.click("[data-figurant=oui]");
await p.waitForURL(/\/m\/[\w-]{32}$/, { timeout: 20_000 });
await p.waitForSelector("[data-coffre]");
const jeton = p.url().split("/").pop();
vrai((await p.textContent("h1")) === "Salut Fabiano, qui joue ?" && (await p.textContent("[data-bulle]")) === "On va embêter qui ?", "(15) son petit ClikMe : « Salut Fabiano, qui joue ? », et son Démon parle");
vrai((await p.locator("[data-coffre]").count()) === 6 && (await p.locator("[data-coffre][data-ouvert]").count()) === 1, "(15) six rôles : le Démon est à lui, cinq cadenas");
await bulleSurSaTete("(15)");
await p.click("[data-coffre=heros]");
vrai((await p.textContent("[data-bulle]")) === "Sors-moi de là !", "(15) un rôle fermé : « Sors-moi de là ! »");
await p.screenshot({ path: `${D}/mini-6-jouer.png` });
await sansDeborder("(15) Jouer");
await p.click("[data-onglet-mini=moi]");
await p.waitForSelector("[data-souvenir]");
vrai((await p.textContent("[data-nb-souvenirs]")).trim() === "1 souvenir", "(44) son premier souvenir : son avis");
vrai((await p.getAttribute("[data-regle-figurant]", "aria-checked")) === "true" && (await p.textContent("[data-regle-figurant]")).includes("Bordeaux"), "(41) les commerçants de Bordeaux peuvent lui demander");
vrai((await p.textContent("body")).includes("Né chez Kilian, le "), "(44) « Né chez Kilian »");
await sansDeborder("(44) Moi");
await p.screenshot({ path: `${D}/mini-7-moi.png`, fullPage: true });
await p.click("[data-regle-figurant]");
await p.waitForSelector("[data-regle-figurant][aria-checked=false]");
vrai((await mini(jeton, "etat")).carnet.figurant === false, "(41) il change d'avis d'un geste");

// ─── les cadeaux : son numéro va au commerce seulement parce qu'il a coché ───
let avisPro = await pro("avis");
const fiche = avisPro.avis.find((x) => x.prenom === "Fabiano");
vrai(fiche.contact?.tel === "33612345678" && fiche.contact.cadeaux && fiche.garde === true, "🎁 Kilian a son numéro (case cochée)");
vrai(!("carnet" in fiche) && !JSON.stringify(avisPro).includes(jeton), "🔒 le pro ne voit ni son carnet ni son lien");

// ─── la route : un deuxième avis, en Ange, sur le même téléphone ───
const C = (action, plus = {}, moi = {}) => poster("/api/serie-pro/avis", { jeton: J, action, ...moi, ...plus });
let r = await C("entrer", { selfie: SELFIE, prenom: "Fabiano", role: "ange" });
const ange = { id: r.id, cle: r.cle };
vrai((await C("garder-mini", { ville: "Pau" }, ange)).statut === 409, "un Mini-moi pas encore prêt ne se garde pas");
for (let i = 0; i < 20 && r.avis?.mini === "fabrique"; i++) r = await C("suivre", {}, ange);
await C("avis", { note: 5, texte: "Encore meilleur", accord: true }, ange);
r = await C("garder-mini", { mini: jeton }, ange);
vrai(r.statut === 200 && r.mini === jeton, "un deuxième avis : le même petit ClikMe, le même lien");
let c = (await mini(jeton, "etat")).carnet;
vrai(c.roles.map((x) => x.cle).join() === "ange,demon" && c.role === "ange" && c.ville === "Bordeaux" && c.souvenirs.length === 2 && c.roles.every((x) => x.ratio > 0.2 && x.ratio < 3), "il a son Démon et son Ange ; sa ville n'a pas bougé");
r = await C("garder-mini", { mini: jeton }, ange);
vrai((await mini(jeton, "etat")).carnet.souvenirs.length === 2, "gardé deux fois : rien en double");
vrai((await mini(jeton, "role", { role: "demon" })).carnet.role === "demon" && (await mini(jeton, "role", { role: "heros" })).statut === 400, "il change de Mini-moi ; un rôle fermé reste fermé");
vrai((await mini("x".repeat(32), "etat")).statut === 404 && (await fetch(`${BASE}/m/dax`, { redirect: "manual" })).headers.get("location") === "/ville/dax", "un faux lien : rien ; l'ancienne adresse /m/<ville> mène toujours à la ville");

// ─── effacer depuis la page de l'avis : le carnet perd ce commerce-là, pas le reste ───
await C("retirer", {}, ange);
c = (await mini(jeton, "etat")).carnet;
vrai(c && c.roles.length === 2, "un avis effacé : son petit ClikMe, né de l'autre avis, reste");
// ─── tout effacer ───
await p.reload({ waitUntil: "networkidle" });
await p.click("[data-onglet-mini=moi]");
p.once("dialog", (x) => void x.accept());
await p.click("[data-effacer-mini]");
await p.getByText("Ce lien n’est plus valable.").waitFor({ timeout: 20_000 });
vrai((await mini(jeton, "etat")).statut === 404 && !(await pro("avis")).avis.some((x) => x.prenom === "Fabiano"), "🗑️ tout effacer : son lien, ses Mini-moi et ses avis sont partis");
vrai((await p.evaluate(() => localStorage.getItem("clikme-mini"))) === null, "🗑️ son téléphone aussi a oublié");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🎭 Le petit ClikMe, lot 1 : tout est bon.");
