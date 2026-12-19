// ⚖️ LA QUESTION À LA SORTIE DU SALON, SUR UN IPHONE (lot QS1 ; `docs/univers/question-de-sortie.md`). Il tourne contre le
// faux Supabase, avec un faux lecteur YouTube. Hugo (camp 1) est dans les salles ; Léa :
// - entre dans la salle de la première vidéo, ne réagit pas, la replie : sur la vidéo qu'elle vient de voir, le voile, la
//   question du thème en grand, sa figurine des deux côtés, les deux camps en gros boutons dessous ;
// - touche « Pas drôle » (camp 2) : la question s'en va, son camp est pris, le duel lui est proposé (Hugo en face) ;
// - entre dans la salle de la seconde, y réagit 😂, la replie : rien ne se passe.
// Plus jamais l'ancienne carte « Ton avis ? ». Ni débordement, ni erreur, ni le mot interdit.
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

const qui = (n, prenom) => ({ id: `f7f7f7f7-0000-4000-8000-0000000fe71${n}`, jeton: `jeton-question-sortie-nav-0${n}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
const ZOE = qui(3, "Zoé");
const maintenant = new Date().toISOString();
await semer("human_habitants", [LEA, HUGO, ZOE].map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const assise = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="50" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
for (const x of [LEA, HUGO, ZOE]) {
  await deposer(`${x.id}/perso/v1/assise.png`, assise, "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  await json(`${x.id}/majeur.json`, { age: 30, adulte: true, le: maintenant });
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant }]);
}
await json(`${LEA.id}/proches.json`, { ids: [HUGO.id] });
await json(`${HUGO.id}/proches.json`, { ids: [LEA.id] });
await json(`${HUGO.id}/ma-piece/visibilite.json`, { v: "tous" });
await deposer(`${HUGO.id}/bonjour/1700000000000.webm`, Buffer.from("faux son"), "audio/webm");
await json(`${HUGO.id}/bonjour.json`, { chemin: `${HUGO.id}/bonjour/1700000000000.webm`, type: "audio/webm", duree: 2.4, le: 1700000000000 });
const V = "qsHumo00001";
const V2 = "qsHumo00002";
const v = (id, vues) => ({ id, titre: `La vidéo ${id}`, chaine: "La chaîne d’essai", duree: 150, publiee: maintenant, vues });
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [v(V, 5000), v(V2, 4000)] : [], le: maintenant });

const ROUTE = "/api/direct/fil-videos";
const appel = async (x, chemin, corps) => {
  const r = await fetch(`${BASE}${chemin}`, corps ? { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) } : { headers: { cookie: `clikme_habitant=${x.jeton}` } });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};

const FAUX_YT = `
window.__yt = [];
window.YT = { Player: function (el, o) {
  const moi = { id: o.videoId, muet: true, etat: -1, parti: false, t0: 0 };
  window.__yt.push(moi);
  const f = document.createElement("iframe");
  f.setAttribute("data-faux", o.videoId);
  el.replaceWith(f);
  const ev = o.events || {};
  const jouer = () => { moi.etat = 1; moi.t0 = Date.now(); ev.onStateChange && ev.onStateChange({ data: 1 }); };
  this.mute = () => { moi.muet = true; };
  this.unMute = () => { moi.muet = false; };
  this.isMuted = () => moi.muet;
  this.setVolume = () => {};
  this.playVideo = jouer;
  this.pauseVideo = () => { moi.etat = 2; ev.onStateChange && ev.onStateChange({ data: 2 }); };
  this.seekTo = () => { moi.t0 = Date.now(); };
  this.loadVideoById = (id) => { moi.id = id; setTimeout(jouer, 30); };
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
const propre = async (nom) => {
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${nom} : rien ne déborde`);
  ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), `${nom} : jamais le mot interdit`);
};

// ═══ HUGO EST DANS LES DEUX SALLES, DANS LE CAMP 1 ═══
for (const id of [V, V2]) {
  await appel(HUGO, ROUTE, { action: "entrer", id });
  await appel(HUGO, ROUTE, { action: "camp", id, camp: 1 });
}
await p.goto(`${BASE}/collection?fil=videos#decouvrir`, { waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const carte = p.locator(`[data-fil-videos] article[data-video="${V}"]`);
ok(await attendre(async () => (await carte.count()) === 1, 45000), "le fil des vidéos s'ouvre");
ok((await p.locator("[data-question-sortie]").count()) === 0, "dans le fil, pas de question");
// 😇😈 (lot QS2) sur chaque vidéo du fil, son ange et son démon assis sur le rebord (sa figurine, en attendant leurs images)
const rebord = carte.locator("[data-rebord]");
ok((await rebord.count()) === 1 && (await rebord.locator('[data-rebord-fig="ange"]').count()) === 1 && (await rebord.locator('[data-rebord-fig="demon"]').count()) === 1, "😇😈 assis sur le rebord de la vidéo : l'ange à gauche, le démon à droite");
const bv = await carte.locator(".fv-video").first().boundingBox();
const ba = await rebord.locator('[data-rebord-fig="ange"] img').boundingBox();
ok(bv && ba && ba.y < bv.y + bv.height && ba.y + ba.height > bv.y + bv.height && ba.x < bv.x + bv.width / 2, `… à cheval sur le bord bas, les jambes dessous (${Math.round(ba?.y ?? 0)} → ${Math.round((ba?.y ?? 0) + (ba?.height ?? 0))}, bord à ${Math.round((bv?.y ?? 0) + (bv?.height ?? 0))})`);
await carte.scrollIntoViewIfNeeded();
await p.screenshot({ path: `${D}/question-sortie-0-rebord.png` });

// ═══ ELLE ENTRE, NE RÉAGIT PAS, REPLIE ═══
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.getAttribute("data-pleine")) === "1"), "elle entre dans la salle");
ok((await carte.locator("[data-rebord]").count()) === 0, "… salle ouverte : ils ne sont plus sur le rebord");
await p.waitForTimeout(4200);
await carte.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte.getAttribute("data-pleine")) === null), "« Replier » : retour au fil");
const q = carte.locator(`[data-question-sortie="${V}"]`);
ok(await attendre(async () => (await q.count()) === 1, 5000), "⚖️ sur la vidéo qu'elle vient de voir : la question de sortie");
await p.waitForTimeout(1600);
ok(/Ça t’a fait rire/.test(await q.innerText()), "… la question du thème, en grand (« Ça t'a fait rire ? »)");
const voile = await q.evaluate((x) => getComputedStyle(x).backgroundImage);
ok(/gradient/.test(voile), "… sur un voile sombre");
ok((await q.locator(".fv-qs-fig").count()) === 2, "… son Mini-moi debout des deux côtés");
ok((await carte.locator("[data-rebord]").count()) === 0, "… ils se sont levés : plus personne d'assis sur le rebord");
const boutons = carte.locator("[data-question-sortie-camp]");
ok((await boutons.count()) === 2 && /J’ai ri/.test(await boutons.nth(0).innerText()) && /Pas drôle/.test(await boutons.nth(1).innerText()), "… les deux camps en gros boutons dessous");
const hb = await boutons.nth(0).boundingBox();
ok(hb && hb.height >= 44, `… assez gros pour le pouce (${Math.round(hb?.height ?? 0)} pt)`);
ok((await p.locator("[data-camp-en-partant]").count()) === 0, "… et plus jamais l'ancienne carte « Ton avis ? »");
await propre("la question");
await p.screenshot({ path: `${D}/question-sortie-1.png` });

