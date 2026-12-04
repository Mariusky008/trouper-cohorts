// 👋 LA BIENVENUE EN DÉMO (l'audit UX, lot 2 ; refaite le 4 décembre 2026, lot E7 de `docs/univers/suite.md`, v7 :
// `app/collection/bienvenue-demo.tsx`, `lib/direct/bienvenue-demo.ts`) — contre le faux Supabase, jamais la vraie base,
// jamais un vrai visage (les figurines d'essai sont des formes de couleur), jamais le vrai YouTube (le cadre et les
// vignettes sont servis par l'essai).
//
// Un nouveau venu, à sa toute première arrivée : « Pablito te raconte la journée d’Elodie. », « ▶ Regarder (avec le son) »
// (sur iPhone, le son ne part qu'après un toucher) ; puis dix temps, environ 1 min 46, une phrase en haut, la voix
// enregistrée de Pablito : sa tête du matin puis sa figurine ; ses passions et le fil ; elle prend place dans le salon
// (la carte s'ouvre, les fauteuils se remplissent) ; la vidéo qui la fait rire, en grands moments (« MDR !!! », la tête
// colorée, « 🫶 Au même moment », « QUOI ?! », « MAIS NON !!! ») ; « Ça t’a fait rire ? » et les camps ; elle le défie ;
// l'épisode ; « ⭐ Mes moments forts » ; sa figurine en vidéo ; le grand final « En vrai » (le lien qui chauffe, jamais un
// chiffre ; son casting ; « 🎬 Épisode spécial : En vrai » entre adultes ; la table ; la photo souvenir en figurines ;
// « ⭐ L’épisode fort de la saison ») ; puis « À toi ! », « Créer ma figurine », « ↻ Revoir ». Pendant la démo, seulement
// « Passer » (le propriétaire, 4 décembre 2026 : « Créer ma figurine » et « J’ai déjà une figurine » attendent la fin).
// « Passer » : une seule fois sur ce téléphone. Le mouvement réduit : la fin tout de suite. Sur un ordinateur : la démo au
// milieu, à la taille d'un téléphone. Rien ne déborde, jamais le mot interdit, aucune erreur. (Sans figurines d'essai,
// l'ancienne bienvenue la remplace : `tuto.mjs`.)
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
// ─── les vidéos du jour (la sélection des 15-17 ans) : le fil de la démo, et sa vidéo (la première animaux) ───
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const sel = (videos) => ({ videos: videos.map(([id, titre]) => ({ id, titre, chaine: "La chaîne d'essai", duree: 120 })), le: new Date().toISOString() });
await json(`decouvrir/selection/${jour}/foot-jeunes.json`, sel([["footfootfo1", "Le but de l'année"]]));
await json(`decouvrir/selection/${jour}/musique-jeunes.json`, sel([["musiquemus1", "Le concert surprise"]]));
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
const phrase = async (p) => (await p.locator("[data-phrase-demo]").innerText()).replace(/\s+/g, " ").trim();
const visible = (p, sel) => p.locator(sel).first().isVisible();
const dansLEcran = (p, sel) =>
  p.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return !!r && r.width > 0 && r.height > 0 && r.top >= -1 && r.bottom <= window.innerHeight + 1 && r.left >= -1 && r.right <= window.innerWidth + 1;
  }, sel);
const debordement = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const sansMotInterdit = async (p) => !/exemple/i.test(await p.evaluate(() => document.body.innerText));
const imagesChargees = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].every((i) => i.complete && i.naturalWidth > 0), sel);

// ═══ UN NOUVEAU VENU : UN TOUCHER, PUIS LA JOURNÉE D'ELODIE ═══
const p = await tel();
await p.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await p.waitForSelector(".bd[data-bienvenue-demo]", { timeout: 60000 });
await etape(p, "depart");
ok((await p.locator(".tu").count()) === 0, "à la première arrivée : la démo, pas l'ancienne bienvenue");
ok((await p.locator("[data-depart-demo]").innerText()).includes("Pablito te raconte la journée d’Elodie"), "le départ : « Pablito te raconte la journée d’Elodie. »");
ok((await p.locator("[data-regarder-demo]").innerText()).trim() === "▶ Regarder (avec le son)" && (await p.locator(".bd").getAttribute("data-voix-demo")) === "1", "« ▶ Regarder (avec le son) » : sur iPhone, le son part après un toucher");
ok((await visible(p, "[data-passer-demo]")) && (await p.locator("[data-creer-demo], [data-deja-demo]").count()) === 0, "pendant la démo, seulement « Passer » (« Créer ma figurine » attend la fin)");
ok((await dansLEcran(p, "[data-passer-demo]")) && (await dansLEcran(p, "[data-regarder-demo]")), "les boutons tiennent dans l'écran, sans défiler");
const FICHIERS = ["demo-1", "demo-2", "demo-salon", "demo-3", "demo-4", "demo-5", "demo-6", "demo-7", "demo-8", "demo-vrai", "demo-9"];
const voix = await Promise.all(FICHIERS.map((n) => p.evaluate((u) => fetch(u).then((r) => r.ok && (r.headers.get("content-type") || "").includes("audio")), `/collection/pablito/${n}.mp3`)));
ok(voix.every(Boolean), `les onze phrases de Pablito, enregistrées, sont servies (${FICHIERS.filter((_, k) => !voix[k]).join(", ") || "toutes"})`);
await p.screenshot({ path: `${D}/bienvenue-demo-0-depart.png` });

