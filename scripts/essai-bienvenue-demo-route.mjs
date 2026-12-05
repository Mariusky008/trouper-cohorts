// 👋 LA BIENVENUE EN DÉMO, PAR LES ROUTES (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo-serveur.ts`,
// `app/api/direct/bienvenue-demo`, `app/api/admin/direct/bienvenue-demo` ; `docs/audit-ux.md` section 15) — contre le faux
// Supabase, jamais la vraie base, jamais un vrai visage (les figurines d'essai sont des formes de couleur).
//
// Publique (le nouveau venu n'a pas de compte) : la démo — les figurines de l'essai du visage prêtes (découpées), la
// sienne d'abord et nommée « Pablito » (son prénom de l'essai ne sort pas), leurs fichiers par la route publique de la
// démo, jamais une photo ; le fil (deux autres vidéos du jour, de deux thèmes, puis celle de la démo) ; la vidéo (la
// première animaux du jour des 15-17 ans, le moment drôle six secondes après). La route des images : le corps, la tête,
// les expressions seulement, en WebP, d'une personne de l'essai. L'administrateur seul règle la vidéo : un lien YouTube
// lisible (watch, youtu.be, shorts, l'identifiant), son début et son moment drôle bornés aux dix premières minutes ;
// vide : retour aux vidéos du jour.
import sharp from "sharp";

const F = "http://127.0.0.1:54321/rest/v1";
const FAUX = F.replace("/rest/v1", "");
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
const STOCK = `${FAUX}/storage/v1/object`;
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await semer("admins", [{ user_id: ADMIN }]);
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };
const COOKIE_ADMIN = `sb-127-auth-token=base64-${b64(session)}`;
const LEA = { id: "7e7e7e7e-0000-4000-8000-0000007e2001", jeton: "jeton-bienvenue-demo-route-01" };
await semer("human_habitants", [{ id: LEA.id, device_token: LEA.jeton, prenom: "Léa", ville_slug: "dax" }]);

