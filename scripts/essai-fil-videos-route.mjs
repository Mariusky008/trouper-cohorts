// 🎞️ LE FIL DES VIDÉOS DU JOUR, PAR LES ROUTES (lot FV1 ; `lib/direct/fil-videos.ts`, `fil-videos-serveur.ts`,
// `fil-aimees-serveur.ts`, `app/api/direct/fil-videos` ; `docs/univers/fil-videos.md`). Il tourne contre le faux
// Supabase et le faux YouTube, jamais contre la vraie base ni Google.
//
// La nuit : la sélection note les vidéos en hauteur. Le fil de Léa : les vidéos du jour de sa maison, dans l'ordre (ses
// passions, puis le plus regardé, mélangés ; jamais deux du même thème de suite), le filtre, sa figurine. Inès (16 ans) :
// les vidéos des 15-17 ans seulement. Sans figurine : le fil des moins de 18 ans, à regarder (le reste : 401) ; sans âge : la question.
// Hugo, son proche, réagit à une vidéo : « Hugo a réagi » la met en tête du fil de Léa ; ses réactions passent à leur
// seconde (les détails de la vidéo), avant celles de Zoé, qu'elle ne connaît pas. Doucement : pas deux réactions d'un
// coup. Léa réagit, puis dit un mot à sa seconde (l'accord d'abord ; un lien est refusé) : il est dans la discussion de
// la vidéo. « Ma figurine peut réapparaître » coupé : Hugo n'est plus montré, ni en tête du fil ; ce qu'on fait n'est
// plus gardé. Une vidéo hors de son fil : 404.
import { createHash } from "node:crypto";
import sharp from "sharp";

const F = "http://127.0.0.1:54321/rest/v1";
const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const lire = async (chemin) => {
  const r = await fetch(`${STOCK}/figurines-clients/${chemin}`);
  return r.status === 200 ? r.json().catch(() => null) : null;
};
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const qui8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f1f1f1f1-0000-4000-8000-0000000fv0${n}`, jeton: `jeton-fil-videos-route-0${n}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
const ZOE = qui(3, "Zoé");
const INES = qui(4, "Inès");
const TOM = qui(5, "Tom");
const GENS = [LEA, HUGO, ZOE, INES, TOM];
const maintenant = new Date().toISOString();
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of [LEA, HUGO, ZOE, INES]) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
}
for (const x of [LEA, HUGO, ZOE]) await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
await json(`${INES.id}/majeur.json`, { age: 16, adulte: false, le: maintenant });
await json(`${LEA.id}/passions.json`, { passions: ["foot", "cuisine", "jeux"], poids: {}, le: maintenant });
await json(`${LEA.id}/proches.json`, { ids: [HUGO.id] });
await json(`${HUGO.id}/proches.json`, { ids: [LEA.id] });

const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: x ? `clikme_habitant=${x.jeton}` : "" }, body: JSON.stringify(corps) } : { headers: { cookie: x ? `clikme_habitant=${x.jeton}` : "" } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const fil = (x) => appel(x, ROUTE);
const details = (x, id) => appel(x, `${ROUTE}?video=${id}`);
const poster = (x, corps) => appel(x, ROUTE, corps);

// ═══ LA NUIT : LA SÉLECTION NOTE LES VIDÉOS EN HAUTEUR ═══
const nuit = await (await fetch(`${BASE}/api/cron/decouvrir-selection`)).json().catch(() => ({}));
ok((nuit.faites?.length ?? 0) > 0, "la nuit est passée (la sélection du faux YouTube)");
const foot = await lire(`decouvrir/selection/${jour}/foot.json`);
ok(foot?.videos?.some((v) => v.hauteur === true) && foot.videos.some((v) => !v.hauteur), "la sélection sait lesquelles sont en hauteur (la taille du lecteur que YouTube donne)");

// (puis la sélection du jour, posée à la main : des vues connues, une vidéo en hauteur ; rien dans les autres thèmes)
const v = (id, vues, plus = {}) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues, ...plus });
const SEL = {
  foot: [v("fvFoot00001", 900), v("fvFoot00002", 500), v("fvFoot00003", 100, { hauteur: true })],
  cuisine: [v("fvCuis00001", 300), v("fvCuis00002", 200)],
  humour: [v("fvHumo00001", 5000), v("fvHumo00002", 4000)],
  musique: [v("fvMusi00001", 8000)],
  parents: [v("fvPare00001", 50)],
};
const JEUNES = { foot: [v("fvJeun00001", 70), v("fvJeun00002", 60)] };
const THEMES = ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"];
for (const t of THEMES) {
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: SEL[t] ?? [], le: maintenant });
  if (t !== "parents") await json(`decouvrir/selection/${jour}/${t}-jeunes.json`, { jour, theme: t, jeunes: true, videos: JEUNES[t] ?? [], le: maintenant });
}

