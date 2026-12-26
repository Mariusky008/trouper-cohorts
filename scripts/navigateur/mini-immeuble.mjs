// 🏢 LE PETIT CLIKME : « L'IMMEUBLE QUI S'ALLUME » (`docs/univers/album.md` § 31), contre le faux Supabase (rien ne se génère, 0 €).
//
// Lina choisit Tom dans la surprise même, l'immeuble écrit son prénom, puis son mot ; Tom touche sa fenêtre. Une amie sans ClikMe le
// reçoit par un lien. Jade n'a aucun ami : elle donne un prénom.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, JADE] = ["lina", "tomm", "jade"].map((x) => `essai-immeuble-${x}-0123456789ab`);
const ID = { LINA: "1a2a1a2a1a2a", TOM: "2b3b2b3b2b3b", JADE: "3c4c3c4c3c4c" };
const naissance = `${new Date().getFullYear() - 25}-01`;
await poserCarnet(LINA, { id: ID.LINA, prenom: "Lina", ville: "Dax", naissance, role: "normal", roles: { normal: { le, par: "achat" }, ange: { le, par: "achat" } }, amis: [{ id: ID.TOM, prenom: "Tom", le }] }, { normal: costume("normal"), ange: costume("ange") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", naissance, role: "demon", roles: { demon: { le, par: "achat" } }, amis: [{ id: ID.LINA, prenom: "Lina", le }] }, { demon: costume("demon") });
await poserCarnet(JADE, { id: ID.JADE, prenom: "Jade", ville: "Dax", naissance, role: "normal", roles: { normal: { le, par: "achat" } } }, { normal: costume("normal") });
const avant = (await ia()).length;

const b = await lancer({ matin: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
/** Un téléphone, le jour de l'immeuble. */
const page = async (o = {}) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o });
  const n = Math.floor(Date.parse(`${new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" })}T12:00:00Z`) / 86_400_000);
  await ctx.addInitScript((ms) => {
    const Vraie = Date;
    window.Date = class extends Vraie {
      constructor(...a) {
        super(...(a.length ? a : [Vraie.now() + ms]));
      }
      static now() {
        return Vraie.now() + ms;
      }
    };
  }, ((5 - (n % 6) + 6) % 6) * 86_400_000);
  const p = await ctx.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => (x.type() === "error" || /\[matin\]|THREE/.test(x.text())) && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text().slice(0, 600)));
  return p;
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/immeuble-${nom}.png` });
};
const finie = (p) => p.waitForSelector("[data-matin=immeuble][data-etat=fini]", { timeout: 90_000 });
const sharp = (await import("sharp")).default;
/** Combien de points très clairs dans le haut de l'immeuble : ses fenêtres écrivent. */
const allumees = async (p) => {
  const { width: w, height: h } = p.viewportSize();
  const zone = { x: Math.round(Math.max(0, w / 2 - 170)), y: Math.round(h * 0.28), width: 340, height: Math.round(h * 0.4) };
  const { data, info } = await sharp(await p.screenshot({ clip: zone })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += info.channels) if (data[i] > 225 && data[i + 1] > 170) n++;
  return n;
};
const ecrit = async (p, quoi) => {
  for (let i = 0; i < 60; i++) {
    if ((await allumees(p)) > 250) return vrai(true, quoi);
    await p.waitForTimeout(700);
  }
  vrai(false, quoi);
};

// ─── Lina choisit Tom, écrit, envoie ───
const chezLina = async () => {
  const l = await page();
  await l.goto(`${BASE}/m/${LINA}`, { waitUntil: "domcontentloaded" });
  await finie(l);
  await l.waitForSelector("[data-immeuble=qui]");
  vrai(/J’allume qui/.test(await l.innerText("[data-dit]")), "son Mini-moi demande : « J'allume qui, là-haut ? »");
  await vue(l, "1-qui");
  await l.click(`[data-matin-a="${ID.TOM}"]`);
  await l.waitForSelector("[data-immeuble=mot]");
  vrai((await l.getAttribute("[data-immeuble-mot]", "placeholder")) === "Ton mot pour Tom" && (await l.locator("[data-immeuble-voix]").count()) === 1, "un mot pour Tom, ou sa voix");
  await ecrit(l, "l'immeuble écrit son prénom");
  await vue(l, "2-tom");
  await l.fill("[data-immeuble-mot]", "Connard");
  await l.click("[data-immeuble-envoyer]");
  await l.waitForSelector("[data-immeuble=mot] [role=alert]");
  vrai(true, "un gros mot ne part pas, et il sait pourquoi");
  await l.fill("[data-immeuble-mot]", "Bonne journée à toi ❤️");
  await l.waitForTimeout(3000);
  await vue(l, "3-mot");
  // (« C'est parti » ne reste que 2,6 s : une page très lente peut le montrer entre deux regards)
  await l.evaluate(() => {
    new MutationObserver(() => (window.__etat ||= document.querySelector(".pm-mt-etat")?.innerText)).observe(document.body, { childList: true, subtree: true });
  });
  await l.click("[data-immeuble-envoyer]");
  await l.waitForFunction(() => window.__etat);
  vrai(/parti chez Tom/.test(await l.evaluate(() => window.__etat)), "« C'est parti chez Tom ! »");
  await l.waitForTimeout(1200);
  await vue(l, "4-toit");
  await l.waitForSelector("[data-conversation] [data-piece=matin]", { timeout: 20_000 });
  const { piece } = (await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.at(-1);
  vrai(piece.quoi === "matin" && piece.matin === "immeuble" && piece.pour === "Tom" && piece.acteurs[0].role === "ange" && piece.mot === "Bonne journée à toi ❤️", "Tom le reçoit, avec l'Ange de Lina, son prénom et son mot");
  await vue(l, "5-conversation");
  await l.context().close();

  // ─── Tom touche sa fenêtre ───
  const t = await page({ viewport: { width: 360, height: 640 } });
  await t.goto(`${BASE}/m/${TOM}#messages`, { waitUntil: "networkidle" });
  await t.click(`[data-fil="${ID.LINA}"]`);
  await t.click("[data-piece=matin]");
  await t.waitForFunction(() => /Touche ta fenêtre/.test(document.querySelector("[data-dit].la")?.innerText ?? ""), null, { timeout: 60_000 });
  await vue(t, "6-touche-ta-fenetre");
  await t.mouse.click(180, 180);
  await ecrit(t, "il touche sa fenêtre : l'immeuble écrit pour lui");
  await finie(t);
  await vue(t, "7-tom-toit");
  await t.context().close();
};
// ─── Jade, sans ami : un prénom, un mot, puis un lien ───
const chezJade = async () => {
  const j = await page();
  await j.goto(`${BASE}/m/${JADE}`, { waitUntil: "domcontentloaded" });
  await finie(j);
  await j.fill("[data-immeuble-nom]", "Emma");
  await j.click("[data-immeuble-allumer]");
  await j.waitForSelector("[data-immeuble=mot]");
  await ecrit(j, "sans ami : elle donne un prénom, l'immeuble l'écrit");
  await j.setViewportSize({ width: 1280, height: 800 });
  await j.waitForTimeout(500);
  await vue(j, "8-ordinateur");
  await j.setViewportSize({ width: 390, height: 844 });
  await j.click("[data-immeuble-idee='2']");
  await j.click("[data-immeuble-envoyer]");
  await j.waitForSelector("[data-matin-joint]");
  vrai((await j.inputValue(".pm-message textarea")) === "Je pense à toi", "son mot la suit jusqu'au lien");
  await j.evaluate(() => {
    navigator.share = (x) => ((window.__part = x), Promise.resolve());
    navigator.canShare = () => true;
  });
  await j.waitForFunction(() => !document.querySelector("[data-envoyer-a-un-ami]").disabled);
  await j.click("[data-envoyer-a-un-ami]");
  await j.waitForFunction(() => window.__part);
  const lettre = /\/m\/mot\/([\w-]+)/.exec(await j.evaluate(() => `${window.__part.text ?? ""} ${window.__part.url ?? ""}`))?.[1];
  await j.context().close();
  const a = await page();
  await a.goto(`${BASE}/m/mot/${lettre}`, { waitUntil: "networkidle" });
  await a.click("[data-ouvrir-la-surprise]");
  await a.waitForFunction(() => /Touche ta fenêtre/.test(document.querySelector("[data-dit].la")?.innerText ?? ""), null, { timeout: 60_000 });
  await a.mouse.click(195, 250);
  await a.waitForTimeout(700);
  await vue(a, "9-emma-fenetre");
  await ecrit(a, "Emma, sans compte : son prénom sur sa vitre, et le mot de Jade");
  await finie(a);
  await vue(a, "10-emma");
  await a.context().close();
};
// (en local, la première fois, `next dev` recharge la page de Lina quand Jade en ouvre une nouvelle : relancer. La CI joue la version construite.)
await Promise.all([chezLina(), chezJade()]);

vrai((await ia()).length === avant, "aucune IA");
vrai(!erreurs.length, `aucune erreur dans la page (${erreurs.slice(0, 3).join(" | ")})`);
await b.close();
