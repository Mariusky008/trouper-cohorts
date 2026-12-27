// ⭐ LE PETIT CLIKME : SES YOUTUBEURS PRÉFÉRÉS (`docs/univers/album.md` § 30.9), contre le faux Supabase et le faux YouTube (0 $).
//
// Lina a ses passions. Sous ses trois vidéos, elle ouvre « Tes youtubeurs », fait défiler, en touche un, en ajoute un autre par son
// @nom, et leurs nouvelles vidéos passent en premier. Le lendemain sans nouveauté, ses passions complètent. Une vidéo réservée aux
// adultes ne passe jamais, et celle d'un youtubeur qu'elle ne suit pas ne part pas.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const sharp = (await import("sharp")).default;
const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM] = ["lina", "tomm"].map((x) => `essai-tubers-${x}-0123456789abcd`);
const ID = { LINA: "7a7a7a7a7a7a", TOM: "8b8b8b8b8b8b" };
const naissance = `${new Date().getFullYear() - 16}-01`;
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const poser = (chemin, corps) => fetch(`${FAUX}/storage/v1/object/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": "application/json", "x-upsert": "true" }, body: JSON.stringify(corps) });
const lire = (chemin) => fetch(`${FAUX}/storage/v1/object/figurines-clients/${chemin}`).then((r) => (r.ok ? r.json() : null), () => null);
const roles = { normal: { le, par: "achat" } };
await poserCarnet(LINA, { id: ID.LINA, prenom: "Lina", ville: "Dax", naissance, role: "normal", roles, amis: [{ id: ID.TOM, prenom: "Tom", le }] }, { normal: costume("normal") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", naissance, role: "normal", roles, amis: [{ id: ID.LINA, prenom: "Lina", le }] }, { normal: costume("normal") });
const TITRES = { foot: "Le but que personne n’a vu venir", humour: "Un lama dans le salon", cuisine: "Le gratin de ma grand-mère" };
for (const t of Object.keys(TITRES)) await poser(`decouvrir/selection/${jour}/${t}-jeunes.json`, { jour, theme: t, jeunes: true, le, videos: [1, 2].map((k) => ({ id: `${t}${k}xxxxxxxxxxx`.slice(0, 11), titre: TITRES[t], chaine: `La chaîne ${t}`, duree: 150, publiee: le })) });
await mini(LINA, "passions", { passions: ["foot", "humour", "cuisine"] });
const appels = () => fetch(`${FAUX}/__youtube-chaines`).then((r) => r.json());
const recherches = () => fetch(`${FAUX}/__youtube`).then((r) => r.json()).then((l) => l.length);
const avant = await recherches();

const b = await lancer();
const erreurs = [];
const page = async (o = {}) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", ...o });
  await ctx.route("https://www.youtube.com/iframe_api", (r) =>
    r.fulfill({ status: 200, contentType: "text/javascript", body: `window.YT={Player:function(el,o){const f=document.createElement("iframe");f.srcdoc="<body style='background:#234'>";el.replaceWith(f);window.__lit=o.videoId;this.playVideo=this.pauseVideo=this.seekTo=()=>{};this.getCurrentTime=()=>12;this.destroy=()=>f.remove();setTimeout(()=>o.events.onReady({target:this}),30)}};window.onYouTubeIframeAPIReady&&window.onYouTubeIframeAPIReady()` }),
  );
  const image = (forme) => async (r) => {
    const n = [...r.request().url()].reduce((x, c) => (x * 31 + c.charCodeAt(0)) % 360, 7);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="${forme}"><rect width="320" height="${forme}" fill="hsl(${n},65%,45%)"/><circle cx="160" cy="${forme / 2}" r="60" fill="hsl(${(n + 40) % 360},80%,75%)"/></svg>`;
    await r.fulfill({ status: 200, contentType: "image/jpeg", body: await sharp(Buffer.from(svg)).jpeg().toBuffer() });
  };
  await ctx.route("https://i.ytimg.com/**", image(180));
  await ctx.route("https://yt3.essai.test/**", image(320));
  const p = await ctx.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  await p.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  await p.click("[data-videos-du-jour]");
  await p.waitForSelector("[data-trois]");
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(400);
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/youtubeurs-${nom}.png` });
};
const passions = (p) => p.evaluate(() => [...document.querySelectorAll("[data-video]")].map((x) => x.dataset.video));

// ─── choisir ───
const l = await page();
vrai(/Leurs vidéos en premier/.test(await l.innerText("[data-mes-youtubeurs='0']")), "sous ses trois vidéos : « Tes youtubeurs », et ce que ça change");
await vue(l, "1-jour");
await l.click("[data-mes-youtubeurs]");
await l.waitForSelector("[data-youtubeurs='0'] .orbe img");
vrai((await l.locator("[data-ecran='0'] .defile>div:not([inert]) [data-youtubeur]").count()) === 8 && (await l.locator("[data-cest-bon]").count()) === 0, "huit bulles avec leur photo, et « Un autre »");
await vue(l, "2-choisir");
const SQUEEZIE = "UCWeg2Pkate69NFdBeuRFTAw";
await l.click(`[data-youtubeur=${SQUEEZIE}]`);
vrai((await l.innerText("[data-bulle]")) === "Lui, je dis toujours oui", "son Mini-moi réagit");
await l.click("[data-tourne='1']");
await l.waitForSelector("[data-ecran='1']");
await vue(l, "3-defile");
await l.mouse.move(195, 300);
await l.mouse.wheel(0, 120);
await l.waitForSelector("[data-ecran='2']");
vrai((await l.locator("[data-tourne='1']").count()) === 0, "la molette aussi fait défiler ; au bout, plus de flèche");
await l.click("[data-youtubeur=UCYnvxJ-PKiGXo_tYXpWAC-w]");
await l.click("[data-place='1']");
vrai((await l.getAttribute("[data-youtubeurs]", "data-youtubeurs")) === "1", "touché en bas, il s'en va");
await l.click("[data-un-autre]");
await l.fill("[data-lien-youtubeur]", "@introuvable");
await l.keyboard.press("Enter");
await l.waitForFunction(() => /Je ne trouve pas/.test(document.querySelector("[data-feuille-youtubeur]")?.innerText ?? ""));
await vue(l, "4-introuvable");
await l.fill("[data-lien-youtubeur]", "journaldelespace");
await l.keyboard.press("Enter");
await l.waitForSelector("[data-youtubeurs='2']");
vrai(/Journaldelespace/i.test(await l.innerText("[data-place='1']")), "« Un autre » : son nom sans le @ marche aussi");
await vue(l, "5-deux");
await l.click("[data-cest-bon]");

// ─── leurs vidéos d'abord ───
await l.waitForSelector("[data-trois='0']");
const { duJour } = await mini(LINA, "videos");
const trois = await passions(l);
vrai(duJour.youtubeurs.length === 2 && trois[0] === duJour.nouvelles[0].id && trois[1] === duJour.nouvelles[1].id && trois[0].slice(0, 9) !== trois[1].slice(0, 9) && trois[2].startsWith("foot1"), "une vidéo de chacun, puis ses passions complètent");
vrai(!duJour.nouvelles.some((v) => /[257]c$/.test(v.id)), "jamais celle réservée aux adultes, ni un format trop court, ni une vieille");
await vue(l, "6-les-leurs");
await l.click("[data-en-voir-d-autres]");
await l.waitForSelector("[data-trois='1']");
vrai((await passions(l)).join().startsWith("foot1"), "« En voir d'autres » : ses passions sont toujours là");
await l.click("[data-en-voir-d-autres]");
await l.click("[data-en-voir-d-autres]");
await l.click(`[data-trois='0'] [data-video="${trois[0]}"]`);
await l.waitForFunction((id) => window.__lit === id, trois[0]);
await l.click("[data-la-toucher]");
await l.click(`[data-montrer-a="${ID.TOM}"]`);
await l.waitForSelector(`[data-joint="${trois[0]}"]`);
await l.waitForFunction(() => !document.querySelector("[data-envoyer-mot]").disabled);
await l.click("[data-envoyer-mot]");
await l.waitForSelector("[data-piece=moment]");
const recue = (await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.find((m) => m.quoi === "piece").piece;
vrai(recue.video === trois[0], "elle montre à Tom la vidéo de son youtubeur");
const piece = { quoi: "moment", passion: "youtubeur", video: trois[0], la: 4, role: "normal", reaction: "rire" };
vrai((await mini(TOM, "piece", { ami: ID.LINA, piece })).statut === 410, "Tom, qui ne le suit pas, ne peut pas en envoyer une");

// ─── les règles ───
vrai((await mini(LINA, "mes-youtubeurs", { ids: ["pas-une-chaine"] })).statut === 400 && (await mini(LINA, "mes-youtubeurs", { ids: [1, 2, 3, 4].map((k) => `UC${String(k).repeat(22)}`) })).statut === 400, "trois au plus, et de vraies chaînes");
vrai((await recherches()) === avant, "aucune recherche YouTube");
const lues = async () => (await appels()).filter((x) => x.chemin === "playlistItems").length;
const n = await lues();
await mini(TOM, "mes-youtubeurs", { ids: [SQUEEZIE] });
vrai((await lues()) === n, "Tom suit le même : sa chaîne n'est pas relue");

// ─── le lendemain, rien de neuf ───
const veille = new Date(Date.now() - 3 * 86_400_000).toISOString();
const fiche = await lire(`mini/${ID.LINA}/chaines.json`);
await poser(`mini/${ID.LINA}/chaines.json`, { ...fiche, le: veille });
for (const c of fiche.chaines) {
  const f = await lire(`decouvrir/chaines/${c.id}.json`);
  await poser(`decouvrir/chaines/${c.id}.json`, { ...f, videos: f.videos.map((v) => ({ ...v, publiee: veille })) });
}
const p = await page({ viewport: { width: 360, height: 640 } });
vrai(/Rien de neuf/.test(await p.innerText("[data-mes-youtubeurs='2']")) && (await passions(p)).join() === "foot1xxxxxx,humour1xxxx,cuisine1xxx", "rien de neuf chez eux : ses trois passions, et c'est dit");
await vue(p, "7-petit-rien-de-neuf");
await p.click("[data-mes-youtubeurs]");
await p.waitForSelector("[data-cest-bon]");
await vue(p, "8-petit-choisir");
await p.click("[data-place='0']");
await p.click("[data-place='1']");
await p.click("[data-cest-bon]");
await p.waitForSelector("[data-mes-youtubeurs='0']");
vrai((await mini(LINA, "videos")).duJour.youtubeurs.length === 0, "elle les enlève tous : comme avant");
const o = await page({ viewport: { width: 1280, height: 800 } });
await o.click("[data-mes-youtubeurs]");
await o.waitForSelector(".orbe img");
await vue(o, "9-ordinateur");

vrai(!erreurs.length, `aucune erreur dans la page (${erreurs.slice(0, 3).join(" | ")})`);
await b.close();
