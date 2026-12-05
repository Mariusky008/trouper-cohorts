// 👋 LA BIENVENUE EN 40 SECONDES (l'audit UX, lot 2 ; refaite le 4 décembre 2026, puis ramenée à 40 s le 5 décembre,
// `docs/univers/suite.md` 4.6 : `app/collection/bienvenue-intro.tsx`, `lib/direct/bienvenue-intro.ts` ; la version longue,
// mise de côté, `?demo=longue`) — contre le faux Supabase, jamais la vraie base, jamais un vrai visage (les figurines
// d'essai sont des formes de couleur), jamais le vrai YouTube (les vignettes sont servies par l'essai).
//
// Un nouveau venu, à sa toute première arrivée : « Pablito te montre ClikMe. », « ▶ Regarder (avec le son) » (sur iPhone,
// le son ne part qu'après un toucher) ; puis six temps dans les vrais écrans de l'appli, enchaînés par un doigt, la voix
// enregistrée de Pablito (plus de bulle de texte : un rond qui pulse) : le fil des vidéos du jour (quatre, on s'arrête,
// « Entrer ») ; le salon, ta réaction et celle de Fabiano en grands moments, son duel, la salle vote ; pas de montage,
// l'épisode, le partage, les votes ; le baromètre ClikMe dans « Mes groupes », « 🔥 Ta bande » ; la messagerie de la bande
// (la vidéo d'une figurine, un geste, un mème) et son générique ; au café, en vrai. Puis « Créer ma figurine »,
// « ↻ Revoir ». Pendant la démo, seulement « Passer ». « Passer » : une seule fois sur ce téléphone. Le mouvement réduit :
// la fin tout de suite. Sur un ordinateur : au milieu, à la taille d'un téléphone. Rien ne déborde, jamais le mot interdit,
// aucune erreur. (Sans figurines d'essai, l'ancienne bienvenue la remplace : `tuto.mjs`.)
import sharp from "sharp";
import { BASE, D, F, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// ─── les figurines de l'essai du visage : huit prêtes (le propriétaire d'abord), une pas encore découpée ───
const PRENOMS = ["Marius", "Elodie", "Zoé", "Fabiano", "Inès", "Sami", "Nora", "Théo"];
const COULEURS = ["#c0392b", "#2980b9", "#27ae60", "#8e44ad", "#d35400", "#16a085", "#f39c12", "#2c3e50"];
const rect = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();
const ids = PRENOMS.map((_, k) => `be${String(k).padStart(10, "0")}`);
for (const [k, prenom] of PRENOMS.entries()) {
  const d = `essais-visage/${ids[k]}`;
  await json(`${d}/fiche.json`, { id: ids[k], prenom, moi: k === 0, le: new Date(Date.now() - (10 - k) * 60000).toISOString(), accord: true });
  await json(`${d}/reperes.json`, { ratio: 0.6, reperes: { tete: [0.3, 0.04, 0.4, 0.3], pivot: [0.5, 0.32] }, boite: [0, 0, 1, 1], tetePx: [0, 0, 1, 1], taille: [300, 500] });
  await deposer(`${d}/corps.png`, await rect(300, 500, COULEURS[k]), "image/png");
  await deposer(`${d}/corps-sans-tete.png`, await rect(300, 500, COULEURS[k]), "image/png");
  await deposer(`${d}/tete.png`, await rect(120, 150, "#f5cba7"), "image/png");
  for (const e of ["sourire", "rire", "surprise"]) await deposer(`${d}/tete-${e}.png`, await rect(120, 150, e === "rire" ? "#f1948a" : "#fad7a0"), "image/png");
}
const PAS_PRETE = "be9999999999";
await json(`essais-visage/${PAS_PRETE}/fiche.json`, { id: PAS_PRETE, prenom: "Jules", moi: false, le: new Date().toISOString(), accord: true });
// ─── les vidéos du jour (la sélection des 15-17 ans) : le fil de la démo (quatre), et sa vidéo (la première animaux) ───
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const sel = (videos) => ({ videos: videos.map(([id, titre]) => ({ id, titre, chaine: "La chaîne d'essai", duree: 120 })), le: new Date().toISOString() });
await json(`decouvrir/selection/${jour}/foot-jeunes.json`, sel([["footfootfo1", "Le but de l'année"]]));
await json(`decouvrir/selection/${jour}/musique-jeunes.json`, sel([["musiquemus1", "Le concert surprise"]]));
await json(`decouvrir/selection/${jour}/humour-jeunes.json`, sel([["humourhumo1", "La caméra cachée"]]));
await json(`decouvrir/selection/${jour}/animaux-jeunes.json`, sel([["animauxani1", "Le chat qui saute trop loin"]]));

const PNG = await rect(16, 9, "#555555");
const b = await lancer();
const erreurs = [];
/** Un téléphone neuf (aucune figurine), le cadre YouTube et les vignettes servis par l'essai. */
const tel = async (options = {}) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...options });
  await ctx.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
  await ctx.route(/^https:\/\/www\.youtube-nocookie\.com\/embed\//, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><body style='margin:0;background:#3a3a3a'></body>" }));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  return p;
};
const etape = (p, cle, timeout = 15000) => p.waitForSelector(`.bd[data-etape="${cle}"]`, { timeout });
const visible = (p, sel) => p.locator(sel).first().isVisible();
const dansLEcran = (p, sel) =>
  p.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return !!r && r.width > 0 && r.height > 0 && r.top >= -1 && r.bottom <= window.innerHeight + 1 && r.left >= -1 && r.right <= window.innerWidth + 1;
  }, sel);
