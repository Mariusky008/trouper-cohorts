// 🎭 LA SCÈNE DU JOUR — lot SC1 (`docs/univers/scene-du-jour.md` ; `lib/direct/scene-du-jour.ts`,
// `scene-du-jour-serveur.ts`, `app/api/direct/scene`, `app/collection/scene-du-jour.tsx`), contre le faux Supabase, jamais
// la vraie base.
//
// Zoé a quatre amis : Léa et Sam (ils se sont ajoutés tous les deux), Max (Zoé l'a ajouté, lui non) et Tom (abonné aux
// notifications). Zoé choisit son humeur, un toucher : sa scène part chez ses amis (Léa, Sam et Tom la voient, pas Max ;
// Tom reçoit « 😂 Zoé a posé sa scène du jour », une fois). Léa entre d'un geste (☕) : Zoé le voit tout de suite, et son
// téléphone sonne. Max ne peut pas entrer ; un geste inconnu est refusé. « Seulement Sam » : Léa ne la voit plus, Sam la
// voit « 🔒 Rien que pour toi ». 🔗 (lot SC2) Le lien WhatsApp : Nora, sans compte, entre d'un geste avec la figurine de
// départ (Zoé est prévenue) ; Tom, 15-17 ans, n'a pas de lien. Puis, dans l'appli (l'interrupteur « Univers pour tous » allumé), le 5e onglet
// « Figurines » chez Sam : la carte de Zoé, « ✨ Entrer dans sa scène », un geste, « ✓ Tu es dans la scène de Zoé ».
// Après 21 h (heure de Paris), on n'entre plus : l'essai le vérifie à l'heure où il tourne.
import crypto from "node:crypto";
import fs from "node:fs";
import { BASE, D, F, lancer, recus, telephone } from "./commun.mjs";
import { lancerSecondeApp } from "../seconde-app.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const img = (nom) => fs.readFileSync(`public/direct/double/${nom}.webp`);
const cleProfil = (h) => crypto.createHash("sha256").update(`clikme-profil:${h}`).digest("hex").slice(0, 16);
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const heureParis = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
// (ESSAI_SOIR=1, avec `CLIKME_SCENE_HEURE=0` pour l'app : essayer le soir à toute heure)
const SOIR = process.env.ESSAI_SOIR === "1" || heureParis >= 21;

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const qui = (n, prenom) => ({ id: `5ce0e000-0000-4000-8000-0000000009${String(n).padStart(2, "0")}`, jeton: `jeton-scene-du-jour-000000${String(n).padStart(2, "0")}`, prenom });
const ZOE = qui(1, "Zoé");
const LEA = qui(2, "Léa");
const SAM = qui(3, "Sam");
const MAX = qui(4, "Max");
const TOM = qui(5, "Tom");
const NOE = qui(6, "Noé");
const GENS = [ZOE, LEA, SAM, MAX, TOM, NOE];
for (const x of GENS) x.cle = cleProfil(x.id);

await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const IMAGES = ["pied/salut-1", "pied/montre", "pied/viens", "content", "reflechit", "pied/salut-1"];
for (const [i, x] of GENS.entries()) {
  await deposer(`${x.id}/neutre-essai.webp`, img(IMAGES[i]), "image/webp");
  await deposer(`${x.id}/parle-essai.webp`, img(IMAGES[i]), "image/webp");
  await json(`${x.id}/majeur.json`, { le: new Date().toISOString(), adulte: x !== TOM });
  await json(`profils/${x.cle}.json`, { h: x.id });
}
await semer(
  "clik_ma_figurine",
  GENS.map((x) => ({ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo-essai.jpg`, accord_le: new Date().toISOString(), neutre: `${x.id}/neutre-essai.webp`, parle: `${x.id}/parle-essai.webp`, prete_le: new Date().toISOString() })),
);
// Zoé a ajouté tout le monde ; Léa, Sam et Tom l'ont ajoutée ; Max, non
await json(`${ZOE.id}/proches.json`, { ids: [LEA.id, SAM.id, MAX.id, TOM.id] });
for (const x of [LEA, SAM, TOM]) await json(`${x.id}/proches.json`, { ids: [ZOE.id] });
await json(`${MAX.id}/proches.json`, { ids: [] });
await json(`${NOE.id}/proches.json`, { ids: [] });
// 🎥 (lot SC4) deux vidéos ＋ Créer dans la maison des adultes : celle de Zoé (une amie de Sam) et celle de Max (pas un ami)
const vignette = img("content");
for (const [x, id] of [[ZOE, "vidzoe000001"], [MAX, "vidmax000001"]]) {
  await deposer(`videos-figurines/adultes/${id}.webp`, vignette, "image/webp");
  await deposer(`videos-figurines/adultes/${id}.mp4`, Buffer.from("faux"), "video/mp4");
}
const jourParis = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
await semer("clik_videos_figurines", [
  { id: "vidmax000001", h: MAX.id, maison: "adultes", jour: jourParis, le: Date.now() - 1000, chemin: "videos-figurines/adultes/vidmax000001.mp4", vignette: "videos-figurines/adultes/vidmax000001.webp", duree: 12, type: "video/mp4", sujet: null, question: null, reponse_a: null, fiche: { prenom: "Max", cle: MAX.cle }, efface: false },
  { id: "vidzoe000001", h: ZOE.id, maison: "adultes", jour: jourParis, le: Date.now() - 60_000, chemin: "videos-figurines/adultes/vidzoe000001.mp4", vignette: "videos-figurines/adultes/vidzoe000001.webp", duree: 15, type: "video/mp4", sujet: null, question: null, reponse_a: null, fiche: { prenom: "Zoé", cle: ZOE.cle }, efface: false },
]);
// le téléphone de Tom et celui de Zoé sont abonnés
const telTom = telephone("tom-scene");
const telZoe = telephone("zoe-scene");
await json(`notif/abonnes/${TOM.id}.json`, { h: TOM.id, ville: "dax", abonnements: [telTom.abonnement], le: new Date().toISOString() });
await json(`notif/abonnes/${ZOE.id}.json`, { h: ZOE.id, ville: "dax", abonnements: [telZoe.abonnement], le: new Date().toISOString() });

const appel = async (q, chemin, corps) => {
  const r = await fetch(`${BASE}/api/direct/${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${q.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${q.jeton}` } });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const scenes = (q) => appel(q, "scene");
async function attendreNotifs(t, n = 1) {
  let l = [];
  for (let k = 0; k < 25 && l.length < n; k++) {
    l = await recus(t);
    await pause(300);
  }
  return l;
}

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// ═══ AU RÉVEIL : pas encore de scène ═══
const vide = await scenes(ZOE);
ok(vide.statut === 200 && vide.mienne === null && vide.humeur === null && vide.amis?.length === 0, `au réveil : ni sa scène, ni celle d'un ami (${JSON.stringify({ m: vide.mienne, a: vide.amis?.length })})`);
ok((await fetch(`${BASE}/api/direct/scene`)).status === 403, "sans figurine : rien");

// ═══ UN TOUCHER : SA SCÈNE PART ═══
ok((await appel(ZOE, "rituel", { action: "humeur", visage: "rire" })).statut === 200, "Zoé choisit son humeur (le fou rire), un toucher");
const z1 = await scenes(ZOE);
ok(z1.mienne?.humeur === "rire" && z1.mienne?.moi === true && z1.mienne?.entrees?.length === 0 && !z1.mienne?.prive, "sa scène est née, pour tous ses amis, personne dedans");
// (les images sont des adresses signées du seau, comme partout : on regarde le reste)
const sansImages = (x) => JSON.stringify(x, (k, v) => (k === "image" || k === "tete" ? undefined : v));
ok(!sansImages(z1).includes(ZOE.id), "jamais un identifiant, seulement des clés de profil");
const l1 = await scenes(LEA);
ok(l1.amis?.length === 1 && l1.amis[0].de.cle === ZOE.cle && l1.amis[0].de.prenom === "Zoé" && l1.amis[0].humeur === "rire", "Léa la voit, en haut de son onglet");
ok((await scenes(MAX)).amis?.length === 0, "Max (qui ne l'a pas ajoutée) ne la voit pas");
const notifsTom = await attendreNotifs(telTom);
if (SOIR) ok(notifsTom.length === 0, "après 21 h : personne n'est invité dans une scène fermée (pas de notification)");
else ok(notifsTom.length === 1 && notifsTom[0].title === "😂 Zoé a posé sa scène du jour" && notifsTom[0].body === "Entre dans sa scène avant 21 h pour être dans son clip." && notifsTom[0].url === "/collection#figurines", `Tom est prévenu (« ${notifsTom[0]?.title} »)`);
ok((await appel(ZOE, "rituel", { action: "humeur", visage: "joie" })).statut === 200 && (await scenes(ZOE)).mienne?.humeur === "joie", "elle change d'humeur : la scène suit");
await pause(800);
ok((await recus(telTom)).length === (SOIR ? 0 : 1), "… et Tom n'est pas prévenu deux fois");

// ═══ ENTRER D'UN GESTE ═══
if (!SOIR) {
  ok((await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, geste: "nimporte" })).statut === 400, "un geste inconnu : refusé");
  ok((await appel(MAX, "scene", { action: "entrer", cle: ZOE.cle, geste: "cafe" })).statut === 403, "Max ne peut pas entrer");
  ok((await appel(LEA, "scene", { action: "entrer", cle: "0".repeat(16), geste: "cafe" })).statut === 404, "une scène inconnue : rien");
  const e = await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, geste: "cafe" });
  ok(e.statut === 200 && e.scene?.entrees?.length === 1 && e.scene.entrees[0].geste === "cafe" && e.scene.entrees[0].moi === true, "Léa entre avec un café");
  const z2 = await scenes(ZOE);
  ok(z2.mienne?.entrees?.length === 1 && z2.mienne.entrees[0].de.prenom === "Léa" && !z2.mienne.entrees[0].moi, "Zoé la voit dans sa scène, tout de suite");
  const notifsZoe = await attendreNotifs(telZoe);
  ok(notifsZoe.length === 1 && notifsZoe[0].title === "☕ Léa vient d’entrer dans ta scène" && notifsZoe[0].url === "/collection#figurines", `le téléphone de Zoé sonne (« ${notifsZoe[0]?.title} »)`);
  const e2 = await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, geste: "fleur" });
  ok(e2.scene?.entrees?.length === 1 && e2.scene.entrees[0].geste === "fleur", "elle change de geste : toujours une seule entrée");
  await pause(1000);
  ok((await recus(telZoe)).length === 1, "… et Zoé n'est pas prévenue une deuxième fois");
} else {
  ok((await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, geste: "cafe" })).statut === 409, "après 21 h : la scène est fermée, on n'entre plus");
}

