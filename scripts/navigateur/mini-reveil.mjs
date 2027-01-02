// ⏰ LE PETIT CLIKME : TON RÉVEIL (`docs/univers/reveil.md`), contre le faux Supabase (0 $).
//
// Kilian le trouve sur le muret, règle l'heure, choisit qui le réveille, essaie les onze pouvoirs ; puis la nuit, l'heure qui arrive,
// « Encore 5 minutes », le pouvoir, et Messages. Et la page qui se recharge pendant la nuit, l'heure passée depuis longtemps.
// (l'attente d'une nuit : l'heure gardée sur le téléphone est ramenée à maintenant)
import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const unique = randomBytes(4).toString("hex");
const K = `essai-son-reveil-012345-${unique}`;
const le = new Date(Date.now() - 60_000).toISOString();
const TOUS = ["normal", "ange", "demon", "heros", "detective", "showman", "vieux", "bebe", "zombie"];
// (le Super et la Diva ne sont pas à lui : on les essaie ; et le Super, à lui, filmerait ses pouvoirs)
const IMAGES = process.env.ESSAI_REVEIL_IMAGES;
const image = (r) => fs.readFileSync(IMAGES && fs.existsSync(`${IMAGES}/${r}.webp`) ? `${IMAGES}/${r}.webp` : `public/mini/costumes/${r}.webp`);
await poserCarnet(K, { id: `4d1d${unique}`, prenom: "Kilian", ville: "Dax", naissance: "1996-01", role: "normal", roles: Object.fromEntries(TOUS.map((r) => [r, { le, par: "achat" }])) }, Object.fromEntries(TOUS.map((r) => [r, image(r)])));
const avant = (await ia()).length;

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const erreurs = [];
const ouvrir = async (largeur = 390, hauteur = 844) => {
  const ctx = await b.newContext({ viewport: { width: largeur, height: hauteur }, locale: "fr-FR", deviceScaleFactor: 1, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  p.setDefaultTimeout(20_000);
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => (x.type() === "error" || /réveil\]/.test(x.text())) && !/Failed to load resource|favicon|INFO: Created TensorFlow/i.test(x.text()) && erreurs.push(x.text()));
  await p.goto(`${BASE}/m/${K}#messages`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("[data-place-du-reveil]");
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(300);
  const mal = await p.evaluate(() => {
    const dehors = [...document.querySelectorAll(".rv button,.rv-nuit button,.rv-dit,.rv-titre")].filter((e) => !e.closest(".rv-choix")).filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1);
    });
    return (document.documentElement.scrollWidth > innerWidth ? "la page déborde " : "") + dehors.map((e) => e.textContent || e.className).join(" | ");
  });
  vrai(!mal && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple » ${mal}`);
  await p.screenshot({ path: `${D}/reveil-${nom}.png` });
};
const etat = (p, v) => p.waitForSelector(`[data-reveil=${v}]`);
const garde = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), `clikme-reveil-${K}`);
/** L'heure gardée devient « il y a `s` secondes ». */
const avancer = (p, s = 1) => p.evaluate(([k, x]) => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), quand: Date.now() - x * 1000 })), [`clikme-reveil-${K}`, s]);
/** Joue un pouvoir jusqu'au bout, comme un doigt pressé. */
const jusquAuBout = async (p, role, photo) => {
  const fin = Date.now() + 40_000;
  let pris = false;
  while (Date.now() < fin && (await p.locator("[data-reveil=pouvoir]").count())) {
    if (await p.locator(".rv-toile.la").count()) {
      if (photo) await p.screenshot({ path: `${D}/reveil-pouvoir-${role}.png` });
      const { width: w, height: h } = p.viewportSize();
      await p.mouse.move(20, h * 0.1);
      await p.mouse.down();
      for (let y = 0.1; y < 0.8; y += 0.08) await p.mouse.move(Math.round(y * 100) % 16 ? w - 20 : 20, h * y, { steps: 6 });
      await p.mouse.up();
    } else if (photo && !pris && (await p.locator("[data-reveil-bouton]").count())) {
      pris = true;
      await p.screenshot({ path: `${D}/reveil-pouvoir-${role}.png` });
    }
    await p.evaluate(() => [...document.querySelectorAll("[data-reveil=pouvoir] [data-reveil-bouton]:not(:disabled)")].at(-1)?.click());
    await p.waitForTimeout(120);
  }
  return !(await p.locator("[data-reveil=pouvoir]").count());
};

// ─── le soir ───
const p = await ouvrir();
vrai(/Réveil/.test(await p.innerText("[data-place-du-reveil]")), "sa place est sur le muret, à côté de lui");
await vue(p, "1-muret");
await p.click("[data-place-du-reveil]");
await etat(p, "regle");
vrai((await p.getAttribute("[data-reveil]", "data-reveille-par")) === "demon", "sans rien choisir, c'est son Démon qui réveille");
await p.click("[data-plus-tard]");
await p.click("[data-reveil-en=heros]");
vrai((await p.inputValue("[data-heure-du-reveil]")) === "07:05" && /t’arrache la couette/.test(await p.innerText(".rv-bas")), "cinq minutes plus tard, et chacun dit son pouvoir");
await vue(p, "2-regle");
await p.click("[data-reveil-en=diva]");
vrai((await p.locator("[data-garder-pour-le-reveil]").count()) === 1 && !(await p.locator("[data-bonne-nuit]").count()), "la Diva n'est pas à lui : il peut essayer son pouvoir, puis la garder");
await vue(p, "3-pas-a-lui");

// ─── les onze pouvoirs, pour voir ───
const essayer = async (page, roles) => {
  for (const r of roles) {
    await page.click(`[data-reveil-en=${r}]`);
    await page.click("[data-essayer-son-pouvoir]");
    const fini = await jusquAuBout(page, r, true);
    vrai(fini && (await page.locator("[data-reveil=regle]").count()) === 1, `le pouvoir « ${r} » se joue jusqu'au bout, et rend la main`);
  }
};
const petit = await ouvrir(360, 640);
await petit.click("[data-place-du-reveil]");
await etat(petit, "regle");
await vue(petit, "4-petit-ecran");
await Promise.all([essayer(p, ["normal", "ange", "demon", "heros", "detective", "showman"]), essayer(petit, ["vieux", "bebe", "zombie", "diva", "super", "demon"])]);

