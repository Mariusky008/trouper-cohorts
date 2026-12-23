// 🛋️ LA SALLE D'UNE VIDÉO, EN DIRECT, SUR UN IPHONE (lot FV2 ; `app/collection/fil-videos.tsx`,
// `docs/univers/fil-videos.md`). Il tourne contre le faux Supabase, jamais contre la vraie base, avec un faux lecteur
// YouTube qui avance d'une seconde par seconde. Hugo et Sam, sur leur téléphone, passent par les routes.
//
// Léa ouvre le fil (`?fil=videos`). Sur la vidéo qui joue :
// - Hugo entre dans la salle : « 🔴 1 dedans » sur « 🛋️ Entrer », « Hugo est dans la salle » ;
// - elle touche la rangée : la salle se déplie, elle y est assise au premier rang, Hugo brille ; Hugo la voit entrer ;
// - Hugo dit un mot : il arrive en direct sur la vidéo, et en bulle au-dessus de son fauteuil ; il réagit : en direct, et dans son
//   fauteuil sa figurine prend la tête du rire, puis reprend la sienne (30 novembre 2026, le soir) ;
// - Sam regarde sans entrer : « 👀 1 autre regarde, sans entrer » ; puis il entre : « 👋 Sam vient d’entrer dans la salle » ;
// - 🛋️ (lot L1, la salle vivante) : « 🛋️ 2 ici · … places libres », une place libre en vrai fauteuil « ＋ Inviter » ; la
//   réaction de Hugo prend la scène en grand, puis la salle se tourne vers lui ; elle rit à la même seconde que lui : ils
//   montent ensemble (« 🫶 Au même moment »), le fil de lumière, « 😂 Hugo a ri avec toi » ; elle applaudit, il s'énerve à
//   la même seconde : « ⚡ … la salle se coupe en deux » ; « 🔥 Tu as réagi à un passage qui divise » attend la fin de la
//   vidéo (la partie 1 du 1er décembre), avec « ⏪ Revoir 0:40 » ;
// - 🌬️ (la partie 1 du 1er décembre, la salle respire) : chacun respire à son rythme ; Hugo rit et prend la scène, Sam
//   s'étonne juste après : sa réaction attend son tour, puis passe dans son fauteuil (1,5 s, « 😱 0:09 ») ; 🗂️ le mot de
//   Hugo et sa pancarte passent sous les fauteuils avec leur seconde, « ⏪ » relance la vidéo deux secondes avant ;
// - 🎚️ (la partie 1 du 1er décembre, la courbe des émotions) : la salle ouverte, sous la vidéo, la courbe remplace la barre
//   (trois personnes ont déjà réagi à la vidéo) ; un toucher rejoue ce moment ; sa réaction et celles de Hugo y poussent ;
//   repliée, la barre revient ; sur une vidéo où personne n'a réagi, la courbe est là quand même et sa réaction y pousse ;
// - 🌅 (la partie 1 du 1er décembre, l'ambiance autour des fauteuils) : le 😂 de Hugo allume la salle, derrière les
//   fauteuils, jamais sur la vidéo ; repliée puis rouverte, la salle est au calme ;
// - « ▲ Replier la salle » : la salle se range, elle y reste (« 🛋️ La salle ») ;
// - elle glisse à la vidéo suivante : quelques secondes après, Hugo ne la voit plus dans la salle ;
// - l'appli en arrière-plan : elle sort tout de suite.
// Ni débordement, ni erreur, ni le mot interdit.
import crypto from "node:crypto";
import sharp from "sharp";
import { BASE, D, F, fermerPablito, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const jour = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `f2f2f2f2-0000-4000-8000-0000000fn0${n}`, jeton: `jeton-fil-salle-nav-0${n}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
const SAM = qui(3, "Sam");
const maintenant = new Date().toISOString();
await semer("human_habitants", [LEA, HUGO, SAM].map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of [LEA, HUGO, SAM]) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant }]);
}
await json(`${LEA.id}/proches.json`, { ids: [HUGO.id] });
await json(`${HUGO.id}/proches.json`, { ids: [LEA.id] });
const V = "fsHumo00001";
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(V, 5000)] : t === "foot" ? [v("fsFoot00001", 900), v("fsFoot00002", 800)] : [], le: maintenant });

// (🎚️ trois personnes ont déjà réagi à la vidéo — la frise et la courbe des émotions : 😂 à 0:12, ❤️ à 1:00, 😂 à 1:40)
const LIGNE = (q, t, cle) => ({ maison: "adultes", video: V, q, t, cle, le: Date.now() - 3_600_000 });
await semer("clik_reactions_secondes", [LIGNE("avant001", 12, "rire"), LIGNE("avant002", 13, "rire"), LIGNE("avant001", 60, "coeur"), LIGNE("avant002", 61, "coeur"), LIGNE("avant003", 62, "coeur"), LIGNE("avant002", 100, "rire"), LIGNE("avant003", 101, "rire")]);
const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const salleDe = async (x) => (await appel(x, `${ROUTE}?salle=${V}`)).salle;
// (🎭 lot FV10 : les expressions de Léa, faites à l'ouverture de l'appli — sa figurine vivante fera la tête de l'émotion)
const empreinte = (chemin) => crypto.createHash("sha1").update(chemin).digest("hex").slice(0, 16);
// (🎭 30 novembre 2026, le soir : celles de Hugo aussi — sa tête prendra l'émotion, dans son fauteuil, quand il réagit)
const lireJ = async (chemin) => (await fetch(`${STOCK}/figurines-clients/${chemin}`)).json().catch(() => null);
for (const x of [LEA, HUGO]) {
  await fetch(`${BASE}/api/direct/ma-figurine`, { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  for (let k = 0; k < 150 && !(await lireJ(`${x.id}/calques/${empreinte(`${x.id}/perso/v1/assise.png`)}-expressions.json`))?.le; k++) await new Promise((fini) => setTimeout(fini, 400));
}

const FAUX_YT = `
window.__yt = [];
window.YT = { Player: function (el, o) {
  const moi = { id: o.videoId, muet: true, etat: -1, parti: false, t0: 0 };
  window.__yt.push(moi);
  const f = document.createElement("iframe");
  f.setAttribute("data-faux", o.videoId);
  el.replaceWith(f);
  const ev = o.events || {};
  // (comme le vrai : « playVideo » pendant qu'elle joue la laisse où elle en est — après un « seekTo », par exemple)
  const jouer = () => { if (moi.etat !== 1) moi.t0 = Date.now(); moi.etat = 1; ev.onStateChange && ev.onStateChange({ data: 1 }); };
  this.mute = () => { moi.muet = true; };
  this.unMute = () => { moi.muet = false; };
  this.isMuted = () => moi.muet;
  this.setVolume = () => {};
  this.playVideo = jouer;
  this.pauseVideo = () => { moi.etat = 2; ev.onStateChange && ev.onStateChange({ data: 2 }); };
  this.seekTo = (s) => { moi.t0 = Date.now() - (Number(s) || 0) * 1000; };
  this.loadVideoById = (id) => { moi.id = id; moi.etat = -1; setTimeout(jouer, 30); };
  this.getPlayerState = () => moi.etat;
  this.getCurrentTime = () => (moi.etat === 1 ? (Date.now() - moi.t0) / 1000 : 0);
  this.destroy = () => { moi.parti = true; f.remove(); };
  setTimeout(() => ev.onReady && ev.onReady({ target: this }), 60);
} };
window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady();
`;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "clikme_habitant", value: LEA.jeton, url: BASE }]);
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
p.on("pageerror", (e) => erreurs.push(String(e)));
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await p.waitForTimeout(150);
  }
  return false;
};
/** (🛋️ lot L1 : le faux lecteur de Léa à cette seconde de la vidéo — pour qu'elle et Hugo réagissent au même moment) */
const aLaSeconde = (t) => p.evaluate(([id, t]) => { for (const x of window.__yt ?? []) if (x.id === id && !x.parti) x.t0 = Date.now() - t * 1000; }, [V, t]);
const propre = async (nom) => {
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${nom} : rien ne déborde`);
  ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), `${nom} : jamais le mot interdit`);
};

