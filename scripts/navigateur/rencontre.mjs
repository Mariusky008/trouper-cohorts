// 🤝 LA RENCONTRE DU JOUR (`docs/univers/rencontre-du-jour.md` ; `lib/direct/rencontre.ts`, `rencontre-serveur.ts`,
// `app/api/direct/rencontre-du-jour`, `app/collection/rencontre.tsx`), contre le faux Supabase.
//
// Zoé aime le sport et l'humour. Aujourd'hui, dans la salle d'une vidéo de sport : Léa (majeure, sport aussi) a planté une
// pancarte et choisi « Surcoté » ; Sam (proche de Zoé) a dit « Énorme » ; Max a 16 ans. Zoé rencontre Léa — jamais Sam
// (un proche), jamais Max. La carte joue les vrais mots de Léa ; Zoé n'a rien dit : « Et toi ? », un camp en un toucher,
// et sa figurine le dit. Puis sa réplique (Léa est prévenue, et la voit chez elle), « Ne plus voir », « Ne plus me faire
// rencontrer ». Le choix tient la journée ; rien n'est généré.
import crypto from "node:crypto";
import fs from "node:fs";
import { D, F, lancer, recus, telephone } from "./commun.mjs";
import { lancerSecondeApp } from "../seconde-app.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const img = (nom) => fs.readFileSync(`public/direct/double/${nom}.webp`);
const q8 = (h) => crypto.createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const maintenant = new Date().toISOString();
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

const qui = (n, prenom) => ({ id: `4e0c0000-0000-4000-8000-0000000007${String(n).padStart(2, "0")}`, jeton: `jeton-rencontre-du-jour-000${String(n).padStart(2, "0")}`, prenom });
const ZOE = qui(1, "Zoé");
const LEA = qui(2, "Léa");
const SAM = qui(3, "Sam");
const MAX = qui(4, "Max");
const GENS = [ZOE, LEA, SAM, MAX];
for (const x of GENS) x.q = q8(x.id);

