// 🚶 LE PETIT CLIKME, LOT MC7 : ses mouvements et la balade (`docs/univers/mini-clikme.md`), contre le faux Supabase, ses faux
// moteurs et son faux Stripe (rien ne coûte).
//
// Un cadenas gagné apprend « Il court vers toi » à son Démon (une image, une vidéo) ; « À reculons », payé 12 crédits, est la même
// vidéo à l'envers : rien de plus ne se tourne. Puis la balade : il marche dans sa vidéo, et le clip. Et la garde : sans
// cadenas, pas de mouvement ; raté, le cadenas revient.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { creer, ID_K, ia, mini, poser, poserCarnet, surScene, vrai } from "./mini-commun.mjs";

const JETON = "essai-mini-bala-0123456789abcdef";
const ID = "ffffffffffff";
const le = new Date(Date.now() - 3 * 86_400_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
await poserCarnet(JETON, { id: ID, prenom: "Kilian", ville: "Dax", role: "demon", roles: { demon: { le, par: "avis" } }, commerces: [{ site: ID_K, nom: "Chez Kilian", avis: "x", le }], retours: [{ site: ID_K, le: new Date().toISOString() }] }, { demon: costume("demon") });
const avant = await ia();
const faits = async () => (await ia()).slice(avant.length);
const etat = async () => (await mini(JETON, "etat")).carnet;

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", acceptDownloads: true })).newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  vrai(l <= 390 && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/balade-${nom}.png`, fullPage: true });
};
/** Une vraie petite vidéo tournée dans la page : un bonhomme rouge qui grandit sur le vert, ou un fond bleu. */
const tourner = (vert, ms) =>
  p.evaluate(
    async ([vert, ms]) => {
      const c = document.createElement("canvas");
      c.width = 360;
      c.height = 640;
      const g = c.getContext("2d");
      const debut = Date.now();
      const t = setInterval(() => {
        g.fillStyle = vert ? "#00ff00" : "#2060d0";
        g.fillRect(0, 0, 360, 640);
        if (!vert) return;
        const h = 200 + ((Date.now() - debut) / ms) * 220;
        g.fillStyle = "#d02020";
        g.fillRect(180 - h / 8, 560 - h, h / 4, h);
      }, 30);
      const r = new MediaRecorder(c.captureStream(30), { mimeType: "video/webm" });
      const m = [];
      r.ondataavailable = (e) => m.push(e.data);
      r.start();
      await new Promise((ok) => setTimeout(ok, ms));
      await new Promise((ok) => ((r.onstop = ok), r.stop()));
      clearInterval(t);
      return [...new Uint8Array(await new Blob(m).arrayBuffer())];
    },
    [vert, ms],
  ).then((x) => Buffer.from(x));

