// 🪧 LA PANCARTE PLANTÉE À LA SECONDE (phase 1, lot P3 — `docs/univers/suite.md`, 2.2 ; `pancarte.ts`,
// `pancarte-serveur.ts`), PAR LES ROUTES — contre le faux Supabase (jamais la vraie base).
//
// Léa plante « Il triche ! » à 1:14 sur « Le chat et le piano » : Sam, qui la regarde après, la voit à 1:14 avec le prénom
// de Léa et sa figurine (jamais son compte). Une seule par personne et par vidéo ; une insulte est refusée, trop longue
// aussi. Hugo, Zoé et Nina la signalent : elle ne passe plus chez personne. Sam efface la sienne : elle disparaît.
import sharp from "sharp";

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
const parisDu = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));

const qui = (n, prenom) => ({ id: `4f4f4f4f-0000-4000-8000-0000005f80${String(n).padStart(2, "0")}`, jeton: `jeton-pancarte-route-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
const HUGO = qui(3, "Hugo");
const ZOE = qui(4, "Zoé");
const NINA = qui(5, "Nina");
const GENS = [LEA, SAM, HUGO, ZOE, NINA];
const maintenant = new Date().toISOString();
const jour = parisDu(Date.now());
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
// (la sélection d'aujourd'hui : deux vidéos d'humour)
const v = (id, titre) => ({ id, titre, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues: 1000 });
const VID = "pAncarte001";
const CALME = "pAncarte002";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(VID, "Le chat et le piano"), v(CALME, "La chute")] : [], le: maintenant });

const appel = async (x, chemin, corps) => {
  const c = x ? `clikme_habitant=${x.jeton}` : "";
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify(corps) } : { headers: { cookie: c } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const ROUTE = "/api/direct/fil-videos";

const planter = (x, id, t, texte, accord = true) => appel(x, ROUTE, { action: "planter", id, t, texte, accord });
const pancartes = async (x, id) => (await appel(x, `${ROUTE}?video=${id}`)).details?.pancartes ?? [];

// ═══ PERSONNE N'A PLANTÉ : RIEN ═══
ok((await pancartes(SAM, VID)).length === 0, "personne n'a planté : pas de pancarte");

// ═══ LES REFUS ═══
ok((await planter(LEA, VID, 74.4, "Il triche !", false)).statut === 400, "sans l'accord : refusée");
ok((await planter(LEA, VID, 74.4, "x".repeat(29))).statut === 400, "29 signes : refusée");
const insulte = await planter(LEA, VID, 74.4, "connard");
ok(insulte.statut === 400 && insulte.refus, "une insulte : refusée");
ok((await planter(LEA, VID, 999, "Il triche !")).statut === 400, "après la fin de la vidéo : refusée");
ok((await planter(LEA, "zzzzzzzzzzz", 10, "Il triche !")).statut === 404, "une vidéo hors du fil : refusée");

// ═══ LÉA PLANTE ═══
const p1 = await planter(LEA, VID, 74.4, "  Il  triche ! ");
ok(p1.statut === 200 && p1.pancarte?.t === 74 && p1.pancarte.texte === "Il triche !" && p1.pancarte.moi, "Léa plante « Il triche ! » à 1:14");
const deux = await planter(LEA, VID, 20, "Encore moi");
ok(deux.statut === 409, "une seule par personne et par vidéo, jamais réécrite");
ok((await planter(LEA, CALME, 5, "Trop drôle")).statut === 200, "… mais une autre sur une autre vidéo");

const vues = await pancartes(SAM, VID);
console.log("  (" + JSON.stringify(vues) + ")");
ok(vues.length === 1 && vues[0].t === 74 && vues[0].prenom === "Léa" && vues[0].texte === "Il triche !" && !vues[0].moi && typeof vues[0].figurine === "string", "Sam la voit, plus tard : à 1:14, le prénom de Léa et son Mini-moi");
ok(vues[0].le > 0, "… avec quand elle l'a plantée (« Léa · à l’instant »)");
const siennes = await pancartes(LEA, VID);
ok(siennes.length === 1 && siennes[0].moi && siennes[0].prenom === "Toi", "Léa voit la sienne : « Toi »");
ok(!GENS.some((x) => JSON.stringify(vues).includes(x.id)), "… jamais un compte");

// ═══ SAM PLANTE, PUIS EFFACE ═══
ok((await planter(SAM, VID, 30, "Pas d'accord")).statut === 200, "Sam plante « Pas d'accord » à 0:30 (le désaccord reste)");
ok((await pancartes(NINA, VID)).map((x) => x.t).join() === "30,74", "Nina voit les deux, dans l'ordre de la vidéo");
ok((await appel(SAM, ROUTE, { action: "pancarte-effacer", id: VID })).statut === 200, "Sam efface la sienne");
ok((await pancartes(NINA, VID)).map((x) => x.t).join() === "74", "… elle disparaît pour tout le monde");

// ═══ SIGNALER ═══
const lea = vues[0].q;
ok((await appel(LEA, ROUTE, { action: "pancarte-signaler", id: VID, q: lea })).statut === 400, "on ne signale pas la sienne");
const s1 = await appel(HUGO, ROUTE, { action: "pancarte-signaler", id: VID, q: lea });
ok(s1.statut === 200 && !s1.cache, "Hugo la signale");
ok((await pancartes(HUGO, VID)).length === 0 && (await pancartes(SAM, VID)).length === 1, "… elle ne passe plus chez Hugo, encore chez Sam");
await appel(ZOE, ROUTE, { action: "pancarte-signaler", id: VID, q: lea });
const s3 = await appel(NINA, ROUTE, { action: "pancarte-signaler", id: VID, q: lea });
ok(s3.statut === 200 && s3.cache, "à trois personnes…");
ok((await pancartes(SAM, VID)).length === 0, "… elle ne passe plus chez personne");
const sig = await fetch(`${STOCK.replace("/object", "/object/list")}/figurines-clients`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefix: `decouvrir/signalements/${lea}` }) }).then((r) => r.json()).catch(() => []);
ok(Array.isArray(sig) && sig.length === 3, `l'administrateur voit les trois signalements (${Array.isArray(sig) ? sig.length : "?"})`);

ok(!/exemple/i.test(JSON.stringify([vues, siennes])), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s).` : "\nLa pancarte plantée à la seconde : tout est bon ✓");
process.exit(echecs ? 1 : 0);