const debordement = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const sansMotInterdit = async (p) => !/exemple/i.test(await p.evaluate(() => document.body.innerText));
const imagesChargees = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].every((i) => i.complete && i.naturalWidth > 0), sel);

// ═══ UN NOUVEAU VENU : UN TOUCHER, PUIS CLIKME EN 40 SECONDES ═══
const p = await tel();
await p.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await p.waitForSelector(".bd[data-bienvenue-demo][data-intro-demo]", { timeout: 60000 });
await etape(p, "depart", 30000);
ok((await p.locator(".tu").count()) === 0, "à la première arrivée : la démo, pas l'ancienne bienvenue");
ok((await p.locator("[data-depart-demo]").innerText()).includes("Pablito te montre ClikMe."), "le départ : « Pablito te montre ClikMe. »");
ok((await p.locator("[data-regarder-demo]").innerText()).trim() === "▶ Regarder (avec le son)" && (await p.locator("[data-regarder-demo]").isEnabled()), "« ▶ Regarder (avec le son) » : sur iPhone, le son part après un toucher");
ok((await visible(p, "[data-passer-demo]")) && (await p.locator("[data-creer-demo], [data-deja-demo]").count()) === 0, "pendant la démo, seulement « Passer » (« Créer ma figurine » attend la fin)");
ok((await dansLEcran(p, "[data-passer-demo]")) && (await dansLEcran(p, "[data-regarder-demo]")), "les boutons tiennent dans l'écran, sans défiler");
const FICHIERS = ["intro-1", "intro-2", "intro-3", "intro-4", "intro-5", "intro-6"];
const voix = await Promise.all(FICHIERS.map((n) => p.evaluate((u) => fetch(u).then((r) => r.ok && (r.headers.get("content-type") || "").includes("audio")), `/collection/pablito/${n}.mp3`)));
ok(voix.every(Boolean), `les six phrases de Pablito, enregistrées, sont servies (${FICHIERS.filter((_, k) => !voix[k]).join(", ") || "toutes"})`);
await p.screenshot({ path: `${D}/bienvenue-demo-0-depart.png` });

