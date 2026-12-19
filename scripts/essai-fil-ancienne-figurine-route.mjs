// 🪑 UNE FIGURINE D'AVANT LE NOUVEAU STYLE, DANS LA SALLE DU FIL (`ma-maison-serveur.ts` : `figurineDesSalles` ;
// `fil-videos-serveur.ts` ; `docs/univers/fil-videos.md`, section 18), PAR LES ROUTES — contre le faux Supabase.
//
// Le propriétaire, le 30 novembre 2026 : « ma figurine sur le salon n'apparaît pas, ni les réactions » (un « T » à sa place)
// et « je ne vois pas mon ami » (un autre compte, qui venait de réagir). Ces comptes n'avaient pas encore leur figurine
// assise du nouveau style : le fil mettait leur initiale, et les autres ne les voyaient pas du tout. Maintenant, leur image
// de « Ma collection » prend la place :
// - Max (une figurine d'avant) : son fil a sa figurine ; dans la salle, il est là avec elle ; ceux qui viennent après le
//   voient à la seconde de sa réaction ; sa fiche s'ouvre ;
// - Noa, sans aucune figurine encore : toujours son initiale (rien à montrer) ;
// - 📸 Max crée un moment : il se fait (« Il faut d'abord ta figurine », plus pour lui) ; Noa : toujours 404.
const F = "http://127.0.0.1:54321/rest/v1";
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
const STOCK = `${F.replace("/rest/v1", "")}/storage/v1/object`;
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `4a4a4a4a-0000-4000-8000-0000004a95${String(n).padStart(2, "0")}`, jeton: `jeton-fil-ancienne-figurine-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const MAX = qui(2, "Max");
const NOA = qui(3, "Noa");
const GENS = [LEA, MAX, NOA];
const maintenant = new Date().toISOString();
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
// (Léa : le nouveau style — sa figurine assise ; Max : sa figurine d'avant, à la racine de son dossier, sans fiche du
// nouveau style ; Noa : rien encore)
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
await semer("clik_ma_figurine", [
  { habitant_id: LEA.id, prenom: "Léa", photo: `${LEA.id}/photo.jpg`, accord_le: maintenant, neutre: `${LEA.id}/perso/v1/assise.png`, parle: `${LEA.id}/perso/v1/assise.png`, prete_le: maintenant },
  { habitant_id: MAX.id, prenom: "Max", photo: `${MAX.id}/photo.jpg`, accord_le: maintenant, neutre: `${MAX.id}/neutre-ancien.png`, parle: `${MAX.id}/parle-ancien.png`, prete_le: maintenant },
]);
await deposer(`${LEA.id}/perso/v1/assise.png`, PNG, "image/png");
const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${LEA.id}/perso/v1/assise.png` } }, historique: [] };
await json(`${LEA.id}/perso/v1/fiche.json`, fiche);
await json(`${LEA.id}/perso/fiche.json`, fiche);
await deposer(`${MAX.id}/neutre-ancien.png`, PNG, "image/png");
await deposer(`${MAX.id}/parle-ancien.png`, PNG, "image/png");
for (const x of GENS) await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
const V = "faAnci00001";
const v = (id) => ({ id, titre: `Vidéo d’essai ${id}`, chaine: "La chaîne d’essai", duree: 120, publiee: maintenant, vues: 1000 });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"]) {
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(V)] : [], le: maintenant });
}

const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};

// ═══ SON FIL : SA FIGURINE (PLUS SON INITIALE) ═══
const fMax = await appel(MAX, ROUTE);
ok(fMax.statut === 200 && typeof fMax.fil?.moi?.figurine === "string" && fMax.fil.moi.figurine.length > 10, `Max, un Mini-moi d'avant le nouveau style : son fil a son Mini-moi (« Ma collection »), plus un « T » (${String(fMax.fil?.moi?.figurine).slice(0, 40)}…)`);
const fNoa = await appel(NOA, ROUTE);
ok(fNoa.statut === 200 && fNoa.fil?.moi?.figurine === null, "Noa, sans Mini-moi encore : rien à montrer (son initiale)");
ok(typeof (await appel(LEA, ROUTE)).fil?.moi?.figurine === "string", "Léa, le nouveau style : son Mini-moi assise, comme avant");

