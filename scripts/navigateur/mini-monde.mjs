// 🌤️ LE PETIT CLIKME : VOTRE MONDE À DEUX (`docs/univers/album.md` § 20), contre le faux Supabase (0 $, rien ne se génère).
//
// Lina touche le petit nuage, essaie des ciels sans rien envoyer, en montre un à Tom avec un petit mot. Tom ouvre : il voit d'abord
// celui d'avant, puis le nouveau. Il répond par un lieu et de la musique. Puis les gardes : les mots, une seule ligne et un
// seul bruit tant que l'autre n'a pas vu, un vieux monde qui reste, ne plus être amis.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM] = ["lina", "tomm"].map((x) => `essai-monde-${x}-0123456789abcde`);
const ID = { LINA: "5c5c5c5c5c5c", TOM: "6d6d6d6d6d6d" };
const carnet = (id, prenom, role, ami, plus = {}) => ({ id, prenom, ville: "Dax", role, roles: { [role]: { le, par: "achat" } }, pretes: [role], amis: [ami], ...plus });
await poserCarnet(LINA, carnet(ID.LINA, "Lina", "ange", { id: ID.TOM, prenom: "Tom", le }), { ange: costume("ange") });
await poserCarnet(TOM, carnet(ID.TOM, "Tom", "demon", { id: ID.LINA, prenom: "Lina", le }), { demon: costume("demon") });
const avant = (await ia()).length;
const fil = async (j) => (await mini(j, "fil", { ami: j === LINA ? ID.TOM : ID.LINA })).fil;
const change = (j, monde) => mini(j, "ciel", { ami: j === LINA ? ID.TOM : ID.LINA, monde });
const ciels = (f) => f.messages.filter((m) => m.quoi === "ciel");

