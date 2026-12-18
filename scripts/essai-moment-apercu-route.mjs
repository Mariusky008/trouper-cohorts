// 📸 « MON MOMENT », LOT M3 : L'APERÇU DU LIEN QUI ANNONCE « ET TOI ? » (`moment-partage-serveur.ts` : `apercuDeMoment`,
// `preparerApercuMoment` ; `POST /api/direct/moment`, `GET /api/direct/moment/<id>/apercu`, `/moment/<id>` ;
// `docs/univers/grands-moments.md`, section 11), PAR LES ROUTES — contre le faux Supabase et le faux YouTube.
//
// Léa envoie son moment (😱 le choc) : juste après la réponse, son aperçu se fait et se garde (`moments/<id>-apercu.jpg`),
// avant que WhatsApp ne vienne le chercher. C'est une carte à lui (1200 × 630, en JPEG, légère) : la vidéo à gauche, sa
// figurine à droite, « Et toi, tu aurais réagi comment ? » et les cinq réactions (la sienne, à sa couleur). La page dit
// « Et toi ? » à WhatsApp (son titre, sa description). Un moment d'avant le lot M3 (sa figurine seule, pas d'aperçu
// gardé) : l'aperçu se fait à la première demande, et se garde. Un moment plus ancien encore (sans sa figurine seule) :
// l'image story sur elle-même floutée, comme avant. Un brouillon : rien.
import sharp from "sharp";

