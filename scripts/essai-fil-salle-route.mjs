// 🛋️ LA SALLE D'UNE VIDÉO, EN DIRECT, PAR LES ROUTES (lot FV2 ; `fil-videos-serveur.ts`, `app/api/direct/fil-videos` ;
// `docs/univers/fil-videos.md`). Il tourne contre le faux Supabase, jamais contre la vraie base.
//
// La règle du propriétaire : on entre dans la salle en la dépliant, en réagissant ou en disant un mot ; ceux qui
// regardent sans entrer sont comptés, jamais nommés. Léa, Hugo (son proche), Zoé et Sam regardent la même vidéo :
// - Hugo regarde : « 1 la regarde », sans nom ; il entre : nommé, sa figurine, en tête (son proche) ;
// - Zoé réagit, puis dit un mot : elle est dans la salle, et Léa reçoit sa réaction et son mot (depuis la dernière
//   fois, pas les siens, jamais un compte) ;
// - Sam regarde sans entrer : compté ; Hugo s'en va : plus là ;
// - « ne plus voir » Zoé : ni nommée, ni ce qu'elle dit ; exclue des salles (des signalements) : elle ne peut plus entrer ;
// - Inès (16 ans) : pas la salle des adultes ; sans figurine : 401.
import { createHash } from "node:crypto";
import sharp from "sharp";

const F = "http://127.0.0.1:54321/rest/v1";
const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const qui8 = (h) => createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f2f2f2f2-0000-4000-8000-0000000fs0${n}`, jeton: `jeton-fil-salle-route-0${n}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
const ZOE = qui(3, "Zoé");
const SAM = qui(4, "Sam");
const INES = qui(5, "Inès");
const maintenant = new Date().toISOString();
await semer("human_habitants", [LEA, HUGO, ZOE, SAM, INES].map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of [LEA, HUGO, ZOE, SAM, INES]) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, x === INES ? { age: 16, adulte: false, le: maintenant } : { age: 30, adulte: true, le: maintenant });
}
await json(`${LEA.id}/proches.json`, { ids: [HUGO.id] });
await json(`${HUGO.id}/proches.json`, { ids: [LEA.id] });
const V = "fsHumo00001";
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"]) {
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(V, 5000), v("fsHumo00002", 4000)] : [], le: maintenant });
  if (t !== "parents") await json(`decouvrir/selection/${jour}/${t}-jeunes.json`, { jour, theme: t, jeunes: true, videos: t === "humour" ? [v("fsJeun00001", 10)] : [], le: maintenant });
}

