// ⚔️ LE DUEL ÉCLAIR, DANS UN VRAI NAVIGATEUR (un iPhone) : lancer et jouer son tour (lots D1 à D5 ; `duel-eclair.tsx`,
// `duel-eclair-serveur.ts` ; `docs/univers/suite.md`, 2.4 et 2.5), contre le faux Supabase et un faux YouTube.
//
// « Le chat et le piano » dure 8 s. Léa a trouvé ça pas drôle (😐). Sam arrive à la fin, choisit 😂, puis « ⚔️ Lancer mon
// propre duel » : ClikMe lui propose Léa, « ⚔️ Le défier ». Léa voit « ⚔️ Sam te défie sur ton 😐 » dans Activité, le
// lien ouvre la scène du duel, dans la salle de la vidéo (lot L2, suite : l'entrée « Sam ⚔️ Léa », les tours rejoués comme
// une petite émission) : elle joue une 🪧 pancarte. Sam rouvre le duel et joue 🎙 sa voix : les deux tours sont
// joués. Tom, qui a ri, passe chez Léa et donne un ❤️ à Sam (lot D4), et « 😂 Léa » ; un duel d'hier montre le résultat de 21 h (lot D5). Après 20 h (heure de Paris), les duels du jour sont finis : l'essai vérifie le refus, puis pose lui-même le duel
// (daté du lendemain) pour la suite.
// 👂 (R3) Sam réagit (😱) pendant la pancarte de Léa : Tom revoit les tours, la figurine de Sam fait sa vraie tête à sa
// seconde ; pendant la voix de Sam, Léa écoute sans émotion. ✋ À la fin, Tom « Répondre à Léa » : un nouveau défi.
// ❓ (R3b) Tom pose sa question à Léa ; elle s'affiche de son côté ; Léa y répond par écrit ; Tom revoit les tours :
// « ❓ La question de Tom », puis « 🪧 Léa répond à Tom ».
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const parisDu = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `4d4d4d4d-0000-4000-8000-0000004d83${String(n).padStart(2, "0")}`, jeton: `jeton-duel-nav-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
const TOM = qui(3, "Tom");
const GENS = [LEA, SAM, TOM];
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
const v = (id, titre) => ({ id, titre, chaine: "La chaîne d’essai", duree: 8, publiee: maintenant, vues: 1000 });
const VID = "dUelNav0001";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(VID, "Le chat et le piano")] : [], le: maintenant });
// (⚔️ lot E2 : la liste des duels d'hier, posée avant la première lecture du fil — ce serveur la garde six heures)
await json(`decouvrir/duels/adultes/jours/${parisDu(Date.now() - 86_400_000)}.json`, { l: [{ video: VID, id: "hier00duel01", le: Date.now() }] });
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
ok((await appel(LEA, "/api/direct/fil-videos", { action: "camp", id: VID, camp: 2 })).statut === 200, "(Léa a trouvé ça pas drôle)");
ok((await appel(TOM, "/api/direct/fil-videos", { action: "camp", id: VID, camp: 1 })).statut === 200, "(Tom a ri)");
const SOIR = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date())) >= 20;

// (un faux lecteur YouTube qui avance d'une seconde par seconde)
const FAUX_YT = `
window.YT = { Player: function (el, o) {
  const moi = { etat: -1, t0: 0 };
  const f = document.createElement("iframe");
  f.setAttribute("data-faux", o.videoId);
  el.replaceWith(f);
  const ev = o.events || {};
  const jouer = () => { moi.etat = 1; moi.t0 = Date.now(); ev.onStateChange && ev.onStateChange({ data: 1 }); };
  this.mute = () => {}; this.unMute = () => {}; this.isMuted = () => true; this.setVolume = () => {};
  this.playVideo = jouer;
  this.pauseVideo = () => { moi.etat = 2; ev.onStateChange && ev.onStateChange({ data: 2 }); };
  this.seekTo = () => { moi.t0 = Date.now(); };
  this.loadVideoById = () => { setTimeout(jouer, 30); };
  this.getPlayerState = () => moi.etat;
  this.getCurrentTime = () => (moi.etat === 1 ? (Date.now() - moi.t0) / 1000 : 0);
  this.destroy = () => { f.remove(); };
  setTimeout(() => ev.onReady && ev.onReady({ target: this }), 60);
} };
window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();
`;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "clikme_habitant", value: SAM.jeton, url: BASE }]);
await ctx.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
await ctx.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
await ctx.addInitScript(() => {
  try {
    window.localStorage.setItem("clikme-tuto-bienvenue", "1");
  } catch {
    /* rien */
  }
});
const p = await ctx.newPage();
const ctxL = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctxL.addCookies([{ name: "clikme_habitant", value: LEA.jeton, url: BASE }]);
await ctxL.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
await ctxL.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
await ctxL.addInitScript(() => {
  try {
    window.localStorage.setItem("clikme-tuto-bienvenue", "1");
  } catch {
    /* rien */
  }
});
const pL = await ctxL.newPage();
pL.on("pageerror", (e) => erreurs.push(String(e)));
p.on("pageerror", (e) => erreurs.push(String(e)));
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  return false;
};
const texte = async (loc) => (await loc.first().innerText({ timeout: 8000 }).catch(() => "")).replace(/\s+/g, " ").trim();

// ═══ SAM, À LA FIN DE LA VIDÉO ═══
const carte = p.locator(`article[data-video="${VID}"]`);
let vu = false;
for (let essai = 0; essai < 2 && !vu; essai++) {
  await p.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-decouvrir");
  vu = await attendre(async () => (await p.locator("[data-ecran-camps]").count()) === 1, 30000);
}
ok(vu, "la vidéo se termine : la carte se retourne");
const ecran = p.locator("[data-ecran-camps]");
await ecran.locator('[data-camp="1"]').click();
ok(await attendre(async () => (await ecran.locator("[data-camps-rejoint]").count()) === 1), "Sam choisit 😂");
const lancerDuel = ecran.locator("[data-lancer-duel]");
ok(await attendre(async () => (await lancerDuel.count()) === 1), "« ⚔️ Lancer mon « Qui a raison ? » »");
await lancerDuel.click();
const prop = p.locator("[data-proposition-duel]");
ok(await attendre(async () => (await prop.locator("[data-adversaire]").count()) === 1), "ClikMe trouve l'adversaire");
ok(/Léa/.test(await texte(prop.locator("[data-adversaire]"))), `… Léa, de l'autre camp (« ${await texte(prop.locator("[data-adversaire]"))} »)`);
await p.screenshot({ path: `${D}/duel-1-proposition.png` });
// (🤝 lot E4 : la case d'accord de partage, jamais cochée d'avance ; Sam la coche)
ok(!(await prop.locator("[data-case-accord] input").isChecked()), "🤝 la case d'accord de partage : jamais cochée d'avance");
await prop.locator("[data-case-accord] input").check();
await prop.locator("[data-defier]").click();

