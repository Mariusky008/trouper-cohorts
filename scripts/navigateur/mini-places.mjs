// 💺 LE PETIT CLIKME, LOT MC3 (`docs/univers/mini-clikme.md` § 3.2), contre le faux Supabase et ses faux moteurs.
//
// Kilian (le client) garde trois places et les envoie lui-même ; Aurélia réserve avec un selfie (un Mini-moi du pack du pro),
// son Mini-moi l'attend au comptoir ; elle scanne le QR : il se réveille, et Kilian ouvre un cadenas (un rôle, une image).
// Et la garde : sa propre place, une place déjà prise, deux fois le même ami, un cadenas pris deux fois, le pack vide ; ce que
// voit le pro (de vrais comptes, le numéro de ceux qui veulent ses offres) ; tout effacer.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ID_K, K, SELFIE, ia, kilianPret, mini, poserCarnet, pro, selfie, surScene, vrai } from "./mini-commun.mjs";

await kilianPret();
const HOTE = "essai-mini-hote-0123456789abcdef";
const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
await poserCarnet(HOTE, { id: "aaaaaaaaaaaa", prenom: "Thomas", ville: "Dax", role: "demon", roles: { demon: { le, par: "avis" } }, commerces: [{ site: ID_K, nom: "Chez Kilian", avis: "x", le }] }, { demon: costume("demon") });

