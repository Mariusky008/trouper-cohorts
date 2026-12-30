// 📺 LE PETIT CLIKME : LES VIDÉOS DU JOUR DANS « MESSAGES » (`docs/univers/album.md` § 30), contre le faux Supabase, un faux lecteur
// YouTube et de fausses vignettes (rien ne part chez YouTube, 0 $).
//
// Lina choisit trois passions en touchant les bulles, regarde une vidéo, touche « Là ! », recule d'une seconde, garde ce moment pour
// elle, le montre à Tom avec un mot, puis à un ami sans compte. Tom et l'ami la rouvrent trois secondes avant ; le Mini-moi réagit
// dessous, à la seconde. Une autre vidéo que celles du jour ne part pas, et un gros mot non plus.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poserCarnet, tournerRush, vrai } from "./mini-commun.mjs";

const sharp = (await import("sharp")).default;
const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, NINA] = ["lina", "tomm", "nina"].map((x) => `essai-videos-${x}-0123456789abcd`);
const ID = { LINA: "4c4c4c4c4c4c", TOM: "5d5d5d5d5d5d", NINA: "6e6e6e6e6e6e" };
const naissance = `${new Date().getFullYear() - 25}-01`;
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
await poserCarnet(LINA, { id: ID.LINA, prenom: "Lina", ville: "Dax", naissance, role: "ange", roles: { normal: { le, par: "achat" }, ange: { le, par: "achat" }, demon: { le, par: "achat" } }, amis: [{ id: ID.TOM, prenom: "Tom", le }] }, { normal: costume("normal"), ange: costume("ange"), demon: costume("demon") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", naissance, role: "normal", roles: { normal: { le, par: "achat" } }, pretes: ["normal"], amis: [{ id: ID.LINA, prenom: "Lina", le }] }, { normal: costume("normal") });
await poserCarnet(NINA, { id: ID.NINA, prenom: "Nina", ville: "Dax", naissance, role: "normal", roles: { normal: { le, par: "achat" } } }, { normal: costume("normal") });

// ─── la sélection de la nuit : deux vidéos par thème, et une en hauteur (elle n'a pas sa place ici) ───
const TITRES = { foot: "Le but que personne n’a vu venir", humour: "Il fait croire à sa mère qu’il a adopté un lama", cuisine: "Le gratin de ma grand-mère", musique: "Une chanson en une prise", animaux: "Ce chat ouvre toutes les portes", jeux: "Fini en deux minutes", series: "La bande annonce", mode: "Trois tenues", sciences: "Pourquoi le ciel est bleu" };
const id = (t, k) => `${t}${k}xxxxxxxxxxx`.slice(0, 11);
const selection = (j, t, videos) => fetch(`${FAUX}/storage/v1/object/figurines-clients/decouvrir/selection/${j}/${t}-jeunes.json`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jour: j, theme: t, jeunes: true, le, videos }) });
const v = (t, k, plus = {}) => ({ id: id(t, k), titre: k === 1 ? TITRES[t] : `${TITRES[t]}, la suite`, chaine: `La chaîne ${t}`, duree: 150, publiee: le, ...plus });
const hier = new Date(Date.parse(`${jour}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
// (la mode n'a rien eu cette nuit : celles d'hier servent)
for (const t of Object.keys(TITRES)) await selection(t === "mode" ? hier : jour, t, [v(t, 0, { hauteur: true }), v(t, 1), v(t, 2)]);
const avant = (await ia()).length;

const b = await lancer();
const erreurs = [];
/** Le lecteur de YouTube, en faux : il joue vraiment le temps, et note ce qu'on lui demande. */
const FAUX_YT = `
window.__yt = [];
window.YT = { Player: function (el, o) {
  const moi = { host: o.host, id: o.videoId, debut: (o.playerVars || {}).start || 0, controls: (o.playerVars || {}).controls, t: (o.playerVars || {}).start || 0, joue: false, parti: false };
  window.__yt.push(moi);
  const f = document.createElement("iframe");
  f.srcdoc = "<body style='margin:0;background:#234'></body>";
  el.replaceWith(f);
  const h = setInterval(() => { if (moi.joue) moi.t += 0.1; }, 100);
  this.playVideo = () => { moi.joue = true; };
  this.pauseVideo = () => { moi.joue = false; };
  this.seekTo = (s) => { moi.t = s; };
  this.getCurrentTime = () => moi.t;
  this.destroy = () => { moi.parti = true; clearInterval(h); f.remove(); };
  const code = window.__refus && window.__refus(o.videoId, o.host);
  setTimeout(() => (code ? o.events.onError({ data: code, target: this }) : o.events && o.events.onReady && o.events.onReady({ target: this })), 40);
} };
window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();`;
const page = async (o = {}) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", ...o });
  await ctx.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
  await ctx.route("https://i.ytimg.com/**", async (r) => {
    const n = [...r.request().url()].reduce((x, c) => (x * 31 + c.charCodeAt(0)) % 360, 7);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="hsl(${n},80%,62%)"/><stop offset="1" stop-color="hsl(${(n + 70) % 360},70%,28%)"/></linearGradient></defs><rect width="320" height="180" fill="url(#a)"/><circle cx="${90 + (n % 140)}" cy="96" r="46" fill="#fff" opacity=".75"/></svg>`;
    await r.fulfill({ status: 200, contentType: "image/jpeg", body: await sharp(Buffer.from(svg)).jpeg().toBuffer() });
  });
  // (les réactions se filment pour de bon à la fin de cet essai seulement : avant, « plus rien ne se filme aujourd'hui »)
  await ctx.route("**/api/mini", (r) => (/"action":"reaction-filmee"/.test(r.request().postData() ?? "") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"clip":"","attend":false}' }) : r.fallback()));
  const p = await ctx.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(400);
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/videos-${nom}.png` });
};
const messages = async (p, j) => {
  await p.goto(`${BASE}/m/${j}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
};
const lecteur = (p) => p.evaluate(() => window.__yt.filter((x) => !x.parti).at(-1));
const avancer = (p, t) => p.evaluate((x) => void (window.__yt.filter((y) => !y.parti).at(-1).t = x), t);
/** Rien de nous devant le lecteur, et il n'est jamais trop petit (les règles de YouTube). */
const lecteurLibre = (p) =>
  p.evaluate(() => {
    const f = document.querySelector("[data-lecteur] iframe");
    const r = f.getBoundingClientRect();
    const points = [0.02, 0.25, 0.5, 0.75, 0.98].flatMap((x) => [0.03, 0.25, 0.5, 0.75, 0.97].map((y) => document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)));
    return r.width >= 200 && r.height >= 200 && points.every((e) => e === f);
  });