const F = "http://127.0.0.1:54321/rest/v1";
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
const STOCK = `${F.replace("/rest/v1", "")}/storage/v1/object`;
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const existe = async (chemin) => (await fetch(`${STOCK}/figurines-clients/${chemin}`)).status === 200;
const attendre = async (f, ms = 8000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f()) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
};

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const LEA = { id: "4a4a4a4a-0000-4000-8000-0000004a9001", jeton: "jeton-moment-apercu-route-01", prenom: "Léa" };
const maintenant = new Date().toISOString();
await semer("human_habitants", [{ id: LEA.id, device_token: LEA.jeton, prenom: LEA.prenom, ville_slug: "dax" }]);
await semer("clik_ma_figurine", [{ habitant_id: LEA.id, prenom: LEA.prenom, photo: `${LEA.id}/photo.jpg`, accord_le: maintenant, neutre: `${LEA.id}/perso/v1/assise.png`, parle: `${LEA.id}/perso/v1/assise.png`, prete_le: maintenant }]);
const assise = await sharp({ create: { width: 800, height: 1200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1000"><rect y="400" width="600" height="600" rx="90" fill="#7a3e2a"/><circle cx="300" cy="260" r="220" fill="#f0c8a0"/></svg>`), left: 100, top: 160 }])
  .png()
  .toBuffer();
await deposer(`${LEA.id}/perso/v1/assise.png`, assise, "image/png");
const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${LEA.id}/perso/v1/assise.png` } }, historique: [] };
await json(`${LEA.id}/perso/v1/fiche.json`, fiche);
await json(`${LEA.id}/perso/fiche.json`, fiche);
await json(`${LEA.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });

const ROUTE = "/api/direct/moment";
const poster = async (corps) => {
  const r = await fetch(`${BASE}${ROUTE}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${LEA.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
/** l'aperçu : ses octets, son type, sa taille */
const apercu = async (id) => {
  const r = await fetch(`${BASE}${ROUTE}/${id}/apercu`);
  const o = Buffer.from(await r.arrayBuffer());
  const meta = r.status === 200 ? await sharp(o).metadata().catch(() => ({})) : {};
  return { statut: r.status, type: r.headers.get("content-type"), o, l: meta.width, h: meta.height };
};
/** combien de points d'une couleur dans un rectangle de l'image */
const compter = async (o, zone, ok) => {
  const { data, info } = await sharp(o).extract(zone).raw().toBuffer({ resolveWithObject: true });
  let n = 0;
  for (let i = 0; i < data.length; i += info.channels) if (ok(data[i], data[i + 1], data[i + 2])) n++;
  return n;
};
const proche = (cible, d = 40) => (r, g, b) => Math.abs(r - cible[0]) < d && Math.abs(g - cible[1]) < d && Math.abs(b - cible[2]) < d;
const LAVANDE = [0xa7, 0x8b, 0xff]; // (😱 le choc, `MOMENTS.choc.couleur`)

// ═══ LÉA ENVOIE SON MOMENT : SON APERÇU SE FAIT JUSTE APRÈS, ET SE GARDE ═══
const m = await poster({ video: "dQw4w9WgXcQ", titre: "Le saut du chat", t: 33.4, e: "choc" });
ok(m.statut === 200 && /^[a-z0-9]{10}$/.test(m.moment?.id ?? ""), `Léa envoie son moment, 😱 à 0:33 (${m.statut})`);
const id = m.moment.id;
ok(await attendre(() => existe(`moments/${id}-apercu.jpg`)), "… son aperçu du lien se fait juste après la réponse, et se garde");
const a = await apercu(id);
ok(a.statut === 200 && a.type === "image/jpeg" && a.o[0] === 0xff && a.o[1] === 0xd8 && a.l === 1200 && a.h === 630, `… une carte à lui : un JPEG de 1200 × 630 (${a.type}, ${a.l} × ${a.h})`);
ok(a.o.length > 5000 && a.o.length < 300 * 1024, `… léger, pour WhatsApp : ${Math.round(a.o.length / 1024)} Ko`);
const garde = await fetch(`${STOCK}/figurines-clients/moments/${id}-apercu.jpg`);
ok(Buffer.from(await garde.arrayBuffer()).equals(a.o), "… c'est celui qui est gardé (rien à refaire quand WhatsApp vient le chercher)");
// (à droite, sa figurine — la couleur de son corps ; à gauche, pas elle : la vidéo)
const corps = (r, g, b) => r > 90 && r < 170 && g < 110 && b < 90 && r > b + 30;
const droite = await compter(a.o, { left: 860, top: 250, width: 140, height: 120 }, corps);
const gauche = await compter(a.o, { left: 200, top: 250, width: 140, height: 120 }, corps);
// (la miniature de la vidéo peut avoir du brun : à gauche, beaucoup moins qu'à droite)
ok(droite > 4000 && droite > 4 * gauche, `… son Mini-moi à droite (${droite} points de son corps), la vidéo à gauche (${gauche})`);
// (en bas à droite : les cinq réactions — la sienne, le choc, sur sa couleur)
const choc = await compter(a.o, { left: 640, top: 520, width: 540, height: 110 }, proche(LAVANDE));
ok(choc > 400, `… les cinq réactions sous « Et toi ? », la sienne à sa couleur (${choc} points lavande)`);

// ═══ LA PAGE DIT « ET TOI ? » À WHATSAPP ═══
const page = await (await fetch(`${BASE}/moment/${id}`)).text();
const meta = (p) => page.match(new RegExp(`<meta property="og:${p}" content="([^"]*)"`))?.[1]?.replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&") ?? "";
ok(meta("title") === "😱 Léa a réagi à 0:33. Et toi ?", `son titre : « ${meta("title")} »`);
ok(/Le saut du chat/.test(meta("description")) && /pas besoin de compte/.test(meta("description")), `sa description : « ${meta("description")} »`);
ok(/\/api\/direct\/moment\/[a-z0-9]{10}\/apercu$/.test(meta("image")) && /<meta property="og:image:width" content="1200"/.test(page), "… et sa carte (og:image, 1200 de large)");

// ═══ UN MOMENT D'AVANT LE LOT M3 : SON APERÇU SE FAIT À LA PREMIÈRE DEMANDE ═══
const AVANT = "b1c2d3e4f5";
await json(`moments/${AVANT}.json`, { id: AVANT, prenom: "Léa", video: { id: "dQw4w9WgXcQ", titre: "Avant" }, t: 12, e: "choc", mot: "QUOI ?!", le: Date.now() - 86_400_000, h: LEA.id });
await deposer(`moments/${AVANT}-figurine.png`, assise, "image/png");
ok(!(await existe(`moments/${AVANT}-apercu.jpg`)), "un moment d'avant le lot M3 : pas d'aperçu gardé");
const av = await apercu(AVANT);
const chocAvant = av.statut === 200 ? await compter(av.o, { left: 640, top: 520, width: 540, height: 110 }, proche(LAVANDE)) : 0;
ok(av.statut === 200 && av.l === 1200 && av.h === 630 && chocAvant > 400, `… à la première demande, sa carte « Et toi ? » se fait (${av.l} × ${av.h})`);
ok(await existe(`moments/${AVANT}-apercu.jpg`), "… et se garde");

// ═══ PLUS ANCIEN ENCORE (SANS SA FIGURINE SEULE) : L'IMAGE STORY, COMME AVANT ═══
const ANCIEN = "c1d2e3f4a5";
await json(`moments/${ANCIEN}.json`, { id: ANCIEN, prenom: "Léa", video: { id: "dQw4w9WgXcQ", titre: "Ancien" }, t: 8, e: "rire", mot: "MDR", le: Date.now() - 2 * 86_400_000, h: LEA.id });
await deposer(`moments/${ANCIEN}.png`, await sharp({ create: { width: 108, height: 192, channels: 3, background: "#2a1024" } }).png().toBuffer(), "image/png");
const an = await apercu(ANCIEN);
ok(an.statut === 200 && an.type === "image/jpeg" && an.l === 1200 && an.h === 630, `un moment plus ancien, sans son Mini-moi seule : l'image story au centre, comme avant (${an.l} × ${an.h})`);

// ═══ UN BROUILLON, UN INCONNU : RIEN ═══
const b = await poster({ video: "dQw4w9WgXcQ", titre: "Le saut du chat", t: 50, e: "rire", preparer: true });
ok(b.statut === 200 && (await apercu(b.brouillon)).statut === 404, "un brouillon : pas d'aperçu (il ne se montre à personne)");
await new Promise((r) => setTimeout(r, 600));
ok(!(await existe(`moments/${b.brouillon}-apercu.jpg`)), "… et rien de gardé pour lui");
ok((await apercu("zzzzzzzzzz")).statut === 404, "un moment inconnu : 404");

ok(!/exemple/i.test(page), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s)` : "\nL'aperçu du lien qui annonce « Et toi ? » : tout est bon ✓");
process.exit(echecs ? 1 : 0);