await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const IMAGES = ["content", "reflechit", "pied/montre", "pied/viens"];
for (const [i, x] of GENS.entries()) {
  await deposer(`${x.id}/neutre-essai.webp`, img(IMAGES[i]), "image/webp");
  await json(`${x.id}/majeur.json`, { le: maintenant, adulte: x !== MAX });
  await json(`${x.id}/passions.json`, { passions: x === ZOE ? ["foot", "humour", "musique"] : ["foot", "cuisine", "series"], poids: {}, le: maintenant });
}
await semer("clik_ma_figurine", GENS.map((x) => ({ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo-essai.jpg`, accord_le: maintenant, neutre: `${x.id}/neutre-essai.webp`, prete_le: maintenant })));
// (Sam est un proche de Zoé)
await json(`${ZOE.id}/proches.json`, { ids: [SAM.id] });
// (les rushes de Léa et de Zoé, tournés une fois à l'inscription)
const RUSH = fs.readFileSync("public/direct/ouverture/1.webm");
// (tournés sur fond vert : `fond.json` — ceux d’avant, tournés dans le salon, ne sont jamais montrés ici)
for (const x of [ZOE, LEA])
  for (const c of ["d34", "g34", "debout", "rit"]) {
    await deposer(`${x.id}/serie/${c}/video.mp4`, RUSH, "video/webm");
    await json(`${x.id}/serie/${c}/fond.json`, { vert: true });
  }

// (la sélection du jour : une vidéo de sport, une d'humour)
const VID = "rcSport0001";
const v = (id, titre) => ({ id, titre, chaine: "Chaîne d’essai", duree: 120 });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "foot" ? [v(VID, "Le retourné de la dernière minute")] : t === "humour" ? [v("rcHumour001", "Le chat et le piano")] : [], le: maintenant });
// (ce qu'ils ont fait dans la salle de la vidéo, aujourd'hui)
const le = Date.now();
await json(`decouvrir/pancartes/adultes/${VID}/${LEA.q}.json`, { q: LEA.q, h: LEA.id, prenom: "Léa", figurine: null, texte: "Ce but, je l’ai revu dix fois", t: 74, le });
await json(`decouvrir/camps/adultes/${VID}/${LEA.q}.json`, { q: LEA.q, h: LEA.id, prenom: "Léa", figurine: null, camp: 2, le });
await json(`decouvrir/camps/adultes/${VID}/${SAM.q}.json`, { q: SAM.q, h: SAM.id, prenom: "Sam", figurine: null, camp: 1, le });
await json(`decouvrir/camps/adultes/${VID}/${MAX.q}.json`, { q: MAX.q, h: MAX.id, prenom: "Max", figurine: null, camp: 1, le });
const telLea = telephone("lea-rencontre");
await json(`notif/abonnes/${LEA.id}.json`, { h: LEA.id, ville: "dax", abonnements: [telLea.abonnement], le: maintenant });

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const { base: B, arreter } = process.env.BASE_ALLUMEE ? { base: process.env.BASE_ALLUMEE, arreter: () => {} } : await lancerSecondeApp({ env: { CLIKME_UNIVERS_POUR_TOUS: "1", CLIKME_MA_MAISON: "1" } });
const appel = async (x, corps) => {
  const r = await fetch(`${B}/api/direct/rencontre-du-jour`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};

// ═══ QUI ZOÉ RENCONTRE ═══
ok((await fetch(`${B}/api/direct/rencontre-du-jour`)).status === 401, "sans Mini-moi : rien");
const r0 = (await appel(ZOE)).rencontre;
ok(r0?.lui?.prenom === "Léa" && r0.video?.id === VID && r0.video.theme === "foot", `Zoé rencontre Léa, sur la vidéo de sport (pas Sam, un proche ; pas Max, 16 ans) (${r0?.lui?.prenom})`);
ok(r0?.lui?.replique?.source === "pancarte" && r0.lui.replique.texte === "Ce but, je l’ai revu dix fois" && r0.lui.replique.t === 74 && r0.lui.replique.camp === 2, "le Mini-moi de Léa dit SA pancarte (à 1:14), avec son camp");
ok(r0?.moi?.replique === null && r0.ensemble === null, "Zoé n'a rien dit : « Et toi ? »");
ok(r0?.decor === "salle" && r0.video.camps.join() === "🔥 Énorme,🥱 Surcoté" && r0.video.passion === "Sport", "le décor de la salle de sport, les camps du thème, « Sport, votre passion commune »");
ok(Boolean(r0?.lui?.rushes?.parle?.video) && Boolean(r0?.moi?.rushes?.rire?.video), "leurs rushes, tournés une fois (rien n'est généré)");
const sansAdresses = JSON.stringify(r0, (k, v) => (k === "image" || k === "video" || k === "src" ? undefined : v));
ok(!sansAdresses.includes(LEA.id) && !sansAdresses.includes(ZOE.id), "jamais un compte, seulement des clés (hors adresses signées des images)");
ok((await appel(ZOE)).rencontre?.lui?.cle === r0?.lui?.cle, "le choix tient la journée");
ok((await appel(MAX)).rencontre === null, "Max (16 ans) : pas de rencontre");

// ═══ 😂 RI À LA MÊME SECONDE (leurs vraies réactions du fil, à leur seconde) ═══
ok(!r0?.rireEnsemble, "pas encore de rire commun : rien");
await json(`decouvrir/salons-vus/adultes/${VID}/${LEA.q}.json`, { h: LEA.id, prenom: "Léa", vu: Date.now(), reactions: [{ t: 30, sorte: "coeur", le }, { t: 161.4, sorte: "rire", le }] });
await json(`decouvrir/salons-vus/adultes/${VID}/${ZOE.q}.json`, { h: ZOE.id, prenom: "Zoé", vu: Date.now(), reactions: [{ t: 30.2, sorte: "rire", le }, { t: 160.9, sorte: "rire", le }] });
const rr = (await appel(ZOE)).rencontre;
ok(rr?.rireEnsemble?.t === 160, `Zoé et Léa ont ri à la même seconde : 2:40 (un cœur contre un rire ne compte pas) (${JSON.stringify(rr?.rireEnsemble)})`);

// ═══ « ET TOI ? » : SON VRAI CAMP ═══
const c1 = await appel(ZOE, { action: "camp", camp: 1 });
ok(c1.statut === 200 && c1.rencontre?.moi?.replique?.source === "camp" && c1.rencontre.moi.replique.texte.includes("« Énorme »") && c1.rencontre.ensemble === "deux-camps", `Zoé choisit « Énorme » : son Mini-moi le dit (« ${c1.rencontre?.moi?.replique?.texte} »), pas du même avis`);

// ═══ SA RÉPLIQUE ═══
ok((await appel(ZOE, { action: "repondre", phrase: "" })).statut === 400, "une réplique vide : refusée");
const n0 = (await recus(telLea)).length;
const rep = await appel(ZOE, { action: "repondre", phrase: "Pas d’accord, mais j’aime ton style 😄" });
ok(rep.statut === 200 && rep.rencontre?.reponses?.length === 1 && rep.rencontre.reponses[0].de === "moi", "Zoé répond à Léa");
let n = [];
for (let k = 0; k < 25 && n.length <= n0; k++) {
  n = await recus(telLea);
  await pause(300);
}
ok(n[n.length - 1]?.title === "🤝 Zoé t’a répondu", `Léa est prévenue (« ${n[n.length - 1]?.title} »)`);
const chezLea = await appel(LEA);
const recue = chezLea.recues?.[0];
ok(recue?.recue === true && recue.lui?.prenom === "Zoé" && recue.moi?.replique?.texte === "Ce but, je l’ai revu dix fois" && recue.reponses?.[0]?.de === "lui", "chez Léa : « Zoé t’a répondu », la même scène vue de son côté");
const ret = await appel(LEA, { action: "repondre", de: recue?.lui?.cle, jour, phrase: "On en reparle demain ?" });
ok(ret.statut === 200 && ret.rencontre?.reponses?.length === 2, "Léa répond à son tour");
ok((await appel(ZOE)).rencontre?.reponses?.map((x) => x.de).join() === "moi,lui", "Zoé voit la réplique de Léa à la suite");

// ═══ DANS LA PAGE ═══
const erreurs = [];
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "clikme_habitant", value: ZOE.jeton, url: B }]);
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(String(e)));
await p.goto(`${B}/collection?v=${Date.now()}#figurines`, { waitUntil: "networkidle" });
// (🤝 depuis le lot PC16, le 18 décembre 2026 : l'onglet Figurines est la photo commentée ; la rencontre y est assise sur
// le fond de votre passion commune — `photo-commentee/rencontre-assise.tsx`, `docs/univers/figurines-photo.md` § 20)
const carte = p.locator("#o-figurines [data-rencontre-assise]").first();
await carte.waitFor({ timeout: 20000 }).catch(() => null);
const texte = async (l) => (await l.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
await carte.scrollIntoViewIfNeeded().catch(() => null);
ok((await texte(carte)).includes("Ta rencontre du jour") && (await texte(carte.locator(".rca-carton"))).includes("Le retourné de la dernière minute"), `dans l'onglet Mini-moi : « Ta rencontre du jour », le sujet (${(await texte(carte)).slice(0, 80)})`);
await p.screenshot({ path: `${D}/rencontre-sujet.png` });
// (ping-pong : la dernière phrase de chacun prend la place de sa réplique du jour)
ok((await texte(carte.locator(".pcm-bulle-auteur"))).includes("On en reparle demain ?") && (await texte(carte.locator(".pcm-bulle-invite"))).includes("j’aime ton style"), `les bulles : la dernière phrase de Léa, puis celle de Zoé (« ${await texte(carte.locator(".pcm-bulle-auteur"))} »)`);
await p.screenshot({ path: `${D}/rencontre-lea.png` });
ok((await carte.locator(".pcm-assis, .pcm-debout").count()) === 2, "les deux Mini-moi assis au bord de la photo");
ok(!/exemple/i.test(await texte(p.locator("#o-figurines"))), "jamais le mot « exemple »");
ok((await carte.locator(".pcm-asseoir", { hasText: "Répondre" }).count()) === 1, "« 🎤 Répondre » sous la carte");

// ═══ NE PLUS VOIR, NE PLUS ME FAIRE RENCONTRER ═══
ok((await appel(ZOE, { action: "masquer" })).statut === 200 && (await appel(ZOE)).rencontre === null, "« Ne plus voir Léa » : la carte s'en va");
ok((await appel(LEA, { action: "couper" })).statut === 200 && (await appel(LEA)).non === true, "Léa coupe les rencontres");
ok((await appel(LEA, { action: "remettre" })).statut === 200 && !(await appel(LEA)).non, "… et peut les remettre");

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.join(" | ")})` : ""}`);
arreter();
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLa rencontre du jour tient ✓");
process.exit(echecs ? 1 : 0);