// ─── ses trois passions ───
const l = await page();
await messages(l, LINA);
await l.waitForSelector(".pm-cote-liste.ici [data-videos-du-jour='0']");
vrai((await l.locator(".pm-cote-liste.ici .pm-caps button").nth(1).getAttribute("data-videos-du-jour")) !== null && (await l.locator("[data-videos-du-jour] [aria-label=Nouveau]").count()) === 1, "en haut de Messages, à côté de la surprise : ses vidéos, avec un point");
await vue(l, "1-messages");
await l.click("[data-videos-du-jour]");
await l.waitForSelector("[data-passions='0']");
vrai((await l.locator("[data-passion]").count()) === 9, "neuf bulles autour de son Mini-moi");
await vue(l, "2-passions");
await l.click("[data-passion=humour]");
vrai((await l.innerText("[data-bulle]")) === "J’espère que c’est drôle", "son Mini-moi réagit à chaque bulle");
await l.click("[data-passion=animaux]");
await l.click("[data-place='1']");
vrai((await l.getAttribute("[data-passions]", "data-passions")) === "1", "touchée en bas, elle s'en va");
await vue(l, "3-une-passion");
await l.click("[data-passion=foot]");
await l.click("[data-passion=mode]");
await l.waitForSelector("[data-trois='0']");
const { duJour } = await mini(LINA, "videos");
vrai(duJour.passions.join() === "humour,foot,mode" && !JSON.stringify(duJour).includes(id("foot", 0)) && duJour.videos.mode.length === 2, "ses passions sont gardées ; jamais une vidéo en hauteur ; celles d'hier si la nuit n'a rien donné");
vrai((await mini(LINA, "passions", { passions: ["foot", "foot", "politique"] })).statut === 400, "trois, différentes, et seulement celles-là");

