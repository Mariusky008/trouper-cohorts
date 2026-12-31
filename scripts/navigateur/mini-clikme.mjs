// 🎭 LE PETIT CLIKME, LOT MC1 (`docs/univers/mini-clikme.md`), contre le faux Supabase et ses faux moteurs (rien ne coûte).
//
// L'écran, chez Kilian : le client choisit son rôle avant son selfie (une seule image, déjà en Démon), laisse son avis,
// garde son Mini-moi (prénom, ville, les cadeaux à part), répond à la question du figurant, et arrive dans son petit ClikMe :
// Jouer (ses six rôles, cinq fermés), Moi (ses souvenirs, le réglage du figurant). Puis la route : un deuxième avis ajoute un
// rôle au même carnet, le jeton n'est écrit nulle part, le pro ne voit rien du carnet, et « Tout effacer » efface vraiment.
import { createHash } from "node:crypto";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, SELFIE, ia, kilianPret, mini, poser, poster, pro, selfie, surScene, vrai, versCreer } from "./mini-commun.mjs";

const J = await kilianPret();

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
  const t = (await p.innerText("body")).toLowerCase();
  vrai(!t.includes("figurine") && !t.includes("exemple"), `${ou} : ni « figurine » ni « exemple »`);
};
// (l'image n'a plus de bords vides : son haut, c'est sa tête)
const bulleSurSaTete = async (ou) => {
  await p.waitForFunction(() => {
    const img = document.querySelector(".pm-pop,[data-au-bord]");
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
  const ecart = await p.evaluate(() => Math.round(document.querySelector(".pm-pop,[data-au-bord]").getBoundingClientRect().top - document.querySelector("[data-bulle]").getBoundingClientRect().bottom));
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
const avant = (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
await p.setInputFiles("input[type=file]", { name: "moi.jpg", mimeType: "image/jpeg", buffer: selfie });
await p.waitForTimeout(500);
await p.screenshot({ path: `${D}/mini-2-selfie.png` });
await p.check("[data-accord-client]");
await p.click("[data-creer-mini-moi]");
await p.waitForSelector("[data-etoile='4']", { timeout: 30_000 });
const images = (await ia()).filter((x) => /^G?IMAGE /.test(x));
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
await p.waitForSelector("[data-vers-messages]");
vrai((await p.textContent("[data-mot-places]")).trim() === "Tu as 3 places à offrir", "(7) il arrive sur ses trois places à offrir");
await p.click("[data-vers-messages]");
await p.waitForSelector("[data-banc]");
await versCreer(p);
await p.waitForSelector("[data-c-est-parti=photo]");
const jeton = p.url().split("/").pop();
vrai((await p.textContent(".pm-cr h1")) === "On crée quoi ?", "(15) son petit ClikMe : « On crée quoi ? »");
await sansDeborder("(15) Créer");
await surScene(p);
const rires = await p.locator(".pm-cr-six.quatre [data-coffre]").count();
vrai(rires === 4 && (await p.locator("[data-coffre]").count()) === 6 + rires + 1 && (await p.locator("[data-coffre=super]").count()) === 1 && (await p.locator("[data-coffre][data-ouvert]").count()) === 1 && (await p.locator(".pm-cr-six:not(.quatre,.super) .pm-cadenas").count()) === 5, "(15) six rôles : le Démon est à lui, cinq cadenas ; et les quatre pour rire et le Super Mini-moi, à part");
await p.click("[data-coffre=heros]");
await p.waitForSelector("[data-a-ouvrir=heros]");
vrai(true, "(15) un rôle fermé : on le voit, puis comment l'avoir");
await p.screenshot({ path: `${D}/mini-6-jouer.png` });
await sansDeborder("(15) le Héros, fermé");
await p.getByRole("button", { name: "Retour" }).click();
await p.getByRole("button", { name: "Retour" }).click();
await p.click("[data-onglet-mini=moi]");
await p.waitForSelector("[data-souvenir]");
vrai((await p.textContent("[data-nb-souvenirs]")).trim() === "1 souvenir", "(44) son premier souvenir : son avis");
vrai((await p.textContent("body")).includes("né chez Kilian le "), "(44) « Né chez Kilian »");
await sansDeborder("(44) Moi");
await p.screenshot({ path: `${D}/mini-7-moi.png`, fullPage: true });
await p.click("[data-mon-compte]");
vrai((await p.getAttribute("[data-regle-figurant]", "aria-checked")) === "true" && (await p.textContent("[data-regle-figurant]")).includes("Bordeaux"), "(41) les commerçants de Bordeaux peuvent lui demander");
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
// (un nouveau selfie pour le même rôle : le plus récent prend la place, et ses vieux rushes s'en vont)
const lien = createHash("sha256").update(`clikme-mini:${jeton}`).digest("hex");
const chezAnge = `${(await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_liens/${lien}.json`)).json()).id}/roles/ange`;
await poser(`${chezAnge}/parle/video.mp4`, Buffer.from("vieux"), "video/mp4");
const lireMini = async () => (await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${chezAnge}/mini.webp`)).arrayBuffer()).byteLength;
await poser(`${chezAnge}/mini.webp`, Buffer.from("vieux"), "image/webp");
await C("garder-mini", { mini: jeton }, ange);
vrai((await lireMini()) === 5, "le même avis gardé encore : rien ne change");
r = await C("entrer", { selfie: SELFIE, prenom: "Fabiano", role: "ange" });
const refait = { id: r.id, cle: r.cle };
for (let i = 0; i < 20 && r.avis?.mini === "fabrique"; i++) r = await C("suivre", {}, refait);
await C("avis", { note: 5, texte: "Toujours aussi bon", accord: true }, refait);
r = await C("garder-mini", { mini: jeton }, refait);
vrai(r.mini === jeton && (await lireMini()) > 5 && !(await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${chezAnge}/parle/video.mp4`)).ok, "un nouveau selfie, le même rôle : son nouveau Mini-moi remplace l'ancien, et ses rushes");
vrai((await mini(jeton, "role", { role: "demon" })).carnet.role === "demon" && (await mini(jeton, "role", { role: "heros" })).statut === 400, "il change de Mini-moi ; un rôle fermé reste fermé");
vrai((await mini("x".repeat(32), "etat")).statut === 404 && (await fetch(`${BASE}/m/dax`, { redirect: "manual" })).headers.get("location") === "/ville/dax", "un faux lien : rien ; l'ancienne adresse /m/<ville> mène toujours à la ville");

// ─── effacer depuis la page de l'avis : le carnet perd ce commerce-là, pas le reste ───
await C("retirer", {}, ange);
c = (await mini(jeton, "etat")).carnet;
vrai(c && c.roles.length === 2, "un avis effacé : son petit ClikMe, né de l'autre avis, reste");
// ─── tout effacer ───
await p.reload({ waitUntil: "networkidle" });
await p.click("[data-onglet-mini=moi]");
await p.click("[data-mon-compte]");
p.once("dialog", (x) => void x.accept());
await p.click("[data-effacer-mini]");
await p.getByText("Ce lien n’est plus valable.").waitFor({ timeout: 20_000 });
vrai((await mini(jeton, "etat")).statut === 404 && !(await pro("avis")).avis.some((x) => x.prenom === "Fabiano"), "🗑️ tout effacer : son lien, ses Mini-moi et ses avis sont partis");
vrai((await p.evaluate(() => localStorage.getItem("clikme-mini"))) === null, "🗑️ son téléphone aussi a oublié");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🎭 Le petit ClikMe, lot 1 : tout est bon.");