// 1 · le fil d'actualité : quatre vraies vidéos du jour, on s'arrête sur la dernière, qui est dans la salle, « Entrer »
await p.locator("[data-regarder-demo]").click();
await etape(p, "fil", 5000);
ok((await p.locator(".bi-barres i").count()) === 6 && (await p.locator("[data-pablito-demo]").count()) === 1, "six barres, six temps ; Pablito dans un rond, en haut");
ok((await p.locator(".bd-phrase, .bd-bulle").count()) === 0 && (await p.locator("[data-phrase-demo]").textContent()).startsWith("Tout commence avec tes vidéos"), "plus de bulle de texte (ce qu'il dit reste lu à qui ne voit pas)");
const cartes = await p.locator("[data-carte-demo]").evaluateAll((l) => l.map((x) => x.getAttribute("data-carte-demo")));
ok(cartes.join(",") === "footfootfo1,musiquemus1,humourhumo1,animauxani1", `les vidéos du jour, celle de la démo en dernier (${cartes.join(", ")})`);
ok((await p.locator(".fA img.vign").count()) === 4 && (await p.locator(".fA img.vign").first().getAttribute("src")).startsWith("https://i.ytimg.com/vi/footfootfo1/"), "leurs vraies vignettes");
await p.screenshot({ path: `${D}/bienvenue-demo-1-fil.png` });
await p.waitForSelector('[data-fil-demo="arrete"]', { timeout: 5000 });
await p.waitForSelector(".fA.rx2", { timeout: 3000 });
const surLaCarte = (await p.locator(".fA .p4").innerText()).replace(/\s+/g, " ");
ok(surLaCarte.includes("Fabiano") && surLaCarte.includes("La honte") && surLaCarte.includes("Le chat qui saute trop loin") && surLaCarte.includes("dans la salle"), `on s'arrête : Fabiano a réagi, qui est dans la salle (${surLaCarte.slice(0, 110)}…)`);
await p.waitForSelector('[data-doigt-demo="entrer"]', { timeout: 4000 });
ok(await dansLEcran(p, '[data-doigt-demo="entrer"]'), "le doigt va sur « 🛋️ Entrer »");
await p.screenshot({ path: `${D}/bienvenue-demo-1b-entrer.png` });

// 2 · le salon : ta réaction en grand, la sienne, son duel, la salle vote
await etape(p, "salon");
await p.waitForSelector('[data-salon-demo="moi"]', { timeout: 4000 });
await p.waitForTimeout(700);
ok((await p.locator('.fB [data-grand-moment="coeur"] [data-vedette]').getAttribute("data-vedette")) === ids[1] && (await p.locator('.fB [data-grand-moment="coeur"] [data-bulle-moment]').innerText()).trim() === "J’ADORE !!", "ta réaction, comme dans l'appli : le grand moment « J’ADORE !! » (le composant des salons)");
ok((await p.locator(".fB .salle [data-fig-demo]").count()) === 5 && (await p.locator(`.fB [data-place-demo="${ids[1]}"]`).evaluate((x) => getComputedStyle(x).opacity)) === "0", "les cinq fauteuils ; ta figurine a quitté le sien");
await p.screenshot({ path: `${D}/bienvenue-demo-2-salon.png` });
await p.waitForSelector('[data-salon-demo="lui"]', { timeout: 4000 });
await p.waitForTimeout(700);
ok((await p.locator('.fB [data-grand-moment="colere"] [data-vedette]').getAttribute("data-vedette")) === ids[3] && (await p.locator('.fB [data-grand-moment="colere"] [data-bulle-moment]').innerText()).trim() === "LA HONTE !!!", "Fabiano : « LA HONTE !!! »");
ok((await p.locator(".fB .dits .vu").count()) === 2, "les autres écrivent au salon");
await p.screenshot({ path: `${D}/bienvenue-demo-2b-lui.png` });
await p.waitForSelector(".fB.defi", { timeout: 3000 });
ok((await p.locator("[data-defi-demo]").innerText()).includes("Fabiano te lance un duel"), "« ⚔️ Fabiano te lance un duel ! »");
await p.waitForSelector('[data-salon-demo="duel"]', { timeout: 3000 });
await p.waitForTimeout(800);
ok((await p.locator(".fB .duelliste [data-fig-demo]").count()) === 2 && (await p.locator(".fB .salle").evaluate((x) => getComputedStyle(x).opacity)) === "0" && (await p.locator(".fB .vote .mini").count()) === 3, "les fauteuils s'effacent : les deux face à face, la salle en petit, dessous");
await p.waitForSelector('[data-salon-demo="vote"]', { timeout: 5000 });
ok((await p.locator("[data-verdict-demo]").innerText()).includes("La salle penche pour Fabiano") && (await p.locator(".fB .mini em.vu").count()) === 3, "la salle vote, « 🏁 La salle penche pour Fabiano »");
await p.screenshot({ path: `${D}/bienvenue-demo-2c-duel.png` });

