// 👋 LA BIENVENUE DANS LE VRAI FIL (30 novembre 2026, le soir ; `app/collection/bienvenue-fil.tsx`,
// `lib/direct/bienvenue-fil.ts`, `docs/audit-ux.md` section 15) — contre le faux Supabase, jamais la vraie base, jamais un
// vrai visage (les figurines d'essai sont des formes de couleur), jamais le vrai YouTube (un faux lecteur qui avance d'une
// seconde par seconde).
//
// Le propriétaire : « ça ne ressemble pas à la réalité qu'on a, qui est beaucoup mieux ». Un nouveau venu, à sa toute
// première arrivée : le VRAI fil de Découvrir se joue tout seul — Pablito, dans un rond, commente dans une bulle de BD ; le
// fil passe à la deuxième vidéo, puis à la troisième, où il y a du monde ; un doigt touche « 🛋️ Entrer » : la vraie salle,
// en plein écran, les figurines de l'essai assises (pas Pablito) ; au moment drôle, leurs vraies têtes rient ; un mot au-
// dessus d'un fauteuil, un 👋 ; le doigt touche une figurine : sa vraie fiche ; puis « À toi ! », sa place qui brille,
// « Créer ma figurine », « J'ai déjà une figurine », « ↻ Revoir ». Rien ne part au serveur pendant la démo. « Passer » :
// une seule fois sur ce téléphone. Revue depuis l'administration (`?demo=bienvenue`) : elle se rejoue ; le serveur muet :
// « La démo n'a pas pu se charger », « Réessayer ». Sur un ordinateur aussi. Rien ne déborde, jamais le mot interdit,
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
const PRENOMS = ["Marius", "Léa", "Zoé", "Hugo", "Inès", "Sami", "Nora", "Théo"];
const COULEURS = ["#c0392b", "#2980b9", "#27ae60", "#8e44ad", "#d35400", "#16a085", "#f39c12", "#2c3e50"];
const rect = (w, h, c) => sharp({ create: { width: w, height: h, channels: 4, background: c } }).png().toBuffer();
const tete = (fond) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="150"><ellipse cx="60" cy="75" rx="56" ry="70" fill="${fond}"/></svg>`)).png().toBuffer();
const ids = PRENOMS.map((_, k) => `be${String(k).padStart(10, "0")}`);
for (const [k, prenom] of PRENOMS.entries()) {
  const d = `essais-visage/${ids[k]}`;
  await json(`${d}/fiche.json`, { id: ids[k], prenom, moi: k === 0, le: new Date(Date.now() - (10 - k) * 60000).toISOString(), accord: true });
  await json(`${d}/reperes.json`, { ratio: 0.6, reperes: { tete: [0.3, 0.04, 0.4, 0.3], pivot: [0.5, 0.32] }, boite: [0, 0, 1, 1], tetePx: [0, 0, 1, 1], taille: [300, 500] });
  await deposer(`${d}/corps.png`, await rect(300, 500, COULEURS[k]), "image/png");
  await deposer(`${d}/corps-sans-tete.png`, await rect(300, 500, COULEURS[k]), "image/png");
  await deposer(`${d}/tete.png`, await tete("#f5cba7"), "image/png");
  for (const e of ["sourire", "rire", "surprise"]) await deposer(`${d}/tete-${e}.png`, await tete(e === "rire" ? "#f1948a" : "#fad7a0"), "image/png");
}
const PAS_PRETE = "be9999999999";
await json(`essais-visage/${PAS_PRETE}/fiche.json`, { id: PAS_PRETE, prenom: "Jules", moi: false, le: new Date().toISOString(), accord: true });
// ─── les vidéos du jour (la sélection des 15-17 ans) : le fil de la démo, et sa vidéo (la première animaux) ───
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const sel = (videos) => ({ videos: videos.map(([id, titre]) => ({ id, titre, chaine: "La chaîne d'essai", duree: 120 })), le: new Date().toISOString() });
await json(`decouvrir/selection/${jour}/foot-jeunes.json`, sel([["footfootfo1", "Le but de l'année"]]));
await json(`decouvrir/selection/${jour}/musique-jeunes.json`, sel([["musiquemus1", "Le concert surprise"]]));
await json(`decouvrir/selection/${jour}/animaux-jeunes.json`, sel([["animauxani1", "Le chat qui saute trop loin"]]));
const VIDEO = "animauxani1";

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
const PNG = await rect(16, 9, "#555555");
const b = await lancer();
const erreurs = [];
/** Un téléphone neuf (aucune figurine), le lecteur YouTube et les vignettes servis par l'essai. */
const tel = async (options = {}) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...options });
  await ctx.route(/^https:\/\/i\.ytimg\.com\//, (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
  await ctx.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  return p;
};
const attendre = async (p, f, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await p.waitForTimeout(150);
  }
  return false;
};
const bulle = async (p) => (await p.locator("[data-bulle-pablito]").innerText().catch(() => "")).replace(/\s+/g, " ").trim();
const visible = (p, sel) => p.locator(sel).first().isVisible();
const dansLEcran = (p, sel) =>
  p.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return !!r && r.width > 0 && r.height > 0 && r.top >= -1 && r.bottom <= window.innerHeight + 1 && r.left >= -1 && r.right <= window.innerWidth + 1;
  }, sel);
const debordement = (p) => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const sansMotInterdit = async (p) => !/exemple/i.test(await p.evaluate(() => document.body.innerText));

// ═══ UN NOUVEAU VENU : LE VRAI FIL SE JOUE TOUT SEUL ═══
const p = await tel();
const auServeur = [];
p.on("request", (r) => /\/api\/direct\/(fil-videos|tele-du-jour\?vivante|mots-video|moment)/.test(r.url()) && auServeur.push(`${r.method()} ${new URL(r.url()).pathname}${new URL(r.url()).search}`));
await p.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await p.waitForSelector('[data-bienvenue-fil="joue"]', { timeout: 60000 });
ok((await p.locator(".tu").count()) === 0, "à la première arrivée : la démo, pas l'ancienne bienvenue");
ok(await attendre(p, async () => (await bulle(p)).startsWith("Salut ! Moi, c’est Pablito"), 10000), `Pablito se présente, dans une bulle de BD (« ${await bulle(p)} »)`);
ok(((await p.locator("[data-pablito] .bf-rond img").getAttribute("src")) ?? "").includes(ids[0]), "… dans son rond : la tête de la figurine du propriétaire");
ok((await visible(p, "[data-passer-demo]")) && (await visible(p, "[data-creer-demo]")), "« Passer » et « Créer ma figurine » : dès la première seconde");
ok(await attendre(p, async () => (await p.locator("[data-fil-videos] article[data-video]").count()) === 3, 15000), "le vrai fil de Découvrir : trois vidéos du jour");
const ordre = await p.locator("[data-fil-videos] article[data-video]").evaluateAll((l) => l.map((x) => x.getAttribute("data-video")));
ok(ordre[2] === VIDEO && ordre.includes("footfootfo1") && ordre.includes("musiquemus1"), `deux autres thèmes d'abord, la vidéo de la démo en troisième (${ordre.join(", ")})`);
ok((await p.locator("[data-fil-videos] img[src*='photo']").count()) === 0, "jamais une photo : des figurines seulement");
await p.screenshot({ path: `${D}/bienvenue-fil-1-fil.png` });