const b = await lancer();
const erreurs = [];
const telephone = async (jeton, ami, o = {}) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  p.ouvrir = async () => {
    await p.goto(`${BASE}/m/${jeton}`, { waitUntil: "networkidle" });
    await p.click("[data-onglet-mini=messages]");
    await p.click(`[data-fil="${ami}"]`);
    await p.waitForSelector(`[data-conversation="${ami}"] > div`);
  };
  return p;
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/monde-${nom}.png` });
};
const fonds = (p) => p.locator("[data-fond]").evaluateAll((x) => x.map((y) => y.dataset.fond).join());

// ─── le petit nuage, et l'essai sans rien envoyer ───
await mini(TOM, "mot", { ami: ID.LINA, texte: "Journée pourrie." });
const l = await telephone(LINA, ID.TOM);
await l.ouvrir();
const matin = (await fil(LINA)).jour.fond;
vrai((await fonds(l)) === matin && (await fil(TOM)).jour.fond === matin, "rien n'est posé : le fond de leur scène du jour, le même chez Tom");
const nuage = await l.locator("[data-changer-ciel]").boundingBox();
vrai(nuage.height <= 44 && nuage.y < 62 && nuage.x + nuage.width < 390, "le petit nuage est en haut, discret");
await l.waitForTimeout(5200);
vrai((await l.locator("[data-changer-ciel]").boundingBox()).width <= 46, "son nom s'efface tout seul");
await l.click("[data-changer-ciel]");
await l.waitForSelector("[data-choisir-ciel]");
vrai(await l.locator("[data-envoyer-ciel]").isDisabled(), "rien de choisi : rien à montrer");
await l.click("[data-poser=pluie]");
await l.click("[data-poser=etoiles]");
await l.waitForFunction(() => document.querySelectorAll("[data-fond]").length === 1 && document.querySelector("[data-fond=etoiles]"));
vrai((await fil(TOM)).monde === null, "elle essaie : Tom ne voit rien");
await vue(l, "1-elle-choisit");
await l.click("[data-fermer-ciel]");
await l.waitForFunction((x) => [...document.querySelectorAll("[data-fond]")].map((y) => y.dataset.fond).join() === x, matin);
vrai(true, "elle ferme : rien n'a changé");

// ─── elle le montre ───
await l.click("[data-changer-ciel]");
await l.click("[data-poser=etoiles]");
await l.click("[data-onglet-ciel=attention]");
await l.click("[data-envie=musique]");
vrai(!(await l.locator("[data-poser=tasse],[data-poser=lucioles]").count()), "le chocolat et les lucioles d'avant ne se posent plus (§ 35)");
await l.click("[data-poser=mot]");
await l.fill("[data-petit-mot-champ]", "Demain sera plus doux");
await l.waitForTimeout(1000);
await vue(l, "2-attentions");
await l.click("[data-envoyer-ciel]");
await l.waitForSelector("[data-ligne-ciel=etoiles]");
vrai((await l.innerText("[data-ligne-ciel]")).trim() === "Tu as changé votre ciel" && !(await l.locator("[data-choisir-ciel]").count()), "c'est parti : une ligne dans la conversation");
await l.waitForSelector("[data-petit-mot]");
await vue(l, "3-pose");

// ─── Tom le voit changer ───
// (un chocolat et des lucioles posés avant le § 35 : ils se voient toujours)
await change(LINA, { fond: "etoiles", objet: "tasse", air: "lucioles", mot: "Demain sera plus doux" });
const t = await telephone(TOM, ID.LINA);
await t.goto(`${BASE}/m/${TOM}`, { waitUntil: "networkidle" });
await t.click("[data-onglet-mini=messages]");
vrai((await t.innerText(`[data-fil="${ID.LINA}"]`)).includes("Lina a changé votre ciel"), "dans sa liste : « Lina a changé votre ciel »");
await t.click(`[data-fil="${ID.LINA}"]`);
await t.waitForSelector("[data-ligne-ciel]");
vrai((await fonds(t)) === "" && (await t.locator("[data-decor=demon]").count()) === 1, "il ouvre : d'abord son décor d'avant");
await t.waitForSelector("[data-fond=etoiles]");
await t.waitForSelector("[data-objet=tasse]");
vrai((await t.innerText("[data-petit-mot]")).includes("Demain sera plus doux") && (await t.locator("[data-air=lucioles] .vole").count()) === 9, "puis les étoiles, le chocolat, les lucioles et le petit mot");
await t.waitForTimeout(1700);
await vue(t, "4-tom-le-voit");
vrai((await t.locator("[data-changer-ciel]").count()) === 1, "Tom peut le changer à son tour");
await t.ouvrir();
await t.waitForSelector("[data-fond=etoiles]");
vrai((await fil(TOM)).monde.neuf === false, "déjà vu : il est là tout de suite");

// ─── il répond par un lieu, de la musique, et enlève le chocolat ───
// (Lina n'est plus devant sa conversation : restée ouverte, elle verrait le nouveau ciel toute seule)
await l.goto("about:blank");
await t.ouvrir();
await t.click("[data-changer-ciel]");
await t.click("[data-onglet-ciel=lieu]");
await t.click("[data-poser=lune]");
await t.waitForTimeout(300);
await t.click("[data-onglet-ciel=attention]");
await t.click("[data-envie=musique]");
await t.click("[data-poser=tasse]");
await t.click("[data-poser=douce]");
await t.click("[data-poser=mot]");
await t.click("[data-envoyer-ciel]");
await t.waitForSelector("[data-ligne-ciel=lune]");
await t.waitForTimeout(1500);
await vue(t, "5-la-lune");
const m = await fil(LINA);
vrai(m.monde.neuf && m.monde.la.fond === "lune" && !m.monde.la.objet && m.monde.la.air === "lucioles" && !m.monde.la.mot && m.monde.avant.fond === "etoiles" && ciels(m).length === 2, "chez Lina : la Lune, sans le chocolat ; le petit mot est parti, et elle verra d'abord les étoiles");
await l.ouvrir();
await l.waitForSelector("[data-fond=lune]");
await l.click("[data-musique]");
await l.waitForSelector("[data-musique=joue]");
await l.click("[data-musique]");
await l.waitForSelector("[data-musique=muette]");
vrai(true, "la musique attend un toucher, et se coupe d'un toucher");

// ─── les gardes ───
await change(LINA, { fond: "pluie" });
await change(LINA, { fond: "orage" });
let f = await fil(LINA);
vrai(ciels(f).length === 3 && f.monde.la.fond === "orage" && f.monde.avant.fond === "lune", "deux de suite sans que Tom ait vu : une seule ligne, et il verra d'abord la Lune");
await change(LINA, { fond: "lune", air: "lucioles", musique: "douce" });
vrai(ciels(await fil(LINA)).length === 2, "elle remet comme avant : il ne s'est rien passé");
vrai((await change(LINA, { fond: "lune", mot: "connard" })).statut === 400 && (await mini(LINA, "ciel", { ami: "aaaaaaaaaaaa", monde: { fond: "lune" } })).statut === 404, "un gros mot, quelqu'un qui n'est pas son ami : refusés");
f = await change(LINA, { fond: "nimporte", objet: "voiture", mot: "x".repeat(200) });
vrai(f.fil.monde.la.fond === "" && !f.fil.monde.la.objet && f.fil.monde.la.mot.length === 40, "ce qui n'existe pas est ignoré, le mot est coupé");
await change(LINA, { fond: "arc" });
const nom = `_fils/${[ID.LINA, ID.TOM].sort().join("-")}.json`;
const range = await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${nom}`)).json();
await poser(nom, { ...range, messages: [...range.messages, ...Array.from({ length: 320 }, (_, k) => ({ id: `v${k}`, de: ID.TOM, le: new Date().toISOString(), quoi: "mot", texte: `${k}` }))] });
await mini(TOM, "mot", { ami: ID.LINA, texte: "Encore moi" });
vrai((await fil(LINA)).monde.la.fond === "arc", "trois cents messages plus tard, leur ciel est toujours là");

