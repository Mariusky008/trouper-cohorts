// 🦸 LE PETIT CLIKME : LE HÉROS, LE SHOWMAN, LE DÉTECTIVE (`docs/univers/album.md` § 18, lot 3), contre le faux Supabase (0 $).
//
// Le Héros de Lina emmène l'Ange de Tom : une seule vidéo pour les deux, le ciel, puis ils se rassoient. Le Showman lui fait une ovation,
// le Détective sort sa loupe, et le Héros de Tom attrape la tomate. Puis les gardes : cinq amis au plus, « Tu as lu » seulement sans
// réponse, plus amis = plus de vol. `ESSAI_RUSHES=<dossier>` : avec de vraies vidéos.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, vrai } from "./mini-commun.mjs";
import { tourner } from "./mini-rushes.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM] = ["lina", "tomm"].map((x) => `essai-lesvols-${x}-0123456789abc`);
const ID = { LINA: "5e5e5e5e5e5e", TOM: "6f6f6f6f6f6f" };
const ami = (id, prenom) => ({ id, prenom, le });
const tous = ["demon", "heros", "showman", "detective"];
const roles = (...r) => Object.fromEntries(r.map((x) => [x, { le, par: "achat" }]));
const adulte = { naissance: "1990-04", ville: "Dax", essaiGestes: true };
await poserCarnet(LINA, { ...adulte, id: ID.LINA, prenom: "Lina", role: "heros", roles: roles(...tous), pretes: ["heros"], amis: [ami(ID.TOM, "Tom")] }, Object.fromEntries(tous.map((r) => [r, costume(r)])));
await poserCarnet(TOM, { ...adulte, id: ID.TOM, prenom: "Tom", role: "ange", roles: roles("ange", "heros"), pretes: ["heros", "ange"], amis: [ami(ID.LINA, "Lina")] }, { ange: costume("ange"), heros: costume("heros") });
const avant = (await ia()).length;
const films = async () => (await ia()).slice(avant).filter((x) => x.startsWith("OMNI"));
const reagir = (geste, role) => mini(LINA, "reagir", { ami: ID.TOM, geste, role });
const mot = (j, id, texte) => mini(j, "mot", { ami: id, texte });
const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const telephone = async (o = {}) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  return p;
};
const ouvrir = async (p, jeton, id) => {
  await p.goto(`${BASE}/m/${jeton}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click(`[data-fil="${id}"]`);
  await p.waitForSelector("[data-plus]");
};
/** Plus rien ne se joue, ni ne va suivre. */
const calme = (p) =>
  p.waitForFunction(
    () => {
      window.__la = document.querySelector("[data-rush-geste]") ? 0 : (window.__la ?? 0) + 1;
      return window.__la > 4;
    },
    null,
    { timeout: 40_000, polling: 200 },
  );
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/vol-${nom}.png` });
};
/** (avec les vraies vidéos : de quoi regarder tout le geste) */
const film = async (p, nom, pas, n) => {
  for (let k = 0; process.env.ESSAI_RUSHES && k < n; k++) {
    await p.screenshot({ path: `${D}/vol-${nom}-${k}.png`, clip: { x: 0, y: 0, width: 390, height: 420 } });
    await p.waitForTimeout(pas);
  }
};

const l = await telephone();
await mot(TOM, ID.LINA, "Je ne saute pas sans toi.");
await ouvrir(l, LINA, ID.TOM);
const sait = async (role) => {
  if (role !== "heros") await l.click(`[data-changer=${role}]`);
  await l.waitForSelector(`[data-changer=${role}][aria-pressed=true]`);
  return l.locator("[data-geste]").evaluateAll((x) => x.map((y) => y.dataset.geste).join());
};
await l.click("[data-reagir]");
vrai((await sait("heros")) === "rire,bisou,vol" && (await sait("showman")) === "rire,bisou,bravo" && (await sait("detective")) === "rire,bisou,louche", "chacun sait ce qui est à lui ; « Tu as lu » n'est pas là : c'est à elle de répondre");
await l.waitForTimeout(300);
await vue(l, "1-bibliotheque");
vrai((await reagir("vu", "detective")).statut === 409, "« Tu as lu » : Tom a déjà parlé");