// ═══ LE FIL S'OUVRE ; LA PREMIÈRE VIDÉO JOUE ═══
await p.goto(`${BASE}/collection?fil=videos#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const carte = p.locator(`[data-fil-videos] article[data-video="${V}"]`);
ok(await attendre(async () => (await carte.count()) === 1, 45000), "le fil des vidéos s'ouvre");
ok(await attendre(() => p.evaluate((id) => (window.__yt ?? []).some((x) => x.id === id && x.etat === 1 && !x.parti), V)), "la première vidéo joue");
ok(await attendre(async () => (await salleDe(HUGO))?.regardent === 1, 10000), "elle la regarde : Hugo la compte parmi ceux qui regardent, sans son nom");

// ═══ HUGO ENTRE ═══
ok((await appel(HUGO, ROUTE, { action: "entrer", id: V })).statut === 200, "(Hugo entre dans la salle, sur son téléphone)");
ok(await attendre(async () => /1 dedans/.test(await carte.locator("[data-entrer] [data-en-direct]").innerText().catch(() => "")), 12000), "« 🔴 1 dedans » sur le bouton « 🛋️ Entrer », sous la vidéo (plus d'en-tête au-dessus)");
ok((await carte.locator("header").count()) === 0 && (await carte.locator("[data-raison-texte]").count()) === 0, "… plus de « Pour toi : … » en haut de la carte");
ok(await attendre(async () => /Hugo est dans la salle/.test(await carte.locator("[data-rangee-texte]").innerText()), 5000), `la rangée : « ${await carte.locator("[data-rangee-texte]").innerText()} »`);
ok((await carte.locator("[data-entrer]").innerText()).includes("M’asseoir"), "… et « 🛋️ M’asseoir » (elle n'y est pas encore)");
await p.screenshot({ path: `${D}/fil-salle-1-direct.png` });

// ═══ ELLE DÉPLIE : ELLE ENTRE ═══
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.locator("[data-gradin]").count()) === 1), "« 🛋️ Entrer » : la salle se déplie sous la vidéo");
// (🛋️ lot FV6, le propriétaire : « quand on clique sur Entrer, la vidéo et le salon prennent tout l'écran ; la figurine est
// plus grande et on voit les émoticônes sans scroller »)
ok(await attendre(async () => (await carte.getAttribute("data-pleine")) === "1" && (await p.locator("[data-fil-videos]").getAttribute("data-plein")) === V), "🛋️ … en plein écran : la vidéo et la salle");
await p.waitForTimeout(500);
const pleine = await carte.boundingBox();
const visibles = await p.locator("[data-fil-videos] > article").evaluateAll((l) => l.filter((x) => x.getBoundingClientRect().height > 0).length);
const auBas = await p.evaluate(() => document.elementFromPoint(195, 838)?.closest("article[data-video], .mc-nav")?.className ?? "");
ok(pleine && pleine.y < 60 && Math.abs(pleine.y + pleine.height - 844) < 2 && visibles === 1 && /fv-carte/.test(auBas), `… elle prend tout l'écran, menu compris ; rien d'autre du fil (${Math.round(pleine?.y ?? -1)} → ${Math.round((pleine?.y ?? 0) + (pleine?.height ?? 0))}, ${visibles} carte, en bas : ${auBas.slice(0, 20)})`);
const reac = await carte.locator('[data-reagir="rire"]').boundingBox();
const dire = await carte.locator("[data-dire]").boundingBox();
ok(reac && dire && reac.y + reac.height <= 844 && dire.y + dire.height <= 844, `… les réactions et « Dis un mot » à l'écran, sans défiler (${Math.round((reac?.y ?? 0) + (reac?.height ?? 0))}, ${Math.round((dire?.y ?? 0) + (dire?.height ?? 0))} sur 844)`);
const maFig = await carte.locator('[data-siege="toi"] .fv-assise').boundingBox();
ok(maFig && maFig.height >= 85, `… son Mini-moi en grand dans son fauteuil (${Math.round(maFig?.height ?? 0)} pt ; 62 avant)`);
// (🎚️ la partie 1 du 1er décembre : sous la vidéo, la courbe des émotions remplace la barre de lecture)
ok(await attendre(async () => (await carte.locator("[data-courbe]").count()) === 1, 4000), "🎚️ sous la vidéo, la courbe des émotions");
const bosses = await carte.locator("[data-courbe] [data-bosse]").evaluateAll((l) => l.map((x) => x.getAttribute("data-bosse")));
ok(bosses.join() === "rire,coeur,rire" && (await carte.locator(".fv-frise").count()) === 0, `… une bosse par passage où l'on a réagi, à sa couleur (${bosses.join(" ")}) ; la barre de lecture laisse sa place`);
const courbeBoite = await carte.locator("[data-courbe]").boundingBox();
const videoBoite = await carte.locator("[data-fv-video]").boundingBox();
ok(courbeBoite && videoBoite && courbeBoite.y >= videoBoite.y + videoBoite.height - 1, "… sous la vidéo, jamais dessus");
const tete0 = await carte.locator("[data-courbe-tete]").getAttribute("data-courbe-tete");
await p.waitForTimeout(1300);
ok((await carte.locator("[data-courbe-tete]").getAttribute("data-courbe-tete")) !== tete0, `… le point de lecture avance (${tete0} → ${await carte.locator("[data-courbe-tete]").getAttribute("data-courbe-tete")})`);
await carte.locator("[data-courbe-zone]").click({ position: { x: Math.round((courbeBoite?.width ?? 0) / 2), y: 17 } });
ok(await attendre(async () => Math.abs(Number(await carte.locator("[data-retour]").getAttribute("data-retour").catch(() => -99)) - 75) <= 2, 2000), `… un toucher au milieu rejoue ce moment : « ⏪ 1:15 » (${await carte.locator("[data-retour]").innerText().catch(() => "rien")})`);
await p.screenshot({ path: `${D}/fil-salle-1c-courbe.png` });
ok(await attendre(() => p.evaluate((id) => (window.__yt ?? []).some((x) => x.id === id && x.etat === 1 && !x.parti), V), 3000), "… et la vidéo continue (le même lecteur)");
await p.screenshot({ path: `${D}/fil-salle-1b-plein-ecran.png` });
ok((await carte.locator('[data-siege="toi"].la').count()) === 1 && (await carte.locator(".fv-siege.la", { hasText: "Hugo" }).count()) === 1, "elle y est assise (« Toi », là maintenant), et Hugo brille");
// (🌬️ la partie 1 du 1er décembre : au calme, la salle respire — chacun à son rythme, jamais d'un bloc)
const souffles = await carte.locator("[data-siege] .fv-assise").evaluateAll((l) => l.map((x) => `${getComputedStyle(x).animationName} ${getComputedStyle(x).animationDuration} ${getComputedStyle(x).animationDelay}`));
ok(souffles.length >= 2 && souffles.every((x) => x.startsWith("fv-respire ")) && new Set(souffles).size >= 2, `🌬️ au calme, chacun respire, à son rythme (${souffles.join(" · ")})`);
// (🛋️ 3 décembre 2026 : les habitués du salon prennent des fauteuils libres — toujours marqués, jamais comptés)
const habitues = carte.locator("[data-habitue]");
ok((await carte.locator("[data-siege-vide]").count()) + (await habitues.count()) >= 2 && (await habitues.count()) === (await habitues.filter({ hasText: "Habitué du salon" }).count()), `les autres fauteuils : vides, ou un habitué marqué « Habitué du salon » (${await habitues.count()}) ; aucune vraie personne inventée`);
ok((await carte.locator("[data-entrer]").innerText()).includes("Replier"), "« Replier ▴ »");
// (🛋️ lot L1 : combien sont là — de vraies personnes, elle comprise ; une place libre en vrai fauteuil, « ＋ Inviter »)
ok(/^🛋️ 2 ici/.test(await carte.locator("[data-places]").innerText()), `« ${await carte.locator("[data-places]").innerText()} » : de vraies personnes, elle comprise`);
if ((await carte.locator("[data-siege-vide]").count()) > 0) {
  ok((await carte.locator("[data-inviter]").count()) === 1 && (await carte.locator("[data-siege-vide] .fv-fauteuil").first().evaluate((el) => getComputedStyle(el).borderStyle)) !== "dashed", "une place libre : un vrai fauteuil vide (plus de pointillés), et « ＋ Inviter » sur la première");
  await carte.locator("[data-inviter]").click();
  ok(await attendre(async () => /Lien copié|collection\?salle=/.test(await carte.locator("[data-note]").innerText().catch(() => "")), 4000), "« ＋ Inviter » : le lien de la vidéo et de sa salle, à envoyer");
}
ok(await attendre(async () => (await salleDe(HUGO))?.dedans.some((x) => x.prenom === "Léa"), 5000), "Hugo la voit entrer dans la salle");
// (🚪 lot FV5, le propriétaire : « la salle s'ouvre mais se referme parfois au bout de 1 ou 2 secondes » — une réponse partie
// avant « Entrer » revenait sans elle dedans ; ici, pendant 6 s, chaque pouls revient comme s'il était parti avant)
let perimees = 0;
await p.route(/\/api\/direct\/fil-videos\?salle=/, async (r) => {
  // (les deux premiers pouls après « Entrer » reviennent sans elle ; ensuite, tout passe tel quel)
  if (perimees >= 2) return r.continue();
  const rep = await r.fetch();
  const j = await rep.json().catch(() => ({}));
  if (j.salle) {
    j.salle.moi = false;
    perimees++;
  }
  await r.fulfill({ response: rep, json: j });
});
ok(await attendre(async () => perimees >= 2, 12000), "(deux pouls reviennent comme s'ils étaient partis avant « Entrer »)");
await p.waitForTimeout(500);
ok((await carte.locator("[data-gradin]").count()) === 1 && (await carte.locator('[data-siege="toi"]').count()) === 1, `🚪 une réponse d'avant « Entrer » revient sans elle (${perimees} fois) : la salle reste ouverte, elle y reste assise`);

// ═══ HUGO DIT UN MOT, RÉAGIT : EN DIRECT ═══
ok((await appel(HUGO, ROUTE, { action: "dire", id: V, t: 3, texte: "Salut Léa !", accord: true })).statut === 200, "(Hugo dit un mot)");
ok(await attendre(async () => /Salut Léa/.test(await carte.locator(".fv-siege", { hasText: "Hugo" }).locator("[data-parole]").innerText().catch(() => "")), 12000), "son mot arrive en direct, en bulle au-dessus de sa place");
ok((await carte.locator("[data-dit]").count()) === 0, "🛋️ … et rien sur la vidéo : assise sur le canapé, la vidéo reste propre (lot D2b)");
ok(/💬\s*1/.test(await carte.locator("[data-discussion-video]").innerText()), "… et la discussion de la vidéo le compte (💬 1)");
// (🗂️ la partie 1 du 1er décembre, la cartouche du moment : sous les fauteuils, son mot avec sa seconde et « ⏪ »)
const motHugo = carte.locator("[data-mot-salle]", { hasText: "Salut Léa" });
ok(await attendre(async () => (await motHugo.locator('[data-rejouer="3"]').innerText().catch(() => "")) === "⏪ 0:03", 3000), "🗂️ sous les fauteuils, son mot avec sa seconde : « ⏪ 0:03 »");
await motHugo.locator("[data-rejouer]").click();
ok(await attendre(async () => (await carte.locator('[data-retour="3"]').count()) === 1, 2000), "… « ⏪ » : « ⏪ 0:03 » passe sur la vidéo");
const seconde = () => p.evaluate((id) => { const x = (window.__yt ?? []).find((y) => y.id === id && !y.parti); return x ? (Date.now() - x.t0) / 1000 : -1; }, V);
const tMot = await seconde();
ok(tMot >= 0.8 && tMot < 3, `… et la vidéo repart deux secondes avant (${tMot.toFixed(1)} s)`);
// (🗂️ Hugo plante sa pancarte : elle passe sous les fauteuils, avec sa seconde ; dans son fauteuil, il hoche la tête)
const qHugoP = await carte.locator(".fv-siege", { hasText: "Hugo" }).getAttribute("data-siege");
ok((await appel(HUGO, ROUTE, { action: "planter", id: V, t: 5, texte: "Trop fort", accord: true })).statut === 200, "(Hugo plante sa pancarte à 0:05)");
ok(await attendre(async () => /🪧\s*Hugo\s*Trop fort/.test(await carte.locator("[data-pancarte-salle]").innerText().catch(() => "")) && (await carte.locator('[data-pancarte-salle] [data-rejouer="5"]').count()) === 1, 12000), "🗂️ sa pancarte passe sous les fauteuils : « 🪧 Hugo Trop fort », « ⏪ 0:05 »");
ok(await attendre(async () => /🪧 0:05/.test(await carte.locator(`[data-badge-siege="${qHugoP}"]`).innerText().catch(() => "")), 4000), "🌬️ … et dans son fauteuil, il hoche la tête : « 🪧 0:05 »");
await p.screenshot({ path: `${D}/fil-salle-2a-cartouche.png` });
await p.screenshot({ path: `${D}/fil-salle-2-salle.png` });
ok((await appel(HUGO, ROUTE, { action: "reagir", id: V, t: 4, cle: "rire" })).statut === 200, "(Hugo réagit 😂)");
// (🌅 la partie 1 du 1er décembre : son 😂 allume la salle, autour des fauteuils — jamais sur la vidéo)
ok(await attendre(async () => (await carte.locator('[data-gradin][data-ambiance="rire"]').count()) === 1, 12000), "🌅 son 😂 allume la salle : la lumière monte autour des fauteuils");
ok((await carte.locator(".fv-pops [data-pop]").count()) === 0, "🛋️ … et rien sur la vidéo (lot D2b)");
ok(
  (await attendre(async () => Number(await carte.locator(".fv-amb-rire").evaluate((el) => getComputedStyle(el).opacity)) > 0.9, 3000)) && (await carte.locator("[data-fv-video] .fv-amb").count()) === 0 && Number(await carte.locator(".fv-amb-coeur").evaluate((el) => getComputedStyle(el).opacity)) < 0.1,
  "… derrière les fauteuils, une seule lumière, rien sur la vidéo",
);
// (🛋️ lot L1 : sa réaction prend la scène en grand, comme la mienne ; puis la salle se tourne vers lui)
const qHugo = await carte.locator(".fv-siege", { hasText: "Hugo" }).getAttribute("data-siege");
ok(await attendre(async () => (await carte.locator(`[data-gradin] [data-scene-autre="rire"] [data-vedette="${qHugo}"]`).count()) === 1, 3000), "✨ sa réaction prend la scène de la salle, en grand (le grand moment des salons)");
ok((await carte.locator(`[data-siege="${qHugo}"].en-scene`).count()) === 1 && (await carte.locator("[data-moment-salle]").count()) === 0, "… son fauteuil se vide le temps du moment ; ce n'est pas le mien");
await p.screenshot({ path: `${D}/fil-salle-2b-reaction-hugo.png` });
ok(await attendre(async () => /tourne-/.test((await carte.locator('[data-siege="toi"]').getAttribute("class")) ?? ""), 5000), "… puis la salle se tourne vers lui (mon Mini-moi se penche de son côté)");
// (🎭 30 novembre 2026, le soir, le propriétaire : « les têtes des autres figurines ne changent pas » — sa figurine vivante,
// dans son fauteuil, prend la tête du rire, puis reprend la sienne)
const fauteuilHugo = carte.locator(".fv-siege", { hasText: "Hugo" }).locator("[data-assise-vivante]");
ok(await attendre(async () => (await fauteuilHugo.getAttribute("data-tete-salle").catch(() => null)) === "rire", 3000), "… et dans son fauteuil, son Mini-moi prend la tête du rire (son Mini-moi vivante)");
ok((await fauteuilHugo.locator('[data-vivante] img[data-tete="rire"].vue').count()) === 1, "… c'est bien sa tête du rire qui se voit");
await p.screenshot({ path: `${D}/fil-salle-tete-hugo.png` });
ok(await attendre(async () => (await fauteuilHugo.getAttribute("data-tete-salle").catch(() => null)) === "neutre", 6000), "… puis il reprend sa tête habituelle");

// ═══ SAM REGARDE SANS ENTRER ═══
ok((await appel(SAM, ROUTE, { action: "regarder", id: V })).statut === 200, "(Sam regarde, sans entrer)");
ok(await attendre(async () => /1 autre regarde, sans entrer/.test(await carte.locator("[data-sans-entrer]").innerText()), 12000), "« 👀 1 autre regarde, sans entrer » sous la salle — jamais son nom");
ok(!(await carte.locator("[data-gradin]").innerText()).includes("Sam"), "… Sam n'est nommé nulle part");
await propre("la salle");
// (👋 lot L1 : une arrivée se voit)
ok((await appel(SAM, ROUTE, { action: "entrer", id: V })).statut === 200, "(Sam entre dans la salle)");
ok(await attendre(async () => /Sam vient d’entrer dans la salle/.test(await carte.locator("[data-annonce]").innerText().catch(() => "")), 12000), "👋 « Sam vient d’entrer dans la salle »");
ok(await attendre(async () => /^🛋️ 3 ici/.test(await carte.locator("[data-places]").innerText()), 3000) && (await carte.locator(".fv-siege", { hasText: "Sam" }).count()) === 1, "… il s'assoit : « 🛋️ 3 ici »");
// (🌬️ la partie 1 du 1er décembre, une seule à la fois : Hugo rit et prend la scène ; Sam s'étonne juste après. Si sa
// réaction arrive pendant le grand moment de Hugo (ou moins de 3,5 s après), elle attend son tour puis passe dans son
// fauteuil, 1,5 s, avec son badge ; si elle arrive plus tard, elle prend la scène à son tour — le direct décide, l'essai
// regarde la salle 10 s : jamais deux badges à la fois, jamais un badge pendant un grand moment, et Sam a eu son tour)
await p.waitForTimeout(3600);
const qSam = await carte.locator(".fv-siege", { hasText: "Sam" }).getAttribute("data-siege");
await carte.evaluate((el) => {
  window.__salle = [];
  const t0 = Date.now();
  window.__salleMinuteur = setInterval(() => {
    const scene = el.querySelector("[data-scene-autre]");
    window.__salle.push({ ms: Date.now() - t0, badges: [...el.querySelectorAll("[data-badge-siege]")].map((b) => `${b.dataset.badgeSiege}=${b.textContent}`), scene: scene ? scene.getAttribute("data-scene-qui") : null, gestes: [...el.querySelectorAll(".fv-siege[class*='geste-']")].map((s) => s.className.match(/geste-\w+/)?.[0]) });
  }, 80);
});
// (comme son téléphone le redit toutes les 12 s : il est toujours dans la salle)
await appel(SAM, ROUTE, { action: "regarder", id: V, dedans: true });
ok((await appel(HUGO, ROUTE, { action: "reagir", id: V, t: 9, cle: "rire" })).statut === 200 && (await appel(SAM, ROUTE, { action: "reagir", id: V, t: 9.5, cle: "surprise" })).statut === 200, "(Hugo rit, Sam s'étonne, presque ensemble)");
ok(await attendre(async () => (await carte.locator(`[data-scene-autre="rire"][data-scene-qui="${qHugo}"]`).count()) === 1, 12000), "Hugo prend la scène");
await p.waitForTimeout(8000);
const vu = await carte.evaluate(() => {
  clearInterval(window.__salleMinuteur);
  return window.__salle;
});
const tourSam = vu.find((x) => x.badges.some((b) => b.startsWith(`${qSam}=`)) || (x.scene ?? "").split(" ").includes(qSam));
ok(Boolean(tourSam), `🌬️ Sam a eu son tour : ${tourSam ? (tourSam.badges.length ? `« ${tourSam.badges[0].split("=")[1]} » dans son fauteuil` : "sa réaction a pris la scène") : "rien"}`);
if (tourSam?.badges.length) ok(/😱 0:09/.test(tourSam.badges[0]) && vu.some((x) => x.gestes.includes("geste-surprise")), "… le badge « 😱 0:09 », il recule dans son fauteuil");
ok(vu.every((x) => x.badges.length <= 1), "… une seule réaction à la fois dans les fauteuils");
ok(vu.every((x) => !(x.badges.length && x.scene)), "… jamais un badge pendant un grand moment");
const badgeSam = vu.filter((x) => x.badges.some((b) => b.startsWith(`${qSam}=`)));
ok(!badgeSam.length || badgeSam[badgeSam.length - 1].ms - badgeSam[0].ms <= 1700, `… 1,5 s, puis il se calme (${badgeSam.length ? badgeSam[badgeSam.length - 1].ms - badgeSam[0].ms : 0} ms)`);
await p.screenshot({ path: `${D}/fil-salle-2c-un-a-la-fois.png` });

// (⏱️ 23 décembre 2026 : une réaction porte l'heure où sa demande arrive, et s'écrit un peu après. Écrite juste après une
// lecture de la salle, elle était prise pour déjà lue, et n'arrivait qu'au battement, jusqu'à 12 s plus tard : la lecture
// suivante la rapporte)
const lecture = (r) => r.url().includes(`salle=${V}&depuis=`);
await p.waitForResponse(lecture, { timeout: 15000 });
const tard = Date.now() - 1500;
const idTard = `${tard}-${qHugo}-abc123`;
const ficheTard = { q: qHugo, h: HUGO.id, prenom: "Hugo", figurine: null, sorte: "mot", texte: "Me revoilà", le: tard };
await semer("clik_salle_evenements", [{ id: idTard, lieu: `decouvrir/fil-salles/adultes/${V}`, q: qHugo, le: tard, fiche: ficheTard }]);
const suite = await (await p.waitForResponse(lecture, { timeout: 15000 })).json();
ok(suite.salle?.evenements?.some((e) => e.id === idTard), "⏱️ un mot écrit pendant qu'on lisait la salle arrive à la lecture suivante, pas au battement");
ok(await attendre(async () => /Me revoilà/.test(await carte.innerText()), 2000), "… et il se voit");

// ═══ REPLIER NE FAIT PAS SORTIR ═══
// (🛋️ lot FV8 : en plein écran, « Replier ▴ », en haut de la salle — le bouton du bas, coupé, est parti)
ok((await carte.locator("[data-replier]").isVisible()) === false, "en plein écran, un seul « Replier » : celui du haut");
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.locator("[data-gradin]").count()) === 0), "« Replier ▴ » : elle se range");
ok((await carte.locator("[data-entrer]").innerText()).includes("Le canapé"), "… « Le canapé » : elle y est toujours");
ok((await salleDe(HUGO))?.dedans.some((x) => x.prenom === "Léa"), "… Hugo la voit toujours dans la salle");
ok((await p.locator("[data-fil-videos]").getAttribute("data-plein")) === null && (await p.locator("[data-fil-videos] > article").evaluateAll((l) => l.filter((x) => x.getBoundingClientRect().height > 0).length)) > 1, "… et on retombe sur le fil");
ok((await carte.locator("[data-courbe]").count()) === 0 && (await carte.locator(".fv-frise").count()) === 1, "🎚️ … la salle repliée : la barre de lecture revient, la courbe s'en va");

