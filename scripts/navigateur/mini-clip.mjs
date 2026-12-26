// 🎥 LE PETIT CLIKME, LOT MC7 (`docs/univers/mini-clikme.md`), contre le faux Supabase (rien ne se fabrique, rien ne coûte).
//
// Le dire avec sa vraie voix (un faux micro), et faire son clip ; une vidéo à lui, son Mini-moi dedans, le clip tourné par le
// téléphone avec l'image et le son ; Double Verdict : ils débattent, il tranche.
import fs from "node:fs";
import { D, BASE, lancer } from "./commun.mjs";
import { FAUX, ID_K, ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const JETON = "essai-mini-clip-0123456789abcdef";
const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
await poserCarnet(JETON, { id: "eeeeeeeeeeee", prenom: "Kilian", ville: "Dax", role: "demon", roles: { demon: { le, par: "avis" }, ange: { le, par: "ami" } }, commerces: [{ site: ID_K, nom: "Chez Kilian", avis: "x", le }] }, { demon: costume("demon"), ange: costume("ange") });
const generees = (await ia()).length;

const b = await lancer({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", acceptDownloads: true, permissions: ["microphone"] });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  vrai(l <= 390 && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/clip-${nom}.png`, fullPage: true });
};
const dessinee = () => p.waitForSelector("[data-toile][data-prete]", { timeout: 20_000 });
const retour = () => p.getByRole("button", { name: "Retour" }).click();
/** Ce qu'il y a vraiment dans le clip : sa taille, sa durée, son son, la couleur en haut à gauche de l'image. */
const leClip = () =>
  p.evaluate(async () => {
    const v = document.querySelector("[data-clip]");
    if (v.readyState < 2) await new Promise((ok) => v.addEventListener("loadeddata", ok, { once: true }));
    const son = await new AudioContext().decodeAudioData(await (await fetch(v.src)).arrayBuffer());
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const g = c.getContext("2d");
    g.drawImage(v, 0, 0);
    return { l: v.videoWidth, h: v.videoHeight, duree: son.duration, fort: Math.max(...son.getChannelData(0).map(Math.abs)), pixel: [...g.getImageData(30, 500, 1, 1).data] };
  });

await p.goto(`${BASE}/m/${JETON}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=jouer]");
await p.click("[data-c-est-parti]");
await p.waitForSelector("[data-idee=video]");
await vue("1-que-faire");

// ─── sa voix ───
await p.click("[data-idee=photo]");
await dessinee();
await p.click("[data-ma-voix]");
await p.waitForSelector("[data-ma-voix=ecoute]");
await p.waitForTimeout(1800);
await p.click("[data-ma-voix=ecoute]");
await p.waitForSelector("[data-ma-voix=dite]");
vrai((await p.innerText("[data-partager]")) === "Faire mon clip", "sa voix est dite : la photo devient un clip");
await vue("2-sa-voix");
await p.click("[data-partager]");
await p.waitForSelector("[data-clip]", { timeout: 30_000 });
let x = await leClip();
vrai(x.l === 1080 && x.h === 1350 && x.duree > 1.5 && x.duree < 6 && x.fort > 0.02, `le clip a son image et sa voix (${x.duree.toFixed(1)} s, ${x.fort.toFixed(2)})`);
await p.waitForSelector("[data-garde]");
await vue("3-le-clip");
const [charge] = await Promise.all([p.waitForEvent("download"), p.click("[data-partager-clip]")]);
vrai(/\.(webm|mp4)$/.test(charge.suggestedFilename()) && fs.statSync(await charge.path()).size > 5_000, "il le partage");
await p.click("[data-encore]");

// ─── sa vidéo ───
await p.click("[data-idee=video]");
await dessinee();
vrai(await p.isDisabled("[data-partager]"), "sans vidéo, pas de clip");
await vue("4-ta-video");
// (une petite vidéo verte avec un son, tournée ici)
const verte = Buffer.from(
  await p.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 360;
    c.height = 640;
    const g = c.getContext("2d");
    const t = setInterval(() => {
      g.fillStyle = "#1ea05a";
      g.fillRect(0, 0, 360, 640);
      g.fillStyle = "#fff";
      g.fillRect((Date.now() / 10) % 300, 600, 30, 30);
    }, 30);
    const a = new AudioContext();
    const o = a.createOscillator();
    const s = a.createMediaStreamDestination();
    o.connect(s);
    o.start();
    const r = new MediaRecorder(new MediaStream([...c.captureStream(30).getTracks(), ...s.stream.getTracks()]), { mimeType: "video/webm" });
    const m = [];
    r.ondataavailable = (e) => m.push(e.data);
    r.start();
    await new Promise((ok) => setTimeout(ok, 2000));
    await new Promise((ok) => ((r.onstop = ok), r.stop()));
    clearInterval(t);
    return [...new Uint8Array(await new Blob(m).arrayBuffer())];
  }),
);
await p.setInputFiles("[data-fichier-video]", { name: "x.webm", mimeType: "video/webm", buffer: Buffer.from("pas une vidéo") });
await p.waitForFunction(() => document.body.innerText.includes("ne s’ouvre pas"));
vrai(true, "un fichier qui n'est pas une vidéo : on le lui dit");
// (sans durée écrite dans le fichier, comme beaucoup de vidéos de téléphone : le clip s'arrête quand même avec elle)
await p.setInputFiles("[data-fichier-video]", { name: "x.webm", mimeType: "video/webm", buffer: verte });
await p.waitForSelector("[data-autre-video]");
await p.waitForTimeout(400);
await p.fill("[data-dire='0']", "Attends, regarde ça.");
await vue("5-dans-sa-video");
await p.click("[data-partager]");
await p.waitForSelector("[data-clip]", { timeout: 40_000 });
x = await leClip();
vrai(x.l === 1080 && x.duree < 6 && x.fort > 0.02 && x.pixel[1] > 120 && x.pixel[0] < 90, `le clip a sa vidéo derrière, avec son son (${x.duree.toFixed(1)} s, ${x.pixel})`);
await p.waitForSelector("[data-garde]");
await p.click("[data-encore]");

// ─── Double Verdict ───
await p.click("[data-idee=verdict]");
await dessinee();
vrai(await p.isDisabled("[data-partager]"), "tant qu'il n'a pas tranché, rien ne part");
await p.click("[data-raison='1']");
await vue("6-double-verdict");
await Promise.all([p.waitForEvent("download"), p.click("[data-partager]")]);
await p.waitForSelector("[data-garde]");
await retour();

// ─── la vidéo du jour ───
// (l'image du moment vient de YouTube : ici, une image rouge)
const sharp = (await import("sharp")).default;
const rouge = await sharp({ create: { width: 960, height: 540, channels: 3, background: "#c03020" } }).jpeg().toBuffer();
await p.route("**/api/mini/moment?**", (r) => r.fulfill({ contentType: "image/jpeg", body: rouge }));
const jour = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
const choisies = [1, 2, 3, 4, 5].map((n) => ({ id: `essaijour0${n}`, titre: `Le but de la minute ${n}`, chaine: "Télé Foot", duree: 90 }));
await fetch(`${FAUX}/storage/v1/object/figurines-clients/decouvrir/selection/${jour}/foot-jeunes.json`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jour, theme: "foot", jeunes: true, videos: choisies, le: Date.now() }) });
vrai((await fetch(`${BASE}/api/mini/moment?v=pasduJour123&n=0`)).status === 404, "une vidéo qui n'est pas du jour : pas relayée");
const { videos } = await mini(JETON, "videos-du-jour");
vrai(videos.length === 4 && videos.every((v) => v.id && v.titre && !("url" in v)), `les vidéos du jour : ${videos.length}`);
await p.click("[data-idee=jour]");
await p.waitForSelector("[data-moment='2']");
await p.click("[data-moment='2']");
await dessinee();
vrai(await p.evaluate(() => document.querySelector("[data-toile]").getContext("2d").getImageData(100, 300, 1, 1).data[0] > 150), "le moment choisi est dans l'image");
await vue("7-la-video-du-jour");
await Promise.all([p.waitForEvent("download"), p.click("[data-partager]")]);
await p.waitForSelector("[data-garde]");
const { souvenirs } = (await mini(JETON, "etat")).carnet;
vrai(souvenirs.length === 4 && souvenirs.map((s) => s.scene.idee).join() === "jour,verdict,video,photo", "les quatre sont dans ses souvenirs");
vrai((await ia()).length === generees, "rien ne s'est fabriqué : 0 €");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🎥 Le petit ClikMe, lot 7 : tout est bon.");