// ─── le vol ───
const v1 = await reagir("vol", "heros");
vrai(v1.fil.messages.at(-1).effet.quoi === "envol" && v1.fil.messages.at(-1).attend, "le vol se prépare");
await l.waitForTimeout(1200);
vrai((await films()).length === 1 && /superhero on the LEFT and another/.test((await films())[0]), "une seule vidéo pour les deux");
const envol = `${ID.LINA}/gestes/heros-envol-${ID.TOM}-ange`;
for (let k = 0; k < 20 && !(await reagirPret()); k++) await l.waitForTimeout(300);
async function reagirPret() {
  return (await mini(LINA, "fil", { ami: ID.TOM })).fil.messages.at(-1).clip;
}
vrai(await reagirPret(), "elle arrive");
const poses = [[envol, "ange", "envol"], [`${ID.LINA}/gestes/showman-fete`, "showman", "fete"], [`${ID.TOM}/gestes/ange-salue`, "ange", "salue"], [`${ID.LINA}/gestes/detective-loupe`, "detective", "loupe"], [`${ID.LINA}/gestes/demon-tomate`, "demon", "tomate"], [`${ID.TOM}/gestes/heros-attrape`, "heros", "attrape"]];
for (const [chemin, role, rush] of poses) await poser(`${chemin}.mp4`, await tourner(l, role, rush), "video/mp4");
await ouvrir(l, LINA, ID.TOM);
await l.click("[data-reaction=vol]");
await l.waitForSelector(".pm-duo.envole");
const pose = await l.evaluate(() => {
  const c = document.querySelector("[data-rush-geste=envol]");
  const { width, height } = c;
  const d = c.getContext("2d").getImageData(0, 0, width, height).data;
  let [bas, vert] = [0, 0];
  for (let k = 0; k < d.length; k += 4) {
    if (d[k + 3] < 60) continue;
    bas = Math.floor(k / 4 / width);
    if (d[k + 1] > Math.max(d[k], d[k + 2]) + 40) vert++;
  }
  const [q, r] = [c.getBoundingClientRect(), document.querySelector(".pm-duo").getBoundingClientRect()];
  return { bas: Math.round(q.top + ((bas + 1) / height) * q.height - r.bottom), centre: Math.round(q.left + q.width / 2 - r.left - r.width / 2), vert };
});
vrai(Math.abs(pose.bas) < 24 && Math.abs(pose.centre) < 40 && !pose.vert, `les deux partent de leur place (${JSON.stringify(pose)})`);
await film(l, "heros", 330, 16);
await l.waitForFunction(() => document.querySelector("[data-dans-le-ciel]")?.style.opacity === "1", null, { timeout: 10_000 }).catch(() => process.env.ESSAI_RUSHES || vrai(false, "ils traversent le ciel"));
if (!process.env.ESSAI_RUSHES) await vue(l, "2-dans-le-ciel");
await calme(l);
vrai(!(await l.locator(".pm-duo.envole").count()), "ils sont rassis");

// ─── l'ovation, la loupe ───
await mot(TOM, ID.LINA, "Le bus est au coin de la rue.");
vrai((await reagir("bravo", "showman")).fil && (await reagir("louche", "detective")).fil, "ni l'ovation ni la loupe n'attendent une réponse");
await mot(LINA, ID.TOM, "Tu me ramènes ?");
vrai((await reagir("vu", "detective")).fil?.messages.at(-1).sur, "« Tu as lu » se pose sur ce qu'elle lui a écrit");
await l.waitForTimeout(900);
vrai((await films()).length === 1, "déjà filmés : rien ne se repaie");
await reagir("bravo", "showman");
const t = await telephone();
await ouvrir(t, TOM, ID.LINA);
await t.waitForSelector("[data-reaction=vu]");
await calme(t);
await t.click("[data-reaction=vu]");
await t.waitForSelector(".pm-bulle.dite");
vrai((await t.innerText(".pm-bulle.dite")).includes("pas répondu") && (await t.locator("[data-rush-geste]").evaluate((c) => c.style.transform)) === "scaleX(-1)", "chez Tom : le Détective se penche vers lui, et le dit");
await film(t, "loupe", 330, 8);
await vue(t, "3-tu-as-lu");
await calme(t);
await t.click("[data-reaction=bravo]");
await t.waitForSelector(".pm-projo");
await film(t, "bravo", 330, 8);
await vue(t, "4-bravo");
await calme(t);

// ─── le Héros de Tom attrape la tomate ───
await mini(TOM, "role", { role: "heros" });
vrai((await reagir("tomate", "demon")).fil?.messages.at(-1).effet?.quoi === "attrape", "un Héros ne la prend pas : il l'attrape");
await ouvrir(l, LINA, ID.TOM);
await l.waitForSelector("[data-reaction=tomate][data-clip=pret]");
await calme(l);
await l.click("[data-reaction=tomate]");
await l.waitForSelector(".pm-splatch");
vrai((await l.innerText(".pm-splatch")).toLowerCase().includes("hop"), "Hop !");
await film(l, "attrape", 250, 8);
await vue(l, "5-attrape");
await calme(l);

// ─── les gardes ───
for (let k = 0; k < 4; k++) await poser(`${ID.LINA}/gestes/heros-envol-aaaaaaaaaaa${k}-ange-1.json`, { le });
await mini(TOM, "role", { role: "ange" });
await mot(TOM, ID.LINA, "Encore !");
vrai((await reagir("vol", "heros")).fil, "Tom est l'un des cinq : il peut repartir");
await poser(`${ID.LINA}/gestes/heros-envol-aaaaaaaaaaa4-ange-1.json`, { le });
await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${envol}.mp4`).then((r) => vrai(r.ok, "leur vol est gardé"));
await mini(TOM, "quitter-ami", { ami: ID.LINA });
vrai(!(await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${envol}.mp4`)).ok, "plus amis : le vol où l'on voit Tom s'en va");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ le Héros, le Showman, le Détective : tout va bien");