// ─── les trois du jour ───
vrai((await l.locator("[data-video]").count()) === 3, "trois vidéos, une par passion");
await vue(l, "4-trois");
await l.click("[data-en-voir-d-autres]");
await l.waitForSelector(`[data-trois='1'] [data-video="${id("humour", 2)}"]`);
await l.click("[data-en-voir-d-autres]");
await l.click(`[data-trois='0'] [data-video="${id("humour", 1)}"]`);

// ─── « Là ! » ───
await l.waitForFunction(() => window.__yt?.some((x) => x.joue));
vrai((await lecteurLibre(l)) && (await lecteur(l)).controls === 1, "le lecteur de YouTube, entier : rien devant, ses boutons, 200 px au moins");
vrai(/Un moment à montrer/.test(await l.innerText("[data-bulle]")) && /Partage ce moment précis/.test(await l.innerText(".pm-vj")), "avant de toucher « Là ! », on sait à quoi il sert");
await vue(l, "5-regarder");
await avancer(l, 73);
await l.waitForTimeout(150);
await l.click("[data-la-toucher]");
const t0 = Number(await l.getAttribute("[data-la]", "data-la"));
vrai(t0 >= 72 && t0 <= 74 && !(await lecteur(l)).joue && (await lecteur(l)).t === t0, "« Là ! » : la vidéo s'arrête sur la seconde");
await l.click("[data-seconde='-1']");
vrai(Number(await l.getAttribute("[data-la]", "data-la")) === t0 - 1 && (await lecteur(l)).t === t0 - 1, "une seconde plus tôt");
await l.click("[data-reaction=adore]");
vrai((await l.innerText("[data-bulle]")) === "J’adore !" && (await lecteurLibre(l)), "son Démon adore, sous la vidéo");
await vue(l, "6-la");
await l.click("[data-pour-moi]");
await l.waitForFunction(() => /gardé/.test(document.querySelector("[data-bulle]").innerText));
const [gardee] = (await mini(LINA, "garde")).garde;
vrai(gardee.quoi === "lien" && gardee.titre === TITRES.humour && gardee.valeur === `https://youtu.be/${id("humour", 1)}?t=${t0 - 1}`, "« Pour moi » : rangée chez son Ange, à la bonne seconde");

