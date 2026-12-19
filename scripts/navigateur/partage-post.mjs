// 📤 PARTAGER SON POST HORS DE CLIKME, DANS UN VRAI NAVIGATEUR — lots AM6 et AM7 (`docs/univers/inviter-ajouter-partager.md`,
// maquette validée le 17 décembre 2026, écrans 7 et 8), contre le faux Supabase.
//
// Lou a publié une photo avec sa phrase. Dans son fil Figurines, « 📤 Partager » ouvre la feuille : le lien se garde, la
// vidéo de 8 s se fabrique sur le téléphone, puis WhatsApp, Story, Garder, Copier. Le lien `/post/<id>` : l'aperçu
// WhatsApp (sa photo, sa figurine, « TA PLACE ? »), puis, sans compte, sa photo, sa figurine au bord avec sa phrase, une
// place libre qui brille et « Crée ta figurine pour t'asseoir », qui mène à sa table. Le post de Noé (pas le mien), une
// phrase sans photo : jamais partagés.
import sharp from "sharp";
import { BASE, D, F, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const attendre = async (f, ms = 8000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
};

const qui = (n, prenom) => ({ id: `a6a6a6a6-0000-4000-8000-00000000a60${n}`, jeton: `jeton-partage-post-0${n}`, prenom });
const LOU = qui(1, "Lou");
const NOE = qui(2, "Noé");
const GENS = [LOU, NOE];
const maintenant = new Date().toISOString();
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of GENS) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant }]);
}
// (les posts : celui de Lou avec sa photo, une phrase sans photo de Lou, celui de Noé)
const photo = await sharp({ create: { width: 800, height: 1000, channels: 3, background: { r: 40, g: 120, b: 200 } } }).jpeg().toBuffer();
const PL = "louphoto0001";
const PS = "lousansph001";
const PN = "noephoto0001";
// (sans émoji : le dessin de l’aperçu irait chercher sa police sur internet, fermé ici)
const TEXTE = "Regardez ce coucher de soleil sur la plage";
await deposer(`photos-commentees/${PL}.jpg`, photo, "image/jpeg");
await json(`photos-commentees/${PL}.json`, { h: LOU.id, prenom: "Lou", texte: TEXTE, ton: null, ia: false, cree: maintenant });
await json(`photos-commentees/${PS}.json`, { h: LOU.id, prenom: "Lou", texte: "Pizza ou sushi ce soir ?", ton: null, ia: false, cree: maintenant, sans: { genre: "question", phrase: "Pizza ou sushi ce soir ?", a: "", b: "", fond: "degrade", variante: 0 } });
await deposer(`photos-commentees/${PN}.jpg`, photo, "image/jpeg");
await json(`photos-commentees/${PN}.json`, { h: NOE.id, prenom: "Noé", texte: "Mon chat dort encore", ton: null, ia: false, cree: maintenant });
await json(`${LOU.id}/photo-commentee/photos.json`, { p: [{ id: PS, cree: maintenant, sans: true }, { id: PL, cree: maintenant }] });
await json(`${NOE.id}/photo-commentee/photos.json`, { p: [{ id: PN, cree: maintenant }] });

