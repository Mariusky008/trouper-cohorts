// 🎙️ LE PETIT CLIKME : SE PARLER EN LIVE (`docs/univers/live.md` § 6), contre le faux Supabase (0 $).
//
// Lina propose un live à Tom, qui refuse, puis accepte : leurs deux Mini-moi en grand, chaque bouche qui suit le son de l'autre
// téléphone, la question, le micro, changer de Mini-moi, raccrocher. Et ce que le serveur refuse : un adulte avec un mineur, un inconnu.
// (d'autres gens à chaque essai : le live d'un essai coupé en route continuerait)
import { randomBytes } from "node:crypto";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const sharp = (await import("sharp")).default;
const le = new Date(Date.now() - 60_000).toISOString();
const ne = (ans) => `${new Date().getFullYear() - ans}-01`;
// (de vrais visages : la bouche se trouve sur l'image)
const visage = (f) => sharp(`public/essai-live/${f}.jpg`).resize({ width: 480 }).webp().toBuffer();
const unique = randomBytes(4).toString("hex");
const [LINA, TOM, MAX] = ["lina", "tomm", "maxx"].map((x) => `essai-en-live-${x}-01234${unique}`);
const ID = { LINA: `1a7a${unique}`, TOM: `2b8b${unique}`, MAX: `3c9c${unique}` };
const ami = (id, prenom) => ({ id, prenom, le });
const carnet = (id, prenom, ans, role, amis, autres = []) => ({ id, prenom, ville: "Dax", naissance: ne(ans), role, roles: Object.fromEntries([role, ...autres].map((r) => [r, { le, par: "achat" }])), pretes: [role], amis });
await poserCarnet(LINA, carnet(ID.LINA, "Lina", 25, "ange", [ami(ID.TOM, "Tom"), ami(ID.MAX, "Max")], ["demon"]), { ange: await visage("elodie-ange"), demon: await visage("elodie-demon") });
await poserCarnet(TOM, carnet(ID.TOM, "Tom", 27, "demon", [ami(ID.LINA, "Lina")]), { demon: await visage("kilian-demon") });
await poserCarnet(MAX, carnet(ID.MAX, "Max", 16, "ange", [ami(ID.LINA, "Lina")]), { ange: await visage("kilian-ange") });
const avant = (await ia()).length;
const live = (j, a, faire, plus = {}) => mini(j, "live", { ami: a, faire, ...plus });
const lives = (r) => r.fil.messages.filter((m) => m.quoi === "live");

// ─── ce que le serveur refuse ───
const max = (await mini(LINA, "fil", { ami: ID.MAX })).fil;
vrai((await live(LINA, ID.MAX, "proposer")).statut === 403 && (await live(MAX, ID.LINA, "proposer")).statut === 403 && max.live.droit === "non" && !max.live.canal, "entre un adulte et un mineur, pas de live");
vrai((await live(TOM, ID.MAX, "proposer")).statut >= 400 && (await live(TOM, ID.LINA, "accepter", { message: "rien" })).statut === 404, "ni avec quelqu'un qui n'est pas son ami");
let r = await live(LINA, ID.TOM, "proposer");
const p1 = lives(r).at(-1);
vrai(p1.etat === "attend" && /^[\w-]{24}$/.test(p1.code) && (await live(LINA, ID.TOM, "accepter", { message: p1.id })).statut === 409, "proposé : une adresse à eux deux, et elle ne s'accepte pas elle-même");
r = await live(LINA, ID.TOM, "annuler", { message: p1.id });
vrai(lives(r).at(-1).etat === "manque" && !lives(r).at(-1).code && (await live(TOM, ID.LINA, "accepter", { message: p1.id })).statut === 409, "annulé : l'adresse disparaît, et il arrive trop tard");

// ─── à l'écran : deux téléphones ───
const b = await lancer({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const erreurs = [];
// (un seul contexte : sur cet ordinateur, leurs deux pages se font signe sans passer par internet)
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ["microphone"] });
const telephone = async (jeton, a) => {
  const p = await ctx.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon|INFO: Created TensorFlow/i.test(x.text()) && erreurs.push(x.text()));
  p.setDefaultTimeout(20_000);
  await p.goto(`${BASE}/m/${jeton}`, { waitUntil: "domcontentloaded" });
  await p.click("[data-onglet-mini=messages]");
  await p.click(`[data-fil="${a}"]`);
  await p.waitForSelector("[data-live-proposer]:not([disabled])");
  return p;
};
const lina = await telephone(LINA, ID.TOM);
const tom = await telephone(TOM, ID.LINA);
await lina.click("[data-live-proposer]");
await lina.waitForSelector("[data-choisir-pour-le-live]");
await lina.screenshot({ path: `${D}/mini-live-choix.png` });
await lina.click("[data-aller-en-live]");
await lina.waitForSelector("[data-live-carte=mienne]");
await tom.waitForSelector("[data-live-carte=recue]");
await tom.screenshot({ path: `${D}/mini-live-recu.png` });
vrai(true, "elle propose : la carte arrive chez Tom");
await tom.click("[data-refuser-live]");
await lina.waitForSelector("[data-live-ligne=non]");
vrai(!(await lina.locator("[data-live-carte]").count()) && (await lina.locator("[data-live-proposer]").isEnabled()), "« Pas maintenant » : son téléphone raccroche tout seul");