// 1 · sa vraie tête du matin, puis sa figurine entière
await p.locator("[data-regarder-demo]").click();
await etape(p, "matin", 5000);
ok((await phrase(p)) === "Exprime-toi avec ta figurine.", `une seule phrase en haut (« ${await phrase(p)} »)`);
ok((await p.locator("[data-pablito-demo]").count()) === 1, "Pablito, dans le coin, raconte");
ok((await p.locator("[data-matin-demo]").getAttribute("data-matin-demo")) === "rien", "sans photo du matin déposée : pas de photo (jamais une photo inventée)");
await p.waitForSelector('[data-matin-demo="figurine"]', { timeout: 8000 });
ok((await p.locator(".s1 [data-fig-demo]").getAttribute("data-fig-demo")) === ids[1] && (await p.locator(".s1 .nom").innerText()) === "Elodie", "pouf : la figurine d'Elodie");
ok((await p.locator(".s1 [data-fig-demo] img.bd-entier.vue").count()) === 1 && (await p.locator(".s1 [data-fig-demo] .bd-tete img.vue").count()) === 0, "sa figurine entière, d'un seul tenant (plus de tête posée sur le corps)");
await p.waitForFunction(() => [...document.querySelectorAll(".s1 img.vue")].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => null);
ok(await imagesChargees(p, ".s1 img.vue"), "la figurine est là (la route publique de la démo)");
ok((await p.locator(".bd-points i").count()) === 10, "dix points, dix temps");
await p.screenshot({ path: `${D}/bienvenue-demo-1-matin.png` });

// 2 · ses passions, et le fil où sa figurine réagit
await etape(p, "passions");
ok((await phrase(p)) === "Regarde ce qui te passionne.", "« Regarde ce qui te passionne. »");
await p.waitForFunction(() => document.querySelectorAll(".sP .th.pris").length === 4, null, { timeout: 5000 }).catch(() => null);
ok((await p.locator(".sP .th.pris").count()) === 4 && (await p.locator(".sP .vcarte").count()) >= 2, "elle choisit ses passions, le fil des vidéos du jour défile");
await p.screenshot({ path: `${D}/bienvenue-demo-2-passions.png` });

// 2 bis · elle prend place dans le salon
await etape(p, "salon");
ok((await phrase(p)) === "Prends place dans le salon de la vidéo.", "« Prends place dans le salon de la vidéo. »");
ok((await p.locator(".sS .carteS").innerText()).includes("Le chat qui saute trop loin"), "elle touche la vidéo du jour, dans le fil");
await p.waitForSelector('[data-salon-demo="ouvre"]', { timeout: 5000 });
ok(true, "la carte s'ouvre en grand, la salle apparaît dessous");
await p.waitForSelector('[data-salon-demo="assise"]', { timeout: 7000 });
await p.waitForSelector(".sS.prend", { timeout: 3000 });
ok((await p.locator(".sS .place.vu").count()) === 5 && (await p.locator(".sS .place.moi.vu [data-fig-demo]").getAttribute("data-fig-demo")) === ids[1], "les fauteuils se remplissent, sa figurine prend sa place au milieu");
ok((await p.locator("[data-prend-place-demo]").innerText()).trim() === "🛋️ Elodie prend place", "« 🛋️ Elodie prend place »");
await p.screenshot({ path: `${D}/bienvenue-demo-2b-salon.png` });

