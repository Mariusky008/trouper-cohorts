// 😆 LE PETIT CLIKME : RÉAGIR D'UN GESTE (`docs/univers/album.md` § 18), contre le faux Supabase et son faux moteur vidéo (0 $).
//
// Lina touche le petit visage, change de Mini-moi et rit au message de Tom : le geste se filme une seule
// fois (360p, 3 s, fond vert), se joue à sa place sur le nuage, et reste posé sur le message. Tom le voit se jouer en ouvrant. Puis les
// gardes : un rôle fermé, deux touchers, raté deux fois, le plafond, tout effacer.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, MAX] = ["lina", "tomm", "maxx"].map((x) => `essai-gestes-${x}-0123456789abcd`);
const ID = { LINA: "5a5a5a5a5a5a", TOM: "6b6b6b6b6b6b", MAX: "7c7c7c7c7c7c" };
const ami = (id, prenom) => ({ id, prenom, le });
const roles = (...r) => Object.fromEntries(r.map((x) => [x, { le, par: "achat" }]));
await poserCarnet(LINA, { id: ID.LINA, prenom: "Lina", ville: "Dax", role: "ange", roles: roles("normal", "ange", "demon"), pretes: ["ange"], amis: [ami(ID.TOM, "Tom")] }, { normal: costume("normal"), ange: costume("ange"), demon: costume("demon") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", role: "heros", roles: roles("heros"), amis: [ami(ID.LINA, "Lina"), ami(ID.MAX, "Max")] }, { heros: costume("heros") });
await poserCarnet(MAX, { id: ID.MAX, prenom: "Max", ville: "Dax", role: "normal", roles: roles("normal"), amis: [ami(ID.TOM, "Tom")] }, { normal: costume("normal") });
const avant = (await ia()).length;
const films = async () => (await ia()).slice(avant).filter((x) => x.startsWith("OMNI"));
const filDe = async (j, a) => (await mini(j, "fil", { ami: a })).fil;
const gestesDe = async (j, a) => (await filDe(j, a)).messages.filter((m) => m.quoi === "geste");
const jusqua = async (f) => {
  for (let i = 0; i < 30; i++) {
    if (await f()) return true;
    await new Promise((ok) => setTimeout(ok, 300));
  }
  return false;
};

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const telephone = async (o = {}) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  return p;
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/gestes-${nom}.png` });
};
const l = await telephone();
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

// ─── ouvert à tous ───
await mini(TOM, "mot", { ami: ID.LINA, texte: "J’ai mis du sel dans mon café." });
vrai((await mini(LINA, "etat")).carnet.gestes.length === 0 && (await films()).length === 0, "ouvert à tous ; tant qu'on ne réagit pas, rien ne se filme");
await l.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
await l.click("[data-onglet-mini=messages]");
await l.click(`[data-fil="${ID.TOM}"]`);
await l.click("[data-reagir]");

// ─── la bibliothèque ───
vrai((await l.locator("[data-changer]").evaluateAll((x) => x.map((y) => y.dataset.changer).join())) === "normal,ange,demon" && (await l.locator("[data-geste]").count()) === 2, "ses trois Mini-moi, et ce que l'Ange sait faire");
const ou = await l.evaluate(() => {
  const [t, v, m] = ["[data-bibliotheque]", "[data-reagir]", "[data-micro],[data-envoyer-mot]"].map((s) => document.querySelector(s).getBoundingClientRect());
  return { dessus: v.top - t.bottom, dedans: t.left >= 0 && t.right <= innerWidth, taille: Math.min(v.width, v.height), avantLeMicro: v.right <= m.left + 8 };
});
vrai(ou.dessus > 0 && ou.dedans && ou.taille >= 40 && ou.avantLeMicro, `elle s'ouvre juste au-dessus du petit visage (${JSON.stringify(ou)})`);
await l.waitForTimeout(300);
await vue(l, "1-bibliotheque");
await l.keyboard.press("Escape");
vrai(!(await l.locator("[data-bibliotheque]").count()), "Échap la referme");
await l.click("[data-reagir]");
await l.click("[data-plus]");
vrai(!(await l.locator("[data-bibliotheque]").count()) && (await l.locator("[data-tiroir]").count()) === 1, "le « + » prend sa place");
await l.click("[data-reagir]");
await l.click("[data-changer=demon]");
await l.waitForSelector("[data-decor=demon]");
vrai((await l.getAttribute("[data-changer=demon]", "aria-pressed")) === "true", "il change de Mini-moi sans sortir de la conversation");
await l.click("[data-changer=ange]");
await l.waitForSelector("[data-decor=ange]");

// ─── le premier rire : il se filme ───
await l.click("[data-geste=rire]");
await l.waitForSelector("[data-reaction=rire][data-clip=attend]");
vrai((await l.innerText("[data-bulle]")).startsWith("Attends"), "la réaction est posée tout de suite ; son Mini-moi se prépare");
await vue(l, "2-attend");
vrai(await jusqua(async () => (await films()).length === 1), "une vidéo se commande");
const f = (await films())[0];
vrai(/360p/.test(f) && / 3s /.test(f) && /green/.test(f) && /SEATED/.test(f) && /angel figurine/.test(f), "3 s, 360p, sur fond vert, assis, son Ange qui rit");
vrai(await jusqua(async () => (await gestesDe(LINA, ID.TOM))[0].clip), "elle arrive");
await poser(`${ID.LINA}/gestes/ange-rire.mp4`, await tourner("ange"), "video/mp4");
await l.waitForSelector("[data-reaction=rire][data-clip=pret]", { timeout: 15_000 });

// ─── Tom ouvre : il le voit se jouer ───
const t = await telephone();
await t.goto(`${BASE}/m/${TOM}`, { waitUntil: "networkidle" });
await t.click("[data-onglet-mini=messages]");
vrai((await t.innerText(`[data-fil="${ID.LINA}"]`)).includes("Lina a ri"), "dans sa liste : « Lina a ri »");
await t.click(`[data-fil="${ID.LINA}"]`);
await t.waitForSelector("[data-voisin] .pm-joue.la", { timeout: 15_000 });
await t.waitForTimeout(500);
const place = await t.evaluate(() => {
  const [i, c] = ["[data-voisin] .pm-joue>img", "[data-rush-geste]"].map((s) => document.querySelector(s));
  const g = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let [haut, bas, vert] = [-1, 0, 0];
  for (let k = 0; k < g.length; k += 4) {
    if (g[k + 3] < 60) continue;
    const y = Math.floor(k / 4 / c.width);
    if (haut < 0) haut = y;
    bas = y;
    if (g[k + 1] > Math.max(g[k], g[k + 2]) + 40) vert++;
  }
  const [r, q] = [i.getBoundingClientRect(), c.getBoundingClientRect()];
  return { haut: Math.round(q.top + (haut / c.height) * q.height - r.top), bas: Math.round(q.top + (bas / c.height) * q.height - r.bottom), centre: Math.round(q.left + q.width / 2 - r.left - r.width / 2), vert, bulle: document.querySelectorAll("[data-bulle]").length };
});
vrai(Math.abs(place.haut) < 16 && Math.abs(place.bas) < 16 && Math.abs(place.centre) < 14 && !place.vert && !place.bulle, `son rire se joue pile à la place de son image, sans vert ni bulle (${JSON.stringify(place)})`);
await vue(t, "3-tom-le-voit");
await t.waitForSelector(".pm-joue", { state: "detached", timeout: 10_000 });
vrai((await t.locator("[data-reaction=rire]").count()) === 1 && (await t.locator("[data-bulle]").count()) === 1, "fini : son image et sa bulle reviennent, la réaction reste");
vrai((await t.locator("[data-reagir]").count()) === 1, "Tom peut réagir aussi");
await t.click("[data-reaction=rire]");
await t.waitForSelector(".pm-joue.la");
vrai(true, "toucher la réaction la rejoue");
await t.reload({ waitUntil: "networkidle" });
await t.click("[data-onglet-mini=messages]");
await t.click(`[data-fil="${ID.LINA}"]`);
await t.waitForSelector("[data-reaction=rire]");
await t.waitForTimeout(700);
vrai(!(await t.locator(".pm-joue").count()), "déjà vue : elle ne se rejoue pas toute seule");

// ─── la deuxième fois : gratuit, tout de suite ───
await l.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
await l.click("[data-onglet-mini=messages]");
await l.click(`[data-fil="${ID.TOM}"]`);
await l.waitForSelector("[data-reaction=rire]");
await l.click("[data-reagir]");
await l.waitForSelector("[data-vignette=filmee]", { timeout: 10_000 });
await vue(l, "4-son-vrai-rire");
await l.click("[data-geste=rire]");
await l.waitForSelector(".lui .pm-joue.la");
await vue(l, "5-elle-rit");
vrai((await films()).length === 1 && (await gestesDe(LINA, ID.TOM)).length === 1, "déjà filmé : il se joue aussitôt, rien ne se repaie ; une seule réaction par message");

// ─── deux touchers au même instant, un rôle fermé, raté deux fois ───
await Promise.all([1, 2, 3].map(() => mini(LINA, "reagir", { ami: ID.TOM, geste: "rire", role: "demon" })));
await jusqua(async () => (await films()).length >= 2);
await l.waitForTimeout(800);
vrai((await films()).length === 2, "trois touchers à la fois : une seule vidéo");
vrai((await mini(LINA, "reagir", { ami: ID.TOM, geste: "rire", role: "heros" })).statut === 400 && (await mini(LINA, "reagir", { ami: ID.TOM, geste: "danse", role: "ange" })).statut === 400 && (await mini(LINA, "reagir", { ami: ID.MAX, geste: "rire", role: "ange" })).statut === 404, "un rôle fermé, un geste inconnu, quelqu'un qui n'est pas son ami : refusés");
for (const k of [1, 2]) await poser(`${ID.LINA}/gestes/normal-rire-${k}.json`, { le });
await mini(LINA, "reagir", { ami: ID.TOM, geste: "rire", role: "normal" });
await l.waitForTimeout(800);
vrai((await films()).length === 2, "raté deux fois : on ne le refilme plus");

// ─── les plafonds : par personne, puis pour toute l'appli ───
const jour = new Date().toISOString().slice(0, 10);
for (let k = 0; k < 10; k++) await poser(`_gestes/${jour}/${ID.TOM}-${k}.json`, { le });
await mini(TOM, "reagir", { ami: ID.LINA, geste: "rire", role: "heros" });
await l.waitForTimeout(800);
vrai((await films()).length === 2, "Tom a filmé dix gestes aujourd'hui : la suite demain");
for (let k = 0; k < 8; k++) await poser(`_gestes/${jour}/x-${k}.json`, { le });
await mini(MAX, "reagir", { ami: ID.TOM, geste: "rire", role: "normal" });
await l.waitForTimeout(800);
vrai((await films()).length === 2, "vingt gestes pour toute l'appli : plus rien ne se paie aujourd'hui");

// ─── un petit écran, un ordinateur ───
for (const [nom, width, height] of [["6-petit", 360, 640], ["7-ordinateur", 1280, 800]]) {
  const p = await telephone({ viewport: { width, height } });
  await p.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click(`[data-fil="${ID.TOM}"]`);
  await p.click("[data-reagir]");
  await p.waitForTimeout(700);
  await vue(p, nom);
}

// ─── les crédits offerts : deux Mini-moi, pas un de plus ───
for (const j of [LINA, TOM, MAX]) await mini(j, "essayer-gestes");
vrai((await filDe(LINA, ID.TOM)).studio.solde === 24 && (await filDe(TOM, ID.LINA)).studio.solde === 24 && (await filDe(MAX, ID.TOM)).studio.solde === 0, "`?gestes=1` : les 24 crédits offerts vont à deux Mini-moi, jamais au troisième");

// ─── tout effacer ───
await mini(LINA, "effacer");
vrai(!(await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${ID.LINA}/gestes/ange-rire.mp4`)).ok, "« Tout effacer » : ses gestes aussi");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ réagir d'un geste : tout va bien");
