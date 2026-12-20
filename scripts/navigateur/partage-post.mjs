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
// (🔔 F5 : Zia, proche de Lou, suit la conversation sous sa photo ; Noé, proche de Lou, y écrit)
const ZIAQ = qui(3, "Zia");
const GENS = [LOU, NOE, ZIAQ];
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
await json(`${LOU.id}/proches.json`, { ids: [NOE.id, ZIAQ.id] });
await json(`${NOE.id}/proches.json`, { ids: [LOU.id] });
await json(`${ZIAQ.id}/proches.json`, { ids: [LOU.id] });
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
// (📰 le fil d'actualité : deux photos de Noé d'il y a cinq jours ; on parle encore sous l'une, pas sous l'autre)
const ilYa5j = new Date(Date.now() - 5 * 86_400_000).toISOString();
const PV = "noevivante01";
const PM = "noeendormie1";
// (📍 BP2/BP4 : les deux au même café, Noé y retournerait une fois, pas l'autre)
const PORT = { id: "n123456", nom: "Le Café du Port", type: "cafe" };
for (const [id, texte, avis] of [[PV, "Le marché du samedi", "oui"], [PM, "Une vieille photo calme", "non"]]) {
  await deposer(`photos-commentees/${id}.jpg`, photo, "image/jpeg");
  await json(`photos-commentees/${id}.json`, { h: NOE.id, prenom: "Noé", texte, ton: null, ia: false, cree: ilYa5j, lieu: PORT, avis });
}
await json(`photos-commentees/${PV}-commentaires.json`, { c: [{ id: "cvlou0000001", h: LOU.id, prenom: "Lou", texte: "J'y étais aussi", ton: null, ia: false, prive: false, cree: new Date(Date.now() + 1000).toISOString() }] });
await json(`${NOE.id}/photo-commentee/photos.json`, { p: [{ id: PM, cree: ilYa5j }, { id: PV, cree: ilYa5j }, { id: PN, cree: maintenant }] });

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

// 💬 (lot F5) avec la conversation : Noé a dit oui (son prénom), Zia n'a rien dit (une silhouette), Tom a 16 ans et un
// message privé de Noé (jamais dehors), puis la réponse de Lou
console.log("· 📰 le fil d'actualité garde les photos où l'on parle encore");
const filLou = await fetch(`${BASE}/api/direct/photo-commentee`, { headers: { cookie: `clikme_habitant=${LOU.jeton}` } }).then((r) => r.json());
const ids = (filLou.photos ?? []).map((x) => x.id);
ok(ids.includes(PV) && ids.includes(PM), `une photo de 5 jours, avec ou sans message, reste dans le fil, comme dans Mes scènes (${ids.join(",")})`);
ok(ids.indexOf(PN) < ids.indexOf(PM), "celle où l'on ne parle plus passe après les plus vivantes");
ok(ids.indexOf(PV) > -1 && ids.indexOf(PV) < ids.indexOf(PN), "la plus vivante d'abord (le message d'aujourd'hui la fait remonter)");

console.log("· 📍 les bons plans (BP2, BP4)");
const bp = await fetch(`${BASE}/api/direct/photo-commentee?bonsplans=1`, { headers: { cookie: `clikme_habitant=${LOU.jeton}` } }).then((r) => r.json());
const port = (bp.lieux ?? []).find((l) => l.lieu?.id === PORT.id);
ok(bp.ok && (bp.lieux ?? []).length === 1 && port?.passages?.length === 2, `un lieu, deux passages de Noé (${JSON.stringify((bp.lieux ?? []).map((l) => [l.lieu?.nom, l.passages?.length]))})`);
ok(port?.avis?.oui === 1 && port?.avis?.non === 1 && port.passages.every((x) => /^https?:/.test(x.image)), "les avis comptés, les photos en adresses signées");
ok((await fetch(`${BASE}/api/direct/photo-commentee?bonsplans=1`)).status >= 400, "sans compte : rien");

