// 🍅 LE PETIT CLIKME : LA TOMATE ET LA POUSSÉE (`docs/univers/album.md` § 18, lot 2), contre le faux Supabase et son faux moteur (0 $).
//
// Le Démon de Lina lance une tomate à l'Ange de Tom : deux vidéos, son geste et ce que Tom reçoit, accordées dans le téléphone ; chez Tom
// tout se retourne. Puis les gardes : un coup à la fois, seulement le Démon, un Mini-moi prêté, un Mini-moi offert, un mineur, « Plus de
// gestes ici ». `ESSAI_RUSHES=<dossier>` : avec de vraies vidéos (tomate, recoit, pousse, tombe .mp4) à la place des dessinées.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poser, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, OFFERT, MINEUR] = ["lina", "tomm", "offr", "mine"].map((x) => `essai-tomate-${x}-0123456789abcd`);
const ID = { LINA: "1b1b1b1b1b1b", TOM: "2c2c2c2c2c2c", OFFERT: "3d3d3d3d3d3d", MINEUR: "4e4e4e4e4e4e" };
const ami = (id, prenom) => ({ id, prenom, le });
const roles = (par, ...r) => Object.fromEntries(r.map((x) => [x, { le, par }]));
const adulte = { naissance: "1990-04", ville: "Dax", essaiGestes: true };
await poserCarnet(LINA, { ...adulte, id: ID.LINA, prenom: "Lina", role: "demon", roles: roles("achat", "normal", "ange", "demon"), pretes: ["demon"], amis: [ami(ID.TOM, "Tom"), ami(ID.MINEUR, "Zoé")] }, { normal: costume("normal"), ange: costume("ange"), demon: costume("demon") });
await poserCarnet(TOM, { ...adulte, id: ID.TOM, prenom: "Tom", role: "ange", roles: roles("avis", "ange"), amis: [ami(ID.LINA, "Lina"), ami(ID.OFFERT, "Max")] }, { ange: costume("ange") });
await poserCarnet(OFFERT, { ...adulte, id: ID.OFFERT, prenom: "Max", role: "demon", roles: roles("avis", "demon"), pretes: ["demon"], amis: [ami(ID.TOM, "Tom")] }, { demon: costume("demon") });
await poserCarnet(MINEUR, { ...adulte, naissance: `${new Date().getFullYear() - 16}-01`, id: ID.MINEUR, prenom: "Zoé", role: "ange", roles: roles("achat", "ange"), pretes: ["ange"], amis: [ami(ID.LINA, "Lina")] }, { ange: costume("ange") });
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
  await p.screenshot({ path: `${D}/tomate-${nom}.png` });
};
const l = await telephone();
await l.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
/** Une vraie petite vidéo sur le vert. */
const tourner = async (role, rush) => {
  const reel = process.env.ESSAI_RUSHES && `${process.env.ESSAI_RUSHES}/${rush}.mp4`;
  if (reel) return fs.readFileSync(reel);
  return Buffer.from(
    await l.evaluate(async ({ src, rush }) => {
      const i = new Image();
      i.src = src;
      await i.decode();
      const c = document.createElement("canvas");
      [c.width, c.height] = [360, 640];
      const g = c.getContext("2d");
      let debut = Date.now();
      const entre = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
      const dessiner = () => {
        const t = (Date.now() - debut) / 1000;
        g.fillStyle = "#00ff00";
        g.fillRect(0, 0, 360, 640);
        const h = 300;
        const w = (h * i.width) / i.height;
        g.save();
        g.translate(180, 520 + (rush === "tombe" ? entre(t, 0.8, 1.4) * 500 : 0));
        g.rotate(rush === "tombe" ? entre(t, 0.6, 1.2) * 0.8 : rush === "recoit" ? entre(t, 0.6, 0.7) * 0.15 : 0);
        g.drawImage(i, -w / 2, -h, w, h);
        g.restore();
        if (rush === "pousse" && t > 0.9 && t < 1.5) {
          g.fillStyle = "#222";
          g.fillRect(180, 330, 175, 26);
        }
        const x = rush === "tomate" && t > 1.3 ? 200 + entre(t, 1.3, 1.6) * 200 : rush === "recoit" && t > 0.4 && t < 0.7 ? entre(t, 0.4, 0.6) * 130 - 10 : null;
        if (x !== null) {
          g.fillStyle = "#e01818";
          g.beginPath();
          g.arc(x, 290, 22, 0, 7);
          g.fill();
        }
      };
      dessiner();
      const r = new MediaRecorder(c.captureStream(24), { mimeType: "video/webm" });
      const m = [];
      r.ondataavailable = (e) => m.push(e.data);
      r.start();
      debut = Date.now();
      const t = setInterval(dessiner, 40);
      await new Promise((ok) => setTimeout(ok, 2400));
      await new Promise((ok) => ((r.onstop = ok), r.stop()));
      clearInterval(t);
      return [...new Uint8Array(await new Blob(m).arrayBuffer())];
    }, { src: `/mini/costumes/${role}.webp`, rush }),
  );
};
/** Le film de ce que l'on voit : à chaque image, qui bouge, et combien de tomates. */
const suivre = (p) =>
  p.evaluate(() => {
    window.__vu = [];
    const t0 = performance.now();
    const un = () => {
      const x = { t: Math.round(performance.now() - t0) };
      for (const c of document.querySelectorAll("[data-rush-geste]")) {
        const la = c.style.opacity === "1";
        const d = la && c.width ? c.getContext("2d").getImageData(0, 0, c.width, c.height).data : [];
        let n = 0;
        for (let k = 0; k < d.length; k += 16) if (d[k + 3] > 100 && d[k] > 190 && d[k + 1] < 60 && d[k + 2] < 60) n++;
        const v = c.parentElement.querySelector("video");
        x[c.dataset.rushGeste] = { la, rouge: n, ou: v.currentTime, joue: !v.paused, miroir: c.style.transform, z: c.getBoundingClientRect().x };
      }
      x.splatch = Boolean(document.querySelector(".pm-splatch"));
      window.__vu.push(x);
      if (window.__vu.length < 700) requestAnimationFrame(un);
    };
    un();
  });
