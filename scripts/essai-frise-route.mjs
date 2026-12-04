// ⚡ LA FRISE DES MOMENTS (phase 1, lot P2 — `docs/univers/suite.md`, 2.1 ; `frise.ts`, `frise-serveur.ts`), PAR LES
// ROUTES — contre le faux Supabase (jamais la vraie base).
//
// Sur « Le chat et le piano », Léa et Sam rient à 1:14, Hugo et Zoé s'y fâchent : un ⚡, annoncé, avec les deux côtés.
// Léa et Sam rient aussi à 0:10 : un repère 😂. Sur « La chute », seuls Léa et Sam ont réagi : pas de frise (jamais un
// chiffre inventé). Une réaction écrit une ligne de `clik_reactions_secondes`, une seule par seconde et par réaction.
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

const qui = (n, prenom) => ({ id: `4f4f4f4f-0000-4000-8000-0000004f80${String(n).padStart(2, "0")}`, jeton: `jeton-frise-route-${String(n).padStart(2, "0")}`, prenom });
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
const VID = "frIseV00001";
const CALME = "frIseV00002";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(VID, "Le chat et le piano"), v(CALME, "La chute")] : [], le: maintenant });

const appel = async (x, chemin, corps) => {
  const c = x ? `clikme_habitant=${x.jeton}` : "";
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify(corps) } : { headers: { cookie: c } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const ROUTE = "/api/direct/fil-videos";
const reagir = async (x, id, t, cle) => {
  const r = await appel(x, ROUTE, { action: "reagir", id, t, cle });
  await new Promise((ok) => setTimeout(ok, 800));
  return r.statut;
};

// ═══ PERSONNE N'A RÉAGI : PAS DE FRISE ═══
const d0 = await appel(NINA, `${ROUTE}?video=${VID}`);
ok(d0.statut === 200 && !d0.details?.frise, "personne n'a réagi : pas de frise");

// ═══ DES RÉACTIONS ═══
const statuts = [
  await reagir(LEA, VID, 10.4, "rire"),
  await reagir(SAM, VID, 11, "rire"),
  await reagir(LEA, VID, 74.2, "rire"),
  await reagir(LEA, VID, 74.6, "rire"),
  await reagir(SAM, VID, 75, "rire"),
  await reagir(HUGO, VID, 74, "fache"),
  await reagir(ZOE, VID, 76, "fache"),
  await reagir(LEA, CALME, 20, "coeur"),
  await reagir(SAM, CALME, 21, "coeur"),
];
ok(statuts.every((x) => x === 200), `(les réactions partent : ${statuts.join(",")})`);
const lignes = await fetch(`${F}/clik_reactions_secondes?select=*`).then((r) => r.json());
ok(Array.isArray(lignes) && lignes.filter((x) => x.video === VID).length === 6 && lignes.every((x) => x.maison === "adultes" && Number.isInteger(x.t)), `une ligne par personne, par seconde et par réaction (${lignes.filter((x) => x.video === VID).length} sur la vidéo ; Léa deux fois à 1:14 compte une fois)`);
ok(!JSON.stringify(lignes).includes(LEA.id), "… avec sa clé courte, jamais son compte");

const d1 = await appel(NINA, `${ROUTE}?video=${VID}`);
const f = d1.details?.frise;
console.log("  (" + JSON.stringify(f) + ")");
ok(f && f.personnes === 4 && f.reperes.map((r) => `${r.t}:${r.e}`).join() === "10:😂,74:⚡", "la frise : 😂 à 0:10, ⚡ à 1:14");
ok(f?.fort?.t === 74 && f.fort.cotes[0].e === "😂" && f.fort.cotes[0].qs.length === 2 && f.fort.cotes[1].e === "😠" && f.fort.cotes[1].qs.length === 2, "… le moment qui divise : deux 😂 contre deux 😠");
ok(!GENS.some((x) => JSON.stringify(d1).includes(x.id)), "… jamais un compte (les clés courtes seulement)");
const d2 = await appel(NINA, `${ROUTE}?video=${CALME}`);
ok(d2.statut === 200 && !d2.details?.frise, "« La chute » : deux personnes seulement, pas de frise");

ok(!/exemple/i.test(JSON.stringify([d1, d2])), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s).` : "\nLa frise des moments : tout est bon ✓");
process.exit(echecs ? 1 : 0);
