// 🌟 LE PETIT CLIKME : LE SUPER MINI-MOI (`docs/univers/super-mini-moi.md`), contre le faux Supabase, ses faux moteurs et son faux Stripe (0 $).
//
// Rose le prend (40 crédits, seul, sans cadenas ni offre) : une image, puis il s'entraîne (deux images, sept vidéos, une seule fois). Dans sa
// conversation avec Tom, elle touche un message : le soulever, le casser, se moquer. Chez Tom, il s'envole de l'autre place. Puis les
// gardes. `ESSAI_RUSHES=<dossier>` : avec de vraies vidéos (envolee, vole, atterrit, porte, poing, gna, splatch .mp4) et `super.webp`.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, surScene, vrai } from "./mini-commun.mjs";
import { tournerSuper } from "./mini-rushes.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const REELS = process.env.ESSAI_RUSHES;
const [ROSE, TOM] = ["rose", "tomm"].map((x) => `essai-super-${x}-0123456789abcde`);
const ID = { ROSE: "8a8a8a8a8a8a", TOM: "9b9b9b9b9b9b" };
const roles = (...r) => Object.fromEntries(r.map((x) => [x, { le, par: "achat" }]));
const adulte = { naissance: "1990-04", ville: "Dax" };
await poserCarnet(ROSE, { ...adulte, id: ID.ROSE, prenom: "Rose", role: "normal", roles: roles("normal"), cles: 1, amis: [{ id: ID.TOM, prenom: "Tom", le }] }, { normal: costume("normal") });
await poserCarnet(TOM, { ...adulte, id: ID.TOM, prenom: "Tom", role: "ange", roles: roles("ange"), pretes: ["ange"], amis: [{ id: ID.ROSE, prenom: "Rose", le }] }, { ange: costume("ange") });
const images = async () => (await ia()).filter((x) => x.startsWith("GIMAGE")).length;
const films = async () => (await ia()).filter((x) => x.startsWith("OMNI"));
const jusqua = async (f) => {
  for (let i = 0; i < 60; i++) {
    if (await f()) return true;
    await new Promise((ok) => setTimeout(ok, 300));
  }
  return false;
};
const etat = async (j) => (await mini(j, "etat")).carnet;
const deja = { images: await images(), films: (await films()).length };
const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const telephone = async (o = {}) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => ((x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text())) || x.text().startsWith("[super]")) && erreurs.push(x.text()));
  return p;
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/super-${nom}.png` });
};
const p = await telephone();

const oter = (l) => fetch(`${FAUX}/storage/v1/object/figurines-clients`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefixes: l.map((x) => `mini/${x}`) }) });
// (la journée est à moitié prise, puis quelqu'un attend déjà : le délai suit)
const jourS = new Date().toISOString().slice(0, 10);
const tournees = Array.from({ length: 8 }, (_, k) => `_super/${jourS}/essai-${k}.json`);
// ─── la vente : à part, seul ───
await p.goto(`${BASE}/m/${ROSE}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await surScene(p);
vrai((await p.locator(".pm-cr-six.super [data-coffre]").evaluateAll((x) => x.map((y) => y.dataset.coffre).join())) === "super", "il est à part, tout en haut");
await vue(p, "1-galerie");
await p.click("[data-coffre=super]");
await p.waitForSelector("[data-a-ouvrir=super]");
vrai(!(await p.locator("[data-j-ouvre],[data-facon=ami],[data-facon=retour]").count()) && /40\scrédits \(10\s€\)/.test(await p.innerText("[data-facon=achat]")), "40 crédits, et rien d'autre : ni cadenas, ni ami, ni retour");
const delai = (n) => p.waitForSelector(`[data-delai-super="${n}"]`);
await delai(0);
vrai(/dizaine de minutes/.test(await p.innerText("[data-delai-super]")), "son vrai délai, avant de payer : tout de suite");
await vue(p, "2-vendre");
await p.click("[data-facon=achat]");
vrai((await p.locator("[data-prix]").evaluateAll((x) => x.map((y) => y.dataset.prix).join())) === "40", "un seul prix, sans lot");
await delai(0);
for (const f of tournees) await poser(f, {});
vrai((await mini(ROSE, "super-delai")).jours === 1, "huit vidéos déjà tournées aujourd'hui : prêt demain");
const maintenant = new Date().toISOString();
await poser("_super/attente/0f0f0f0f0f0f.json", { le: maintenant, vu: maintenant, reste: 14 });
vrai((await mini(ROSE, "super-delai")).jours === 2, "et deux personnes devant : dans deux jours");
await p.reload({ waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await surScene(p);
await p.click("[data-coffre=super]");
await delai(2);
await vue(p, "2-vendre-plus-tard");
await p.click("[data-facon=achat]");
await delai(2);
await vue(p, "3-payer-plus-tard");
await oter([...tournees, "_super/attente/0f0f0f0f0f0f.json"]);
await p.reload({ waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await surScene(p);
await p.click("[data-coffre=super]");
await p.click("[data-facon=achat]");
await delai(0);
vrai((await p.getAttribute("[data-payer]", "data-payer")) === "en-avoir" && (await mini(ROSE, "prendre", { role: "super" })).statut === 402, "sans crédits, il ne se prend pas");
await poser(`_credits/${ID.ROSE}/offre-essai_40.json`, {});
await p.reload({ waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await surScene(p);
await p.click("[data-coffre=super]");
await p.click("[data-facon=achat]");
await p.waitForSelector("[data-payer=credits]:enabled");
await vue(p, "3-payer");
vrai((await mini(ROSE, "ouvrir", { role: "super" })).statut === 402, "un cadenas gagné ne l'ouvre pas");
await p.click("[data-payer]");
await p.waitForSelector("[data-il-est-a-toi=super]", { timeout: 60_000 });
vrai((await mini(ROSE, "mes-credits")).credits.solde === 0 && !(await ia()).some((x) => x.startsWith("STRIPE")), "40 crédits de moins, rien chez Stripe");
await vue(p, "4-il-est-a-toi");

// ─── il s'entraîne : une seule fois, même avec deux téléphones ouverts ───
await Promise.all([1, 2, 3].map(() => etat(ROSE)));
vrai(await jusqua(async () => (await etat(ROSE)).pouvoirs?.prets.length === 3), "ses trois pouvoirs arrivent");
const e = await etat(ROSE);
vrai(!e.pouvoirs.entraine && (await images()) === deja.images + 3 && (await films()).length === deja.films + 7, `trois images et sept vidéos, pas une de plus (${(await images()) - deja.images}, ${(await films()).length - deja.films})`);
vrai((await films()).slice(-7).every((x) => /360p/.test(x) && /720x1280/.test(x) && /SUPERHERO in black and gold/.test(x)), "filmées en 360p, à partir de sa pose");
vrai((await etat(TOM)).pouvoirs === null, "Tom n'en a pas");
const rushes = await tournerSuper(p);
await Promise.all(Object.entries(rushes).map(([k, v]) => poser(`${ID.ROSE}/gestes/super-${k}.mp4`, v, "video/mp4")));
if (REELS) await poser(`${ID.ROSE}/roles/super/mini.webp`, fs.readFileSync(`${REELS}/super.webp`), "image/webp");

// ─── dans la conversation ───
await mini(TOM, "mot", { ami: ID.ROSE, texte: "T’es ENCORE en retard…" });
await mini(ROSE, "mot", { ami: ID.TOM, texte: "J’arrive dans deux minutes !" });
await mini(TOM, "mot", { ami: ID.ROSE, texte: "Ma grand-mère est morte hier" });
await mini(ROSE, "mot", { ami: ID.TOM, texte: "Oh non…" });
await mini(TOM, "mot", { ami: ID.ROSE, texte: "Tu dis toujours ça, et après j’attends une heure" });
const fil = async (j, a) => (await mini(j, "fil", { ami: a })).fil;
const mots = (await fil(ROSE, ID.TOM)).messages.filter((m) => m.quoi === "mot");
const ouvrir = async (t, jeton, id) => {
  await t.goto("about:blank");
  await t.goto(`${BASE}/m/${jeton}`, { waitUntil: "networkidle" });
  await t.click("[data-onglet-mini=messages]");
  await t.click(`[data-fil="${id}"]`);
  await t.waitForSelector("[data-message-garde]");
};
const toucher = async (t, m) => {
  await t.click(`[data-message-garde="${m.id}"]`);
  await t.waitForSelector("[data-garder]");
  return t.locator("[data-pouvoir]").evaluateAll((x) => x.map((y) => y.dataset.pouvoir).join());
};
await mini(ROSE, "role", { role: "normal" });
await ouvrir(p, ROSE, ID.TOM);
vrai((await toucher(p, mots[0])) === "", "son Mini-moi de tous les jours : « Garder », rien d'autre");
await mini(ROSE, "role", { role: "super" });
await ouvrir(p, ROSE, ID.TOM);
await p.waitForFunction(() => document.querySelector("[data-bulle]")?.textContent.startsWith("Touche un message"));
vrai(true, "il dit comment s'en servir");
vrai((await toucher(p, mots[1])) === "soulever", "un message à elle : il le porte seulement");
await p.click(`[data-message-garde="${mots[1].id}"]`);
vrai((await toucher(p, mots[2])) === "", "un message grave : il n'y touche pas");
await p.click(`[data-message-garde="${mots[2].id}"]`);
vrai((await toucher(p, mots[0])) === "soulever,casser,gnagnagna", "un message de Tom : les trois");
await vue(p, "5-menu");

/** On regarde un pouvoir se jouer ; à chaque image : qui est là, et combien de tomates. */
const regarder = async (t, nom, lancer) => {
  await t.evaluate(() => {
    window.__vu = [];
    window.__fin = false;
    const un = () => {
      const la = document.querySelector("canvas.pm-super:not(.eclats)");
      if (la) {
        const [lui, voisin] = [document.querySelector(".pm-duo .lui [data-corps]"), document.querySelector(".pm-voisin")];
        // (dessiné sur la toile ? un point sur huit)
        const petit = (window.__petit ??= Object.assign(document.createElement("canvas"), { width: 49, height: 106 }));
        const g = petit.getContext("2d", { willReadFrequently: true });
        g.clearRect(0, 0, 49, 106);
        g.drawImage(la, 0, 0, 49, 106);
        const d = g.getImageData(0, 0, 49, 106).data;
        let n = 0;
        for (let k = 3; k < d.length; k += 4) if (d[k] > 200) n++;
        window.__vu.push({ t: performance.now(), n, caches: [lui, voisin].map((x) => x?.style.visibility === "hidden"), tomates: document.querySelectorAll(".pm-tomate").length, bulle: document.querySelector(".pm-mime")?.textContent ?? "" });
      }
      if (!window.__fin) requestAnimationFrame(un);
    };
    un();
  });
  const t0 = Date.now();
  await lancer();
  await t.waitForSelector("canvas.pm-super", { state: "attached", timeout: 20_000 });
  for (let k = 0; REELS && (await t.locator("canvas.pm-super").count()) && k < 170; k++) await t.screenshot({ path: `${D}/super-${nom}-${String(k).padStart(2, "0")}-${Date.now() - t0}.jpg`, type: "jpeg", quality: 80 });
  await t.waitForFunction(() => !document.querySelector("canvas.pm-super"), null, { timeout: 40_000 });
  const v = await t.evaluate(() => ((window.__fin = true), window.__vu));
  return v;
};
const enPlace = (t) => t.evaluate(() => [...document.querySelectorAll(".pm-duo .lui [data-corps],.pm-voisin")].every((x) => x.style.visibility !== "hidden") && !document.querySelector(".pm-regarde,.vise,.parti,.pm-super") && document.querySelector("[data-defile]").style.overflowY === "");
const jamaisVide = (v, place) => {
  // (parti de sa place, il est toujours quelque part : au plus un court passage hors de l'écran, d'une traite)
  let [long, depuis] = [0, 0];
  for (const x of v) {
    if (x.caches[place] && !x.n) long = Math.max(long, x.t - (depuis ||= x.t));
    else depuis = 0;
  }
  return Math.round(long);
};
let v = await regarder(p, "casser", () => p.click("[data-pouvoir=casser]"));
vrai(v.some((x) => x.caches[0]) && !v.some((x) => x.caches[1]), "il quitte sa place, Tom reste à la sienne");
vrai(jamaisVide(v, 0) < 900, `il ne disparaît pas en route (${jamaisVide(v, 0)} ms hors de l'écran)`);
vrai((await p.locator(`[data-message-garde="${mots[0].id}"].brise`).count()) === 1 && (await enPlace(p)), "le message est cassé ; tout est remis en place");
await vue(p, "6-casse");
await p.click(`[data-message-garde="${mots[0].id}"]`);
await p.waitForSelector(`[data-message-garde="${mots[0].id}"]:not(.brise)`);
vrai(!(await p.locator("[data-pouvoirs]").count()), "le toucher le recolle");
await p.waitForFunction(() => !document.querySelector(".pm-super"));

// ─── une moquerie à la fois ; porter reste permis ───
await toucher(p, mots[4]);
await p.click("[data-pouvoir=gnagnagna]");
await p.waitForSelector(".pm-erreur");
vrai((await p.innerText(".pm-erreur")).includes("À Tom de répondre"), "un coup à la fois");
await toucher(p, mots[4]).catch(() => undefined);
v = await regarder(p, "soulever", () => p.click("[data-pouvoir=soulever]"));
vrai((await p.locator(`[data-message-garde="${mots[4].id}"].or`).count()) === 1 && (await enPlace(p)), "le message soulevé garde son liseré d'or");
await vue(p, "7-souleve");
await mini(TOM, "mot", { ami: ID.ROSE, texte: "Très drôle" });
await ouvrir(p, ROSE, ID.TOM);
await p.waitForSelector("[data-reaction]");
vrai((await p.locator(`[data-message-garde="${mots[4].id}"].or`).count()) === 1, "et demain aussi");
await toucher(p, mots[4]);
v = await regarder(p, "gnagnagna", () => p.click("[data-pouvoir=gnagnagna]"));
vrai(/gnagnagna.*tu dis toujours/i.test(v.find((x) => x.bulle)?.bulle ?? "") && !v.some((x) => x.bulle.includes("Tu dis toujours")), "il imite Tom, avec ses mots à lui");
const vols = v.map((x) => x.tomates).join("").replace(/0+/g, "0").replace(/1+/g, "1");
vrai(["010", "01"].includes(vols), `une seule tomate, d'une traite (${vols})`);
vrai(await enPlace(p), "tout est remis en place");

// ─── chez Tom : il le voit en ouvrant, de l'autre côté ───
const t = await telephone();
await t.goto(`${BASE}/m/${TOM}`, { waitUntil: "networkidle" });
v = await regarder(t, "chez-tom", async () => {
  await t.click("[data-onglet-mini=messages]");
  await t.click(`[data-fil="${ID.ROSE}"]`);
});
vrai(v.some((x) => x.caches[1]) && !v.some((x) => x.caches[0]), "chez Tom, c'est le voisin qui s'envole");
await t.waitForFunction(() => document.querySelectorAll("[data-reaction]").length === 3, null, { timeout: 5_000 });

// ─── les gardes ───
const essayer = (geste, sur, role = "super") => mini(ROSE, "reagir", { ami: ID.TOM, geste, role, sur });
vrai((await essayer("casser", mots[2].id)).statut === 409, "un message grave : non, même en insistant");
vrai((await essayer("casser", mots[1].id)).statut === 409, "ni casser son propre message");
vrai((await essayer("soulever", "pasunmessage")).statut === 404 && (await essayer("soulever", mots[0].id, "normal")).statut === 400, "un message disparu, ou un autre Mini-moi : non");
vrai((await mini("", "commencer", { role: "super", prenom: "Zoé", ville: "Dax" })).statut === 400, "il n'est jamais le tout premier");
await ouvrir(p, ROSE, ID.TOM);
await p.click("[data-reagir]");
const sait = await p.locator("[data-geste]").evaluateAll((x) => x.map((y) => y.dataset.geste));
vrai(sait.includes("rire") && !sait.some((x) => ["soulever", "casser", "gnagnagna"].includes(x)), "ses pouvoirs ne sont pas dans « Réagir » : ils se jouent sur un message");
const calme = await telephone({ reducedMotion: "reduce" });
await ouvrir(calme, ROSE, ID.TOM);
await calme.click(`[data-reaction=casser]`);
await calme.waitForSelector(".brise");
vrai(!(await calme.locator(".pm-super").count()), "moins d'animations : seulement le résultat");
vrai((await mini(ROSE, "effacer")).statut === 200, "tout effacer…");
const reste = await Promise.all(["roles/super/debout-super.png", "roles/super/perruque.png", "gestes/super-vole.mp4"].map((f) => fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${ID.ROSE}/${f}`)));
vrai(reste.every((r) => !r.ok), "… lui et ses vidéos aussi");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 400)}`);
await b.close();
console.log("✅ le Super Mini-moi : tout va bien");