console.log("· 💬 avec la conversation (F5)");
const ZIA = ZIAQ.id;
const TOM = "a6a6a6a6-0000-4000-8000-00000000a604";
await json(`${NOE.id}/reglage-partage.json`, { oui: true, le: maintenant });
await json(`${TOM}/majeur.json`, { age: 16, adulte: false, le: maintenant });
const t = (m) => new Date(Date.now() - (10 - m) * 60_000).toISOString();
await json(`photos-commentees/${PL}-commentaires.json`, {
  c: [
    { id: "c1noe0000001", h: NOE.id, prenom: "Noé", texte: "Magnifique ce ciel", ton: null, ia: false, prive: false, cree: t(1) },
    { id: "c2zia0000001", h: ZIA, prenom: "Zia", texte: "Texte de Zia jamais dehors", ton: null, ia: false, prive: false, cree: t(2) },
    { id: "c3tom0000001", h: TOM, prenom: "Tom", texte: "Texte de Tom jamais dehors", ton: null, ia: false, prive: false, cree: t(3) },
    { id: "c4noe0000002", h: NOE.id, prenom: "Noé", texte: "Secret de Noé jamais dehors", ton: null, ia: false, prive: true, cree: t(4) },
    { id: "c5lou0000001", h: LOU.id, prenom: "Lou", texte: "Merci Noé", ton: null, ia: false, prive: false, cree: t(5), reponseA: "c1noe0000001", pour: NOE.id },
  ],
});
const conv = async (x, id, avec) => {
  const r = await fetch(`${BASE}/api/direct/partage-post`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify({ id, conversation: avec }) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
ok((await conv(NOE, ID, true)).statut === 404, "le partage de Lou : jamais par Noé");
const c1 = await conv(LOU, ID, true);
const vus = JSON.stringify(c1.conversation ?? []);
ok(c1.statut === 200 && (c1.conversation ?? []).length === 3, `trois messages sortent (${c1.statut} ${vus})`);
ok(/Magnifique ce ciel/.test(vus) && /"prenom":"Noé"/.test(vus) && /Merci Noé/.test(vus), "Noé (oui) avec son prénom, et la réponse de Lou");
ok(!/Zia|Tom|jamais dehors/.test(vus) && (c1.conversation ?? []).some((m) => !m.auteur && m.prenom === null && m.texte === null), "Zia (pas de oui) : une silhouette sans texte ; Tom (16 ans) et le message privé : rien");
const pageConv = await (await fetch(`${BASE}/post/${ID}`)).text();
ok(/data-conversation="3"/.test(pageConv) && /Magnifique ce ciel/.test(pageConv) && !/jamais dehors/.test(pageConv), "la page sans compte montre la conversation, rien de plus");
const reg = await fetch(`${BASE}/api/direct/reglage-partage`, { headers: { cookie: `clikme_habitant=${NOE.jeton}` } }).then((r) => r.json());
ok(reg.oui === true && reg.demander === false, "Noé : son réglage, oui, plus rien à demander");
const regLou = await fetch(`${BASE}/api/direct/reglage-partage`, { headers: { cookie: `clikme_habitant=${LOU.jeton}` } }).then((r) => r.json());
ok(regLou.oui === null && regLou.demander === true, "Lou : pas encore répondu, la question viendra");
ok((await conv(LOU, ID, false)).statut === 200 && !/data-conversation/.test(await (await fetch(`${BASE}/post/${ID}`)).text()), "sans la conversation : la page redevient mon post seul");

// 🔔 (F5) « Me prévenir » : Zia suit la conversation sous la photo de Lou ; Noé y écrit : Zia est prévenue
console.log("· 🔔 me prévenir (F5)");
const act = async (x, corps) => {
  const r = await fetch(`${BASE}/api/direct/photo-commentee`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
ok((await act(LOU, { action: "suivre", id: PL, oui: true })).statut === 404, "ma propre photo : pas de « Me prévenir »");
ok((await act(ZIAQ, { action: "suivre", id: PN, oui: true })).statut === 404, "la photo de Noé (pas mon proche) : non");
const sv = await act(ZIAQ, { action: "suivre", id: PL, oui: true });
ok(sv.statut === 200 && sv.suivie === true, `Zia suit la conversation sous la photo de Lou (${sv.statut})`);
const filZia = await fetch(`${BASE}/api/direct/photo-commentee`, { headers: { cookie: `clikme_habitant=${ZIAQ.jeton}` } }).then((r) => r.json());
ok((filZia.photos ?? []).find((x) => x.id === PL)?.suivie === true, "… et son fil le sait (🔕 Ne plus me prévenir)");
const cm = await act(NOE, { action: "commenter", id: PL, texte: "On y retourne demain", ton: null, ia: false, prive: false });
ok(cm.statut === 200, `Noé écrit sous la photo (${cm.statut} ${cm.error ?? ""})`);
const actZia = await fetch(`${BASE}/api/direct/activite`, { headers: { cookie: `clikme_habitant=${ZIAQ.jeton}` } }).then((r) => r.json());
const ligneZia = (actZia.lignes ?? []).find((l) => l.cercle === "photo" && l.video === PL);
ok(Boolean(ligneZia?.suivie) && /On y retourne demain/.test(JSON.stringify(ligneZia)), "Activité de Zia : « Noé a écrit dans une conversation que tu suis »");
await act(NOE, { action: "commenter", id: PL, texte: "Message privé pour Lou", ton: null, ia: false, prive: true });
const actZia2 = await fetch(`${BASE}/api/direct/activite`, { headers: { cookie: `clikme_habitant=${ZIAQ.jeton}` } }).then((r) => r.json());
ok(!/Message privé pour Lou/.test(JSON.stringify(actZia2)), "un message privé : Zia n'en sait rien");
ok((await act(ZIAQ, { action: "suivre", id: PL, oui: false })).suivie === false, "Zia ne suit plus");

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
  // 👯 (20 décembre 2026) sur mon post, « Inviter » fait venir mes proches (la feuille des amis)
  const inviter = q.locator("#o-figurines [data-photo] [data-inviter], #o-figurines [data-photo] [data-inviter-champ]");
  ok((await inviter.count()) >= 1, "« 👯 Inviter » sur mon post sans réponse en attente");
  await inviter.first().click();
  ok(await attendre(async () => (await q.locator("[data-feuille-amis]").count()) === 1, 10000), "… la feuille des amis s'ouvre");
  await q.screenshot({ path: `${D}/partage-post-inviter.png` });
  await q.keyboard.press("Escape");
  await q.reload({ waitUntil: "domcontentloaded" });
  ok(await attendre(async () => (await bouton.count()) >= 1, 45000), "(le fil, de nouveau)");
  // 📍 (BP4) l'onglet « Bons plans » à côté de « Mes scènes », puis la fiche du lieu (BP2)
  await q.locator("#o-figurines [data-onglet-bons-plans]").click();
  const lieu = q.locator(`#o-figurines [data-lieu="${PORT.id}"]`);
  ok(await attendre(async () => (await lieu.count()) === 1, 15000), "« 📍 Bons plans » : Le Café du Port");
  await q.screenshot({ path: `${D}/partage-post-bons-plans.png` });
  await lieu.click();
  const fiche = q.locator(`[data-fiche-lieu="${PORT.id}"]`);
  ok(await attendre(async () => (await fiche.count()) === 1 && (await fiche.isVisible()), 10000), "la fiche du lieu s'ouvre");
  ok(/Noé : « Le marché du samedi »/.test((await fiche.locator("[data-ange]").textContent()) ?? ""), "😇 l'Ange cite celui qui y retournerait");
  ok(/Noé : « Une vieille photo calme »/.test((await fiche.locator("[data-demon]").textContent()) ?? ""), "😈 le Démon cite celui qui n'y retournerait pas");
  ok((await fiche.locator("[data-passage]").count()) === 2, "les deux passages");
  await q.waitForTimeout(500);
  await q.screenshot({ path: `${D}/partage-post-fiche-lieu.png` });
  await q.keyboard.press("Escape");
  await q.locator("#o-figurines .pcs-onglets button").first().click();
  await bouton.first().click();
  const feuille = q.locator("[data-partager-post]");
  ok(await attendre(async () => (await feuille.count()) === 1), "la feuille s'ouvre");
  ok(await attendre(async () => /\/post\/p[0-9a-z]{10}/.test(decodeURIComponent((await feuille.locator("[data-whatsapp]").getAttribute("href")) ?? "")), 10000), "WhatsApp : le lien du post");
  ok(await attendre(async () => /prête|ne sait pas/.test((await feuille.locator("[data-etat-video]").textContent()) ?? ""), 30000), `la vidéo de 8 s : « ${await feuille.locator("[data-etat-video]").textContent()} »`);
  await q.screenshot({ path: `${D}/partage-post-feuille.png` });
  // 💬 (F5) « Avec la conversation » : la vidéo se refait, plus longue
  const avecConv = feuille.locator("[data-avec-conversation] input");
  ok((await avecConv.count()) === 1, "« 💬 Avec la conversation » : proposé (il y a des réponses publiques)");
  await avecConv.click();
  ok(await attendre(async () => /prête|ne sait pas/.test((await feuille.locator("[data-etat-video]").textContent()) ?? "") && (await avecConv.isChecked()), 40000), "… la vidéo se refait avec la conversation");
  const duree = await feuille.locator("[data-video-prete]").evaluate((v) => new Promise((ok) => (v.readyState >= 1 ? ok(v.duration) : v.addEventListener("loadedmetadata", () => ok(v.duration), { once: true })))).catch(() => 0);
  ok(!(await feuille.locator("[data-video-prete]").count()) || !Number.isFinite(duree) || duree === 0 || duree > 9, `… plus longue que 8 s (${Number.isFinite(duree) ? duree.toFixed(1) : duree} s)`);
  await feuille.locator("[data-video-prete]").evaluate((v) => { v.pause(); v.currentTime = 5.2; }).catch(() => undefined);
  await q.waitForTimeout(600);
  await feuille.locator(".pst-apercu").screenshot({ path: `${D}/partage-post-conversation.png` }).catch(() => undefined);
} finally {
  await b.close();
}

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nTout est bon.");