// ═══ QUI LA VOIT ═══
const amis = await fetch(`${BASE}/api/direct/scene?amis=1`, { headers: { cookie: `clikme_habitant=${ZOE.jeton}` } }).then((r) => r.json());
ok(amis.amis?.map((a) => a.prenom).join() === "Léa,Sam,Tom", `pour « Seulement… » : ses amis des deux côtés (${amis.amis?.map((a) => a.prenom).join()})`);
ok((await appel(ZOE, "scene", { action: "pour", cles: [MAX.cle] })).statut === 400, "« Seulement Max » (pas un ami des deux côtés) : refusé");
const seul = await appel(ZOE, "scene", { action: "pour", cles: [SAM.cle] });
ok(seul.statut === 200 && seul.scene?.prive === true && seul.scene?.seulement?.map((q) => q.prenom).join() === "Sam", "« Seulement Sam »");
ok((await scenes(LEA)).amis?.length === 0, "Léa ne la voit plus");
const s1 = await scenes(SAM);
ok(s1.amis?.length === 1 && s1.amis[0].prive === true && !s1.amis[0].seulement, "Sam la voit, « 🔒 Rien que pour toi » (sans la liste)");
if (!SOIR) ok((await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, geste: "cafe" })).statut === 404, "Léa ne peut plus y entrer");
ok((await appel(ZOE, "scene", { action: "pour", cles: "amis" })).scene?.prive === undefined && (await scenes(LEA)).amis?.length === 1, "« Tous mes amis » : Léa la revoit");

// ═══ 🌍 « TOUT LE MONDE » (lot FA3) : entre majeurs seulement, dans « D'autres figurines » ═══
ok((await appel(ZOE, "scene", { action: "habiller", habits: { public: true } })).scene?.public === true, "majeure : « 🌍 Tout le monde »");
const vuNoe = await scenes(NOE);
ok(vuNoe.peutPublic === true && vuNoe.autres?.length === 1 && vuNoe.autres[0].de.cle === ZOE.cle && vuNoe.autres[0].inconnu === true, "Noé (un inconnu majeur) la voit dans « D'autres figurines »");
ok((await appel(NOE, "scene", { action: "mot", cle: ZOE.cle, texte: "Joli parc" })).statut === 200, "Noé peut y écrire un mot");
if (!SOIR) ok([403, 404].includes((await appel(NOE, "scene", { action: "entrer", cle: ZOE.cle, geste: "cafe" })).statut), "… mais pas y entrer (seuls ses amis)");
const vuTom = await scenes(TOM);
ok(!vuTom.autres && !vuTom.peutPublic, "Tom (15-17 ans) ne voit pas d'inconnus, et ne peut pas publier pour tout le monde");
ok((await appel(ZOE, "scene", { action: "habiller", habits: { public: false } })).scene?.public === undefined && !(await scenes(NOE)).autres, "« Tous mes amis » : elle quitte « D'autres figurines »");