// 3 · une vidéo la fait rire : son grand moment, ceux qui ont ri au même moment, ceux qui ont réagi autrement
await etape(p, "rire");
const cadre = await p.locator("[data-video-demo]").getAttribute("src");
ok(/youtube-nocookie\.com\/embed\/animauxani1\?/.test(cadre) && /mute=1/.test(cadre) && /autoplay=1/.test(cadre) && /playsinline=1/.test(cadre), "la vraie vidéo YouTube, lue sans le son, au-dessus de la salle");
await p.waitForSelector('[data-rire-demo="moment"]', { timeout: 6000 });
await p.waitForTimeout(700);
ok((await p.locator('.s2 .bd-fs.scene [data-fig-demo]').getAttribute("data-fig-demo")) === ids[1] && (await p.locator('.s2 .bd-fs.scene [data-expression="rire"]').count()) === 1, "elle quitte son fauteuil et prend la scène, elle rit");
ok((await p.locator(".s2 .bd-fs.scene [data-teinte]").count()) === 1 && (await p.locator("[data-mdr-demo].vu").innerText()).trim() === "MDR !!!", "sa tête prend la couleur du fou rire, « MDR !!! »");
ok((await p.locator(".s2 .salon.gm").count()) === 1, "les autres s'assombrissent et se penchent vers elle");
await p.screenshot({ path: `${D}/bienvenue-demo-3-grand-moment.png` });
await p.waitForSelector('[data-rire-demo="plantee"]', { timeout: 5000 });
ok((await p.locator('.s2 .bd-fs.gr [data-pancarte="Une mise en scène de génie"]').count()) === 1, "de retour dans son fauteuil, sa pancarte « Une mise en scène de génie »");
await p.waitForSelector(".s2.c", { timeout: 4000 });
ok((await p.locator("[data-aussi-demo]").innerText()).trim() === "🫶 Au même moment" && (await p.locator(".s2 .bd-fs.gr2 .gmb.vu").count()) === 2 && (await p.locator(".s2 .bd-fs.gr2 .gmb.vu").first().innerText()).trim() === "PTDR !", "deux autres ont ri au même moment : « PTDR ! », « 🫶 Au même moment »");
await p.waitForSelector(".s2.a", { timeout: 4000 });
ok((await p.locator(".s2 .bd-fs.choc [data-choc-demo].vu").innerText()).trim() === "QUOI ?!" && (await p.locator(".s2 .salon.tremble").count()) === 1, "une autre, sous le choc : « QUOI ?! », la salle tremble");
await p.waitForSelector(".s2.f", { timeout: 4000 });
ok((await p.locator(".s2 .bd-fs.colere [data-non-demo].vu").innerText()).trim() === "MAIS NON !!!" && (await p.locator(".s2 .bd-fs.colere").getAttribute("data-assise")) === ids[3], "Fabiano, lui : « MAIS NON !!! »");
const salle = await p.locator(".s2").innerText();
ok(!salle.includes("Marius") && (await p.locator(".s2 .rx").count()) === 0 && (await p.locator(".s2 .emo").innerText()).replace(/\s+/g, " ").trim() === "😂 ❤️ 😱 😠 😢 👏", "les réactions de l'appli (plus de bulles d'émoji sur les têtes), le prénom de l'essai du propriétaire ne sort pas");
await p.screenshot({ path: `${D}/bienvenue-demo-3b-salle.png` });

// 4 · « Ça t'a fait rire ? » : les deux avis, les camps
await etape(p, "desaccord");
ok((await p.locator("[data-video-demo]").count()) === 0, "la vidéo s'arrête");
ok((await phrase(p)) === "Et lui, il n’a pas ri du tout.", "« Et lui, il n’a pas ri du tout. »");
await p.waitForSelector('[data-camps-demo="3"]', { timeout: 6000 });
const camps = (await p.locator("[data-camps-demo]").innerText()).replace(/\s+/g, " ");
ok(camps.includes("Ça m’a fait rire") && camps.includes("Pas drôle") && camps.includes("Une mise en scène de génie") && camps.includes("Ça sonne faux, c’est tout") && camps.includes("Fabiano"), `chacun son avis, la salle dans les camps (${camps.slice(0, 120)}…)`);
await p.screenshot({ path: `${D}/bienvenue-demo-4-camps.png` });

// 5 · elle le défie
await etape(p, "defi");
ok((await phrase(p)) === "Pas d’accord ? Confrontez vos figurines !", "« Pas d’accord ? Confrontez vos figurines ! »");
await p.waitForSelector('[data-defi-demo="elle"]', { timeout: 6000 });
await p.waitForSelector('[data-passe-demo="1"]', { timeout: 4000 });
ok((await p.locator("[data-passe-demo]").innerText()).includes("passe chez Elodie"), "chacun sa voix, les autres soutiennent l'un ou l'autre");
ok(!/duel|débat/i.test(await p.locator(".bd").innerText()), "jamais « duel » ni « débat » à l'écran");
await p.screenshot({ path: `${D}/bienvenue-demo-5-defi.png` });

