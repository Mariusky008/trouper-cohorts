// 👋 LA BIENVENUE EN DÉMO (l'audit UX, lot 2 ; `app/collection/bienvenue-demo.tsx`, `lib/direct/bienvenue-demo.ts`,
// `docs/audit-ux.md` section 15) — contre le faux Supabase, jamais la vraie base, jamais un vrai visage (les figurines
// d'essai sont des formes de couleur), jamais le vrai YouTube (le cadre et les vignettes sont servis par l'essai).
//
// Un nouveau venu, à sa toute première arrivée : la démo muette se joue toute seule (environ 37 s) — Pablito dans son
// fauteuil ; le fil (deux vidéos passent, la troisième, « Entrer ») ; la vraie vidéo, sans le son, et le gradin de huit
// figurines qui réagit au moment drôle ; les figurines entre elles (un geste qui s'envole) ; la fiche d'une figurine (ses
// passions, les gestes, Ajouter en proche, Voir sa maison, Ne plus voir, Signaler) ; Pablito prend la scène, « Envoyer ta
// réaction », WhatsApp, le message et la réponse de l'ami ; puis « À toi ! », ce qui l'attend, « Revoir la démo ».
// « Passer », « Créer ma figurine », « J'ai déjà une figurine » sont là dès la première seconde. « Passer » : une seule
// fois sur ce téléphone. « J'ai déjà une figurine » : « Créer », « Retrouve ta figurine » ouvert. Le mouvement réduit :
// la fin tout de suite. Sur un ordinateur : la démo au milieu, à la taille d'un téléphone. Rien ne déborde, jamais le mot
// interdit, aucune erreur. (Sans figurines d'essai, l'ancienne bienvenue la remplace : `tuto.mjs`.)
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
await etape(p, "fauteuil");
await p.waitForSelector(".bd-fauteuil [data-fig-demo]", { timeout: 15000 });
ok((await p.locator(".tu").count()) === 0, "à la première arrivée : la démo, pas l'ancienne bienvenue");
ok((await phrase(p)).startsWith("Salut ! Moi, c’est Pablito"), `Pablito se présente (« ${await phrase(p)} »)`);
ok((await p.locator(".bd-fauteuil [data-fig-demo]").getAttribute("data-fig-demo")) === ids[0], "dans son fauteuil : la figurine du propriétaire");
await p.waitForTimeout(600);
ok(await imagesChargees(p, ".bd-fauteuil img"), "sa figurine est là : son corps, sa tête et ses expressions (la route publique de la démo)");
ok((await p.locator(".bd-points i").count()) === 6, "six points, six étapes");
ok((await visible(p, "[data-passer-demo]")) && (await visible(p, "[data-creer-demo]")) && (await visible(p, "[data-deja-demo]")), "« Passer », « Créer ma figurine », « J’ai déjà une figurine » : dès la première seconde");
ok((await dansLEcran(p, "[data-creer-demo]")) && (await dansLEcran(p, "[data-deja-demo]")), "les deux boutons tiennent dans l'écran, sans défiler");
ok((await p.locator(".bd img[src*='photo']").count()) === 0, "jamais une photo : des figurines seulement");
await p.screenshot({ path: `${D}/bienvenue-demo-1-fauteuil.png` });

// 2 · le fil
await etape(p, "fil");
ok((await p.locator(".bd-carte").count()) === 3, "le fil : trois vidéos du jour");
ok((await p.locator(".bd-carte").last().innerText()).includes("Le chat qui saute trop loin") && (await p.locator(".bd-carte").first().innerText()).includes("Le but de l'année"), "deux autres thèmes d'abord, la vidéo de la démo en dernier");
await p.waitForSelector('[data-doigt-demo="glisse"]', { timeout: 5000 });
ok(true, "un doigt fait glisser le fil");
await p.waitForSelector('[data-doigt-demo="entrer"]', { timeout: 8000 });
await p.waitForTimeout(800);
const doigtSurEntrer = await p.evaluate(() => {
  const d = document.querySelector(".bd-doigt").getBoundingClientRect();
  const e = document.querySelectorAll(".bd-entrer")[2].getBoundingClientRect();
  return Math.abs(d.left + 10 - (e.left + e.width / 2)) < 30 && Math.abs(d.top + 6 - (e.top + e.height / 2)) < 30;
});
ok(doigtSurEntrer, "le doigt touche « Entrer » sur la troisième vidéo");
await p.screenshot({ path: `${D}/bienvenue-demo-2-fil.png` });