// 3 · pas de montage : l'extrait, les trois moments, l'épisode, le partage, les votes
await etape(p, "episode");
await p.waitForSelector(".fC.pdm", { timeout: 3000 });
ok((await p.locator(".fC .nomont").innerText()).includes("Pas de montage"), "« Pas de montage »");
await p.waitForSelector('[data-episode-demo="moments"]', { timeout: 3000 });
await p.waitForFunction(() => document.querySelectorAll(".fC .slot.vu").length === 3, null, { timeout: 5000 }).catch(() => null);
ok((await p.locator(".fC .slot.vu").count()) === 3 && (await p.locator(".fC .seg.vu").count()) === 3 && (await p.locator(".fC .clip .pers [data-fig-demo]").count()) === 2, "vos figurines débattent ; ClikMe découpe les trois meilleurs moments");
await p.screenshot({ path: `${D}/bienvenue-demo-3-moments.png` });
await p.waitForSelector('[data-episode-demo="episode"]', { timeout: 3000 });
const ep = (await p.locator(".fC .ep").textContent()).replace(/\s+/g, " ");
ok(ep.includes("ÉPISODE") && ep.includes("Le piège du stade !") && ep.includes("PARTAGER L'ÉPISODE"), `l'épisode (${ep.slice(0, 100)}…)`);
await p.waitForSelector('[data-doigt-demo="whatsapp"]', { timeout: 4000 });
ok((await p.locator(".fC.sheet").count()) === 1 && (await p.locator(".fC .apps").innerText()).includes("WhatsApp"), "« Partager l'épisode » : WhatsApp, Instagram, TikTok…");
await p.waitForSelector('[data-episode-demo="envoye"]', { timeout: 3000 });
await p.waitForSelector('[data-votes-demo="47"]', { timeout: 4000 });
ok(true, "parti chez tes potes : les votes montent (47)");
await p.screenshot({ path: `${D}/bienvenue-demo-3b-votes.png` });

// 4 · le baromètre ClikMe, dans « Mes groupes »
await etape(p, "barometre");
await p.waitForSelector('[data-barometre-demo="chauffe"]', { timeout: 3000 });
ok((await p.locator(".fD .nav span.la").innerText()).includes("Mes groupes") && (await p.locator(".fD .baro").innerText()).includes("Ton baromètre ClikMe"), "le doigt ouvre « Mes groupes » : le baromètre ClikMe");
await p.waitForSelector(".fD .ami.c1", { timeout: 3000 });
ok((await p.locator(".fD .evt.vu").innerText()).includes("Ton duel avec Fabiano"), "chaque moment partagé envoie ses émojis et chauffe un rayon (« ⚔️ Ton duel avec Fabiano »)");
await p.waitForSelector('[data-barometre-demo="brulant"]', { timeout: 8000 });
ok((await p.locator(".fD .ami.c3").count()) === 4 && (await p.locator(".fD .temp.t3.vu").innerText()).includes("Brûlant"), "les quatre rayons brûlent");
await p.screenshot({ path: `${D}/bienvenue-demo-4-barometre.png` });
await p.waitForSelector('[data-barometre-demo="bande"]', { timeout: 4000 });
const groupe = (await p.locator("[data-groupe-demo]").innerText()).replace(/\s+/g, " ");
ok(groupe.includes("🔥 Ta bande") && groupe.includes("Fabiano") && groupe.includes("Nouveau"), `« 🔥 Ta bande » arrive dans tes groupes (${groupe})`);
await p.screenshot({ path: `${D}/bienvenue-demo-4b-bande.png` });