// ═══ QUI PEUT L'OUVRIR ═══
// (👀 S4, 2 décembre 2026 : un visiteur sans figurine regarde le fil — les vidéos des moins de 18 ans, rien de personne)
const visiteur = await fil(null);
const vids = (visiteur.fil?.cartes ?? []).map((c) => c.id).sort();
ok(visiteur.statut === 200 && visiteur.fil?.visiteur === true, "sans Mini-moi sur ce téléphone : le fil se regarde quand même (`visiteur`)");
ok(vids.join(",") === "fvJeun00001,fvJeun00002", `… les vidéos des moins de 18 ans seulement, on ne sait pas son âge (${vids.join(",")})`);
ok(visiteur.fil?.moi?.figurine === null && visiteur.fil.cartes.every((c) => c.raison?.sorte !== "proches"), "… sans Mini-moi, sans proches");
ok((await details(null, "fvJeun00001")).statut === 401, "… mais les détails d'une vidéo (ceux qui ont réagi) : 401");
ok((await poster(null, { action: "reagir", id: "fvJeun00001", t: 3, cle: "rire" })).statut === 401, "… et réagir : 401");
ok((await appel(null, `${ROUTE}?autour=1`)).statut === 401, "… et ce qui vit autour : 401");
const tom = await fil(TOM);
ok(tom.statut === 403 && tom.age === true, "sans âge dit : la question d'abord (403, `age`)");

// ═══ LE FIL DE LÉA ═══
const f1 = await fil(LEA);
const ids = (f1.fil?.cartes ?? []).map((c) => c.id);
ok(f1.statut === 200 && ids.length === 9, `Léa : les neuf vidéos du jour des adultes (${ids.length})`);
ok(ids.join(",") === "fvFoot00001,fvCuis00001,fvMusi00001,fvFoot00002,fvCuis00002,fvHumo00001,fvFoot00003,fvHumo00002,fvPare00001", `… dans l'ordre : ses passions et le plus regardé, mélangés (${ids.join(",")})`);
ok(f1.fil.cartes.every((c, i) => i === 0 || c.theme !== f1.fil.cartes[i - 1].theme), "… jamais deux du même thème de suite");
ok(f1.fil.cartes[0].raison.sorte === "passion" && f1.fil.cartes[2].raison.sorte === "tendance", "… « Pour toi » (sa passion), « Tendance aujourd'hui » (le plus regardé)");
ok(f1.fil.cartes.find((c) => c.id === "fvFoot00003")?.hauteur === true && !f1.fil.cartes.find((c) => c.id === "fvFoot00001")?.hauteur, "la vidéo en hauteur est dite (elle prendra tout l'écran)");
ok(f1.fil.themes.join(",") === "foot,cuisine,musique,humour,parents", `le filtre : ses passions d'abord, puis les autres thèmes du jour (${f1.fil.themes.join(",")})`);
ok(typeof f1.fil.moi?.figurine === "string" && f1.fil.moi.figurine.length > 0, "son Mini-moi (elle prendra la scène quand elle réagit)");
ok(!JSON.stringify(f1).includes(LEA.id) && !JSON.stringify(f1).includes(HUGO.id), "jamais un compte dans le fil");

// ═══ INÈS, 16 ANS ═══
const fi = await fil(INES);
const idsI = (fi.fil?.cartes ?? []).map((c) => c.id);
ok(fi.statut === 200 && idsI.join(",") === "fvJeun00001,fvJeun00002", `Inès : les vidéos des 15-17 ans, et rien d'autre (${idsI.join(",")})`);
ok((await details(INES, "fvHumo00001")).statut === 404 && (await details(LEA, "fvJeun00001")).statut === 404, "… les deux maisons ne se croisent pas (une vidéo de l'autre : 404)");

// ═══ HUGO RÉAGIT : EN TÊTE DU FIL DE LÉA ═══
const r1 = await poster(HUGO, { action: "reagir", id: "fvHumo00002", t: 3.2, cle: "rire" });
ok(r1.statut === 200 && r1.garde === true, "Hugo réagit à 0:03 (😂) : gardé pour ceux qui viendront après");
const r2 = await poster(HUGO, { action: "reagir", id: "fvHumo00002", t: 3.4, cle: "rire" });
ok(r2.statut === 429, "doucement : pas deux réactions d'un coup (429)");
await pause(800);
ok((await poster(HUGO, { action: "reagir", id: "fvHumo00002", t: 5, cle: "coeur" })).statut === 200, "… un peu après : ❤️ à 0:05");
ok((await lire(`decouvrir/fil-aime/${jour}/adultes/${qui8(HUGO.id)}.json`))?.videos?.fvHumo00002 > 0, "sa fiche du jour le garde (ce que Hugo a aimé aujourd'hui)");
const f2 = await fil(LEA);
ok(f2.fil.cartes[0].id === "fvHumo00002" && f2.fil.cartes[0].raison.sorte === "proches" && f2.fil.cartes[0].raison.prenoms.join(",") === "Hugo", "dans le fil de Léa, elle passe en tête : « Hugo a réagi »");
ok(f2.fil.cartes.filter((c) => c.id === "fvHumo00002").length === 1 && f2.fil.cartes.length === 9, "… une seule fois, rien ne se perd");
ok(((await fil(ZOE)).fil?.cartes ?? [])[0]?.raison?.sorte !== "proches", "Zoé ne connaît pas Hugo : rien en tête de son fil");