const ouvrir = async (p, jeton, id) => {
  await p.goto(`${BASE}/m/${jeton}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click(`[data-fil="${id}"]`);
  await p.waitForSelector("[data-plus]");
};

// ─── la bibliothèque : le Démon en sait plus que les autres ───
await mini(TOM, "mot", { ami: ID.LINA, texte: "J’ai mangé ta part de gâteau." });
await ouvrir(l, LINA, ID.TOM);
await l.click("[data-reagir]");
const sait = () => l.locator("[data-geste]").evaluateAll((x) => x.map((y) => y.dataset.geste).join());
vrai((await sait()) === "rire,tomate,pousse", "le Démon : rire, tomate, pousser");
await l.waitForTimeout(300);
await vue(l, "1-bibliotheque");
await l.click("[data-changer=ange]");
await l.waitForSelector("[data-decor=ange]");
vrai((await sait()) === "rire", "l'Ange : seulement rire");
vrai((await mini(LINA, "reagir", { ami: ID.TOM, geste: "tomate", role: "ange" })).statut === 400, "un Ange ne lance pas de tomate");
await l.click("[data-changer=demon]");
await l.waitForSelector("[data-decor=demon]");

// ─── Tom ne prête rien : on le lui demande, rien ne se paie ───
await l.click("[data-geste=tomate]");
await l.waitForSelector(".pm-erreur");
vrai((await l.innerText(".pm-erreur")).includes("Tom a reçu ta demande") && (await filDe(TOM, ID.LINA)).messages.some((m) => m.quoi === "demande" && m.role === "ange") && !(await films()).length, "son Mini-moi n'est pas prêté : la demande part, rien ne se filme");
await mini(TOM, "preter", { role: "ange", oui: true });
await mini(TOM, "mot", { ami: ID.LINA, texte: "Et elle était bonne." });

// ─── la tomate : deux vidéos ───
await ouvrir(l, LINA, ID.TOM);
await l.click("[data-reagir]");
await l.click("[data-geste=tomate]");
await l.waitForSelector("[data-reaction=tomate][data-clip=attend]");
vrai((await l.innerText("[data-bulle]")).startsWith("Je la choisis"), "la réaction est posée ; son Démon choisit sa tomate");
vrai(await jusqua(async () => (await films()).length === 2), "deux vidéos se commandent");
const f = await films();
vrai(f.some((x) => /devil figurine whips/.test(x) && /RIGHT/.test(x)) && f.some((x) => /from the LEFT edge/.test(x) && /halo wobbles/.test(x)) && f.every((x) => !/no objects/.test(x)), "le Démon lance, l'Ange de Tom la reçoit");
vrai(await jusqua(async () => (await gestesDe(LINA, ID.TOM))[0]?.effet?.clip), "elles arrivent, toutes les deux");
const s = await mini(LINA, "reagir", { ami: ID.TOM, geste: "pousse", role: "demon" });
vrai(s.statut === 429 && s.error.includes("Tom"), "un coup à la fois : à Tom de répondre");
await mini(LINA, "reagir", { ami: ID.TOM, geste: "rire", role: "demon" });
vrai((await mini(LINA, "reagir", { ami: ID.TOM, geste: "tomate", role: "demon" })).statut === 429 && (await gestesDe(LINA, ID.TOM)).length === 2, "rire reste permis, et n'efface pas la tomate");
await l.goto("about:blank");
await l.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
for (const [id, nom, role, rush] of [[ID.LINA, "demon-tomate", "demon", "tomate"], [ID.TOM, "ange-recoit", "ange", "recoit"], [ID.LINA, "demon-pousse", "demon", "pousse"], [ID.TOM, "ange-tombe", "ange", "tombe"], [ID.LINA, "demon-rire", "demon", "rire"]]) await poser(`${id}/gestes/${nom}.mp4`, rush === "rire" && process.env.ESSAI_RUSHES ? await fs.promises.readFile(`${process.env.ESSAI_RUSHES}/tomate.mp4`) : await tourner(role, rush), "video/mp4");

/** On regarde un coup se jouer, du lancer au retour. */
const regarder = async (p, nom, image) => {
  await suivre(p);
  await p.click(`[data-reaction=${nom}]`);
  await p.waitForSelector("[data-rush-geste=agit]");
  await p.waitForFunction(() => [...document.querySelectorAll("[data-rush-geste=subit]")].some((c) => c.style.opacity === "1"), null, { timeout: 12_000 });
  for (const [k, ms] of (process.env.ESSAI_RUSHES ? [0, 90, 90, 120, 200, 300, 500, 700] : [300]).entries()) {
    await p.waitForTimeout(ms);
    if (process.env.ESSAI_RUSHES) await p.screenshot({ path: `${D}/tomate-${image}-${k}.png`, clip: { x: 0, y: 0, width: 390, height: 420 } });
  }
  await vue(p, image);
  await p.waitForSelector(".pm-joue", { state: "detached", timeout: 15_000 });
  return p.evaluate(() => window.__vu);
};
await ouvrir(l, LINA, ID.TOM);
await l.waitForSelector("[data-reaction=tomate][data-clip=pret]");
let v = await regarder(l, "tomate", "2-lina-lance");
const depart = v.find((x) => x.subit?.la);
vrai(depart?.agit && depart.agit.ou > 1 && depart.agit.ou < 2.1 && depart.subit.ou < 1.3, `Tom ne la reçoit qu'au moment où elle part (lancer à ${depart?.agit?.ou?.toFixed(2)} s, arrivée à ${depart?.subit?.ou?.toFixed(2)} s)`);
vrai(v.some((x) => x.splatch) && !v.some((x) => x.subit && !x.subit.la && x.subit.rouge), "Splatch !");
vrai(v.every((x) => !x.agit?.miroir && !x.subit?.miroir), "chez Lina : elle est à gauche, rien n'est retourné");
await vue(l, "3-lina-apres");

// ─── chez Tom : la même, retournée ; puis la poussée ───
const t = await telephone();
await ouvrir(t, TOM, ID.LINA);
// (les deux qu'il n'a pas vus se jouent seuls, l'un après l'autre)
await t.waitForSelector(".pm-joue", { timeout: 15_000 });
await t.waitForFunction(() => !document.querySelector(".pm-joue"), null, { timeout: 25_000, polling: 300 });
v = await regarder(t, "tomate", "4-tom-la-prend");
vrai(v.some((x) => x.agit?.miroir === "scaleX(-1)" && x.subit?.miroir === "scaleX(-1)"), "chez Tom : le Démon est à droite, tout est retourné");
vrai((await mini(TOM, "reagir", { ami: ID.LINA, geste: "rire", role: "ange" })).fil, "Tom rit : à Lina de rejouer");
await l.waitForTimeout(900);
const n = (await films()).length;
vrai((await mini(LINA, "reagir", { ami: ID.TOM, geste: "pousse", role: "demon" })).fil?.messages.at(-1).effet?.quoi === "tombe", "et elle le pousse");
await l.waitForTimeout(500);
vrai((await films()).length === n, "déjà filmé : rien ne se repaie");
await ouvrir(l, LINA, ID.TOM);
await l.waitForSelector("[data-reaction=pousse][data-clip=pret]");
await l.waitForFunction(() => !document.querySelector(".pm-joue"), null, { timeout: 25_000, polling: 300 });
v = await regarder(l, "pousse", "5-la-chute");
const choc = v.find((x) => x.subit?.la);
vrai(choc?.agit && choc.agit.ou > 0.6 && choc.agit.ou < 1.5 && choc.subit.ou < 0.8, `il tombe quand les bras se tendent (poussée à ${choc?.agit?.ou?.toFixed(2)} s, chute à ${choc?.subit?.ou?.toFixed(2)} s)`);
vrai((await l.locator("[data-voisin=la] img").count()) === 1, "Tom est remonté");

// ─── les gardes ───
const m = await mini(OFFERT, "mot", { ami: ID.TOM, texte: "Coucou" });
vrai(m.fil.coups === "payer" && (await mini(OFFERT, "reagir", { ami: ID.TOM, geste: "tomate", role: "demon" })).statut === 403 && (await mini(OFFERT, "reagir", { ami: ID.TOM, geste: "rire", role: "demon" })).fil, "un Mini-moi offert rit seulement");
await ouvrir(t, OFFERT, ID.TOM);
await t.click("[data-reagir]");
await t.click("[data-geste=tomate]");
await t.waitForFunction(() => document.body.innerText.includes("2,99"));
vrai(true, "la tomate lui montre comment l'avoir");
vrai((await filDe(LINA, ID.MINEUR)).coups === "non" && (await mini(LINA, "reagir", { ami: ID.MINEUR, geste: "tomate", role: "demon" })).statut === 403, "entre un adulte et un mineur : seulement les rires");
await ouvrir(l, LINA, ID.MINEUR);
await l.click("[data-reagir]");
vrai((await sait()) === "rire", "la tomate n'y est même pas montrée");

// ─── « Plus de gestes ici » ───
await ouvrir(t, TOM, ID.LINA);
await t.click(".pm-points");
await t.click("text=Plus de gestes ici");
await t.waitForFunction(() => !document.querySelector("[data-reaction]"));
vrai(!(await t.locator("[data-reagir]").count()), "plus aucun geste chez Tom, ni le petit visage");
const rire = await mini(LINA, "reagir", { ami: ID.TOM, geste: "rire", role: "demon" });
const etat = (await mini(TOM, "etat")).carnet.amis.find((a) => a.id === ID.LINA);
vrai(rire.fil && !("sansGestes" in rire.fil && rire.fil.sansGestes) && etat.dernier.quoi !== "geste" && etat.nouveaux === 0, "Lina n'en sait rien ; chez Tom, aucun signal");
await t.click(".pm-points");
await t.click("text=Remettre les gestes");
await t.waitForSelector("[data-reaction]");
vrai(true, "il les remet quand il veut");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ la tomate et la poussée : tout va bien");
