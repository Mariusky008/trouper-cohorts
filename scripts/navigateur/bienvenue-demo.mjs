// 👋 LA BIENVENUE EN DÉMO (l'audit UX, lot 2 ; refaite le 4 décembre 2026, lot E7 de `docs/univers/suite.md` ;
// `app/collection/bienvenue-demo.tsx`, `lib/direct/bienvenue-demo.ts`) — contre le faux Supabase, jamais la vraie base,
// jamais un vrai visage (les figurines d'essai sont des formes de couleur), jamais le vrai YouTube (le cadre et les
// vignettes sont servis par l'essai).
//
// Un nouveau venu, à sa toute première arrivée : la démo muette se joue toute seule (environ 36 s, six temps) —
// « Pas coiffé ? Pas grave. » (la tête du matin, dessinée, devient la figurine) ; la figurine en vidéo (« ＋ Créer », la rue
// filmée) ; la vraie vidéo, sans le son, un toucher et la figurine de Pablito éclate de
// rire, les autres aussi ; il l'envoie à Léa ; la figurine de Léa répond, « Qui a raison ? », les potes choisissent leur
// côté ; l'épisode, « ↗ Story », « Ta vie sociale devient une série. » ; puis « À toi ! », ce qui l'attend, « Revoir la démo ». « Passer », « Créer ma
// figurine », « J'ai déjà une figurine » sont là dès la première seconde. « Passer » : une seule fois sur ce téléphone.
// « J'ai déjà une figurine » : « Créer », « Retrouve ta figurine » ouvert. Le mouvement réduit : la fin tout de suite.
// Sur un ordinateur : la démo au milieu, à la taille d'un téléphone. Rien ne déborde, jamais le mot interdit, aucune
// erreur. (Sans figurines d'essai, l'ancienne bienvenue la remplace : `tuto.mjs`.)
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
const PRENOMS = ["Marius", "Léa", "Zoé", "Hugo", "Inès", "Sami", "Nora", "Théo"];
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

// ═══ UN NOUVEAU VENU : LA DÉMO SE JOUE TOUTE SEULE ═══
const p = await tel();
await p.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await p.waitForSelector(".bd[data-bienvenue-demo]", { timeout: 60000 });
await etape(p, "matin");
await p.waitForSelector(".l-matin [data-fig-demo]", { timeout: 15000 });
ok((await p.locator(".tu").count()) === 0, "à la première arrivée : la démo, pas l'ancienne bienvenue");
ok((await phrase(p)).startsWith("Salut ! Ici, personne ne voit ta tête du matin"), `Pablito ouvre (« ${await phrase(p)} »)`);
ok((await p.locator(".l-matin .bd-titre-matin").innerText()).replace(/\s+/g, " ") === "Pas coiffé ? Pas grave." && (await p.locator(".l-matin").innerText()).includes("sans montrer ta tête"), "« Pas coiffé ? Pas grave. » : ta figurine parle pour toi");
ok((await p.locator("[data-matin-demo]").getAttribute("data-matin-demo")) === "tete" && (await p.locator(".l-matin img").count()) > 0 && (await p.locator(".bd-tete-matin img").count()) === 0, "d'abord la tête du matin : un dessin, jamais une photo");
await p.waitForSelector('[data-matin-demo="figurine"]', { timeout: 5000 });
ok((await p.locator(".l-matin [data-fig-demo]").getAttribute("data-fig-demo")) === ids[0], "pouf : elle devient la figurine (celle du propriétaire)");
await p.waitForFunction(() => [...document.querySelectorAll(".l-matin img")].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => null);
ok(await imagesChargees(p, ".l-matin img"), "la figurine est là : son corps, sa tête et ses expressions (la route publique de la démo)");
ok((await p.locator(".bd-points i").count()) === 6, "six points, six temps");
ok((await visible(p, "[data-passer-demo]")) && (await visible(p, "[data-creer-demo]")) && (await visible(p, "[data-deja-demo]")), "« Passer », « Créer ma figurine », « J’ai déjà une figurine » : dès la première seconde");
ok((await dansLEcran(p, "[data-creer-demo]")) && (await dansLEcran(p, "[data-deja-demo]")), "les deux boutons tiennent dans l'écran, sans défiler");
ok((await p.locator(".bd img[src*='photo']").count()) === 0, "jamais une photo : des figurines seulement");
await p.screenshot({ path: `${D}/bienvenue-demo-0-matin.png` });