// ═══ 🎬 RÉAGIR AVEC SA FIGURINE (FJ1) : un de ses rushes tournés, en boucle dans un rond sous la scène ═══
{
  ok(!(await scenes(LEA)).mesRushes, "🎬 Léa n'a pas encore de rushes : pas de « Réagir avec ma figurine »");
  ok((await appel(LEA, "scene", { action: "reagir", cle: ZOE.cle, rush: "rit" })).statut === 409, "🎬 … et un rush pas tourné : refusé");
  await deposer(`${LEA.id}/serie/rit/video.mp4`, Buffer.from("00000018667479706d703432", "hex"), "video/mp4");
  await deposer(`${LEA.id}/serie/larmes/video.mp4`, Buffer.from("00000018667479706d703432", "hex"), "video/mp4");
  await json(`${LEA.id}/serie/larmes/coupe.json`, { debut: 1.5, fin: 4.5 });
  ok((await scenes(LEA)).mesRushes?.join() === "rit,larmes", "🎬 ses rushes de réaction tournés (rire, mort de rire)");
  ok((await appel(LEA, "scene", { action: "reagir", cle: ZOE.cle, rush: "danse" })).statut === 400, "🎬 une réaction inconnue : refusée");
  ok((await appel(MAX, "scene", { action: "reagir", cle: ZOE.cle, rush: "rit" })).statut === 404, "🎬 Max (pas son ami) ne peut pas réagir");
  const r1 = await appel(LEA, "scene", { action: "reagir", cle: ZOE.cle, rush: "rit" });
  ok(r1.statut === 200 && r1.scene?.reactions?.length === 1 && r1.scene.reactions[0].rush === "rit" && r1.scene.reactions[0].moi === true && Boolean(r1.scene.reactions[0].video), "🎬 Léa réagit avec sa figurine qui rit");
  const r2 = await appel(LEA, "scene", { action: "reagir", cle: ZOE.cle, rush: "larmes" });
  ok(r2.scene?.reactions?.length === 1 && r2.scene.reactions[0].rush === "larmes" && r2.scene.reactions[0].debut === 1.5 && r2.scene.reactions[0].fin === 4.5, "🎬 elle change : toujours une seule réaction (les secondes gardées du secours)");
  const vuZ = (await scenes(ZOE)).mienne?.reactions ?? [];
  ok(vuZ.length === 1 && vuZ[0].de.prenom === "Léa" && !vuZ[0].moi && !JSON.stringify(vuZ, (k, v) => (k === "video" || k === "image" ? undefined : v)).includes(LEA.id), "🎬 Zoé la voit sous sa scène (sa clé, jamais son compte ; les adresses signées mises à part)");
  ok((await appel(LEA, "scene", { action: "reagir", cle: ZOE.cle, rush: "" })).scene?.reactions === undefined, "🎬 « Retirer » : plus de réaction");
}

// ═══ 🎬 ENTRER AVEC SON RUSH (FJ3) : sa figurine qui bouge, face à face avec son ami ═══
if (!SOIR) {
  ok((await scenes(LEA)).mesEntrees?.join() === "rit", "🎬 ses rushes pour entrer : seulement ceux qui sont tournés (rire)");
  ok((await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, rush: "danse" })).statut === 400, "🎬 un plan inconnu : refusé");
  ok((await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, rush: "marche" })).statut === 409, "🎬 un plan pas tourné : refusé");
  ok((await appel(MAX, "scene", { action: "entrer", cle: ZOE.cle, rush: "rit" })).statut === 403, "🎬 Max (pas son ami) ne peut pas entrer");
  const e3 = await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, rush: "rit" });
  const mienneE = e3.scene?.entrees?.find((x) => x.moi);
  ok(e3.statut === 200 && e3.scene?.entrees?.length === 1 && mienneE?.rush?.cle === "rit" && Boolean(mienneE?.rush?.video) && mienneE?.geste === "danser" && !e3.scene?.face, "🎬 Léa entre avec sa figurine qui rit (Zoé n'a pas de rush : sa tête en face)");
  await deposer(`${ZOE.id}/serie/debout/video.mp4`, Buffer.from("00000018667479706d703432", "hex"), "video/mp4");
  const z3 = (await scenes(ZOE)).mienne;
  ok(z3?.entrees?.[0]?.rush?.cle === "rit" && z3?.face?.cle === "debout" && Boolean(z3?.face?.video), "🎬 Zoé la voit en face à face, avec son rush « parle debout »");
  ok(!JSON.stringify(z3?.entrees, (k, v) => (k === "video" || k === "image" ? undefined : v)).includes(LEA.id), "🎬 jamais le compte de Léa (les adresses signées mises à part)");
  const e4 = await appel(LEA, "scene", { action: "entrer", cle: ZOE.cle, geste: "fleur" });
  ok(e4.scene?.entrees?.length === 1 && !e4.scene.entrees[0].rush && e4.scene.entrees[0].geste === "fleur" && !e4.scene.face, "🎬 elle revient à un geste : plus de rush, plus de face à face");
}

// ═══ 🔗 LA RÉPLIQUE EN CHAÎNE (FJ2) : un plan tourné, une phrase, 3 s de sa voix ; ses amis répondent ═══
{
  const MP4 = Buffer.from("00000018667479706d703432", "hex");
  const chaine = (x, corps) => appel(x, "chaine", corps);
  const lesChaines = async (x) => fetch(`${BASE}/api/direct/chaine`, { headers: { cookie: `clikme_habitant=${x.jeton}` } }).then((r) => r.json());
  const voix = `data:audio/webm;base64,${Buffer.concat([Buffer.from("1a45dfa3", "hex"), crypto.randomBytes(3000)]).toString("base64")}`;
  ok((await chaine(MAX, { action: "lancer", plan: "rit", phrase: "Qui a mangé la dernière part de pizza ?" })).statut === 409, "🔗 sans plan tourné : on ne lance pas de chaîne");
  const l0 = await lesChaines(LEA);
  ok(l0.mesPlans?.includes("rit") && l0.chaines?.length === 0, "🔗 Léa a ses plans, pas encore de chaîne");
  ok((await chaine(LEA, { action: "lancer", plan: "danse", phrase: "Coucou" })).statut === 400, "🔗 un plan inconnu : refusé");
  const c1 = await chaine(LEA, { action: "lancer", plan: "rit", phrase: "  Qui a mangé   la dernière part de pizza ? ", son: voix, duree: 2.6 });
  const id = c1.chaine?.id;
  ok(c1.statut === 200 && c1.chaine?.repliques?.length === 1 && c1.chaine.repliques[0].phrase === "Qui a mangé la dernière part de pizza ?" && c1.chaine.repliques[0].voix?.duree === 2.6 && c1.chaine.moi === true, "🔗 Léa lance une chaîne : son plan, sa phrase, sa voix");
  ok((await chaine(ZOE, { action: "repondre", cle: LEA.cle, id, plan: "g34", phrase: "Quoi ?! C’est pas moi !" })).statut === 409, "🔗 Zoé n'a pas encore ce plan : refusé");
  await deposer(`${ZOE.id}/serie/g34/video.mp4`, MP4, "video/mp4");
  ok((await chaine(MAX, { action: "repondre", cle: LEA.cle, id, plan: "rit", phrase: "Quoi ?! C’est pas moi !" })).statut === 404, "🔗 Max (pas son ami) ne voit pas la chaîne");
  const vuZ = await lesChaines(ZOE);
  ok(vuZ.chaines?.length === 1 && vuZ.chaines[0].de.prenom === "Léa" && vuZ.chaines[0].repliques[0].voix?.src && !JSON.stringify(vuZ, (k, v) => (["video", "image", "src"].includes(k) ? undefined : v)).includes(LEA.id), "🔗 Zoé (son amie) la voit, avec sa voix (jamais son compte, hors adresses signées)");
  const c2 = await chaine(ZOE, { action: "repondre", cle: LEA.cle, id, plan: "g34", phrase: "Quoi ?! C’est pas moi !" });
  ok(c2.statut === 200 && c2.chaine?.repliques?.length === 2 && c2.chaine.repliques[1].plan === "g34" && !c2.chaine.repliques[1].voix && c2.chaine.dedans === true, "🔗 Zoé répond, tournée vers Léa, sans sa voix (le sous-titre seul)");
  // (🧒 15-17 ans : seulement les phrases proposées)
  await deposer(`${TOM.id}/serie/rit/video.mp4`, MP4, "video/mp4");
  ok((await chaine(TOM, { action: "lancer", plan: "rit", phrase: "Une phrase à moi" })).statut === 400, "🔗 Tom (15-17 ans) : pas de phrase libre");
  ok((await chaine(TOM, { action: "lancer", plan: "rit", phrase: "Quelqu’un a vu mes clés ?" })).statut === 200, "🔗 … une phrase proposée, oui");
  ok((await lesChaines(ZOE)).chaines?.length === 2 && (await lesChaines(TOM)).proposeesSeulement === true, "🔗 Zoé voit les deux chaînes ; Tom n'a que les phrases proposées");
}

