// 📒 LE PETIT CLIKME, LOT AL1 : L'ALBUM (`docs/univers/album.md`), contre le faux Supabase (rien ne se fabrique).
//
// « Moi », pour tout le monde : son Mini-moi pose une
// question, la réponse devient une carte (la question en grand), « Pas envie » la passe, trois questions le premier jour, une case vide se
// remplit librement ; on relit, on change, on jette. Et la garde : ni numéro, ni adresse, ni école, ni gros mot ; un autre lien
// ne touche à rien ; « Tout effacer » efface aussi l'album.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const [KILIAN, ROSE] = ["essai-mini-kili-0123456789abcdef", "essai-mini-rose-0123456789abcdef"];
const le = new Date(Date.now() - 86_400_000).toISOString();
const costume = fs.readFileSync("public/mini/costumes/normal.webp");
const carnet = (id, prenom) => ({ id, prenom, ville: "Dax", role: "normal", roles: { normal: { le, par: "avis" } }, commerces: [{ site: "x", nom: "Chez Kilian", avis: "x", le }] });
await poserCarnet(KILIAN, carnet("aaaaaaaaaaaa", "Kilian"), { normal: costume });
await poserCarnet(ROSE, carnet("cccccccccccc", "Rose"), { normal: costume });
const album = async (j) => (await mini(j, "etat")).carnet.album;