// ═══ DANS LA SALLE : LES AUTRES LE VOIENT ═══
ok((await appel(MAX, ROUTE, { action: "entrer", id: V })).statut === 200, "(Max entre dans la salle)");
ok((await appel(MAX, ROUTE, { action: "reagir", id: V, t: 12, cle: "rire" })).statut === 200, "(il rit à 0:12)");
const sL = await appel(LEA, `${ROUTE}?salle=${V}`);
const maxDedans = (sL.salle?.dedans ?? []).find((x) => x.prenom === "Max");
ok(Boolean(maxDedans) && typeof maxDedans.figurine === "string" && maxDedans.figurine.length > 10, `Léa entre : Max est là, avec son Mini-moi (${JSON.stringify(maxDedans && { ...maxDedans, figurine: "…" })})`);
ok((await appel(MAX, ROUTE, { action: "sortir", id: V })).statut === 200, "(Max s'en va)");
const dL = await appel(LEA, `${ROUTE}?video=${V}`);
const maxAvant = (dL.details?.avant ?? []).find((a) => a.prenom === "Max");
ok(Boolean(maxAvant?.figurine) && maxAvant.reactions.some((r) => r.t === 12 && r.cle === "rire"), "… plus tard, elle le voit encore : à la seconde de sa réaction (0:12), avec son Mini-moi");
const fiMax = await appel(LEA, `${ROUTE}?fiche=${maxAvant?.cle}&id=${V}`);
ok(fiMax.statut === 200 && fiMax.fiche?.prenom === "Max" && fiMax.fiche.la === false, `… et sa fiche s'ouvre (${fiMax.statut})`);
// (🎭 30 novembre 2026, le soir : la figurine vivante de quelqu'un de la salle — sa tête prend l'émotion quand il réagit ;
// une figurine d'avant n'en a pas : son image, telle quelle ; quelqu'un qu'on ne voit pas dans la salle : rien)
const viMax = await appel(LEA, `${ROUTE}?vivante=${maxAvant?.cle}&id=${V}`);
ok(viMax.statut === 200 && viMax.vivante === null, `🎭 son Mini-moi vivante : pas pour un Mini-moi d'avant (son image, telle quelle) (${viMax.statut})`);
ok((await appel(LEA, `${ROUTE}?vivante=zzzzzzzz&id=${V}`)).statut === 404, "… quelqu'un qu'elle ne voit pas dans la salle : 404");

// ═══ 📸 « IL FAUT D'ABORD TA FIGURINE » : PLUS POUR LUI ═══
// (le propriétaire : « quand je veux créer un moment : Il faut d'abord ta figurine » — sa figurine du jour ne se faisait
// pas : sa figurine des salles prend le relais)
const mo = await appel(MAX, "/api/direct/moment", { video: V, titre: "Vidéo d’essai", t: 12, e: "rire" });
ok(mo.statut === 200 && /^[a-z0-9]{10}$/.test(mo.moment?.id ?? ""), `Max crée son moment : il se fait (${mo.statut} ${mo.error ?? ""})`);
const im = mo.image ? await fetch(`${BASE}${mo.image}`) : null;
ok(im?.status === 200 && /image\/jpeg/.test(im.headers.get("content-type") ?? ""), "… son image est là");
ok((await appel(NOA, "/api/direct/moment", { video: V, titre: "Vidéo d’essai", t: 12, e: "rire" })).statut === 404, "Noa, sans Mini-moi : « Il faut d'abord ton Mini-moi » (404)");

console.log(echecs ? `\n${echecs} échec(s)` : "\nUne figurine d'avant le nouveau style, dans la salle et dans un moment : tout est bon ✓");
process.exit(echecs ? 1 : 0);
