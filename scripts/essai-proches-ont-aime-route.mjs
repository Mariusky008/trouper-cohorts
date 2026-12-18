// 👯 « CE QUE MES PROCHES ONT AIMÉ », EN HAUT DE « MES GROUPES » (`fil-videos-serveur.ts` : `mesProchesQuiOntAime`,
// `filDUnProche` ; `GET /api/direct/fil-videos?proches=1`, `?proche=<clé>` ; `docs/univers/mes-groupes.md`), PAR LES ROUTES
// — contre le faux Supabase (jamais la vraie base).
//
// Léa a deux proches, Sam et Hugo. Sam a réagi aujourd'hui à une vidéo du fil, et il y a trois jours à une autre ; Hugo à
// rien ; Zoé, qui n'est pas une proche, a réagi aussi. La rangée : Sam seul, deux vidéos, la plus récente en vignette. Son
// fil : ces deux vidéos seulement, la plus récente d'abord, « Sam a réagi » ; celle d'il y a trois jours reste regardable
// (sa fiche, sa salle). Pas le fil de Zoé (pas une proche). Sam coupe « réapparaître » : ses vidéos partent de la rangée,
// son fil est vide. Sans compte : 401. (Tous ses proches sont dans la rangée, même sans réaction cette semaine.)
import crypto from "node:crypto";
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

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const qui8 = (h) => crypto.createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);
const parisDu = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));