// 5 · la bande : la proposition, sa messagerie, son générique
await etape(p, "bande");
await p.waitForSelector('[data-bande-demo="salon"]', { timeout: 3000 });
ok((await p.locator(".fE .push").innerText()).includes("Et si vous vous retrouviez en vrai"), "« Et si vous vous retrouviez en vrai ? »");
await p.waitForSelector(".fE.c3", { timeout: 4000 });
ok((await p.locator("[data-messagerie-demo] header").innerText()).includes("Ici, on se parle avec sa figurine") && (await p.locator(".fE .assis [data-fig-demo]").count()) === 5, "la messagerie de la bande : leurs figurines dans leur salon");
ok((await p.locator("[data-video-figurine-demo] [data-fig-demo]").count()) === 1 && (await p.locator("[data-video-figurine-demo]").innerText()).includes("Café samedi") && (await p.locator("[data-meme-demo]").textContent()).includes("J'AVAIS RAISON"), "la vidéo d'une figurine (« Café samedi ? »), un geste, un mème");
// (5 décembre 2026, le propriétaire : qui arrive une heure après lit tout ce qui s'est dit) l'historique écrit, sous le salon
const historique = await p.locator("[data-historique-demo]").innerText();
ok(/nouveau depuis ton passage/i.test(historique) && historique.includes("hier"), `l'historique écrit : ce qui s'est dit avant ton passage, puis le repère (${historique.replace(/\s+/g, " ").slice(0, 90)}…)`);
ok(await p.evaluate(() => { const i = document.querySelector("[data-video-figurine-demo] img.decor"); return !!i && i.complete && i.naturalWidth > 0; }), "là où elle se filme : un vrai décor");
await p.screenshot({ path: `${D}/bienvenue-demo-5-messagerie.png` });
await p.waitForSelector('[data-bande-demo="generique"]', { timeout: 4000 });
ok((await p.locator("[data-generique-demo]").count()) === 5 && (await p.locator(".fE .titreB.vu").textContent()).includes("LA BANDE"), "son générique, comme une série : chacun son prénom, puis « LA BANDE »");
await p.screenshot({ path: `${D}/bienvenue-demo-5b-generique.png` });

// 6 · au café, en vrai
await etape(p, "cafe");
ok((await p.locator(".fF .vrai").innerText()).includes("En vrai, samedi") && (await p.locator(".fF .attable [data-fig-demo]").count()) === 5, "« 📍 En vrai, samedi » : la bande au café");
ok((await p.locator(".fF .objets").count()) === 1 && !(await p.locator(".fF").textContent()).includes("🥂"), "des tasses et des lattes sur le comptoir (plus de champagne)");
ok(await p.evaluate(() => fetch("/direct/double/librairie/decor.jpg").then((r) => r.ok)), "le café : un vrai décor de l'appli");
await p.waitForSelector(".fF.fin", { timeout: 5000 });
await p.screenshot({ path: `${D}/bienvenue-demo-6-cafe.png` });

// la fin
await etape(p, "fin", 12000);
ok((await p.locator(".fF.on.fin").count()) === 1 && (await p.locator(".fF .cta").count()) === 0, "la bande reste au café derrière ; le bouton dessiné laisse la place au vrai");
ok((await visible(p, "[data-creer-demo]")) && (await p.locator("[data-creer-demo]").innerText()).trim() === "Créer ma figurine" && (await visible(p, "[data-revoir-demo]")), "à la fin : « Créer ma figurine », « ↻ Revoir »");
ok((await dansLEcran(p, "[data-creer-demo]")) && (await dansLEcran(p, "[data-revoir-demo]")), "les boutons de la fin tiennent dans l'écran");
ok((await debordement(p)) <= 0 && (await sansMotInterdit(p)), "rien ne déborde, jamais le mot interdit");
ok((await p.locator(".bd img[src*='photo']").count()) === 0 && !(await p.locator(".bd[data-bienvenue-demo]").textContent()).includes("Marius"), "aucune photo d'essai ne sort, ni le prénom de l'essai du propriétaire");
await p.screenshot({ path: `${D}/bienvenue-demo-7-fin.png` });
await p.locator("[data-revoir-demo]").click();
await etape(p, "fil", 3000);
ok((await p.locator("[data-creer-demo]").count()) === 0, "« Revoir » : la démo repart du début");

