// 🎮 LES JEUX DANS LA SALLE DU FIL, PAR LES ROUTES (lot FV9 ; `fil-videos-serveur.ts` → `jeux-salon-serveur.ts`,
// `app/api/direct/fil-videos` ; `docs/univers/fil-videos.md`, section 14). Il tourne contre le faux Supabase, jamais
// contre la vraie base.
//
// Le propriétaire, le 29 novembre 2026 : « il manque aussi les 2 jeux ». Les jeux des salons, dans la salle d'une vidéo du
// fil, avec les mêmes règles. Léa, Hugo et Zoé sont dans la salle ; Sam la regarde sans entrer :
// - 🙋 « Qui est d'accord ? » : Sam (pas entré) ne peut pas lancer ; une phrase avec un lien est refusée (relue) ; Léa
//   lance sa phrase ; un seul jeu à la fois ; on vote (on peut changer d'avis), pas Sam ; le résultat ; un jeu lancé par
//   personne sur cette vidéo ;
// - 🎯 « Je te mets au défi » : pas à soi, pas à quelqu'un qui n'est pas entré ; Hugo défie Zoé ; Hugo ne répond pas ;
//   Léa répond après Zoé ; les réponses restent cachées ; le moment de vérité (Léa, qui regarde, tranche) ; les points
//   (+10 à Zoé, +5 à Léa), comptés chez chacun, jamais en public ; « Pas maintenant » arrête un défi sans points ;
// - le jeu de quelqu'un qu'on ne veut plus voir n'apparaît pas.
import { createHash } from "node:crypto";
import sharp from "sharp";

const F = "http://127.0.0.1:54321/rest/v1";
const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const lire = async (chemin) => (await fetch(`${STOCK}/figurines-clients/${chemin}`)).json().catch(() => ({}));
const qui8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f9f9f9f9-0000-4000-8000-0000000ff90${n}`, jeton: `jeton-fil-jeux-route-0${n}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
const ZOE = qui(3, "Zoé");
const SAM = qui(4, "Sam");
const PAUL = qui(5, "Paul");
const INES = qui(6, "Inès");
const TOM = qui(7, "Tom");
const TOUS = [LEA, HUGO, ZOE, SAM, PAUL, INES, TOM];
const maintenant = new Date().toISOString();
await semer("human_habitants", TOUS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of TOUS) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
}
await json(`${LEA.id}/proches.json`, { ids: [HUGO.id] });
await json(`${HUGO.id}/proches.json`, { ids: [LEA.id] });
const V = "f9Jeux00001";
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"]) {
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(V, 5000)] : [], le: maintenant });
}