// ═══ 📷 « LÀ OÙ JE SUIS » EN PHOTO, ET SA VOIX (lot SM3) ═══
{
  const sharp = (await import("sharp")).default;
  const jpeg = await sharp(img("content")).flatten({ background: "#ffffff" }).withMetadata({ exif: { IFD0: { Copyright: "position-secrete" } } }).jpeg().toBuffer();
  const ici = await appel(ZOE, "scene", { action: "ici", image: `data:image/jpeg;base64,${jpeg.toString("base64")}` });
  ok(ici.statut === 200 && /^ici-[a-z0-9]{10}\.jpg$/.test(ici.nom ?? "") && Boolean(ici.url), "Zoé dépose la photo d'ici");
  const propre = await fetch(ici.url).then((r) => r.arrayBuffer()).then((b) => sharp(Buffer.from(b)).metadata()).catch(() => null);
  ok(propre?.format === "jpeg" && !propre.exif, "la photo est ré-encodée : rien de la photo d'origine (ni position, ni appareil)");
  ok((await appel(ZOE, "scene", { action: "ici", image: "data:image/png;base64,AAAA" })).statut === 400, "pas un JPEG : refusé");
  ok(!(await scenes(SAM)).amis?.find((x) => x.de.cle === ZOE.cle)?.ici, "rien ne change chez Sam avant « Partager »");
  const voix = await appel(ZOE, "scene", { action: "voix", son: `data:audio/webm;codecs=opus;base64,${Buffer.from("sa voix").toString("base64")}`, duree: 3.2 });
  ok(voix.statut === 200 && /^voix-[a-z0-9]{10}\.webm$/.test(voix.voix?.nom ?? "") && voix.voix?.duree === 3.2, "Zoé dépose sa voix (3,2 s)");
  ok((await appel(ZOE, "scene", { action: "voix", son: `data:audio/webm;base64,${Buffer.from("x").toString("base64")}`, duree: 9 })).statut === 400, "plus de 5 s : refusée");
  ok((await appel(ZOE, "scene", { action: "voix", son: `data:text/html;base64,${Buffer.from("x").toString("base64")}`, duree: 2 })).statut === 400, "pas un son : refusé");
  const habille = await appel(ZOE, "scene", { action: "habiller", habits: { ici: ici.nom, voix: voix.voix, public: true } });
  ok(Boolean(habille.scene?.ici) && habille.scene?.voix?.duree === 3.2, "avec « Partager », la photo et la voix entrent dans sa scène");
  const chezSam = (await scenes(SAM)).amis?.find((x) => x.de.cle === ZOE.cle);
  ok(Boolean(chezSam?.ici) && Boolean(chezSam?.voix?.url), "Sam (un ami) voit la photo et entend la voix");
  const chezNoe = (await scenes(NOE)).autres?.find((x) => x.de.cle === ZOE.cle);
  ok(Boolean(chezNoe) && !chezNoe.ici && !chezNoe.voix, "Noé (un inconnu) : ni la photo ni la voix");
  ok((await appel(ZOE, "rituel", { action: "humeur", visage: "rire" })).statut === 200 && Boolean((await scenes(ZOE)).mienne?.ici), "une autre humeur : la photo reste");
  await appel(ZOE, "rituel", { action: "humeur", visage: "joie" });
  const retiree = await appel(ZOE, "scene", { action: "habiller", habits: { ici: null, voix: null, public: false } });
  ok(retiree.scene && !retiree.scene.ici && !retiree.scene.voix, "retirées : la scène redevient dessinée, sans voix");
}

// ═══ 🎲 HABILLER SA SCÈNE, SI ON VEUT (lot SC5) ═══
const dec = await appel(ZOE, "scene", { action: "decor", decor: "parc" });
ok(dec.statut === 200 && dec.scene?.decor === "parc", "Zoé met sa scène « 🌳 Au parc »");
ok((await appel(ZOE, "scene", { action: "decor", decor: "mars" })).statut === 400, "un décor inconnu : refusé");
ok((await appel(LEA, "scene", { action: "decor", decor: "parc" })).statut === 400, "Léa n'a pas encore de scène : rien à habiller");
const env = await appel(ZOE, "scene", { action: "envie", envie: "rire" });
ok(env.statut === 200 && env.scene?.envie === "rire" && env.scene?.decor === "parc", "« 😂 Fais-moi rire » (le décor reste)");
ok((await appel(ZOE, "scene", { action: "envie", envie: "seduire" })).statut === 400, "une envie hors de la liste : refusée");
const vueSam = (await scenes(SAM)).amis?.find((x) => x.de.cle === ZOE.cle);
ok(vueSam?.decor === "parc" && vueSam?.envie === "rire", "Sam voit le parc et l'envie de Zoé");
ok((await appel(ZOE, "scene", { action: "decor", decor: "piece" })).scene?.decor === undefined, "retour à « Ma pièce » (le décor par défaut)");
await appel(ZOE, "scene", { action: "decor", decor: "parc" });

// ═══ 📸 SA SCÈNE EN PHOTO (DP2, cahier § 10) : faite une fois par décor, montrée quand elle est là ═══
const photoDemandee = await appel(ZOE, "scene", { action: "photo-decor", decor: "parc" });
ok(photoDemandee.statut === 200, "« photo-decor » : sa photo se prépare en fond (ici sans moteur d'image : rien n'est fait, rien n'est payé)");
ok(!(await appel(ZOE, "scene", { action: "decor", decor: "parc" })).scene?.photo, "pas encore de photo : la scène reste sur la version vide du décor");
await json(`${ZOE.id}/decors/etat.json`, { faits: ["parc"], rates: {}, enCours: {}, jour: jourParis, nJour: 1 });
await deposer(`${ZOE.id}/decors/parc.webp`, Buffer.from("RIFF0000WEBPVP8 "), "image/webp");
const avecPhoto = await appel(ZOE, "scene", { action: "decor", decor: "parc" });
ok(/decors\/parc\.webp/.test(avecPhoto.scene?.photo ?? ""), "sa photo du parc est faite : la scène la montre (adresse signée)");
ok(!(await appel(ZOE, "scene", { action: "decor", decor: "tokyo" })).scene?.photo, "un autre décor sans photo : rien");
ok(/decors\/parc\.webp/.test((await appel(ZOE, "scene", { action: "decor", decor: "parc" })).scene?.photo ?? ""), "retour au parc : sa photo revient, sans rien refaire");