const partager = async (x, id) => {
  const r = await fetch(`${BASE}/api/direct/partage-post`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify({ photo: id }) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};

console.log("· 📤 la route (AM6)");
const r1 = await partager(LOU, PL);
ok(r1.statut === 200 && /^p[0-9a-z]{10}$/.test(r1.id ?? ""), `mon post avec sa photo : partagé (${r1.statut} ${r1.id ?? r1.error ?? ""})`);
ok((await partager(LOU, PN)).statut === 404, "le post de Noé : jamais par moi");
ok((await partager(LOU, PS)).statut === 404, "une phrase sans photo : non");
ok((await fetch(`${BASE}/api/direct/partage-post`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo: PL }) })).status === 401, "sans figurine : non");
const ID = r1.id;
const ph = await fetch(`${BASE}/post/${ID}/photo`);
ok(ph.status === 200 && ph.headers.get("content-type") === "image/jpeg", "sa photo, servie depuis notre adresse");
const fg = await fetch(`${BASE}/post/${ID}/figurine`);
ok(fg.status === 200 && fg.headers.get("content-type") === "image/png", "sa figurine, en PNG");
ok((await fetch(`${BASE}/post/pzzzzzzzzzz/photo`)).status === 404, "un lien inconnu : rien");
const og = await fetch(`${BASE}/post/${ID}/opengraph-image`);
const ogTaille = (await og.arrayBuffer()).byteLength;
ok(og.status === 200 && og.headers.get("content-type") === "image/jpeg" && ogTaille > 5000 && ogTaille < 300_000, `l'aperçu WhatsApp : une image JPEG légère (${Math.round(ogTaille / 1000)} Ko ; WhatsApp laisse tomber au-delà de 600 Ko)`);
const html = await (await fetch(`${BASE}/post/${ID}`)).text();
ok(/og:image/.test(html) && /Lou t’a gardé une place au bord de sa photo/.test(html), "la page annonce « Lou t’a gardé une place au bord de sa photo »");

const b = await lancer();
try {
  console.log("· 🪑 la page sans compte (AM7)");
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto(`${BASE}/post/${ID}`, { waitUntil: "domcontentloaded" });
  const page = p.locator(`[data-post-partage="${ID}"]`);
  ok(await attendre(async () => (await page.count()) === 1), "la page s'ouvre, sans compte");
  ok((await page.locator("[data-bulle]").textContent())?.includes(TEXTE), "ma phrase en bulle");
  ok((await page.locator(".pp-hote").count()) === 1 && (await page.locator("[data-place]").textContent())?.trim() === "ta place", "ma figurine au bord, « ta place » à côté");
  ok(/Crée ton Mini-moi pour t’asseoir/.test((await page.locator("[data-creer]").textContent()) ?? ""), "« Crée ton Mini-moi pour t’asseoir »");
  ok(!/exemple/i.test((await p.locator("body").textContent()) ?? ""), "jamais le mot « exemple »");
  await p.screenshot({ path: `${D}/partage-post-page.png` });
  await page.locator("[data-creer]").click();
  ok(await attendre(async () => /\/collection\?bande-amis=b/.test(p.url())), `l'invitation suit jusqu'à sa table (${p.url().replace(BASE, "")})`);
  ok(/^b/.test((await p.evaluate(() => Object.entries(localStorage).find(([k]) => /invitation/i.test(k))?.[1] ?? "")) ?? ""), "… et reste dans la mémoire du téléphone");
  await p.close();

  console.log("· 📤 « Partager » dans mon fil (AM6)");
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addCookies([{ name: "clikme_habitant", value: LOU.jeton, url: BASE }]);
  const q = await ctx.newPage();
  await q.goto(`${BASE}/collection?photos=1#figurines`, { waitUntil: "domcontentloaded" });
  const bouton = q.locator("#o-figurines [data-partager]");
  ok(await attendre(async () => (await bouton.count()) >= 1, 45000), "« 📤 Partager » sur mon post avec sa photo");
  ok((await bouton.count()) === 1, "… et pas sur ma phrase sans photo");
  await bouton.first().click();
  const feuille = q.locator("[data-partager-post]");
  ok(await attendre(async () => (await feuille.count()) === 1), "la feuille s'ouvre");
  ok(await attendre(async () => /\/post\/p[0-9a-z]{10}/.test(decodeURIComponent((await feuille.locator("[data-whatsapp]").getAttribute("href")) ?? "")), 10000), "WhatsApp : le lien du post");
  ok(await attendre(async () => /prête|ne sait pas/.test((await feuille.locator("[data-etat-video]").textContent()) ?? ""), 30000), `la vidéo de 8 s : « ${await feuille.locator("[data-etat-video]").textContent()} »`);
  await q.screenshot({ path: `${D}/partage-post-feuille.png` });
} finally {
  await b.close();
}

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nTout est bon.");