let duel;
if (SOIR) {
  ok(await attendre(async () => /s’arrêtent à 20 h/.test(await texte(prop.locator(".de-note")))), "après 20 h : « Les « Qui a raison ? » du jour s’arrêtent à 20 h »");
  // (le soir, l'essai pose le duel lui-même, daté du lendemain : la suite se vérifie à toute heure)
  const qLea = await prop.locator("[data-adversaire]").getAttribute("data-adversaire");
  const vueL = await appel(LEA, `/api/direct/fil-videos?video=${VID}`);
  const qSam = vueL.details?.camps?.cotes?.[0]?.qui?.find((x) => x.prenom === "Sam")?.q;
  await prop.locator("[data-fermer-duel]").click();
  const id = "soir00duel01";
  const demain = parisDu(Date.now() + 86_400_000);
  const cotes = vueL.details?.camps?.cotes ?? [];
  await json(`decouvrir/duels/adultes/${VID}/${id}.json`, {
    id, video: VID, titre: "Le chat et le piano", t: null, question: vueL.details?.camps?.question, camps: cotes.map((x) => ({ e: x.e, texte: x.texte })),
    a: { q: qSam, prenom: "Sam", figurine: null, camp: 1 }, b: { q: qLea, prenom: "Léa", figurine: null, camp: 2 }, jour: demain, le: Date.now(), tours: [], ha: SAM.id, hb: LEA.id,
  });
  for (const [x, role] of [[SAM, "a"], [LEA, "b"]]) await json(`${x.id}/duels.json`, { l: [{ id, m: "adultes", video: VID, titre: "Le chat et le piano", role, le: Date.now() }] });
  ok(Boolean(qLea && qSam && cotes.length === 2), "(le duel du soir est posé)");
  await new Promise((r) => setTimeout(r, 31_000)); // (les duels d'une vidéo sont gardés 30 s par serveur)
  duel = (await appel(LEA, `/api/direct/fil-videos?video=${VID}`)).details?.duels?.[0];
} else {
  ok(await attendre(async () => (await p.locator('[data-scene-duel][data-etat-duel="attend-b"]').count()) === 1), "Sam lance : la scène du duel, en attente de Léa");
  ok((await p.locator("[data-scene-duel]").evaluate((el) => Boolean(el.closest("article[data-pleine]")))) && (await p.locator("[data-gradin]").count()) === 0, "… dans la salle de la vidéo, à la place des fauteuils (plus de feuille en bas)");
  ok(await attendre(async () => /Défi envoyé à Léa : jusqu’à 20 h pour te répondre/.test(await p.evaluate(() => document.body.innerText))), "« ⚔️ Défi envoyé à Léa : jusqu’à 20 h pour te répondre. »");
  await p.screenshot({ path: `${D}/duel-2-envoye.png` });
  duel = (await appel(LEA, `/api/direct/fil-videos?video=${VID}`)).details?.duels?.[0];
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-lancer", id: VID, ouvert: true })).statut === 409, "un seul duel lancé par vidéo");
}
ok(duel?.etat === "attend-b" && duel?.aMoi === "b", "Léa : c'est à elle (l'adversaire d'abord)");
{
  // ═══ ⚔️ « MES DUELS » DANS MA MAISON (6 décembre 2026) : à moi seul, ce qui est en cours ═══
  const mL = (await appel(LEA, "/api/direct/fil-videos?mes-duels=1")).duels ?? [];
  const mS = (await appel(SAM, "/api/direct/fil-videos?mes-duels=1")).duels ?? [];
  const mT = (await appel(TOM, "/api/direct/fil-videos?mes-duels=1")).duels ?? [];
  ok(mL.length === 1 && mL[0].statut === "a-jouer" && mL[0].defie === true && mL[0].contre?.prenom === "Sam" && mL[0].lien === `/collection?duel=${VID}.${duel?.id}#decouvrir`, `Mes duels de Léa : Sam la défie, à elle de jouer (${JSON.stringify(mL[0] ?? {}).slice(0, 140)})`);
  ok(mS.length === 1 && mS[0].statut === "attend" && mS[0].contre?.prenom === "Léa" && !("ha" in mS[0]), "Mes duels de Sam : il attend Léa");
  ok(mT.length === 0, "Tom, qui ne joue pas : rien");
}
{
  // ═══ LÉA : L'INVITATION, PUIS SON TOUR ═══
  // (la cloche 🛎️ demande un compte et l'univers allumé : ce qu'Activité reçoit, puis le lien qu'elle donne)
  const act = await appel(LEA, "/api/direct/activite");
  const invit = act.duels?.[0];
  ok(act.duels?.length === 1 && act.nouveau >= 1, "Activité : l'invitation de Léa, comptée dans la cloche");
  ok(invit?.de === "Sam" && invit?.e === "😐" && invit?.titre === "Le chat et le piano", `… « ⚔️ Sam te défie sur ton 😐 » (${JSON.stringify(invit ?? {}).slice(0, 120)})`);
  const lien = `/collection?duel=${VID}.${invit?.id}#decouvrir`;
  await pL.goto(`${BASE}${lien}`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pL, "#o-decouvrir");
  const scene = pL.locator("[data-scene-duel]");
  ok(await attendre(async () => (await scene.locator("[data-entree-duel]").count()) === 1, 30000), "le lien ouvre la scène du duel dans la salle : l'entrée « Sam ⚔️ Léa »");
  ok(/Sam ⚔️ Léa/.test(await texte(scene.locator("[data-entree-duel]"))), `… « ${await texte(scene.locator("[data-entree-duel]"))} »`);
  ok(await attendre(async () => (await scene.locator('[data-mon-tour="b"]').count()) === 1, 10000), "… puis à Léa de jouer");
  ok(/Ton tour, le seul · jusqu’à 20 h/.test(await texte(scene.locator("[data-etat-texte]"))) && /Jusqu’à 20 h/.test(await texte(scene.locator("[data-delai-duel]"))), "… « Ton tour, le seul · jusqu’à 20 h », pas de chrono");
  ok(/Le camp de Sam/.test(await texte(scene.locator("[data-camp-adverse]"))), `… le camp de Sam en bulle (« ${await texte(scene.locator("[data-camp-adverse]"))} »)`);
  await scene.locator('[data-arme-direct="pancarte"]').click();
  await scene.locator("[data-pancarte-direct-texte]").fill("Le chat joue faux, c'est tout");
  ok((await scene.locator("[data-case-accord]").count()) === 1, "🤝 en relevant le défi : la case d'accord, elle aussi");
  await pL.screenshot({ path: `${D}/duel-4-pancarte.png` });
  await scene.locator("[data-lever-pancarte]").click();
  ok(await attendre(async () => (await scene.getAttribute("data-etat-duel")) === "attend-a"), "Léa joue sa 🪧 : à Sam");
  ok(await attendre(async () => (await pL.locator("[data-toast-direct]", { hasText: "Sam a jusqu’à 20 h pour répondre" }).count()) === 1, 2500), "… « ✓ Ton tour est joué · Sam a jusqu’à 20 h pour répondre »");
  ok(await attendre(async () => /le chat joue faux/i.test(await texte(scene.locator('[data-pancarte-direct="b"]'))), 5000), "… sa pancarte se lève au-dessus de son Mini-moi");
  ok(await attendre(async () => /Le chat joue faux/.test(await texte(scene.locator('[data-tour="b"]'))), 10000), "… puis elle reste sous son Mini-moi");
  ok((await appel(LEA, "/api/direct/fil-videos", { action: "duel-jouer", id: VID, duel: duel?.id, arme: "pancarte", texte: "Encore" })).statut === 409, "un seul tour chacun");
  // 🤝 (lot E4) Léa n'a pas coché : elle change d'avis depuis la scène
  const avantAccord = (await appel(LEA, `/api/direct/fil-videos?video=${VID}`)).details?.duels?.[0]?.accord;
  ok(avantAccord?.a === !SOIR && avantAccord?.b === false, `l'accord de chacun : Sam ${avantAccord?.a ? "oui" : "non"}, Léa non`);
  ok((await scene.locator("[data-mon-accord]").getAttribute("data-mon-accord")) === "non", "… « Hors de ClikMe : en silhouette, sans ta voix »");
  await scene.locator("[data-changer-accord]").click();
  ok(await attendre(async () => (await scene.locator("[data-mon-accord]").getAttribute("data-mon-accord")) === "oui"), "« Changer » : « ✓ Hors de ClikMe : ton Mini-moi et ta voix »");
  ok((await appel(TOM, "/api/direct/fil-videos", { action: "duel-accord", id: VID, duel: duel?.id, oui: true })).statut === 403, "un spectateur ne choisit pas pour eux");

  // ═══ SAM : SA VOIX (lot D3) ═══
  const r2 = await appel(SAM, `/api/direct/fil-videos?video=${VID}`);
  ok(r2.details?.duels?.[0]?.aMoi === "a", "Sam : son tour");
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-jouer", id: VID, duel: duel?.id, arme: "preuve", t: -3 })).statut === 400, "une preuve à une seconde fausse : refusée");
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-jouer", id: VID, duel: duel?.id, arme: "voix", son: "data:audio/webm;base64,AAAA", duree: 4 })).statut === 400, "une voix vide : refusée");
  await p.goto(`${BASE}/collection?duel=${VID}.${duel?.id}&v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-decouvrir");
  const sceneS = p.locator("[data-scene-duel]");
  ok(await attendre(async () => /le chat joue faux/i.test(await texte(sceneS.locator('[data-pancarte-direct="b"]'))), 30000), "Sam rouvre le duel : la pancarte de Léa se rejoue, comme une petite émission");
  ok(/En différé · Le tour de Léa/.test(await texte(sceneS.locator("[data-etat-texte]"))), `… « ${await texte(sceneS.locator("[data-etat-texte]"))} »`);
  // 👂 (R3) celui qui écoute réagit pour de vrai
  const rangS = sceneS.locator("[data-reagir-joueur]");
  ok((await rangS.count()) === 1 && /Réagis à son tour/.test(await texte(rangS)) && (await sceneS.locator("[data-reagir-salle]").count()) === 0, "👂 pendant le tour de Léa, Sam a sa rangée : « Réagis à son tour : »");
  await rangS.locator('[data-reagir-duel="surprise"]').click();
  ok(await attendre(async () => (await sceneS.locator('[data-joueur-direct="a"][data-reagit-ecoute="surprise"]').count()) === 1, 3000), "… un toucher : son Mini-moi fait sa vraie tête (😱), tout de suite");
  ok(await attendre(async () => (await p.locator("[data-toast-direct]", { hasText: "Tes réactions se rejouent pour la salle, à la seconde où tu les as eues" }).count()) === 1, 3000), "… « Tes réactions se rejouent pour la salle, à la seconde où tu les as eues »");
  ok(await attendre(async () => (await sceneS.locator('[data-mon-tour="a"]').count()) === 1, 12000), "… puis à lui");
  ok(/Le chat joue faux/.test(await texte(sceneS.locator('[data-tour="b"]'))), "… la pancarte de Léa est là");
  await sceneS.locator('[data-arme-direct="voix"]').click();
  ok((await sceneS.locator("[data-jouer-voix]").count()) === 0, "🎙 : rien ne part avant d'avoir parlé");
  await sceneS.locator("[data-voix-enregistrer]").click();
  ok(await attendre(async () => (await sceneS.locator('[data-voix-duel="micro"]').count()) === 1), "« Parle : ta vraie voix, 30 s au plus »");
  await p.waitForTimeout(2200);
  await p.screenshot({ path: `${D}/duel-5-voix.png` });
  await sceneS.locator("[data-voix-fini]").click();
  ok(await attendre(async () => (await sceneS.locator('[data-voix-duel="prete"]').count()) === 1), "« C’est dit » : réécouter ou recommencer");
  ok(/Réécouter · 0:0[23]/.test(await texte(sceneS.locator("[data-voix-reecouter]"))), `… « ${await texte(sceneS.locator("[data-voix-reecouter]"))} »`);
  await sceneS.locator("[data-jouer-voix]").click();
  ok(await attendre(async () => (await sceneS.getAttribute("data-etat-duel")) === "fini"), "Sam joue 🎙 sa voix : les deux tours sont joués");
  const mS2 = (await appel(SAM, "/api/direct/fil-videos?mes-duels=1")).duels ?? [];
  ok(mS2.length === 1 && mS2[0].statut === "vote", "Mes duels de Sam : « 🗳️ La salle vote jusqu’à 21 h »");
  const vueEc = (await appel(TOM, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: duel?.id })).salle ?? {};
  ok(vueEc.ecoutes?.b?.length === 1 && vueEc.ecoutes.b[0].cle === "surprise" && !vueEc.ecoutes.a, "👂 la salle reçoit la réaction de Sam pendant le tour de Léa (Léa n'a pas réagi au sien)");
  ok(!(vueEc.reactions ?? []).some((x) => x.prenom === "Sam"), "… elle ne s'envole pas de la bande : ce n'est pas une réaction de la salle");
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-bouger", id: VID, duel: duel?.id, reaction: "rire", moment: { de: "a", s: 1 } })).statut === 409, "un joueur ne réagit pas pendant son propre tour");
  const tourVoix = sceneS.locator('[data-tour="a"][data-arme-tour="voix"]');
  ok(await attendre(async () => /🎙 0:0[23]/.test(await texte(tourVoix)), 12000), `sa voix passe, puis s'écoute sous son Mini-moi (« ${await texte(tourVoix)} »)`);
  const r3 = await appel(LEA, `/api/direct/fil-videos?video=${VID}`);
  const tv = r3.details?.duels?.[0]?.tours?.find((x) => x.de === "a");
  ok(tv?.arme === "voix" && /^https?:\/\//.test(tv?.son ?? "") && tv?.duree >= 2, "Léa la reçoit : une adresse signée, sa durée");
  const son = tv?.son ? await fetch(tv.son) : null;
  ok(son?.ok && (await son.arrayBuffer()).byteLength > 1000, "… et la voix s'entend");
  await p.screenshot({ path: `${D}/duel-6-fini.png` });
  // ═══ 🚶 TOM, DANS LA SALLE (lot D4) ═══
  const ctxT = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
  await ctxT.addCookies([{ name: "clikme_habitant", value: TOM.jeton, url: BASE }]);
  await ctxT.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
  await ctxT.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
  await ctxT.addInitScript(() => {
    try {
      window.localStorage.setItem("clikme-tuto-bienvenue", "1");
    } catch {
      /* rien */
    }
  });
  const pT = await ctxT.newPage();
  pT.on("pageerror", (e) => erreurs.push(String(e)));
  // ⚔️ (lot D3a de « Découvrir simplifié » : « les duels passent totalement inaperçus ») dans le fil, sans lien : le
  // bandeau du duel bat sur la vidéo ; un toucher, il s'assoit et le regarde
  await pT.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pT, "#o-decouvrir");
  const carteT = pT.locator(`article[data-video="${VID}"]`);
  ok(await attendre(async () => (await carteT.count()) === 1, 15000), "(Tom ouvre le fil)");
  // (⚔️ lot D3c : « Le duel du moment », une carte du fil — leurs figurines face à face, leurs camps ; un toucher, le duel)
  // (après 20 h, l'essai pose le duel au lendemain, plus haut ; « Le duel du moment » ne montre que les duels du jour,
  // éteints après 20 h : le soir, la carte n'est pas là, et c'est juste)
  const dmT = pT.locator(`[data-duel-du-moment="${duel?.id}"]`);
  if (SOIR) {
    await new Promise((r) => setTimeout(r, 4000));
    ok((await dmT.count()) === 0, "⚔️ après 20 h : pas de « Le duel du moment » (les duels du jour sont finis)");
  } else {
    ok(await attendre(async () => (await dmT.count()) === 1, 15000), "⚔️ dans le fil : la carte « Le duel du moment »");
    ok(/Le duel du moment/i.test(await texte(dmT)) && /Sam/.test(await texte(dmT)) && /Léa/.test(await texte(dmT)) && (await dmT.locator("[data-dm-joueur]").count()) === 2, "… Sam et Léa face à face");
    await dmT.scrollIntoViewIfNeeded();
    await pT.screenshot({ path: `${D}/duel-6-duel-du-moment.png` });
    await dmT.locator("[data-duel-du-moment-voir]").click();
    ok(await attendre(async () => (await pT.locator("[data-scene-duel]").count()) === 1, 10000), "… « Regarder le duel » : la vidéo, et le duel ouvert");
  }
  await pT.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pT, "#o-decouvrir");
  ok(await attendre(async () => (await carteT.count()) === 1, 15000), "(Tom rouvre le fil)");
  await carteT.scrollIntoViewIfNeeded();
  const bandeauT = carteT.locator("[data-duel-bandeau]");
  ok(await attendre(async () => (await bandeauT.count()) === 1, 10000), "⚔️ dans le fil : le bandeau du duel, sur la vidéo");
  ok(/Sam contre Léa/.test(await texte(bandeauT)) && /Regarder/.test(await texte(bandeauT)), `… « ${(await texte(bandeauT)).replace(/\s+/g, " ")} »`);
  await pT.screenshot({ path: `${D}/duel-6a-bandeau.png` });
  await bandeauT.click();
  ok(await attendre(async () => (await pT.locator("[data-scene-duel]").count()) === 1, 10000), "… un toucher : il s'assoit, le duel se joue sous ses yeux");
  ok((await carteT.locator("[data-duel-bandeau]").count()) === 0, "… assis, plus de bandeau sur la vidéo");
  await pT.goto(`${BASE}/collection?duel=${VID}.${duel?.id}&v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pT, "#o-decouvrir");
  const sceneT = pT.locator("[data-scene-duel]");
  const salleT = sceneT.locator("[data-salle]");
  const teteT = sceneT.locator("[data-tete-direct]");
  ok(await attendre(async () => (await salleT.locator('[data-avec="a"][aria-pressed="true"]').count()) === 1, 30000), "Tom ouvre le duel : « Tu es avec qui ? », il est avec Sam (son camp)");
  ok(await attendre(async () => (await teteT.count()) === 1 && Number(await teteT.getAttribute("data-place")) > 58, 5000), "… sa tête dans la bande, du côté de Sam, personne en face");
  ok(Number(await sceneT.locator("[data-jauge-direct]").getAttribute("data-jauge-direct")) > 50, "… la jauge VS penche vers Sam");
  ok(!/\d/.test(`${await texte(sceneT.locator("[data-bande-direct]"))} ${await texte(salleT.locator("[data-avec-qui]"))}`), "… jamais un chiffre");
  ok(await attendre(async () => (await sceneT.getAttribute("data-emission")) === "fin", 20000), "… les deux tours se sont rejoués (la pancarte, puis la voix)");
  ok(/Vote jusqu’à 21 h/.test(await texte(sceneT.locator("[data-etat-texte]"))), "… « 🗳️ Vote jusqu’à 21 h »");
  // 👂 (R3) « ↻ Revoir les tours » : pendant la pancarte de Léa, Sam réagit à la seconde où il a réagi
  await sceneT.locator("[data-revoir-tours]").click();
  ok(await attendre(async () => (await sceneT.locator('[data-joueur-direct="a"][data-reagit-ecoute="surprise"]').count()) === 1, 8000), "👂 Tom revoit les tours : pendant la pancarte de Léa, le Mini-moi de Sam fait sa vraie tête (😱), à sa seconde");
  ok((await sceneT.locator('[data-envol-ecoute="😱"]').count()) === 1, "… l'émoji s'envole au-dessus de lui");
  await pT.screenshot({ path: `${D}/duel-6b-ecoute.png` });
  ok(await attendre(async () => /Le tour de Sam/.test(await texte(sceneT.locator("[data-etat-texte]"))), 12000) && (await sceneT.locator('[data-joueur-direct="b"][data-reagit-ecoute]').count()) === 0, "… pendant la voix de Sam, Léa écoute sans émotion inventée");
  ok(await attendre(async () => (await sceneT.getAttribute("data-emission")) === "fin", 20000), "… puis l'émission se termine");
  await salleT.locator('[data-avec="b"]').click();
  ok(await attendre(async () => (await salleT.locator('[data-avec="b"][aria-pressed="true"]').count()) === 1), "« Tu es avec qui ? » → Léa : Tom traverse");
  ok(await attendre(async () => (await pT.locator("[data-toast-direct]", { hasText: "Tu passes chez Léa · ta traversée s’ajoute à la salle" }).count()) === 1, 3000), "… « 🚶 Tu passes chez Léa · ta traversée s’ajoute à la salle »");
  ok(await attendre(async () => Number(await teteT.getAttribute("data-place")) < 42, 4000) && Number(await sceneT.locator("[data-jauge-direct]").getAttribute("data-jauge-direct")) < 50, "… sa tête traverse, la jauge penche vers Léa");
  await sceneT.locator('[data-coeur-direct="a"]').click();
  ok(await attendre(async () => (await sceneT.locator('[data-coeur-direct="a"][aria-pressed="true"]').count()) === 1), "« ❤️ » sous Sam : on peut aimer son tour sans être convaincu");
  ok(await attendre(async () => (await pT.locator("[data-toast-direct]", { hasText: "❤️ à Sam · personne d’autre ne voit combien" }).count()) === 1, 3000), "… « ❤️ à Sam · personne d’autre ne voit combien »");
  await pT.screenshot({ path: `${D}/duel-7-salle.png` });
  const vueS = await appel(SAM, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: duel?.id });
  ok(vueS.salle?.joueur === "a" && vueS.salle?.recus === 1, "Sam (le joueur) : « ❤️ 1 pour toi », lui seul");
  ok(vueS.salle?.passages?.[0]?.prenom === "Tom" && vueS.salle?.passages?.[0]?.vers === "b", "… et il voit « 🚶 Tom passe chez Léa »");
  const vueL2 = await appel(LEA, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: duel?.id });
  const vueT = (await appel(TOM, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: duel?.id })).salle ?? {};
  ok(vueL2.salle?.recus === 0 && !("recus" in vueT), "le nombre des ❤️ : jamais aux autres");
  // 🎬 (lot FJ5) leurs rushes dans la scène, s'ils sont tournés : Sam (« a », à gauche) parle vers la droite
  ok(!(await appel(TOM, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: duel?.id, vivantes: true })).salle?.rushes, "🎬 sans rushes tournés : la scène garde les Mini-moi");
  const MP4 = Buffer.from("00000018667479706d703432", "hex");
  await deposer(`${SAM.id}/serie/d34/video.mp4`, MP4, "video/mp4");
  await deposer(`${SAM.id}/serie/malin/video.mp4`, MP4, "video/mp4");
  await deposer(`${LEA.id}/serie/g34/video.mp4`, MP4, "video/mp4");
  const rushesVus = (await appel(TOM, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: duel?.id, vivantes: true })).salle?.rushes;
  ok(Boolean(rushesVus?.a?.parle?.video && rushesVus.a.gagne?.video && !rushesVus.a.perd && rushesVus.b?.parle?.video && !rushesVus.b.gagne), "🎬 Sam parle avec son rush « accuse vers la droite », Léa avec « parle vers la gauche » ; le malin du verdict pour Sam");
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-bouger", id: VID, duel: duel?.id, cote: "b" })).statut === 409, "un joueur ne traverse pas");
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-bouger", id: VID, duel: duel?.id, coeur: "a" })).statut === 409, "… ni ne se donne de ❤️");
  // 🏅 (lot D5) les mentions, jusqu'à 21 h
  await sceneT.locator("[data-mes-mentions]").click();
  const mention = sceneT.locator('[data-mention-direct="drole"] [data-pour="b"]');
  ok((await sceneT.locator("[data-mention-direct]").count()) === 3 && /Tes mentions \(jusqu’à 21 h\)/.test(await texte(sceneT.locator("[data-mentions-distance]"))), "Tom : « 🏅 Tes mentions (jusqu’à 21 h) », 😂 🎯 🤝");
  await mention.click();
  ok(await attendre(async () => (await mention.getAttribute("aria-pressed")) === "true"), "« 😂 Léa » : la plus drôle, pour Tom");
  ok(await attendre(async () => /Le verdict tombe à 21 h/.test(await texte(sceneT.locator("[data-merci-distance]"))), 3000), "… « ✓ Merci ! Le verdict tombe à 21 h ; demain, dans le fil : « ⚔️ Qui avait raison ? » »");
  await sceneT.locator("[data-fermer-mentions]").click();
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-bouger", id: VID, duel: duel?.id, mention: "drole", pour: "a" })).statut === 409, "un joueur ne donne pas de mention");
  ok(!(await appel(TOM, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: duel?.id })).salle?.resultat, "avant 21 h : pas de résultat");
  ok((await pT.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde chez Tom");

  // ❓ (R3b) Tom pose sa question à Léa
  const boutonQ = sceneT.locator("[data-question-bouton]");
  ok(await attendre(async () => (await texte(boutonQ)) === "❓ Une question", 5000), "❓ les deux tours joués : « ❓ Une question »");
  await boutonQ.click();
  const feuilleQ = pT.locator("[data-feuille-question]");
  ok(/Ta question, à qui \?/.test(await texte(feuilleQ)) && (await feuilleQ.locator("[data-question-a]").count()) === 2, "« ❓ Ta question, à qui ? » : Léa ou Sam");
  await feuilleQ.locator('[data-question-a="b"]').click();
  await feuilleQ.locator("[data-champ-question]").fill("Et si le chat chantait juste ?");
  await pT.screenshot({ path: `${D}/duel-7b-question.png` });
  await feuilleQ.locator("[data-envoyer-question]").click();
  ok(await attendre(async () => (await pT.locator("[data-toast-direct]", { hasText: "Ta question s’affiche dans la scène · Léa peut y répondre jusqu’à 21 h" }).count()) === 1, 5000), "… « ✓ Ta question s’affiche dans la scène · Léa peut y répondre jusqu’à 21 h »");
  const carteQ = sceneT.locator('[data-question-duel="b"]');
  ok(await attendre(async () => /❓ Tom demande à Léa/.test(await texte(carteQ)) && /Et si le chat chantait juste/.test(await texte(carteQ)), 5000), "… elle s'affiche du côté de Léa, pour tous");
  ok((await boutonQ.count()) === 0, "… une question par duel : le bouton s'en va");
  ok((await appel(TOM, "/api/direct/fil-videos", { action: "duel-question", id: VID, duel: duel?.id, a: "a", texte: "va voir https://chat.invalid" })).statut === 400, "une question avec un lien : refusée");
  ok((await appel(TOM, "/api/direct/fil-videos", { action: "duel-question", id: VID, duel: duel?.id, a: "a", texte: "Et toi Sam ?" })).statut === 409, "une deuxième question : refusée");
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-question", id: VID, duel: duel?.id, a: "b", texte: "Vraiment ?" })).statut === 409, "un joueur ne pose pas de question");
  const vueQL = (await appel(LEA, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: duel?.id })).salle ?? {};
  ok(vueQL.questions?.b?.[0]?.texte === "Et si le chat chantait juste ?" && vueQL.questions.b[0].prenom === "Tom" && !vueQL.questions.a, "Léa reçoit la question de Tom (à elle seule)");
  ok((await appel(SAM, "/api/direct/fil-videos", { action: "duel-reponse", id: VID, duel: duel?.id, question: vueQL.questions?.b?.[0]?.q, arme: "ecrit", texte: "Non" })).statut === 404, "Sam ne répond pas à une question posée à Léa");

  // ❓ Léa y répond, par écrit
  await pL.goto(`${BASE}/collection?duel=${VID}.${duel?.id}&v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pL, "#o-decouvrir");
  const sceneL = pL.locator("[data-scene-duel]");
  const boutonR = sceneL.locator("[data-repondre-questions]");
  ok(await attendre(async () => (await texte(boutonR)) === "❓ La salle te pose des questions", 40000), "Léa : « ❓ La salle te pose des questions »");
  await boutonR.click();
  const feuilleR = pL.locator("[data-feuille-reponse]");
  ok(/Tu réponds à une seule, jusqu’à 21 h/.test(await texte(feuilleR)) && (await feuilleR.locator("[data-question-choix]").count()) === 1, "… elle en choisit une, et répond une fois, jusqu'à 21 h");
  await feuilleR.locator("[data-question-choix]").first().click();
  await feuilleR.locator('[data-reponse-arme="ecrit"]').click();
  await feuilleR.locator("[data-champ-reponse]").fill("Il chante faux, et c’est ça le charme !");
  await pL.screenshot({ path: `${D}/duel-7c-reponse.png` });
  await feuilleR.locator("[data-envoyer-reponse]").click();
  ok(await attendre(async () => (await pL.locator("[data-toast-direct]", { hasText: "Ta réponse passe après les tours, pour toute la salle" }).count()) === 1, 5000), "« ✓ Ta réponse passe après les tours, pour toute la salle »");
  ok(await attendre(async () => /Tu as répondu · après les tours/.test(await texte(sceneL.locator('[data-question-duel="b"]'))), 5000), "… « ✓ Tu as répondu · après les tours »");
  ok((await appel(LEA, "/api/direct/fil-videos", { action: "duel-reponse", id: VID, duel: duel?.id, question: vueQL.questions?.b?.[0]?.q, arme: "ecrit", texte: "Encore" })).statut === 409, "une seule réponse");

  // ❓ Tom revoit : après les tours, la question, puis la réponse de Léa
  await sceneT.locator("[data-revoir-tours]").click();
  ok(await attendre(async () => /La question de Tom/.test(await texte(sceneT.locator("[data-etat-texte]"))), 25000) && (await sceneT.locator('[data-question-duel="b"].en-avant').count()) === 1, "Tom revoit les tours : puis « ❓ La question de Tom »");
  const sousL = sceneT.locator('[data-sous-direct="b"]');
  ok(await attendre(async () => /Léa répond à Tom/.test(await texte(sousL)) && /c’est ça le charme/.test(await texte(sousL)), 6000), `… puis « 🪧 Léa répond à Tom » (« ${await texte(sousL)} »)`);
  ok((await sceneT.locator('[data-joueur-direct="b"][data-parle="1"]').count()) === 1 && (await sceneT.locator("[data-reagir-salle]").count()) === 1, "… Léa s'avance ; la salle peut réagir à sa réponse comme à un tour");
  await pT.screenshot({ path: `${D}/duel-7d-la-reponse.png` });
  ok(await attendre(async () => (await sceneT.getAttribute("data-emission")) === "fin", 12000), "… puis l'émission se termine");

  // 🏁 (lot D5) un duel d'hier : la salle a voté à 21 h (posé par l'essai)
  const hier = parisDu(Date.now() - 86_400_000);
  const vueH = await appel(LEA, `/api/direct/fil-videos?video=${VID}`);
  const qSamH = vueH.details?.camps?.cotes?.[0]?.qui?.find((x) => x.prenom === "Sam")?.q;
  const qLeaH = vueH.details?.camps?.cotes?.[1]?.qui?.find((x) => x.moi)?.q;
  const idH = "hier00duel01";
  await json(`decouvrir/duels/adultes/${VID}/${idH}.json`, {
    id: idH, video: VID, titre: "Le chat et le piano", t: null, question: vueH.details?.camps?.question, camps: (vueH.details?.camps?.cotes ?? []).map((x) => ({ e: x.e, texte: x.texte })),
    a: { q: qSamH, prenom: "Sam", figurine: null, camp: 1 }, b: { q: qLeaH, prenom: "Léa", figurine: null, camp: 2 }, jour: hier, le: Date.now() - 86_400_000,
    tours: [{ de: "b", arme: "pancarte", texte: "Non", le: 1 }, { de: "a", arme: "pancarte", texte: "Si", le: 2 }], ha: SAM.id, hb: LEA.id,
  });
  // (⭐ lot E3 : dans les duels de Léa, comme le second tour l'aurait noté)
  await json(`${LEA.id}/duels.json`, { l: [{ id: idH, m: "adultes", video: VID, titre: "Le chat et le piano", role: "b", le: Date.now() - 86_400_000 }] });
  const place = (prenom, cote, de, mentions) => ({ h: "x", prenom, figurine: null, cote, ...(de ? { de, passe: Date.now() - 86_000_000 } : {}), mentions, le: 1 });
  await json(`decouvrir/duels/adultes/${VID}/salle-${idH}/spec0001.json`, place("Inès", "b", "a", { convaincant: "b", fairplay: "a" }));
  await json(`decouvrir/duels/adultes/${VID}/salle-${idH}/spec0002.json`, place("Nour", "b", null, { convaincant: "b", fairplay: "b" }));
  await json(`decouvrir/duels/adultes/${VID}/salle-${idH}/spec0003.json`, place("Paul", "a", null, { drole: "a" }));
  await json(`decouvrir/duels/adultes/${VID}/salle-${idH}/spec0004.json`, place("Zoé", "b", null, {}));
  // (Tom, qui n'a pas ouvert ce duel, reste assis dans la tribune de son camp : Sam. Sam 2 — Paul, Tom ; Léa 3)
  const resL = (await appel(LEA, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: idH })).salle;
  ok(resL?.ouvert === false && resL?.resultat?.bascule === "b", `après 21 h : la salle a basculé chez Léa (${JSON.stringify(resL?.resultat ?? {})})`);
  const mn = Object.fromEntries((resL?.resultat?.mentions ?? []).map((x) => [x.cle, x.pour.join()]));
  ok(mn.convaincant === "b" && mn.drole === "a" && mn.fairplay === "a,b", "… 🎯 Léa, 😂 Sam, 🤝 les deux");
  ok(resL?.pourMoi?.vus === 4 && resL?.pourMoi?.traverses?.map((x) => x.prenom).join() === "Inès", "Léa seule : 4 l'ont vu, elle a fait traverser Inès");
  const resT = (await appel(TOM, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: idH })).salle;
  ok(resT?.resultat?.bascule === "b" && !resT?.pourMoi, "Tom voit le résultat, pas le chiffre");
  ok((await appel(TOM, "/api/direct/fil-videos", { action: "duel-bouger", id: VID, duel: idH, cote: "a" })).statut === 409, "après 21 h, on ne traverse plus");
  await new Promise((r) => setTimeout(r, 31_000)); // (les duels d'une vidéo sont gardés 30 s par serveur)
  await pL.goto(`${BASE}/collection?duel=${VID}.${idH}&v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pL, "#o-decouvrir");
  const resultat = pL.locator('[data-scene-duel] [data-resultat="b"]');
  ok(await attendre(async () => (await resultat.count()) === 1, 30000), "Léa ouvre le duel d'hier : « 🏁 À 21 h, la salle a basculé chez toi »");
  ok(/À 21 h, la salle a basculé chez toi/.test(await texte(resultat.locator("h4"))), `… « ${await texte(resultat.locator("h4"))} », par-dessus la scène`);
  ok(/🎯 Le plus convaincant\s*(T\s*)?Toi/.test(await texte(resultat)), `… « ${await texte(resultat)} »`);
  ok(/👀 4 personnes ont vu ton « Qui a raison \? »/.test(await texte(pL.locator("[data-pour-moi]"))), "… « 👀 4 personnes ont vu ton « Qui a raison ? » », pour elle seule");
  await pL.screenshot({ path: `${D}/duel-8-resultat.png` });

  // 🎬 (phase 3, E1) l'épisode : il se lance tout seul, comme une story
  const ouvrirEp = pL.locator("[data-ouvrir-episode]");
  ok(/▶ L’épisode · 0:\d\d/.test(await texte(ouvrirEp)), `« ${await texte(ouvrirEp)} »`);
  await ouvrirEp.click();
  const ep = pL.locator(`[data-episode-duel="${idH}"]`);
  ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "generique", 5000), "l'épisode s'ouvre sur le générique");
  ok(/Ce chat|\?/.test(await texte(ep.locator("[data-plan-generique]"))) && /Sam/.test(await texte(ep)) && /Léa/.test(await texte(ep)), "… la question du camp en titre, Sam ⚔️ Léa");
  ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "tour" && (await ep.getAttribute("data-plan-de")) === "b", 6000), "tout seul, le tour de Léa (celle qui a été défiée) d'abord");
  ok(/^non$/i.test(await texte(ep.locator("[data-pancarte-episode]"))), "… sa pancarte, en grand");
  await pL.screenshot({ path: `${D}/duel-9-episode-tour.png` });
  await ep.locator("[data-suite-episode]").click();
  ok(await attendre(async () => (await ep.getAttribute("data-plan-de")) === "a"), "un toucher : le tour de Sam");
  await ep.locator("[data-suite-episode]").click();
  ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "salle"), "… la salle qui bascule");
  ok(await attendre(async () => /🚶 Inès passe chez Léa/.test(await texte(ep))), "… « 🚶 Inès passe chez Léa »");
  ok((await ep.locator('[data-tribune-episode="b"] .ep-tete').count()) >= 3, "… des têtes dans la tribune de Léa, jamais un chiffre");
  await ep.locator("[data-suite-episode]").click();
  ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "verdict"), "… le verdict");
  ok(/La salle a basculé chez Léa/i.test(await texte(ep)) && (await ep.locator("[data-mention-episode]").count()) === 3, "« La salle a basculé chez Léa » et les trois mentions");
  ok(/Et toi, tu serais dans quelle tribune/.test(await texte(ep)), "… « Et toi, tu serais dans quelle tribune ? »");
  ok(!/\b4\b/.test(await texte(ep)), "aucun chiffre de spectateurs dans l'épisode");
  await pL.screenshot({ path: `${D}/duel-10-episode-verdict.png` });
  // ↗ (lot E5) partager : la carte, la silhouette de Sam (pas d'accord), la vidéo verticale fabriquée sur le téléphone
  await pL.locator("[data-partager-episode]").click();
  const part = pL.locator("[data-partage-episode]");
  ok(await attendre(async () => (await part.count()) === 1), "↗ Partager : la feuille du partage");
  ok((await texte(part.locator("[data-carte-partage]"))) === "J’ai fait basculer la salle !" && /Et toi, tu serais dans quelle tribune/.test(await texte(part)), "… « J'ai fait basculer la salle ! · Et toi, tu serais dans quelle tribune ? »");
  ok((await part.getAttribute("data-silhouette")) === "a" && /Sam n’a pas coché l’accord/.test(await texte(part.locator("[data-avertir-silhouette]"))), "… Sam n'a pas coché : silhouette, sans sa voix");
  await part.locator("[data-preparer-video]").click();
  ok(await attendre(async () => /Ta vidéo se prépare/.test(await texte(part.locator("[data-video-prepare]"))), 5000), "« Ta vidéo se prépare… »");
  ok(await attendre(async () => Number((await part.locator("[data-video-prete]").getAttribute("data-video-prete").catch(() => "0")) || 0) > 5000, 60000), "… la vidéo verticale est prête");
  const dims = await part.locator("video[data-video-prete]").evaluate((v) => new Promise((ok) => (v.readyState >= 1 ? ok([v.videoWidth, v.videoHeight]) : v.addEventListener("loadedmetadata", () => ok([v.videoWidth, v.videoHeight]), { once: true }))));
  ok(dims[0] === 720 && dims[1] === 1280, `… en 720 × 1280 (${dims.join(" × ")})`);
  ok((await part.locator("[data-enregistrer-video]").getAttribute("download"))?.startsWith("clikme-"), "… « ↓ Enregistrer la vidéo »");
  await pL.screenshot({ path: `${D}/duel-12-partage.png` });
  await part.getByRole("button", { name: "Fermer" }).click();
  await pL.locator("[data-revoir-episode]").click();
  ok(await attendre(async () => (await ep.getAttribute("data-plan")) === "generique"), "↻ Revoir : depuis le début");
  await pL.locator("[data-retour-duel]").click();
  ok(await attendre(async () => (await ep.count()) === 0 && (await pL.locator("[data-scene-duel]").count()) === 1), "⚔️ Le duel : retour sur la scène");

  // ⚔️ (lot E2) le lendemain, dans le fil : « ⚔️ Débat terminé »
  const autourL = (await appel(LEA, "/api/direct/fil-videos?autour=1")).autour;
  ok(autourL?.debats?.[0]?.duel?.id === idH && autourL.debats[0].salle?.resultat?.bascule === "b", "Léa (une des joueuses) : le débat d'hier dans ce qui vit autour du fil");
  await pL.goto(`${BASE}/collection?v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pL, "#o-decouvrir");
  const carteD = pL.locator(`[data-debat="${idH}"]`);
  ok(await attendre(async () => (await carteD.count()) === 1, 30000), "la carte « ⚔️ Qui avait raison ? » dans le fil");
  ok(/⚔️ Qui avait raison \?/.test(await texte(carteD)) && /La salle a basculé chez Léa/i.test(await texte(carteD.locator("[data-verdict-debat]"))), "… « La salle a basculé chez Léa »");
  ok(/(Inès|Nour|Zoé|Paul|Tom).* dans la salle/.test(await texte(carteD.locator("[data-etaient-la]"))), `… « ${await texte(carteD.locator("[data-etaient-la]"))} »`);
  // (🗳️ lot L3 : Léa est une des joueuses — « Et tes potes ? » et son compteur, à elle seule et à Sam)
  ok((await carteD.locator("[data-potes-joueurs]").count()) === 1 && /🗳️ Et tes potes \?|🏁 Les potes/.test(await texte(carteD.locator("[data-potes-joueurs]"))), `… « ${await texte(carteD.locator("[data-potes-joueurs]"))} » (à elle, une des joueuses)`);
  const horsPotes = await carteD.evaluate((el) => {
    const c = el.cloneNode(true);
    c.querySelector("[data-potes-joueurs]")?.remove();
    // (détachée, la copie n'est pas rendue : ses styles compteraient dans son texte)
    for (const x of c.querySelectorAll("style")) x.remove();
    return (c.textContent ?? "").replace(/\s+/g, " ");
  });
  ok(!/\d/.test(horsPotes.replace(/21 h|0:\d\d/g, "")), "… et ailleurs, jamais un chiffre (sauf l'heure et la durée)");
  await carteD.scrollIntoViewIfNeeded();
  await pL.screenshot({ path: `${D}/duel-11-debat-termine.png` });
  await carteD.locator("[data-regarder-debat]").click();
  ok(await attendre(async () => (await pL.locator(`[data-episode-duel="${idH}"]`).getAttribute("data-plan").catch(() => "")) === "generique", 5000), "« ▶ Regarder l’épisode » : il se lance");
  await pL.locator("[data-fermer-episode]").click();

  // ⭐ (lot E3) « Mes moments forts » : l'épisode rangé avec Sam, à Léa seule
  const etagereL = (await appel(LEA, "/api/direct/fil-videos?episodes=1")).groupes ?? [];
  ok(etagereL.length === 1 && etagereL[0].avec?.prenom === "Sam" && etagereL[0].moi === "Léa" && etagereL[0].episodes?.[0]?.duel?.id === idH, `Léa : « Léa et Sam · 1 épisode » (${JSON.stringify(etagereL.map((g) => [g.moi, g.avec?.prenom, g.episodes?.length]))})`);
  ok(etagereL[0]?.episodes?.[0]?.salle?.resultat?.bascule === "b", "… avec son verdict");
  ok(!((await appel(TOM, "/api/direct/fil-videos?episodes=1")).groupes ?? []).length, "Tom (spectateur) : rien sur son étagère");

  // ↗ (lot E6) l'amie qui arrive par le lien : la page du débat, sans compte
  const ctxV = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
  const pV = await ctxV.newPage();
  pV.on("pageerror", (e) => erreurs.push(String(e)));
  await pV.goto(`${BASE}/debat/a.${VID}.zzzzzzzzzzzz`, { waitUntil: "domcontentloaded" });
  ok((await pV.locator("[data-debat-efface]").count()) === 1 && (await pV.locator('a[href="/collection#decouvrir"]').count()) === 1, "un lien faux : « Ce débat n’est plus là. », et une suite (jamais de cul-de-sac)");
  await pV.goto(`${BASE}/debat/a.${VID}.${idH}`, { waitUntil: "domcontentloaded" });
  const db = pV.locator(`[data-debat-ouvert="${idH}"]`);
  ok(await attendre(async () => (await db.getAttribute("data-pret").catch(() => "")) === "1", 30000), "le lien mène directement au débat, sans compte");
  ok(/Sam et Léa : qui a raison \?/.test(await texte(db)) && /La salle a basculé chez Léa/i.test(await texte(db.locator("[data-jouer-episode]"))), "… « Sam et Léa : qui a raison ? », le verdict");
  ok(!/Inès|Nour|Zoé|Paul|Tom/.test(await texte(db)), "… la salle sans nom (les spectateurs n'ont rien accepté)");
  // (🗳️ lot L3 : « Et tes potes ? », jusqu'à aujourd'hui 21 h pour un duel d'hier — après, le vote des potes est fermé)
  const potesOuverts = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date())) < 21;
  ok(/🗳️ Et tes potes \? Qui a raison \?/.test(await texte(db)), "« 🗳️ Et tes potes ? Qui a raison ? »");
  if (potesOuverts) {
    ok(/Pas besoin de compte/.test(await texte(db)), "… pas besoin de compte");
    await db.locator('[data-tribune-debat="a"]').click();
    ok(await attendre(async () => (await db.getAttribute("data-ma-tribune")) === "a"), "elle vote pour Sam : sa silhouette s'assoit");
    ok((await db.locator('[data-potes-tetes="a"] i.moi').count()) === 1, "… sa tête, chez Sam");
    ok(/✓ Ta silhouette s’assoit chez Sam/.test(await texte(db.locator("[data-assis]"))), "… « ✓ Ta silhouette s’assoit chez Sam »");
  } else ok(/Le vote des potes est fermé/.test(await texte(db)) && (await db.locator("[data-tribune-debat]").count()) === 0, "après 21 h : le vote des potes est fermé");
  ok((await db.locator("[data-creer-figurine]").getAttribute("href")) === "/collection" && /Créer mon Mini-moi/.test(await texte(db.locator("[data-creer-figurine]"))) && /1 minute, un selfie/.test(await texte(db.locator("[data-creer-figurine]"))), "« ✨ Créer mon Mini-moi · 1 minute, un selfie »");
  ok(((await appel(LEA, "/api/direct/fil-videos", { action: "duel-salle", id: VID, duel: idH })).salle?.resultat?.bascule) === "b", "le verdict de 21 h ne bouge pas");
  await pV.screenshot({ path: `${D}/duel-13-lien.png` });
  await db.locator("[data-jouer-episode]").click();
  const epV = pV.locator(`[data-episode-duel="${idH}"]`);
  ok(await attendre(async () => (await epV.getAttribute("data-plan")) === "generique", 8000), "un toucher : l'épisode se joue");
  ok((await epV.locator("[data-plan-generique] [data-silhouette]").count()) === 2, "… sans leur accord, Sam et Léa sont des silhouettes");
  await pV.reload({ waitUntil: "domcontentloaded" });
  await attendre(async () => (await pV.locator("[data-debat-ouvert]").getAttribute("data-pret").catch(() => "")) === "1", 30000);
  if (potesOuverts) ok(await attendre(async () => (await pV.locator("[data-debat-ouvert]").getAttribute("data-ma-tribune")) === "a", 30000), "elle revient : son vote est gardé (sans compte)");
  ok(!/exemple/i.test(await pV.evaluate(() => document.body.innerText)), "jamais le mot « exemple » sur la page du débat");
  await ctxV.close();

  const r4 = await appel(LEA, "/api/direct/activite");
  ok(!(r4.duels ?? []).length, "Activité : plus d'invitation");
  ok((await pL.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde chez Léa");
  ok(!/exemple/i.test(await pL.evaluate(() => document.body.innerText)), "jamais le mot « exemple » chez Léa");

  // ✋ (R3) « Répondre à Léa » : Tom défie la joueuse de l'autre camp, sur ce moment (à la fin : le défi crée une invitation)
  await pT.goto(`${BASE}/collection?duel=${VID}.${duel?.id}&v=${Date.now()}#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(pT, "#o-decouvrir");
  const sceneT2 = pT.locator("[data-scene-duel]");
  ok(await attendre(async () => (await sceneT2.getAttribute("data-emission")) === "fin", 30000), "Tom revient : les tours se rejouent jusqu'au bout");
  const parole = sceneT2.locator("[data-parole-duel]");
  if (SOIR) ok((await parole.count()) === 0, "après 20 h : pas de « ✋ Répondre à … » (les défis du jour sont finis)");
  else {
    ok(await attendre(async () => (await texte(parole)) === "✋ Répondre à Léa", 5000) && (await parole.getAttribute("data-parole-duel")) === "b", "✋ hors des tours : « Répondre à Léa », la joueuse de l'autre camp");
    await parole.click();
    const feuille = pT.locator("[data-feuille-parole]");
    ok(/Défie Léa sur ce moment/.test(await texte(feuille)) && /Léa est dans l’autre camp que toi/.test(await texte(feuille)), "« ✋ Tu veux répondre ? » : défier Léa sur ce moment, la règle du défi");
    await pT.screenshot({ path: `${D}/duel-14-parole.png` });
    await feuille.locator("[data-defier-parole]").click();
    ok(await attendre(async () => (await feuille.count()) === 0, 8000), "« ⚔️ Défier Léa » : le défi part");
    const neuf = ((await appel(TOM, `/api/direct/fil-videos?video=${VID}`)).details?.duels ?? []).find((x) => x.a?.moi && x.b?.prenom === "Léa");
    ok(Boolean(neuf) && neuf.id !== duel?.id && neuf.t === (duel?.t ?? null), "… un nouveau « Qui a raison ? » : Tom contre Léa, sur le même moment");
  }
}

ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");
ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot « exemple »");
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLe duel éclair : tout est bon");
process.exit(echecs ? 1 : 0);
