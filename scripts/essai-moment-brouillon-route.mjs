// ⚡ L'IMAGE DU MOMENT, PRÉPARÉE PENDANT LE GRAND MOMENT (audit UX du 28 novembre 2026, lot 4 ; `moment-partage-serveur.ts` :
// `creerMoment`, `garderMoment` ; `POST /api/direct/moment` ; `docs/univers/grands-moments.md`, section 8), PAR LES ROUTES —
// contre le faux Supabase et le faux YouTube (jamais la vraie base, jamais Google).
//
// Léa réagit : le salon fait préparer l'image de son moment pendant son grand moment (un brouillon). Le brouillon ne se
// montre à personne (ni l'image, ni la page), ne compte pas dans ses vingt du jour. Elle réagit encore : un nouveau
// brouillon, le précédent s'efface. « Envoyer ta réaction » le garde : son image (JPEG, 1080 × 1920, légère), sa page,
// son compte du jour. Une deuxième fois : il n'est plus un brouillon. Hugo ne peut pas garder celui de Léa ; un brouillon de
// plus d'une heure ne se garde plus ; vingt par jour, toujours ; quarante brouillons par jour au plus. Sans brouillon,
// l'image se fait comme avant, en JPEG ; un moment d'avant le lot 4 garde son image PNG.
import sharp from "sharp";

const F = "http://127.0.0.1:54321/rest/v1";
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
const STOCK = `${F.replace("/rest/v1", "")}/storage/v1/object`;
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const lire = async (chemin) => {
  const r = await fetch(`${STOCK}/figurines-clients/${chemin}`);
  return r.status === 200 ? r.json().catch(() => null) : null;
};
const existe = async (chemin) => (await fetch(`${STOCK}/figurines-clients/${chemin}`)).status === 200;

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `4a4a4a4a-0000-4000-8000-0000004a60${String(n).padStart(2, "0")}`, jeton: `jeton-moment-brouillon-route-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
const GENS = [LEA, HUGO];
const maintenant = new Date().toISOString();
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
await semer("clik_ma_figurine", GENS.map((x) => ({ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant })));
const assise = await sharp({ create: { width: 800, height: 1200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1000"><rect y="400" width="600" height="600" rx="90" fill="#7a3e2a"/><circle cx="300" cy="260" r="220" fill="#f0c8a0"/></svg>`), left: 100, top: 160 }])
  .png()
  .toBuffer();
for (const x of GENS) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
}