// ═══ ELLE TOUCHE « PAS DRÔLE » ═══
await boutons.nth(1).click();
// 💥 (lot QS3 + AD2) son côté jaillit et crie ses mots en lettres BD, sortis de sa bouche ; l'autre se rassoit
ok(await attendre(async () => (await q.getAttribute("data-cri")) === "2", 2000), "« Pas drôle » : le côté du démon jaillit");
ok((await q.locator(".fv-qs-fig.d.jaillit").count()) === 1 && (await q.locator(".fv-qs-fig.g.rassis").count()) === 1, "… le démon en grand, l'ange se rassoit");
const cri = q.locator('[data-lettres-bd="demon"]');
ok((await cri.count()) === 1 && (await cri.getAttribute("aria-label")) === "Pas drôle !", "… il crie « Pas drôle ! » en lettres BD");
ok((await q.locator(".fv-qs-gerbe i").count()) === 8, "… une gerbe d'émojis de son camp");
ok(await attendre(async () => (await cri.locator("[data-bulle-bd]").count()) === 1, 3000), "… les lettres se rangent dans la bulle BD");
await p.waitForTimeout(500);
const lettres = await cri.locator(".lbd-l:not(.lbd-mesure)").allInnerTexts();
ok(lettres.join("").replace(/\s/g, "") === "PASDRÔLE!", `… lettre à lettre (« ${lettres.join("")} »)`);
await p.screenshot({ path: `${D}/question-sortie-1b-cri.png` });
ok(await attendre(async () => (await q.count()) === 0, 5000), "« Pas drôle » : la question s'en va");
ok(await attendre(async () => (await p.locator("[data-proposition-duel]").count()) === 1, 5000), "⚔️ le duel lui est proposé");
ok(await attendre(async () => /Hugo/.test(await p.locator("[data-proposition-duel]").innerText()), 5000), "… contre Hugo (l'autre camp)");
await p.screenshot({ path: `${D}/question-sortie-2-duel.png` });
await p.keyboard.press("Escape");