// ═══ 🛋️ (lot FV6) EN PLEIN ÉCRAN, ELLE RÉAGIT : SA FIGURINE PREND LA SCÈNE DEPUIS SON FAUTEUIL ; ELLE GLISSE VERS LE BAS ═══
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.getAttribute("data-pleine")) === "1"), "elle rouvre la salle : en plein écran");
ok((await carte.locator("[data-gradin]").count()) === 1 && (await carte.locator("[data-gradin][data-ambiance]").count()) === 0, "🌅 rouverte, la salle est au calme");
// (🫶 lot L1 : Hugo rit à la 22e seconde ; elle aussi, à la même seconde — ils montent ensemble)
await aLaSeconde(20);
ok((await appel(HUGO, ROUTE, { action: "reagir", id: V, t: 22, cle: "rire" })).statut === 200, "(Hugo rit, à 0:22)");
ok(await attendre(async () => (await carte.locator(`[data-scene-autre="rire"][data-scene-qui="${qHugo}"]`).count()) === 1, 12000), "(sa réaction arrive : il prend la scène)");
await aLaSeconde(22);
await carte.locator('[data-reagir="rire"]').click();
ok(await attendre(async () => (await carte.locator('[data-gradin] [data-moment-salle][data-moment-toi="rire"]').count()) === 1, 3000), "😂 : son Mini-moi quitte son fauteuil et prend la scène de la salle (pas un émoji sur la vidéo)");
ok((await carte.locator('[data-courbe] [data-bosse-direct="rire"]').count()) >= 2, `🎚️ … sa réaction et celle de Hugo poussent sur la courbe, à leur seconde (${await carte.locator("[data-courbe] [data-bosse-direct]").count()})`);
ok((await carte.locator(`[data-moment-salle] [data-vedette="${qHugo}"]`).count()) === 1 && (await carte.locator("[data-moment-salle] [data-vedette]").count()) === 2 && /Au même moment · à 0:22/.test(await carte.locator("[data-moment-salle] [data-ensemble]").innerText()), "🫶 Hugo a ri à la même seconde : ils montent ensemble, « 🫶 Au même moment · à 0:22 »");
await p.screenshot({ path: `${D}/fil-salle-3a-au-meme-moment.png` });
ok((await carte.locator('[data-siege="toi"].en-scene').count()) === 1 && (await carte.locator('.fv-video [data-moment-toi]').count()) === 0, "… son fauteuil se vide le temps du moment ; rien sur la vidéo");
// (🎭 lot FV10, le propriétaire : « j'ai bien l'animation, mais ma tête est toujours la même quelle que soit la réaction »)
ok(await attendre(async () => (await carte.locator('[data-moment-salle] [data-vedette="toi"] [data-vivante]').getAttribute("data-expression").catch(() => null)) === "rire", 3000), "… avec la tête du fou rire (son Mini-moi vivante), pas son visage de tous les jours");
ok(await attendre(async () => (await carte.locator(`[data-lien="toi ${qHugo}"]`).count()) === 1 && /Hugo a ri avec toi, à la même seconde/.test(await carte.locator("[data-annonce]").innerText().catch(() => "")), 5000), "… puis le fil de lumière entre leurs fauteuils, « 😂 Hugo a ri avec toi, à la même seconde »");
await p.waitForTimeout(3600);
await carte.locator('[data-reagir="triste"]').click();
ok(await attendre(async () => (await carte.locator('[data-moment-salle][data-moment-toi="triste"] [data-vivante]').getAttribute("data-expression").catch(() => null)) === "triste", 3000), "😢 : la tête de la tristesse — une tête par émotion");
await p.waitForTimeout(700);
const vedette = await carte.locator('[data-moment-salle] [data-vedette="toi"]').boundingBox();
ok(vedette && vedette.height > 150, `… en grand dans la salle (${Math.round(vedette?.height ?? 0)} pt)`);
await p.screenshot({ path: `${D}/fil-salle-3-moment-salle.png` });
// (⚡ lot L1 : elle applaudit à 0:40, Hugo s'énerve à la même seconde — la salle se coupe en deux)
// (🛋️ Découvrir simplifié, lot D2a : dix secondes au moins entre deux réactions)
await p.waitForTimeout(10_500);
await aLaSeconde(40);
await carte.locator('[data-reagir="bravo"]').click();
ok((await appel(HUGO, ROUTE, { action: "reagir", id: V, t: 41, cle: "fache" })).statut === 200, "(Hugo s'énerve, à 0:41)");
ok(await attendre(async () => /0:40 · la salle se coupe en deux/.test(await carte.locator("[data-coupe]").innerText().catch(() => "")), 12000), "⚡ « 0:40 · la salle se coupe en deux », sur la vidéo, les têtes de chaque côté");
ok((await carte.locator("[data-coupe-carte]").count()) === 0, "🔥 … mais pas de carte au milieu de la vidéo : regarder sans être dérangé");
// (🔁 6 décembre 2026 : le battement « je regarde » renvoyait les deux dernières minutes, et tout repassait toutes les 12 s)
const motsAlors = await carte.locator("[data-mots-salle]").innerText().catch(() => "");
ok(!/Salut Léa|Trop fort/.test(motsAlors), `🔁 le mot et la pancarte de Hugo, d'il y a longtemps, ne repassent pas (${motsAlors.replace(/\s+/g, " ").slice(0, 60) || "rien"})`);
await p.screenshot({ path: `${D}/fil-salle-3b-ca-divise.png` });
// (🔥 la partie 1 du 1er décembre : à la fin de la vidéo, la carte s'ouvre dans la salle)
await aLaSeconde(146);
ok(await attendre(async () => (await carte.locator('[data-coupe-carte="40"]').count()) === 1, 9000), "🔥 la vidéo se termine : « Tu as réagi à un passage qui divise » s'ouvre dans la salle");
const fin = await carte.locator("[data-coupe-carte]").innerText();
ok(/Tu as réagi à un passage qui divise/.test(fin) && /À 0:40, Hugo n’était pas d’accord avec toi/.test(fin) && /⏪ Revoir 0:40/.test(fin), "… « À 0:40, Hugo n’était pas d’accord avec toi », « ⏪ Revoir 0:40 »");
await p.screenshot({ path: `${D}/fil-salle-3c-la-fin.png` });
await carte.locator("[data-coupe-revoir]").click();
const tRevoir = await seconde();
ok(tRevoir >= 37.5 && tRevoir < 40.5 && (await carte.locator("[data-ecran-camps]").count()) === 0, `« ⏪ Revoir 0:40 » : la vidéo repart deux secondes avant, l'écran des camps se range (${tRevoir.toFixed(1)} s)`);
await carte.locator("[data-coupe-carte] .fv-coupe-fermer").click();
ok((await carte.locator("[data-coupe-carte]").count()) === 0, "✕ : la carte s'en va");
// (glisser vers le bas, depuis la vidéo)
await carte.locator("[data-fv-video]").evaluate((el) => {
  const toucher = (type, y) => el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === "touchend" ? [] : [new Touch({ identifier: 1, target: el, clientX: 195, clientY: y })], changedTouches: [new Touch({ identifier: 1, target: el, clientX: 195, clientY: y })] }));
  toucher("touchstart", 120);
  toucher("touchmove", 180);
  toucher("touchmove", 300);
  toucher("touchend", 300);
});
ok(await attendre(async () => (await p.locator("[data-fil-videos]").getAttribute("data-plein")) === null && (await carte.locator("[data-gradin]").count()) === 0, 3000), "👇 elle glisse vers le bas : la salle se replie, elle retombe sur le fil");
ok((await salleDe(HUGO))?.dedans.some((x) => x.prenom === "Léa"), "… toujours dans la salle (replier ne fait pas sortir)");

