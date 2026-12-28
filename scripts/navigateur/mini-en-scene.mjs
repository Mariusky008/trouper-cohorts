// 🎭 LE PETIT CLIKME : TRANSFORMER EN SCÈNE (`docs/univers/album.md` § 37), contre le faux Supabase et ses faux moteurs (0 $).
//
// Lina touche quelques messages de sa conversation avec Tom, choisit un genre : leurs vrais mots se rejouent dans un film, chacun dans
// sa bulle au moment où son message s'allume. Les gardes : trop ou trop peu de messages, ceux d'ailleurs, des mots graves, les crédits.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM] = ["lina", "tomm"].map((x) => `essai-scenes-${x}-0123456789abcd`);
const ID = { LINA: "5a5a5a5a5a5a", TOM: "6a6a6a6a6a6a" };
const carnet = (id, prenom, role, ami, plus = {}) => ({ id, prenom, ville: "Dax", naissance: "1990-04", role, roles: { [role]: { le, par: "achat" } }, pretes: [role], amis: [{ ...ami, le }], ...plus });
await poserCarnet(LINA, carnet(ID.LINA, "Lina", "ange", { id: ID.TOM, prenom: "Tom" }, { essaiGestes: true }), { ange: costume("ange") });
await poserCarnet(TOM, carnet(ID.TOM, "Tom", "demon", { id: ID.LINA, prenom: "Lina" }), { demon: costume("demon") });
const appels = async (quoi) => (await ia()).filter((x) => x.startsWith(quoi));
/** (les films des scènes, sans les gestes de leurs Mini-moi) */
const tournees = async () => (await appels("OMNI")).filter((x) => x.includes("cinematic comedy scene"));
const fil = async (j) => (await mini(j, "fil", { ami: j === LINA ? ID.TOM : ID.LINA })).fil;
const attendre = async () => {
  for (let i = 0; i < 60; i++) {
    const f = await fil(LINA);
    if (f.film?.etat !== "tourne") return f;
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  return vrai(false, "la scène n'est jamais arrivée");
};

const b = await lancer();
const erreurs = [];
/** (le faux film n'est pas une vraie vidéo : la page en reçoit une, courte, fabriquée ici ; `FILM_ESSAI` : un vrai film, pour l'œil) */
const faux = async () => {
  if (process.env.FILM_ESSAI) return fs.readFileSync(process.env.FILM_ESSAI);
  const p = await b.newPage();
  const x = await p.evaluate(
    () =>
      new Promise((ok) => {
        const c = Object.assign(document.createElement("canvas"), { width: 320, height: 180 });
        const g = c.getContext("2d");
        const r = new MediaRecorder(c.captureStream(24), { mimeType: "video/webm" });
        const bouts = [];
        r.ondataavailable = (e) => bouts.push(e.data);
        r.onstop = async () => ok([...new Uint8Array(await new Blob(bouts).arrayBuffer())]);
        const t = setInterval(() => {
          g.fillStyle = `hsl(${performance.now() / 6} 60% 40%)`;
          g.fillRect(0, 0, 320, 180);
        }, 40);
        r.start();
        setTimeout(() => (clearInterval(t), r.stop()), 5000);
      }),
  );
  await p.close();
  return Buffer.from(x);
};
const FILM = await faux();
const telephone = async (jeton, o = {}) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, ...o })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  p.on("dialog", (x) => x.accept());
  // (par morceaux, comme le vrai stockage : sans eux, une vidéo ne s'avance pas jusqu'à sa fin)
  await p.route(/_films\/.*\.mp4/, (r) => {
    const x = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range ?? "");
    if (!x) return r.fulfill({ status: 200, contentType: "video/webm", headers: { "accept-ranges": "bytes" }, body: FILM });
    const [de, a] = [Number(x[1]), x[2] ? Number(x[2]) : FILM.length - 1];
    return r.fulfill({ status: 206, contentType: "video/webm", headers: { "accept-ranges": "bytes", "content-range": `bytes ${de}-${a}/${FILM.length}` }, body: FILM.subarray(de, a + 1) });
  });
  if (process.env.AFFICHE_ESSAI) await p.route(/_films\/.*\.jpg/, (r) => r.fulfill({ status: 200, contentType: "image/jpeg", body: fs.readFileSync(process.env.AFFICHE_ESSAI) }));
  p.ouvrir = async (ami = jeton === LINA ? ID.TOM : ID.LINA) => {
    await p.goto(`${BASE}/m/${jeton}`, { waitUntil: "networkidle" });
    await p.click("[data-onglet-mini=messages]");
    await p.click(`[data-fil="${ami}"]`);
    await p.waitForSelector(`[data-conversation="${ami}"] > div`);
  };
  return p;
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/scene-${nom}.png` });
};
const choisis = (p) => p.locator("[data-mot-a-choisir][aria-pressed=true]").count();
const commencer = async (p) => {
  await p.click("[data-plus]");
  await p.click("[data-chose=en-scene]");
  await p.waitForSelector("[data-transformer-en-scene]");
};

// ─── un seul message : rien à rejouer ───
await mini(LINA, "mot", { ami: ID.TOM, texte: "Coucou toi" });
const l = await telephone(LINA);
await l.ouvrir();
await l.click("[data-plus]");
await l.waitForSelector("[data-chose=film]");
vrai(!(await l.locator("[data-chose=en-scene]").count()), "un seul message : « Transformer en scène » n'est pas encore là");

// ─── la dispute ───
const DISPUTE = [[LINA, "Tu avais dit 20 h."], [TOM, "J’étais en réunion."], [LINA, "Comme hier."]];
for (const [j, texte] of [...DISPUTE, [TOM, "Tu exagères."], [LINA, "Le dîner est froid."]]) await mini(j, "mot", { ami: j === LINA ? ID.TOM : ID.LINA, texte });
await l.ouvrir();
await commencer(l);
vrai((await choisis(l)) === 3 && (await l.locator("[data-mot-a-choisir]").count()) === 6 && (await l.locator("[data-mot-a-choisir]").first().isDisabled()), "les trois derniers sont déjà choisis ; un quatrième ne rentre pas");
vrai(/3 messages, c’est le maximum/.test(await l.innerText("[data-solde]")) && /1,50.€/.test(await l.innerText("[data-transformer]")), "trois messages, pas plus ; 1,50 €");
await l.click("[data-qualite=haute]");
vrai(/2,25.€/.test(await l.innerText("[data-transformer]")), "en haute qualité : 2,25 €");
vrai(await l.evaluate(() => [...document.querySelectorAll("[data-mot-a-choisir]")].at(-1).getBoundingClientRect().bottom <= document.querySelector("[data-transformer-en-scene]").getBoundingClientRect().top), "le dernier message n'est pas caché par le panneau");
await vue(l, "1-elle-choisit");
for (const k of [4, 5]) await l.locator("[data-mot-a-choisir]").nth(k).click();
vrai(await l.locator("[data-transformer]").isDisabled(), "un seul choisi : non");
await l.click("[data-fermer-scene]");
vrai(!(await l.locator("[data-mot-a-choisir]").count()) && (await l.locator("[data-mot]").count()) === 1, "la croix : on retrouve sa conversation");

// ─── ce qui est refusé, sans rien prendre ───
const tous = (await fil(LINA)).messages.filter((m) => m.quoi === "mot").map((m) => m.id);
const essayer = (messages, style = "western") => mini(LINA, "film", { ami: ID.TOM, scene: { messages, style } });
vrai((await essayer(tous)).statut === 400 && (await essayer(tous.slice(0, 1))).statut === 400 && (await essayer([tous[0], "inventé"])).statut === 400 && (await essayer(tous.slice(1), "horreur")).statut === 400, "six messages, un seul, un message qui n'existe pas, un genre inconnu : refusés");
await mini(TOM, "mot", { ami: ID.LINA, texte: "Mon grand-père est mort ce matin" });
const grave = (await fil(LINA)).messages.filter((m) => m.quoi === "mot").at(-1).id;
const non = await essayer([tous[5], grave]);
vrai(non.statut === 400 && /comptent trop/.test(non.error) && (await fil(LINA)).studio.solde === 24 && !(await tournees()).length, "un deuil : on n'en fait pas une scène, aucun crédit n'est pris");

await mini(TOM, "mot", { ami: ID.LINA, texte: "C’était un accident." });
await mini(LINA, "mot", { ami: ID.TOM, texte: "Papa a eu un accident" });
const [excuse, malheur] = (await fil(LINA)).messages.filter((m) => m.quoi === "mot").slice(-2).map((m) => m.id);
vrai((await essayer([excuse, malheur])).statut === 400 && (await fil(LINA)).studio.solde === 24, "un vrai accident : non plus");

// ─── elle transforme ───
await l.ouvrir();
await commencer(l);
for (const k of [6, 7, 8, 1, 2, 3]) await l.locator("[data-mot-a-choisir]").nth(k).click();
await l.click("[data-genre=policier]");
await l.click("[data-genre=western]");
await l.click("[data-qualite=haute]");
await l.click("[data-transformer]");
await l.waitForFunction(() => /on tourne/i.test(document.body.innerText));
vrai(!(await l.locator("[data-mot-a-choisir]").count()) && (await fil(LINA)).studio.solde === 15 && (await fil(TOM)).film === null, "9 crédits partis ; Tom ne sait encore rien");
await vue(l, "2-on-tourne");
let f = await attendre();
const [ecrit, image, video] = [(await appels("GTEXTE")).findLast((x) => x.includes("cinematic comedies")), (await appels("GIMAGE")).at(-1), (await tournees()).at(-1)];
vrai(DISPUTE.every(([j, t], i) => ecrit.includes(`[${["0-2.7", "2.7-5.3", "5.3-8"][i]}s] ${j === LINA ? "A" : "B"} says: « ${t} »`)) && ecrit.includes("spaghetti western"), "leurs vrais mots, dans l'ordre, un moment chacun, dans le genre choisi");
vrai(/ 16:9 8s? 720p/.test(video) && video.includes("1280x720") && video.includes("[5.3-8s]") && image.includes("Character A"), "un seul plan large, huit secondes, directement en 720p");
const scene = f.messages.find((m) => m.quoi === "film").film;
vrai(f.film.etat === "pret" && scene.titre === "Le dîner du siècle" && scene.bulles.map((x) => `${x.moi} ${x.texte}`).join() === DISPUTE.map(([j, t]) => `${j === LINA} ${t}`).join() && scene.bulles[0].a === 0.3 && scene.bulles[1].x > scene.bulles[0].x, "la scène est prête : chaque message a sa bulle, sa seconde et sa place");

// ─── elle se joue chez elle ───
await l.waitForSelector("[data-scene-jouee]", { timeout: 15_000 });
await l.waitForSelector("[data-mot-joue=dit]");
await l.waitForTimeout(700);
const joue = () =>
  l.evaluate(() => {
    const [bulle, film, mot] = [".dit", ".film", "[data-mot-joue=dit]"].map((x) => document.querySelector(`[data-scene-jouee] ${x}`));
    const [x, y] = [bulle, film].map((e) => e.getBoundingClientRect());
    return { bulle: bulle.textContent, mot: mot?.textContent, dedans: x.left >= y.left && x.right <= y.right && x.top >= y.top && x.bottom <= y.bottom, tete: (y.bottom - x.bottom) / y.height };
  });
const un = await joue();
vrai(un.mot === DISPUTE[0][1] && un.bulle.replace(/\u00a0/g, " ") === un.mot && un.dedans && un.tete > 0.8, `le message qui s'allume est celui de la bulle, au-dessus de sa tête (${JSON.stringify(un)})`);
await vue(l, "3-la-scene");
await l.waitForFunction((t) => document.querySelector("[data-mot-joue=dit]")?.textContent === t, DISPUTE[1][1], { timeout: 10_000 });
await l.waitForTimeout(700);
vrai((await joue()).bulle === DISPUTE[1][1], "puis la réponse de Tom, dans la bulle de Tom");
await vue(l, "4-tom-repond");
await l.waitForSelector("[data-scene-jouee=finie]", { timeout: 25_000 });
vrai((await l.locator("[data-mot-joue]").count()) === 3 && !(await l.locator("[data-mot-joue=dit]").count()), "à la fin, tous leurs messages sont là");
await vue(l, "5-fini");
await l.click("[data-revoir-film]");
await l.waitForSelector("[data-scene-jouee=joue]");
await l.keyboard.press("Escape");
await l.waitForSelector("[data-film-en-haut=fin]", { timeout: 25_000 });
await l.waitForTimeout(900);
await vue(l, "6-en-haut");
await l.click("[data-carte-film]");
await l.waitForSelector("[data-scene-jouee]");
await l.click("[data-fermer-film]");
vrai(true, "revoir, fermer, la rejouer depuis la conversation");