// 6 · l'épisode
await etape(p, "episode");
// (le texte, pas son rendu : l'épisode écrit ses titres en capitales)
const ep = (await p.locator("[data-episode-demo]").textContent()).replace(/\s+/g, " ");
ok(ep.includes("La salle a basculé chez Elodie") && ep.includes("Le plus drôle") && ep.includes("Le plus convaincant") && ep.includes("Le plus fair-play"), `le verdict : les soutiens, puis les trois mentions (${ep.slice(0, 140)}…)`);
await p.waitForSelector('[data-episode-demo="partage"]', { timeout: 7000 });
ok(true, "le doigt touche « ↗ Partager »");
await p.screenshot({ path: `${D}/bienvenue-demo-6-episode.png` });

// 7 · ses moments forts : la figurine qui raconte, au présent (plus de « Bientôt »)
await etape(p, "histoire");
const etagere = (await p.locator("[data-histoire-demo]").innerText()).replace(/\s+/g, " ");
ok(etagere.includes("⭐ Mes moments forts") && etagere.includes("1 épisode · avec Fabiano") && etagere.includes("🔒 vous deux"), `« ⭐ Mes moments forts » (${etagere.slice(0, 120)}…)`);
await p.waitForSelector('[data-histoire-demo="demain"]', { timeout: 6000 });
ok((await p.locator("[data-demain-demo]").innerText()).includes("Et ta figurine peut te raconter") && !/Bientôt/.test(await p.locator("[data-histoire-demo]").innerText()), "« Et ta figurine peut te raconter… », sans badge « Bientôt »");
await p.screenshot({ path: `${D}/bienvenue-demo-7-histoire.png` });

// 8 · sa figurine en vidéo
await etape(p, "video");
await p.waitForFunction(() => document.querySelectorAll("[data-reaction-video-demo]").length === 3, null, { timeout: 8000 }).catch(() => null);
ok((await p.locator("[data-reaction-video-demo]").count()) === 3 && (await p.locator(".s7 .rxl.vu").first().innerText()).includes("Fabiano a réagi"), "elle se filme là où elle est, sa figurine par-dessus ; ses amis réagissent");
ok(await p.evaluate(() => { const i = document.querySelector("[data-lieu-demo]"); return !!i && i.complete && i.naturalWidth > 0; }), "le lieu où elle se filme : un vrai décor");
await p.screenshot({ path: `${D}/bienvenue-demo-8-video.png` });
await p.waitForSelector('[data-video-figurine-demo="postee"]', { timeout: 9000 });
ok((await p.locator("[data-poster-demo]").innerText()).includes("Postée"), "postée dans 🎭 Figurines");

// 9 · le grand final « En vrai »
await etape(p, "vrai");
ok((await phrase(p)) === "Et un jour, la série se vit en vrai.", "« Et un jour, la série se vit en vrai. »");
await p.waitForSelector('[data-vrai-demo="lien"]', { timeout: 4000 });
ok((await p.locator(".sV .coeur.chaud").count()) === 1 && (await p.locator(".sV .membre.vu").count()) === 2 && (await p.locator(".sV .membre.lui small").innerText()) === "Fabiano", "Elodie et Fabiano : ce qu'ils partagent vole de l'un à l'autre, leur cœur grandit (une lueur)");
await p.waitForSelector('[data-vrai-demo="passion"]', { timeout: 6000 });
ok((await p.locator(".sV .membre.vu").count()) === 5 && (await p.locator(".sV .casting").innerText()).trim() === "🎬 Son casting" && (await p.locator("[data-neon-demo]").innerText()).includes("leur passion commune"), "la bande se forme (son casting), le néon de leur passion s'allume");
await p.waitForSelector('[data-vrai-demo="proposition"]', { timeout: 4000 });
const invit = (await p.locator("[data-invitation-demo]").innerText()).replace(/\s+/g, " ");
ok(invit.includes("🎬 Épisode spécial : En vrai") && invit.includes("Entre adultes") && invit.includes("lieu public") && invit.includes("l’accord de chacun"), `sa figurine leur propose « En vrai » (${invit.slice(0, 120)}…)`);
await p.waitForFunction(() => document.querySelectorAll(".sV .tampon.vu").length === 4, null, { timeout: 4000 }).catch(() => null);
ok((await p.locator(".sV .tampon.vu").count()) === 4, "chacun tamponne « J’en suis »");
await p.screenshot({ path: `${D}/bienvenue-demo-9-en-vrai.png` });
await p.waitForSelector('[data-vrai-demo="table"]', { timeout: 4000 });
ok((await p.locator(".sV .attable").count()) === 5 && (await p.locator(".sV .trinque").count()) === 1, "à la même table, au café : ils trinquent");
await p.waitForSelector('[data-vrai-demo="photo"]', { timeout: 4000 });
ok((await p.locator("[data-photo-demo] [data-rond-demo]").count()) === 5 && (await p.locator("[data-photo-demo] img[src*='photo']").count()) === 0, "la photo souvenir : leurs figurines, jamais de vrais visages");
await p.waitForSelector('[data-vrai-demo="episode"]', { timeout: 4000 });
const fort = (await p.locator("[data-episode-fort-demo]").innerText()).replace(/\s+/g, " ");
ok(fort.includes("⭐ L’épisode fort de la saison") && fort.includes("🎬 En vrai · avec Fabiano"), `l'épisode fort de la saison (${fort})`);
ok(!/\d/.test(await p.locator("[data-vrai-demo]").textContent()), "jamais un chiffre dans le lien ni le casting");
await p.screenshot({ path: `${D}/bienvenue-demo-9b-episode-fort.png` });