// ─── la scène du jour : rien de neuf depuis un jour ───
const vieillir = async (h) => {
  const x = await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${nom}`)).json();
  await poser(nom, { ...x, messages: x.messages.map((m) => (m.quoi === "ciel" ? { ...m, le: new Date(Date.now() - h * 3_600_000).toISOString() } : m)) });
};
vrai((await fil(LINA)).jour === null, "un ciel d'aujourd'hui : pas de scène du jour");
await vieillir(25);
const [jl, jt] = [(await fil(LINA)).jour, (await fil(TOM)).jour];
vrai(jl.fond === jt.fond && jl.dits.length === 3 && jl.dits.every((x, k) => x.texte === jt.dits[k].texte && x.moi !== jt.dits[k].moi), "un jour plus tard : la même scène chez les deux, chacun son rôle");
// (elle l'a déjà entendue en arrivant, au début : on l'oublie)
await l.evaluate(() => localStorage.removeItem("clikme-scene-du-jour"));
await l.ouvrir();
await l.waitForSelector(`[data-fond=${jl.fond}]`);
await l.waitForFunction((x) => document.querySelector("[data-bulle]")?.textContent === x, jl.dits[0].texte);
await vue(l, "8-scene-du-jour");
await l.waitForFunction((x) => document.querySelector("[data-bulle]")?.textContent === x, jl.dits[1].texte);
await vue(l, "9-il-repond");
vrai((await l.getAttribute("[data-bulle]", "data-parleur")) === (jl.dits[1].moi ? "0" : "1"), "ils se parlent, l'un puis l'autre");
await l.waitForFunction((x) => document.querySelector("[data-bulle]")?.textContent === x, jl.dits[2].texte);
await l.ouvrir();
await l.waitForSelector(`[data-fond=${jl.fond}]`);
await l.waitForTimeout(2500);
vrai((await l.innerText("[data-bulle]").catch(() => "")) !== jl.dits[0].texte, "elle ne se rejoue pas dans la journée ; son fond reste");
await change(TOM, { fond: "neige" });
await l.ouvrir();
await l.waitForSelector("[data-fond=neige]");
vrai((await fil(LINA)).jour === null, "Tom change leur ciel : c'est lui qu'on voit");

// ─── lequel de ses Mini-moi s'y assoit ───
// (son Démon n'est pas prêté : elle le montre, Tom ne peut pas le faire jouer)
const roles = Object.fromEntries(["ange", "demon"].map((r) => [r, { le, par: "achat" }]));
await poserCarnet(LINA, carnet(ID.LINA, "Lina", "ange", { id: ID.TOM, prenom: "Tom", le }, { roles }), { ange: costume("ange"), demon: costume("demon") });
vrai((await fil(TOM)).lui.role === "ange", "Tom voit l'Ange de Lina, celui qu'elle prête");
await l.ouvrir();
await l.click("[data-changer-ciel]");
await l.click("[data-poser=pluie]");
await l.click("[data-mon-mini=demon]");
await l.waitForFunction(() => document.querySelector("[data-mon-mini=demon]").getAttribute("aria-pressed") === "true");
await l.waitForTimeout(900);
await vue(l, "10-son-demon");
vrai((await fil(TOM)).lui.role === "ange", "elle essaie : Tom ne voit rien");
await l.click("[data-envoyer-ciel]");
await l.waitForSelector("[data-choisir-ciel]", { state: "detached" });
f = await fil(TOM);
vrai(f.lui.role === "demon" && f.monde.la.fond === "pluie" && !(await mini(TOM, "etat")).carnet.amis[0].prets.some((r) => r.cle === "demon"), "elle le montre : Tom voit la pluie et son Démon, qui n'est pas prêté pour autant");
await change(LINA, { fond: "orage" });
vrai((await fil(TOM)).lui.role === "demon", "elle retouche le ciel : son Démon reste");
await mini(LINA, "ciel", { ami: ID.TOM, monde: { fond: "orage" }, role: "heros" });
vrai((await fil(TOM)).lui.role === "demon", "un Mini-moi qu'elle n'a pas : ignoré");
await mini(LINA, "ciel", { ami: ID.TOM, monde: { fond: "orage" }, role: "ange" });
f = await fil(TOM);
vrai(f.lui.role === "ange" && f.messages.at(-1).change === "role", "le même ciel, un autre Mini-moi : ça part aussi");
await t.goto(`${BASE}/m/${TOM}`, { waitUntil: "networkidle" });
await t.click("[data-onglet-mini=messages]");
vrai((await t.innerText(`[data-fil="${ID.LINA}"]`)).includes("Lina arrive en Ange"), "dans sa liste : « Lina arrive en Ange »");
await t.click(`[data-fil="${ID.LINA}"]`);
await t.waitForSelector("[data-fond=orage]");
await t.waitForTimeout(1700);
await vue(t, "11-tom-voit-son-ange");

// ─── dans le ciel, un nuage ; dans un lieu, son rebord ───
await l.ouvrir();
await l.click("[data-changer-ciel]");
const assise = () => l.evaluate(() => `${document.querySelectorAll(".pm-nuage").length} ${document.querySelector("[data-rebord]")?.getAttribute("src") ?? ""}`);
vrai((await assise()) === "1 ", "sous l'orage : ils sont sur un nuage");
await l.click("[data-onglet-ciel=lieu]");
for (const x of ["ville", "plage", "lune", "toit", "pont", "tokyo", "volcan", "theatre", "rue", "espace"]) {
  await l.click(`[data-poser=${x}]`);
  await l.waitForFunction((y) => document.querySelectorAll("[data-fond]").length === 1 && document.querySelector(`[data-fond=${y}]`), x);
  const [n, src] = (await assise()).split(" ");
  const pose = await l.evaluate(() => {
    const i = document.querySelector("[data-rebord]");
    const lui = document.querySelector(".pm-vivant").getBoundingClientRect();
    return { ombre: Boolean(document.querySelector(".pm-vivant [data-ombre-assise]")), la: i.complete && i.naturalWidth > 0, ecart: Math.round(lui.top + lui.height * 0.765 - i.getBoundingClientRect().top) };
  });
  vrai(n === "0" && src && pose.la && pose.ombre && Math.abs(pose.ecart) <= 6, `${x} : assis sur le rebord, plus de nuage (${pose.ecart} px)`);
  await l.screenshot({ path: `${D}/monde-lieu-${x}.png` });
}
await l.click("[data-fermer-ciel]");

// ─── un petit écran, un ordinateur ───
for (const [n, width, height] of [["6-petit", 360, 640], ["7-ordinateur", 1280, 800]]) {
  const p = await telephone(LINA, ID.TOM, { viewport: { width, height } });
  await p.ouvrir();
  await p.click("[data-changer-ciel]");
  await p.waitForTimeout(700);
  await vue(p, n);
  await p.click("[data-onglet-ciel=lieu]");
  await p.click("[data-poser=ville]");
  await p.waitForFunction(() => document.querySelectorAll("[data-fond]").length === 1 && document.querySelector("[data-fond=ville]"));
  const [d, r] = await p.evaluate(() => ["[data-fond=ville]", "[data-rebord]"].map((x) => document.querySelector(x).getBoundingClientRect()).map((x) => ({ x: Math.round(x.x), l: Math.round(x.width), y: Math.round(x.y), bas: Math.round(x.bottom) })));
  vrai(d.x === r.x && d.l === r.l && Math.abs(r.y - d.bas) <= 2, `${n} : le rebord prolonge le lieu, d'un bord à l'autre`);
  await vue(p, `${n}-lieu`);
}

// ─── ne plus être amis ───
await mini(LINA, "quitter-ami", { ami: ID.TOM });
vrai(!(await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${nom}`)).ok, "plus amis : leur monde disparaît");
vrai((await ia()).length === avant, "rien ne s'est généré : 0 $");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ votre monde à deux : tout va bien");