// ─── chez Tom ───
vrai((await mini(TOM, "etat")).carnet.amis[0].dernier.texte === "Vos messages, en scène", "dans la liste de Tom : « Vos messages, en scène »");
const t = await telephone(TOM, { viewport: { width: 360, height: 640 } });
await t.ouvrir();
await t.waitForSelector("[data-mot-joue=dit]", { timeout: 15_000 });
vrai((await fil(TOM)).messages.find((m) => m.quoi === "film").film.bulles[0].moi === false, "chez lui, les mots de Lina sont ceux de Lina");
await vue(t, "7-chez-tom");
await t.click("[data-fermer-film]");
vrai(!/crédit|€/.test(await t.innerText("body")), "il ne voit jamais de prix");
const o = await telephone(LINA, { viewport: { width: 1280, height: 800 } });
await o.ouvrir();
await o.waitForSelector("[data-film-en-haut=fin]", { timeout: 25_000 });
await o.waitForTimeout(700);
await vue(o, "8-ordinateur");
await o.click("[data-voir-film]");
await o.waitForSelector("[data-mot-joue=dit]");
await o.waitForTimeout(900);
await vue(o, "9-ordinateur-joue");
await o.keyboard.press("Escape");
await poser("_credits/essai/deja-servis_-12.json", {});
await o.reload();
await o.ouvrir();
await commencer(o);
vrai(/Il faut 6.crédits, tu en as 3/.test(await o.innerText("[data-solde]")) && (await o.getAttribute("[data-transformer]", "data-transformer")) === "a-payer", "plus assez de crédits : on le dit, on peut en acheter");
await vue(o, "10-ordinateur-choisir");
await o.click("[data-transformer]");
await o.waitForSelector("[data-acheter-credits]");
await o.waitForTimeout(500);
await vue(o, "11-ordinateur-acheter");
await o.keyboard.press("Escape");

await poser("_credits/essai/revenus_12.json", {});

// ─── la retirer ───
await t.click("[data-carte-film]");
await t.click("[data-retirer-film]");
await t.waitForFunction(() => !document.querySelector("[data-carte-film]"));
vrai(!(await fil(LINA)).messages.some((m) => m.quoi === "film"), "Tom la retire : elle disparaît pour les deux ; leurs messages restent");
await fetch(`${FAUX}/__fal?panne=1`);
vrai((await essayer([tous[1], excuse], "telenovela")).ok && (await fil(LINA)).studio.solde === 9, "« C’était un accident », l'excuse de toutes les disputes : oui, deux messages, 6 crédits");
f = await attendre();
vrai(f.messages.find((m) => m.quoi === "film").film.bulles.length === 2, "et la scène arrive");
vrai(/upscale/.test((await appels("FAL")).at(-1)) && !(await fetch(f.film.adresse).then((x) => x.text())).includes("le film en grand"), "fal.ai est en panne : la scène arrive quand même, telle que tournée");
await fetch(`${FAUX}/__fal`);
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ transformer en scène : tout va bien");
