// 📊 LA MESURE DU FIL DES VIDÉOS, SANS NOM, PAR LES ROUTES (lot FV3 ; `fil-mesure-serveur.ts`, `fil-videos.ts`,
// `app/admin/humain/memes` ; `docs/univers/fil-videos.md`, section 7). Il tourne contre le faux Supabase, jamais
// contre la vraie base.
//
// Léa regarde une vidéo : le premier « je regarde » ne compte pas, le deuxième (12 s d'affilée) compte une vue ; une
// seule par vidéo et par jour. Elle déplie la salle, réagit deux fois, dit un mot : chaque geste compte une fois. Hugo
// réagit sans avoir « regardé » : sa réaction compte aussi comme une vue. Les compteurs ne gardent jamais qui ; ce qui a
// déjà été compté pour chacun est dans son propre dossier. La page des mesures les montre.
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
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f3f3f3f3-0000-4000-8000-0000000fm0${n}`, jeton: `jeton-fil-mesure-route-0${n}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
const maintenant = new Date().toISOString();
await semer("human_habitants", [LEA, HUGO].map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of [LEA, HUGO]) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
}
const V = "fmHumo00001";
const W = "fmHumo00002";
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(V, 5000), v(W, 4000)] : [], le: maintenant });

const ROUTE = "/api/direct/fil-videos";
const poster = async (x, corps) => {
  const r = await fetch(`${BASE}${ROUTE}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
/** les compteurs du jour (après la réponse : un temps pour qu'ils soient écrits) */
const compteurs = async () => {
  await pause(600);
  const l = (await (await fetch(`${F}/clik_stats_messages?jour=eq.${jour}`)).json().catch(() => [])) ?? [];
  const x = {};
  for (const r of Array.isArray(l) ? l : []) if (String(r.cle).startsWith("fil")) x[r.cle] = (x[r.cle] ?? 0) + Number(r.n);
  return x;
};
const dit = (x) => JSON.stringify(Object.fromEntries(Object.entries(x).sort()));

// ═══ REGARDER : LA VUE, AU DEUXIÈME « JE REGARDE » ═══
ok((await poster(LEA, { action: "regarder", id: V })).statut === 200, "Léa regarde la vidéo (le premier « je regarde »)");
ok(Object.keys(await compteurs()).length === 0, "… rien n'est compté encore : un passage en glissant n'est pas une vue");
await poster(LEA, { action: "regarder", id: V });
let c = await compteurs();
ok(c.filVues === 1 && c.filPersonnes === 1, `12 s après, le deuxième : une vue, une personne (${dit(c)})`);
await poster(LEA, { action: "regarder", id: V });
c = await compteurs();
ok(c.filVues === 1 && c.filPersonnes === 1, "le troisième : rien de plus (une vue par vidéo et par jour)");

// ═══ DÉPLIER, RÉAGIR, DIRE UN MOT : UNE FOIS CHACUN ═══
await poster(LEA, { action: "entrer", id: V });
c = await compteurs();
ok(c.filDeplies === 1 && c.filPersonnesDeplie === 1, "elle déplie la salle : une salle dépliée, une personne qui déplie");
await poster(LEA, { action: "reagir", id: V, t: 3, cle: "rire" });
await pause(800);
await poster(LEA, { action: "reagir", id: V, t: 6, cle: "coeur" });
c = await compteurs();
ok(c.filReactions === 1 && c.filPersonnesReagi === 1, `elle réagit deux fois : une vue avec une réaction, une personne qui a réagi (${dit(c)})`);
ok((await poster(LEA, { action: "dire", id: V, t: 7, texte: "Génial", accord: true })).statut === 200, "elle dit un mot");
c = await compteurs();
ok(c.filEcrits === 1 && c.filPersonnesEcrit === 1 && c.filVues === 1, "… une vue avec un mot, une personne qui écrit ; toujours une seule vue");

// ═══ UNE AUTRE VIDÉO ; HUGO RÉAGIT SANS AVOIR « REGARDÉ » ═══
await poster(LEA, { action: "reagir", id: W, t: 2, cle: "bravo" });
c = await compteurs();
ok(c.filVues === 2 && c.filReactions === 2 && c.filPersonnes === 1 && c.filPersonnesReagi === 1, "elle réagit à une autre vidéo : une vue et une réaction de plus, mais toujours une seule personne");
await poster(HUGO, { action: "reagir", id: V, t: 4, cle: "rire" });
c = await compteurs();
ok(c.filVues === 3 && c.filPersonnes === 2 && c.filReactions === 3 && c.filPersonnesReagi === 2, `Hugo réagit sans avoir « regardé » : sa réaction compte aussi comme une vue (${dit(c)})`);

// ═══ RIEN DE QUI ═══
const l = (await (await fetch(`${F}/clik_stats_messages?jour=eq.${jour}`)).json().catch(() => [])) ?? [];
ok(!JSON.stringify(l).includes(LEA.id) && !JSON.stringify(l).includes(HUGO.id) && l.every((r) => Object.keys(r).sort().join(",") === "cle,jour,n"), "les compteurs : un jour, une clé, un nombre — jamais qui");
const fiche = await lire(`${LEA.id}/fil-mesure.json`);
ok(fiche?.jour === jour && fiche.vues.includes(V) && fiche.vues.includes(W) && fiche.deplies.join() === V, "ce qui a déjà été compté pour Léa : dans son propre dossier (il part avec son compte)");

// ═══ LA PAGE DES MESURES ═══
const ADMIN = "00000000-0000-4000-8000-0000000ad001"; // (l'administrateur des tests du faux Supabase)
await semer("admins", [{ user_id: ADMIN }]);
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };
const page = await (await fetch(`${BASE}/admin/humain/memes`, { headers: { cookie: `sb-127-auth-token=base64-${b64(session)}` } })).text();
ok(page.includes("Le fil des vidéos, sur 14 jours") && page.includes("data-mesure-fil"), "la page des mesures : « 🎞️ Le fil des vidéos, sur 14 jours »");
const carte = (cle) => (new RegExp(`data-mesure-fil-carte="${cle}"[^]*?<b[^>]*>([^<]*)</b>`).exec(page)?.[1] ?? "").replace(/&nbsp;| /g, " ");
ok(carte("personnes") === "2" && /^2 \(100 %\)$/.test(carte("personnes-reagi")), `… deux personnes ont regardé, et toutes deux ont réagi (« ${carte("personnes-reagi")} »)`);
ok(carte("vues") === "3" && /^1 \(33 %\)$/.test(carte("deplies")) && /^1 \(33 %\)$/.test(carte("ecrits")), `… trois vues, une salle dépliée (« ${carte("deplies")} »), un mot (« ${carte("ecrits")} »)`);
ok(page.includes("data-mesure-fil-jours") && page.includes(jour), "… et le jour, dans le tableau jour par jour");
ok(!page.includes(LEA.id) && !/Léa|Hugo/.test(page.slice(page.indexOf("Le fil des vidéos"), page.indexOf("Le fil des vidéos") + 6000)), "… sans un nom ni un compte");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLa mesure du fil des vidéos : tout est bon.");
process.exit(echecs ? 1 : 0);
