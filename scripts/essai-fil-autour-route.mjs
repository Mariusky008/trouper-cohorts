// 🧭 AUTOUR DES VIDÉOS (lot FV4, 29 novembre 2026 : le nouveau fil ouvert à tous ; `autourDesVideos` dans
// `fil-decouvrir-serveur.ts`, `GET /api/direct/fil-videos?autour=1` ; `docs/univers/fil-videos.md`, section 8), PAR LES
// ROUTES — contre le faux Supabase et le faux YouTube (jamais la vraie base, jamais Google).
//
// Ce que le fil « de pièce en pièce » portait, et que le nouveau fil reprend en l'ouvrant à tous. Léa ouvre son fil :
// - « Quoi de neuf ? » : l'humeur du jour de Sam (une tristesse, d'abord) et de Hugo, ses proches ; pas Zoé, qui ne lui
//   parle pas ; la sienne, pas encore dite ; sa figurine ;
// - la séance chez Hugo (« Hugo regarde sa télé ») : elle n'y est pas invitée, elle peut demander ; Hugo l'invite : sa
//   place l'attend ;
// - « On se retrouve ? » : la proposition de Zoé, pour tout le monde, où il reste de la place ; Léa prend sa place : elle
//   ne revient plus ;
// - la surprise d'une visite : « 🚪 Sam a frappé à ta porte ».
// Jamais un compte. Noé (15 ans) ne voit ni la proposition des adultes, ni la séance. Sans compte : 401. Le fil « de pièce
// en pièce » répond toujours (la roue de secours, `?fil=pieces`).
import sharp from "sharp";
import { poserPiece } from "./piece-en-hauteur.mjs";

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