// le fil passe à la troisième, où il y a du monde
ok(await attendre(p, async () => (await bulle(p)).includes("Sur celle-là, il y a du monde"), 12000), "« Sur celle-là, il y a du monde ! »");
ok(await attendre(p, () => dansLEcran(p, `article[data-video="${VIDEO}"] [data-entrer]`), 4000), "le fil est sur la troisième vidéo : son « 🛋️ Entrer » à l'écran");
ok(await attendre(p, async () => /dedans/.test(await p.locator(`article[data-video="${VIDEO}"] [data-entrer]`).innerText()), 12000), `… « 🔴 dedans » sur le bouton (${(await p.locator(`article[data-video="${VIDEO}"] [data-entrer]`).innerText()).replace(/\s+/g, " ")})`);
await p.waitForSelector("[data-doigt-demo]", { timeout: 8000 });
const doigtSurEntrer = await p.evaluate((v) => {
  const d = document.querySelector("[data-doigt-demo]").getBoundingClientRect();
  const e = document.querySelector(`article[data-video="${v}"] [data-entrer]`).getBoundingClientRect();
  return d.left >= e.left - 30 && d.left <= e.right + 30 && d.top >= e.top - 40 && d.top <= e.bottom + 40;
}, VIDEO);
ok(doigtSurEntrer, "un doigt va sur « 🛋️ Entrer »");
await p.screenshot({ path: `${D}/bienvenue-fil-2-entrer.png` });

