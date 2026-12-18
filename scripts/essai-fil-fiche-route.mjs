// 🪪 LA FICHE D'UNE FIGURINE DE LA SALLE, PAR LES ROUTES (lot FV7 ; `fil-videos-serveur.ts`, `app/api/direct/fil-videos` ;
// `docs/univers/fil-videos.md`, section 11). Il tourne contre le faux Supabase, jamais contre la vraie base.
//
// Le propriétaire, le 29 novembre 2026 : « quand je clique sur une figurine, je ne vois pas toutes les options (voir sa
// maison, ses passions…) ». Léa, Hugo (son proche), Zoé et Sam (qui a vu la vidéo ce matin) :
// - la fiche de Hugo, là maintenant : ses passions, sa maison (ouverte à tous), son bonjour, « c'est ton proche » et la
//   clé de leur conversation ; celle de Zoé : ni maison (fermée), ni proche ; celle de Sam : il l'a vue plus tôt ;
// - personne d'autre : ni quelqu'un qui n'est pas dans la salle, ni elle-même, ni quelqu'un qu'elle ne veut plus voir ;
// - 👋 vers Zoé (là maintenant) : Zoé et Hugo le voient, Léa est entrée ; vers Sam (plus tard) : non ; doucement ;
// - « 👯 Ajouter en proche » Zoé : la demande part ; Zoé fait de même : les voilà proches ;
// - 🚩 trois personnes signalent Sam en une heure : il ne peut plus entrer ; 🙈 ne plus voir Zoé : plus de fiche.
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
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f7f7f7f7-0000-4000-8000-0000000ff70${n}`, jeton: `jeton-fil-fiche-route-0${n}`, prenom });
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
// (Hugo : ses passions, sa maison ouverte à tous, son bonjour ; Zoé : sa maison fermée)
await json(`${HUGO.id}/passions.json`, { passions: ["animaux", "foot"], poids: {}, le: maintenant });
await json(`${HUGO.id}/ma-piece/visibilite.json`, { v: "tous" });
await deposer(`${HUGO.id}/bonjour/1700000000000.webm`, Buffer.from("faux son"), "audio/webm");
await json(`${HUGO.id}/bonjour.json`, { chemin: `${HUGO.id}/bonjour/1700000000000.webm`, type: "audio/webm", duree: 2.4, le: 1700000000000 });
await json(`${ZOE.id}/ma-piece/visibilite.json`, { v: "proches" });
const V = "f7Humo00001";
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"]) {
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(V, 5000)] : [], le: maintenant });
}
// (Sam l'a vue ce matin : sa réaction à sa seconde, dans la mémoire des salons)
await json(`decouvrir/salons-vus/adultes/${V}/${qui8(SAM.id)}.json`, { h: SAM.id, prenom: "Sam", vu: Date.now() - 3 * 3600_000, reactions: [{ t: 12, sorte: "rire", le: Date.now() - 3 * 3600_000 }] });

const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const c = x ? `clikme_habitant=${x.jeton}` : "";
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify(corps) } : { headers: { cookie: c } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const poster = (x, corps) => appel(x, ROUTE, corps);
const fiche = (x, de) => appel(x, `${ROUTE}?fiche=${qui8(de.id)}&id=${V}`);
const salle = (x, depuis = 0) => appel(x, `${ROUTE}?salle=${V}&depuis=${depuis}`);

// ═══ ILS ENTRENT ═══
for (const x of [LEA, HUGO, ZOE]) await poster(x, { action: "entrer", id: V });

// ═══ LES FICHES ═══
ok((await appel(null, `${ROUTE}?fiche=${qui8(HUGO.id)}&id=${V}`)).statut === 401, "sans Mini-moi : 401");
const fh = await fiche(LEA, HUGO);
ok(fh.statut === 200 && fh.fiche?.prenom === "Hugo" && fh.fiche.la === true && typeof fh.fiche.figurine === "string", `la fiche de Hugo : son prénom, son Mini-moi, là maintenant (${fh.statut})`);
ok(JSON.stringify(fh.fiche?.passions) === JSON.stringify(["animaux", "foot"]), `… ses passions (${JSON.stringify(fh.fiche?.passions)})`);
ok(/^[a-f0-9]{8,}$/i.test(fh.fiche?.maison ?? "") || (fh.fiche?.maison ?? "").length > 4, `… sa maison, ouverte à tous (${fh.fiche?.maison})`);
ok(/^\/api\/direct\/bonjour\//.test(fh.fiche?.bonjour ?? ""), `… son bonjour (${fh.fiche?.bonjour})`);
ok(fh.fiche?.proche === true && (fh.fiche?.ecrire ?? "").length > 4, "… « c'est ton proche », et la clé de leur conversation (« 💬 Lui écrire »)");
ok(!("h" in (fh.fiche ?? {})) && !JSON.stringify(fh).includes(HUGO.id), "… jamais son compte");
const fz = await fiche(LEA, ZOE);
ok(fz.statut === 200 && fz.fiche?.prenom === "Zoé" && !fz.fiche.maison && !fz.fiche.proche && !fz.fiche.ecrire && !fz.fiche.passions, "la fiche de Zoé : ni maison (fermée), ni proche, ni passions");
const fs = await fiche(LEA, SAM);
ok(fs.statut === 200 && fs.fiche?.la === false && Number(fs.fiche.vu) > 0 && fs.fiche.prenom === "Sam", "la fiche de Sam : il l'a vue plus tôt (pas là maintenant)");
ok((await fiche(LEA, PAUL)).statut === 404, "Paul n'est pas dans la salle : pas de fiche (404)");
ok((await fiche(LEA, LEA)).statut === 400, "sa propre fiche : non (400)");
ok((await appel(LEA, `${ROUTE}?fiche=${qui8(HUGO.id)}&id=xxxxxxxxxxx`)).statut === 404, "une vidéo hors du fil : 404");

// ═══ 👋 LES GESTES ═══
const depuisZ = (await salle(ZOE)).salle.maintenant;
const depuisH = (await salle(HUGO)).salle.maintenant;
await pause(20);
const g = await poster(LEA, { action: "geste", id: V, a: qui8(ZOE.id), cle: "coucou" });
ok(g.statut === 200 && g.ok, `👋 Léa fait coucou à Zoé (${g.statut} ${g.error ?? ""})`);
const ez = (await salle(ZOE, depuisZ)).salle.evenements.find((e) => e.sorte === "geste");
ok(ez?.geste === "coucou" && ez.prenom === "Léa" && ez.aMoi === true, `… Zoé le reçoit : pour elle (${JSON.stringify(ez)})`);
const eh = (await salle(HUGO, depuisH)).salle.evenements.find((e) => e.sorte === "geste");
ok(eh?.aPrenom === "Zoé" && !eh.aMoi && eh.a === qui8(ZOE.id), "… Hugo le voit passer : de Léa, vers Zoé");
ok((await poster(LEA, { action: "geste", id: V, a: qui8(ZOE.id), cle: "bravo" })).statut === 429, "un deuxième tout de suite : doucement (429)");
await pause(800);
// (👋 4 décembre 2026 : vers quelqu'un qui n'est plus là, le geste part en notification — une fois par vidéo)
const versSam = await poster(LEA, { action: "geste", id: V, a: qui8(SAM.id), cle: "coucou" });
ok(versSam.statut === 200 && versSam.plusTard === true, "vers Sam, qui l'a vue plus tôt : il le recevra en notification (plusTard)");
ok((await poster(LEA, { action: "geste", id: V, a: qui8(SAM.id), cle: "rire" })).statut === 429, "… une fois par vidéo : le deuxième est refusé (429)");
ok(!(await salle(HUGO, depuisH)).salle.evenements.some((e) => e.sorte === "geste" && e.a === qui8(SAM.id)), "… et rien ne passe dans la salle");
ok((await poster(LEA, { action: "geste", id: V, a: qui8(ZOE.id), cle: "bisou" })).statut === 400, "un geste inconnu : 400");
await poster(TOM, { action: "regarder", id: V });
const gt = await poster(TOM, { action: "geste", id: V, a: qui8(ZOE.id), cle: "bravo" });
ok(gt.statut === 200 && (await salle(LEA)).salle.dedans.some((x) => x.prenom === "Tom"), "Tom regardait sans entrer ; son 👏 le fait entrer dans la salle");

// ═══ 👯 AJOUTER EN PROCHE ═══
const p1 = await poster(LEA, { action: "proche", id: V, q: qui8(ZOE.id) });
ok(p1.statut === 200 && p1.envoyee === true, `« 👯 Ajouter en proche » Zoé : la demande part (${JSON.stringify(p1)})`);
const demande = await lire(`decouvrir/demandes/${ZOE.id}/${qui8(LEA.id)}.json`);
ok(demande.salon === "le fil des vidéos" && demande.prenom === "Léa", `… « Léa (le fil des vidéos) veut t'ajouter en proche » (${demande.salon})`);
const p2 = await poster(ZOE, { action: "proche", id: V, q: qui8(LEA.id) });
ok(p2.statut === 200 && p2.proches === true, "Zoé fait de même : les voilà proches");
const fz2 = await fiche(LEA, ZOE);
ok(fz2.fiche?.proche === true && (fz2.fiche?.ecrire ?? "").length > 4, "… sa fiche le dit, et « 💬 Lui écrire » apparaît");