// ═══ 🎥 ENTRER EN VIDÉO (lot SC5b) : le studio ＋ Créer, pour la scène ═══
ok((await appel(MAX, "videos-figurines", { action: "publier", scene: ZOE.cle, id: "x" })).statut === (SOIR ? 409 : 403), "Max (pas un ami des deux côtés) ne filme pas pour la scène de Zoé");
ok((await appel(SAM, "videos-figurines", { action: "publier", scene: "pas-une-cle", id: "x" })).statut === 404, "une scène inconnue : refusée");
const FILMS = `${ZOE.id}/scene/${jourParis}/films`;
if (!SOIR) {
  ok((await appel(SAM, "videos-figurines", { action: "publier", scene: ZOE.cle, id: "x" })).statut === 400, "Sam peut filmer pour la scène de Zoé (la vidéo, absente ici, est refusée ensuite)");
  // (la vidéo de Sam, relue et contrôlée, rangée avec la scène : l'essai la pose comme le serveur la range)
  await deposer(`${FILMS}/vidsam.webp`, img("content"), "image/webp");
  await deposer(`${FILMS}/vidsam.mp4`, Buffer.from("faux"), "video/mp4");
  await json(`${ZOE.id}/scene/${jourParis}/entrees/${SAM.id}.json`, { geste: "coucou", le: new Date().toISOString(), video: { chemin: `${FILMS}/vidsam.mp4`, vignette: `${FILMS}/vidsam.webp`, duree: 9 } });
  const avecFilm = (await scenes(ZOE)).mienne?.entrees?.find((e) => e.de.prenom === "Sam");
  ok(avecFilm?.video?.duree === 9 && /vidsam\.mp4/.test(avecFilm.video.url) && /vidsam\.webp/.test(avecFilm.video.vignette), "Zoé voit Sam entré en vidéo (adresses signées)");
  await json(`${ZOE.id}/scene/${jourParis}/entrees/${MAX.id}.json`, { geste: "coucou", le: new Date().toISOString(), video: { chemin: `${MAX.id}/ailleurs.mp4`, vignette: `${MAX.id}/ailleurs.webp`, duree: 9 } });
  ok(!(await scenes(ZOE)).mienne?.entrees?.some((e) => e.de.prenom === "Max"), "une entrée d'un non-ami (et une vidéo rangée ailleurs) ne compte pas");
}