const b = await lancer();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
p.on("dialog", (d) => void d.accept());
const vue = async (nom) => {
  await p.waitForTimeout(200);
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  const t = (await p.innerText("body")).toLowerCase();
  vrai(l <= 390 && !t.includes("figurine") && !t.includes("exemple"), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/album-${nom}.png`, fullPage: true });
};
/** La bulle est au-dessus de sa tête, et ses jambes ne couvrent aucun texte. */
const bienAssis = async (nom, dessous) => {
  const e = await p.evaluate((d) => {
    const [img, bulle, suite] = ["[data-au-bord]", "[data-bulle]", d].map((s) => document.querySelector(s).getBoundingClientRect());
    const croise = suite.left < img.right && suite.right > img.left;
    return { bulle: Math.round(img.top - bulle.bottom), jambes: croise ? Math.round(suite.top - img.bottom) : 0 };
  }, dessous);
  vrai(e.bulle >= 0 && e.bulle <= 24, `${nom} : la bulle est juste au-dessus de sa tête (${e.bulle} px)`);
  vrai(e.jambes >= 0, `${nom} : ses jambes ne cachent rien (${e.jambes} px)`);
};

const images = async () => (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
const imagesAvant = await images();

// ─── le premier jour ───
await p.goto(`${BASE}/m/${KILIAN}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=moi]");
await p.waitForSelector("[data-demande-mini=dou]");
vrai((await album(ROSE)).histoires.length === 0 && !(await p.locator("[data-donner-vie]").count()), "« Moi » : l'album, ouvert à tous ; la vidéo payante n'est proposée à personne");
await vue("1-vide");
await bienAssis("album vide", "[data-demande-mini]");
vrai((await p.innerText("[data-bulle]")).startsWith("Tu viens d’où") && (await p.innerText("[data-demande-mini]")) === "Lui répondre", "son Mini-moi dit sa question lui-même ; un gros bouton pour lui répondre");
/** 💻 Sur un ordinateur : la scène à gauche sur toute la hauteur, le reste à droite, rien l'un sur l'autre. */
const surOrdinateur = async (nom, reste) => {
  for (const [width, height] of [[1264, 830], [900, 640], [1920, 1080]]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(250);
    const e = await p.evaluate((d) => {
      const [scene, bulle, lui, titre, suite] = [".pm-bord", "[data-bulle]", "[data-au-bord]", ".pm-bord h1", d].map((s) => document.querySelector(s)?.getBoundingClientRect());
      return { large: document.documentElement.scrollWidth, cote: suite.left - scene.right, tete: lui.top - bulle.bottom, haut: titre ? bulle.top - titre.bottom : bulle.top, pieds: innerHeight - lui.bottom };
    }, reste);
    vrai(e.large <= width && e.cote >= 20 && e.tete >= 0 && e.haut >= 0 && e.pieds >= 0, `${nom}, ordinateur ${width} × ${height} : la scène à gauche, le reste à droite (${JSON.stringify(e)})`);
    await p.screenshot({ path: `${D}/album-${nom}-${width}.png` });
  }
  await p.setViewportSize({ width: 390, height: 844 });
};
await surOrdinateur("1-vide", "[data-demande-mini]");

// ─── répondre, coller ───
await p.click("[data-demande-mini]");
await p.waitForSelector("[data-texte-histoire]");
vrai((await p.innerText("[data-question]")).includes("Tu viens d’où"), "son Mini-moi pose sa première question");
vrai(await p.isDisabled("[data-coller]"), "rien d'écrit : rien à coller");
await p.fill("[data-texte-histoire]", "Appelle-moi au 06 12 34 56 78");
await p.click("[data-coller]");
await p.waitForFunction(() => document.body.innerText.includes("Ni numéro"));
vrai((await p.inputValue("[data-texte-histoire]")).includes("06 12"), "un numéro : refusé, son texte reste");
await p.fill("[data-texte-histoire]", "De Naples ! Je suis arrivé à 6 ans, avec un ballon et zéro mot de français.");
vrai((await p.getAttribute("[data-public=amis]", "aria-pressed")) === "true", "par défaut : mes amis");
await vue("2-repondre");
await bienAssis("répondre", "[data-texte-histoire]");
await surOrdinateur("2-repondre", "[data-texte-histoire]");
vrai(!(await p.locator("[data-public=lien]").count()), "« Ceux qui ont mon lien » attend que ce lien existe");
await p.click("[data-coller]");
await p.waitForSelector("[data-histoire]");
let a = await album(KILIAN);
vrai((await p.innerText("[data-histoire] b")).startsWith("Tu viens d’où"), "sur la carte : la question, en grand");
vrai(a.histoires.length === 1 && a.histoires[0].public === "amis" && a.histoires[0].question.includes("Tu viens d’où"), "collée : la question, sa réponse, pour ses amis");
vrai((await p.innerText("body")).includes("Encore 2 pour l’album en argent"), "l'album dit ce qu'il manque");
await vue("3-une-histoire");

// ─── pas envie, puis la troisième, puis demain ───
await p.click("[data-demande-mini=honte]");
await p.click("[data-pas-envie]");
await p.waitForSelector("[data-demande-mini=reve]");
await p.click("[data-demande-mini]");
await p.fill("[data-texte-histoire]", "Ouvrir une pizzeria face à la mer.");
await p.click("[data-coller]");
await p.waitForFunction(() => document.querySelectorAll("[data-histoire]").length === 2);
vrai((await album(KILIAN)).demande === null && !(await p.locator("[data-demande-mini]").count()), "trois questions le premier jour, pas une de plus");
vrai((await mini(KILIAN, "coller", { question: "reve", texte: "Encore" })).ok && (await album(KILIAN)).histoires.length === 2, "un double toucher ne colle pas deux fois");

// ─── une case vide ───
await p.click("[data-case-vide] >> nth=0");
vrai(!(await p.locator("[data-pas-envie]").count()), "une case vide : il raconte ce qu'il veut");
await p.fill("[data-texte-histoire]", "J’ai raté mon permis trois fois, merci le rond-point.");
await p.click("[data-public=moi]");
await p.click("[data-coller]");
await p.waitForFunction(() => document.querySelector("[data-niveau]")?.textContent === "Album argent");
a = await album(KILIAN);
vrai(a.histoires[0].public === "moi" && a.histoires[0].question === "", "sans question ; trois histoires : l'album passe en argent");

// ─── relire, changer, jeter ───
await p.click(`[data-histoire="${a.histoires[2].id}"]`);
vrai((await p.innerText("[data-bulle]")).startsWith("De Naples"), "toucher une carte : son Mini-moi répète ses mots, sans rien changer");
await vue("4-relire");
await bienAssis("relire", "[data-nb-histoires]");
await surOrdinateur("4-relire", "[data-nb-histoires]");
await p.click("[data-changer-histoire]");
await p.waitForSelector("[data-jeter]");
await vue("5-changer");
await p.fill("[data-texte-histoire]", "De Naples ! Arrivé à 6 ans avec un ballon.");
await p.click("[data-coller]");
await p.waitForSelector("[data-nb-histoires]");
let h = (await album(KILIAN)).histoires[2];
vrai(h.id === a.histoires[2].id && h.texte.endsWith("un ballon.") && h.public === "amis", "changée : le texte, le reste ne bouge pas");
await p.click(`[data-histoire="${h.id}"]`);
await p.click("[data-changer-histoire]");
await p.click("[data-jeter]");
await p.waitForFunction(() => document.querySelectorAll("[data-histoire]").length === 2);
vrai(!(await album(KILIAN)).histoires.some((x) => x.id === h.id), "jetée : elle disparaît");

// ─── la garde ───
for (const [texte, quoi] of [
  ["Écris-moi à kili@truc.fr", "une adresse e-mail"],
  ["Je suis sur insta : kili.dax", "un réseau social"],
  ["J’habite 12 rue des Pins", "une adresse"],
  ["Je suis au lycée Borda", "le nom de son école"],
  ["Lui ? Un connard.", "un gros mot"],
  ["   ", "du vide"],
])
  vrai((await mini(KILIAN, "coller", { texte })).statut === 400, `refusé : ${quoi}`);
vrai((await mini(KILIAN, "coller", { texte: "Tu viens d’où, toi ? Moi, j’ai détesté le lycée. Mais alors, vraiment." })).ok, "accepté : parler du lycée sans le nommer");
vrai((await mini(ROSE, "essayer-album")).carnet.album.histoires.length === 0, "Rose ouvre le sien : vide");
h = (await album(KILIAN)).histoires[0];
vrai((await mini(ROSE, "coller", { id: h.id, texte: "Pirate" })).statut === 404 && (await mini(ROSE, "jeter", { id: h.id })).ok && (await album(KILIAN)).histoires.some((x) => x.id === h.id && x.texte === h.texte), "un autre lien ne change ni ne jette rien chez lui");
vrai((await images()) === imagesAvant, "aucune image fabriquée");

// ─── tout effacer ───
await p.reload({ waitUntil: "networkidle" });
await p.click("[data-onglet-mini=moi]");
await p.click("[data-mon-compte]");
await p.click("[data-effacer-mini]");
await p.waitForTimeout(1500);
const reste = await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/aaaaaaaaaaaa/album.json`);
vrai(!reste.ok && (await mini(KILIAN, "etat")).statut === 404, "« Tout effacer » : l'album aussi");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ l'album : tout va bien");