// 1 · la figurine en vidéo
await etape(p, "video");
ok((await phrase(p)) === "Tu filmes, c’est ta figurine qui parle.", "« Tu filmes, c’est ta figurine qui parle. »");
await p.waitForSelector('[data-doigt-demo="creer"]', { timeout: 5000 });
ok(/🎭 Figurines/.test(await p.locator(".bd-onglets").innerText()), "le doigt touche « ＋ Créer », dans « 🎭 Figurines »");
await p.waitForSelector('[data-video-figurine="1"]', { timeout: 5000 });
const rue = (await p.locator(".l-video .bd-rue").innerText()).replace(/\s+/g, " ");
ok(rue.includes("Filmé dans la rue") && rue.includes("boulangerie") && rue.includes("↩ Répondre en vidéo") && (await p.locator(".l-video .bd-rue [data-fig-demo]").count()) === 1, `la rue filmée, sa figurine au milieu qui parle (${rue})`);
await p.screenshot({ path: `${D}/bienvenue-demo-1-video.png` });

// 2 · la vidéo drôle : un toucher, sa figurine réagit
await etape(p, "reaction");
const cadre = await p.locator("[data-video-demo]").getAttribute("src");
ok(/youtube-nocookie\.com\/embed\/animauxani1\?/.test(cadre) && /mute=1/.test(cadre) && /autoplay=1/.test(cadre) && /playsinline=1/.test(cadre), "la vraie vidéo YouTube, lue sans le son, dans la page");
ok(/start=3(&|$)/.test(cadre), `elle part trois secondes avant le moment drôle (${cadre.match(/start=\d+/)?.[0]})`);
ok(await dansLEcran(p, ".bd-tele"), "la vidéo est à l'écran");
await p.waitForSelector('[data-doigt-demo="moi"]', { timeout: 5000 });
await p.waitForSelector('[data-moi-demo] [data-expression="rire"]', { timeout: 5000 });
ok((await p.locator("[data-moi-demo] .bd-grand-emo").count()) === 1, "le doigt touche sa figurine : elle éclate de rire (😂)");
await p.waitForSelector('.bd-rang [data-expression="rire"]', { timeout: 4000 });
ok((await p.locator('.bd-rang [data-expression="rire"]').count()) === 3 && (await p.locator(".bd-rang small").innerText()).includes("à la même seconde"), "les autres rient aussi, « à la même seconde »");
ok(!(await p.locator(".l-reaction").innerText()).includes("Marius"), "le prénom de l'essai du propriétaire ne sort pas");
await p.screenshot({ path: `${D}/bienvenue-demo-2-reaction.png` });

// 3 · il l'envoie à un pote
await etape(p, "envoi");
ok((await phrase(p)) === "Je l’envoie à Léa.", `« Je l’envoie à Léa. » (« ${await phrase(p)} »)`);
const amis = (await p.locator("[data-envoi-demo] .bd-amis").innerText()).replace(/\s+/g, " ");
ok(amis.includes("Léa") && !amis.includes("Jules"), `« Envoyer à… » : ses potes, pas une figurine pas encore prête (${amis})`);
await p.waitForSelector('[data-envoye-demo="1"]', { timeout: 5000 });
ok((await p.locator("[data-envoye-demo]").innerText()) === "✓ Envoyé à Léa", "le doigt touche Léa : « ✓ Envoyé à Léa »");
ok(await dansLEcran(p, "[data-envoi-demo]"), "la feuille tient dans l'écran");
await p.screenshot({ path: `${D}/bienvenue-demo-3-envoi.png` });

// 4 · ça clashe : « Qui a raison ? »
await etape(p, "clash");
ok((await p.locator("[data-video-demo]").count()) === 0, "la vidéo s'arrête");
ok((await p.locator("[data-clash-demo] .bd-question").innerText()) === "Qui a raison ?", "« Qui a raison ? »");
await p.waitForSelector(".bd-replique.la", { timeout: 4000 });
ok((await p.locator(".bd-replique").innerText()).includes("Sérieux ?"), "la figurine de Léa répond, en sous-titres");
await p.waitForFunction(() => document.querySelector('[data-cote-demo="pote"] small')?.textContent?.includes("avec Léa"), null, { timeout: 8000 });
const cotes = (await p.locator(".bd-tribunes").innerText()).replace(/\s+/g, " ");
ok(/Zoé et Hugo : avec moi/.test(cotes) && /Inès : avec Léa/.test(cotes), `les potes choisissent leur côté (${cotes})`);
ok(!/duel|débat/i.test(await p.locator(".bd").innerText()), "jamais « duel » ni « débat » à l'écran");
await p.screenshot({ path: `${D}/bienvenue-demo-4-clash.png` });

