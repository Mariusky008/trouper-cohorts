// 😆 LE PETIT CLIKME : RÉAGIR SEUL, ET LE FILM QUI DIT CE QU'IL LUI FAUT (`docs/univers/album.md` § 29), sans rien payer.
//
// Léo a seulement répondu par le lien : il n'a pas de Mini-moi. Jade ouvre quand même « Réagir » et « Film à deux » dans le « + » : elle
// rit, Léo le voit se jouer sur son téléphone ; ce qui se joue à deux est fermé, et propose de le faire venir. Puis les gardes.
import { createHash } from "node:crypto";
import fs from "node:fs";
import sharp from "sharp";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poser, poserCarnet, poster, vrai } from "./mini-commun.mjs";

const [JADE, OFFERT] = ["jade", "zoee"].map((x) => `essai-seulx-${x}-0123456789abcdef`.slice(0, 32));
const an = new Date().getFullYear();
const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const roles = (par, ...r) => Object.fromEntries(r.map((x) => [x, { le, par }]));
await poserCarnet(JADE, { id: "d4d4d4d4d4d4", prenom: "Jade", ville: "Dax", role: "normal", naissance: `${an - 30}-01`, roles: roles("achat", "normal", "ange", "demon", "showman") }, Object.fromEntries(["normal", "ange", "demon", "showman"].map((r) => [r, costume(r)])));
await poserCarnet(OFFERT, { id: "e5e5e5e5e5e5", prenom: "Zoé", ville: "Dax", role: "ange", naissance: `${an - 30}-01`, roles: roles("avis", "ange") }, { ange: costume("ange") });
const image = `data:image/jpeg;base64,${(await sharp(costume("ange")).flatten({ background: "#9ec3ea" }).jpeg().toBuffer()).toString("base64")}`;
/** Un ami répond par le lien ; elle l'a lu. */
const unAmi = async (jeton, role, prenom, age) => {
  const { lettre } = await mini(jeton, "lettre", { phrase: "Coucou toi.", role, image });
  const id = createHash("sha256").update(`clikme-lettre:${lettre}`).digest("hex");
  const { cle } = await poster("/api/mini", { action: "repondre-lettre", lettre, texte: "Salut !", prenom, naissance: `${an - age}-01`, appareil: `appareil-seul-${prenom.toLowerCase()}`, confirme: true });
  await mini(jeton, "reponse", { id, quoi: "lire" });
  return { id, lettre, cle, suite: async () => (await poster("/api/mini", { action: "suite-lettre", lettre, cle })).suite, chezElle: async () => (await mini(jeton, "etat")).carnet.lettres.reponses.find((x) => x.id === id) };
};
const leo = await unAmi(JADE, "normal", "Léo", 30);
const avant = (await ia()).length;
const films = async () => (await ia()).slice(avant).filter((x) => x.startsWith("OMNI"));
const jusqua = async (f) => {
  for (let i = 0; i < 40; i++) {
    if (await f()) return true;
    await new Promise((ok) => setTimeout(ok, 300));
  }
  return false;
};

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const telephone = async (garde, o = {}) => {
  const x = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o });
  await x.addInitScript((g) => location.protocol === "http:" && g.forEach(([k, v]) => localStorage.setItem(k, v)), garde);
  const p = await x.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  p.on("console", (e) => e.type() === "error" && !/Failed to load resource|favicon/i.test(e.text()) && erreurs.push(e.text()));
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(400);
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/seul-${nom}.png` });
};
const ouvrirJade = async (p) => {
  await p.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click('[data-une-reponse]:has-text("Léo")');
  await p.waitForSelector("[data-reponse=lue]");
};
const l = await telephone([["clikme-mini", JADE]]);
await l.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
/** Une vraie petite vidéo : son costume assis sur le vert, qui se balance. */
const tourner = async (role) =>
  Buffer.from(
    await l.evaluate(async (src) => {
      const i = new Image();
      i.src = src;
      await i.decode();
      const c = document.createElement("canvas");
      [c.width, c.height] = [360, 640];
      const g = c.getContext("2d");
      const debut = Date.now();
      const dessiner = () => {
        g.fillStyle = "#00ff00";
        g.fillRect(0, 0, 360, 640);
        const h = 300;
        const w = (h * i.width) / i.height;
        g.save();
        g.translate(180, 520);
        g.rotate(Math.sin((Date.now() - debut) / 150) * 0.12 * Math.min(1, (Date.now() - debut) / 400));
        g.drawImage(i, -w / 2, -h, w, h);
        g.restore();
      };
      dessiner();
      const r = new MediaRecorder(c.captureStream(24), { mimeType: "video/webm" });
      const m = [];
      r.ondataavailable = (e) => m.push(e.data);
      const t = setInterval(dessiner, 40);
      r.start();
      await new Promise((ok) => setTimeout(ok, 2400));
      await new Promise((ok) => ((r.onstop = ok), r.stop()));
      clearInterval(t);
      return [...new Uint8Array(await new Blob(m).arrayBuffer())];
    }, `/mini/costumes/${role}.webp`),
  );


// ─── « Film à deux », dans le « + » ───
await ouvrirJade(l);
await l.click("[data-plus]");
vrai((await l.locator("[data-chose]").evaluateAll((x) => x.map((y) => y.dataset.chose).join())).endsWith("film,reagir"), "le « + » : le film et les réactions y sont");
await vue(l, "1-plus");
await l.click("[data-chose=film]");
await l.waitForSelector("[data-garder-sa-place][data-pour=film]");
const dit = (await l.innerText("[data-garder-sa-place]")).replace(/\s+/g, " ");
vrai(dit.includes("8 secondes") && /dès 1,50\s€/.test(dit) && dit.includes("son Mini-moi") && (await l.locator("[data-offrir]").count()) === 1, "le film : son prix, ce qu'il faut, et comment faire venir Léo");
await vue(l, "2-film");
await l.click("[data-fermer-place]");
// (l'autre chemin : le ciel, puis « Film » ; le bouton ne porte plus le nom du panneau qu'il ouvre)
await l.click("[aria-label*=ciel]");
await l.click("[data-onglet-ciel=film]");
const bouton = (await l.innerText("[data-film-place]")).trim();
await l.click("[data-film-place]");
await l.waitForSelector("[data-garder-sa-place]");
vrai(bouton === "Faire venir Léo" && (await l.innerText("[data-garder-sa-place] h2")).trim() !== bouton, "« Faire venir Léo » ouvre un panneau qui se voit");
await l.click("[data-fermer-place]");

// ─── elle rit, seule ───
await l.click("[data-plus]");
await l.click("[data-chose=reagir]");
await l.waitForSelector("[data-bibliotheque]");
vrai((await l.locator("[data-changer]").count()) === 4, "tous ses Mini-moi");
await l.click("[data-geste=rire]");
await l.waitForSelector("[data-reaction=rire]");
vrai(await jusqua(async () => (await films()).length === 1), "le rire se filme, une fois");
await poser("d4d4d4d4d4d4/gestes/normal-rire.mp4", await tourner("normal"), "video/mp4");
await l.waitForSelector("[data-reaction=rire][data-clip=pret]", { timeout: 20_000 });
vrai((await leo.suite()).mots.at(-1).geste.geste === "rire", "Léo l'a reçu");

// ─── chez Léo : il se joue, et reste posé sur son message ───
const t = await telephone([[`clikme-mot-${(await unAmi(JADE, "normal", "Max", 16)).lettre}`, "x"], [`clikme-mot-${leo.lettre}`, leo.cle]]);
await mini(JADE, "reagir", { id: leo.id, geste: "bisou", role: "normal" });
vrai((await leo.suite()).mots.filter((m) => m.geste).length === 1, "une réaction par message : le bisou remplace le rire");
await mini(JADE, "reagir", { id: leo.id, geste: "rire", role: "normal" });
await t.goto(`${BASE}/m/mot/${leo.lettre}`, { waitUntil: "load" });
await t.waitForSelector("[data-rush-geste=seul]", { state: "attached", timeout: 15_000 });
await t.waitForTimeout(700);
vrai((await t.locator(".pm-avec [data-reaction=rire]").count()) === 1 && (await t.locator("[data-place=mienne]").count()) === 1, "chez Léo : elle rit à côté de sa place, et sa réaction est sur son message");
await vue(t, "3-chez-leo");
await t.waitForSelector("[data-rush-geste]", { state: "detached", timeout: 15_000 });
await t.click("[data-reaction=rire]");
await t.waitForSelector("[data-rush-geste=seul]", { state: "attached" });
vrai(true, "touchée, elle se rejoue");

// ─── ce qui se joue à deux ───
await ouvrirJade(l);
await l.click("[data-reagir]");
await l.click("[data-changer=demon]");
await l.waitForSelector("[data-geste=tomate].a-deux");
await vue(l, "4-demon");
await l.click("[data-geste=tomate]");
await l.waitForSelector("[data-garder-sa-place][data-pour=geste]");
await vue(l, "5-a-deux");
const [wa] = await Promise.all([l.context().waitForEvent("page"), l.click("[data-lui-dire]")]);
await wa.close();
vrai((await l.innerText("[data-place]")).includes("Invitation envoyée"), "invité : c'est dit");
await vue(l, "6-invite");
await l.click("[data-fermer-place]");
await l.click("[data-onglet-mini=messages]").catch(() => undefined);

// ─── les gardes ───
const statut = async (jeton, id, geste, role) => (await mini(jeton, "reagir", { id, geste, role })).statut;
vrai((await statut(JADE, leo.id, "tomate", "demon")) === 409 && (await statut(JADE, leo.id, "bravo", "normal")) === 400 && (await statut(JADE, leo.id, "rire", "heros")) === 400, "pas de coup sans lui, ni ce que ce Mini-moi ne sait pas faire");
vrai((await statut(JADE, leo.id, "bravo", "showman")) === 200, "une ovation se joue seule");
const mia = await unAmi(JADE, "normal", "Mia", 16);
vrai((await statut(JADE, mia.id, "bisou", "normal")) === 403 && (await statut(JADE, mia.id, "rire", "normal")) === 200, "un adulte et un mineur : seulement les rires");
const tim = await unAmi(OFFERT, "ange", "Tim", 30);
vrai((await tim.chezElle()).coups === "payer" && (await statut(OFFERT, tim.id, "bisou", "ange")) === 403 && (await statut(OFFERT, tim.id, "rire", "ange")) === 200, "offert par un avis : il rit, le reste vient avec les 2,99 €");
vrai((await statut(JADE, tim.id, "rire", "normal")) === 410, "la conversation d'une autre : non");

const o = await telephone([["clikme-mini", JADE]], { viewport: { width: 1333, height: 896 } });
await ouvrirJade(o);
await o.click("[data-plus]");
await vue(o, "7-ordinateur");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ réagir seul : tout va bien");