const qui = (n, prenom) => ({ id: `4a4a4a4a-0000-4000-8000-0000004a80${String(n).padStart(2, "0")}`, jeton: `jeton-proches-ont-aime-route-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
const HUGO = qui(3, "Hugo");
const ZOE = qui(4, "Zoé");
const GENS = [LEA, SAM, HUGO, ZOE];
const maintenant = new Date().toISOString();
const jour = parisDu(Date.now());
const ilYA3 = parisDu(Date.now() - 3 * 86_400_000);
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
await semer("clik_ma_figurine", GENS.map((x) => ({ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant })));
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
}
await json(`${LEA.id}/proches.json`, { ids: [SAM.id, HUGO.id] });
for (const x of [SAM, HUGO]) await json(`${x.id}/proches.json`, { ids: [LEA.id] });
// (la sélection d'aujourd'hui, et celle d'il y a trois jours)
const v = (id, titre) => ({ id, titre, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues: 1000 });
const AUJ = "paAujo00001";
const AUJ2 = "paAujo00002";
const VIEILLE = "paVieu00001";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"]) {
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(AUJ, "Le chat et le piano"), v(AUJ2, "La chute")] : [], le: maintenant });
  await json(`decouvrir/selection/${ilYA3}/${t}.json`, { jour: ilYA3, theme: t, jeunes: false, videos: t === "cuisine" ? [v(VIEILLE, "La tarte ratée")] : [], le: maintenant });
}

const appel = async (x, chemin, corps) => {
  const c = x ? `clikme_habitant=${x.jeton}` : "";
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify(corps) } : { headers: { cookie: c } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const ROUTE = "/api/direct/fil-videos";

// ═══ PERSONNE N'A RÉAGI ═══
ok((await appel(null, `${ROUTE}?proches=1`)).statut === 401, "sans compte : 401");
const p0 = await appel(LEA, `${ROUTE}?proches=1`);
// (30 novembre 2026, le propriétaire : « la liste de mes amis n'apparaît nulle part » — tous ses proches, toujours)
ok(p0.statut === 200 && Array.isArray(p0.proches) && p0.proches.map((x) => `${x.prenom}:${x.n}`).join() === "Hugo:0,Sam:0" && p0.proches.every((x) => !x.derniere), `personne n'a réagi : ses deux proches quand même, « pas de réaction cette semaine » (${(p0.proches ?? []).map((x) => `${x.prenom}:${x.n}`).join()})`);

// ═══ SAM AUJOURD'HUI, ET IL Y A TROIS JOURS ; ZOÉ AUSSI ═══
ok((await appel(SAM, ROUTE, { action: "reagir", id: AUJ, t: 9, cle: "rire" })).statut === 200, "(Sam rit à 0:09 du chat et du piano)");
ok((await appel(ZOE, ROUTE, { action: "reagir", id: AUJ2, t: 4, cle: "surprise" })).statut === 200, "(Zoé, pas une proche, réagit à la chute)");
const ilYA3Ms = Date.now() - 3 * 86_400_000;
await json(`decouvrir/fil-aime/${ilYA3}/adultes/${qui8(SAM.id)}.json`, { h: SAM.id, prenom: "Sam", videos: { [VIEILLE]: ilYA3Ms } });
await json(`decouvrir/salons-vus/adultes/${VIEILLE}/${qui8(SAM.id)}.json`, { h: SAM.id, prenom: "Sam", vu: ilYA3Ms, reactions: [{ t: 30, sorte: "triste", le: ilYA3Ms }] });

const p1 = await appel(LEA, `${ROUTE}?proches=1`);
const sam = p1.proches?.[0];
ok(p1.statut === 200 && p1.proches.map((x) => `${x.prenom}:${x.n}`).join() === "Sam:2,Hugo:0" && sam?.prenom === "Sam", `la rangée : Sam d'abord (il a réagi), puis Hugo (rien cette semaine) ; pas Zoé (pas une proche) (${(p1.proches ?? []).map((x) => `${x.prenom}:${x.n}`).join()})`);
ok(sam?.cle === qui8(SAM.id) && sam.n === 2 && sam.derniere?.id === AUJ && sam.derniere.titre === "Le chat et le piano", `… deux vidéos, la plus récente en vignette (« ${sam?.derniere?.titre} »)`);
ok(!GENS.some((x) => JSON.stringify(p1).includes(x.id)) && Boolean(sam?.figurine), "… son Mini-moi ; jamais un compte (sa clé courte seulement)");

// ═══ SON FIL ═══
const f1 = await appel(LEA, `${ROUTE}?proche=${sam.cle}`);
const ids = (f1.fil?.cartes ?? []).map((c) => c.id);
ok(f1.statut === 200 && ids.join() === `${AUJ},${VIEILLE}`, `son fil : seulement ses deux vidéos, la plus récente d'abord (${ids.join()})`);
ok(f1.fil.cartes.every((c) => c.raison?.sorte === "proches" && c.raison.prenoms.join() === "Sam") && f1.fil.themes.length === 0, "… « Sam a réagi » sur chacune ; pas de filtre");
ok(f1.fil.cartes[1].theme === "cuisine" && f1.fil.cartes[1].titre === "La tarte ratée", "… celle d'il y a trois jours, retrouvée dans la sélection de son jour");
ok((await lire(`decouvrir/fil-connues/adultes/${VIEILLE}.json`))?.id === VIEILLE, "… et gardée au fil le temps de la revoir (sa fiche connue)");
const d1 = await appel(LEA, `${ROUTE}?video=${VIEILLE}`);
ok(d1.statut === 200 && d1.details?.id === VIEILLE && (d1.details.avant ?? []).some((a) => a.prenom === "Sam" && a.reactions.some((r) => r.t === 30)), "… regardable : sa fiche, et la réaction de Sam à sa seconde (0:30)");
ok((await appel(LEA, ROUTE, { action: "reagir", id: VIEILLE, t: 31, cle: "coeur" })).statut === 200, "… Léa peut y réagir à son tour");

// ═══ PAS LE FIL DE QUELQU'UN QUI N'EST PAS UN PROCHE ═══
ok((await appel(LEA, `${ROUTE}?proche=${qui8(ZOE.id)}`)).statut === 404, "le fil de Zoé : 404 (pas une proche)");
ok((await appel(LEA, `${ROUTE}?proche=n-importe`)).statut === 404, "une clé inconnue : 404");

// ═══ SAM COUPE « RÉAPPARAÎTRE » ═══
ok((await appel(SAM, "/api/direct/salons-ouverts", { action: "reapparaitre", oui: false })).statut === 200, "(Sam coupe « Mon Mini-moi peut réapparaître dans les salons »)");
ok(((await appel(LEA, `${ROUTE}?proches=1`)).proches ?? []).every((x) => x.n === 0 && !x.derniere), "… ses vidéos partent de la rangée (il y reste, sans réaction)");
ok(((await appel(LEA, `${ROUTE}?proche=${sam.cle}`)).fil?.cartes ?? [1]).length === 0, "… son fil est vide");

ok(!/exemple/i.test(JSON.stringify([p1, f1])), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s)` : "\nCe que mes proches ont aimé : tout est bon ✓");
process.exit(echecs ? 1 : 0);
