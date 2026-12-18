// ⚔️ LE DUEL EN DIRECT DANS LE SALON, DANS UN VRAI NAVIGATEUR (deux iPhone) — lot L2 (`duel-direct.ts`, `duel-direct.tsx` ;
// maquette validée le 5 décembre 2026, https://claude.ai/artifact/G6J9zVXWpPCS1GF5DMu84n), contre le faux Supabase et un
// faux YouTube.
//
// « La demande au stade ». Elodie (😐) et Teddy sont entrés dans la salle, sur leur téléphone ; Fabiano (😂) aussi, sur le
// sien (par la route). Fabiano défie Elodie : les deux sont dans la salle, le duel se joue tout de suite. Elodie voit
// « ⚔️ Fabiano te lance un duel ! », 20 s pour accepter ; Teddy, « ⚔️ Fabiano défie Elodie ». Elodie accepte : les
// fauteuils s'effacent, le face-à-face ; « Ton tour, le seul », les trois armes ; elle lève une pancarte. Teddy choisit
// Elodie, lui envoie un ❤️, passe chez Fabiano quand Fabiano montre sa preuve (3 s rejouées sur la vidéo), revient chez
// Elodie pendant le dernier mot. Le verdict tombe tout de suite : « 🏁 La salle a basculé chez toi ». Teddy donne une
// mention ; Elodie la voit arriver, et l'épisode est là. Ensuite, un défi à quelqu'un qui n'est pas dans la salle reste un
// duel éclair.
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

