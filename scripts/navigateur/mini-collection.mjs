// 🏙️ LE PETIT CLIKME : MA COLLECTION (`docs/univers/ma-collection.md`), contre le faux Supabase et ses faux moteurs (0 $).
//
// Kim a trois Mini-moi. Depuis Messages, il ouvre l'immeuble : trois fenêtres allumées, les autres dans le noir. Il en montre un partout,
// en prend un avec ses crédits : la fenêtre s'allume. Dans une conversation, il essaie le Détective avant de le garder. « Moi » : l'immeuble de loin.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { mini, poser, poserCarnet, tournerRush, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [KIM, LOU] = ["kimm", "louu"].map((x) => `essai-coll-${x}-0123456789abcdef`);
const ID = { KIM: "3c3c3c3c3c3c", LOU: "4c4c4c4c4c4c" };
const roles = (...r) => Object.fromEntries(r.map((x) => [x, { le, par: "achat" }]));
const trois = ["normal", "ange", "demon"];
await poserCarnet(KIM, { id: ID.KIM, prenom: "Kim", ville: "Dax", role: "normal", roles: roles(...trois), naissance: "1990-04", amis: [{ id: ID.LOU, prenom: "Lou", le }] }, Object.fromEntries(trois.map((r) => [r, costume(r)])));
await poserCarnet(LOU, { id: ID.LOU, prenom: "Lou", ville: "Dax", role: "normal", roles: roles("normal"), naissance: "1990-04", pretes: ["normal"], amis: [{ id: ID.KIM, prenom: "Kim", le }] }, { normal: costume("normal") });
await poser(`_credits/${ID.KIM}/offre-essai24_24.json`, {});

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  const petits = await p.evaluate(() => [...document.querySelectorAll(".pm-troupe,.pm-piece-la,.pm-im button,.pm-de-pres button,.pm-changer,.pm-essai-la button")].filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.width < 44 || r.height < 44); }).map((x) => x.className));
  vrai(!petits.length, `${nom} : tout se touche du doigt ${petits.join()}`);
  await p.screenshot({ path: `${D}/collection-${nom}.png` });
};
const allumees = () => p.locator("[data-piece][data-chez-toi]").count();
const role = async () => (await mini(KIM, "etat")).carnet.role;

// un Mini-moi au catalogue
await p.goto(`${BASE}/m`, { waitUntil: "networkidle" });
const film = await tournerRush(p, "diva");
const CREE = "c0c0a100000000aa";
await poser(`_crees/${CREE}/fiche.json`, { id: CREE, de: ID.LOU, par: "Lou", le, etat: "pret", public: true, publieLe: le, nom: "La diva", geste: "Elle boude", personnage: "x", action: "x", double: "" });
await poser(`_crees/${CREE}/mini.webp`, costume("diva"), "image/webp");
await poser(`_crees/${CREE}/video.mp4`, film, "video/mp4");
await poser(`_crees-publics/${CREE}.json`, {});

// ─── de Messages à l'immeuble ───
await p.goto(`${BASE}/m/${KIM}#messages`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-ma-collection]");
await vue("1-messages");
await p.click("[data-ma-collection]");
await p.waitForSelector("[data-tout-le-catalogue]");
vrai((await allumees()) === 3 && (await p.locator("[data-piece]").count()) === 11, "onze pièces, trois allumées");
vrai((await p.innerText("[data-enseigne]")) === "3 Mini-moi" && /24\scrédits/.test(await p.innerText("[data-mon-solde]")), "l'enseigne, et ses crédits");
vrai((await p.getAttribute("[data-piece=normal]", "aria-pressed")) === "true", "celui qu'on voit partout est entouré");
await vue("2-immeuble");
await p.screenshot({ path: `${D}/collection-2-tout.png`, fullPage: true });

// ─── de près : le montrer partout ───
await p.click("[data-piece=ange]");
await p.waitForSelector("[data-de-pres=ange]");
await p.waitForTimeout(900);
await vue("3-ange");
await p.click("[data-partout='']");
await p.waitForSelector("[data-partout=deja]");
vrai((await role()) === "ange", "c'est lui, partout");
await p.click("[data-voisin=suivant]");
await p.waitForSelector("[data-de-pres=demon]");
await p.click("[data-voisin=suivant]");
await p.waitForSelector("[data-de-pres=heros] [data-l-avoir=payer]");
vrai(/12\scrédits/.test(await p.innerText("[data-l-avoir]")), "pas encore chez lui : son prix");
await p.waitForTimeout(900);
await vue("4-heros");

// ─── le prendre : la fenêtre s'allume ───
await p.click("[data-l-avoir]");
await p.waitForSelector("[data-payer]");
await vue("5-payer");
await p.click(".pm-ret, .pm-cr-rond[aria-label=Retour]");
await p.waitForSelector("[data-de-pres=heros]");
vrai(true, "« Retour » : on revient à lui, de près");
const acheter = async () => {
  const c = p.locator("[data-renonce]");
  for (let k = 0; k < (await c.count()); k++) await c.nth(k).check().catch(() => undefined);
  await p.click("[data-payer]");
};
await p.click("[data-l-avoir]");
await acheter();
await p.waitForSelector("[data-il-est-a-toi=heros]", { timeout: 60_000 });
await p.click("[data-voir-mes-mini-moi]");
await p.waitForSelector("[data-piece=heros].nait");
vrai((await allumees()) === 4 && /On est 4/.test(await p.innerText(".pm-im .pm-bulle")), "sa fenêtre s'allume : « On est 4 ! »");
await p.waitForTimeout(2600);
await vue("6-il-arrive");