// ═══ 🔗 LE LIEN WHATSAPP, SANS COMPTE (lot SC2) ═══
const lien = await appel(ZOE, "scene", { action: "lien" });
ok(lien.statut === 200 && /^[a-z0-9]{12}$/.test(lien.id ?? "") && lien.url?.endsWith(`/scene/${lien.id}`), `Zoé a le lien de sa scène (${lien.url})`);
ok((await appel(ZOE, "scene", { action: "lien" })).id === lien.id, "le même toute la journée");
ok((await appel(TOM, "rituel", { action: "humeur", visage: "joie" })).statut === 200 && (await appel(TOM, "scene", { action: "lien" })).statut === 403, "Tom (15-17 ans) : pas de lien, sa scène reste entre proches");
const publique = await fetch(`${BASE}/api/direct/scene?lien=${lien.id}`).then((r) => r.json());
ok(publique.scene?.de?.prenom === "Zoé" && publique.scene?.humeur === "joie" && publique.scene?.fini === false && publique.scene?.dedans === null, "sans compte : la scène de Zoé");
ok(!JSON.stringify(publique).includes(LEA.cle) && !JSON.stringify(publique).includes(ZOE.cle), "… sans aucune clé de profil");
ok((await fetch(`${BASE}/api/direct/scene?lien=zzzzzzzzzzzz`)).status === 404, "un lien inconnu : rien");
const pageScene = await fetch(`${BASE}/scene/${lien.id}`).then((r) => r.text());
ok(pageScene.includes("Zoé t’attend dans sa scène du jour") && pageScene.includes("og:image") && !/exemple/i.test(pageScene), "la page du lien, et son aperçu pour WhatsApp");
const apercu = await fetch(`${BASE}/scene/${lien.id}/opengraph-image`);
ok(apercu.status === 200 && (apercu.headers.get("content-type") ?? "").includes("image/png"), "l'aperçu se fabrique (une image)");
await pause(1500);
const telZoeAvant = (await recus(telZoe)).length;
if (!SOIR) {
  const inv = await fetch(`${BASE}/api/direct/scene`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "entrer-lien", id: lien.id, geste: "coucou", prenom: "Nora" }) });
  const invJ = await inv.json();
  const jetonNora = (inv.headers.get("set-cookie") ?? "").match(/clikme_scene_invite=([0-9a-f]{32})/)?.[1];
  ok(inv.status === 200 && invJ.scene?.dedans === "coucou" && invJ.scene.entrees.some((e) => e.invite && e.moi && e.de.prenom === "Nora" && e.de.image === "/collection/figurine-de-depart.svg") && Boolean(jetonNora), "Nora entre d'un geste, sans compte, avec la figurine de départ");
  const reNora = await fetch(`${BASE}/api/direct/scene`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_scene_invite=${jetonNora}` }, body: JSON.stringify({ action: "entrer-lien", id: lien.id, geste: "fleur", prenom: "Nora" }) }).then((r) => r.json());
  ok(reNora.scene?.entrees.filter((e) => e.invite).length === 1 && reNora.scene?.dedans === "fleur", "elle change de geste : toujours une seule entrée");
  const z3 = await scenes(ZOE);
  ok(z3.mienne?.entrees?.some((e) => e.invite && e.de.prenom === "Nora"), "Zoé la voit dans sa scène");
  const nZ = await attendreNotifs(telZoe, telZoeAvant + 1);
  await pause(800);
  const nZ2 = await recus(telZoe);
  ok(nZ.length === telZoeAvant + 1 && nZ2.length === nZ.length && nZ.at(-1).title === "👋 Nora vient d’entrer dans ta scène", `le téléphone de Zoé sonne, une fois (« ${nZ.at(-1)?.title} »)`);
  ok((await fetch(`${BASE}/api/direct/scene`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "entrer-lien", id: lien.id, geste: "nimporte" }) })).status === 400, "un geste inconnu : refusé");
}

// ═══ DANS L'APPLI : LE 5e ONGLET, CHEZ SAM ═══
const { base: ALLUME, arreter } = process.env.BASE_ALLUMEE ? { base: process.env.BASE_ALLUMEE, arreter: () => {} } : await lancerSecondeApp({ env: { CLIKME_UNIVERS_POUR_TOUS: "1", CLIKME_MA_MAISON: "1" } });
const b = await lancer();
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "clikme_habitant", value: SAM.jeton, url: ALLUME }]);
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(String(e)));
await p.goto(`${ALLUME}/collection?v=${Date.now()}#figurines`, { waitUntil: "networkidle" });
const bouton = p.locator(".mc-nav .mc-nav-figurines");
ok(await bouton.count().then((n) => n === 1), "le menu a quatre onglets, « Figurines » en deuxième");
ok((await p.locator(".mc-nav button small").allInnerTexts()).join("·") === "Découvrir·Figurines·Mes bandes·Ma maison" && (await p.locator(".mc-barre [data-conversations]").count()) === 1, `dans l'ordre (${(await p.locator(".mc-nav button small").allInnerTexts()).join("·")})`);
const carte = p.locator(`#o-figurines .scd-carte[data-scene="${ZOE.cle}"]`);
await carte.waitFor({ timeout: 20000 }).catch(() => null);
ok((await carte.count()) === 1, "la carte de la scène de Zoé");
const texteCarte = (await carte.innerText().catch(() => "")).replace(/\s+/g, " ");
// (🧹 FR2 : l'en-tête tient en une ligne, « 😄 · 18:53 » ; le nom de l'humeur et du décor en infobulle)
const infobulle = (await carte.locator("header small").getAttribute("title").catch(() => "")) || "";
ok(texteCarte.includes("Zoé") && texteCarte.includes("😄") && infobulle.includes("Joie") && !/exemple/i.test(texteCarte), `son prénom, son humeur (${texteCarte.slice(0, 120)} | ${infobulle})`);
ok(texteCarte.includes("Fais-moi rire") && (await carte.locator('.scd-scene[data-decor="parc"]').count()) === 1, "son envie et son décor (lot SC5)");
if (!SOIR) {
  // (🧹 FR2, 12/12 : plus de phrases d'aide sous la scène ; le clip de 21 h, un badge sur la scène)
  ok(!texteCarte.includes("Entre dans sa scène avant 21 h") && (await carte.locator(".scd-badge-clip").count()) === 1, "le clip de 21 h : un badge « 🎬 21 h », sans phrase");
  ok((await carte.locator("[data-barre] [data-entrer-feuille]").count()) === 1 && (await carte.locator("[data-barre] [data-un-mot]").count()) === 1, "une barre : 🎭 et 💬");
  // (🗞️ le fil, 10/12 : les huit gestes sont tout de suite sous sa scène, et son rond est rose en haut)
  // (Sam est déjà dans sa scène, en vidéo : son rond n'est plus rose, et « ↻ Changer mon geste » rouvre les huit gestes)
  ok((await p.locator(`#o-figurines [data-rond="${ZOE.cle}"]`).count()) === 1 && (await p.locator(`#o-figurines [data-rond="${ZOE.cle}"].neuf`).count()) === 0, "en haut du fil : le rond de Zoé, sans rose (sa figurine y est déjà, en vidéo)");
  ok((await carte.locator(".scd-ok").count()) === 0 && (await carte.locator("[data-entres]").count()) === 0 && (await carte.locator("[data-entrer-feuille]").innerText()).includes("Rejouer"), "déjà dedans : « 🎭 Rejouer », sans « ✓ Tu es dans la scène… »");
  const feuilleEntrer = p.locator(".scd-feuille-entrer.ouverte");
  ok((await feuilleEntrer.count()) === 0, "les gestes ne sont pas sous la scène : dans la feuille 🎭");
  await carte.locator("[data-entrer-feuille]").click();
  await feuilleEntrer.waitFor({ timeout: 5000 }).catch(() => null);
  ok((await feuilleEntrer.locator(".scd-gestes button").count()) === 8 && (await feuilleEntrer.locator("[data-entrer-rushes]").count()) === 1, "🎭 ouvre la feuille : la grille de ses rushes (FR3) et les huit gestes");
  ok((await feuilleEntrer.locator("[data-entrer-video]").getAttribute("href")) === `/collection/creer-video?scene=${ZOE.cle}`, "« 🎥 Ou entre en vidéo (15 s) » ouvre ＋ Créer pour sa scène (lot SC5b)");
  await feuilleEntrer.locator('.scd-gestes button:has-text("Câlin")').click();
  await p.locator(".scd-feuille-entrer.ouverte").waitFor({ state: "detached", timeout: 10000 }).catch(() => null);
  ok((await p.locator(".scd-feuille-entrer.ouverte").count()) === 0, "un geste : la feuille se referme");
  ok(await (async () => { for (let i = 0; i < 50; i++) { if ((await carte.locator(".scd-ami").count()) === 2) return true; await pause(200); } return false; })(), "la scène se rejoue avec Léa et Sam dedans");
  // 💬 (lot FA2) un mot sous sa scène, aussitôt visible (FR2 : 💬 ouvre la ligne)
  ok((await carte.locator("[data-ecrire-mot]").count()) === 0, "pas de ligne pour écrire tant qu'on ne touche pas 💬");
  await carte.locator("[data-un-mot]").click();
  await carte.locator("[data-ecrire-mot]").fill("Trop beau ce parc");
  await carte.locator(".scd-ecrire button").click();
  ok(await (async () => { for (let i = 0; i < 50; i++) { if ((await carte.locator(".scd-mot").last().innerText().catch(() => "")).includes("Trop beau ce parc")) return true; await pause(200); } return false; })(), "💬 un mot sous la scène de Zoé, aussitôt visible (« Toi Trop beau ce parc »)");
  ok((await carte.locator("[data-repondre-scene]").getAttribute("href")) === `/collection/creer-video?scene=${ZOE.cle}`, "🎥 Répondre en vidéo : ＋ Créer pour sa scène");
  ok((await appel(MAX, "scene", { action: "mot", cle: ZOE.cle, texte: "coucou" })).statut === 404, "Max (pas son ami) ne peut pas écrire sous sa scène");
  ok((await carte.locator('[data-video-scene]').count()) === 1 && (await carte.locator('[data-video-scene]').innerText()).includes("Ta vidéo"), "🎥 sa vidéo reste dans la scène, après le geste (lot SC5b)");
}
// 🎥 (lot SC4) sous les scènes : les vidéos ＋ Créer, celle de Zoé (son amie) d'abord, puis celle de Max (la maison)
// (🗞️ le fil, 10/12 : des publications, celles de ceux qu'il connaît, puis « 🌍 D'autres figurines »)
ok((await p.locator("#o-figurines [data-post-video]").count()) === 2 && (await p.locator("#o-figurines [data-autres-figurines]").innerText().catch(() => "")).includes("D’autres figurines"), "les vidéos sont des publications du fil, puis « 🌍 D'autres figurines »");
ok((await p.locator("#o-figurines [data-ronds] [data-creer-figurines] .fv-creer").count()) === 1, "« ＋ Créer » : un rond en haut du fil");
const ordre = await p.locator("#o-figurines [data-video-figurine]").evaluateAll((l) => l.map((x) => x.getAttribute("data-video-figurine")));
ok(ordre.join() === "vidzoe000001,vidmax000001", `Zoé avant Max, même plus ancienne (${ordre.join()})`);
// (🧹 14/12, retour iPhone : la vidéo se joue sur place, comme une scène — plus de détour par l'ancien fil de Découvrir)
const zoeVideo = p.locator('#o-figurines [data-post-video="vidzoe000001"]');
ok((await zoeVideo.locator("[data-barre-video]").count()) === 1 && (await zoeVideo.locator("[data-repondre-video]").count()) === 1, "la vidéo de Zoé : la barre des scènes (🎥 répondre)");
await p.locator('#o-figurines [data-video-figurine="vidzoe000001"]').click();
await p.waitForSelector('#o-figurines [data-post-video="vidzoe000001"] [data-video-sur-place]', { timeout: 10000 }).catch(() => null);
ok((await zoeVideo.locator("[data-video-sur-place]").count()) === 1 && new URL(p.url()).hash === "#figurines", "une vignette touchée : la vidéo se joue sur place, dans Figurines");
await p.goto(`${ALLUME}/collection?v=${Date.now()}#figurines`, { waitUntil: "networkidle" });
await pause(1500);
await p.screenshot({ path: `${D}/scene-du-jour-sam.png` });
const deborde = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
ok(deborde <= 0, `rien ne déborde (${deborde} px)`);
// 🧭 (menu à 4, lot L2) la scène de Zoé ⇄ leur conversation
const parler = p.locator(`#o-figurines [data-lui-parler="${ZOE.cle}"]`);
await parler.waitFor({ timeout: 20000 }).catch(() => null);
ok((await parler.count()) === 1 && (await p.locator("#o-figurines .scd-carte.moi [data-lui-parler]").count()) === 0, "« ✉️ Lui parler » dans la barre de la scène de Zoé (pas sous la sienne)");
await parler.click();
await p.waitForSelector(`[data-salon-du-duo="${ZOE.cle}"], .pr-plein`, { timeout: 20000 }).catch(() => null);
ok(new URL(p.url()).hash === "#proches" && (await p.locator(`[data-salon-du-duo="${ZOE.cle}"], .pr-plein`).count()) >= 1, `… leur conversation s'ouvre (${new URL(p.url()).hash})`);
if (!SOIR) {
  const saScene = p.locator("[data-sa-scene]");
  await saScene.waitFor({ timeout: 20000 }).catch(() => null);
  ok((await saScene.count()) === 1, "dans la conversation : « 🎭 Sa scène »");
  await saScene.click();
  await p.waitForFunction(() => location.hash === "#figurines", null, { timeout: 10000 }).catch(() => null);
  await p.locator("[data-salon-du-duo], .pr-plein").first().waitFor({ state: "detached", timeout: 10000 }).catch(() => null);
  // (l'ancre change d'un coup ; l'onglet suit au « hashchange », un instant après)
  await p.locator("#o-figurines").waitFor({ state: "visible", timeout: 10000 }).catch(() => null);
  const ou = { hash: new URL(p.url()).hash, ouverte: await p.locator("[data-salon-du-duo], .pr-plein").count(), cache: await p.locator("#o-figurines").isHidden() };
  ok(ou.hash === "#figurines" && ou.ouverte === 0 && !ou.cache, `… elle ramène à sa scène, dans Figurines, la conversation refermée (${JSON.stringify(ou)})`);
}
// ═══ ☀️ FAIRE SA SCÈNE, COMME UN UTILISATEUR (retour iPhone du 9/12 : l'ancienne feuille de l'humeur s'ouvrait) ═══
// Noé ouvre l'appli : la feuille du matin (« Comment tu te sens ce matin ? ») ou, dans l'onglet, les grandes tuiles des
// humeurs. Un toucher : sa scène prend vie dans l'onglet Figurines (🎬 lot SM1 : l'univers de l'humeur, les surprises, les
// grandes vignettes), « C'est ma scène → », « PARTAGER MA SCÈNE », « ✓ » ; jamais les mots écrits au nom des proches.
if (!SOIR) {
  const ctxF = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: IPHONE, isMobile: true, hasTouch: true });
  await ctxF.addCookies([{ name: "clikme_habitant", value: NOE.jeton, url: ALLUME }]);
  const f = await ctxF.newPage();
  f.on("pageerror", (e) => erreurs.push(String(e)));
  await f.goto(`${ALLUME}/collection?v=${Date.now()}#figurines`, { waitUntil: "networkidle" });
  const faire = f.locator("#o-figurines [data-faire-scene]");
  await faire.waitFor({ timeout: 20000 }).catch(() => null);
  ok((await faire.innerText().catch(() => "")).includes("Comment tu te sens aujourd’hui ?") && (await faire.locator(".scp-tuile").count()) === 8, "sans scène : « Comment tu te sens aujourd’hui ? » et huit grandes tuiles, dans l'onglet");
  // (retour iPhone du 11/12 : la feuille du matin s'ouvrait PAR-DESSUS l'onglet, qui pose déjà la question — plus jamais)
  await pause(4000);
  const feuille = f.locator(".rt-feuille.ouverte");
  ok((await feuille.count()) === 0, "sur l'onglet Figurines, la feuille du matin ne s'ouvre pas par-dessus (une seule fois la question)");
  await faire.locator('[data-humeur="joie"]').click();
  // 🎬 (lot SM1) sa scène prend vie : rien n'est encore parti
  const vie = f.locator("#o-figurines [data-scene-prend-vie]");
  await vie.waitFor({ timeout: 15000 }).catch(() => null);
  ok((await vie.locator('.scd-scene[data-decor="parc"]').count()) === 1, "« Joie » : sa scène prend vie au pique-nique du parc, son décor de départ");
  ok((await vie.locator('.scd-scene[data-photo] [data-decor-photo="parc"] img.scp-decor-photo').getAttribute("src").catch(() => "")) === "/collection/decors/parc.webp", "📸 le décor est une photo (sa version vide), sa figurine posée à sa place");
  ok((await vie.locator("[data-decor-choix]").count()) === 16 && (await vie.locator("[data-la-ou-je-suis]").count()) === 1, "📸 « Change d'univers » : seize décors photo et « Là où je suis »");
  ok((await f.locator("#o-figurines [data-envoyee]").count()) === 0, "rien n'est parti avant « Partager ma scène »");
  await vie.locator('[data-decor-choix="tokyo"]').click();
  await pause(300);
  ok((await vie.locator('.scd-scene[data-decor="tokyo"]').count()) === 1 && !(await vie.locator(".scd-scene").getAttribute("data-surprise")), "une vignette : un autre décor (Tokyo la nuit)");
  await vie.locator("[data-ta-touche]").click();
  await f.locator("[data-touches] [data-phrase-choix]").first().click();
  await f.locator("[data-touches] .scp-principal").click();
  await pause(400);
  ok((await vie.locator(".scp-bulle").innerText().catch(() => "")) === "Ça va ?", "« Ta touche » : sa phrase dans une bulle");
  await vie.locator("[data-c-est-ma-scene]").click();
  const partage = f.locator("#o-figurines [data-partage-scene]");
  await partage.waitFor({ timeout: 10000 }).catch(() => null);
  ok((await partage.innerText().catch(() => "")).includes("Qui veux-tu faire entrer dans ta scène ?"), "« C'est ma scène → » : qui veux-tu faire entrer dans ta scène ?");
  await partage.locator("[data-partager-scene]").click();
  const envoyee = f.locator("#o-figurines [data-envoyee]");
  await envoyee.waitFor({ timeout: 15000 }).catch(() => null);
  ok((await envoyee.innerText().catch(() => "")).includes("Ta scène est prête"), `un toucher : sa scène est faite (dans l'onglet)`);
  ok(new URL(f.url()).hash === "#figurines" && (await f.locator("#o-figurines .scd-carte.moi .scd-scene").count()) === 1, "elle se joue dans l'onglet Figurines");
  const maScene = f.locator("#o-figurines .scd-carte.moi");
  ok((await maScene.locator('.scd-scene[data-decor="tokyo"]').count()) === 1 && (await maScene.locator(".scp-bulle").innerText().catch(() => "")) === "Ça va ?", "elle est partie toute habillée : à Tokyo la nuit, avec sa phrase");
  await maScene.locator("[data-menu-scene]").click();
  ok((await maScene.locator("[data-modifier-scene]").count()) === 1, "« ⋯ » : « ✏️ Modifier ma scène », si on veut");
  ok(!(await feuille.isVisible().catch(() => false)), "la feuille du matin est fermée");
  const tout = await f.locator("body").innerText();
  ok(!/ont réagi à ton humeur|a un mot pour toi|TA FIGURINE/i.test(tout), "jamais l'ancienne feuille ni les mots écrits au nom des proches");
  await f.screenshot({ path: `${D}/scene-du-jour-faire.png` });
  // « Ton humeur » (Découvrir) mène aussi à sa scène, plus à l'ancienne feuille
  await f.goto(`${ALLUME}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "networkidle" });
  await f.evaluate(() => window.dispatchEvent(new Event("clikme-humeur-du-jour")));
  await f.waitForFunction(() => location.hash === "#figurines", null, { timeout: 10000 }).catch(() => null);
  ok(new URL(f.url()).hash === "#figurines" && !(await feuille.isVisible().catch(() => false)), "« Ton humeur » ouvre sa scène, pas l'ancienne feuille");
  await ctxF.close();
}
// ═══ 🔗 LA PAGE DU LIEN, SANS COMPTE (un autre téléphone) ═══
const ctxN = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: IPHONE, isMobile: true, hasTouch: true });
const n = await ctxN.newPage();
n.on("pageerror", (e) => erreurs.push(String(e)));
await n.goto(`${ALLUME}/scene/${lien.id}`, { waitUntil: "networkidle" });
ok((await n.locator(".scl-titre").innerText()).includes("Zoé t’attend dans sa scène du jour"), "le titre : « Zoé t’attend dans sa scène du jour »");
if (!SOIR) {
  await n.locator(".scl-prenom").fill("Inès");
  await n.locator('.scd-gestes button:has-text("Bisou")').click();
  await n.locator(".scd-ok").waitFor({ timeout: 10000 }).catch(() => null);
  ok((await n.locator(".scd-ok").innerText().catch(() => "")).includes("Tu es dans la scène de Zoé"), "un geste : « ✓ Tu es dans la scène de Zoé »");
  ok((await n.locator("[data-faire-figurine]").getAttribute("href")) === "/collection", "puis « ✨ Faire ma figurine », jamais obligatoire");
  await n.reload({ waitUntil: "networkidle" });
  ok((await n.locator(".scd-ok").count()) === 1, "revenue plus tard : elle est toujours dedans (son téléphone s'en souvient)");
}
await pause(1200);
await n.screenshot({ path: `${D}/scene-du-jour-lien.png` });
ok((await n.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "la page du lien ne déborde pas");
// ═══ 🌙 21 H : LE CLIP DU SOIR (lot SC3), sur une app où le soir est tombé (`CLIKME_SCENE_HEURE=0`) ═══
const { base: NUIT, arreter: arreterNuit } = process.env.BASE_NUIT ? { base: process.env.BASE_NUIT, arreter: () => {} } : await lancerSecondeApp({ port: 3823, env: { CLIKME_UNIVERS_POUR_TOUS: "1", CLIKME_MA_MAISON: "1", CLIKME_SCENE_HEURE: "0" } });
ok((await (await fetch(`${NUIT}/api/direct/scene`, { headers: { cookie: `clikme_habitant=${ZOE.jeton}` } })).json()).soir === true, "le soir : la journée est finie");
ok((await fetch(`${NUIT}/api/direct/scene`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${SAM.jeton}` }, body: JSON.stringify({ action: "entrer", cle: ZOE.cle, geste: "cafe" }) })).status === 409, "on n'entre plus dans une scène fermée");
const ctxZ = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctxZ.addCookies([{ name: "clikme_habitant", value: ZOE.jeton, url: NUIT }]);
const z = await ctxZ.newPage();
z.on("pageerror", (e) => erreurs.push(String(e)));
await z.goto(`${NUIT}/collection?v=${Date.now()}#figurines`, { waitUntil: "networkidle" });
// (le clip n'a de sens qu'avec des amis entrés dans la journée : l'essai les a fait entrer avant 21 h)
if (!SOIR) {
const clip = z.locator("#o-figurines [data-clip]");
await clip.waitFor({ timeout: 20000 }).catch(() => null);
ok((await clip.innerText().catch(() => "")).includes("Ta journée est prête : ton clip de 10 s, avec Léa"), `sous sa scène : « 🌙 Ta journée est prête » (${(await clip.innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 90)})`);
await clip.locator(".scd-entrer").click();
await clip.locator("video").waitFor({ timeout: 40000 }).catch(() => null);
const taille = await clip.locator("video").evaluate(async (v) => (await (await fetch(v.src)).blob()).size).catch(() => 0);
ok(taille > 10_000, `« ▶ Voir mon clip » : le téléphone le fabrique (${Math.round(taille / 1024)} ko)`);
ok((await clip.locator("button:has-text('Story ou WhatsApp')").count()) === 1, "puis « 📤 Story ou WhatsApp » et « 📌 Garder »");
await z.screenshot({ path: `${D}/scene-du-jour-clip.png` });
}
// (Tom : personne n'est entré dans sa scène — pas de clip, et aucun message triste)
const ctxT = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctxT.addCookies([{ name: "clikme_habitant", value: TOM.jeton, url: NUIT }]);
const t = await ctxT.newPage();
t.on("pageerror", (e) => erreurs.push(String(e)));
await t.goto(`${NUIT}/collection?v=${Date.now()}#figurines`, { waitUntil: "networkidle" });
await t.locator("#o-figurines .scd-carte.moi").waitFor({ timeout: 20000 }).catch(() => null);
const chezTom = await t.locator("#o-figurines").innerText().catch(() => "");
ok((await t.locator("#o-figurines .scd-carte.moi").count()) === 1 && (await t.locator("[data-clip]").count()) === 0 && !/personne|dommage|seul/i.test(chezTom), "personne n'est entré chez Tom : sa scène est gardée, pas de clip, aucun message triste");
arreterNuit();
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.join(" | ")})` : ""}`);
await b.close();
arreter();
console.log(echecs ? `\n${echecs} échec(s)` : "\nla scène du jour tient ✓");
process.exit(echecs ? 1 : 0);