// ─── à Tom ───
await l.click(`[data-montrer-a="${ID.TOM}"]`);
await l.waitForSelector(`[data-joint="${id("humour", 1)}"]`);
vrai(!(await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.some((m) => m.quoi === "piece"), "dans la conversation, au-dessus du champ : rien n'est parti tout seul");
await vue(l, "7-chez-tom");
await l.fill("[data-mot]", "Regarde sa tête");
await l.click("[data-envoyer-mot]");
await l.waitForSelector("[data-piece=moment]");
vrai((await l.locator("[data-joint]").count()) === 0 && /Regarde sa tête/.test(await l.innerText("[data-piece=moment]")), "la vidéo et son mot : un seul message");
await vue(l, "8-partie");
const recue = (await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.find((m) => m.quoi === "piece").piece;
vrai(recue.quoi === "moment" && recue.la === t0 - 1 && recue.role === "demon" && recue.titre === TITRES.humour && recue.image, "Tom reçoit la seconde, la réaction et le Mini-moi de Lina");
const piece = (plus) => mini(LINA, "piece", { ami: ID.TOM, piece: { quoi: "moment", passion: "foot", video: id("foot", 1), la: 4, role: "ange", reaction: "rire", ...plus } });
vrai((await piece({ video: "dQw4w9WgXcQ" })).statut === 410 && (await piece({ role: "heros" })).statut === 400 && (await piece({ mot: "connard" })).statut === 400, "ni une autre vidéo, ni un Mini-moi fermé, ni un gros mot");
const large = await piece({ la: 99_999, titre: "Un faux titre" });
const derniere = large.fil.messages.at(-1).piece;
vrai(derniere.la === 149 && derniere.titre === TITRES.foot, "la seconde reste dans la vidéo, et le titre est le vrai");

const t = await page();
await messages(t, TOM);
vrai(/Une vidéo à voir/.test(await t.innerText(`[data-fil="${ID.LINA}"]`)), "dans la liste de Tom : « Une vidéo à voir »");
await t.click(`[data-fil="${ID.LINA}"]`);
await t.locator("[data-piece=moment]").first().click();
await t.waitForFunction(() => window.__yt?.length);
const chezTom = await lecteur(t);
vrai(chezTom.debut === t0 - 4 && !chezTom.joue, "chez Tom : prête trois secondes avant, c'est lui qui la lance");
await t.evaluate(() => void (window.__yt.at(-1).joue = true));
await t.waitForSelector("[data-reagi='1']", { timeout: 8000 });
vrai((await t.innerText(".pm-vj [data-bulle]")) === "J’adore !" && (await lecteurLibre(t)), "à la seconde, le Démon de Lina réagit dessous");
await vue(t, "9-tom-regarde");
await t.click("[data-retour]");

// ─── à un ami sans compte ───
await l.click(".pm-ret");
await l.waitForSelector(".pm-cote-liste.ici [data-videos-du-jour='3']");
await vue(l, "10-messages-trois");
await l.click("[data-videos-du-jour]");
await l.click(`[data-video="${id("foot", 1)}"]`);
await l.waitForFunction(() => window.__yt?.some((x) => x.joue));
await avancer(l, 8.6);
await l.click("[data-la-toucher]");
await l.click("[data-reaction=quoi]");
// (🌍 ses réseaux : son image et le lien à la seconde partent par la feuille de partage du téléphone)
await l.evaluate(() => {
  navigator.share = async (x) => void (window.__reseaux = { texte: x.text, taille: x.files[0].size, image: await new Promise((ok) => Object.assign(new FileReader(), { onload: (e) => ok(e.target.result) }).readAsDataURL(x.files[0])) });
  navigator.canShare = () => true;
});
await l.click("[data-mes-reseaux]:enabled");
await l.waitForFunction(() => window.__reseaux);
const reseaux = await l.evaluate(() => window.__reseaux);
vrai(reseaux.texte === `Regarde à 0:08 : https://youtu.be/${id("foot", 1)}?t=8` && reseaux.taille > 20_000, "ses réseaux : son Mini-moi en image, et la vidéo à la seconde");
fs.writeFileSync(`${D}/videos-6b-image-reseaux.jpg`, Buffer.from(reseaux.image.split(",")[1], "base64"));
await l.click("[data-montrer-a=nouveau]");
await l.waitForSelector(`[data-joint="${id("foot", 1)}"]`);
vrai((await l.innerText("[data-bulle]")) === "Quoi ?!" && (await l.locator("[data-idee-message]").count()) === 0, "un ami de plus : la vidéo jointe, et son Mini-moi dit déjà quelque chose");
await vue(l, "11-nouvel-ami");
await l.evaluate(() => {
  navigator.share = (x) => ((window.__part = x), Promise.resolve());
  navigator.canShare = () => true;
});
await l.waitForFunction(() => !document.querySelector("[data-envoyer-a-un-ami]").disabled);
await l.click("[data-envoyer-a-un-ami]");
await l.waitForFunction(() => window.__part);
const part = await l.evaluate(() => `${window.__part.text ?? ""} ${window.__part.url ?? ""}`);
const lettre = /\/m\/mot\/([\w-]+)/.exec(part)?.[1];
vrai(lettre && /Regarde à 0:08/.test(part), "le lien part : « Regarde à 0:08 »");

const a = await page({ viewport: { width: 360, height: 640 } });
await a.goto(`${BASE}/m/mot/${lettre}`, { waitUntil: "networkidle" });
await a.waitForFunction(() => window.__yt?.length);
vrai(/Lina te montre ça/.test(await a.innerText("body")) && (await lecteur(a)).debut === 5 && (await lecteurLibre(a)), "l'ami ouvre le lien : la vidéo d'abord, trois secondes avant, sans compte");
await vue(a, "12-ami");
await a.evaluate(() => void (window.__yt.at(-1).joue = true));
await a.waitForSelector("[data-reagi='1']", { timeout: 8000 });
await vue(a, "13-ami-reagit");
await a.fill("[data-mot]", "Mais NON !");
await a.click("[data-envoyer-mot]");
await a.fill("[data-mon-prenom]", "Léo");
await a.waitForSelector("[data-mois], select", { timeout: 5000 });
await vue(a, "14-ami-prenom");
const r = await mini("", "repondre-lettre", { lettre, texte: "Mais NON !", prenom: "Léo", naissance, appareil: "0123456789abcdef-leo" });
vrai(r.cle, "Léo répond");
await l.click("[data-onglet-mini=messages]").catch(() => undefined);
await messages(l, LINA);
await l.click("[data-une-reponse]");
await l.click("[data-lire]");
await l.waitForSelector("[data-reponse=lue]");
vrai((await l.locator("[data-piece=moment]").count()) === 1, "chez Lina, leur conversation commence par la vidéo");
await vue(l, "15-leo");
await l.click("[data-piece=moment]");
await l.waitForSelector("[data-lecteur]");
vrai((await l.locator("[data-retirer-piece]").count()) === 0, "elle la revoit ; la première ne se retire pas");
await l.click("[data-retour]");
const { lettres } = (await mini(LINA, "etat")).carnet;
vrai((await mini(LINA, "piece", { id: lettres.reponses[0].id, piece: { quoi: "moment", passion: "mode", video: id("mode", 1), la: 0, role: "normal", reaction: "honte" } })).ok, "et Léo peut en recevoir d'autres (celle d'hier aussi, sans un mot)");
vrai((await mini("", "suite-lettre", { lettre, cle: r.cle })).suite.mots.at(-1).piece.quoi === "moment", "Léo la voit");

// ─── petit téléphone, ordinateur ───
const p = await page({ viewport: { width: 360, height: 640 } });
await messages(p, NINA);
await p.waitForSelector(".pm-cote-liste.ici [data-videos-du-jour='0']");
await vue(p, "16-premier-jour");
const place = await p.evaluate(() => {
  const [champ, menu, surprise, gardien] = ["[data-ecrire-ailleurs]", ".pm-nav", ".pm-caps [data-ligne-matin]", ".pm-caps [data-mon-gardien]"].map((x) => document.querySelector(x).getBoundingClientRect());
  return { champ: Math.round(menu.top - champ.bottom), cote: Math.abs(surprise.top - gardien.top) };
});
vrai(place.champ >= 0 && place.cote < 1, `petit téléphone, premier jour : la surprise à côté de son gardien, et « Écrire à un ami » se voit sans défiler (${JSON.stringify(place)})`);
await p.click(".pm-cote-liste.ici [data-videos-du-jour]");
await p.waitForSelector("[data-passions]");
await vue(p, "17-petit-passions");
for (const x of ["cuisine", "jeux", "sciences"]) await p.click(`[data-passion=${x}]`);
await p.waitForSelector("[data-trois]");
await vue(p, "18-petit-trois");
await p.click(`[data-video="${id("cuisine", 1)}"]`);
await p.waitForFunction(() => window.__yt?.some((x) => x.joue));
await vue(p, "19-petit-regarder");
await p.click("[data-la-toucher]");
await vue(p, "20-petit-la");
vrai(await lecteurLibre(p), "sur un petit téléphone aussi : rien devant le lecteur");
const o = await page({ viewport: { width: 1280, height: 800 } });
await messages(o, LINA);
await o.click(".pm-cote-liste [data-videos-du-jour]");
await vue(o, "21-ordinateur-trois");
// (le propriétaire, 30 décembre 2026 : « je ne peux pas sortir », il n'avait pas vu la flèche)
const aCote = () => o.evaluate(() => ["[data-fil]", ".pm-cote-liste [data-videos-du-jour]", ".pm-nav [data-onglet-mini=messages]"].every((x) => {
  const e = document.querySelector(x);
  const r = e.getBoundingClientRect();
  return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
}));
vrai(await aCote(), "sur un ordinateur : ses conversations et le menu restent à gauche des vidéos");
await o.click(`[data-fil="${ID.TOM}"]`);
await o.waitForSelector("[data-mot]");
vrai((await o.locator(".pm-vj[role=dialog]").count()) === 0, "un toucher sur Tom : on sort des vidéos, dans sa conversation");
await o.click(".pm-cote-liste [data-videos-du-jour]");
await o.click("[data-video]");
await o.waitForFunction(() => window.__yt?.some((x) => x.joue));
vrai((await aCote()) && (await lecteurLibre(o)), "pendant une vidéo aussi, et rien devant le lecteur");
await o.click(".pm-nav [data-onglet-mini=messages]");
await o.waitForSelector(".pm-cote-liste.ici");
vrai((await o.locator(".pm-vj[role=dialog]").count()) === 0, "« Messages » en bas : on est sorti");
await o.click(".pm-cote-liste [data-videos-du-jour]");
await o.click("[data-changer-passions]");
await vue(o, "22-ordinateur-passions");
await o.click("[data-retour]");
await o.click("[data-video]");
await o.waitForFunction(() => window.__yt?.some((x) => x.joue));
await avancer(o, 20);
await o.click("[data-la-toucher]");
await vue(o, "23-ordinateur-la");
await o.click("[data-mes-reseaux]:enabled");
await o.waitForSelector("[data-choix-partage=reseaux]");
await vue(o, "23b-ordinateur-reseaux");
const sorties = [];
await o.exposeFunction("sortie", (x) => void sorties.push(x));
await o.evaluate(() => void (window.open = (x) => (window.sortie(x), null)));
await o.click("[data-reseau=facebook]");
await o.waitForFunction(() => !document.querySelector("[data-choix-partage]"));
await o.click("[data-mes-reseaux]");
await o.click("[data-reseau=x]");
await o.waitForTimeout(200);
vrai(sorties.length === 2 && sorties.every((x) => /^https:\/\/(www\.facebook|x)\.com\//.test(x) && /youtu\.be%2F.+t%3D(19|20)/.test(x)), "sur un ordinateur, sans feuille de partage : Facebook et X s'ouvrent avec la vidéo à la seconde");

// ─── son rire, déjà filmé dans une conversation, se joue pour de vrai (les autres réactions : son image bouge) ───
const f = await page({ reducedMotion: "no-preference" });
await f.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${ID.LINA}/gestes/ange-rire.mp4`, { method: "POST", headers: { "content-type": "video/mp4" }, body: await tournerRush(f, "ange") });
await messages(f, LINA);
await f.click("[data-videos-du-jour]");
await f.click(`[data-video="${id("foot", 1)}"]`);
await f.waitForFunction(() => window.__yt?.some((x) => x.joue));
await avancer(f, 12);
await f.click("[data-la-toucher]");
await f.waitForSelector(".pm-vj .pm-joue.la [data-rush-geste]", { timeout: 8000 });
vrai((await f.innerText(".pm-vj .pm-joue")).includes("Là !!") && (await lecteurLibre(f)), "« Là ! » : son vrai rire, filmé, sous la vidéo");
vrai((await f.evaluate(() => getComputedStyle(document.querySelector(".pm-vj .pm-joue")).backgroundImage)) === "none", "rien derrière lui (le bouton « Là ! » porte la même classe)");
await vue(f, "24-rire-filme");
await f.waitForSelector(".pm-vj .pm-joue", { state: "detached", timeout: 12_000 });
await f.click("[data-reaction=quoi]");
await f.waitForTimeout(150);
vrai((await f.locator(".pm-vj [data-rush-geste]").count()) === 0 && (await f.evaluate(() => document.querySelector(".pm-vj .pm-vivant").getAnimations().length)) === 1, "« Quoi ?! » n'est pas filmé : son image bouge");
await piece({ la: 6, role: "ange", reaction: "rire" });
await piece({ la: 6, role: "normal", reaction: "rire" });
const [filme, pas] = (await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.slice(-2).map((m) => m.piece.clip);
vrai(filme && !pas, "Tom reçoit son rire filmé ; celui qui ne l'est pas reste une image, et rien ne se commande");
const g = await page({ reducedMotion: "no-preference" });
await messages(g, TOM);
await g.click(`[data-fil="${ID.LINA}"]`);
await g.locator("[data-piece=moment]").nth(-2).click();
await g.waitForFunction(() => window.__yt?.length);
await g.evaluate(() => void (window.__yt.at(-1).joue = true));
await g.waitForSelector(".pm-vj .pm-joue.la [data-rush-geste]", { timeout: 12_000 });
vrai((await g.innerText(".pm-vj .pm-joue")).includes("MDR !") && (await lecteurLibre(g)), "chez Tom, à la seconde : le vrai rire de Lina");
await vue(g, "25-tom-rire-filme");

vrai((await ia()).length === avant, "à part ces réactions : aucune IA, aucune recherche YouTube en plus");

// ─── les réactions filmées, ouvertes à tous : chacune une fois par personne, trois vidéos au plus ───
const filmer = (j, role, reaction) => mini(j, "reaction-filmee", { role, reaction });
const films = async () => (await ia()).slice(avant).filter((x) => x.startsWith("OMNI"));
const jusqua = async (f) => {
  for (let i = 0; i < 40; i++) {
    if (await f()) return true;
    await new Promise((ok) => setTimeout(ok, 300));
  }
  return false;
};
vrai((await filmer(LINA, "ange", "bisou")).statut === 409 && (await filmer(LINA, "showman", "quoi")).statut === 409 && !(await films()).length, "ni un autre geste, ni un Mini-moi qu'elle n'a pas");
await f.context().unroute("**/api/mini");
await f.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
await f.click("[data-onglet-mini=messages]");
await f.click("[data-videos-du-jour]");
await f.click(`[data-video="${id("foot", 1)}"]`);
await f.waitForFunction(() => window.__yt?.some((x) => x.joue));
await f.click("[data-la-toucher]");
await f.click("[data-reaction=honte]");
await f.click("[data-reaction=quoi]");
vrai((await jusqua(async () => (await films()).length === 1)) && /360p/.test((await films())[0]) && / 3s /.test((await films())[0]) && /disbelief/.test((await films())[0]), "« Quoi ?! », où il s'arrête, se filme : une vidéo de 3 s, pas celle qu'il n'a fait que toucher");
vrai(await jusqua(async () => (await filmer(LINA, "ange", "quoi")).clip), "elle arrive");
await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${ID.LINA}/gestes/ange-quoi.mp4`, { method: "POST", headers: { "content-type": "video/mp4", "x-upsert": "true" }, body: await tournerRush(f, "ange") });
await f.waitForSelector(".pm-vj .pm-joue.la [data-rush-geste]", { timeout: 15_000 });
vrai((await f.innerText(".pm-vj .pm-joue")).includes("Quoi ?!"), "et se joue toute seule, dès qu'elle est là");
await vue(f, "26-quoi-filme");
await filmer(LINA, "ange", "quoi");
await filmer(LINA, "ange", "honte");
await jusqua(async () => (await films()).length === 2);
await filmer(LINA, "demon", "adore");
await jusqua(async () => (await films()).length === 3);
const encore = await filmer(LINA, "normal", "quoi");
await new Promise((ok) => setTimeout(ok, 1500));
vrai((await films()).length === 3 && !encore.attend && !encore.clip, "trois vidéos par personne, jamais une quatrième ; avec un autre Mini-moi, son image bouge");
await piece({ la: 6, role: "ange", reaction: "honte" });
vrai(await jusqua(async () => (await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.at(-1).piece.clip), "Tom la voit filmée aussi");


// ─── le plafond du jour : rien ne se commande, et son téléphone n'attend pas ───
const aujourdhui = new Date().toISOString().slice(0, 10);
for (let k = 0; k < 20; k++) await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_gestes/${aujourdhui}/autre-${k}.json`, { method: "POST", headers: { "content-type": "application/json", "x-upsert": "true" }, body: "{}" });
const roleDeTom = (await mini(TOM, "etat")).carnet.role;
const trop = await filmer(TOM, roleDeTom, "quoi");
await new Promise((ok) => setTimeout(ok, 1000));
vrai(trop.statut === 200 && !trop.attend && !trop.clip && (await films()).length === 3, "vingt vidéos aujourd'hui : on n'en commande plus, son image bouge");

// ─── YouTube refuse de lire une vidéo : jamais un cul-de-sac ───
const refus = async (regle, o) => {
  const q = await page(o);
  await q.addInitScript(`window.__refus = ${regle}`);
  await messages(q, LINA);
  await q.click("[data-videos-du-jour]");
  await q.click(`[data-video="${id("foot", 1)}"]`);
  return q;
};
// (sa première façon de lire ne marche pas : la deuxième, sans rien dire)
const n = await refus(`(v, h) => (/nocookie/.test(h) ? 153 : 0)`);
await n.waitForFunction(() => window.__yt?.some((x) => x.joue));
vrai((await lecteur(n)).host === "https://www.youtube.com" && (await n.locator("[data-rate]").count()) === 0 && (await n.isEnabled("[data-la-toucher]")), "un premier refus : le lecteur essaie autrement, et elle part");
// (YouTube ne répond pas du tout : on ne le dit pas de la vidéo)
const u = await refus("() => 153", { viewport: { width: 360, height: 640 } });
await u.waitForSelector("[data-rate='153']");
vrai(/YouTube ne répond pas ici/.test(await u.innerText("[data-rate]")) && (await u.locator("[data-la-toucher]").count()) === 0, "rien ne se lit : c'est dit, avec le code, et « Là ! » n'est plus là");
await vue(u, "26-youtube-muet");
await u.click("[data-retour]");
vrai((await u.locator(`[data-video="${id("foot", 1)}"]`).count()) === 1, "… et la vidéo, qui n'y est pour rien, reste proposée");
// (son propriétaire l'interdit ailleurs que sur YouTube)
const w = await refus(`(v) => (v === "${id("foot", 1)}" ? 150 : 0)`);
await w.waitForSelector("[data-rate='150']");
vrai(/que sur YouTube/.test(await w.innerText("[data-rate]")) && (await w.locator("[data-la-toucher]").count()) === 0, "une vidéo interdite ici : « Là ! » s'en va");
await vue(w, "27-refusee");
await w.click("[data-une-autre]");
await w.waitForSelector(`[data-lecteur="${id("foot", 2)}"]`);
await w.waitForFunction(() => window.__yt.at(-1).joue);
vrai(await w.isEnabled("[data-la-toucher]"), "« Une autre vidéo » : celle d'après, de la même passion, et « Là ! » revient");
await w.click("[data-retour]");
await w.waitForSelector("[data-trois]");
vrai((await w.locator(`[data-video="${id("foot", 1)}"]`).count()) === 0 && (await w.locator("[data-video]").count()) === 3, "elle n'est plus proposée, et il y en a toujours trois");
const encoreLa = async () => JSON.stringify((await mini(LINA, "videos")).duJour.videos.foot).includes(id("foot", 1));
vrai(await encoreLa(), "un seul téléphone ne l'enlève pas aux autres");
await mini(LINA, "video-refusee", { video: id("foot", 1) });
vrai(await encoreLa(), "… même s'il le redit");
await mini(TOM, "video-refusee", { video: id("foot", 1) });
vrai(!(await encoreLa()), "deux personnes : elle quitte la sélection");
// (un bloqueur arrête le script de YouTube : le cadre seul, avec les mêmes ordres)
const x = await page();
await x.route("https://www.youtube.com/iframe_api", (r) => r.abort());
await x.route("https://www.youtube-nocookie.com/embed/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "text/html",
    body: `<body style="margin:0;background:#234"><script>
let t = 0, joue = false, dit = (o) => parent.postMessage(JSON.stringify(o), "*");
setInterval(() => { if (joue) { t += 0.1; dit({ event: "infoDelivery", info: { currentTime: t } }); } }, 100);
addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.event === "listening") dit({ event: "onReady", info: null }); if (m.func === "playVideo") joue = true; if (m.func === "pauseVideo") joue = false; if (m.func === "seekTo") { t = m.args[0]; document.title = "la " + t; } });
</script>`,
  }),
);
await messages(x, LINA);
await x.click("[data-videos-du-jour]");
await x.locator("[data-video]").first().click();
await x.waitForSelector("[data-la-toucher]:enabled");
await x.waitForTimeout(2600);
await x.click("[data-la-toucher]");
const s0 = Number(await x.getAttribute("[data-la]", "data-la"));
const cadre = x.frames().find((k) => /nocookie/.test(k.url()));
// (l'ordre part par message : le cadre le reçoit un instant après)
const recu = await cadre.waitForFunction((t) => document.title === `la ${t}`, s0, { timeout: 5000 }).then(
  () => true,
  () => false,
);
vrai(s0 >= 1 && s0 <= 4 && recu && (await lecteurLibre(x)), `sans le script de YouTube : elle se lit quand même, et « Là ! » tombe sur la bonne seconde (${s0} s)`);

vrai(!erreurs.length, `aucune erreur dans la page (${erreurs.slice(0, 3).join(" | ")})`);
await b.close();
