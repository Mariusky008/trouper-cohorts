// 🕵️ « QUI A FAIT ÇA ? », L'INTERROGATOIRE DU JOUR — lot FJ4 (`docs/univers/mini-serie.md` § 6 ; `lib/direct/qui-a-fait-ca.ts`,
// `qui-a-fait-ca-serveur.ts`, `app/api/direct/affaire`, `app/collection/qui-a-fait-ca.tsx`), contre le faux Supabase.
//
// Zoé, Léa et Sam sont à la même table (Mes bandes, la bande de potes) ; Max n'a pas de bande. L'affaire du jour est la
// même pour les trois. Avant 21 h : chacun son rôle en un toucher (Zoé se cache, Léa accuse) ; les autres voient
// seulement qu'il a choisi ; Zoé est prévenue quand Léa entre dans l'affaire, une fois ; on ne vote pas encore. À 21 h
// (une app où le soir est tombé, `CLIKME_SCENE_HEURE=0`) : les rôles et les rushes sortent, la bande vote (jamais
// pour soi), le verdict en têtes ; dans la page, « ▶ Voir l'interrogatoire », Pablito en sous-titre, puis le vote.
import crypto from "node:crypto";
import fs from "node:fs";
import { BASE, D, F, lancer, recus, telephone } from "./commun.mjs";
import { lancerSecondeApp } from "../seconde-app.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const img = (nom) => fs.readFileSync(`public/direct/double/${nom}.webp`);
const q8 = (h) => crypto.createHash("sha256").update(`clikme-talkie:qui:${h}`).digest("hex").slice(0, 8);
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const heureParis = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
// (ESSAI_JOUR=1 : l'app d'essai a son heure du clip à 23 h, pour essayer la journée même le soir)
const SOIR = process.env.ESSAI_JOUR === "1" ? false : heureParis >= 21;
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const MP4 = Buffer.from("00000018667479706d703432", "hex");

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const qui = (n, prenom) => ({ id: `af0af000-0000-4000-8000-0000000004${String(n).padStart(2, "0")}`, jeton: `jeton-qui-a-fait-ca-0000${String(n).padStart(2, "0")}`, prenom });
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
  await json(`${x.id}/majeur.json`, { le: new Date().toISOString(), adulte: true });
}
await semer(
  "clik_ma_figurine",
  GENS.map((x) => ({ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo-essai.jpg`, accord_le: new Date().toISOString(), neutre: `${x.id}/neutre-essai.webp`, prete_le: new Date().toISOString() })),
);
const telZoe = telephone("zoe-affaire");
await json(`notif/abonnes/${ZOE.id}.json`, { h: ZOE.id, ville: "dax", abonnements: [telZoe.abonnement], le: new Date().toISOString() });

const appel = async (base, x, chemin, corps) => {
  const r = await fetch(`${base}/api/direct/${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const affaire = async (x, base = BASE) => (await appel(base, x, "affaire")).affaire;

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// ═══ SANS BANDE : RIEN ═══
ok((await fetch(`${BASE}/api/direct/affaire`)).status === 403, "sans figurine : rien");
ok((await appel(BASE, MAX, "affaire")).affaire === null, "Max (pas de bande de potes) : pas d'affaire");
const cree = await appel(BASE, ZOE, "bande-amis", { action: "creer" });
const ID = cree.bande?.id;
ok(Boolean(ID) && (await affaire(ZOE)) === null, "Zoé seule à sa table : pas encore d'affaire");
await appel(BASE, LEA, "bande-amis", { action: "rejoindre", bande: ID });
await appel(BASE, SAM, "bande-amis", { action: "rejoindre", bande: ID });
// (les arrivées à la table ont déjà fait sonner Zoé : on les compte à part)
await pause(1500);
const dejaRecus = (await recus(telZoe)).length;

// ═══ L'AFFAIRE DU JOUR ═══
const a0 = await affaire(ZOE);
ok(a0?.jour === jour && a0.suspects?.length === 3 && /^Qui .+\?$/.test(a0.affaire?.titre ?? "") && a0.soir === SOIR, `trois à table : l'affaire du jour (« ${a0?.affaire?.titre} », soir : ${a0?.soir})`);
ok((await affaire(LEA))?.affaire?.cle === a0?.affaire?.cle && (await affaire(SAM))?.affaire?.cle === a0?.affaire?.cle, "la même affaire pour toute la table");
ok(!JSON.stringify(a0, (k, v) => (k === "image" || k === "video" ? undefined : v)).includes(ZOE.id), "jamais un compte, seulement les clés de la bande");

// ═══ AVANT 21 H : LES RÔLES ═══
const role = (x, r) => appel(BASE, x, "affaire", { action: "role", role: r });
// (Sam a choisi plus tôt : son rôle est déjà rangé)
await json(`bande/affaires/${ID}/${jour}/roles/${SAM.q}.json`, { role: "malin", le: new Date().toISOString() });
await deposer(`${ZOE.id}/serie/cache/video.mp4`, MP4, "video/mp4");
if (!SOIR) {
  ok((await role(ZOE, "danse")).statut === 400, "un rôle inconnu : refusé");
  ok((await role(MAX, "cache")).statut === 404, "Max (pas de bande) ne joue pas");
  const r1 = await role(ZOE, "cache");
  ok(r1.statut === 200 && r1.affaire?.monRole === "cache" && Boolean(r1.affaire?.suspects?.find((s) => s.moi)?.rush?.video), `Zoé se cache en un toucher (et voit déjà son rush) (${r1.statut} ${r1.error ?? ""})`);
  const vuL = await affaire(LEA);
  const zoeVueParLea = vuL?.suspects?.find((s) => s.q === ZOE.q);
  ok(zoeVueParLea?.pret === true && !zoeVueParLea.role && !zoeVueParLea.rush, "Léa voit que Zoé a choisi, pas lequel (la surprise est pour 21 h)");
  ok((await role(LEA, "accuse")).affaire?.monRole === "accuse", "Léa accuse");
  let n = [];
  for (let k = 0; k < 25 && n.length <= dejaRecus; k++) {
    n = await recus(telZoe);
    await pause(300);
  }
  const derniere = n[n.length - 1];
  ok(n.length === dejaRecus + 1 && derniere?.title === "🕵️ Léa est dans l’affaire du jour" && derniere?.url === "/collection#figurines", `Zoé est prévenue (« ${derniere?.title} »)`);
  ok((await role(LEA, "choc")).affaire?.monRole === "choc", "Léa change de rôle");
  await pause(1000);
  ok((await recus(telZoe)).length === dejaRecus + 1, "… et Zoé n'est pas prévenue une deuxième fois");
  ok((await appel(BASE, LEA, "affaire", { action: "voter", pour: ZOE.q })).statut === 409, "on ne vote pas avant 21 h");
} else {
  ok((await role(ZOE, "cache")).statut === 409, "après 21 h : les rôles sont fermés");
  await json(`bande/affaires/${ID}/${jour}/roles/${ZOE.q}.json`, { role: "cache", le: new Date().toISOString() });
  await json(`bande/affaires/${ID}/${jour}/roles/${LEA.q}.json`, { role: "choc", le: new Date().toISOString() });
}

// ═══ 21 H : L'INTERROGATOIRE ET LE VOTE (une app où le soir est tombé) ═══
const { base: NUIT, arreter: arreterNuit } = process.env.BASE_NUIT ? { base: process.env.BASE_NUIT, arreter: () => {} } : await lancerSecondeApp({ port: 3823, env: { CLIKME_UNIVERS_POUR_TOUS: "1", CLIKME_MA_MAISON: "1", CLIKME_SCENE_HEURE: "0" } });
const n0 = await affaire(LEA, NUIT);
const zoeLe = n0?.suspects?.find((s) => s.q === ZOE.q);
ok(n0?.soir === true && zoeLe?.role === "cache" && Boolean(zoeLe.rush?.video) && n0.suspects.find((s) => s.q === SAM.q)?.role === "malin" && !n0.coupables, "à 21 h : les rôles sortent, avec le rush de Zoé ; pas encore de verdict");
ok((await appel(NUIT, ZOE, "affaire", { action: "role", role: "malin" })).statut === 409, "les rôles sont fermés");
const voter = (x, pour) => appel(NUIT, x, "affaire", { action: "voter", pour });
ok((await voter(LEA, LEA.q)).statut === 400, "on ne vote pas pour soi");
ok((await voter(LEA, MAX.q)).statut === 400, "ni pour quelqu'un hors de la table");
const v1 = await voter(LEA, ZOE.q);
ok(v1.statut === 200 && v1.affaire?.monVote === ZOE.q && v1.affaire?.coupables?.join() === ZOE.q, "Léa accuse Zoé : elle est en tête");
const v2 = await voter(SAM, LEA.q);
ok(v2.affaire?.coupables?.length === 2, "Sam accuse Léa : égalité, deux coupables");
const v3 = await voter(SAM, ZOE.q);
const zoeAccusee = v3.affaire?.suspects?.find((s) => s.q === ZOE.q);
ok(v3.affaire?.coupables?.join() === ZOE.q && zoeAccusee?.accuse?.slice().sort().join() === [LEA.q, SAM.q].sort().join(), "Sam change d'avis : la bande accuse Zoé (les têtes de Léa et Sam, sans chiffre)");

// ═══ DANS LA PAGE : « ▶ VOIR L'INTERROGATOIRE », PUIS LE VOTE ═══
const erreurs = [];
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "clikme_habitant", value: ZOE.jeton, url: NUIT }]);
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(String(e)));
await p.goto(`${NUIT}/collection?v=${Date.now()}#figurines`, { waitUntil: "networkidle" });
const bloc = p.locator("#o-figurines [data-qui-a-fait-ca]");
await bloc.waitFor({ timeout: 20000 }).catch(() => null);
const texte = async (l) => (await l.innerText().catch(() => "")).replace(/\s+/g, " ").trim();
ok((await texte(bloc)).includes(a0?.affaire?.titre ?? "—"), `dans l'onglet Figurines : « Qui a fait ça ? » et l'affaire du jour (${(await texte(bloc)).slice(0, 80)})`);
await bloc.locator("[data-voir-interrogatoire]").click();
const film = bloc.locator("[data-interrogatoire]");
ok((await texte(film.locator(".qaf-pablito"))).includes(`Affaire du jour : ${a0?.affaire?.titre}`), "l'interrogatoire s'ouvre sur l'affaire, Pablito en sous-titre");
await film.click();
await pause(300);
ok((await film.locator("[data-plan]").count()) === 1 && /pointe du doigt|pointes du doigt|se cache|te caches|fait le malin|fais le malin|n’en revient pas|n’en reviens pas/.test(await texte(film.locator(".qaf-pablito"))), `chacun son tour, avec sa phrase (« ${await texte(film.locator(".qaf-pablito"))} »)`);
await p.screenshot({ path: `${D}/qui-a-fait-ca-interrogatoire.png` });
for (let k = 0; k < 6 && (await film.count()); k++) {
  await film.click().catch(() => null);
  await pause(250);
}
const vote = bloc.locator("[data-vote]");
await vote.waitFor({ timeout: 10000 }).catch(() => null);
ok((await texte(bloc.locator("[data-verdict]"))).includes("La bande t’accuse"), `le verdict en têtes (« ${await texte(bloc.locator("[data-verdict]"))} »)`);
ok(!/\d/.test(await texte(vote)), "aucun chiffre dans le vote");
await vote.locator('[data-voter="Léa"]').click();
await bloc.locator('[data-voter="Léa"].choisi').waitFor({ timeout: 8000 }).catch(() => null);
ok((await bloc.locator('[data-voter="Léa"].choisi').count()) === 1 && (await bloc.locator('[data-voter="moi"]').isDisabled()), "Zoé vote pour Léa (pas pour elle-même)");
await p.screenshot({ path: `${D}/qui-a-fait-ca-vote.png` });
<<<<<<< HEAD

// ═══ 📤 (lot FJ5) SA FIGURINE EN « GIF » : un de ses rushes, un mot, marqué ClikMe, fabriqué par le téléphone ═══
ok(((await appel(NUIT, MAX, "mes-rushes")).rushes ?? []).length === 0, "📤 Max n'a pas de rush : rien à envoyer");
await deposer(`${ZOE.id}/serie/malin/video.mp4`, fs.readFileSync("public/direct/ouverture/1.webm"), "video/webm");
const mesR = (await appel(NUIT, ZOE, "mes-rushes")).rushes ?? [];
ok(mesR.map((x) => x.cle).sort().join() === "cache,malin" && mesR.every((x) => /^https?:\/\//.test(x.video)), "📤 Zoé : ses deux rushes tournés, en adresses signées");
await p.goto(`${NUIT}/collection?v=${Date.now()}#figurines`, { waitUntil: "networkidle" });
const gif = p.locator("#o-figurines [data-envoyer-figurine]");
await gif.waitFor({ timeout: 20000 }).catch(() => null);
ok((await texte(gif)).includes("Envoie ta figurine"), "📤 « Envoie ta figurine » dans l'onglet Figurines");
await gif.locator("[data-ouvrir-gif]").click();
await gif.locator('[data-plan-gif="malin"]').click();
await gif.locator("[data-mot-gif]").fill("Même pas peur");
await gif.locator("[data-fabriquer-gif]").click();
const pret = gif.locator("[data-gif-pret] video");
await pret.waitFor({ timeout: 40000 }).catch(() => null);
const poids = await pret.evaluate(async (v) => (await (await fetch(v.src)).blob()).size).catch(() => 0);
ok(poids > 5_000, `📤 le téléphone la fabrique (${Math.round(poids / 1024)} ko), « 📤 Envoyer » et « ⬇️ Garder »`);
await p.screenshot({ path: `${D}/qui-a-fait-ca-gif.png` });
=======
>>>>>>> origin/main
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.join(" | ")})` : ""}`);
arreterNuit();
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\n« Qui a fait ça ? » tient ✓");
process.exit(echecs ? 1 : 0);
