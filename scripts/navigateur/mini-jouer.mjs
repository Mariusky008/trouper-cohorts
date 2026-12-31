// ✨ LE PETIT CLIKME : « CRÉER » EN PLEIN ÉCRAN (`docs/univers/album.md` § 33), contre le faux Supabase (rien ne coûte).
//
// Zoé a son Ange, son Démon et « Moi » : huit idées qu'on fait glisser, une seule page. Partout, la bulle est au-dessus de la tête, et le
// gros bouton sous ses jambes, sans rien cacher : sur un téléphone, un petit téléphone, un ordinateur.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { creer, ia, poserCarnet, surScene, vrai, versCreer } from "./mini-commun.mjs";

const ZOE = "essai-jouer-zoe-00123456789abcde";
const le = new Date().toISOString();
const images = Object.fromEntries(["normal", "ange", "demon"].map((r) => [r, fs.readFileSync(`public/mini/costumes/${r}.webp`)]));
const vieux = { id: "aaaaaaaaaa", le: new Date(Date.now() - 7 * 86_400_000).toISOString(), lieu: "", phrase: "Bonjour", role: "ange" };
await poserCarnet(ZOE, { id: "acacacacacac", prenom: "Zoé", ville: "Dax", role: "ange", roles: Object.fromEntries(Object.keys(images).map((r) => [r, { le, par: "achat" }])), souvenirs: [vieux] }, images);
const avant = (await ia()).length;

const b = await lancer();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  await p.waitForTimeout(350);
  const { width, height } = p.viewportSize();
  const m = await p.evaluate(() => {
    const vu = [...document.querySelectorAll("[data-toile]")].find((t) => !t.closest("[aria-hidden=true]"));
    const [bouton, menu, titre] = ["[data-c-est-parti]", ".pm-nav", ".pm-cr h1"].map((s) => document.querySelector(s).getBoundingClientRect());
    const bas = innerHeight;
    return { large: document.documentElement.scrollWidth, haut: document.documentElement.scrollHeight, ecart: Number(vu.dataset.ecart), menu: bas - bouton.bottom, cache: menu.height === 0 || menu.right < bouton.left, titre: titre.top };
  });
  vrai(m.large <= width && m.haut <= height + 1 && m.ecart >= 0 && m.ecart < 60 && m.menu >= 0 && m.cache && m.titre >= 0, `${nom} (${width}×${height}) : tout tient, la bulle sur sa tête, le gros bouton en bas, le menu jamais dessous ${JSON.stringify(m)}`);
  await p.screenshot({ path: `${D}/creer-${nom}.png` });
};
const IDEES = ["photo", "video", "balade", "dispute", "verdict", "pensee", "question", "choix"];
const devant = async (idee) => {
  await p.click(`[data-idee=${idee}]`);
  await p.waitForSelector(`[data-c-est-parti=${idee}]`);
  await p.waitForFunction(() => [...document.querySelectorAll("[data-toile]")].some((t) => !t.closest("[aria-hidden=true]") && "prete" in t.dataset), null, { timeout: 20_000 });
};

await p.goto(`${BASE}/m/${ZOE}`, { waitUntil: "networkidle" });
await versCreer(p);
await p.waitForSelector("[data-c-est-parti=photo]");
vrai((await p.locator("[data-onglet-mini]").evaluateAll((x) => x.map((y) => y.dataset.ongletMini).join())) === "messages,minis,moi" && !/jouer/i.test(await p.innerText("body")), "trois onglets : « Créer » est dans Messages ; plus aucun « Jouer » à l'écran");
vrai((await p.locator("[data-idee]").evaluateAll((x) => x.map((y) => y.dataset.idee).join())) === IDEES.join() && (await p.locator("[data-idee][data-ferme]").count()) === 1, "huit idées ; seule la balade attend son mouvement");
for (const [l, h, nom] of [[390, 844, "telephone"], [360, 640, "petit"], [1264, 830, "ordinateur"]]) {
  await p.setViewportSize({ width: l, height: h });
  for (const idee of nom === "telephone" ? IDEES : ["photo", "dispute", "question"]) {
    await devant(idee);
    await vue(`${nom}-${idee}`);
  }
}
const cote = await p.evaluate(() => document.querySelector("[data-c-est-parti]").getBoundingClientRect().left - [...document.querySelectorAll("[data-toile]")].find((t) => !t.closest("[aria-hidden=true]")).getBoundingClientRect().right);
vrai(cote >= 20, "sur un ordinateur : la scène à gauche, le choix à droite");
await p.setViewportSize({ width: 390, height: 844 });

// ─── qui est sur la scène ───
await surScene(p, "demon");
await p.waitForSelector("[data-qui-joue=demon]");
vrai(!(await p.locator("[data-qui-sur-la-scene]").count()), "le Démon prend la scène, la feuille se ferme");
await surScene(p, "heros");
await p.waitForSelector("[data-a-ouvrir=heros]");
await p.screenshot({ path: `${D}/creer-heros-ferme.png` });
vrai((await p.locator("[data-facon=achat]").count()) === 1, "le Héros, fermé : on le voit dans sa ville, puis comment l'avoir");
await p.getByRole("button", { name: "Retour" }).click();

// ─── la balade fermée : on la voit avant de payer ───
await creer(p, "balade");
await p.waitForSelector("[data-a-ouvrir=dos]");
await p.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });
await p.click("[data-autre-cible=recule]");
await p.waitForSelector("[data-a-ouvrir=recule]");
await p.waitForTimeout(500);
await p.screenshot({ path: `${D}/creer-balade-fermee.png` });
vrai(/12\scrédits \(3\s€\)/.test(await p.innerText("[data-facon=achat]")), "il marche dans la rue, puis 12 crédits");
vrai((await ia()).length === avant && !erreurs.length, `0 $, aucune erreur ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✨ « Créer » : tout va bien");
