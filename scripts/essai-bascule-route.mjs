// 🔀 LA BASCULE « UNIVERS POUR TOUS », PAR LES ROUTES — contre le faux Supabase et son faux moteur d'image, jamais la
// vraie base, jamais OpenAI (`lib/direct/univers-pour-tous.ts`, `lib/direct/pont-univers-serveur.ts`).
//
// L'interrupteur (allumé le 13 novembre 2026) se juge des deux côtés, dans la même base :
//   · ÉTEINT (l'app de la CI, :3821, freinée par `CLIKME_UNIVERS_POUR_TOUS=0`) : le chantier reste au propriétaire ; l'appli d'aujourd'hui ne voit pas la figurine
//     du nouveau style de Léa (pas de pont) ;
//   · ALLUMÉ (une seconde app, lancée ici sur :3822 avec `CLIKME_UNIVERS_POUR_TOUS=1`) : Léa entre sans être
//     administratrice ; en ouvrant l'appli, sa figurine du nouveau style devient la sienne (`neutre` = son image assise,
//     `parle` = sa bouche ouverte) ; ses visages se font au nouveau style, dans le même dossier ; Hugo, qui avait sa
//     figurine d'aujourd'hui et vient de valider la nouvelle, la voit remplacée (son prénom gardé) ; Sam, sans figurine
//     du nouveau style, ne change pas — l'appli l'invite à la refaire, et il peut reprendre sa photo d'avant. Pablito :
//     la figurine de Léa adoptée depuis l'admin, servie au nouveau style seulement l'interrupteur allumé ; 🧍 sa figurine
//     debout reprise à l'adoption (la bienvenue du tuto), et la première image faite ensuite : debout, la bouche ouverte.
//
//   node scripts/faux-supabase.mjs
//   (l'app sur :3821, avec les variables de la CI ; ce script lance lui-même la seconde)
//   node scripts/essai-bascule-route.mjs          (sur un faux Supabase tout neuf)
import { createHash } from "node:crypto";
import { lancerSecondeApp } from "./seconde-app.mjs";

const F = "http://127.0.0.1:54321/rest/v1";
const FAUX = F.replace("/rest/v1", "");
const ETEINT = process.env.ESSAI_BASE || "http://localhost:3821";
const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const ligne = async (h) => (await (await fetch(`${F}/clik_ma_figurine?habitant_id=eq.${h}`)).json())[0] ?? null;
// (📷 sans les cinq expressions du lot V1 — la tête seulement : elles se font après la réponse, à l'ouverture de l'appli, et
// peuvent tomber au milieu)
const ia = async () => (await (await fetch(`${FAUX}/__ia`)).json()).filter((c) => typeof c === "string" && c.startsWith("IMAGE ") && !c.includes("The head keeps EXACTLY the same position"));
const dossierExpressions = (h, neutre) => `${h}/expr-${createHash("sha1").update(neutre).digest("hex").slice(0, 16)}`;

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// ─── la seconde app : l'interrupteur allumé ───
const { base: ALLUME, arreter } = await lancerSecondeApp();