const qui = (n, prenom) => ({ id: `6f6f6f6f-0000-4000-8000-0000006f60${String(n).padStart(2, "0")}`, jeton: `jeton-fil-autour-route-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
const HUGO = qui(3, "Hugo");
const ZOE = qui(4, "Zoé");
const NOE = qui(5, "Noé");
const GENS = [LEA, SAM, HUGO, ZOE, NOE];
const maintenant = new Date().toISOString();
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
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
  await json(`${x.id}/majeur.json`, x === NOE ? { age: 15, adulte: false, le: maintenant } : { age: 30, adulte: true, le: maintenant });
  await json(`${x.id}/passions.json`, { passions: ["foot", "cuisine"], poids: {}, le: maintenant });
}
// (Sam et Hugo sont ses proches, des deux côtés ; Zoé l'a ajoutée, elle non)
await json(`${LEA.id}/proches.json`, { ids: [SAM.id, HUGO.id] });
for (const x of [SAM, HUGO, ZOE]) await json(`${x.id}/proches.json`, { ids: [LEA.id] });
// (leur humeur du jour)
await json(`${SAM.id}/humeur.json`, { jour, visage: "tristesse", le: maintenant });
await json(`${HUGO.id}/humeur.json`, { jour, visage: "rire", le: maintenant });
await json(`${ZOE.id}/humeur.json`, { jour, visage: "joie", le: maintenant });
// (leurs pièces : le salon)
for (const x of [LEA, HUGO]) await json(`${x.id}/ma-piece/piece.json`, { piece: "salon" });
await poserPiece(deposer, "salon", { le: maintenant });
const nuit = await (await fetch(`${BASE}/api/cron/decouvrir-selection`)).json();
ok(nuit.faites?.length > 0, "la nuit est passée (la sélection du jour)");

const appel = async (x, chemin, corps) => {
  const c = x ? `clikme_habitant=${x.jeton}` : "";
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify(corps) } : { headers: { cookie: c } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const AUTOUR = "/api/direct/fil-videos?autour=1";
const autour = async (x) => (await appel(x, AUTOUR)).autour;
const cleDe = async (x) => (await appel(x, "/api/direct/proches")).cle;
const CLE = { Léa: await cleDe(LEA), Hugo: await cleDe(HUGO) };
const tous = [];
const garder = (r) => (tous.push(r), r);

// ═══ CE QUI SE PASSE AUTOUR DE LÉA ═══
const e = await appel(HUGO, "/api/direct/salons-ouverts", { action: "entrer-chez", chez: "moi" });
ok(e.statut === 200 && e.ouverture?.salon?.seance?.cle === CLE.Hugo, "Hugo ouvre la séance chez lui");
const dans3h = Date.now() + 3 * 3600_000;
const prop = await appel(ZOE, "/api/direct/mes-groupes", { action: "proposer", nom: "Soirée foot", theme: "foot", quand: dans3h, pour: "tous", places: 4, mot: "On regarde le match ensemble" });
ok(prop.statut === 200 && prop.proposition?.id, "Zoé propose de se retrouver, pour tout le monde");
ok((await appel(SAM, "/api/direct/visites", { action: "frapper", cle: CLE.Léa })).statut === 200, "Sam frappe à la porte de Léa");

// ═══ SANS COMPTE ═══
ok((await appel(null, AUTOUR)).statut === 401, "sans compte : 401");

// ═══ LE FIL DE LÉA, AUTOUR DES VIDÉOS ═══
const a1 = garder(await autour(LEA));
const q = a1?.quoiDeNeuf;
ok(q && q.mienne === null && q.decouvrir.length === 0 && q.proches.map((p) => p.prenom).join() === "Sam,Hugo", `« Quoi de neuf ? » : Sam d'abord (une humeur douce), puis Hugo ; pas Zoé ; la sienne pas encore dite (${q?.proches?.map((p) => p.prenom).join()})`);
ok(q.proches[0].humeur === "tristesse" && q.proches[0].doux && /^[a-f0-9]{16}$/.test(q.proches[0].cle) && Boolean(q.proches[0].figurine?.tete), "… sa tristesse, sa clé (pour lui répondre), son Mini-moi");
ok(Boolean(a1.moi?.tete), "son Mini-moi à elle (« Ton humeur »)");
const s1 = a1.seances ?? [];
ok(s1.length === 1 && s1[0].cle === CLE.Hugo && s1[0].hote === "Hugo" && s1[0].hoteLa && s1[0].presents.map((p) => p.prenom).join() === "Hugo" && !s1[0].invite && !s1[0].demande, `la séance chez Hugo : « Hugo regarde sa télé », elle peut demander à le rejoindre (${JSON.stringify(s1.map((x) => x.hote))})`);
ok(a1.rdv?.id === prop.proposition.id && a1.rdv.de === "Zoé" && a1.rdv.nom === "Soirée foot" && a1.rdv.mot === "On regarde le match ensemble" && a1.rdv.confirmes.length === 1 && a1.rdv.places === 4 && !a1.rdv.jY, "« On se retrouve ? » : la soirée foot de Zoé, une place prise sur quatre");
ok(a1.surprise?.genre === "toc" && a1.surprise.prenom === "Sam", `la surprise d'une visite : « 🚪 Sam a frappé à ta porte » (${JSON.stringify(a1.surprise)})`);
ok(!GENS.some((x) => JSON.stringify(a1).includes(x.id)), "jamais un compte");
ok(Array.isArray(a1.reactions) && a1.reactions.length === 0, "☀️ personne n'a encore réagi aujourd'hui : pas de réactions du moment");

// ═══ ☀️ « QUOI DE NEUF ? » : LES RÉACTIONS DU MOMENT (30 novembre 2026) ═══
const filLea = (await appel(LEA, "/api/direct/fil-videos")).fil;
const [V1, V2] = (filLea?.cartes ?? []).map((c) => c.id);
ok(Boolean(V1 && V2), "(deux vidéos du fil)");
// (30 novembre 2026, le propriétaire : « quand il n'y a aucune réaction de quiconque, laisse ma carte avec ma dernière
// réaction ») Léa réagit la première : personne d'autre — sa carte à elle
ok((await appel(LEA, "/api/direct/fil-videos", { action: "reagir", id: V1, t: 3, cle: "coeur" })).statut === 200, "(Léa réagit, à 0:03 de la première)");
const r0 = garder(await autour(LEA)).reactions ?? [];
ok(r0.length === 1 && r0[0].moi === true && r0[0].prenom === "Toi" && r0[0].video.id === V1 && r0[0].t === 3 && r0[0].cle === "coeur" && Boolean(r0[0].figurine || r0[0].vivante), `☀️ personne d'autre n'a réagi : sa dernière réaction reste là, la sienne (${JSON.stringify(r0.map((x) => ({ prenom: x.prenom, moi: x.moi, t: x.t, cle: x.cle })))})`);
ok((await appel(ZOE, "/api/direct/fil-videos", { action: "reagir", id: V1, t: 20, cle: "rire" })).statut === 200, "(Zoé rit à 0:20 de la première)");
ok((await appel(SAM, "/api/direct/fil-videos", { action: "reagir", id: V2, t: 7, cle: "surprise" })).statut === 200, "(Sam, le choc à 0:07 de la deuxième)");
const r1 = garder(await autour(LEA)).reactions ?? [];
ok(r1.map((x) => x.prenom).join() === "Sam,Zoé" && !r1.some((x) => x.moi), `ses proches d'abord (Sam), puis les autres de sa maison (Zoé) ; plus la sienne (${r1.map((x) => x.prenom).join()})`);
ok(r1[0].video.id === V2 && r1[0].t === 7 && r1[0].cle === "surprise" && r1[0].proche === true && typeof r1[0].video.titre === "string" && r1[0].video.titre.length > 0, `Sam : la vidéo, sa seconde, son émotion (« ${r1[0].video.titre} », ${r1[0].t} s, ${r1[0].cle})`);
ok(r1[1].video.id === V1 && r1[1].t === 20 && r1[1].cle === "rire" && r1[1].proche === false, "Zoé : pas une proche");
ok(r1.every((x) => x.figurine || x.vivante) && !GENS.some((x) => JSON.stringify(r1).includes(x.id)), "leur Mini-moi ; jamais un compte");
ok(((await autour(NOE))?.reactions ?? []).length === 0, "Noé (15-17 ans) : ni Sam ni Zoé (une maison chacun)");
ok((await appel(ZOE, "/api/direct/salons-ouverts", { action: "reapparaitre", oui: false })).statut === 200, "(Zoé coupe « Mon Mini-moi peut réapparaître dans les salons »)");
ok(((await autour(LEA))?.reactions ?? []).map((x) => x.prenom).join() === "Sam", "… elle n'est plus dans les réactions du moment");
ok((await appel(ZOE, "/api/direct/salons-ouverts", { action: "reapparaitre", oui: true })).statut === 200, "(elle la rallume)");
const hum = await appel(LEA, "/api/direct/fil-videos?humeurs=1");
ok(hum.statut === 200 && hum.humeurs.quoiDeNeuf.proches.map((p) => p.prenom).join() === "Sam,Hugo" && Boolean(hum.humeurs.moi?.tete), "🙂 les humeurs du jour, pour « Ma maison » : Sam, Hugo, et son Mini-moi (« Ton humeur »)");

// ═══ HUGO L'INVITE ═══
ok((await appel(HUGO, "/api/direct/salons-ouverts", { action: "inviter", cles: [CLE.Léa] })).statut === 200, "Hugo invite Léa devant sa télé");
const a2 = garder(await autour(LEA));
ok(a2.seances?.[0]?.invite === true, "… sur la carte de la séance : sa place l'attend");

// ═══ LÉA PREND SA PLACE ═══
const c = await appel(LEA, "/api/direct/mes-groupes", { action: "confirmer", id: prop.proposition.id });
ok(c.statut === 200 && c.proposition?.jY === true && c.proposition.confirmes.length === 2, "Léa confirme sa place (ce que fait « Je confirme ma place » sur la carte)");
const a3 = garder(await autour(LEA));
ok(a3.rdv === null, "… le rendez-vous ne lui est plus proposé : elle y a sa place (il est dans Mes groupes)");

// ═══ NOÉ (15 ANS) ═══
const aNoe = garder(await autour(NOE));
ok(aNoe && aNoe.rdv === null && aNoe.seances.length === 0 && aNoe.quoiDeNeuf.proches.length === 0, "Noé : ni la proposition des adultes, ni la séance, ni leurs humeurs");

// ═══ LA ROUE DE SECOURS ═══
const ancien = await appel(LEA, "/api/direct/fil-decouvrir");
ok(ancien.statut === 200 && Array.isArray(ancien.fil?.pieces) && ancien.fil.quoiDeNeuf?.proches?.length === 2, "le fil « de pièce en pièce » répond toujours (`?fil=pieces`)");

// (cet essai ne laisse rien d'ouvert aux suivants : la proposition est annulée, la séance fermée)
await appel(ZOE, "/api/direct/mes-groupes", { action: "retirer", id: prop.proposition.id });
await appel(HUGO, "/api/direct/salons-ouverts", { action: "sortir", salon: e.ouverture?.salon?.id });

ok(!/exemple/i.test(JSON.stringify(tous)), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s)` : "\nautour des vidéos : tout est bon ✓");
process.exit(echecs ? 1 : 0);