// ═══ ELLE GLISSE À LA SUIVANTE : ELLE SORT, QUELQUES SECONDES APRÈS ═══
await p.locator("[data-fil-videos]").evaluate((f) => f.scrollBy(0, f.querySelector("article[data-video]").offsetHeight + 40));
ok(await attendre(() => p.evaluate((id) => (window.__yt ?? []).some((x) => x.id !== id && x.etat === 1 && !x.parti), V), 8000), "la vidéo suivante joue");
const tot = await salleDe(HUGO);
ok(tot?.dedans.some((x) => x.prenom === "Léa"), "tout de suite : elle est encore là (un retour rapide ne la fait pas clignoter)");
ok(await attendre(async () => !(await salleDe(HUGO))?.dedans.some((x) => x.prenom === "Léa"), 12000), "quelques secondes après : Hugo ne la voit plus dans la salle");
// (🎚️ 7 décembre 2026, le propriétaire : « la courbe, je ne la vois pas sur les vidéos » — elle attendait trois personnes
// sur la vidéo. Sur une vidéo où personne n'a encore réagi, la salle ouverte a sa courbe quand même : la bande, sans rien
// d'inventé, puis sa réaction y pousse)
const suivante = p.locator("[data-fil-videos] article[data-video]").nth(1);
await suivante.locator("[data-entrer]").click();
ok(
  (await attendre(async () => (await suivante.locator("[data-courbe]").count()) === 1, 8000)) && (await suivante.locator("[data-courbe] [data-bosse]").count()) === 0 && (await suivante.locator(".fv-frise").count()) === 0,
  "🎚️ une vidéo où personne n'a encore réagi : la salle ouverte a sa courbe quand même (la bande, rien d'inventé), plus de barre",
);
await suivante.locator('[data-reagir="coeur"]').click();
ok(await attendre(async () => (await suivante.locator('[data-courbe] [data-bosse="coeur"]').count()) === 1, 6000), "… sa réaction ❤️ y pousse, à sa seconde");
await p.screenshot({ path: `${D}/fil-salle-4a-courbe-seule.png` });
await suivante.locator("[data-entrer]").click();
ok(await attendre(async () => (await p.locator("[data-fil-videos]").getAttribute("data-plein")) === null, 5000), "… « Replier » : retour au fil");