// ═══ 🚩 SIGNALER, 🙈 NE PLUS VOIR ═══
await poster(SAM, { action: "entrer", id: V });
await poster(PAUL, { action: "entrer", id: V });
await poster(INES, { action: "entrer", id: V });
for (const x of [LEA, HUGO, PAUL]) {
  const r = await poster(x, { action: "signaler", id: V, q: qui8(SAM.id), motif: "Des insultes ou des moqueries" });
  ok(r.statut === 200, `${x.prenom} signale Sam (${r.statut}${r.exclu ? ", exclu" : ""})`);
}
ok((await poster(SAM, { action: "entrer", id: V })).statut === 403, "trois personnes en une heure : Sam ne peut plus entrer dans les salles (403)");
const c = await poster(LEA, { action: "ne-plus-voir", q: qui8(ZOE.id) });
ok(c.statut === 200 && (c.caches ?? []).includes(qui8(ZOE.id)), "🙈 Léa ne veut plus voir Zoé");
ok((await fiche(LEA, ZOE)).statut === 404 && !(await salle(LEA)).salle.dedans.some((x) => x.prenom === "Zoé"), "… plus de fiche, et plus dans sa salle");

console.log(echecs ? `\n${echecs} échec(s)` : "\nLa fiche de la salle : tout est bon");
process.exit(echecs ? 1 : 0);
