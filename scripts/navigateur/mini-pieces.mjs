// 📎 LE PETIT CLIKME : PHOTOS, VIDÉOS, VOIX ET SCÈNES DANS « MESSAGES » (`docs/univers/album.md` § 17), contre le faux Supabase (0 $).
//
// Lina et Tom (17 ans) sont amis. Elle joue une scène avec lui, il la regarde comme un film ; elle lui envoie une photo, une vidéo
// (le lieu où elle a été filmée n'y est plus), sa voix. Puis la garde : jamais entre un adulte et un mineur, son âge d'abord, retirer,
// signaler, un faux fichier. Et le même « + » avec un ami sans compte.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poserCarnet, poster, vrai } from "./mini-commun.mjs";

/** Une vidéo de 0,8 s, avec un lieu écrit dedans (« +43.7075-001.0539 »). */
const FILM = Buffer.from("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", "base64");
const sharp = (await import("sharp")).default;
const PHOTO = await sharp({ create: { width: 1800, height: 1200, channels: 3, background: { r: 60, g: 130, b: 160 } } }).withExif({ IFD0: { Copyright: "secret-du-lieu" } }).jpeg().toBuffer();
const an = new Date().getFullYear();
const ne = (age) => `${an - age}-01`;
const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, MAX, EVE] = ["lina", "tomm", "maxx", "evee"].map((x) => `essai-pieces-${x}-0123456789abcd`);
const ID = { LINA: "1a1a1a1a1a1a", TOM: "2b2b2b2b2b2b", MAX: "3c3c3c3c3c3c", EVE: "4d4d4d4d4d4d" };
const ami = (id, prenom) => ({ id, prenom, le });
await poserCarnet(LINA, { id: ID.LINA, prenom: "Lina", ville: "Dax", naissance: ne(17), role: "ange", roles: { ange: { le, par: "achat" } }, pretes: ["ange"], amis: [ami(ID.TOM, "Tom"), ami(ID.MAX, "Max"), ami(ID.EVE, "Ève")] }, { ange: costume("ange") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", naissance: ne(17), role: "demon", roles: { demon: { le, par: "achat" } }, amis: [ami(ID.LINA, "Lina")] }, { demon: costume("demon") });
await poserCarnet(MAX, { id: ID.MAX, prenom: "Max", ville: "Dax", naissance: ne(40), role: "normal", roles: { normal: { le, par: "achat" } }, amis: [ami(ID.LINA, "Lina")] }, { normal: costume("normal") });
await poserCarnet(EVE, { id: ID.EVE, prenom: "Ève", ville: "Dax", role: "heros", roles: { heros: { le, par: "achat" } }, amis: [ami(ID.LINA, "Lina")] }, { heros: costume("heros") });
const avant = (await ia()).length;
const filDe = async (j, a) => (await mini(j, "fil", { ami: a })).fil;
const photo = { quoi: "photo", donnees: `data:image/jpeg;base64,${PHOTO.toString("base64")}` };

const b = await lancer({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const telephone = async (o = {}) => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", permissions: ["microphone"], ...o })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  p.on("dialog", (d) => void d.accept());
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(350);
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/pieces-${nom}.png` });
};
const ouvrir = async (p, j, a) => {
  await p.goto(`${BASE}/m/${j}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click(`[data-fil="${a}"]`);
  await p.waitForSelector("[data-plus]");
};
const [l, t] = [await telephone(), await telephone()];

// ─── la scène ───
await ouvrir(l, LINA, ID.TOM);
await l.waitForSelector("[data-micro]");
await l.click("[data-plus]");
vrai((await l.locator("[data-tiroir] [data-chose]").evaluateAll((x) => x.map((y) => y.dataset.chose).join())) === "photo,scene,live,attention,film,surprendre,reagir", "le « + » : photo ou vidéo, jouer une scène, se parler en live, une attention, le film, Tom dans ma photo, réagir");
await vue(l, "1-tiroir");
await l.click("[data-chose=scene]");
vrai(await l.isDisabled("[data-jouer-la-scene]"), "rien d'écrit : rien à jouer");
await l.fill("[data-replique='0']", "Samedi, je cuisine.");
await l.fill("[data-replique='1']", "Alors je mange avant.");
await l.fill("[data-replique='2']", "Tu vas voir !");
await vue(l, "2-ecrire");
await l.click("[data-ciel=nuit]");
await l.click("[data-jouer-la-scene]");
await l.waitForSelector("[data-film='0']");
const surSaTete = (p) =>
  p.evaluate(() => {
    const f = document.querySelector("[data-film]");
    const bulle = f.querySelector("[data-bulle]").getBoundingClientRect();
    const tete = (f.querySelector("[data-bulle]").dataset.parleur === "1" ? f.querySelector("[data-voisin]>img") : f.querySelector("[data-au-bord]")).getBoundingClientRect();
    return { dans: bulle.left >= 0 && bulle.right <= innerWidth, centre: Math.abs(bulle.left + bulle.width / 2 - tete.left - tete.width / 2), dessus: tete.top - bulle.bottom };
  });
let o = await surSaTete(l);
vrai(o.dans && o.centre < 12 && o.dessus > 0 && o.dessus < 40, `il parle : la bulle est juste au-dessus de sa tête (${JSON.stringify(o)})`);
await vue(l, "3-film-elle");
await l.waitForSelector("[data-film='1']");
o = await surSaTete(l);
vrai(o.dans && o.centre < 12 && o.dessus > -5 && o.dessus < 40, `puis l'autre, au-dessus de la sienne (${JSON.stringify(o)})`);
await vue(l, "4-film-lui");
await l.click("[data-envoyer-la-scene]", { timeout: 15_000 });
await l.waitForSelector("[data-piece=joue]");
vrai(!(await l.locator(".pm-dessus").count()), "envoyée : elle est dans la conversation");
await vue(l, "5-envoyee");
vrai((await mini(LINA, "piece", { ami: ID.TOM, piece: { quoi: "joue", textes: ["", "connard", ""] } })).statut === 400 && (await mini(LINA, "piece", { ami: ID.TOM, piece: { quoi: "joue", role: "demon", textes: ["a", "b", "c"] } })).statut === 400, "ni gros mot, ni un Mini-moi qu'elle n'a pas");

// ─── chez Tom ───
await t.goto(`${BASE}/m/${TOM}`, { waitUntil: "networkidle" });
await t.click("[data-onglet-mini=messages]");
vrai((await t.innerText(`[data-fil="${ID.LINA}"]`)).includes("Une scène à regarder"), "chez Tom : une scène à regarder");
await t.click(`[data-fil="${ID.LINA}"]`);
await t.waitForSelector("[data-jouer-dedans]");
await vue(t, "6-chez-tom");
await t.click("[data-jouer-dedans]");
await t.waitForFunction(() => !document.querySelector("[data-jouer-dedans]"));
await t.reload({ waitUntil: "networkidle" });
await ouvrir(t, TOM, ID.LINA);
await t.waitForSelector("[data-piece=joue]");
vrai(!(await t.locator("[data-piece=joue] .ombre").count()), "il ne prêtait rien : une ombre jouait à sa place ; un toucher, et c'est lui");
await t.click("[data-piece=joue]");
await t.waitForSelector("[data-film='1']");
await vue(t, "7-film-chez-tom");
await t.click("[data-fermer]");

// ─── une photo ───
await l.click("[data-plus]");
await l.setInputFiles("[data-fichier]", { name: "a.jpg", mimeType: "image/jpeg", buffer: PHOTO });
await l.waitForSelector("[data-en-grand=photo]");
await vue(l, "8-photo-a-envoyer");
await l.click("[data-envoyer-piece]");
await l.waitForSelector("[data-piece=photo]");
let fil = await filDe(TOM, ID.LINA);
const envoyee = Buffer.from(await (await fetch(fil.messages.at(-1).piece.adresse)).arrayBuffer());
const m = await sharp(envoyee).metadata();
vrai(m.width === 1600 && !m.exif && !envoyee.includes("secret"), "la photo : réduite, sans rien de ce que le téléphone y avait écrit");
await mini(LINA, "piece", { ami: ID.TOM, piece: photo });
const brute = Buffer.from(await (await fetch((await filDe(TOM, ID.LINA)).messages.at(-1).piece.adresse)).arrayBuffer());
vrai(!(await sharp(brute).metadata()).exif, "même envoyée telle quelle : le serveur l'enlève aussi");
await l.click("[data-piece=photo]");
await vue(l, "9-photo-en-grand");
await l.click("[data-devant]", { position: { x: 60, y: 200 } });
vrai((await l.getAttribute("[data-devant]", "data-devant")) === "false", "un toucher : la photo toute seule");
await l.click("[data-fermer]");

// ─── une vidéo ───
vrai(FILM.includes("+43.7075"), "cette vidéo dit où elle a été filmée");
await l.click("[data-plus]");
await l.setInputFiles("[data-fichier]", { name: "a.mp4", mimeType: "video/mp4", buffer: FILM });
await l.waitForSelector("[data-en-grand=video]");
await vue(l, "10-video-a-envoyer");
await l.click("[data-envoyer-piece]");
await l.waitForSelector("[data-piece=video]", { timeout: 20_000 });
fil = await filDe(TOM, ID.LINA);
const film = Buffer.from(await (await fetch(fil.messages.at(-1).piece.adresse)).arrayBuffer());
vrai(film.length === FILM.length && !film.includes("udta") && film.includes("free"), "chez Tom, son lieu ne se lit plus");
await l.waitForFunction(() => document.querySelector("[data-piece=video] video")?.readyState >= 1);
vrai(true, "et elle se regarde toujours");

// ─── sa voix ───
await l.click("[data-micro]");
await l.waitForSelector("[data-voix-depuis='2']");
await vue(l, "11-je-t-ecoute");
await l.click("[data-envoyer-mot]");
await l.waitForSelector("[data-piece=vocal]");
fil = await filDe(TOM, ID.LINA);
const { adresse, duree } = fil.messages.at(-1).piece;
const son = Buffer.from(await (await fetch(adresse)).arrayBuffer());
vrai(son.toString("latin1", 0, 4) === "RIFF" && duree > 1 && duree < 5, `sa voix : ${duree} s, lisible par tous les téléphones`);
await l.click("[data-ecouter]");
await l.waitForSelector("[data-ecouter=joue]");
await vue(l, "12-elle-parle");
await l.click("[data-micro]");
await l.click("[data-oublier-voix]");
vrai((await filDe(TOM, ID.LINA)).messages.length === fil.messages.length, "la croix : rien n'est parti");
await t.reload({ waitUntil: "networkidle" });
await ouvrir(t, TOM, ID.LINA);
await t.click("[data-ecouter]");
await t.waitForSelector(".pm-voisin .pm-bulle.voix");
vrai(true, "chez Tom, c'est le Mini-moi de Lina qui parle");
await vue(t, "13-tom-ecoute");

// ─── sur un ordinateur ───
await l.setViewportSize({ width: 1264, height: 830 });
vrai((await l.locator("button.pm-piece").evaluateAll((x) => Math.min(...x.map((y) => y.offsetHeight)))) > 140, "même quand il y en a beaucoup, chaque image garde sa taille");
await vue(l, "14-ordinateur");
await l.click("[data-plus]");
await vue(l, "15-ordinateur-tiroir");
await l.click("[data-chose=scene]");
await vue(l, "16-ordinateur-ecrire");
await l.click("[data-fermer]");
await l.click("[data-piece=joue]");
await l.waitForSelector("[data-film='1']");
o = await surSaTete(l);
vrai(o.dans && o.centre < 20 && o.dessus > -5 && o.dessus < 60, `la bulle suit celui qui parle (${JSON.stringify(o)})`);
await vue(l, "17-ordinateur-film");
await l.keyboard.press("Escape");
await l.locator("[data-piece=photo]").first().click();
await vue(l, "18-ordinateur-photo");
await l.keyboard.press("Escape");
await l.setViewportSize({ width: 390, height: 844 });

// ─── retirer : Tom retire la scène où on le fait parler ───
const n = (await filDe(LINA, ID.TOM)).messages.length;
const aRetirer = fil.messages.find((x) => x.piece?.quoi === "photo");
await t.locator("[data-piece=joue]").click();
await t.click(".pm-dessus [data-retirer-piece]");
await t.waitForFunction(() => !document.querySelector("[data-piece=joue]"));
await mini(TOM, "retirer-piece", { ami: ID.LINA, message: aRetirer.id });
vrai((await filDe(LINA, ID.TOM)).messages.length === n - 2, "retirées par Tom : elles disparaissent chez Lina aussi");
vrai((await fetch(aRetirer.piece.adresse)).status !== 200, "et le fichier n'existe plus");

// ─── la garde ───
vrai((await mini(MAX, "piece", { ami: ID.LINA, piece: photo })).statut === 403 && (await mini(LINA, "ou-deposer", { ami: ID.MAX, type: "video/mp4" })).statut === 403, "un adulte et une mineure : ni photo ni vidéo, dans aucun sens");
const max = await telephone();
await ouvrir(max, MAX, ID.LINA);
await max.click("[data-plus]");
vrai(!(await max.locator("[data-chose=photo]").count()) && !(await max.locator("[data-micro]").count()) && (await max.locator("[data-chose=scene]").count()), "il ne voit que la scène dans son « + »");
vrai((await mini(EVE, "piece", { ami: ID.LINA, piece: photo })).statut === 403, "sans dire son âge : pas de photo");
await mini(LINA, "piece", { ami: ID.EVE, piece: photo });
const vuParEve = (await filDe(EVE, ID.LINA)).messages.at(-1).piece;
vrai(vuParEve.quoi === "cachee" && vuParEve.pourquoi === "age" && !JSON.stringify(vuParEve).includes("http"), "Ève n'a pas dit son âge : la photo de Lina reste fermée");
const eve = await telephone();
await ouvrir(eve, EVE, ID.LINA);
await eve.click("[data-piece=cachee]");
await vue(eve, "19-son-age-d-abord");
await eve.selectOption("[data-naissance-mois]", "01");
await eve.selectOption("[data-naissance-annee]", String(an - 17));
await eve.click("[data-dire-mon-age]");
await eve.waitForSelector("[data-piece=photo]");
vrai(true, "elle le dit : la photo s'ouvre");
vrai((await mini(TOM, "piece", { ami: ID.MAX, piece: photo })).statut === 404 && (await mini(TOM, "piece", { ami: ID.LINA, piece: { quoi: "photo", donnees: "data:image/jpeg;base64,AAAA" } })).statut === 400 && (await mini(TOM, "piece", { ami: ID.LINA, piece: { quoi: "vocal", donnees: `data:audio/wav;base64,${PHOTO.toString("base64").slice(0, 60_000)}` } })).statut === 400, "ni à un inconnu, ni un faux fichier");
const d = (await mini(TOM, "ou-deposer", { ami: ID.LINA, type: "video/mp4" })).depot;
const f = new FormData();
f.append("", new Blob([Buffer.from("<html>pas une vidéo</html>")], { type: "video/mp4" }), "x");
await fetch(`${FAUX}/storage/v1/object/upload/sign/${d.seau}/${d.chemin}?token=${d.jeton}`, { method: "PUT", body: f });
vrai((await mini(TOM, "piece", { ami: ID.LINA, piece: { quoi: "video", fichier: d.fichier } })).statut === 400 && (await mini(TOM, "piece", { ami: ID.LINA, piece: { quoi: "video", fichier: "../../x.mp4" } })).statut === 400, "ni une page déguisée en vidéo, ni le fichier d'ailleurs");

// ─── un ami sans compte : Léo (17 ans) ───
const lien = (await mini(LINA, "lettre", { phrase: "Tu viens ?", role: "ange", image: photo.donnees })).lettre;
const q = await telephone();
await q.goto(`${BASE}/m/mot/${lien}`, { waitUntil: "networkidle" });
vrai(!(await q.locator("[data-plus],[data-micro]").count()), "avant d'être accepté : des mots seulement");
await q.fill("[data-mot]", "Oui !");
await q.click("[data-envoyer-mot]");
await q.fill("[data-mon-prenom]", "Léo");
await q.selectOption("[data-naissance-mois]", "01");
await q.selectOption("[data-naissance-annee]", String(an - 17));
await q.click("[data-envoyer-reponse]");
await q.waitForSelector("[data-vue=partie]");
const cle = await q.evaluate((j) => localStorage.getItem(`clikme-mot-${j}`), lien);
vrai((await poster("/api/mini", { action: "piece", lettre: lien, cle, piece: photo })).statut === 410, "pas encore lu : sa photo n'arrive pas");
const id = (await mini(LINA, "etat")).carnet.lettres.reponses[0].id;
await mini(LINA, "reponse", { id, quoi: "lire" });
await q.reload({ waitUntil: "networkidle" });
await q.waitForSelector("[data-vue=conversation]");
await q.click("[data-plus]");
await q.setInputFiles("[data-fichier]", { name: "a.jpg", mimeType: "image/jpeg", buffer: PHOTO });
await q.click("[data-envoyer-piece]");
await q.waitForSelector("[data-piece=photo]");
await q.click("[data-plus]");
await q.setInputFiles("[data-fichier]", { name: "a.mp4", mimeType: "video/mp4", buffer: FILM });
await q.click("[data-envoyer-piece]");
await q.waitForSelector("[data-piece=video]", { timeout: 20_000 });
vrai((await mini(LINA, "piece", { id, piece: { quoi: "joue", textes: ["On y va ?", "", "Vite !"], ciel: "orage" } })).ok, "Lina lui joue une scène");
await q.reload({ waitUntil: "networkidle" });
await q.click("[data-piece=joue]");
await q.waitForSelector("[data-film='0']");
await vue(q, "20-film-chez-leo");
await q.click("[data-fermer]");
await vue(q, "21-chez-leo");
await l.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
await l.click("[data-onglet-mini=messages]");
await l.click("[data-une-reponse]");
await l.waitForSelector("[data-piece=video]");
await vue(l, "22-leo-chez-lina");
const deLeo = (await mini(LINA, "etat")).carnet.lettres.reponses[0].mots.find((x) => x.piece?.quoi === "photo");
await mini(LINA, "retirer-piece", { id, message: deLeo.id });
await q.reload({ waitUntil: "networkidle" });
await q.waitForSelector("[data-piece=video]");
vrai(!(await q.locator("[data-piece=photo]").count()) && (await fetch(deLeo.piece.adresse)).status !== 200, "retirée par Lina : elle disparaît chez Léo aussi");
const video = (await mini(LINA, "etat")).carnet.lettres.reponses[0].mots.find((x) => x.piece?.quoi === "video").piece.adresse;
await mini(LINA, "reponse", { id, quoi: "signaler" });
vrai((await fetch(video)).status !== 200, "signalé : tout disparaît de la conversation");

// ─── signaler un ami ───
await mini(TOM, "piece", { ami: ID.LINA, piece: photo });
await l.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
await l.click("[data-onglet-mini=messages]");
await l.click(`[data-fil="${ID.TOM}"]`);
await l.click("[data-points]");
await l.click("[data-choix=signaler]");
await l.waitForFunction((x) => !document.querySelector(`[data-fil="${x}"]`) && document.querySelector(".pm-cote-liste.ici"), ID.TOM);
vrai(!(await mini(TOM, "etat")).carnet.amis.length, "signalé : ils ne sont plus amis");
const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await fetch(`${FAUX}/rest/v1/admins`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ user_id: ADMIN }]) });
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };
const admin = await telephone();
await admin.context().addCookies([{ name: "sb-127-auth-token", value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`, url: BASE }]);
await admin.goto(`${BASE}/admin/humain/signales`, { waitUntil: "networkidle" });
vrai((await admin.locator("[data-signale=ami] img[data-fichier]").count()) >= 1 && (await admin.locator("[data-signale=reponse] video[data-fichier]").count()) === 1, "le propriétaire relit la photo de Tom et la vidéo de Léo");
await admin.screenshot({ path: `${D}/pieces-23-admin.png` });

vrai((await ia()).length === avant, "rien ne se fabrique : 0 $");
vrai(erreurs.length === 0, `aucune erreur dans les pages ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ Photos, vidéos, voix et scènes : tout va bien");