// ═══ CEUX QUI L'ONT VUE AVANT ═══
ok((await poster(ZOE, { action: "reagir", id: "fvHumo00002", t: 7.5, cle: "surprise" })).statut === 200, "Zoé réagit aussi (😱 à 0:07)");
const d1 = await details(LEA, "fvHumo00002");
const avant = d1.details?.avant ?? [];
ok(d1.statut === 200 && avant.length === 2 && avant[0].prenom === "Hugo" && avant[0].proche === true && avant[1].prenom === "Zoé" && !avant[1].proche, "les détails de la vidéo : Hugo d'abord (son proche), puis Zoé");
ok(avant[0].reactions.map((r) => `${r.t}:${r.cle}`).join(",") === "3.2:rire,5:coeur", `… les réactions de Hugo, à leur seconde (${avant[0].reactions.map((r) => `${r.t}:${r.cle}`).join(",")})`);
ok(typeof avant[0].figurine === "string" && d1.details.reagi === 2 && d1.details.miennes.length === 0 && d1.details.coms === 0, "… leur Mini-moi ; deux ont réagi ; pas encore elle, pas encore de mot");
ok(!JSON.stringify(d1).includes(HUGO.id) && !JSON.stringify(d1).includes(ZOE.id), "… jamais un compte");

// ═══ LÉA RÉAGIT ET DIT UN MOT ═══
ok((await poster(LEA, { action: "reagir", id: "fvHumo00002", t: 1, cle: "bravo" })).statut === 200, "Léa réagit (👏 à 0:01)");
const d2 = await details(LEA, "fvHumo00002");
ok(d2.details.miennes.length === 1 && d2.details.miennes[0].cle === "bravo" && d2.details.reagi === 3 && d2.details.avant.length === 2, "… sa réaction est à elle (« Toi »), trois ont réagi ; elle ne se voit pas parmi « ceux d'avant »");
ok((await poster(LEA, { action: "reagir", id: "zzzzzzzzzzz", t: 1, cle: "rire" })).statut === 404, "une vidéo hors de son fil : 404");
ok((await poster(LEA, { action: "reagir", id: "fvHumo00002", t: 1, cle: "feu" })).statut === 400, "une réaction inconnue : 400");
ok((await poster(LEA, { action: "reagir", id: "fvHumo00002", t: 999, cle: "rire" })).statut === 400, "une seconde après la fin de la vidéo : 400");
const sans = await poster(LEA, { action: "dire", id: "fvHumo00002", t: 4.5, texte: "Trop fort ce passage" });
ok(sans.statut === 400 && !sans.ecrit, "dire un mot sans avoir donné son accord : refusé");
const lien = await poster(LEA, { action: "dire", id: "fvHumo00002", t: 4.5, texte: "regarde www.ailleurs.com", accord: true });
ok(lien.statut === 400 && !lien.ecrit, "un lien : refusé (la modération des salons)");
const mot = await poster(LEA, { action: "dire", id: "fvHumo00002", t: 4.5, texte: "Trop fort ce passage", accord: true });
ok(mot.statut === 200 && mot.ecrit?.texte === "Trop fort ce passage" && mot.ecrit?.t === 4.5, "avec son accord : son mot, à 0:04");
const d3 = await details(HUGO, "fvHumo00002");
ok(d3.details.mots.some((m) => m.texte === "Trop fort ce passage" && m.t === 4.5 && m.prenom === "Léa" && m.proche === true) && d3.details.coms === 1, "Hugo voit le mot de Léa à sa seconde (sa proche), et « 💬 1 »");
const disc = await appel(HUGO, `/api/direct/discussion-video?video=fvHumo00002`);
ok(disc.statut === 200 && (disc.discussion?.ecrits ?? []).some((e) => e.texte === "Trop fort ce passage"), "… et dans la discussion de la vidéo (💬), le même mot");

// ═══ « MA FIGURINE PEUT RÉAPPARAÎTRE » COUPÉ ═══
ok((await appel(HUGO, "/api/direct/salons-ouverts", { action: "reapparaitre", oui: false })).oui === false, "Hugo coupe « Mon Mini-moi peut réapparaître dans les salons »");
const d4 = await details(LEA, "fvHumo00002");
ok(!d4.details.avant.some((a) => a.prenom === "Hugo") && d4.details.avant.some((a) => a.prenom === "Zoé"), "… il n'est plus parmi ceux d'avant (Zoé, si)");
const f3 = await fil(LEA);
ok(f3.fil.cartes[0].raison.sorte !== "proches", "… ni en tête du fil de Léa (« Hugo a réagi » est parti)");
const r3 = await poster(HUGO, { action: "reagir", id: "fvFoot00001", t: 2, cle: "rire" });
ok(r3.statut === 200 && r3.garde === false, "… et ce qu'il fait n'est plus gardé (`garde` : non)");
ok(!(await details(LEA, "fvFoot00001")).details.avant.length, "… personne d'autre ne le voit");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLe fil des vidéos par les routes : tout est bon.");
process.exit(echecs ? 1 : 0);