// ═══ L'APPLI EN ARRIÈRE-PLAN : ELLE SORT TOUT DE SUITE ═══
await p.locator("[data-fil-videos]").evaluate((f) => f.scrollTo(0, 0));
ok(await attendre(() => p.evaluate((id) => (window.__yt ?? []).some((x) => x.id === id && x.etat === 1 && !x.parti), V), 8000), "revenue sur la vidéo : elle joue de nouveau");
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await salleDe(HUGO))?.dedans.some((x) => x.prenom === "Léa"), 8000), "elle y rentre (en dépliant)");
await p.evaluate(() => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
  document.dispatchEvent(new Event("visibilitychange"));
});
ok(await attendre(async () => !(await salleDe(HUGO))?.dedans.some((x) => x.prenom === "Léa"), 5000), "l'appli passe en arrière-plan : elle sort tout de suite");
// (🌗 lot FV10, le propriétaire : « quand je reviens sur ClikMe, la page est toute noire ; il faut rafraîchir »)
const cartesVisibles = () => p.locator("[data-fil-videos] > article").evaluateAll((l) => l.filter((x) => getComputedStyle(x).display !== "none" && x.getBoundingClientRect().height > 0).length);
ok((await p.locator("[data-fil-videos]").getAttribute("data-plein")) === null && (await cartesVisibles()) > 0, `… et l’écran n’est jamais noir : sorti de la salle, le plein écran tombe (${await cartesVisibles()} cartes visibles)`);
await p.evaluate(() => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
  document.dispatchEvent(new Event("visibilitychange"));
});
ok(await attendre(async () => (await carte.getAttribute("data-pleine")) === "1" && (await p.locator("[data-fil-videos]").getAttribute("data-plein")) === V, 8000), "de retour sur ClikMe : elle retrouve la salle en plein écran, sans rafraîchir");
ok(await attendre(async () => (await salleDe(HUGO))?.dedans.some((x) => x.prenom === "Léa"), 8000), "… et Hugo la revoit dans la salle");
await p.screenshot({ path: `${D}/fil-salle-4b-retour.png` });