const ROUTE = "/api/direct/moment";
const poster = async (x, corps) => {
  const r = await fetch(`${BASE}${ROUTE}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const DEMANDE = { video: "dQw4w9WgXcQ", titre: "Le but de la soirée", t: 42.3, e: "rire" };
const chrono = async (f) => {
  const t0 = Date.now();
  const r = await f();
  return [r, Date.now() - t0];
};

// ═══ PENDANT SON GRAND MOMENT : UN BROUILLON ═══
const [b1, msB1] = await chrono(() => poster(LEA, { ...DEMANDE, preparer: true }));
ok(b1.statut === 200 && /^[a-z0-9]{10}$/.test(b1.brouillon ?? "") && !b1.lien && !b1.image, `son image se prépare pendant son grand moment : un brouillon (${b1.statut}, ${msB1} ms)`);
ok((await fetch(`${BASE}${ROUTE}/${b1.brouillon}/image`)).status === 404 && (await fetch(`${BASE}${ROUTE}/${b1.brouillon}/apercu`)).status === 404 && (await fetch(`${BASE}${ROUTE}/${b1.brouillon}/figurine`)).status === 404, "… il ne se montre à personne : ni son image, ni son aperçu, ni son Mini-moi");
ok(!/Léa a réagi/.test(await (await fetch(`${BASE}/moment/${b1.brouillon}`)).text()), "… ni sa page");
ok(!(await existe(`moments/par/${LEA.id}.json`)), "… il ne compte pas dans ses vingt du jour");
ok((await lire(`moments/brouillons/${LEA.id}.json`))?.id === b1.brouillon && (await lire(`moments/${b1.brouillon}.json`))?.brouillon === true, "… un seul, rangé à son nom");

// ═══ ELLE RÉAGIT ENCORE : UN NOUVEAU BROUILLON, LE PRÉCÉDENT S'EFFACE ═══
const b2 = await poster(LEA, { ...DEMANDE, t: 51, e: "coeur", preparer: true });
ok(b2.statut === 200 && b2.brouillon && b2.brouillon !== b1.brouillon, "elle réagit encore : un nouveau brouillon");
ok(!(await existe(`moments/${b1.brouillon}.json`)) && !(await existe(`moments/${b1.brouillon}.jpg`)) && !(await existe(`moments/${b1.brouillon}-figurine.png`)), "… le précédent s'efface (sa fiche, son image, son Mini-moi)");
const pointeur = await lire(`moments/brouillons/${LEA.id}.json`);
ok(pointeur?.id === b2.brouillon && pointeur.jour === jour && pointeur.n === 2, `… deux brouillons aujourd'hui (${JSON.stringify(pointeur)})`);

// ═══ HUGO NE PEUT PAS GARDER CELUI DE LÉA ═══
ok((await poster(HUGO, { garder: b2.brouillon })).statut === 404, "Hugo ne peut pas garder le brouillon de Léa");

// ═══ « ENVOYER TA RÉACTION » : ELLE LE GARDE ═══
const [g, msG] = await chrono(() => poster(LEA, { garder: b2.brouillon }));
ok(g.statut === 200 && g.moment?.id === b2.brouillon && g.moment.e === "coeur" && g.moment.prenom === "Léa" && g.image === `${ROUTE}/${b2.brouillon}/image` && g.lien?.endsWith(`/moment/${b2.brouillon}`), `« Envoyer ta réaction » le garde, d'un appel (${msG} ms)`);
const img = await fetch(`${BASE}${g.image}`);
const octets = Buffer.from(await img.arrayBuffer());
const meta = await sharp(octets).metadata().catch(() => ({}));
ok(img.status === 200 && img.headers.get("content-type") === "image/jpeg" && octets[0] === 0xff && octets[1] === 0xd8 && meta.width === 1080 && meta.height === 1920, `son image : un JPEG de 1080 × 1920 (${img.headers.get("content-type")}, ${meta.width} × ${meta.height})`);
ok(octets.length < 600 * 1024, `… légère : ${Math.round(octets.length / 1024)} Ko (le PNG d'avant faisait 2,2 Mo)`);
// (sa figurine est bien posée dessus : le milieu du bas de l'image a la couleur de son corps, pas le fond)
const { data: px, info } = await sharp(octets).extract({ left: 520, top: 1500, width: 40, height: 40 }).raw().toBuffer({ resolveWithObject: true });
const moyenne = [0, 1, 2].map((c) => Math.round(px.filter((_, i) => i % info.channels === c).reduce((a, b) => a + b, 0) / (px.length / info.channels)));
ok(moyenne[0] > 90 && moyenne[0] > moyenne[2] + 20, `… son Mini-moi posée sur l'image (la couleur de son corps au milieu en bas : ${moyenne.join(",")})`);
ok(/Léa a réagi/.test(await (await fetch(`${BASE}/moment/${b2.brouillon}`)).text()) && (await fetch(`${BASE}${ROUTE}/${b2.brouillon}/apercu`)).status === 200, "… sa page, son aperçu pour WhatsApp");
ok((await lire(`moments/par/${LEA.id}.json`))?.n === 1 && !(await lire(`moments/brouillons/${LEA.id}.json`))?.id, "… compté dans ses vingt du jour ; plus de brouillon en attente");
ok((await poster(LEA, { garder: b2.brouillon })).statut === 404, "une deuxième fois : ce n'est plus un brouillon");

// ═══ SANS BROUILLON : COMME AVANT, EN JPEG ═══
const [c, msC] = await chrono(() => poster(LEA, { ...DEMANDE, t: 60, e: "choc" }));
ok(c.statut === 200 && c.moment?.id && c.lien, `sans brouillon, l'image se fait comme avant (${msC} ms)`);
const imgC = await fetch(`${BASE}${c.image}`);
ok(imgC.headers.get("content-type") === "image/jpeg", "… en JPEG");
ok((await lire(`moments/par/${LEA.id}.json`))?.n === 2, "… comptée");

// ═══ UN MOMENT D'AVANT LE LOT 4 : SON IMAGE PNG ═══
const ANCIEN = "a1b2c3d4e5";
await json(`moments/${ANCIEN}.json`, { id: ANCIEN, prenom: "Léa", video: { id: DEMANDE.video, titre: "Avant" }, t: 12, e: "rire", mot: "MDR", le: Date.now() - 86_400_000, h: LEA.id });
await deposer(`moments/${ANCIEN}.png`, await sharp({ create: { width: 108, height: 192, channels: 3, background: "#2a1024" } }).png().toBuffer(), "image/png");
const imgA = await fetch(`${BASE}${ROUTE}/${ANCIEN}/image`);
ok(imgA.status === 200 && imgA.headers.get("content-type") === "image/png", "un moment d'avant garde son image PNG");

// ═══ LES LIMITES ═══
const vieux = await poster(LEA, { ...DEMANDE, preparer: true });
const f = await lire(`moments/${vieux.brouillon}.json`);
await json(`moments/${vieux.brouillon}.json`, { ...f, le: Date.now() - 2 * 3600_000 });
ok((await poster(LEA, { garder: vieux.brouillon })).statut === 404, "un brouillon de plus d'une heure ne se garde plus (le téléphone refait l'image)");
await json(`moments/par/${LEA.id}.json`, { jour, n: 20 });
const encore = await poster(LEA, { ...DEMANDE, preparer: true });
ok(encore.statut === 200, "vingt moments aujourd'hui : un brouillon se prépare quand même (il ne compte pas)");
ok((await poster(LEA, { garder: encore.brouillon })).statut === 429, "… mais ne se garde pas : vingt par jour, toujours");
await json(`moments/brouillons/${LEA.id}.json`, { id: "", jour, n: 40 });
ok((await poster(LEA, { ...DEMANDE, preparer: true })).statut === 429, "quarante brouillons aujourd'hui : plus de préparation (l'image se fera au toucher)");

ok(!/exemple/i.test(JSON.stringify([b1, b2, g, c])), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s)` : "\nl'image du moment, préparée pendant le grand moment : tout est bon ✓");
process.exit(echecs ? 1 : 0);