// 3 · la vidéo, à huit
await etape(p, "video");
const cadre = await p.locator("[data-video-demo]").getAttribute("src");
ok(/youtube-nocookie\.com\/embed\/animauxani1\?/.test(cadre) && /mute=1/.test(cadre) && /autoplay=1/.test(cadre) && /playsinline=1/.test(cadre), "la vraie vidéo YouTube, lue sans le son, dans la page");
ok(/start=3(&|$)/.test(cadre), `elle part trois secondes avant le moment drôle (${cadre.match(/start=\d+/)?.[0]})`);
ok((await p.locator(".bd-siege").count()) === 8, "le gradin : huit fauteuils");
const prenoms = await p.locator(".bd-siege small").allInnerTexts();
ok(prenoms[0] === "Pablito" && !prenoms.includes("Marius") && prenoms.includes("Léa") && !prenoms.includes("Jules"), `Pablito d'abord (son prénom de l'essai ne sort pas), ses amis, pas une figurine pas encore prête (${prenoms.join(", ")})`);
ok(await dansLEcran(p, ".bd-tele"), "la vidéo est à l'écran, au-dessus du gradin");
await p.waitForSelector('.bd-gradin [data-expression="rire"]', { timeout: 8000 });
const rient = await p.locator('.bd-gradin [data-expression="rire"]').count();
ok(rient >= 4 && (await p.locator(".bd-gradin .bd-emo").count()) >= 6, `au moment drôle, tout le gradin réagit : leurs têtes rient (${rient}), les émojis jaillissent`);
await p.waitForSelector(".bd-dit", { timeout: 4000 });
ok(true, "des mots s'écrivent au-dessus des figurines");
await p.screenshot({ path: `${D}/bienvenue-demo-3-video.png` });

// 4 · entre figurines
await etape(p, "entre");
await p.waitForSelector(".bd-vol", { timeout: 6000 });
ok((await phrase(p)).includes("réagissent entre elles"), "« Nos figurines réagissent entre elles. »");
const depart = await p.locator(".bd-vol").first().boundingBox();
await p.waitForTimeout(500);
const arrivee = await p.locator(".bd-vol").first().boundingBox().catch(() => null);
ok(depart && arrivee && Math.abs(arrivee.x - depart.x) > 20, "un geste s'envole d'une figurine à l'autre");

// 5 · la fiche d'une figurine
await etape(p, "fiche");
await p.waitForSelector(".bd-siege.vise", { timeout: 6000 });
ok((await p.locator(".bd-siege.vise").getAttribute("data-siege-demo")) === ids[1], "le doigt touche une figurine (Léa)");
await p.waitForSelector("[data-fiche-demo].la", { timeout: 4000 });
await p.waitForTimeout(500);
const fiche = (await p.locator("[data-fiche-demo]").innerText()).replace(/\s+/g, " ");
ok(["Léa", "Ses passions", "👋 Coucou", "👯 Ajouter en proche", "🏠 Voir sa maison", "Ne plus voir", "Signaler"].every((x) => fiche.includes(x)), "sa fiche : sa figurine en grand, ses passions, les gestes, Ajouter en proche, Voir sa maison, Ne plus voir, Signaler");
ok(await dansLEcran(p, "[data-fiche-demo]"), "la fiche tient dans l'écran");
await p.screenshot({ path: `${D}/bienvenue-demo-4-fiche.png` });
await p.waitForSelector(".bd-gestes .tape", { timeout: 6000 });
ok(true, "le doigt touche « 👋 Coucou »");

// 6 · envoyer à un ami
await etape(p, "envoi");
await p.waitForSelector(".bd-vedette.la", { timeout: 4000 });
await p.waitForTimeout(700);
// (sa taille posée, sans le rire qui le fait pencher)
const vedette = await p.evaluate(() => {
  const c = document.querySelector(".bd-vedette .bd-corps");
  return { width: c.offsetWidth, height: c.offsetHeight, w: c.naturalWidth, h: c.naturalHeight };
});
ok(vedette.height > 150 && Math.abs(vedette.width / vedette.height - vedette.w / vedette.h) < 0.03, `Pablito prend la scène, en grand, sans s'étirer (${vedette.width} × ${vedette.height})`);
await p.waitForSelector(".bd-pastille.la", { timeout: 4000 });
ok(/Envoyer ta réaction à \d:\d\d/.test(await p.locator(".bd-pastille").innerText()), "« Envoyer ta réaction à 0:0x »");
await p.waitForSelector(".bd-canaux .c0.tape", { timeout: 6000 });
ok((await p.locator(".bd-canaux").innerText()).includes("WhatsApp"), "la feuille d'envoi : WhatsApp, Story, TikTok…");
await p.waitForSelector(".bd-message.la", { timeout: 4000 });
await p.waitForSelector(".bd-bul.lui.la", { timeout: 4000 });
const conv = (await p.locator(".bd-message").innerText()).replace(/\s+/g, " ");
ok(conv.includes("Sami") && conv.includes("Regarde ma tête à ce moment-là") && conv.includes("j’arrive dans le salon"), "le message part chez Sami, qui répond");
await p.screenshot({ path: `${D}/bienvenue-demo-5-whatsapp.png` });

// la fin
await etape(p, "fin", 6000);
ok((await phrase(p)).startsWith("À toi !"), "« À toi ! Crée ta figurine et rejoins-nous. »");
ok((await p.locator(".bd-recap").innerText()).includes("Retrouve ton groupe"), "ce qui l'attend (« 👥 Retrouve ton groupe » : famille, c'est groupe)");
ok(await visible(p, "[data-revoir-demo]"), "« Revoir la démo »");
ok((await debordement(p)) <= 0 && (await sansMotInterdit(p)), "rien ne déborde, jamais le mot interdit");
await p.screenshot({ path: `${D}/bienvenue-demo-6-fin.png` });
await p.locator("[data-revoir-demo]").click();
await etape(p, "fauteuil", 3000);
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
await etape(p, "fauteuil", 30000);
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
await etape(p, "fauteuil", 30000);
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
await etape(creer, "fil", 60000);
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
await etape(ordi, "video", 60000);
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