// ─── Léa (sa figurine du nouveau style seulement), Hugo (celle d'aujourd'hui, puis la nouvelle), Sam (celle d'aujourd'hui) ───
const LEA = { id: "abababab-0000-4000-8000-000000000901", jeton: "jeton-lea-bascule-00000000001" };
const HUGO = { id: "abababab-0000-4000-8000-000000000902", jeton: "jeton-hugo-bascule-0000000001" };
const SAM = { id: "abababab-0000-4000-8000-000000000903", jeton: "jeton-sam-bascule-00000000001" };
await semer("human_habitants", [
  { id: LEA.id, device_token: LEA.jeton, prenom: "Léa", ville_slug: "dax" },
  { id: HUGO.id, device_token: HUGO.jeton, prenom: "Hugo", ville_slug: "dax" },
  { id: SAM.id, device_token: SAM.jeton, prenom: "Sam", ville_slug: "dax" },
]);
const maintenant = new Date().toISOString();
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
// (rangée comme en vrai : l'image assise est la proposition validée, `perso/images/<id>.png` ; ses autres images, dans la
// version — `nouvelle-figurine-serveur.ts`)
const ASSISE = (h) => `${h}/perso/images/a1b2c3d4e5f6.png`;
const nouvelleFigurine = async (h) => {
  const P1 = `${h}/perso/v1`;
  await deposer(ASSISE(h), PNG, "image/png");
  for (const n of ["assise_parle", "debout"]) await deposer(`${P1}/${n}.png`, PNG, "image/png");
  const perso = {
    version: 1,
    style: "collection-1",
    creee_le: maintenant,
    validee_le: maintenant,
    references: { assise: { chemin: ASSISE(h) }, assise_parle: { chemin: `${P1}/assise_parle.png` }, debout: { chemin: `${P1}/debout.png` } },
    photo: { chemin: `${h}/perso/selfie-essai.jpg`, accord_le: maintenant },
    historique: [{ version: 1, le: maintenant, raison: "« C’est moi ! »", style: "collection-1" }],
  };
  await json(`${P1}/fiche.json`, perso);
  await json(`${h}/perso/fiche.json`, perso);
  return P1;
};
const PL = await nouvelleFigurine(LEA.id);
const PH = await nouvelleFigurine(HUGO.id);
for (const [x, prenom] of [
  [HUGO, "Hugo le bricoleur"],
  [SAM, "Sam"],
]) {
  for (const n of ["n", "p"]) await deposer(`${x.id}/figurine-${n}.webp`, PNG, "image/webp");
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, demande_le: maintenant, neutre: `${x.id}/figurine-n.webp`, parle: `${x.id}/figurine-p.webp`, prete_le: maintenant }]);
}