const b = await lancer();
const erreurs = [];
const telephone = async () => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  // (WhatsApp ne s'ouvre pas pendant l'essai)
  await p.addInitScript(() => document.addEventListener("click", (e) => e.target.closest?.('a[href*="wa.me"]') && e.preventDefault(), true));
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(150);
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  const t = (await p.innerText("body")).toLowerCase();
  vrai(l <= 390 && !t.includes("figurine") && !t.includes("exemple"), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/places-${nom}.png`, fullPage: true });
};
const dessinee = (p) => p.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });

// ─── il invite ───
const kil = await telephone();
await kil.goto(`${BASE}/m/${HOTE}`, { waitUntil: "networkidle" });
await kil.click("[data-onglet-mini=jouer]");
await surScene(kil, "heros");
await kil.click("[data-facon=ami]");
await kil.waitForSelector("[data-envoyer-place]");
await dessinee(kil);
vrai((await kil.locator("[data-place-gardee=libre]").count()) === 3 && (await kil.textContent("[data-mot-places]")).includes("3 places"), "(7) trois places à offrir");
const href = decodeURIComponent(await kil.getAttribute("[data-envoyer-place]", "href"));
const place = href.match(/\/m\/place\/([\w-]{32})$/)?.[1];
vrai(href.startsWith("https://wa.me/?text=Je t’ai gardé une place chez Kilian") && place && !href.includes(HOTE), "(7) c'est lui qui envoie, dans son WhatsApp ; son lien à lui n'y est pas");
await vue(kil, "1-inviter");
await kil.click("[data-envoyer-place]");
await kil.waitForSelector("[data-place-gardee=envoyee]");
vrai((await kil.getAttribute("[data-envoyer-place]", "data-envoyer-place")) !== place && (await kil.textContent("[data-mot-places]")).includes("Encore 2 places"), "(7) envoyée ; la suivante est prête");
vrai((await mini(HOTE, "places")).carnet.places.length === 3, "trois places à la fois, pas plus");
const placePrivee = await mini("", "voir-place", { place });
vrai(placePrivee.place.ami === "Thomas" && !JSON.stringify(placePrivee).includes("aaaaaaaaaaaa.json"), "la place dit seulement qui l'a gardée");
vrai((await mini(HOTE, "reserver", { place })).statut === 409, "sa propre place : non");

// ─── l'ami réserve ───
const aur = await telephone();
await aur.goto(`${BASE}/m/place/${place}`, { waitUntil: "networkidle" });
await dessinee(aur);
vrai((await aur.textContent("h1")) === "Thomas t’a gardé une place", "(8) « Thomas t'a gardé une place »");
await vue(aur, "2-la-place");
await aur.click("[data-reserver-ma-place]");
vrai(await aur.isDisabled("[data-garder-ma-place]"), "(9) sans selfie ni prénom : pas encore");
await aur.setInputFiles("[data-fichier-selfie]", { name: "moi.jpg", mimeType: "image/jpeg", buffer: selfie });
await aur.fill("[data-ami-prenom]", "Aurélia");
await aur.fill("[data-ami-ville]", "Dax");
await aur.check("[data-ami-offres]");
await aur.fill("[data-ami-tel]", "06 12 34 56 78");
await vue(aur, "3-reserver");
const [imagesAvant, restantsAvant] = [(await ia()).filter((x) => /^G?IMAGE /.test(x)).length, (await pro("avis")).option.miniMoiRestants];
await aur.click("[data-garder-ma-place]");
await aur.waitForURL(/\/m\/[\w-]{32}$/, { timeout: 40_000 });
await aur.waitForSelector("[data-billet]");
const AURELIA = aur.url().split("/").pop();
vrai((await ia()).filter((x) => /^G?IMAGE /.test(x)).length === imagesAvant + 1 && (await pro("avis")).option.miniMoiRestants === restantsAvant - 1, "(9) une seule image, prise dans le pack du pro");
vrai((await aur.textContent("[data-billet]")).includes("Chez Kilian") && decodeURIComponent(await aur.getAttribute("[data-chemin]", "href")).includes("Chez Kilian, Dax"), "(10) son billet : où aller, et le chemin");
await vue(aur, "4-billet");
vrai((await mini(AURELIA, "places")).statut === 409 && (await mini("", "reserver", { place, selfie: SELFIE, prenom: "Tom", ville: "Dax" })).statut === 409, "endormi, il n'invite pas ; une place prise ne se reprend pas");
vrai((await mini(HOTE, "etat")).carnet.cles === 0 && (await mini(HOTE, "ouvrir", { role: "heros" })).statut === 402, "réservée n'est pas venue : pas encore de cadenas");

// ─── au comptoir ───
let p = (await pro("avis")).places;
vrai(p.invites === 1 && p.reserves === 1 && p.venus === 0 && p.amis[0].prenom === "Aurélia" && p.amis[0].tel === "33612345678", "(13) le pro : 1 invitée, 1 réservée, son numéro (elle veut ses offres)");
vrai((await mini(AURELIA, "comptoir", { comptoir: "x".repeat(32) })).statut === 404, "un faux QR : rien");
await aur.goto(`${BASE}/m/comptoir/${p.comptoir}`, { waitUntil: "networkidle" });
await aur.waitForSelector("[data-te-voila]");
await dessinee(aur);
await vue(aur, "5-te-voila");
await aur.click("[data-vers-messages]");
await aur.click("[data-onglet-mini=jouer]");
await aur.waitForSelector("[data-c-est-parti]");
vrai((await aur.textContent("h1")).includes("Salut Aurélia"), "(12) réveillé : elle joue");
p = (await pro("avis")).places;
vrai(p.venus === 1 && p.amis[0].venu && p.amis[0].de === "Thomas", "(13) « Aurélia, grâce à Thomas »");
await mini(AURELIA, "comptoir", { comptoir: p.comptoir });
vrai((await pro("avis")).places.venus === 1, "scanné deux fois : compté une fois");

// ─── il ouvre un cadenas ───
await kil.goto(`${BASE}/m/${HOTE}`, { waitUntil: "networkidle" });
await kil.click("[data-onglet-mini=jouer]");
await kil.click("[data-j-ouvre]");
await kil.waitForSelector("[data-ouvrir-lequel=heros]");
vrai((await kil.textContent("h1")).includes("Aurélia"), "(21) « Ton ami est là : Aurélia »");
await kil.click("[data-ouvrir-lequel=heros]");
await vue(kil, "6-cadenas");
await kil.click("[data-ouvrir-cadenas]");
await kil.waitForSelector("[data-il-est-a-toi=heros]", { timeout: 40_000 });
await kil.goto(`${BASE}/m/${HOTE}`, { waitUntil: "networkidle" });
await kil.click("[data-onglet-mini=jouer]");
await surScene(kil);
await kil.waitForSelector("[data-coffre=heros][data-ouvert]");
const derniere = (await ia()).filter((x) => /^G?IMAGE /.test(x)).pop();
vrai(derniere.includes("SUPERHERO") && derniere.includes("EXACTLY THE SAME FIGURINE"), "(21) son Héros, fait depuis son Démon : une image, sans selfie");
vrai((await mini(HOTE, "etat")).carnet.cles === 0 && (await mini(HOTE, "ouvrir", { role: "ange" })).statut === 402, "un ami, un cadenas : pas deux");
await vue(kil, "7-ouvert");
vrai((await mini(HOTE, "places")).carnet.places.filter((x) => x.etat !== "venue").length === 3, "une nouvelle place remplace celle d'Aurélia");

// ─── qui a déjà un petit ClikMe : pas de selfie ; qui connaît déjà ce pro : non ───
const DEJA = "essai-mini-deja-0123456789abcdef";
await poserCarnet(DEJA, { id: "bbbbbbbbbbbb", prenom: "Rose", ville: "Dax", role: "ange", roles: { ange: { le, par: "avis" } }, commerces: [{ site: "eeeeeeee-0000-4000-8000-000000000009", nom: "Fleurs de Lou", avis: "x", le }] }, { ange: costume("ange") });
const libres = (await mini(HOTE, "etat")).carnet.places.filter((x) => x.etat === "libre").map((x) => x.jeton);
const n = (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
let r = await mini(DEJA, "reserver", { place: libres[0] });
vrai(r.statut === 200 && r.mini === DEJA && (await ia()).filter((x) => /^G?IMAGE /.test(x)).length === n, "Rose a déjà son Mini-moi : c'est lui qui viendra, rien ne se fabrique");
vrai((await mini(DEJA, "etat")).carnet.billet.dort === false, "elle joue déjà ; son billet l'attend");
r = await mini(AURELIA, "reserver", { place: libres[1] });
vrai(r.amis === true && (await mini(HOTE, "etat")).carnet.places.find((x) => x.jeton === libres[1]).etat === "libre", "Aurélia connaît déjà Chez Kilian : pas de deuxième place, elle reste libre");

// ─── le pack vide ───
const chemin = `${FAUX}/storage/v1/object/figurines-clients/serie-pro/${ID_K}/serie.json`;
const serie = await (await fetch(chemin)).json();
await fetch(chemin, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...serie, avis: { ...serie.avis, restants: 0 } }) });
vrai((await mini("", "voir-place", { place: libres[1] })).place.offre === false && (await mini("", "reserver", { place: libres[1], selfie: SELFIE, prenom: "Tom", ville: "Dax" })).statut === 409, "le pack est vide : on le dit, rien ne part");

// ─── le comptoir sans Mini-moi ; l'écran du pro ; tout effacer ───
const tom = await telephone();
await tom.goto(`${BASE}/m/comptoir/${p.comptoir}`, { waitUntil: "networkidle" });
await tom.waitForSelector("[data-faire-le-mien]");
vrai((await tom.getAttribute("[data-faire-le-mien]", "href")).startsWith("/serie-pro/avis/"), "le QR sans Mini-moi : l'invitation du pro");
await tom.goto(`${BASE}/autour-de-moi/assistante?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
await tom.click("[data-ma-serie]");
await tom.click("[data-carte-avis]");
await tom.waitForSelector("[data-qr-comptoir]", { timeout: 20_000 });
vrai((await tom.locator("[data-marche]").count()) === 4 && (await tom.textContent("[data-amis-des-clients]")).includes("Aurélia, grâce à Thomas"), "(13) chez le pro : ses clients lui amènent leurs amis, et le QR de son comptoir");
await vue(tom, "8-chez-le-pro");
await mini(AURELIA, "effacer");
p = (await pro("avis")).places;
vrai(p.venus === 1 && !JSON.stringify(p).includes("Aurélia") && !JSON.stringify(p).includes("33612345678"), "🗑️ Aurélia efface tout : le pro garde le compte, plus son nom ni son numéro");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("💺 Le petit ClikMe, lot 3 : tout est bon.");
