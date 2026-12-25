// 🔖 LE PETIT CLIKME : « MON ANGE GARDIEN » (`docs/univers/album.md` § 26), contre le faux Supabase (0 $, aucune IA).
//
// Lina range un numéro, un lien, une idée, une photo, une vidéo ; elle les retrouve, les nomme, les envoie à Tom, les efface ; elle garde
// un message de Tom. Rosa n'a ni ami ni Ange : son coin est là dès le premier jour. Et personne d'autre n'y entre.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const sharp = (await import("sharp")).default;
const PHOTO = await sharp({ create: { width: 1800, height: 1200, channels: 3, background: { r: 60, g: 130, b: 160 } } }).withExif({ IFD0: { Copyright: "secret-du-lieu" } }).jpeg().toBuffer();
const FILM = Buffer.concat([Buffer.from("AAAAHGZ0eXBpc29tAAACAGlzb21pc28ybXA0MQ==", "base64"), Buffer.alloc(4000)]);
const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, ROSA] = ["lina", "tomm", "rosa"].map((x) => `essai-garde-${x}-0123456789abcde`);
const ID = { LINA: "1c1c1c1c1c1c", TOM: "2d2d2d2d2d2d", ROSA: "3e3e3e3e3e3e" };
const naissance = `${new Date().getFullYear() - 25}-01`;
await poserCarnet(LINA, { id: ID.LINA, prenom: "Lina", ville: "Dax", naissance, role: "demon", roles: { ange: { le, par: "achat" }, demon: { le, par: "achat" } }, amis: [{ id: ID.TOM, prenom: "Tom", le }] }, { ange: costume("ange"), demon: costume("demon") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", naissance, role: "normal", roles: { normal: { le, par: "achat" } }, amis: [{ id: ID.LINA, prenom: "Lina", le }] }, { normal: costume("normal") });
await poserCarnet(ROSA, { id: ID.ROSA, prenom: "Rosa", ville: "Dax", role: "normal", roles: { normal: { le, par: "achat" } } }, { normal: costume("normal") });
await mini(TOM, "mot", { ami: ID.LINA, texte: "Le resto : https://www.chez-tom.fr/carte, réserve !" });
const avant = (await ia()).length;
const coin = async (j) => (await mini(j, "garde")).garde;

const b = await lancer();
const erreurs = [];
const page = async (o = {}) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", permissions: ["clipboard-read", "clipboard-write"], ...o });
  const p = await ctx.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  // (la vidéo d'essai n'a que son début : le navigateur le dit)
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(350);
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/garde-${nom}.png` });
};
const messages = async (p, j) => {
  await p.goto(`${BASE}/m/${j}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
};
const donner = async (p, texte, n) => {
  await p.fill("[data-mot]", texte);
  await p.click("[data-envoyer-mot]");
  await p.waitForSelector(`[data-mon-coin="${n}"]`);
};

// ─── la première ligne, et ranger ───
const l = await page();
await messages(l, LINA);
await l.waitForSelector(".pm-cote-liste.ici [data-mon-gardien]");
vrai((await l.locator(".pm-cote-liste.ici .pm-lignes button").first().getAttribute("data-mon-gardien")) !== null && /Mon Ange gardien/.test(await l.innerText("[data-mon-gardien]")), "tout en haut de Messages : « Mon Ange gardien » (même si son Démon joue)");
await vue(l, "1-messages");
await l.click("[data-mon-gardien]");
await l.waitForSelector("[data-mon-coin='0'] [data-rien]");
await vue(l, "2-vide");
await donner(l, "Plombier : 06 12 34 56 78", 1);
await donner(l, "www.marmiton.org/tarte Tarte de mamie", 2);
await donner(l, "Offrir un vélo à Élodie", 3);
await l.click("[data-plus]");
await l.setInputFiles("[data-fichier]", { name: "a.jpg", mimeType: "image/jpeg", buffer: PHOTO });
await l.waitForSelector("[data-mon-coin='4']");
vrai((await l.innerText("[data-bulle]")) === "C’est gardé.", "son Ange le dit : c'est gardé");
await vue(l, "3-rempli");
const g = await coin(LINA);
vrai(g.map((x) => x.quoi).join() === "photo,note,lien,tel" && g[3].titre === "Plombier" && g[2].titre === "Tarte de mamie", "rangés tout seuls, le plus récent en haut");
const gardee = Buffer.from(await (await fetch(g[0].adresse)).arrayBuffer());
vrai(!(await sharp(gardee).metadata()).exif && !gardee.includes("secret"), "la photo : sans rien de ce que le téléphone y avait écrit");
const d = (await mini(LINA, "garde-depot", { type: "video/mp4" })).depot;
await fetch(`${FAUX}/storage/v1/object/upload/sign/${d.seau}/${d.chemin}?token=${d.jeton}`, { method: "PUT", headers: { "content-type": "video/mp4" }, body: FILM });
vrai((await mini(LINA, "garder", { piece: { quoi: "video", fichier: d.fichier } })).garde?.[0].quoi === "video", "une vidéo aussi");
const faux = (await mini(LINA, "garde-depot", { type: "video/mp4" })).depot;
await fetch(`${FAUX}/storage/v1/object/upload/sign/${faux.seau}/${faux.chemin}?token=${faux.jeton}`, { method: "PUT", headers: { "content-type": "video/mp4" }, body: "pas une vidéo du tout" });
vrai((await mini(LINA, "garder", { piece: { quoi: "video", fichier: faux.fichier } })).statut === 400 && (await mini(LINA, "garder", { piece: { quoi: "joue", textes: ["a", "b", "c"] } })).statut === 400 && (await mini(LINA, "garder", { texte: "  " })).statut === 400, "ni un faux fichier, ni une scène, ni rien");

// ─── retrouver ───
await l.fill("[data-retrouver]", "elodie");
vrai((await l.locator("[data-chose-gardee]").count()) === 1 && (await l.innerText("[data-chose-gardee]")).includes("vélo"), "« elodie » trouve Élodie");
await l.fill("[data-retrouver]", "061234");
await l.click("[data-chose-gardee=tel]");
vrai((await l.getAttribute("[data-appeler]", "href")) === "tel:0612345678", "« 061234 » trouve le plombier : un toucher, et ça appelle");
await vue(l, "4-numero");
await l.click("[data-copier]");
await l.waitForFunction(() => /copié/.test(document.querySelector("[data-feuille-gardee]").innerText));
vrai((await l.evaluate(() => navigator.clipboard.readText())) === "06 12 34 56 78", "le numéro se copie");
await l.click("[data-fermer]");
await l.fill("[data-retrouver]", "xyz");
await l.waitForSelector("[data-rien]");
await l.fill("[data-retrouver]", "");
await l.click("[data-filtre=lien]");
await l.click("[data-chose-gardee=lien]");
vrai((await l.getAttribute("[data-ouvrir-lien]", "href")) === "https://www.marmiton.org/tarte", "le lien s'ouvre");
await l.click("[data-fermer]");
await l.click("[data-filtre=photo]");
await l.click("[data-chose-gardee=photo]");
await l.fill("[data-nommer]", "Carte grise");
await vue(l, "5-photo");
await l.click("[data-fermer]");
await l.waitForFunction(() => document.querySelector("[data-chose-gardee=photo]")?.innerText.includes("Carte grise"));
await l.fill("[data-retrouver]", "carte");
vrai((await l.locator("[data-chose-gardee]").count()) === 1, "une photo a un nom : elle se retrouve aussi");
await l.fill("[data-retrouver]", "");
await l.click("[data-filtre=tout]");

// ─── envoyer, effacer ───
await l.click("[data-chose-gardee=tel]");
await l.click("[data-envoyer-garde-a]");
await l.click(`[data-envoyer-garde="${ID.TOM}"]`);
await l.waitForSelector(`[data-conversation="${ID.TOM}"] .pm-mot`);
vrai((await l.inputValue("[data-mot]")) === "Plombier : 06 12 34 56 78" && !(await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.some((m) => m.texte?.includes("Plombier")), "chez Tom : écrit d'avance, rien n'est parti tout seul");

// ─── garder un message ───
await l.click("[data-conversation] .pm-mot");
await l.waitForSelector("[data-garder=propose]");
await vue(l, "6-garder");
await l.click("[data-garder=propose]");
await l.waitForSelector("[data-garder=fait]");
const [deTom] = await coin(LINA);
vrai(deTom.de === "Tom" && deTom.quoi === "lien" && deTom.valeur === "https://www.chez-tom.fr/carte", "un message de Tom, gardé, avec son nom");
vrai((await mini(LINA, "garder", { texte: deTom.texte, de: "Tom" })).garde.filter((x) => x.texte === deTom.texte).length === 1, "gardé deux fois : une seule ligne");
await l.click(".pm-ret");
await l.waitForFunction(() => /réserve/.test(document.querySelector(".pm-cote-liste.ici [data-mon-gardien]")?.innerText ?? ""));
await l.click("[data-mon-gardien]");
await l.waitForSelector("[data-mon-coin='6']");
await l.click("[data-chose-gardee=photo]");
const adresse = (await coin(LINA)).find((x) => x.quoi === "photo").adresse;
await l.click("[data-effacer-garde]");
vrai((await l.innerText("[data-effacer-garde]")).includes("Vraiment"), "effacer demande une fois");
await l.click("[data-effacer-garde=oui]");
await l.waitForSelector("[data-mon-coin='5']");
vrai(!(await fetch(adresse)).ok, "effacée : le fichier n'existe plus");

// ─── petit téléphone, ordinateur ───
const p = await page({ viewport: { width: 360, height: 640 } });
await messages(p, LINA);
await p.click("[data-mon-gardien]");
await p.waitForSelector("[data-mon-coin='5']");
await vue(p, "7-petit");
const o = await page({ viewport: { width: 1280, height: 800 } });
await messages(o, LINA);
await o.click("[data-mon-gardien]");
await o.waitForSelector("[data-mon-coin='5']");
vrai(await o.isVisible(".pm-cote-liste [data-mon-gardien][aria-current=true]"), "sur un ordinateur : la liste à gauche, son coin à droite");
await vue(o, "8-ordinateur");
await o.click("[data-chose-gardee=tel]");
await vue(o, "9-ordinateur-numero");

// ─── le premier jour ───
const r = await page({ viewport: { width: 360, height: 640 } });
await messages(r, ROSA);
await r.waitForSelector(".pm-message [data-mon-gardien]");
vrai(/Mon Mini-moi gardien/.test(await r.innerText(".pm-message [data-mon-gardien]")), "sans ami ni Ange : son Mini-moi garde, dès le premier jour");
await vue(r, "10-premier-jour");
await r.click(".pm-message [data-mon-gardien]");
await r.waitForSelector("[data-mon-coin='0']");
await vue(r, "11-premier-coin");

// ─── à lui seul ───
vrai(!(await coin(ROSA)).length && !(await coin(TOM)).length && !JSON.stringify(await mini(TOM, "etat")).includes("Plombier"), "personne d'autre ne voit ce qu'elle garde");
vrai((await ia()).length === avant, "aucune IA ne l'a lu");
const film = (await coin(LINA)).find((x) => x.quoi === "video").adresse;
vrai((await fetch(film)).ok && (await mini(LINA, "effacer")).efface && !(await fetch(film)).ok, "« Tout effacer » emporte aussi son coin");
vrai(!erreurs.length, `aucune erreur dans la page (${erreurs.slice(0, 3).join(" | ")})`);
await b.close();