const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const c = x ? `clikme_habitant=${x.jeton}` : "";
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify(corps) } : { headers: { cookie: c } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const poster = (x, corps) => appel(x, ROUTE, corps);
const salle = (x, depuis = 0) => appel(x, `${ROUTE}?salle=${V}&depuis=${depuis}`);

// ═══ QUI PEUT LA VOIR ═══
ok((await appel(null, `${ROUTE}?salle=${V}`)).statut === 401, "sans Mini-moi : 401");
ok((await poster(INES, { action: "regarder", id: V })).statut === 404, "Inès (16 ans) : pas la salle d'une vidéo des adultes (404)");

// ═══ ELLE REGARDE ; HUGO REGARDE, PUIS ENTRE ═══
const l0 = await poster(LEA, { action: "regarder", id: V });
ok(l0.statut === 200 && l0.salle?.dedans.length === 0 && l0.salle.regardent === 0 && l0.salle.moi === false, "Léa regarde : personne d'autre, et elle n'est pas dans la salle (regarder n'est pas entrer)");
await poster(HUGO, { action: "regarder", id: V });
const l1 = (await salle(LEA)).salle;
ok(l1.regardent === 1 && l1.dedans.length === 0, "Hugo regarde sans entrer : « 1 la regarde », jamais son nom");
const h1 = await poster(HUGO, { action: "entrer", id: V });
ok(h1.statut === 200 && h1.salle.moi === true && !h1.salle.dedans.some((x) => x.prenom === "Hugo"), "Hugo entre (il a déplié la salle) : il y est, et ne se voit pas parmi les autres");
const l2 = (await salle(LEA)).salle;
ok(l2.dedans.length === 1 && l2.dedans[0].prenom === "Hugo" && l2.dedans[0].proche === true && typeof l2.dedans[0].figurine === "string" && l2.regardent === 0, "chez Léa : Hugo est dans la salle, nommé, avec son Mini-moi, son proche ; plus compté parmi ceux qui regardent");
let depuis = l2.maintenant;

// ═══ ZOÉ RÉAGIT, PUIS DIT UN MOT : ELLE EST DANS LA SALLE, LÉA LE REÇOIT ═══
await poster(ZOE, { action: "regarder", id: V });
ok((await poster(ZOE, { action: "reagir", id: V, t: 4, cle: "surprise" })).statut === 200, "Zoé réagit (😱)");
ok((await poster(ZOE, { action: "dire", id: V, t: 5, texte: "Je ne m’y attendais pas", accord: true })).statut === 200, "… puis dit un mot");
const l3 = (await salle(LEA, depuis)).salle;
ok(l3.dedans.map((x) => x.prenom).join(",") === "Hugo,Zoé", `réagir et dire un mot, c'est entrer : Hugo (son proche) d'abord, puis Zoé (${l3.dedans.map((x) => x.prenom).join(",")})`);
const ev = l3.evenements;
ok(ev.length === 2 && ev[0].sorte === "reaction" && ev[0].reaction === "surprise" && ev[0].prenom === "Zoé" && ev[1].sorte === "mot" && ev[1].texte === "Je ne m’y attendais pas", "Léa reçoit ce qui vient de se passer : la réaction de Zoé, puis son mot");
ok(ev[0].t === 4, `🛋️ (lot L1) sa réaction dit à quelle seconde de la vidéo (${ev[0].t}) : « au même moment », « ça divise »`);
ok(ev[1].t === 5, `🗂️ (la partie 1 du 1er décembre) son mot aussi (${ev[1].t}) : « ⏪ » dans la salle`);
ok(!JSON.stringify(l3).includes(ZOE.id) && !JSON.stringify(l3).includes(HUGO.id) && !JSON.stringify(l3).includes(LEA.id), "… jamais un compte");
depuis = l3.maintenant;
ok((await salle(LEA, depuis)).salle.evenements.length === 0, "redemandé ensuite : rien de neuf (seulement ce qui arrive après)");
ok((await poster(LEA, { action: "reagir", id: V, t: 6, cle: "rire" })).statut === 200, "Léa réagit à son tour");
ok((await salle(LEA, depuis)).salle.evenements.length === 0 && (await salle(LEA)).salle.moi === true, "… elle ne reçoit pas sa propre réaction, et la voilà dans la salle");
const z = (await salle(ZOE, depuis)).salle;
ok(z.evenements.some((e) => e.prenom === "Léa" && e.reaction === "rire") && z.dedans.some((x) => x.prenom === "Léa"), "Zoé, elle, la voit réagir, et la voit dans la salle");
// (🗂️ la partie 1 du 1er décembre, la cartouche du moment : une pancarte plantée arrive dans la salle, avec sa seconde)
const avantPancarte = (await salle(LEA)).salle.maintenant;
const plantee = await poster(ZOE, { action: "planter", id: V, t: 7, texte: "Incroyable", accord: true });
ok(plantee.statut === 200, `Zoé plante sa pancarte à 0:07 (${plantee.statut})`);
const zp = (await salle(LEA, avantPancarte)).salle.evenements.find((e) => e.sorte === "pancarte");
ok(zp?.texte === "Incroyable" && zp?.t === 7 && zp?.prenom === "Zoé", "🗂️ … Léa la reçoit dans la salle, avec sa seconde");

// ═══ SAM REGARDE SANS ENTRER ; HUGO S'EN VA ═══
await poster(SAM, { action: "regarder", id: V });
const l4 = (await salle(LEA)).salle;
ok(l4.regardent === 1 && !l4.dedans.some((x) => x.prenom === "Sam"), "Sam regarde sans entrer : compté (1), jamais nommé");
ok((await poster(HUGO, { action: "sortir", id: V })).statut === 200, "Hugo glisse à une autre vidéo : il sort");
const l5 = (await salle(LEA)).salle;
ok(!l5.dedans.some((x) => x.prenom === "Hugo") && l5.regardent === 1, "… chez Léa, il n'est plus là, ni compté");
await poster(LEA, { action: "regarder", id: V });
ok((await salle(LEA)).salle.moi === true, "Léa redit qu'elle regarde : elle reste dans la salle (on ne sort qu'en partant)");
// (🔁 30 novembre 2026, le soir, le propriétaire : « je suis seul, l'autre n'apparaît pas » et « Entre dans la salle pour
// jouer » alors qu'il y était — un battement perdu, et le serveur le sortait pour de bon. Son téléphone dit maintenant
// qu'il y est : il y est remis)
// (🛋️ lot S5 : sa présence est une ligne de `clik_salle_presence`, plus un fichier)
const lieuSalle = `decouvrir/fil-salles/adultes/${V}`;
const perdre = () => fetch(`${F}/clik_salle_presence?lieu=eq.${encodeURIComponent(lieuSalle)}&q=eq.${qui8(LEA.id)}`, { method: "DELETE" });
await perdre();
ok((await salle(HUGO)).salle.dedans.every((x) => x.prenom !== "Léa"), "(le serveur a perdu Léa : chez Hugo, elle n'est plus là)");
const jPerdu = await poster(LEA, { action: "jeu", id: V, sorte: "accord", texte: "On est d’accord ?" });
ok(jPerdu.statut === 409 && /Entre dans la salle/.test(jPerdu.error ?? ""), `… pour jouer, il faut y être (${jPerdu.statut})`);
await poster(LEA, { action: "regarder", id: V });
ok((await salle(HUGO)).salle.dedans.every((x) => x.prenom !== "Léa"), "son battement sans rien dire (« je regarde ») ne la remet pas dans la salle");
const r7 = await poster(LEA, { action: "regarder", id: V, dedans: true });
ok(r7.statut === 200 && r7.salle?.moi === true, "son battement qui dit « j'y suis » : elle est remise dans la salle");
ok((await salle(HUGO)).salle.dedans.some((x) => x.prenom === "Léa"), "… et Hugo la voit de nouveau");
ok((await poster(LEA, { action: "jeu", id: V, sorte: "accord", texte: "On est d’accord ?" })).statut === 200, "… et elle peut jouer");

// ═══ « NE PLUS VOIR » ; EXCLUE DES SALLES ═══
ok((await appel(LEA, "/api/direct/salons-ouverts", { action: "ne-plus-voir", q: qui8(ZOE.id) })).statut === 200, "Léa ne veut plus voir Zoé");
const d6 = (await salle(LEA, depuis)).salle;
await pause(3200);
const encore = await poster(ZOE, { action: "dire", id: V, t: 9, texte: "Encore moi", accord: true });
ok(encore.statut === 200, "(Zoé dit encore un mot, trois secondes après)");
const l6 = (await salle(LEA, d6.maintenant)).salle;
ok(!l6.dedans.some((x) => x.prenom === "Zoé") && !l6.evenements.some((e) => e.prenom === "Zoé"), "… Zoé n'est plus nommée chez elle, et ce qu'elle dit n'y arrive plus");
await json(`decouvrir/exclus/${qui8(SAM.id)}.json`, { jusqua: Date.now() + 3600_000 });
const sam = await poster(SAM, { action: "entrer", id: V });
ok(sam.statut === 403 && /plus entrer/.test(sam.error ?? ""), `Sam, exclu des salles (des signalements) : il ne peut plus entrer (${sam.statut})`);
ok((await poster(SAM, { action: "regarder", id: V })).statut === 200, "… mais il peut toujours regarder");
ok((await poster(LEA, { action: "entrer", id: "zzzzzzzzzzz" })).statut === 404, "une vidéo hors de son fil : 404");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLa salle d'une vidéo, par les routes : tout est bon.");
process.exit(echecs ? 1 : 0);