// « Passer » : une seule fois
await p.locator("[data-passer-demo]").click();
await p.locator(".bd").waitFor({ state: "detached", timeout: 5000 });
ok((await p.evaluate(() => localStorage.getItem("clikme-tuto-bienvenue"))) === "1", "« Passer » : la démo s'en va, retenue sur ce téléphone");
await p.reload({ waitUntil: "domcontentloaded" });
await p.locator("main.mc[data-charge]").waitFor({ state: "attached", timeout: 30000 });
await p.waitForTimeout(1500);
ok((await p.locator(".bd, .tu").count()) === 0, "revenu : plus de bienvenue");
// 👀 (S4, l'audit du 2 décembre 2026 : « après Passer, Messages sans bouton, et Découvrir dit "Le fil ne répond pas" »)
// (ces essais tournent « Univers pour tous » éteint : l'appli s'ouvre alors sur « Créer » — on va sur Découvrir)
await p.goto(`${BASE}/collection#decouvrir`, { waitUntil: "domcontentloaded" });
await p.locator("[data-fil-videos] article[data-video]").first().waitFor({ state: "visible", timeout: 20000 });
const nVideos = await p.locator("[data-fil-videos] article[data-video]").count();
ok(nVideos === 4 && (await p.locator("[data-panne]").count()) === 0, `sans figurine : Découvrir montre les vidéos du jour, à regarder (${nVideos} ; plus « Le fil ne répond pas »)`);
ok((await p.locator("[data-bande-creer]").isVisible()) && (await p.locator("[data-creer-haut]").isVisible()) && (await p.locator(".mc-barre").innerText()).includes("Créer ma figurine") && !(await p.locator(".mc-barre").innerText()).includes("Ta figurine qui parle"), "« ✨ Crée ta figurine » : la bande au-dessus du menu, et le bouton du haut");
await p.screenshot({ path: `${D}/bienvenue-demo-6b-visiteur.png` });
await p.locator("[data-fil-videos] article[data-video] [data-reagir]").first().click({ force: true });
await p.waitForURL(/#creer$|\/univers\/figurine/, { timeout: 10000 }).catch(() => undefined);
ok(/#creer$|\/univers\/figurine/.test(p.url()), `réagir sans figurine : la faire d'abord (${new URL(p.url()).pathname}${new URL(p.url()).hash})`);
// (« ▶ Voir la démo », depuis la page de l'essai du visage : elle se rejoue, sans rien retenir ni rien changer)
await p.goto(`${BASE}/collection?demo=bienvenue`, { waitUntil: "domcontentloaded" });
await etape(p, "depart", 30000);
ok((await p.locator(".bd[data-bienvenue-demo]").count()) === 1, "« ?demo=bienvenue » : la démo se rejoue, même une fois passée");
await p.locator("[data-passer-demo]").click();
await p.locator(".bd").waitFor({ state: "detached", timeout: 5000 });
ok(!p.url().includes("demo=") && (await p.evaluate(() => localStorage.getItem("clikme-tuto-bienvenue"))) === "1", "« Passer » : elle s'en va, l'adresse oublie la démo");
// (la version longue, mise de côté « pour autre chose » : `?demo=longue`)
await p.goto(`${BASE}/collection?demo=longue`, { waitUntil: "domcontentloaded" });
await etape(p, "depart", 30000);
ok((await p.locator(".bd[data-intro-demo]").count()) === 0 && (await p.locator("[data-depart-demo]").innerText()).includes("Pablito te raconte la journée d’Elodie"), "« ?demo=longue » : la version longue, mise de côté");
await p.locator("[data-regarder-demo]").click();
await etape(p, "matin", 5000);
ok((await p.locator(".bd-points i").count()) === 10, "elle se joue (ses dix temps)");
await p.locator("[data-passer-demo]").click();
await p.locator(".bd").waitFor({ state: "detached", timeout: 5000 });
// (🔁 30 novembre 2026, le soir, le propriétaire : « La démo de la bienvenue » l'envoyait sur Découvrir — le serveur ne
// répondait pas, et il ne restait rien. Elle se redemande une fois ; puis elle le dit, avec « Réessayer »)
let demandesDemo = 0;
const muette = (r) => {
  demandesDemo++;
  return r.fulfill({ status: 503, contentType: "application/json", body: "{}" });
};
await p.route(/\/api\/direct\/bienvenue-demo$/, muette);
await p.goto(`${BASE}/collection?demo=bienvenue`, { waitUntil: "domcontentloaded" });
await p.locator("[data-demo-pas-chargee]").waitFor({ state: "visible", timeout: 30000 });
ok(demandesDemo === 2 && (await p.locator("[data-demo-pas-chargee]").innerText()).includes("La démo n’a pas pu se charger"), `le serveur muet : redemandée une fois (${demandesDemo}), puis « La démo n’a pas pu se charger », plus un écran vide`);
await p.unroute(/\/api\/direct\/bienvenue-demo$/, muette);
await p.locator("[data-reessayer-demo]").click();
await etape(p, "depart", 30000);
ok((await p.locator(".bd[data-bienvenue-demo]").count()) === 1 && (await p.locator("[data-demo-pas-chargee]").count()) === 0, "« Réessayer » : la démo se joue");
await p.locator("[data-passer-demo]").click();
await p.locator(".bd").waitFor({ state: "detached", timeout: 5000 });

// ═══ LE MOUVEMENT RÉDUIT : LA FIN TOUT DE SUITE, PUIS « CRÉER MA FIGURINE » ═══
// (4 décembre 2026, le propriétaire : plus de « Créer ma figurine » ni de « J’ai déjà une figurine » pendant la démo,
// « Passer » y mène ; « Créer ma figurine » attend la fin)
const calme = await tel({ reducedMotion: "reduce" });
await calme.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await calme.locator("[data-regarder-demo]").click({ timeout: 60000 });
await etape(calme, "fin", 5000);
ok((await calme.locator(".fF.on.fin").count()) === 1, "le mouvement réduit : la démo s'arrête sur sa fin, rien ne bouge");
await calme.locator("[data-creer-demo]").click();
await calme.locator(".bd").waitFor({ state: "detached", timeout: 5000 });
await calme.waitForTimeout(1200);
ok(/#creer$|\/univers\/figurine/.test(calme.url()), `« Créer ma figurine », à la fin : la page de sa figurine (${new URL(calme.url()).pathname}${new URL(calme.url()).hash})`);

// ═══ SUR UN ORDINATEUR ═══
const ordi = await tel({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
await ordi.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await ordi.locator("[data-regarder-demo]").click({ timeout: 60000 });
await etape(ordi, "salon", 40000);
const app = await ordi.locator(".bd-app").boundingBox();
ok(app && app.width <= 480 && Math.abs(app.x + app.width / 2 - 640) < 2, `au milieu, à la taille d'un téléphone (${Math.round(app?.width)} points)`);
ok((await dansLEcran(ordi, ".fB .tele")) && (await dansLEcran(ordi, ".fB .ecris")) && (await dansLEcran(ordi, "[data-passer-demo]")) && (await debordement(ordi)) <= 0, "la scène entière et « Passer » à l'écran, rien ne déborde");
await ordi.screenshot({ path: `${D}/bienvenue-demo-8-ordinateur.png` });

// ═══ L'ADMINISTRATEUR : CE QUE LA DÉMO MONTRE, ET SA VIDÉO ═══
const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await fetch(`${F}/admins`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ user_id: ADMIN }]) });
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };
const a = await tel({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
await a.context().addCookies([{ name: "sb-127-auth-token", value: `base64-${b64(session)}`, url: BASE }]);
await a.goto(`${BASE}/admin/humain/visage`, { waitUntil: "domcontentloaded" });
await a.waitForSelector("[data-video-demo-admin] [data-demo-prete]", { timeout: 30000 });
const avant = (await a.locator("[data-demo-prete]").innerText()).replace(/\s+/g, " ");
ok((await a.locator("[data-demo-prete]").getAttribute("data-demo-prete")) === "oui" && avant.includes("8 figurines prêtes") && avant.includes("Le chat qui saute trop loin") && avant.includes("la première vidéo animaux du jour"), `l'administrateur voit ce que la démo montre (${avant.slice(0, 120)}…)`);
ok((await a.locator("[data-voir-demo]").getAttribute("href")) === "/collection?demo=bienvenue" && (await a.locator("[data-voir-demo-longue]").getAttribute("href")) === "/collection?demo=longue" && (await a.locator("[data-video-demo-admin]").innerText()).includes("demande en mariage dans un stade"), "« ▶ Voir la démo », « ▶ La version longue » ; la vidéo du duel : une demande en mariage dans un stade");
await a.locator("[data-lien-demo]").fill("https://youtu.be/dQw4w9WgXcQ");
await a.locator("[data-debut-demo]").fill("20");
await a.locator("[data-gag-demo]").fill("8");
await a.locator("[data-enregistrer-demo]").click();
await a.waitForSelector("[data-note-demo]:has-text('Enregistré')", { timeout: 10000 });
await a.waitForFunction(() => document.querySelector("[data-demo-prete]")?.textContent?.includes("choisie ici"), null, { timeout: 10000 });
ok((await a.locator("[data-demo-prete]").innerText()).includes("0:28"), "il choisit la vidéo : son début, son moment drôle (0:28)");
await a.locator("[data-vider-demo]").click();
await a.waitForFunction(() => document.querySelector("[data-demo-prete]")?.textContent?.includes("première vidéo animaux"), null, { timeout: 10000 });
ok(true, "« Revenir aux vidéos du jour »");
// 🌅 la photo du matin d'Elodie : seulement avec son accord ; la démo la montre, puis sa figurine
ok(await a.locator("[data-matin-fichier]").isDisabled(), "la photo du matin : rien sans son accord");
await a.locator("[data-matin-accord]").check();
const selfie = await sharp({ create: { width: 600, height: 800, channels: 3, background: "#c9a27e" } }).jpeg().toBuffer();
await a.locator("[data-matin-fichier]").setInputFiles({ name: "matin.jpg", mimeType: "image/jpeg", buffer: selfie });
await a.waitForSelector("[data-matin-apercu]", { timeout: 15000 });
const m = await fetch(`${BASE}/api/direct/bienvenue-demo/matin`);
ok(m.ok && m.headers.get("content-type") === "image/webp", "elle est déposée, servie en webp");
const vue = await tel();
await vue.goto(`${BASE}/collection?demo=longue`, { waitUntil: "domcontentloaded" });
await vue.locator("[data-regarder-demo]").click({ timeout: 60000 });
await etape(vue, "matin", 5000);
ok((await vue.locator("[data-matin-demo]").getAttribute("data-matin-demo")) === "photo" && (await vue.locator(".s1 .photo img").count()) === 1, "la version longue s'ouvre sur sa vraie tête du matin");
await vue.close();
await a.locator("[data-matin-effacer]").click();
await a.waitForSelector("[data-matin-apercu]", { state: "detached", timeout: 10000 });
ok((await fetch(`${BASE}/api/direct/bienvenue-demo/matin`)).status === 404, "« Effacer » : la photo s'en va");
// (la barre de l'administration, au-dessus, n'est pas de ce lot : on regarde la section de la démo)
const section = await a.evaluate(() => {
  const el = document.querySelector("[data-video-demo-admin]");
  return { texte: el.innerText, deborde: el.scrollWidth - el.clientWidth, droite: el.getBoundingClientRect().right - window.innerWidth };
});
ok(!/exemple/i.test(section.texte) && section.deborde <= 0 && section.droite <= 0, "sa section : jamais le mot interdit, rien ne déborde");
await a.screenshot({ path: `${D}/bienvenue-demo-9-admin.png`, fullPage: true });

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.join(" | ")})` : ""}`);
await b.close();
if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nla bienvenue en 40 secondes : tout est bon");
