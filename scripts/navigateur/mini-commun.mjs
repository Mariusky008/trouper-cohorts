// Ce que partagent les essais du petit ClikMe (`mini-*.mjs`) : Kilian, sa série lancée, son pack et son invitation, contre le
// faux Supabase et ses faux moteurs ; les appels ; un carnet posé directement.
import { createHash } from "node:crypto";
import { BASE, F } from "./commun.mjs";

export const FAUX = F.replace("/rest/v1", "");
export const echec = (m) => {
  console.error(`❌ ÉCHEC ${m}`);
  process.exit(1);
};
export const vrai = (c, m) => (c ? console.log(`  ok ${m}`) : echec(m));
export const K = "chez-kilian-dax";
export const ID_K = "eeeeeeee-0000-4000-8000-000000000005";
export const poster = async (chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
export const pro = (action, plus = {}) => poster("/api/site-internet/pro/serie", { slug: K, token: "jeton-test", action, ...plus });
export const mini = (jeton, action, plus = {}) => poster("/api/mini", { jeton, action, ...plus });
export const ia = async () => (await (await fetch(`${FAUX}/__ia`)).json()).filter((x) => typeof x === "string");
const sharp = (await import("sharp")).default;
const carton = async (l, h, r) => sharp({ create: { width: l, height: h, channels: 3, background: { r, g: 150, b: 110 } } }).jpeg().toBuffer();
export const selfie = await carton(300, 400, 210);
export const SELFIE = `data:image/jpeg;base64,${selfie.toString("base64")}`;

/** Un fichier posé directement dans le seau privé, sous `mini/`. */
export const poser = (chemin, contenu, type = "application/json") => fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${chemin}`, { method: "POST", headers: { "content-type": type }, body: type === "application/json" ? JSON.stringify(contenu) : contenu });
/** Un petit ClikMe posé directement (son lien, son carnet, l'image de ses rôles). */
export async function poserCarnet(jeton, c, images) {
  await poser(`_liens/${createHash("sha256").update(`clikme-mini:${jeton}`).digest("hex")}.json`, { id: c.id });
  for (const [r, image] of Object.entries(images)) {
    await poser(`${c.id}/roles/${r}/mini.webp`, image, "image/webp");
    await poser(`${c.id}/roles/${r}/base.png`, await sharp(image).png().toBuffer(), "image/png");
    await poser(`${c.id}/roles/${r}/mini.json`, { ratio: 0.6 });
  }
  await poser(`${c.id}/carnet.json`, { version: 1, cree: new Date().toISOString(), tel: "", figurant: null, commerces: [], souvenirs: [], ...c });
}

/** Kilian : sa série lancée, son pack de 30, son invitation gardée. Rend le jeton de l'invitation. */
export async function kilianPret() {
  const PHOTO = `data:image/jpeg;base64,${(await carton(800, 600, 200)).toString("base64")}`;
  await fetch(`${F}/human_vitrine_sites`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify([{ id: ID_K, slug: K, channel: "letter", business_name: "Chez Kilian", city: "Dax", activite: "Boulangerie", address: "", pro_token: "jeton-test", published: true, diagnostic: {}, metadata: { serie_pro: true }, gallery_photos: [], services: [], assistant_kb: {} }]),
  });
  await pro("commencer", { nom: "Chez Kilian", metier: "Boulangerie" });
  let s = (await pro("etat")).serie;
  const patron = s.personnages.find((p) => p.role === "patron").id;
  await pro("selfie", { id: patron, selfie: SELFIE, accord: true });
  for (let i = 0; i < 40; i++) {
    s = (await pro("avancer")).serie;
    if (["patron", "ange", "demon"].every((r) => s.personnages.find((p) => p.role === r)?.fabrication === "pret")) break;
  }
  await pro("lancer");
  await fetch((await pro("avis-acheter")).url);
  await pro("avis-invitation", { qui: [patron], scenario: "verdict", photo: PHOTO });
  await pro("avis-proposer");
  await pro("avis-voix");
  let d = await pro("avis-depot", { type: "video/webm" });
  const f = new FormData();
  f.append("", new Blob([Buffer.alloc(20_000, 1)], { type: "video/webm" }), "x");
  await fetch(`${FAUX}/storage/v1/object/upload/sign/${d.seau}/${d.chemin}?token=${d.jeton}`, { method: "PUT", body: f });
  const J = (await pro("avis-garder", { fichier: d.fichier })).invitation?.lien;
  vrai(/^[\w-]{16,64}$/.test(J ?? ""), "l'invitation de Kilian est prête");
  return J;
}

/** 🎬 « Créer » s'ouvre depuis « Messages », à côté d'« Écrire » (§ 38). */
export const versCreer = async (p) => {
  await p.click("[data-onglet-mini=messages]");
  await p.click("[data-creer]:visible");
  await p.waitForSelector("[data-c-est-parti]");
};
/** ✨ « Créer » : il touche l'idée, elle vient en plein écran, puis son gros bouton. */
export const creer = async (p, idee) => {
  await p.click(`[data-idee=${idee}]`);
  await p.click(`[data-c-est-parti=${idee}]`);
};
/** 🎭 « Qui est sur la scène ? » : il touche sa tête, en haut, puis quelqu'un (ouvert ou fermé). */
export const surScene = async (p, qui = "") => {
  if (!(await p.locator("[data-qui-sur-la-scene]").count())) await p.click("[data-qui-joue],[data-changer]");
  await p.waitForSelector("[data-qui-sur-la-scene]");
  if (qui) await p.click(`[data-coffre=${qui}]`);
};

/** Une vraie petite vidéo : son costume assis sur le vert, qui se balance. `etire` : puis son bras monte tout en haut de l'image, et redescend. `carte` : il y attrape la carte rose, la ramène contre lui et la tourne debout, un doigt devant. */
export const tournerRush = async (page, role, etire = false, carte = false) =>
  Buffer.from(
    await page.evaluate(async ([src, etire, carte]) => {
      const i = new Image();
      i.src = src;
      await i.decode();
      const c = document.createElement("canvas");
      [c.width, c.height] = [360, 640];
      const g = c.getContext("2d");
      const debut = Date.now();
      const dessiner = () => {
        g.fillStyle = "#00ff00";
        g.fillRect(0, 0, 360, 640);
        const h = 300;
        const w = (h * i.width) / i.height;
        g.save();
        g.translate(180, 520);
        g.rotate(Math.sin((Date.now() - debut) / 150) * 0.12 * Math.min(1, (Date.now() - debut) / 400));
        g.drawImage(i, -w / 2, -h, w, h);
        g.restore();
        const t = Date.now() - debut;
        if (etire && t > 500 && t < 1600) {
          g.fillStyle = "#c06020";
          g.fillRect(172, 10, 16, 300);
        }
        if (carte && t > 500) {
          const y = t < 1200 ? 40 : 40 + Math.min(1, (t - 1200) / 400) * 330;
          // (le rose que le moteur vidéo rend vraiment ; ramenée, il la tient debout, par le côté)
          const debout = t >= 1600;
          g.fillStyle = "#d8309e";
          if (debout) g.fillRect(200, y - 60, 90, 140);
          else g.fillRect(120, y, 120, 60);
          g.fillStyle = "#c06020";
          if (debout) g.fillRect(276, y - 6, 24, 30);
          else g.fillRect(170, y - 6, 20, 24);
        }
      };
      dessiner();
      const r = new MediaRecorder(c.captureStream(24), { mimeType: "video/webm" });
      const m = [];
      r.ondataavailable = (e) => m.push(e.data);
      const t = setInterval(dessiner, 40);
      r.start();
      await new Promise((ok) => setTimeout(ok, 2400));
      await new Promise((ok) => ((r.onstop = ok), r.stop()));
      clearInterval(t);
      return [...new Uint8Array(await new Blob(m).arrayBuffer())];
    }, [`/mini/costumes/${role}.webp`, etire, carte]),
  );