await lina.click("[data-live-proposer]");
await lina.click("[data-aller-en-live]");
await tom.click("[data-accepter-live]");
await tom.click("[data-aller-en-live]");
await Promise.all([lina, tom].map((p) => p.waitForSelector("[data-live=en-direct]")));
await Promise.all([lina, tom].map((p) => p.waitForFunction(() => document.querySelectorAll(".lv-tuile[data-traits=la] canvas").length === 2, null, { timeout: 45_000 })));
vrai(true, "accepté : ils sont en direct, et chaque téléphone a les deux visages");
const bougent = (p) =>
  p.evaluate(async () => {
    const max = [0, 0];
    const min = [1, 1];
    // (sans carte graphique, 7 images par seconde : un bip du faux micro tombe parfois entre deux ; on regarde jusqu'à 20 s)
    for (let i = 0; i < 400 && (i < 60 || max.some((x, k) => x - min[k] <= 0.15)); i++) {
      document.querySelectorAll(".lv-tuile canvas").forEach((c, k) => {
        const v = Number(c.dataset.ouverture ?? 0);
        max[k] = Math.max(max[k], v);
        min[k] = Math.min(min[k], v);
      });
      await new Promise((ok) => setTimeout(ok, 50));
    }
    return [max[0] - min[0], max[1] - min[1]];
  });
// (une toile refaite à chaque seconde clignoterait)
const memes = await tom.evaluate(async () => {
  const toiles = [...document.querySelectorAll(".lv-tuile canvas")];
  await new Promise((ok) => setTimeout(ok, 2500));
  return [...document.querySelectorAll(".lv-tuile canvas")].every((c, i) => c === toiles[i]);
});
vrai(memes, "les toiles restent les mêmes d'une seconde à l'autre");
const [bl, bt] = await Promise.all([bougent(lina), bougent(tom)]);
vrai([...bl, ...bt].every((x) => x > 0.15), `les quatre bouches s'ouvrent et se ferment (${[...bl, ...bt].map((x) => x.toFixed(2)).join(", ")})`);
await Promise.all([lina.screenshot({ path: `${D}/mini-live-lina.png` }), tom.screenshot({ path: `${D}/mini-live-tom.png` })]);

await tom.click("[data-poser-question]");
await lina.waitForSelector("[data-question]");
vrai((await lina.textContent("[data-question] p")) === (await tom.textContent("[data-question] p")), "la même question sur les deux téléphones");
await tom.click("[data-live-bouton=micro]");
await lina.getByText("Tom a coupé son micro").waitFor();
await tom.click("[data-live-bouton=micro]");
await lina.getByText("Tom a coupé son micro").waitFor({ state: "detached" });
vrai(true, "son micro coupé se voit de l'autre côté");
const image = () => tom.evaluate(() => document.querySelector(".lv-tuile canvas")?.parentElement?.querySelector("video")?.getAttribute("src"));
const decor = await image();
await lina.click("[data-live-bouton=changer]");
await lina.click("[data-live-en=demon]");
await lina.click("[data-aller-en-live]");
await tom.waitForFunction((d) => document.querySelector(".lv-tuile video")?.getAttribute("src") !== d, decor);
await tom.waitForFunction(() => document.querySelectorAll(".lv-tuile[data-traits=la] canvas").length === 2, null, { timeout: 45_000 });
vrai(true, "elle change de Mini-moi en plein live : Tom le voit");
await tom.screenshot({ path: `${D}/mini-live-change.png` });
await tom.click("[data-live-bouton=fin]");
await Promise.all([lina, tom].map((p) => p.waitForSelector("[data-live-ligne=fini]")));
await lina.waitForSelector(".lv-direct", { state: "detached" });
r = await mini(LINA, "fil", { ami: ID.TOM });
const fin = lives(r).at(-1);
vrai(fin.etat === "fini" && fin.secondes >= 3 && !fin.code, `Tom raccroche : fini des deux côtés (${fin.secondes} s), l'adresse disparaît`);
await lina.screenshot({ path: `${D}/mini-live-fini.png` });

// ─── il quitte la conversation pendant que ça sonne ───
await lina.click("[data-live-proposer]");
await lina.click("[data-aller-en-live]");
await tom.waitForSelector("[data-live-carte=recue]");
await lina.click(".pm-ret");
await tom.waitForFunction(() => !document.querySelector("[data-live-carte]"));
vrai(lives(await mini(TOM, "fil", { ami: ID.LINA })).at(-1).etat === "manque", "elle s'en va pendant que ça sonne : la proposition s'arrête");
vrai((await ia()).length === avant, "tout cela n'a rien coûté");
vrai(!erreurs.length, `aucune erreur à l'écran ${erreurs.slice(0, 3).join(" | ")}`);
await b.close();