// 5 · l'épisode, en story
await etape(p, "episode");
const story = (await p.locator("[data-episode-demo] .bd-story").innerText()).replace(/\s+/g, " ");
ok((await p.locator(".l-episode .bd-serie").innerText()) === "Ta vie sociale devient une série." && story.includes("Qui a raison ?") && story.includes("J’ai fait basculer la salle !") && story.includes("Et toi, tu serais dans quelle tribune ?"), `l'épisode et sa carte (${story})`);
await p.waitForSelector('[data-story-demo="1"]', { timeout: 5000 });
ok(true, "le doigt touche « ↗ Story »");
await p.screenshot({ path: `${D}/bienvenue-demo-5-episode.png` });

// la fin
await etape(p, "fin", 6000);
ok((await phrase(p)).startsWith("À toi !"), "« À toi ! Crée ta figurine, et lance ta série. »");
ok((await p.locator(".bd-recap").innerText()).includes("Envoie à tes potes"), "ce qui l'attend (« 📤 Envoie à tes potes »…)");
ok(await visible(p, "[data-revoir-demo]"), "« Revoir la démo »");
ok((await debordement(p)) <= 0 && (await sansMotInterdit(p)), "rien ne déborde, jamais le mot interdit");
await p.screenshot({ path: `${D}/bienvenue-demo-6-fin.png` });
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
await etape(p, "matin", 30000);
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
await etape(p, "matin", 30000);
ok((await p.locator(".bd[data-bienvenue-demo]").count()) === 1 && (await p.locator("[data-demo-pas-chargee]").count()) === 0, "« Réessayer » : la démo se joue");
await p.locator("[data-passer-demo]").click();
await p.locator(".bd").waitFor({ state: "detached", timeout: 5000 });

// ═══ « J'AI DÉJÀ UNE FIGURINE » ═══
const deja = await tel();
await deja.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await deja.locator("[data-deja-demo]").click({ timeout: 60000 });
await deja.locator(".bd").waitFor({ state: "detached", timeout: 5000 });
await deja.waitForSelector('.cn-proteger[aria-label="Retrouve ta figurine"]', { timeout: 15000 });
ok(deja.url().endsWith("#creer") && (await deja.locator('.cn-proteger[aria-label="Retrouve ta figurine"] input[type="email"]').isVisible()), "« J’ai déjà une figurine » : « Créer », « Retrouve ta figurine » ouvert (son adresse, puis le code)");
await deja.screenshot({ path: `${D}/bienvenue-demo-7-retrouver.png` });

// ═══ « CRÉER MA FIGURINE », PENDANT LA DÉMO ═══
const creer = await tel();
await creer.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await etape(creer, "reaction", 60000);
await creer.locator("[data-creer-demo]").click();
await creer.locator(".bd").waitFor({ state: "detached", timeout: 5000 });
await creer.waitForTimeout(1200);
ok(/#creer$|\/univers\/figurine/.test(creer.url()) && (await creer.locator('.cn-proteger[aria-label="Retrouve ta figurine"]').count()) === 0, `« Créer ma figurine », au milieu de la démo : la page de sa figurine (${new URL(creer.url()).pathname}${new URL(creer.url()).hash})`);

// ═══ LE MOUVEMENT RÉDUIT : LA FIN TOUT DE SUITE ═══
const calme = await tel({ reducedMotion: "reduce" });
await calme.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await etape(calme, "fin", 60000);
ok((await phrase(calme)).startsWith("À toi !"), "le mouvement réduit : la démo s'arrête sur sa fin, rien ne bouge");

// ═══ SUR UN ORDINATEUR ═══
const ordi = await tel({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
await ordi.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await etape(ordi, "reaction", 60000);
const app = await ordi.locator(".bd-app").boundingBox();
ok(app && app.width <= 480 && Math.abs(app.x + app.width / 2 - 640) < 2, `au milieu, à la taille d'un téléphone (${Math.round(app?.width)} points)`);
ok((await dansLEcran(ordi, ".bd-tele")) && (await dansLEcran(ordi, "[data-creer-demo]")) && (await debordement(ordi)) <= 0, "la vidéo et les boutons à l'écran, rien ne déborde");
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