const appeler = async (base, qui, chemin, corps) => {
  const r = await fetch(`${base}${chemin}`, {
    ...(corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${qui.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${qui.jeton}` } }),
    redirect: "manual",
  });
  return { statut: r.status, lieu: r.headers.get("location") ?? "", ...(await r.json().catch(() => ({}))) };
};

// ═══ ÉTEINT : rien ne change ═══
ok((await appeler(ETEINT, LEA, "/api/direct/univers")).statut === 403 && (await appeler(ETEINT, LEA, "/api/direct/nouvelle-figurine")).statut === 403, "éteint : le chantier reste réservé au propriétaire");
ok((await appeler(ETEINT, LEA, "/univers")).statut === 307, "éteint : « Mon univers » ramène à l'admin qui n'en est pas");
const e0 = await appeler(ETEINT, LEA, "/api/direct/ma-figurine");
ok(e0.etat?.etape === "photo" && (await ligne(LEA.id)) === null, "éteint : l'appli d'aujourd'hui ignore son Mini-moi du nouveau style (pas de pont)");
const h0 = await appeler(ETEINT, HUGO, "/api/direct/ma-figurine");
ok(h0.etat?.etape === "prete" && (await ligne(HUGO.id))?.neutre === `${HUGO.id}/figurine-n.webp`, "éteint : Hugo garde son Mini-moi d'aujourd'hui");

// ═══ ALLUMÉ : chacun entre, et sa figurine du nouveau style devient la sienne ═══
const u = await appeler(ALLUME, LEA, "/api/direct/univers");
ok(u.statut === 200 && u.etape && (await appeler(ALLUME, LEA, "/api/direct/nouvelle-figurine")).statut === 200 && (await appeler(ALLUME, LEA, "/api/direct/conversation-univers")).statut !== 403, `allumé : Léa entre dans le chantier sans être administratrice (${u.etape})`);
ok((await appeler(ALLUME, LEA, "/univers")).statut === 200 && (await appeler(ALLUME, LEA, "/univers/figurine")).statut === 200, "allumé : « Mon univers » et « Ton Mini-moi » s'ouvrent");
const e1 = await appeler(ALLUME, LEA, "/api/direct/ma-figurine");
const l1 = await ligne(LEA.id);
ok(
  e1.etat?.etape === "prete" && l1?.neutre === ASSISE(LEA.id) && l1.parle === `${PL}/assise_parle.png` && Boolean(l1.prete_le) && l1.prenom === "Léa" && l1.photo === `${LEA.id}/perso/selfie-essai.jpg`,
  `🌉 le pont : en ouvrant l'appli, son Mini-moi du nouveau style devient la sienne (${l1?.neutre})`,
);
ok(decodeURIComponent(e1.etat?.neutre ?? "").includes("/perso/images/a1b2c3d4e5f6.png") && decodeURIComponent(e1.etat?.parle ?? "").includes("/perso/v1/assise_parle.png"), "l'appli la montre, assise, et la fait parler");
const avantIa = (await ia()).length;
const v = await appeler(ALLUME, LEA, "/api/direct/ma-figurine", { action: "expressions", veut: "colere" });
const faites = (await ia()).slice(avantIa);
ok(v.statut === 200 && faites.length > 0 && faites.every((c) => c.includes("seated in its armchair")), `🎭 ses visages : au nouveau style, sur son Mini-moi assise (${faites.length} image(s), jamais l'ancienne consigne)`);
const fichiers = await (await fetch(`${STOCK}/list/figurines-clients`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefix: dossierExpressions(LEA.id, ASSISE(LEA.id)), limit: 100 }) })).json().catch(() => []);
ok(Array.isArray(fichiers) && fichiers.some((f) => f.name === "colere-n.webp"), "rangés dans le dossier de son Mini-moi assise — celui que lit l'appli");
const e2 = await appeler(ALLUME, LEA, "/api/direct/ma-figurine");
ok((await ligne(LEA.id))?.updated_at === l1?.updated_at && e2.etat?.etape === "prete", "le pont n'est posé qu'une fois (rien ne change à la visite suivante)");

const h1 = await appeler(ALLUME, HUGO, "/api/direct/ma-figurine");
const lh = await ligne(HUGO.id);
ok(h1.etat?.etape === "prete" && lh?.neutre === ASSISE(HUGO.id) && lh.parle === `${PH}/assise_parle.png` && lh.prenom === "Hugo le bricoleur" && lh.photo === `${HUGO.id}/photo.jpg`, "Hugo : son Mini-moi d'aujourd'hui remplacée par la nouvelle (son prénom et sa photo gardés)");
const s1 = await appeler(ALLUME, SAM, "/api/direct/ma-figurine");
ok(s1.etat?.etape === "prete" && (await ligne(SAM.id))?.neutre === `${SAM.id}/figurine-n.webp`, "Sam, sans Mini-moi du nouveau style : rien ne change");
const avantSam = (await ia()).length;
await appeler(ALLUME, SAM, "/api/direct/ma-figurine", { action: "expressions", veut: "colere" });
ok((await ia()).slice(avantSam).every((c) => !c.includes("seated in its armchair")), "ses visages à lui restent ceux d'aujourd'hui");

// ═══ ÉTAPE 2 : l'appli sait que sa figurine se fait au nouveau style ; la photo d'avant ═══
ok(!e0.etat?.bascule && !h0.etat?.bascule, "éteint : l'appli ne parle pas du nouveau style");
ok(e1.etat?.bascule?.nouveauStyle === true && s1.etat?.bascule?.nouveauStyle === false, "allumé : Léa est au nouveau style, Sam pas encore (l'invitation à la refaire)");
ok((await appeler(ALLUME, { jeton: "inconnu-0000000000000000000" }, "/api/direct/ma-figurine")).etat?.bascule?.nouveauStyle === false, "allumé, sans compte : son Mini-moi se crée au nouveau style");
await deposer(`${SAM.id}/photo.jpg`, PNG, "image/png");
const ns = await appeler(ALLUME, SAM, "/api/direct/nouvelle-figurine");
ok(ns.etape === "selfie" && decodeURIComponent(ns.photoDAvant ?? "").includes(`${SAM.id}/photo.jpg`), "🖼️ Sam peut reprendre sa photo d'avant");
ok((await appeler(ALLUME, SAM, "/api/direct/nouvelle-figurine", { action: "selfie", photo: "avant", moi: true, age: false })).statut === 400, "sa photo d'avant : « 15 ans ou plus » toujours à cocher");
const sf = await appeler(ALLUME, SAM, "/api/direct/nouvelle-figurine", { action: "selfie", photo: "avant", moi: true, age: true });
ok(sf.statut === 200 && Boolean(sf.id), `son Mini-moi du nouveau style se sculpte d'après sa photo d'avant (${sf.id})`);

// ═══ 🧑 PABLITO AU NOUVEAU STYLE : la figurine de Léa (ici, la propriétaire) adoptée depuis l'admin ═══
const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await semer("admins", [{ user_id: ADMIN }]);
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };
const admin = async (corps) => {
  const r = await fetch(`${ETEINT}/api/admin/direct/pablito`, { ...(corps ? { method: "POST", body: JSON.stringify(corps) } : {}), headers: { "content-type": "application/json", cookie: `sb-127-auth-token=base64-${b64(session)}; clikme_habitant=${LEA.jeton}` } });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const image = async (base, nom) => {
  const r = await fetch(`${base}/api/direct/guide/${nom}?v=1u`, { redirect: "manual" });
  return { statut: r.status, type: r.headers.get("content-type") ?? "", cache: r.headers.get("cache-control") ?? "", lieu: r.headers.get("location") ?? "" };
};
ok((await fetch(`${ETEINT}/api/admin/direct/pablito`)).status === 403, "Pablito : l'admin seulement");
const p0 = await admin();
ok(p0.etat?.adopte === false && (await image(ALLUME, "neutre-n")).statut === 307, "pas encore adopté : Pablito reste celui d'aujourd'hui, même allumé");
const p1 = await admin({ action: "adopter" });
ok(p1.statut === 200 && p1.etat?.adopte === true && p1.repris >= 1 && p1.etat.faites >= 1, `adopté : son Mini-moi du nouveau style devient Pablito (${p1.repris} visage(s) repris, ${p1.etat?.faites} image(s))`);
const i0 = await image(ETEINT, "neutre-n");
const i1 = await image(ETEINT, "colere-n");
ok(i0.statut === 307 && i0.lieu.includes("/collection/demo-neutre.webp") && i1.type !== "image/webp", "éteint : rien ne change, l'adoption attend l'interrupteur");
const n1 = await image(ALLUME, "neutre-n");
const c1 = await image(ALLUME, "colere-n");
ok(n1.statut === 200 && n1.type === "image/webp" && c1.statut === 200 && c1.cache.includes("max-age=86400"), `allumé : Pablito assis, son visage en colère repris (${n1.statut}, ${c1.statut})`);
const avantPablito = (await ia()).length;
const m1 = await image(ALLUME, "louche-n");
ok(m1.statut === 200 && m1.cache.includes("max-age=60"), "une image pas encore faite : son Mini-moi assise en attendant (gardée une minute)");
// (🧍 13 novembre 2026, la bienvenue du tuto : sa figurine debout, reprise à l'adoption ; la première image qui manque,
// c'est elle, la bouche ouverte — puis ses visages, sur sa figurine assise)
const d1 = await image(ALLUME, "debout-n");
ok(d1.statut === 200 && d1.type === "image/webp" && d1.cache.includes("max-age=86400"), `allumé : Pablito debout, son Mini-moi debout reprise à l'adoption (${d1.statut})`);
let pablito = [];
for (let i = 0; i < 40 && !pablito.length; i++) {
  await new Promise((r) => setTimeout(r, 500));
  pablito = (await ia()).slice(avantPablito).filter((c) => c.includes("IMAGE 1 is a finished collectible"));
}
ok(pablito.length >= 1 && pablito[0].includes("STANDING upright on its feet") && pablito[0].includes("its mouth is now open"), "ce qui manque se fait après la réponse, au nouveau style : d'abord debout, la bouche ouverte");
let p2 = await admin();
for (let i = 0; i < 40 && !(p2.etat?.faites > p1.etat.faites); i++) {
  await new Promise((r) => setTimeout(r, 500));
  p2 = await admin();
}
ok(p2.etat?.faites === p1.etat.faites + 1, `une image de plus (${p2.etat?.faites}/${p2.etat?.faites + (p2.etat?.aFaire?.length ?? 0)})`);
const f1 = await admin({ action: "fabriquer" });
ok(f1.statut === 200 && Boolean(f1.fait) && f1.etat?.faites === p2.etat.faites + 1, `« Faire l'image suivante » : ${f1.fait ?? "rien"} (${f1.etat?.faites} faites)`);
const derniere = (await ia()).slice(avantPablito).filter((c) => c.includes("IMAGE 1 is a finished collectible")).pop() ?? "";
ok(/^[a-z]+-[np]$/.test(f1.fait ?? "") && !f1.fait.startsWith("debout") && derniere.includes("IMAGE 1 is a finished collectible caricature figurine of a real person, seated in its armchair"), `puis ses visages, au nouveau style, sur son Mini-moi assise (${f1.fait})`);

arreter();
console.log(echecs ? `\n${echecs} échec(s)` : "\nla bascule tient ✓");
process.exit(echecs ? 1 : 0);