const demo = async () => {
  const r = await fetch(`${BASE}/api/direct/bienvenue-demo?frais=${Math.random()}`);
  return { statut: r.status, cache: r.headers.get("cache-control") ?? "", brut: await r.clone().text(), ...((await r.json().catch(() => ({}))) ?? {}) };
};
const ROUTE = "/api/admin/direct/bienvenue-demo";
const admin = async (corps, cookie = COOKIE_ADMIN) => {
  const r = await fetch(`${BASE}${ROUTE}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify(corps) } : { headers: { cookie } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const image = async (id, nom) => {
  const r = await fetch(`${BASE}/api/direct/bienvenue-demo/image/${id}/${nom}`);
  const octets = r.status === 200 ? Buffer.from(await r.arrayBuffer()) : null;
  return { statut: r.status, type: r.headers.get("content-type") ?? "", cache: r.headers.get("cache-control") ?? "", meta: octets ? await sharp(octets).metadata() : null };
};

// ═══ PERSONNE ENCORE, AUCUNE VIDÉO ═══
const d0 = await demo();
ok(d0.statut === 200 && d0.demo?.figurines?.length === 0 && d0.demo.video === null && d0.demo.cartes.length === 0, "personne dans l'essai, aucune vidéo du jour : une démo vide (l'ancienne bienvenue la remplacera)");
ok(/public/.test(d0.cache) && /s-maxage/.test(d0.cache), `publique, gardée un moment (${d0.cache})`);

// ═══ LES VIDÉOS DU JOUR (15-17 ANS) ═══
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const sel = (videos) => ({ videos: videos.map(([id, titre]) => ({ id, titre, chaine: "La chaîne d'essai", duree: 120 })), le: new Date().toISOString() });
await json(`decouvrir/selection/${jour}/foot-jeunes.json`, sel([["footfootfo1", "Le but de l'année"], ["footfootfo2", "Le retourné"]]));
await json(`decouvrir/selection/${jour}/musique-jeunes.json`, sel([["musiquemus1", "Le concert surprise"]]));
await json(`decouvrir/selection/${jour}/animaux-jeunes.json`, sel([["animauxani1", "Le chat qui saute trop loin"]]));
// (la sélection des adultes n'y est jamais : on ne sait pas encore l'âge du nouveau venu)
await json(`decouvrir/selection/${jour}/animaux.json`, sel([["adultesadu1", "Pour les adultes"]]));
const d1 = await demo();
ok(d1.demo?.video?.id === "animauxani1" && d1.demo.video.debut === 0 && d1.demo.video.gag === 6, "la vidéo : la première animaux du jour des 15-17 ans, le moment drôle six secondes après");
ok(d1.demo.cartes.map((c) => c.id).join(",") === "footfootfo1,musiquemus1,footfootfo2,animauxani1" && d1.demo.cartes[3].theme === "animaux", "le fil : trois autres vidéos, de thèmes différents d'abord, puis celle de la démo");
ok(!d1.brut.includes("adultesadu1"), "jamais la sélection des adultes");

// ═══ LES FIGURINES DE L'ESSAI ═══
const rect = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();
const PERSONNES = [
  ["bd0000000001", "Marius", true],
  ["bd0000000002", "Léa", false],
  ["bd0000000003", "Zoé", false],
  ["bd0000000004", "Hugo", false],
];
for (const [k, [id, prenom, moi]] of PERSONNES.entries()) {
  const d = `essais-visage/${id}`;
  await json(`${d}/fiche.json`, { id, prenom, moi, le: new Date(Date.now() - (10 - k) * 60000).toISOString(), accord: true });
  await deposer(`${d}/photo.jpg`, await sharp({ create: { width: 60, height: 80, channels: 3, background: "#888" } }).jpeg().toBuffer(), "image/jpeg");
  await deposer(`${d}/figurine.png`, await rect(300, 500, "#999"), "image/png");
  await json(`${d}/reperes.json`, { ratio: 0.6, reperes: { tete: [0.3, 0.04, 0.4, 0.3], pivot: [0.5, 0.32] }, boite: [0, 0, 1, 1], tetePx: [0, 0, 1, 1], taille: [600, 1000] });
  await deposer(`${d}/corps.png`, await rect(600, 1000, "#c0392b"), "image/png");
  if (k !== 3) await deposer(`${d}/corps-sans-tete.png`, await rect(600, 1000, "#2980b9"), "image/png");
  await deposer(`${d}/tete.png`, await rect(400, 500, "#f5cba7"), "image/png");
  if (k < 2) for (const e of ["sourire", "rire"]) await deposer(`${d}/tete-${e}.png`, await rect(400, 500, "#f1948a"), "image/png");
}
// (une pas encore découpée ; un dossier sans fiche)
await json("essais-visage/bd0000000005/fiche.json", { id: "bd0000000005", prenom: "Jules", moi: false, le: new Date().toISOString(), accord: true });
await deposer("essais-visage/bd0000000005/figurine.png", await rect(300, 500, "#999"), "image/png");
await deposer("essais-visage/bd0000000006/tete.png", await rect(40, 50, "#999"), "image/png");
const d2 = await demo();
const figs = d2.demo?.figurines ?? [];
ok(figs.length === 4 && figs.map((f) => f.id).join(",") === "bd0000000001,bd0000000002,bd0000000003,bd0000000004", "les figurines prêtes (découpées) seulement, la sienne d'abord, puis les plus anciennes");
ok(figs[0].moi === true && figs[0].prenom === "Pablito" && !d2.brut.includes("Marius") && figs[1].prenom === "Léa", "la sienne s'appelle « Pablito » : son prénom de l'essai ne sort pas ; ses amis, leur prénom");
ok(figs.every((f) => f.corps.startsWith(`/api/direct/bienvenue-demo/image/${f.id}/`) && f.tete === `/api/direct/bienvenue-demo/image/${f.id}/tete.png`), "leurs fichiers : par la route publique de la démo");
ok(figs[0].corps.endsWith("/corps-sans-tete.png") && figs[3].corps.endsWith("/corps.png"), "le corps sans sa tête s'il existe (sinon le corps)");
ok(Object.keys(figs[0].expressions).sort().join(",") === "rire,sourire" && Object.keys(figs[2].expressions).length === 0, "ses expressions, celles qui sont faites");
ok(JSON.stringify(figs[0].boite) === "[0.3,0.04,0.4,0.3]" && figs[0].ratio === 0.6, "la boîte de la tête et les proportions");
ok(!/photo|figurine\.png|reperes|fiche\.json|expression-/.test(d2.brut), "jamais une photo, ni la figurine entière, ni ses repères");

// ═══ LA ROUTE DES IMAGES ═══
const corps = await image("bd0000000001", "corps-sans-tete.png");
ok(corps.statut === 200 && corps.type === "image/webp" && corps.meta?.width === 420 && /max-age=86400/.test(corps.cache), `le corps, en WebP, 420 points de large au plus, gardé une journée (${corps.meta?.width})`);
const tete = await image("bd0000000002", "tete-rire.png");
ok(tete.statut === 200 && tete.meta?.width === 260, `une expression, 260 points au plus (${tete.meta?.width})`);
const refus = await Promise.all([
  image("bd0000000001", "photo.jpg"),
  image("bd0000000001", "figurine.png"),
  image("bd0000000001", "reperes.json"),
  image("bd0000000001", "fiche.json"),
  image("bd0000000001", "tete-larmes.png"),
  image("bd0000000006", "tete.png"),
  image("bd0000000005", "corps.png"),
  image("BD0000000001", "corps.png"),
  image("bd0000000001", "..%2Fbd0000000002%2Fcorps.png"),
]);
ok(refus.every((r) => r.statut === 404), `jamais la photo, la figurine entière, ses repères, un fichier inconnu, un dossier sans fiche, un nom détourné (${refus.map((r) => r.statut).join(" ")})`);

// ═══ L'ADMINISTRATEUR RÈGLE LA VIDÉO ═══
ok((await admin(null, "")).statut === 403 && (await admin(null, `clikme_habitant=${LEA.jeton}`)).statut === 403 && (await admin({ video: "dQw4w9WgXcQ" }, "")).statut === 403 && (await admin({ video: "dQw4w9WgXcQ" }, `clikme_habitant=${LEA.jeton}`)).statut === 403, "sans être administrateur : refusé (lire comme régler)");
ok((await admin()).reglage && !(await admin()).reglage.video, "rien de choisi : les vidéos du jour");
const illisible = await admin({ video: "https://site.invalid/pas-une-video" });
ok(illisible.statut === 400 && /lisible/.test(illisible.error ?? ""), "un lien illisible : refusé");
const r1 = await admin({ video: "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5", debut: 12, gag: 7, titre: "Le chien et la balle" });
ok(r1.statut === 200 && r1.reglage?.video === "dQw4w9WgXcQ" && r1.reglage.debut === 12 && r1.reglage.gag === 7, "un lien YouTube : son identifiant, son début, son moment drôle");
const d3 = await demo();
ok(d3.demo.video?.id === "dQw4w9WgXcQ" && d3.demo.video.debut === 12 && d3.demo.video.gag === 7 && d3.demo.video.titre === "Le chien et la balle", "la démo prend la vidéo choisie");
ok(d3.demo.cartes.length === 4 && d3.demo.cartes[3].id === "dQw4w9WgXcQ" && !d3.demo.cartes.slice(0, 3).some((c) => c.id === "dQw4w9WgXcQ"), "le fil finit sur elle");
ok((await admin({ video: "https://youtu.be/abcdefghijk", debut: 99999, gag: -4 })).reglage?.debut === 600 && (await admin()).reglage.gag === 6, "youtu.be ; le début borné à dix minutes ; un moment drôle impossible : six secondes");
ok((await admin({ video: "https://www.youtube.com/shorts/ABCDEFGHIJK" })).reglage?.video === "ABCDEFGHIJK" && (await admin({ video: "zyxwvutsrqp" })).reglage?.video === "zyxwvutsrqp", "un short ; l'identifiant seul");
ok((await admin({ video: "" })).statut === 200 && (await demo()).demo.video?.id === "animauxani1", "vide : la démo revient à la première vidéo animaux du jour");

// ═══ LA JOURNÉE D'ELODIE (le 4 décembre 2026, v6) : sa figurine entière, l'histoire, sa photo du matin ═══
ok(figs.every((f) => f.corpsEntier === `/api/direct/bienvenue-demo/image/${f.id}/corps.png`), "la figurine entière, d'un seul tenant (plus de raccord au visage)");
ok(d2.demo.histoire === null && d2.demo.matin === null, "sans Elodie ni Fabiano dans l'essai : pas d'histoire ; pas de photo du matin");
for (const [k, [id, prenom]] of [["bd0000000007", "élodie"], ["bd0000000008", "Fabiano"]].entries()) {
  const d = `essais-visage/${id}`;
  await json(`${d}/fiche.json`, { id, prenom, moi: false, le: new Date(Date.now() - (5 - k) * 60000).toISOString(), accord: true });
  await json(`${d}/reperes.json`, { ratio: 0.6, reperes: { tete: [0.3, 0.04, 0.4, 0.3], pivot: [0.5, 0.32] }, boite: [0, 0, 1, 1], tetePx: [0, 0, 1, 1], taille: [600, 1000] });
  await deposer(`${d}/corps.png`, await rect(600, 1000, "#8e44ad"), "image/png");
  await deposer(`${d}/tete.png`, await rect(400, 500, "#f5cba7"), "image/png");
}
const d4 = await demo();
ok(d4.demo.histoire?.heroine === "bd0000000007" && d4.demo.histoire.pote === "bd0000000008" && d4.demo.figurines.find((f) => f.id === "bd0000000007")?.prenom === "Élodie", "Elodie et Fabiano, par leur prénom (sans compter les accents ni les majuscules)");
const matin = (corps, cookie) => admin({ action: "matin", ...corps }, cookie);
const selfie = `data:image/jpeg;base64,${(await sharp({ create: { width: 1800, height: 2400, channels: 3, background: "#c9a27e" } }).jpeg().toBuffer()).toString("base64")}`;
ok((await matin({ photo: selfie, accord: true }, "")).statut === 403 && (await matin({ photo: selfie, accord: true }, `clikme_habitant=${LEA.jeton}`)).statut === 403 && (await matin({ photo: "" }, "")).statut === 403, "la photo du matin : l'administrateur seul (déposer comme effacer)");
const sansAccord = await matin({ photo: selfie });
ok(sansAccord.statut === 400 && /accord/.test(sansAccord.error ?? ""), "sans son accord : refusée");
ok((await matin({ photo: "data:text/plain;base64,aGVsbG8=", accord: true })).statut === 400, "pas une image : refusée");
ok((await matin({ photo: selfie, accord: true })).statut === 200, "avec son accord : déposée");
const m1 = await fetch(`${BASE}/api/direct/bienvenue-demo/matin`);
const mImg = m1.ok ? await sharp(Buffer.from(await m1.arrayBuffer())).metadata() : null;
ok(m1.ok && m1.headers.get("content-type") === "image/webp" && mImg?.width === 600, `servie en WebP, 600 points de large (${mImg?.width})`);
const d5 = await demo();
ok(/^\/api\/direct\/bienvenue-demo\/matin\?v=/.test(d5.demo.matin ?? "") && !/photo/.test(d5.brut), `la démo la montre (${d5.demo.matin})`);
await admin({ video: "dQw4w9WgXcQ" });
ok((await demo()).demo.matin === d5.demo.matin, "régler la vidéo ne l'efface pas");
await admin({ video: "" });
ok((await matin({ photo: "" })).statut === 200 && (await fetch(`${BASE}/api/direct/bienvenue-demo/matin`)).status === 404 && (await demo()).demo.matin === null, "vide : elle s'efface");

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nla bienvenue en démo, par les routes : tout est bon");