const qui = (n, prenom) => ({ id: `d1d1d1d1-0000-4000-8000-00000002dd0${n}`, jeton: `jeton-duel-direct-nav-0${n}`, prenom });
const ELODIE = qui(1, "Elodie");
const FABIANO = qui(2, "Fabiano");
const TEDDY = qui(3, "Teddy");
const KILIAN = qui(4, "Kilian");
const GENS = [ELODIE, FABIANO, TEDDY, KILIAN];
const maintenant = new Date().toISOString();
await semer("human_habitants", GENS.map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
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
  await semer("clik_ma_figurine", [{ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/perso/v1/assise.png`, parle: `${x.id}/perso/v1/assise.png`, prete_le: maintenant }]);
}
// (😇😈 lot AD5 : Elodie et Fabiano ont leur ange et leur démon, assis)
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypmp42"), Buffer.alloc(2000)]);
for (const x of [ELODIE, FABIANO])
  for (const cle of ["ange-assis-calme", "ange-assis-bouche", "demon-assis-calme", "demon-assis-bouche"]) {
    await deposer(`${x.id}/serie/${cle}/video.mp4`, MP4, "video/mp4");
    await json(`${x.id}/serie/${cle}/fond.json`, { fond: "vert" });
  }
const V = "dDirect0001";
for (const t of ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"])
  await json(`decouvrir/selection/${jour}/${t}.json`, { jour, theme: t, jeunes: false, videos: t === "humour" ? [{ id: V, titre: "La demande au stade", chaine: "La chaîne d’essai", duree: 300, publiee: maintenant, vues: 4000 }] : [], le: maintenant });

const ROUTE = "/api/direct/fil-videos";
const appel = async (x, corps) => {
  const r = await fetch(`${BASE}${ROUTE}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${x.jeton}` }, body: JSON.stringify(corps) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
ok((await appel(ELODIE, { action: "camp", id: V, camp: 2 })).statut === 200, "(Elodie n'a pas trouvé ça drôle : 😐)");
ok((await appel(FABIANO, { action: "camp", id: V, camp: 1 })).statut === 200, "(Fabiano a ri : 😂)");
ok((await appel(KILIAN, { action: "camp", id: V, camp: 2 })).statut === 200, "(Kilian non plus : 😐 — il n'entrera pas dans la salle)");

const FAUX_YT = `
window.__yt = [];
window.YT = { Player: function (el, o) {
  const moi = { id: o.videoId, etat: -1, parti: false, t0: 0, cale: null };
  window.__yt.push(moi);
  const f = document.createElement("iframe");
  f.setAttribute("data-faux", o.videoId);
  el.replaceWith(f);
  const ev = o.events || {};
  const jouer = () => { moi.etat = 1; moi.t0 = Date.now(); ev.onStateChange && ev.onStateChange({ data: 1 }); };
  this.mute = () => {}; this.unMute = () => {}; this.isMuted = () => true; this.setVolume = () => {};
  this.playVideo = jouer;
  this.pauseVideo = () => { moi.etat = 2; ev.onStateChange && ev.onStateChange({ data: 2 }); };
  this.seekTo = (s) => { moi.cale = s; moi.t0 = Date.now() - (Number(s) || 0) * 1000; };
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
const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
async function telephone(x) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
  await ctx.addCookies([{ name: "clikme_habitant", value: x.jeton, url: BASE }]);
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
  p.on("pageerror", (e) => erreurs.push(`${x.prenom} : ${String(e)}`));
  return p;
}
const attendre = async (f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
};
const texte = async (loc) => (await loc.first().innerText({ timeout: 4000 }).catch(() => "")).replace(/\s+/g, " ").trim();
const propre = async (p, nom) => {
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `${nom} : rien ne déborde`);
  ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), `${nom} : jamais le mot interdit`);
};
/** (un toast du duel — ils passent vite : on garde tous ceux qu'on a vus) */
const toastsVus = new Map();
async function guetterToasts(p, nom) {
  await p.exposeFunction(`__toast${nom}`, (t) => toastsVus.set(nom, [...(toastsVus.get(nom) ?? []), t]));
  await p.addInitScript(() => {});
  await p.evaluate((n) => {
    new MutationObserver(() => {
      for (const el of document.querySelectorAll("[data-toast-direct]")) {
        if (el.dataset.vu) continue;
        el.dataset.vu = "1";
        window[`__toast${n}`](el.textContent);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }, nom);
}
const aVu = (nom, re) => (toastsVus.get(nom) ?? []).some((t) => re.test(t));

async function entrer(p, x) {
  await p.goto(`${BASE}/collection?fil=videos#decouvrir`, { waitUntil: "domcontentloaded" });
  await fermerPablito(p, "#o-decouvrir");
  const carte = p.locator(`[data-fil-videos] article[data-video="${V}"]`);
  ok(await attendre(async () => (await carte.count()) === 1, 45000), `${x.prenom} : le fil s'ouvre`);
  ok(await attendre(() => p.evaluate((id) => (window.__yt ?? []).some((y) => y.id === id && y.etat === 1 && !y.parti), V)), `${x.prenom} : la vidéo joue`);
  await carte.locator("[data-entrer]").click();
  ok(await attendre(async () => (await carte.locator("[data-gradin]").count()) === 1, 12000), `${x.prenom} entre dans la salle`);
  return carte;
}

// ═══ ELODIE ET TEDDY ENTRENT, CHACUN SUR SON TÉLÉPHONE ; FABIANO AUSSI (PAR LA ROUTE) ═══
const pE = await telephone(ELODIE);
const pT = await telephone(TEDDY);
const carteE = await entrer(pE, ELODIE);
const carteT = await entrer(pT, TEDDY);
await guetterToasts(pE, "E");
await guetterToasts(pT, "T");
ok((await appel(FABIANO, { action: "entrer", id: V })).statut === 200, "(Fabiano entre dans la salle)");
const cleElodie = (await appel(ELODIE, { action: "regarder", id: V, dedans: true })).salle?.cle;
const cleKilian = (await appel(KILIAN, { action: "regarder", id: V })).salle?.cle;
ok(Boolean(cleElodie && cleKilian), "(la clé d'Elodie dans la salle, celle de Kilian)");

// ═══ FABIANO DÉFIE ELODIE : LES DEUX SONT DANS LA SALLE, LE DUEL SE JOUE TOUT DE SUITE ═══
const lance = await appel(FABIANO, { action: "duel-lancer", id: V, contre: cleElodie, joueAvec: "demon" });
ok(lance.duel?.a?.cote === "demon" && /^https?:/.test(lance.duel?.a?.rush?.calme?.video ?? ""), "😈 Fabiano lance le duel avec son démon (son côté gardé, ses rushes assis)");
ok(lance.statut === 200 && lance.duel?.direct?.etape === "defi", `les deux sont dans la salle : le duel est en direct (${lance.statut} ${lance.duel?.direct?.etape ?? lance.error ?? ""})`);
const ID = lance.duel?.id;
const defi = pE.locator(`[data-defi-direct="${ID}"]`);
ok(await attendre(async () => (await defi.count()) === 1, 12000), "Elodie : le défi arrive dans la salle");
ok(/Le démon de Fabiano te lance un duel !/.test(await texte(defi)) && /J’ai ri/.test(await texte(defi)), `… « ${await texte(defi)} »`);
ok((await defi.locator("[data-joue-avec]").count()) === 3 && (await defi.locator("[data-qui-joue]").getAttribute("data-qui-joue")) === "ange" && /Accepter avec mon ange/.test(await texte(defi.locator("[data-accepter-duel]"))), "😇😈 « Qui joue pour toi ? » : 😇 · 😈 · 🙂, le côté du canapé coché");
const reste = Number(await defi.locator("[data-reste-defi]").getAttribute("data-reste-defi"));
ok(reste > 5 && reste <= 20, `… 20 s pour accepter (il en reste ${reste})`);
ok(await attendre(async () => /Le démon de Fabiano défie Elodie · \d+ s pour accepter/.test(await texte(pT.locator(`[data-defi-salle="${ID}"]`))), 12000), `Teddy : « ${await texte(pT.locator(`[data-defi-salle="${ID}"]`))} »`);
await pE.screenshot({ path: `${D}/duel-direct-1-defi.png` });
await pT.screenshot({ path: `${D}/duel-direct-1-defi-teddy.png` });
const deuxieme = await appel(TEDDY, { action: "duel-lancer", id: V, contre: cleElodie });
ok(deuxieme.statut >= 400, "(Teddy, sans camp, ne lance rien)");

// ═══ ELODIE ACCEPTE : LE FACE-À-FACE ═══
// (elle joue elle-même : « 🙂 Moi »)
await defi.locator('[data-joue-avec="moi"]').click();
ok(/^Accepter$/.test((await texte(defi.locator("[data-accepter-duel]"))).trim()), "… « 🙂 Moi » : « Accepter »");
await defi.locator("[data-accepter-duel]").click();
const sceneE = carteE.locator(`[data-scene-direct="${ID}"]`);
ok(await attendre(async () => (await sceneE.getAttribute("data-etape-direct")) === "tour-b", 8000), "Elodie accepte : les fauteuils s'effacent, le face-à-face");
ok((await carteE.locator("[data-gradin]").count()) === 0, "… la salle des fauteuils laisse la place");
ok(/Ton tour, le seul/.test(await texte(sceneE.locator("[data-tour-direct]"))), `… « ${await texte(sceneE.locator("[data-tour-direct]"))} »`);
ok(/Toi · 0:(30|29|28|27|26|25)/.test(await texte(sceneE.locator("[data-chrono-direct]"))), `… le chrono de 30 s (« ${await texte(sceneE.locator("[data-chrono-direct]"))} »)`);
ok((await sceneE.locator("[data-arme-direct]").count()) === 3, "… les trois armes : 🎙 sa voix, 🪧 une pancarte, ⏪ une preuve");
ok((await carteE.locator(".fv-actions").isHidden()) && (await carteE.locator("[data-dire]").isHidden()), "… elles remplacent les réactions du bas");
ok(/Ça t’a fait rire/.test(await texte(sceneE.locator(".dd-question"))), "… la question de la vidéo en titre");
ok(/😈 Le démon de Fabiano contre toi/.test(await texte(sceneE.locator("[data-titre-cotes]"))), `😇😈 « ${await texte(sceneE.locator("[data-titre-cotes]"))} »`);
ok((await sceneE.locator('[data-joueur-direct="a"][data-cote-joueur="demon"]').count()) === 1 && (await sceneE.locator('[data-joueur-direct="b"][data-cote-joueur]').count()) === 0, "… le démon de Fabiano assis à sa place, Elodie elle-même");
await pE.screenshot({ path: `${D}/duel-direct-2-ton-tour.png` });
const sceneT = carteT.locator(`[data-scene-direct="${ID}"]`);
ok(await attendre(async () => (await sceneT.count()) === 1, 10000), "Teddy : le face-à-face aussi");
ok(await attendre(async () => /Le tour d’Elodie|Le tour d'Elodie/.test(await texte(sceneT.locator("[data-tour-direct]"))), 5000), `… « ${await texte(sceneT.locator("[data-tour-direct]"))} »`);
ok(/Elodie prépare son tour/.test(await texte(sceneT.locator("[data-sous-direct]"))), `… « ${await texte(sceneT.locator("[data-sous-direct]"))} »`);
ok((await sceneT.locator("[data-avec-qui]").count()) === 1 && /Tu es avec qui \?/.test(await texte(sceneT.locator("[data-avec-qui]"))), "… « Tu es avec qui ? » : deux gros boutons");
ok((await sceneT.locator("[data-tete-direct]").count()) === 1 && Number(await sceneT.locator("[data-tete-direct]").getAttribute("data-place")) === 50, "… sa tête dans la bande, au milieu (il n'a pas de camp)");

// ═══ TEDDY CHOISIT ELODIE, LUI ENVOIE UN ❤️ ; ELODIE LÈVE SA PANCARTE ═══
await sceneT.locator('[data-avec="b"]').click();
ok(await attendre(async () => Number(await sceneT.locator("[data-tete-direct]").getAttribute("data-place")) < 42, 6000), "Teddy choisit Elodie : sa tête traverse vers elle");
ok(await attendre(async () => aVu("T", /Tu passes chez Elodie/), 4000), "… « 🚶 Tu passes chez Elodie »");
await sceneT.locator('[data-coeur-direct="b"]').click();
ok(await attendre(async () => aVu("T", /❤️ à Elodie · personne d’autre ne voit combien/), 4000), "… « ❤️ à Elodie · personne d’autre ne voit combien »");
await sceneE.locator('[data-arme-direct="pancarte"]').click();
await sceneE.locator("[data-pancarte-direct-texte]").fill("ELLE A DIT OUI. FIN DU DÉBAT.");
await pE.screenshot({ path: `${D}/duel-direct-3-pancarte.png` });
await sceneE.locator("[data-lever-pancarte]").click();
ok(await attendre(async () => (await sceneE.getAttribute("data-etape-direct")) === "montre-b", 6000), "Elodie lève sa pancarte : elle passe devant la salle");
ok(/ELLE A DIT OUI/.test(await texte(sceneE.locator('[data-pancarte-direct="b"]'))), "… au-dessus de son Mini-moi");
ok(await attendre(async () => /ELLE A DIT OUI/.test(await texte(sceneT.locator('[data-pancarte-direct="b"]'))), 8000), "Teddy la voit aussi");
ok(await attendre(async () => aVu("E", /Teddy passe chez toi/), 8000), "Elodie : « 🚶 Teddy passe chez toi »");
ok(await attendre(async () => aVu("E", /Teddy t’envoie un cœur/), 6000), "… « ❤️ Teddy t’envoie un cœur »");
ok(Number(await sceneE.locator("[data-jauge-direct]").getAttribute("data-jauge-direct")) < 50, "… la jauge VS penche vers elle, sans chiffres");
await pE.screenshot({ path: `${D}/duel-direct-4-pancarte-levee.png` });

// ═══ LE TOUR DE FABIANO : SA PREUVE, 3 S REJOUÉES SUR LA VIDÉO ═══
ok(await attendre(async () => (await sceneE.getAttribute("data-etape-direct")) === "tour-a", 10000), "la pancarte lue, le tour de Fabiano");
ok(/Le tour de Fabiano/.test(await texte(sceneE.locator("[data-tour-direct]"))), `… « ${await texte(sceneE.locator("[data-tour-direct]"))} »`);
ok((await sceneE.locator("[data-reagis-direct]").count()) === 1, "… Elodie, qui écoute, garde ses réactions");
const preuve = await appel(FABIANO, { action: "duel-jouer", id: V, duel: ID, arme: "preuve", t: 12 });
ok(preuve.statut === 200 && preuve.duel?.direct?.etape === "montre-a", `Fabiano montre sa preuve (${preuve.statut} ${preuve.duel?.direct?.etape ?? preuve.error ?? ""})`);
ok(await attendre(async () => /La preuve de Fabiano · 0:12 → 0:15/.test(await texte(sceneT.locator("[data-sous-direct]"))), 8000), `Teddy : « ${await texte(sceneT.locator("[data-sous-direct]"))} »`);
ok(await attendre(() => pT.evaluate((id) => (window.__yt ?? []).some((y) => y.id === id && y.cale === 12 && !y.parti), V), 4000), "… les 3 s rejouées sur la vidéo, en haut");
// 😂 (la rangée « Réagis », maquette validée le 5 décembre 2026) pendant le tour, Teddy rit ; Elodie le voit
ok((await sceneT.locator("[data-reagir-salle] [data-reagir-duel]").count()) === 5, "Teddy, pendant le tour : « Réagis : 😂 😱 😠 👏 🤔 »");
await sceneT.locator('[data-reagir-duel="rire"]').click();
ok(await attendre(async () => (await sceneT.locator('[data-envol="😂"]').count()) >= 1, 4000), "… un toucher : 😂 s'envole de sa tête dans la bande");
ok(await attendre(async () => aVu("E", /😂 Teddy rit/), 8000), "Elodie, qui joue : « 😂 Teddy rit »");
await sceneT.locator('[data-avec="a"]').click();
ok(await attendre(async () => aVu("T", /Tu passes chez Fabiano/), 4000), "Teddy passe chez Fabiano");
ok(await attendre(async () => aVu("E", /Teddy passe chez Fabiano/), 8000), "Elodie : « 🚶 Teddy passe chez Fabiano »");
await pT.screenshot({ path: `${D}/duel-direct-5-preuve-teddy.png` });

// ═══ LE DERNIER MOT À LA SALLE ; TEDDY REVIENT ═══
ok(await attendre(async () => (await sceneT.getAttribute("data-etape-direct")) === "dernier-mot", 10000), "les deux tours joués : le dernier mot à la salle");
ok(aVu("T", /10 s pour te décider/) || (await attendre(async () => aVu("T", /10 s pour te décider/), 3000)), "… Teddy : « 🗳️ 10 s pour te décider »");
await sceneT.locator('[data-avec="b"]').click();
ok(await attendre(async () => aVu("T", /Tu reviens chez Elodie/), 4000), "Teddy revient chez Elodie : « 🚶 Tu reviens chez Elodie »");
ok(await attendre(async () => aVu("E", /Teddy revient chez toi/), 8000), "Elodie : « 🚶 Teddy revient chez toi »");
await pE.screenshot({ path: `${D}/duel-direct-6-dernier-mot.png` });

// ═══ LE VERDICT, TOUT DE SUITE ; LES MENTIONS ═══
ok(await attendre(async () => (await sceneE.getAttribute("data-etape-direct")) === "verdict", 14000), "le verdict tombe tout de suite (pas à 21 h)");
ok(await attendre(async () => /La salle a basculé chez toi · ses mentions/.test(await texte(sceneE.locator("[data-verdict-direct]"))), 8000), `Elodie : « ${(await texte(sceneE.locator("[data-verdict-direct] h4")))} »`);
// (hors de « 🗳️ Et tes potes ? », qui dit jusqu'à quand votent les potes : « jusqu'à demain 21 h 21 » si le duel finit à 21 h 21)
const verdictHorsPotes = await sceneE.locator("[data-verdict-direct]").evaluate((e) => {
  const c = e.cloneNode(true);
  c.querySelectorAll("[data-potes-joueurs], style").forEach((x) => x.remove());
  return c.textContent ?? "";
});
ok(!/21 h/.test(verdictHorsPotes), "… sans « 21 h »");
ok(await attendre(async () => /Donne une mention/.test(await texte(sceneT.locator("[data-verdict-direct]"))), 8000), "Teddy : « Donne une mention (un toucher) »");
ok((await appel(TEDDY, { action: "duel-bouger", id: V, duel: ID, cote: "a" })).statut === 409, "au verdict, on ne traverse plus");
await sceneT.locator('[data-mention-direct="drole"] [data-pour="a"]').click();
ok(await attendre(async () => /Merci ! Demain, dans le fil : « ⚔️ Qui avait raison \? »/.test(await texte(sceneT.locator("[data-merci-direct]"))), 5000), "Teddy donne « 😂 Le plus drôle » à Fabiano : « ✓ Merci ! … »");
ok(await attendre(async () => /Fabiano/.test(await texte(sceneE.locator('[data-mention-gagnee="drole"]'))), 12000), "Elodie voit la mention arriver : « 😂 Le plus drôle · Fabiano »");
ok(await attendre(async () => (await sceneE.locator("[data-ouvrir-episode]").count()) === 1, 5000), "… et l'épisode du débat est là");
await pE.screenshot({ path: `${D}/duel-direct-7-verdict.png` });
await pT.screenshot({ path: `${D}/duel-direct-7-verdict-teddy.png` });
await propre(pE, "Elodie");
await propre(pT, "Teddy");
await sceneE.locator("[data-retour-salle]").click();
ok(await attendre(async () => (await carteE.locator("[data-gradin]").count()) === 1, 5000), "« ↩ La salle » : les fauteuils reviennent");

// ═══ UN DÉFI À QUELQU'UN QUI N'EST PAS DANS LA SALLE : LE DUEL ÉCLAIR, COMME AVANT ═══
const eclair = await appel(FABIANO, { action: "duel-lancer", id: V, contre: cleKilian });
const soir = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date())) >= 20;
if (soir) ok(eclair.statut === 409, "après 20 h : pas de duel éclair à distance (Kilian n'est pas dans la salle)");
else ok(eclair.statut === 200 && !eclair.duel?.direct, `Kilian n'est pas dans la salle : un duel éclair, à distance (${eclair.statut})`);

ok(!erreurs.length, `aucune erreur dans les pages${erreurs.length ? ` : ${erreurs.slice(0, 3).join(" | ")}` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLe duel en direct : tout est bon.");
process.exit(echecs ? 1 : 0);