// la vraie salle, en plein écran
ok(await attendre(p, async () => (await p.locator(`article[data-video="${VIDEO}"][data-pleine="1"]`).count()) === 1, 8000), "il touche « Entrer » : la vraie salle s'ouvre, en plein écran");
ok(await attendre(p, async () => (await bulle(p)).includes("ils regardent la même vidéo"), 4000), "« On entre : ils regardent la même vidéo, en même temps. »");
ok(await attendre(p, async () => (await p.locator("[data-gradin] [data-assise-vivante]").count()) >= 5, 8000), `les figurines de l'essai, assises, vivantes (${await p.locator("[data-gradin] [data-assise-vivante]").count()})`);
const sieges = await p.locator("[data-gradin] [data-siege]").evaluateAll((l) => l.map((x) => x.getAttribute("data-siege")));
ok(new Set(sieges).size === sieges.length, `chaque figurine a sa place, une seule fois (${sieges.length} fauteuils)`);
const gradin = await p.locator("[data-gradin]").innerText();
ok(gradin.includes("Léa") && gradin.includes("Zoé") && !gradin.includes("Pablito") && !gradin.includes("Marius") && !gradin.includes("Jules"), "ses amis ; pas Pablito (il commente), pas son prénom de l'essai, pas une figurine pas encore prête");
ok((await p.locator('[data-siege="toi"]').count()) === 1, "… et « Toi » : sa place");
// le moment drôle : leurs vraies têtes
ok(await attendre(p, async () => (await p.locator('[data-gradin] [data-assise-vivante][data-tete-salle="rire"]').count()) >= 2, 15000), `au moment drôle (la seconde de la vidéo), leurs têtes rient (${await p.locator('[data-gradin] [data-assise-vivante][data-tete-salle="rire"]').count()})`);
ok(await attendre(p, async () => (await bulle(p)).includes("regarde leurs têtes"), 6000), "« Quand c’est drôle… regarde leurs têtes ! 😂 »");
ok((await p.locator("[data-pablito-tete]").getAttribute("data-pablito-tete")) === "rire", "… Pablito rit aussi, dans son rond");
await p.screenshot({ path: `${D}/bienvenue-fil-3-tetes.png` });
// ils se parlent
ok(await attendre(p, async () => /Trop fort/.test(await p.locator("[data-gradin] [data-parole]").allInnerTexts().then((l) => l.join(" "))), 12000), "un mot au-dessus d'un fauteuil (« Trop fort 😂 »)");
ok(await attendre(p, async () => (await p.locator("[data-gradin] .fv-bulle", { hasText: "👋" }).count()) >= 1, 8000), "… un 👋 d'une figurine à l'autre");
ok((await bulle(p)).includes("Ils se parlent"), "« Ils se parlent, ils s’envoient des gestes. »");
// sa fiche
ok(await attendre(p, async () => (await p.locator("[data-fiche-fil]").count()) === 1, 12000), "le doigt touche une figurine : sa vraie fiche s'ouvre");
await p.waitForTimeout(400);
const fiche = (await p.locator("[data-fiche-fil]").innerText()).replace(/\s+/g, " ");
ok(fiche.includes("Léa") && (await p.locator("[data-fiche-fil] [data-passions]").count()) === 1 && (await p.locator("[data-fiche-fil] [data-geste]").count()) >= 3, "sa fiche : son prénom, ses passions, les gestes");
ok((await bulle(p)).includes("Touche quelqu’un"), "« Touche quelqu’un : tu vois qui c’est, tu peux l’ajouter en proche. »");
await p.screenshot({ path: `${D}/bienvenue-fil-4-fiche.png` });
// la fin
ok(await attendre(p, async () => (await p.locator("[data-fin-demo]").count()) === 1, 12000), "la fin");
ok((await bulle(p)).startsWith("À toi !") && (await p.locator("[data-fiche-fil]").count()) === 0, "« À toi ! Crée ta figurine et viens t’asseoir avec eux. » (la fiche refermée)");
ok((await visible(p, "[data-creer-fin]")) && (await visible(p, "[data-deja-demo]")) && (await visible(p, "[data-revoir-demo]")), "« Créer ma figurine », « J’ai déjà une figurine », « ↻ Revoir »");
ok((await p.locator('[data-bienvenue-fil="fin"] [data-siege="toi"]').count()) === 1, "… et sa place qui brille");
ok((await debordement(p)) <= 0 && (await sansMotInterdit(p)), "rien ne déborde, jamais le mot interdit");
ok(auServeur.length === 0, `rien n'est parti au serveur pendant la démo (${auServeur.slice(0, 3).join(" ; ")})`);
await p.screenshot({ path: `${D}/bienvenue-fil-5-fin.png` });
await p.locator("[data-revoir-demo]").click();
ok(await attendre(p, async () => (await p.locator("[data-fin-demo]").count()) === 0 && (await bulle(p)).startsWith("Salut !") && (await p.locator("[data-fil-videos] article[data-pleine]").count()) === 0, 8000), "« ↻ Revoir » : la démo repart du début, sur le fil");