// ═══ LA SECONDE : ELLE RÉAGIT DANS LA SALLE, PUIS REPLIE ═══
const carte2 = p.locator(`[data-fil-videos] article[data-video="${V2}"]`);
if (await p.locator("[data-proposition-duel]").count()) await p.locator("[data-proposition-duel] button").last().click().catch(() => {});
await carte2.scrollIntoViewIfNeeded();
await carte2.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte2.getAttribute("data-pleine")) === "1"), "elle entre dans la salle de la seconde");
await p.waitForTimeout(3500);
await carte2.locator('[data-reagir="rire"]').click();
await p.waitForTimeout(1200);
await carte2.locator("[data-entrer]").click();
ok(await attendre(async () => (await carte2.getAttribute("data-pleine")) === null), "… réagit 😂, puis replie");
await p.waitForTimeout(1500);
ok((await p.locator("[data-question-sortie]").count()) === 0 && (await p.locator("[data-camp-en-partant]").count()) === 0, "réagi dans la salle : en sortant, rien ne se passe");

// ═══ 😇😈 (lot QS4) SON VRAI ANGE ET SON VRAI DÉMON SONT FAITS : ILS PRENNENT LA PLACE DE SA FIGURINE ═══
for (const cle of ["ange-assis-calme", "ange-assis-bouche", "demon-assis-calme", "demon-assis-bouche"]) {
  await deposer(`${LEA.id}/serie/${cle}/video.mp4`, Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypmp42"), Buffer.alloc(2000)]), "video/mp4");
  await json(`${LEA.id}/serie/${cle}/fond.json`, { fond: "vert" });
}
await p.reload({ waitUntil: "domcontentloaded" });
await fermerPablito(p, "#o-decouvrir");
const carteV = p.locator(`[data-fil-videos] article[data-video="${V}"]`);
ok(await attendre(async () => (await carteV.locator("[data-rebord-vrai]").count()) === 2, 45000), "😇😈 son vrai ange et son vrai démon sur le rebord, à la place de son Mini-moi");
ok((await carteV.locator('[data-rebord-fig="ange"] canvas').count()) === 1 && (await carteV.locator('[data-rebord-fig="demon"] canvas').count()) === 1, "… leurs rushes assis, détourés");

// ═══ 😇😈 (lot AD4) ASSISE SUR LE CANAPÉ : LA BASCULE MON ANGE · MON DÉMON · MOI ═══
await carteV.scrollIntoViewIfNeeded();
await carteV.locator("[data-entrer]").click();
ok(await attendre(async () => (await carteV.getAttribute("data-pleine")) === "1"), "elle s'assoit sur le canapé de la première");
const bascule = carteV.locator("[data-bascule-cote]");
ok(await attendre(async () => (await bascule.count()) === 1, 8000), "😇😈 la bascule : « Qui réagit ? »");
ok((await bascule.locator("[data-cote-canape]").allInnerTexts()).join("|") === "😇 Mon ange|😈 Mon démon|🙂 Moi" && (await bascule.getAttribute("data-bascule-cote")) === "ange", "… 😇 Mon ange · 😈 Mon démon · 🙂 Moi, l'ange d'abord");
ok(/Réagis avec ton ange/.test(await carteV.locator("[data-reagis-avec-ta-figurine]").innerText()), "… « Réagis avec ton ange »");
await p.waitForTimeout(3500);
await carteV.locator('[data-reagir="rire"]').click();
ok(await attendre(async () => (await carteV.locator('[data-moment-toi] [data-cote-moment="ange"]').count()) === 1, 5000), "😂 son ange jaillit de sa place, à la place de son Mini-moi");
ok(await attendre(async () => (await carteV.locator('[data-moment-toi] [data-lettres-bd="ange"]').count()) === 1, 3000), "… son cri en lettres BD, sorti de sa bouche");
await p.screenshot({ path: `${D}/question-sortie-4-ange-canape.png` });
const vueZoe = await appel(ZOE, `${ROUTE}?video=${V}`);
const leaVue = vueZoe.details?.avant?.find((x) => x.prenom === "Léa");
ok(leaVue?.reactions?.some((r) => r.cle === "rire" && r.cote === "ange") && /^https?:/.test(leaVue?.angeDemon?.ange?.calme?.video ?? ""), "… gardée avec son côté : Zoé la reverra faite par son ange");
// (Hugo, assis à côté, réagit avec son démon : Léa le voit jaillir)
for (const cle of ["demon-assis-calme", "demon-assis-bouche", "ange-assis-calme"]) {
  await deposer(`${HUGO.id}/serie/${cle}/video.mp4`, Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypmp42"), Buffer.alloc(2000)]), "video/mp4");
  await json(`${HUGO.id}/serie/${cle}/fond.json`, { fond: "vert" });
}
await p.waitForTimeout(9000);
const rh = await appel(HUGO, ROUTE, { action: "reagir", id: V, t: 4, cle: "coeur", cote: "demon" });
ok(rh.statut === 200, `Hugo réagit ❤️ avec son démon (${rh.statut} ${rh.error ?? ""})`);
ok(await attendre(async () => (await carteV.locator('[data-scene-autre] [data-cote-moment="demon"]').count()) === 1, 15000), "… Léa voit le démon de Hugo jaillir de sa place");

// ═══ ✍️😇😈 (lot AD4b) LES MOTS ÉCRITS DITS PAR L'ANGE OU LE DÉMON ═══
ok((await carteV.locator("[data-dire]").getAttribute("placeholder")) === "Écris, ton ange le dit…", "✍️ le champ : « Écris, ton ange le dit… »");
await p.waitForTimeout(3000);
await carteV.locator("[data-dire]").fill("Trop mignon ce chat");
await carteV.locator(".fv-dire button[type=submit]").click();
if (await attendre(async () => (await carteV.locator("[data-accord-publier]").count()) === 1, 3000)) await carteV.locator("[data-accord-publier]").click();
ok(await attendre(async () => (await carteV.locator('[data-scene-autre="mot"] [data-cote-moment="ange"]').count()) === 1, 6000), "… « Publier » : son ange jaillit de sa place");
ok(await attendre(async () => (await carteV.locator('[data-scene-autre="mot"] [data-lettres-bd="ange"]').getAttribute("aria-label").catch(() => "")) === "Trop mignon ce chat", 4000), "… et crie son mot en lettres BD");
ok((await carteV.locator('[data-siege="toi"] [data-parole]').count()) === 0, "… pas de petite bulle au-dessus de sa place");
await p.screenshot({ path: `${D}/question-sortie-5-mot-ange.png` });
const discZ = await appel(ZOE, `/api/direct/discussion-video?video=${V}`);
const motLea = (discZ.discussion?.ecrits ?? []).find((e) => e.texte === "Trop mignon ce chat");
ok(motLea?.cote === "ange" && /^https?:/.test(motLea?.rush?.calme?.video ?? ""), "… gardé dans la discussion « par son ange », avec son rush");
const revuZ = await appel(ZOE, `${ROUTE}?video=${V}`);
ok((revuZ.details?.mots ?? []).some((m) => m.texte === "Trop mignon ce chat" && m.cote === "ange"), "… et il revient à sa seconde, dit par son ange, pour qui revoit la vidéo");
await p.waitForTimeout(3000);
const rd = await appel(HUGO, ROUTE, { action: "dire", id: V, t: 5, texte: "Il triche celui-là", accord: true, cote: "demon" });
ok(rd.statut === 200 && rd.ecrit?.cote === "demon", `Hugo écrit un mot, dit par son démon (${rd.statut} ${rd.error ?? ""})`);
ok(await attendre(async () => (await carteV.locator('[data-scene-autre="mot"] [data-lettres-bd="demon"]').getAttribute("aria-label").catch(() => "")) === "Il triche celui-là", 15000), "… Léa voit son démon jaillir et crier son mot");
const rz = await appel(ZOE, ROUTE, { action: "dire", id: V, t: 6, texte: "Pas de démon ici", accord: true, cote: "demon" });
ok(rz.statut === 200 && !rz.ecrit?.cote, "… sans ange ni démon faits, le côté est ignoré (le mot part, dit par son Mini-moi)");
await carteV.locator("[data-discussion-video]").click();
ok(await attendre(async () => (await p.locator('[data-par-cote="ange"]').count()) >= 1 && (await p.locator('[data-par-cote="demon"]').count()) >= 1, 10000), "💬 la discussion : « par ton ange », « par son démon »");
await p.screenshot({ path: `${D}/question-sortie-6-discussion.png` });
await p.locator("[data-fermer-discussion]").click();

// (🙂 Moi : comme avant)
await carteV.locator('[data-cote-canape="moi"]').click();
ok((await carteV.locator("[data-dire]").getAttribute("placeholder")) !== "Écris, ton ange le dit…", "🙂 « Moi » : le champ redevient celui de son Mini-moi");
ok(/Réagis avec ton Mini-moi/.test(await carteV.locator("[data-reagis-avec-ta-figurine]").innerText()) && (await p.evaluate(() => localStorage.getItem("clikme-cote-canape"))) === "moi", "🙂 « Moi » : son Mini-moi, et le choix reste pour la vidéo suivante");

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLa question à la sortie du salon : tout est bon");
process.exit(echecs ? 1 : 0);