// ─── le catalogue et l'invention sont deux pièces ───
await p.click("[data-tout-le-catalogue]");
await p.waitForSelector("[data-a-ma-collection]");
await vue("7-catalogue");
await p.click("[data-a-ma-collection]");
await p.click("[data-creer-le-mien]");
await p.waitForSelector("#mm-qui");
await p.click(".pm-ret");
await p.waitForSelector("[data-immeuble]");
vrai(true, "le catalogue, inventer : on en revient dans l'immeuble");

// ─── dans une conversation : essayer, puis garder ───
await p.goto("about:blank");
await p.goto(`${BASE}/m/${KIM}#fil-${ID.LOU}`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-changer-ici]");
await p.waitForTimeout(500);
await vue("8-conversation");
await p.click("[data-changer-ici]");
await p.waitForSelector("[data-qui-s-assoit]");
await p.waitForTimeout(400);
await vue("9-qui-s-assoit");
await p.click("[data-qui-s-assoit] [data-piece=demon]");
await p.waitForSelector("[data-qui-s-assoit]", { state: "detached" });
for (let k = 0; k < 20 && (await role()) !== "demon"; k++) await p.waitForTimeout(300);
vrai((await role()) === "demon", "un des siens : il s'assoit");
await p.click("[data-changer-ici]");
await p.click("[data-qui-s-assoit] [data-piece=detective]");
await p.waitForSelector("[data-essai-ici=detective]");
vrai(/J’ai un indice/.test(await p.innerText("[data-bulle]")) && (await role()) === "demon", "le Détective, assis pour voir : rien n'est changé ni payé");
await p.waitForTimeout(500);
await vue("10-essai");
await p.click("[data-essai-non]");
await p.waitForSelector("[data-changer-ici]");
await p.click("[data-changer-ici]");
await p.click("[data-qui-s-assoit] [data-piece=detective]");
await p.click("[data-essai-garder]");
await acheter();
await p.waitForSelector("[data-il-est-a-toi=detective]", { timeout: 60_000 });
await p.click("[data-retrouver-son-ami]");
await p.waitForSelector(`[data-conversation='${ID.LOU}']`);
vrai((await role()) === "detective" && !(await p.locator("[data-essai-ici]").count()), "gardé : il retourne voir Lou avec lui");
await p.click("[data-ma-collection]");
await p.waitForSelector("[data-immeuble='5']");

// ─── Moi ───
await p.click("[data-onglet-mini=moi]");
await p.waitForSelector("[data-facade]");
await p.waitForTimeout(400);
await vue("11-moi");
vrai((await p.locator("[data-facade] .on").count()) === 5, "l'immeuble vu de loin : cinq fenêtres allumées");
await p.click("[data-qui-joue]");
await p.click("[data-qui-s-assoit] [data-piece=normal]");
for (let k = 0; k < 20 && (await role()) !== "normal"; k++) await p.waitForTimeout(300);
vrai((await role()) === "normal", "« Changer » : un des siens");
await p.click("[data-qui-joue]");
await p.click("[data-qui-s-assoit] [data-piece=super]");
await p.waitForSelector("[data-de-pres=super]");
vrai(true, "un autre : on le voit de près dans la collection");
await p.click("[aria-label=Retour]");

// ─── sur un ordinateur, et un petit téléphone ───
for (const [w, h] of [[1280, 860], [360, 640]]) {
  await p.setViewportSize({ width: w, height: h });
  await p.click("[data-onglet-mini=minis]");
  await p.waitForSelector("[data-immeuble]");
  await p.waitForTimeout(400);
  await vue(`12-immeuble-${w}`);
  await p.click("[data-piece=demon]");
  await p.waitForSelector("[data-de-pres=demon]");
  await p.waitForTimeout(900);
  await vue(`13-de-pres-${w}`);
  await p.click("[aria-label=Retour]");
  await p.click("[data-onglet-mini=messages]");
  await p.waitForSelector("[data-changer-sur-le-muret]");
  await p.waitForTimeout(300);
  await vue(`14-messages-${w}`);
  await p.click("[data-onglet-mini=moi]");
  await p.waitForSelector("[data-facade]");
  await vue(`15-moi-${w}`);
  await p.goto("about:blank");
  await p.goto(`${BASE}/m/${KIM}#fil-${ID.LOU}`, { waitUntil: "networkidle" });
  await p.waitForSelector("[data-changer-ici]");
  await p.waitForTimeout(500);
  await vue(`16-conversation-${w}`);
  await p.goto("about:blank");
  await p.goto(`${BASE}/m/${KIM}#messages`, { waitUntil: "networkidle" });
}
vrai(!erreurs.length, `aucune erreur dans la page ${erreurs.slice(0, 3).join(" | ")}`);
await b.close();