// ═══ 🖥️ (lot FV6) SUR UN ORDINATEUR : LE FIL EN COLONNE ; LA SALLE COMME AU CINÉMA ═══
const ordi = await b.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
await ordi.addCookies([{ name: "clikme_habitant", value: LEA.jeton, url: BASE }]);
await ordi.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
await ordi.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
await ordi.addInitScript(() => {
  try {
    window.localStorage.setItem("clikme-tuto-bienvenue", "1");
  } catch {
    /* rien */
  }
});
const o = await ordi.newPage();
o.on("pageerror", (e) => erreurs.push(String(e)));
await o.goto(`${BASE}/collection#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(o, "#o-decouvrir");
const carteO = o.locator(`[data-fil-videos] article[data-video="${V}"]`);
await carteO.waitFor({ timeout: 45000 });
const colonne = await carteO.boundingBox();
ok(colonne && colonne.width <= 662 && Math.abs(colonne.x + colonne.width / 2 - 640) < 12, `🖥️ le fil en une colonne au milieu (${Math.round(colonne?.width ?? 0)} points, centrée)`);
await o.screenshot({ path: `${D}/fil-salle-5-ordinateur-fil.png` });
await carteO.locator("[data-entrer]").click();
await o.waitForFunction((id) => document.querySelector("[data-fil-videos]")?.getAttribute("data-plein") === id, V, { timeout: 15000 }).catch(() => null);
await o.waitForTimeout(600);
const vO = await carteO.locator("[data-fv-video]").boundingBox();
const gO = await carteO.locator("[data-gradin]").boundingBox();
const rO = await carteO.locator('[data-reagir="rire"]').boundingBox();
const dO = await carteO.locator("[data-dire]").boundingBox();
ok(vO && gO && vO.x + vO.width <= gO.x && vO.width > 650 && gO.x + gO.width <= 1280 && gO.width >= 360, `… la salle comme au cinéma : la vidéo en grand à gauche (${Math.round(vO?.width ?? 0)} points), la salle à droite (${Math.round(gO?.width ?? 0)})`);
ok(rO && dO && rO.y + rO.height <= 860 && dO.y + dO.height <= 860 && rO.x >= (gO?.x ?? 0) - 1, "… les réactions et « Dis un mot » sous la salle, à l'écran");
ok((await o.evaluate(() => document.elementFromPoint(640, 850)?.closest(".mc-nav") === null)), "… le menu ne passe plus dessus");
await o.screenshot({ path: `${D}/fil-salle-6-ordinateur-salle.png` });
await o.keyboard.press("Escape");
ok(await attendre(async () => (await o.locator("[data-fil-videos]").getAttribute("data-plein")) === null), "… Échap : retour au fil");
await ordi.close();

// ═══ 🔗 LE LIEN DE « ＋ INVITER » : SAM ARRIVE DIRECTEMENT DANS LA SALLE ═══
const tel = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await tel.addCookies([{ name: "clikme_habitant", value: SAM.jeton, url: BASE }]);
await tel.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
await tel.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
await tel.addInitScript(() => {
  try {
    window.localStorage.setItem("clikme-tuto-bienvenue", "1");
  } catch {
    /* rien */
  }
});
const s = await tel.newPage();
s.on("pageerror", (e) => erreurs.push(String(e)));
await s.goto(`${BASE}/collection?salle=${V}#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(s, "#o-decouvrir");
const carteS = s.locator(`[data-fil-videos] article[data-video="${V}"]`);
ok(await attendre(async () => (await carteS.locator("[data-gradin]").count()) === 1 && (await s.locator("[data-fil-videos]").getAttribute("data-plein")) === V, 45000), "🔗 le lien de « ＋ Inviter » : Sam arrive sur la vidéo, sa salle ouverte");
ok(!(await s.evaluate(() => window.location.search)).includes("salle="), "… l'adresse est nettoyée");
await s.screenshot({ path: `${D}/fil-salle-7-lien-inviter.png` });
await tel.close();

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLa salle d'une vidéo : tout est bon");
process.exit(echecs ? 1 : 0);
