// 🎬 LE PETIT CLIKME : NOTRE FILM (`docs/univers/album.md` § 21), contre le faux Supabase et ses faux moteurs (0 $).
//
// Lina demande un film d'une phrase ; Tom ne sait rien tant qu'il n'est pas prêt ; il s'ouvre en grand chez les deux, reste en haut,
// puis un ciel le remplace. Les crédits : comptés avant, rendus s'il rate, jamais négatifs. Les gardes : pas prêté, un adulte et une
// mineure, un seul à la fois, un gros mot, retiré, plus amis.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, EVE] = ["lina", "tomm", "evee"].map((x) => `essai-films-${x}-0123456789abcde`);
const ID = { LINA: "5f5f5f5f5f5f", TOM: "6f6f6f6f6f6f", EVE: "7f7f7f7f7f7f" };
const an = new Date().getFullYear();
const carnet = (id, prenom, role, amis, plus = {}) => ({ id, prenom, ville: "Dax", naissance: "1990-04", role, roles: { [role]: { le, par: "achat" } }, pretes: [role], amis: amis.map(([x, p]) => ({ id: x, prenom: p, le })), ...plus });
await poserCarnet(LINA, carnet(ID.LINA, "Lina", "ange", [[ID.TOM, "Tom"], [ID.EVE, "Ève"]], { essaiGestes: true, naissance: undefined }), { ange: costume("ange") });
await poserCarnet(TOM, carnet(ID.TOM, "Tom", "demon", [[ID.LINA, "Lina"]], { pretes: [] }), { demon: costume("demon") });
await poserCarnet(EVE, carnet(ID.EVE, "Ève", "normal", [[ID.LINA, "Lina"]], { naissance: `${an - 16}-01` }), { normal: costume("normal") });
const appels = async (quoi) => (await ia()).filter((x) => x.startsWith(quoi));
const fil = async (j, ami = j === LINA ? ID.TOM : ID.LINA) => (await mini(j, "fil", { ami })).fil;
const films = (f) => f.messages.filter((m) => m.quoi === "film");
const garde = (chemin) => fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${chemin}`).then((r) => r.ok);
const coffre = `_films/${[ID.LINA, ID.TOM].sort().join("-")}`;
/** Il attend que le film ne se tourne plus. */
const attendre = async () => {
  for (let i = 0; i < 60; i++) {
    const f = await fil(LINA);
    if (f.film?.etat !== "tourne") return f;
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  return vrai(false, "le film n'est jamais arrivé");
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
        const c = Object.assign(document.createElement("canvas"), { width: 180, height: 320 });
        const g = c.getContext("2d");
        const r = new MediaRecorder(c.captureStream(24), { mimeType: "video/webm" });
        const bouts = [];
        r.ondataavailable = (e) => bouts.push(e.data);
        r.onstop = async () => ok([...new Uint8Array(await new Blob(bouts).arrayBuffer())]);
        const t = setInterval(() => {
          g.fillStyle = `hsl(${performance.now() / 6} 60% 40%)`;
          g.fillRect(0, 0, 180, 320);
        }, 40);
        r.start();
        setTimeout(() => (clearInterval(t), r.stop()), 1500);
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
  await p.screenshot({ path: `${D}/film-${nom}.png` });
};
const demander = async (p) => {
  await p.click("[data-changer-ciel]");
  await p.click("[data-onglet-ciel=film]");
};

// ─── avant : son âge, son Mini-moi à lui ───
await mini(TOM, "mot", { ami: ID.LINA, texte: "On fait quoi ce soir ?" });
const l = await telephone(LINA);
await l.ouvrir();
await demander(l);
await l.click("[data-film-age]");
await l.selectOption("[data-naissance-mois]", "01");
await l.selectOption("[data-naissance-annee]", String(an - 30));
await vue(l, "0-age");
await l.click("[data-dire-mon-age]");
await l.waitForSelector("[data-demander-film]");
vrai(true, "elle dit son âge : elle peut demander un film");
vrai((await fil(EVE)).studio.solde === 0 && (await fil(TOM)).studio.solde === 0, "les 24 crédits offerts : seulement aux Mini-moi du propriétaire");
vrai((await fil(LINA, ID.EVE)).studio.droit === "non" && (await mini(LINA, "film", { ami: ID.EVE })).statut === 403, "un adulte et une mineure : jamais de film");
let r = await mini(LINA, "film", { ami: ID.TOM });
vrai(r.statut === 409 && /reçu ta demande/.test(r.error) && (await fil(LINA)).studio.solde === 24, "Tom n'a pas prêté son Mini-moi : la demande part, aucun crédit n'est pris");
await mini(TOM, "preter", { role: "demon", oui: true });

// ─── elle demande ───
await l.ouvrir();
await demander(l);
await l.waitForSelector("[data-demander-film]");
vrai(/Normale\s+1,50\s€\s+6\scrédits/.test(await l.innerText("[data-qualite=normale]")) && /Haute qualité\s+2,25\s€\s+9\scrédits/.test(await l.innerText("[data-qualite=haute]")) && !/15 secondes/.test(await l.innerText("[data-demander-film]")) && (await l.getAttribute("[data-solde]", "data-solde")) === "24", "normale ou haute qualité, en crédits et en euros ; elle en a 24");
vrai((await l.locator("[data-apercu=normale] video").count()) === 1, "la scène en qualité normale ; la haute ne se charge que si on la demande");
await l.click("[data-voir-de-pres]");
await l.click("[data-qualite=haute]");
vrai((await l.locator("[data-apercu=haute] video.la[src*=haute]").count()) === 1 && (await l.locator(".apercu.pres").count()) === 1, "la même scène en haute qualité, toujours de près");
await l.waitForTimeout(700);
await vue(l, "1b-haute-de-pres");
await l.click("[data-voir-de-pres]");
await l.click("[data-qualite=normale]");
await l.fill("[data-idee-film]", "On prépare des crêpes");
await vue(l, "1-elle-demande");
await l.click("[data-tourner]");
await l.waitForFunction(() => /on tourne/i.test(document.body.innerText));
await vue(l, "2-on-tourne");
let f = await fil(LINA);
vrai(f.film.etat === "tourne" && f.studio.solde === 18 && (await fil(TOM)).film === null, "6 crédits partis ; Tom ne sait encore rien");
vrai((await mini(LINA, "film", { ami: ID.TOM })).statut === 409 && (await fil(LINA)).studio.solde === 18, "un seul tournage à la fois, et rien de plus n'est pris");
f = await attendre();
vrai(f.film.etat === "pret" && f.film.enHaut && films(f).length === 1 && f.studio.solde === 18, "il est prêt : dans leur conversation, et en haut");
const [texte, image, video] = [await appels("GTEXTE"), await appels("GIMAGE"), await appels("OMNI")].map((x) => x.at(-1));
vrai(texte.includes("On prépare des crêpes") && image.includes("Character B, a little devil") && /9:16 8s? 360p/.test(video) && video.includes("720x1280") && video.includes("[6-8s]"), "son idée, leurs deux Mini-moi, huit secondes découpées");

const octets = async (x) => Buffer.from(await (await fetch(x.film.adresse)).arrayBuffer()).toString("latin1");
vrai((await appels("FAL")).at(-1) === "FAL fal-ai/topaz/upscale/video 2 Proteus" && (await octets(f)).includes("le film en grand"), "tourné en petit, puis agrandi : c'est le grand qu'ils voient");

// ─── il s'ouvre chez elle, puis reste en haut ───
await l.waitForSelector("[data-cinema]", { timeout: 15_000 });
await l.waitForTimeout(700);
await vue(l, "3-en-grand");
if (!process.env.FILM_ESSAI) {
  await l.waitForSelector("[data-revoir-film]", { timeout: 15_000 });
  await l.click("[data-revoir-film]");
  await l.waitForSelector("[data-cinema=joue]");
}
await l.click("[data-fermer-film]");
await l.waitForSelector("[data-film-en-haut=fin]", { timeout: 15_000 });
await l.waitForSelector("[data-carte-film]");
await l.waitForTimeout(1200);
const arret = () => l.evaluate(() => (({ paused, currentTime, duration }) => ({ paused, avance: currentTime / (Number.isFinite(duration) ? duration : currentTime) }))(document.querySelector("[data-film-en-haut] video")));
const [un, deux] = [await arret(), (await l.waitForTimeout(400), await arret())];
vrai(un.paused && un.avance > 0.85 && un.avance === deux.avance, `leur décor : la dernière image du film, arrêtée (${JSON.stringify(un)})`);
await vue(l, "4-en-haut");
await l.click("[data-voir-film]");
await l.waitForSelector("[data-cinema]");
await l.keyboard.press("Escape");
await l.waitForFunction(() => !document.querySelector("[data-cinema]"));
vrai(true, "un toucher le rejoue en grand");

// ─── le montrer ailleurs : il faut les deux oui ───
vrai((await mini(TOM, "etat")).carnet.amis[0].dernier.texte === "Un film de vous deux", "dans la liste de Tom : « Un film de vous deux »");
const partage = async (j) => films(await fil(j)).at(-1).film.partage;
await l.click("[data-voir-film]");
await l.click("[data-partage=demander]");
await l.waitForSelector("[data-partage=attend]");
await vue(l, "4b-demande");
await l.click("[data-fermer-film]");
const leFilm = films(await fil(LINA)).at(-1).film.id;
await mini(LINA, "partager-film", { ami: ID.TOM, film: leFilm });
vrai((await partage(LINA)) === "attend" && (await fil(LINA)).messages.filter((m) => m.quoi === "partage").length === 1, "Lina demande : une seule fois, et rien ne se partage encore");
vrai((await mini(EVE, "partager-film", { ami: ID.LINA, film: leFilm })).statut === 404 && (await mini(LINA, "partager-film", { ami: ID.TOM, film: "inconnu" })).statut === 404, "le film des autres, un film inconnu : refusés");

// ─── chez Tom ───
const t = await telephone(TOM);
await t.goto(`${BASE}/m/${TOM}`, { waitUntil: "networkidle" });
await t.click("[data-onglet-mini=messages]");
vrai((await t.innerText(`[data-fil="${ID.LINA}"]`)).includes("Lina voudrait montrer votre film ailleurs"), "dans sa liste : « Lina voudrait montrer votre film ailleurs »");
await t.click(`[data-fil="${ID.LINA}"]`);
await t.waitForSelector("[data-cinema]");
await vue(t, "5-chez-tom");
await t.click("[data-fermer-film]");
vrai(!/crédit|€/.test(await t.innerText("body")), "il ne voit jamais de prix");
await t.ouvrir();
await t.waitForSelector("[data-film-en-haut=fin]", { timeout: 15_000 });
vrai(!(await t.locator("[data-cinema]").count()), "la fois d'après, il ne s'ouvre plus tout seul");
await t.waitForSelector("[data-partage-film=attend]");
await t.waitForTimeout(900);
await vue(t, "5b-tom-repond");
await t.click("[data-partage-non]");
await t.waitForSelector("[data-partage-film=non]");
vrai((await partage(LINA)) === "refuse" && (await mini(LINA, "partager-film", { ami: ID.TOM, film: leFilm })).statut === 409, "Tom dit non : le film reste entre eux");
await t.click("[data-voir-film]");
await t.click("[data-partage=repondre]");
await t.waitForSelector("[data-partage=oui]:not([disabled])");
vrai((await partage(LINA)) === "oui", "il change d'avis : tous les deux peuvent le montrer");
await t.evaluate(() => {
  navigator.canShare = () => true;
  navigator.share = async (x) => void (window.partage = [x.files[0].name, x.files[0].type, x.files[0].size]);
});
await t.click("[data-partage=oui]");
await t.waitForFunction(() => window.partage);
const envoi = await t.evaluate(() => window.partage);
vrai(envoi[0] === "notre-film.mp4" && envoi[1] === "video/mp4" && envoi[2] === FILM.length, "« Partager » : le film part par la feuille de partage du téléphone");
await vue(t, "5c-partager");
await t.click("[data-fermer-film]");

// ─── un ciel le remplace ; il reste dans la conversation ───
await mini(LINA, "ciel", { ami: ID.TOM, monde: { fond: "arc" } });
f = await fil(LINA);
vrai(!f.film.enHaut && films(f).length === 1, "un nouveau ciel prend sa place ; le film reste dans la conversation");

// ─── raté : rendu ───
r = await mini(LINA, "film", { ami: ID.TOM, idee: "REFUS-ESSAI" });
vrai(r.ok, "un film qui va rater");
f = await attendre();
vrai(f.studio.solde === 18 && films(f).length === 1, "raté : ses 6 crédits sont revenus, rien dans la conversation");
vrai((await mini(LINA, "film", { ami: ID.TOM, idee: "connard" })).statut === 400 && (await mini(LINA, "film", { ami: ID.TOM, secondes: 60 })).statut === 400 && (await mini(LINA, "film", { ami: "aaaaaaaaaaaa" })).statut === 404, "un gros mot, une page d'avant le choix de la qualité, quelqu'un qui n'est pas son ami : refusés");
const n = (await appels("OMNI")).length;
await l.ouvrir();
await demander(l);
const agrandis = (await appels("FAL")).length;
await l.click("[data-qualite=haute]");
await l.click("[data-tourner]");
await l.waitForFunction(() => /on tourne/i.test(document.body.innerText));
f = await attendre();
vrai(/ 9:16 8s? 720p/.test((await appels("OMNI")).at(-1)) && (await appels("FAL")).length === agrandis && !(await octets(f)).includes("le film en grand"), "haute qualité : tourné directement en 720p, rien à agrandir");
vrai(f.film.etat === "pret" && f.studio.solde === 9 && f.film.secondes === 8 && (await appels("OMNI")).length === n + 1 && (await appels("OMNI")).at(-1).includes("[6-8s]"), "« Surprends-nous » en haute qualité : 9 crédits");
await poser("_credits/essai/deja-servis_-6.json", { le });
vrai((await mini(LINA, "film", { ami: ID.TOM })).statut === 402 && (await fil(LINA)).studio.solde === 3 && (await appels("OMNI")).length === n + 1, "plus assez de crédits : rien ne part");
await l.waitForSelector("[data-cinema]", { timeout: 15_000 });
await l.click("[data-fermer-film]");
await demander(l);
vrai((await l.getAttribute("[data-tourner]", "data-tourner")) === "a-payer", "à l'écran : il en faut plus");
await vue(l, "6-plus-assez");

// ─── en acheter : son premier film à 2 € ───
await l.fill("[data-idee-film]", "On danse sous la pluie");
await l.click("[data-tourner]");
await l.waitForSelector("[data-acheter-credits=premier]");
vrai(/Ton premier film avec Tom, 2\s€/.test(await l.innerText("[data-acheter-credits] h1")) && (await l.locator("[data-acheter-credits] [data-voisin=la]").count()) === 1, "son premier film : 2 €, leurs deux Mini-moi en grand");
vrai(await l.evaluate(() => [innerWidth, innerHeight].join() === (({ width, height }) => [width, height].join())(document.querySelector("[data-acheter-credits]").getBoundingClientRect())), "tout l'écran");
await l.waitForTimeout(500);
await vue(l, "6b-premier");
await l.click("[data-autres-prix]");
vrai(/5\s€\s+3 films\s+ou 2 en haute qualité, et 2\scrédits d’avance/.test(await l.innerText("[data-pack='20']")) && /10\s€\s+6 films\s+ou 4 en haute qualité, et 4\scrédits d’avance/.test(await l.innerText("[data-pack='40']")), "les autres prix : 5 € ou 10 €");
await vue(l, "6b-choix");
await l.click("[data-retour-film]");
await l.click("[data-premier-film]");
const payer = l.locator("[data-payer-credits]");
await l.check("[data-renonce-credits]");
vrai(await payer.isDisabled(), "sans dire son âge : non");
await l.click("[data-accord=parent]");
vrai(await payer.isDisabled(), "15 à 17 ans, sans l'accord d'un parent : non");
await l.check("[data-un-parent]");
vrai(await payer.isEnabled(), "avec : oui");
await l.click("[data-accord=majeur]");
await l.uncheck("[data-renonce-credits]");
vrai(await payer.isDisabled(), "⚖️ sans la case « tout de suite » : non");
await l.check("[data-renonce-credits]");
vrai(/Payer 2\s€/.test(await payer.innerText()), "Payer 2 €");
await vue(l, "6b-payer");
await payer.click();
await l.waitForSelector("[data-credits=ok]");
await vue(l, "6c-paye");
await l.reload();
await l.waitForSelector("[data-credits=ok]");
await l.click("text=Tourner notre film");
await l.waitForSelector(`[data-conversation="${ID.TOM}"]`);
await l.waitForSelector("[data-tourner=oui]");
vrai((await l.inputValue("[data-idee-film]")) === "On danse sous la pluie", "de retour : son idée l'attend, il n'a plus qu'à tourner");
vrai((await fil(LINA)).studio.solde === 11 && (await appels("STRIPE")).at(-1) === "STRIPE 200 mini-credits", "payé : 8 crédits de plus, une seule fois");
vrai((await fil(LINA)).studio.premier === false && (await mini(LINA, "acheter-credits", { credits: 8, accord: "majeur", renonce: true })).statut === 400, "le film à 2 € : une seule fois");
await l.click("[data-acheter]");
await l.waitForSelector("[data-acheter-credits=choix]");
vrai(/Encore des films/.test(await l.innerText("[data-acheter-credits] h1")), "ensuite : 5 € ou 10 €");
await l.keyboard.press("Escape");
vrai(!(await l.locator("[data-acheter-credits]").count()) && (await l.locator("[data-tourner]").count()) === 1, "Échap : son film est toujours là");
await fetch(`${FAUX}/__stripe?paye=0`);
const { url } = await mini(LINA, "acheter-credits", { ami: ID.TOM, credits: 20, accord: "parent", renonce: true });
vrai((await fil(LINA)).studio.solde === 11 && /pas passé/.test(await (await fetch(url)).text()), "pas payé : aucun crédit");
await fetch(`${FAUX}/__stripe?paye=1`);
vrai((await fil(LINA)).studio.solde === 31, "payé, puis la page fermée trop tôt : on retrouve ses crédits");
const refuse = async (o) => (await mini(LINA, "acheter-credits", { credits: 20, accord: "majeur", renonce: true, ...o })).statut === 400;
vrai((await refuse({ credits: 11 })) && (await refuse({ credits: 24 })) && (await refuse({ credits: 9.5 })) && (await refuse({ accord: undefined })) && (await refuse({ renonce: undefined })), "un autre nombre de crédits, sans dire son âge, sans la case : refusés");
r = await mini(LINA, "film", { ami: ID.TOM, idee: "REFUS-ESSAI" });
vrai(r.fil?.studio.solde === 25, "un film pris un peu dans les crédits offerts, un peu dans les achetés");
f = await attendre();
vrai(f.studio.solde === 31, "raté : tout est revenu");

// ─── un code offert par le propriétaire ───
await poser("_codes/ABCD2345.json", { le, pour: "Lina", credits: 8 });
await poser("_codes/ABCD2346.json", { le, pour: "" });
vrai((await mini(LINA, "utiliser-code", { role: "demon", code: "ABCD2345" })).statut === 409 && (await mini(LINA, "code-credits", { ami: ID.TOM, code: "ABCD2346" })).statut === 409, "chaque code à sa place");
await l.ouvrir();
await demander(l);
await l.click("[data-acheter]");
await l.click("[data-j-ai-un-code]");
await l.fill("[data-code-credits]", "Je t’offre 8 crédits (2 €) pour tourner un film avec un ami sur ClikMe. Tape ton code (valable une seule fois) : ABCD-2345");
vrai((await l.inputValue("[data-code-credits]")) === "ABCD-2345", "tout le message collé : le code y est retrouvé");
await l.fill("[data-code-credits]", "abcd-2345");
await vue(l, "6d-un-code");
await l.click("[data-utiliser-code]");
await l.waitForSelector("[data-solde='39']");
vrai((await mini(LINA, "code-credits", { ami: ID.TOM, code: "ABCD2345" })).statut === 404 && (await fil(LINA)).studio.solde === 39, "son code : 8 crédits de plus, une seule fois");

// ─── un petit écran, un ordinateur ───
for (const [nom, width, height] of [["7-petit", 360, 640], ["8-ordinateur", 1280, 800]]) {
  const p = await telephone(LINA, { viewport: { width, height } });
  await p.ouvrir();
  await p.waitForSelector("[data-film-en-haut=fin]", { timeout: 15_000 });
  await p.waitForTimeout(700);
  await vue(p, nom);
  await demander(p);
  await p.waitForTimeout(500);
  await vue(p, `${nom}-demande`);
}

// ─── cinq films par personne et par jour, ratés compris ───
for (let k = 0; k < 5; k++) await poser(`_films-comptes/${new Date().toISOString().slice(0, 10)}/${ID.LINA}-${k}.json`, { le });
vrai((await mini(LINA, "film", { ami: ID.TOM })).statut === 429 && (await fil(LINA)).studio.solde === 39, "cinq films aujourd'hui : la suite demain, aucun crédit n'est pris");

// ─── retirer, ne plus être amis ───
const dernier = f.film.id;
// (sa conversation était restée ouverte : le deuxième film s'y est ouvert tout seul)
await t.waitForSelector("[data-cinema]");
await t.click("[data-retirer-film]");
await t.waitForFunction((x) => !document.querySelector(`[data-carte-film="${x}"]`), dernier);
vrai(!(await garde(`${coffre}/${dernier}.mp4`)) && films(await fil(LINA)).length === 1, "Tom en retire un : il disparaît pour les deux");
const reste = films(await fil(LINA))[0].film.id;
vrai(await garde(`${coffre}/${reste}.mp4`), "l'autre est toujours là");
await mini(LINA, "quitter-ami", { ami: ID.TOM });
vrai(!(await garde(`${coffre}/${reste}.mp4`)) && !(await garde(`${coffre}/${reste}.json`)), "plus amis : leurs films disparaissent");
vrai(erreurs.length === 0, `aucune erreur dans la page ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ notre film : tout va bien");