// la fin
await etape(p, "fin", 15000);
ok((await phrase(p)).startsWith("À toi !"), "« À toi ! Crée ta figurine. »");
ok((await visible(p, "[data-creer-demo]")) && (await p.locator("[data-creer-demo]").innerText()).trim() === "Créer ma figurine" && (await visible(p, "[data-revoir-demo]")), "à la fin : « Créer ma figurine », « ↻ Revoir »");
ok((await dansLEcran(p, "[data-creer-demo]")) && (await dansLEcran(p, "[data-revoir-demo]")), "les boutons de la fin tiennent dans l'écran");
ok((await debordement(p)) <= 0 && (await sansMotInterdit(p)), "rien ne déborde, jamais le mot interdit");
ok((await p.locator(".bd img[src*='photo']").count()) === 0, "aucune photo d'essai ne sort");
await p.screenshot({ path: `${D}/bienvenue-demo-10-fin.png` });
await p.locator("[data-revoir-demo]").click();
await etape(p, "matin", 3000);
ok((await p.locator("[data-video-demo]").count()) === 0, "« Revoir » : la démo repart du début");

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
ok((await p.locator("[data-fil-videos] article[data-video]").count()) === 3 && (await p.locator("[data-panne]").count()) === 0, "sans figurine : Découvrir montre les vidéos du jour, à regarder (plus « Le fil ne répond pas »)");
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
ok((await phrase(calme)).startsWith("À toi !"), "le mouvement réduit : la démo s'arrête sur sa fin, rien ne bouge");
await calme.locator("[data-creer-demo]").click();
await calme.locator(".bd").waitFor({ state: "detached", timeout: 5000 });
await calme.waitForTimeout(1200);
ok(/#creer$|\/univers\/figurine/.test(calme.url()), `« Créer ma figurine », à la fin : la page de sa figurine (${new URL(calme.url()).pathname}${new URL(calme.url()).hash})`);

// ═══ SUR UN ORDINATEUR ═══
const ordi = await tel({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
await ordi.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await ordi.locator("[data-regarder-demo]").click({ timeout: 60000 });
await etape(ordi, "rire", 40000);
const app = await ordi.locator(".bd-app").boundingBox();
ok(app && app.width <= 480 && Math.abs(app.x + app.width / 2 - 640) < 2, `au milieu, à la taille d'un téléphone (${Math.round(app?.width)} points)`);
ok((await dansLEcran(ordi, ".s2 .tele")) && (await dansLEcran(ordi, "[data-passer-demo]")) && (await debordement(ordi)) <= 0, "la vidéo et « Passer » à l'écran, rien ne déborde");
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
ok((await a.locator("[data-voir-demo]").getAttribute("href")) === "/collection?demo=bienvenue", "« ▶ Voir la démo »");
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
await vue.goto(`${BASE}/collection?demo=bienvenue`, { waitUntil: "domcontentloaded" });
await vue.locator("[data-regarder-demo]").click({ timeout: 60000 });
await etape(vue, "matin", 5000);
ok((await vue.locator("[data-matin-demo]").getAttribute("data-matin-demo")) === "photo" && (await vue.locator(".s1 .photo img").count()) === 1, "la démo s'ouvre sur sa vraie tête du matin");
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
console.log("\nla bienvenue en démo : tout est bon");