// ─── la nuit, puis l'heure ───
await p.click("[data-reveil-en=heros]");
await p.click("[data-bonne-nuit]");
await etat(p, "nuit");
let r = await garde(p);
const sonne = new Date(r.quand);
vrai(r.quand > Date.now() && r.quand <= Date.now() + 86_400_000 && sonne.getHours() === 7 && sonne.getMinutes() === 5, "il sonnera à la prochaine 7 h 05");
await vue(p, "5-nuit");
await p.reload({ waitUntil: "domcontentloaded" });
await etat(p, "nuit");
vrai(true, "la page se recharge pendant la nuit : elle y revient toute seule");
await avancer(p);
await etat(p, "sonne");
await p.waitForSelector("[data-il-dit]");
await vue(p, "6-sonne");
await p.click("[data-encore]");
await etat(p, "nuit");
r = await garde(p);
vrai(r.encore && Math.abs(r.quand - Date.now() - 300_000) < 5_000, "« Encore 5 minutes » : cinq vraies minutes");
await vue(p, "7-encore");
await avancer(p);
await p.click("[data-c-est-bon]");
await etat(p, "pouvoir");
vrai(await jusquAuBout(p, "heros", false), "puis son pouvoir, une seule fois");
await etat(p, "fin");
vrai((await garde(p)).quand === 0, "il est éteint");
await p.waitForSelector("[data-place-du-reveil='07:05']");
vrai(/7\sh\s05/.test(await p.innerText("[data-place-du-reveil]")), "de retour dans Messages, sa place garde son heure");
await vue(p, "8-muret-regle");

// ─── il se lève tout de suite ; il arrête ; l'heure est passée depuis longtemps ───
await p.click("[data-place-du-reveil]");
await p.click("[data-bonne-nuit]");
await avancer(p);
await p.click("[data-debout]");
await etat(p, "fin");
await p.waitForSelector("[data-place-du-reveil]");
await p.click("[data-place-du-reveil]");
await p.click("[data-bonne-nuit]");
await p.click("[data-arreter-le-reveil]");
await etat(p, "regle");
vrai((await garde(p)).quand === 0, "« Arrêter le réveil » l'éteint");
await p.click("[data-bonne-nuit]");
await avancer(p, 7200);
await etat(p, "regle");
vrai((await garde(p)).quand === 0, "deux heures après, il ne sonne plus pour rien");
const grand = await ouvrir(1264, 800);
await vue(grand, "9-ordinateur-muret");
await grand.click("[data-place-du-reveil]");
await etat(grand, "regle");
await vue(grand, "10-ordinateur");

vrai((await ia()).length === avant && (await mini(K, "etat")).carnet.roles.length === TOUS.length, "aucune image, aucune vidéo, aucun appel d'IA");
vrai(!erreurs.length, `aucune erreur dans la page ${erreurs.slice(0, 3).join(" | ")}`);
await b.close();
