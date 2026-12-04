// ⚖️ CHOISIR SON CAMP (phase 1, lot P4 — `docs/univers/suite.md`, 2.3 ; `camps.ts`, `camps-serveur.ts`), PAR LES ROUTES —
// contre le faux Supabase (jamais la vraie base).
//
// Sur « Le chat et le piano » (humour) : « Ça t’a fait rire ? ». Léa et Sam rient, Hugo trouve ça pas drôle ; Zoé voit
// les têtes, jamais un chiffre. Sam change d'avis. Une vidéo de séries a les siens depuis le 4 décembre 2026.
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

const qui = (n, prenom) => ({ id: `4f4f4f4f-0000-4000-8000-0000006f80${String(n).padStart(2, "0")}`, jeton: `jeton-camps-route-${String(n).padStart(2, "0")}`, prenom });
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
const VID = "cAmpsVid001";
const SERIE = "cAmpsSer001";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(VID, "Le chat et le piano")] : t === "series" ? [v(SERIE, "La bande-annonce")] : [], le: maintenant });

const appel = async (x, chemin, corps) => {
  const c = x ? `clikme_habitant=${x.jeton}` : "";
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify(corps) } : { headers: { cookie: c } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const ROUTE = "/api/direct/fil-videos";

const camp = (x, id, n) => appel(x, ROUTE, { action: "camp", id, camp: n });
const camps = async (x, id) => (await appel(x, `${ROUTE}?video=${id}`)).details?.camps;

const c0 = await camps(ZOE, VID);
ok(c0?.question === "Ça t’a fait rire ?" && c0.cotes[0].texte === "Ça m’a fait rire" && c0.cotes.every((x) => x.qui.length === 0) && !c0.mien, "personne n'a choisi : la question du thème, deux camps vides");
// (4 décembre 2026 : « Séries et films » a ses camps, comme chaque thème du fil)
ok((await camps(ZOE, SERIE))?.question === "Tu vas regarder ?", "une vidéo de séries : « Tu vas regarder ? » (4 décembre 2026)");
ok((await camp(LEA, SERIE, 1)).statut === 200, "… on peut y choisir son camp : 🍿 Je regarde");
ok((await camp(LEA, VID, 3)).statut === 400, "un camp qui n'existe pas : refusé");

ok((await camp(LEA, VID, 1)).statut === 200, "Léa : 😂 Ça m’a fait rire");
const s1 = await camp(SAM, VID, 1);
ok(s1.statut === 200 && s1.camps?.mien === 1 && s1.camps.cotes[0].qui[0]?.prenom === "Toi", "Sam aussi : sa tête en premier, « Toi »");
ok((await camp(HUGO, VID, 2)).statut === 200, "Hugo : 😐 Pas drôle");
const vu = await camps(ZOE, VID);
console.log("  (" + JSON.stringify(vu) + ")");
ok(vu.cotes[0].qui.map((x) => x.prenom).sort().join() === "Léa,Sam" && vu.cotes[1].qui.map((x) => x.prenom).join() === "Hugo" && !vu.mien, "Zoé voit les têtes : Léa et Sam d'un côté, Hugo de l'autre");
ok(vu.cotes[0].qui.every((x) => typeof x.figurine === "string"), "… avec leurs figurines");
ok(!/"(n|nombre|combien|total)"/.test(JSON.stringify(vu)), "… jamais un chiffre");
ok(!GENS.some((x) => JSON.stringify(vu).includes(x.id)), "… jamais un compte");

ok((await camp(SAM, VID, 2)).statut === 200, "Sam change d'avis");
const vu2 = await camps(ZOE, VID);
ok(vu2.cotes[0].qui.map((x) => x.prenom).join() === "Léa" && vu2.cotes[1].qui.length === 2, "… il passe de l'autre côté, une seule fois");

const mes = await fetch(`${STOCK}/figurines-clients/${SAM.id}/mes-camps.json`).then((r) => r.json()).catch(() => ({}));
ok(Array.isArray(mes.l) && mes.l.length === 1 && mes.l[0].camp === 2 && mes.l[0].texte === "Pas drôle" && mes.l[0].titre === "Le chat et le piano", "« Mes camps » de Sam : privé, son dernier choix");

ok(!/exemple/i.test(JSON.stringify([vu, vu2])), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s).` : "\nChoisir son camp : tout est bon ✓");
process.exit(echecs ? 1 : 0);