const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const c = x ? `clikme_habitant=${x.jeton}` : "";
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify(corps) } : { headers: { cookie: c } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const poster = (x, corps) => appel(x, ROUTE, corps);
const salle = (x, depuis = 0) => appel(x, `${ROUTE}?salle=${V}&depuis=${depuis}`);


const salleDe = `decouvrir/fil-salles/adultes/${V}`;
const avancer = async (x) => json(`${salleDe}/jeu.json`, { ...(await lire(`${salleDe}/jeu.json`)), ...x });

// ═══ ILS ENTRENT (Sam regarde sans entrer) ═══
for (const x of [LEA, HUGO, ZOE]) await poster(x, { action: "entrer", id: V });
await poster(SAM, { action: "regarder", id: V });
ok(!(await salle(LEA)).salle?.jeu, "pas encore de jeu dans la salle");

// ═══ 🙋 « QUI EST D'ACCORD ? » ═══
ok((await poster(null, { action: "jeu", id: V, sorte: "accord", texte: "C’est truqué" })).statut === 401, "sans figurine : 401");
const sam = await poster(SAM, { action: "jeu", id: V, sorte: "accord", texte: "C’est truqué" });
ok(sam.statut === 409 && /Entre dans la salle/.test(sam.error ?? ""), `Sam n'est pas entré : il ne peut pas lancer (${sam.statut})`);
const lien = await poster(LEA, { action: "jeu", id: V, sorte: "accord", texte: "Allez voir www.site-truc.fr" });
ok(lien.statut === 400 && lien.refus, `une phrase avec un lien : refusée, relue comme ce qu'on dit au fil (${lien.statut})`);
ok((await poster(LEA, { action: "jeu", id: "xxxxxxxxxxx", sorte: "accord", texte: "C’est truqué" })).statut === 404, "une vidéo hors du fil : 404");
const a = await poster(LEA, { action: "jeu", id: V, sorte: "accord", texte: "C’est truqué" });
const idA = a.jeu?.id;
ok(a.statut === 200 && a.jeu?.sorte === "accord" && a.jeu.texte === "C’est truqué" && a.jeu.prenom === "Léa" && a.jeu.fin - a.jeu.debut === 30_000, `Léa lance « C’est truqué » : trente secondes pour voter (${a.statut})`);
ok(!JSON.stringify(a).includes(LEA.id), "… jamais son compte");
ok((await poster(HUGO, { action: "jeu", id: V, sorte: "accord", texte: "Je n’aurais jamais osé" })).statut === 409, "un seul jeu à la fois dans la salle");
const vuH = (await salle(HUGO)).salle?.jeu;
ok(vuH?.id === idA && vuH.texte === "C’est truqué" && Object.keys(vuH.votes).length === 0, "Hugo voit le jeu dans la salle (le pouls)");
for (const [x, v] of [[HUGO, "oui"], [ZOE, "non"], [LEA, "oui"]]) await poster(x, { action: "jeu-voter", id: V, jeu: idA, v });
ok((await poster(ZOE, { action: "jeu-voter", id: V, jeu: idA, v: "oui" })).statut === 200, "Zoé change d'avis");
ok((await poster(SAM, { action: "jeu-voter", id: V, jeu: idA, v: "oui" })).statut === 409, "Sam (pas entré) ne vote pas");
ok((await poster(HUGO, { action: "jeu-voter", id: V, jeu: idA, v: "peut-être" })).statut === 400, "oui, ou non");
const votes = (await salle(LEA)).salle?.jeu?.votes ?? {};
ok(votes[qui8(LEA.id)] === "oui" && votes[qui8(HUGO.id)] === "oui" && votes[qui8(ZOE.id)] === "oui" && Object.keys(votes).length === 3, `les votes de la salle (${JSON.stringify(Object.values(votes))})`);
await avancer({ fin: Date.now() - 1000 });
ok((await poster(HUGO, { action: "jeu-voter", id: V, jeu: idA, v: "non" })).statut === 409, "les votes fermés : plus de vote");
const res = (await salle(HUGO)).salle?.jeu;
ok(res?.id === idA && Object.keys(res.votes).length === 3, "le résultat reste un moment à l'écran");
await avancer({ fin: Date.now() - 60_000 });
ok(!(await salle(HUGO)).salle?.jeu, "puis la carte s'en va");
const encore = await poster(LEA, { action: "jeu", id: V, sorte: "accord", texte: "Je n’aurais jamais osé" });
ok(encore.statut === 409 && /déjà lancé ce jeu/.test(encore.error ?? ""), "un jeu de chaque sorte par personne sur cette vidéo : pas un second 🙋 pour Léa");

// ═══ 🎯 « JE TE METS AU DÉFI » ═══
// (ils sont toujours dans la salle : leur fiche se redit, comme quand la vidéo joue chez eux)
for (const x of [LEA, HUGO, ZOE]) await poster(x, { action: "entrer", id: V });
const defi = (x, corps) => poster(x, { action: "jeu", id: V, sorte: "defi", texte: "Il va retomber sur ses pattes ?", quand: 30, reste: 120, ...corps });
ok((await defi(HUGO, { a: qui8(HUGO.id) })).statut === 400, "pas de défi à soi-même");
ok((await defi(HUGO, { a: qui8(SAM.id) })).statut === 409, "pas à quelqu'un qui n'est pas entré");
const d = await defi(HUGO, { a: qui8(ZOE.id) });
const idD = d.jeu?.id;
ok(d.statut === 200 && d.jeu?.sorte === "defi" && d.jeu.a === qui8(ZOE.id) && d.jeu.aPrenom === "Zoé" && d.jeu.finVerite - d.jeu.fin === 30_000, `Hugo défie Zoé ; on le saura dans 30 s (${d.statut})`);
ok((await poster(HUGO, { action: "jeu-voter", id: V, jeu: idD, v: "oui" })).statut === 400, "Hugo, qui défie, ne répond pas");
const tropTot = await poster(LEA, { action: "jeu-voter", id: V, jeu: idD, v: "oui" });
ok(tropTot.statut === 409 && /Zoé répond d’abord/.test(tropTot.error ?? ""), "Léa attend que Zoé ait répondu");
ok((await poster(ZOE, { action: "jeu-voter", id: V, jeu: idD, v: "oui" })).statut === 200, "Zoé répond");
ok((await poster(LEA, { action: "jeu-voter", id: V, jeu: idD, v: "oui" })).statut === 200, "… puis Léa tente sa chance");
const vuL = (await salle(LEA)).salle?.jeu;
ok(Object.keys(vuL?.votes ?? {}).join() === qui8(LEA.id) && (vuL?.repondu ?? []).length === 2, "les réponses restent cachées : Léa ne voit que la sienne, et qui a répondu");
await avancer({ fin: Date.now() - 1000, finVerite: Date.now() + 29_000 });
ok((await poster(LEA, { action: "jeu-temoigner", id: V, jeu: idD, v: "oui" })).statut === 200, "le moment de vérité : Léa, qui regarde, dit ce qu'elle a vu");
ok((await poster(SAM, { action: "jeu-temoigner", id: V, jeu: idD, v: "non" })).statut === 409, "… pas Sam, qui n'est pas entré");
await avancer({ fin: Date.now() - 60_000, finVerite: Date.now() - 1000 });
const fin = (await salle(HUGO)).salle?.jeu;
ok(fin?.verdict === "oui" && fin.points?.[qui8(ZOE.id)] === 10 && fin.points?.[qui8(LEA.id)] === 5 && !fin.points?.[qui8(HUGO.id)], `le résultat : Zoé a trouvé (+10), Léa aussi (+5) (${JSON.stringify(fin?.points)})`);
const chezZoe = await lire(`${ZOE.id}/defis/${idD}.json`);
ok(chezZoe.points === 10, "… ses points comptés chez elle (jamais de total en public)");
await avancer({ fin: Date.now() - 120_000, finVerite: Date.now() - 100_000 });

// (« Pas maintenant » : Zoé défie Léa, Léa ne veut pas — le défi s'arrête, sans points)
for (const x of [LEA, HUGO, ZOE]) await poster(x, { action: "entrer", id: V });
const d2 = await poster(ZOE, { action: "jeu", id: V, sorte: "defi", texte: "Il va tomber ?", quand: 60, reste: 120, a: qui8(LEA.id) });
ok(d2.statut === 200, "Zoé défie Léa");
ok((await poster(HUGO, { action: "jeu-pas-maintenant", id: V, jeu: d2.jeu?.id })).statut === 409, "seule Léa peut dire « Pas maintenant »");
ok((await poster(LEA, { action: "jeu-pas-maintenant", id: V, jeu: d2.jeu?.id })).statut === 200, "Léa : « Pas maintenant »");
const pm = (await salle(ZOE)).salle?.jeu;
ok(pm?.pasMaintenant === true && !Object.keys(pm.points ?? {}).length, "le défi s'arrête, sans points pour personne");

// (Léa, qui a lancé un 🙋, peut aussi lancer un 🎯 — la vidéo de la salle ne change jamais)
const d3 = await poster(LEA, { action: "jeu", id: V, sorte: "defi", texte: "Il va tomber ?", quand: 30, reste: 120, a: qui8(HUGO.id) });
ok(d3.statut === 409 && /déjà en cours/.test(d3.error ?? ""), "un seul jeu à la fois (celui de Zoé montre encore son résultat)");
await avancer({ fin: Date.now() - 120_000, finVerite: Date.now() - 100_000 });
for (const x of [LEA, HUGO, ZOE]) await poster(x, { action: "entrer", id: V });
const d4 = await poster(LEA, { action: "jeu", id: V, sorte: "defi", texte: "Il va tomber ?", quand: 30, reste: 120, a: qui8(HUGO.id) });
ok(d4.statut === 200 && d4.jeu?.sorte === "defi", "Léa, qui a lancé un 🙋, lance aussi un 🎯 (un jeu de chaque sorte)");
ok((await poster(LEA, { action: "jeu", id: V, sorte: "defi", texte: "Encore ?", quand: 30, reste: 120, a: qui8(ZOE.id) })).statut === 409, "… mais pas un second 🎯");

// ═══ 🙈 CELUI QU'ON NE VEUT PLUS VOIR ═══
await poster(HUGO, { action: "ne-plus-voir", q: qui8(LEA.id) });
ok(!(await salle(HUGO)).salle?.jeu, "le jeu de Léa n'apparaît plus chez Hugo, qui ne veut plus la voir");
ok((await salle(ZOE)).salle?.jeu?.id === d4.jeu?.id, "… Zoé le voit toujours");

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nles jeux dans la salle du fil : tout est bon");