// ─── un cadenas gagné : il apprend à courir ───
await p.goto(`${BASE}/m/${JETON}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await surScene(p);
vrai((await p.locator("[data-mouvement][data-etat=ferme]").count()) === 3, "ses trois mouvements sont fermés");
await vue("1-fermes");
await p.click("[data-mouvement=court]");
await p.waitForSelector("[data-ouvrir-lequel=court][aria-pressed=true]");
await vue("2-lequel");
await p.click("[data-ouvrir-cadenas]");
await p.waitForSelector("[data-c-est-parti=balade]:disabled", { timeout: 40_000 });
await vue("3-il-s-entraine");
await p.waitForSelector("[data-il-sait-marcher=court]", { timeout: 40_000 });
await vue("3b-il-sait-marcher");
await surScene(p);
vrai((await p.locator("[data-mouvement=court][data-etat=pret]").count()) === 1, "il sait courir");
let f = await faits();
vrai(f.filter((x) => x.startsWith("GIMAGE")).length === 1 && f.filter((x) => x.startsWith("OMNI")).length === 1 && /360p/.test(f.find((x) => x.startsWith("OMNI"))), "une image et une petite vidéo, une seule fois");
vrai((await etat()).cles === 0 && (await mini(JETON, "ouvrir-mouvement", { mouvement: "dos" })).statut === 402, "le cadenas est pris : pas de deuxième mouvement sans en gagner un");
vrai((await mini(JETON, "ouvrir-mouvement", { mouvement: "voler" })).statut === 400, "un mouvement inconnu : refusé");

// ─── « à reculons », payé ───
await poser(`_credits/${ID}/offre-essai_12.json`, {});
await p.click("[data-mouvement=recule]");
await p.waitForSelector("[data-a-ouvrir=recule]");
await vue("3c-il-recule-avant-de-payer");
await p.click("[data-facon=achat]");
vrai((await p.locator("[data-prix]").count()) === 1, "un mouvement : 12 crédits, pas de lot");
await p.waitForSelector("[data-payer=credits]");
await vue("4-payer");
await p.click("[data-payer]");
await p.waitForSelector("[data-il-sait-marcher=recule]", { timeout: 60_000 });
f = await faits();
vrai(f.filter((x) => x.startsWith("OMNI")).length === 1 && f.filter((x) => x.startsWith("GIMAGE")).length === 1, "la même vidéo à l'envers : rien de plus ne se tourne");

// ─── la balade ───
await poser(`${ID}/roles/demon/loin/video.mp4`, await tourner(true, 2500), "video/mp4");
const rue = await tourner(false, 2000);
await p.reload({ waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await creer(p, "balade");
await p.waitForSelector("[data-toile][data-prete]");
await p.setInputFiles("[data-fichier-video]", { name: "rue.webm", mimeType: "video/webm", buffer: rue });
await p.waitForSelector("[data-autre-video]");
await p.waitForSelector("[data-partager]:not([disabled])", { timeout: 20_000 });
/** La hauteur du bonhomme rouge, dans la scène. */
const hauteur = () =>
  p.evaluate(() => {
    const c = document.querySelector("[data-toile]");
    const d = c.getContext("2d").getImageData(c.width / 2, 0, 1, c.height).data;
    let n = 0;
    let bas = 0;
    for (let y = 0; y < c.height; y++) if (d[y * 4] > 150 && d[y * 4 + 1] < 90 && d[y * 4 + 2] < 90) [n, bas] = [n + 1, y];
    return { n, bas, fond: [...c.getContext("2d").getImageData(30, 600, 1, 1).data] };
  });
const mesurer = async () => {
  const l = [];
  for (let i = 0; i < 12; i++) {
    l.push(await hauteur());
    await p.waitForTimeout(160);
  }
  return l;
};
await p.click("[data-marche=court]");
await p.waitForSelector("[data-marche=court][aria-pressed=true]");
await p.waitForSelector("[data-partager]:not([disabled])", { timeout: 20_000 });
let m = await mesurer();
const [mini0, maxi] = [Math.min(...m.map((x) => x.n)), Math.max(...m.map((x) => x.n))];
vrai(m[0].fond[2] > 150 && maxi > 300 && mini0 < maxi * 0.85, `il court vers toi, dans sa vidéo : il grandit (${mini0} à ${maxi})`);
vrai(Math.max(...m.map((x) => x.bas)) - Math.min(...m.map((x) => x.bas)) < 30, "ses pieds restent au sol");
await p.click("[data-marche=recule]");
await p.waitForSelector("[data-partager]:not([disabled])", { timeout: 20_000 });
m = await mesurer();
vrai(Math.max(...m.map((x) => x.n)) - Math.min(...m.map((x) => x.n)) < 25, "à reculons : toujours à la même distance");
await vue("5-la-balade");
await p.click("[data-partager]");
await p.waitForSelector("[data-clip]", { timeout: 40_000 });
await p.waitForSelector("[data-garde]");
await vue("6-le-clip");
vrai((await etat()).souvenirs[0].scene.idee === "balade", "la balade est dans ses souvenirs");

// ─── tout effacer ───
await mini(JETON, "effacer");
vrai((await mini(JETON, "etat")).statut === 404, "tout effacer : ses mouvements partent avec lui");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🚶 Le petit ClikMe, lot 7, la balade : tout est bon.");