// « Passer » : une seule fois
await p.locator("[data-passer-demo]").click();
await p.locator("[data-bienvenue-fil]").waitFor({ state: "detached", timeout: 5000 });
ok((await p.evaluate(() => localStorage.getItem("clikme-tuto-bienvenue"))) === "1", "« Passer » : la démo s'en va, retenue sur ce téléphone");
await p.reload({ waitUntil: "domcontentloaded" });
await p.locator("main.mc[data-charge]").waitFor({ state: "attached", timeout: 30000 });
await p.waitForTimeout(1500);
ok((await p.locator("[data-bienvenue-fil], .tu").count()) === 0, "revenu : plus de bienvenue");
// (« ▶ Voir la démo », depuis la page de l'essai du visage : elle se rejoue, sans rien retenir ni rien changer)
await p.goto(`${BASE}/collection?demo=bienvenue`, { waitUntil: "domcontentloaded" });
await p.waitForSelector('[data-bienvenue-fil="joue"]', { timeout: 30000 });
ok(await attendre(p, async () => (await p.locator("[data-fil-videos] article[data-video]").count()) === 3, 15000), "« ?demo=bienvenue » : la démo se rejoue, même une fois passée");
await p.locator("[data-passer-demo]").click();
await p.locator("[data-bienvenue-fil]").waitFor({ state: "detached", timeout: 5000 });
ok(!p.url().includes("demo=") && (await p.evaluate(() => localStorage.getItem("clikme-tuto-bienvenue"))) === "1", "« Passer » : elle s'en va, l'adresse oublie la démo");
// (🔁 le serveur muet : elle se redemande une fois ; puis elle le dit, avec « Réessayer »)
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
await p.waitForSelector('[data-bienvenue-fil="joue"]', { timeout: 30000 });
ok((await p.locator("[data-demo-pas-chargee]").count()) === 0, "« Réessayer » : la démo se joue");
await p.locator("[data-passer-demo]").click();
await p.locator("[data-bienvenue-fil]").waitFor({ state: "detached", timeout: 5000 });

// ═══ « J'AI DÉJÀ UNE FIGURINE », À LA FIN ═══
const deja = await tel();
await deja.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await deja.locator("[data-deja-demo]").click({ timeout: 90000 });
await deja.locator("[data-bienvenue-fil]").waitFor({ state: "detached", timeout: 5000 });
await deja.waitForSelector('.cn-proteger[aria-label="Retrouve ta figurine"]', { timeout: 15000 });
ok(deja.url().endsWith("#creer") && (await deja.locator('.cn-proteger[aria-label="Retrouve ta figurine"] input[type="email"]').isVisible()), "« J’ai déjà une figurine » : « Créer », « Retrouve ta figurine » ouvert (son adresse, puis le code)");

// ═══ « CRÉER MA FIGURINE », PENDANT LA DÉMO ═══
const creer = await tel();
await creer.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await creer.waitForSelector('[data-bienvenue-fil="joue"]', { timeout: 60000 });
await creer.waitForTimeout(1500);
await creer.locator("[data-creer-demo]").click();
await creer.locator("[data-bienvenue-fil]").waitFor({ state: "detached", timeout: 5000 });
await creer.waitForTimeout(1200);
ok(/#creer$|\/univers\/figurine/.test(creer.url()) && (await creer.locator('.cn-proteger[aria-label="Retrouve ta figurine"]').count()) === 0, `« Créer ma figurine », au milieu de la démo : la page de sa figurine (${new URL(creer.url()).pathname}${new URL(creer.url()).hash})`);

// ═══ SUR UN ORDINATEUR ═══
const ordi = await tel({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
await ordi.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await ordi.waitForSelector('[data-bienvenue-fil="joue"]', { timeout: 60000 });
ok(await attendre(ordi, async () => (await ordi.locator(`article[data-video="${VIDEO}"][data-pleine="1"]`).count()) === 1, 30000), "sur un ordinateur : la vraie salle s'ouvre aussi");
await ordi.waitForTimeout(1500);
ok((await dansLEcran(ordi, "[data-pablito]")) && (await dansLEcran(ordi, "[data-creer-demo]")) && (await debordement(ordi)) <= 0, "Pablito et les boutons à l'écran, rien ne déborde");
await ordi.screenshot({ path: `${D}/bienvenue-fil-6-ordinateur.png` });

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
