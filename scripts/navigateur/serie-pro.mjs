// 🎬 CLIKME PRO — « MA SÉRIE », lot P1 (`docs/univers/clikme-pro.md` § 12) : la route puis l'écran, contre le faux Supabase
// (et ses faux moteurs d'image et de vidéo de Google : rien ne part, rien ne coûte).
//
// La route, chez Bergine : le jeton ; commencer (le patron, son Ange, son Démon, le client fidèle) ; le ton Familial qui
// éteint la vulgarité ; le selfie du patron (sans accord : refusé ; avec : son Mini-moi, et la consigne envoyée au
// moteur) ; la fabrique qui avance (l'Ange et le Démon à partir du Mini-moi du patron, puis deux rushes par personnage,
// assis avec la marge des ailes) ; un employé par lien (sans compte : sa fiche, son selfie, son accord) ; le 6e
// personnage refusé (5 compris) ; « Entrer dans ma série » ; la semaine (la photo, quatre épisodes écrits, les voix,
// « Refaire » un épisode, l'épisode monté déposé et validé, jamais réécrit) ; l'employé qui sort de la série (son lien ne marche plus).
// Puis l'écran, chez Lou : la carte « Ma série » du comptoir, les six étapes de l'inscription jusqu'à « Ma troupe », puis
// ＋ Créer : la photo, les quatre épisodes, le premier monté et filmé dans le téléphone, validé.
// Rien ne déborde, aucune erreur.
import { BASE, D, F, lancer } from "./commun.mjs";
import { SITES } from "./semer.mjs";

const R = `${BASE}/api/site-internet/pro/serie`;
const I = `${BASE}/api/serie-pro/invitation`;
const FAUX = F.replace("/rest/v1", "");
const echec = (m) => {
  console.error(`❌ ${m}`);
  process.exit(1);
};
const vrai = (c, m) => (c ? console.log(`✅ ${m}`) : echec(m));
await fetch(`${F}/human_vitrine_sites`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.values(SITES)) });

const pro = async (slug, action, plus = {}, token = "jeton-test") => {
  const r = await fetch(R, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, token, action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const invite = async (jeton, action, plus = {}) => {
  const r = await fetch(I, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton, action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const ia = async () => (await (await fetch(`${FAUX}/__ia`)).json()).filter((x) => typeof x === "string");
// (un selfie : un petit JPEG)
const sharp = (await import("sharp")).default;
const SELFIE = `data:image/jpeg;base64,${(await sharp({ create: { width: 300, height: 400, channels: 3, background: { r: 210, g: 170, b: 140 } } }).jpeg().toBuffer()).toString("base64")}`;
const B = SITES.bergine.slug;
const role = (s, r) => s.personnages.find((p) => p.role === r);
/** Avancer la fabrique jusqu'à ce que `fini(serie)` (au plus 40 passages). */
async function avancerJusqua(slug, fini) {
  let s;
  for (let i = 0; i < 40; i++) {
    s = (await pro(slug, "avancer")).serie;
    if (fini(s)) return s;
  }
  echec(`la fabrique n'a pas fini : ${JSON.stringify(s?.personnages.map((p) => [p.role, p.fabrication, p.erreur ?? ""]))}`);
}

// ─── la route ─────────────────────────────────────────────────────────────────────────────────────────────────────────
vrai((await pro(B, "etat", {}, "mauvais")).statut === 403, "un mauvais jeton est refusé");
vrai((await pro(B, "etat")).serie === null, "pas encore de série");
let s = (await pro(B, "commencer", { nom: "Chez Bergine", metier: "Restaurant" })).serie;
vrai(s.personnages.map((p) => p.role).join(",") === "patron,ange,demon,client", "commencer : le patron, son Ange, son Démon, le client fidèle");
vrai(s.ton === "decale" && role(s, "demon").jauges.vulgarite === 2 && role(s, "patron").fabrication === "attend-selfie" && role(s, "ange").fabrication === "a-fabriquer", "le ton Décalé, le Démon à 2 de vulgarité, le patron attend son selfie");
s = (await pro(B, "reglages", { ton: "familial" })).serie;
vrai(s.personnages.every((p) => p.jauges.vulgarite === 0), "Familial : plus aucune vulgarité");
s = (await pro(B, "avancer")).serie;
vrai(role(s, "ange").fabrication === "a-fabriquer" && !(await ia()).some((x) => x.startsWith("GIMAGE")), "sans le Mini-moi du patron, rien ne se fabrique");
const patron = role(s, "patron");
vrai((await pro(B, "selfie", { id: patron.id, selfie: SELFIE })).statut === 400, "un selfie sans accord est refusé");
let r = await pro(B, "selfie", { id: patron.id, selfie: SELFIE, accord: true });
vrai(r.statut === 200, `le selfie du patron passe (${r.error ?? ""})`);
s = r.serie;
vrai(Boolean(role(s, "patron").image) && role(s, "patron").fabrication === "en-cours" && role(s, "patron").accord?.par === "pro", "son Mini-moi est fait, son accord noté, ses rushes à venir");
let consignes = await ia();
vrai(consignes.some((x) => x.startsWith("GIMAGE") && x.includes("300x400") && x.includes("Restaurant") && x.includes("SITTING on the front edge")), "la consigne : son selfie, son métier, assis au bord");
vrai(consignes.some((x) => x.startsWith("GIMAGE") && x.includes("ANGEL version")), "l'Ange part tout de suite, à partir de son Mini-moi");
vrai(role(s, "patron").essaisRestants === 2, "il lui reste deux essais aujourd'hui");
s = (await pro(B, "fiche", { id: patron.id, nom: "Bergine", caracteres: ["Fier", "Blagueur", "Zen", "Susceptible"], jauges: { moquerie: 9, vulgarite: 4 }, voix: "Charon" })).serie;
const pf = role(s, "patron");
vrai(pf.nom === "Bergine" && pf.caracteres.length === 3 && pf.jauges.moquerie === 5 && pf.jauges.vulgarite === 0 && pf.voix === "Charon", "sa fiche : 3 caractères au plus, jauges bornées, vulgarité sous le plafond du ton, sa voix");

// un employé par lien
r = await pro(B, "ajouter", { role: "employe", nom: "Élodie", metier: "Vendeuse", reel: true });
vrai(r.statut === 200 && r.id, "ajouter Élodie, vendeuse");
const elodie = r.id;
r = await pro(B, "lien", { id: elodie });
const jeton = r.lien?.split("/").pop();
vrai(/^\/serie-pro\/[\w-]{24,64}$/.test(r.lien ?? ""), "son lien");
vrai((await pro(B, "ajouter", { role: "client", nom: "Sami", reel: false })).statut === 402, "un 6e personnage : refusé (5 compris)");
let e = await invite(jeton, "etat");
vrai(e.statut === 200 && e.commerce.nom === "Chez Bergine" && e.moi.nom === "Élodie" && !e.moi.lien, "son lien ouvre sa fiche (sans compte)");
vrai((await invite("x".repeat(30), "etat")).statut === 404, "un faux lien : rien");
e = await invite(jeton, "fiche", { caracteres: ["Franc-parler"], jauges: { provocation: 1 }, voix: "Aoede" });
vrai(e.moi.caracteres.join() === "Franc-parler" && e.moi.jauges.provocation === 1, "elle choisit son caractère");
vrai((await invite(jeton, "selfie", { selfie: SELFIE })).statut === 400, "son selfie sans son accord : refusé");
e = await invite(jeton, "selfie", { selfie: SELFIE, accord: true });
vrai(e.statut === 200 && e.moi.image && e.moi.accord?.par === "personne", "son selfie, son accord à elle");

// la fabrique jusqu'au bout
s = await avancerJusqua(B, (x) => x.personnages.every((p) => p.fabrication === "pret"));
vrai(s.personnages.length === 5 && s.personnages.every((p) => p.rushes.calme && p.rushes.parle && p.rushes.calme.marge === 0.72), "toute la troupe est fabriquée : deux rushes chacun, avec la marge des ailes");
consignes = await ia();
vrai(consignes.some((x) => x.startsWith("GIMAGE") && x.includes("DEVIL version")) && consignes.some((x) => x.startsWith("GIMAGE") && x.includes("regular customer")), "le Démon et le client fidèle (inventé) faits à partir du patron");
vrai(consignes.filter((x) => x.startsWith("OMNI") && x.includes("360p") && x.includes("invisible green cube")).length === 10, "dix rushes de 3 s en 360p commandés");
vrai(s.coutMois > 1 && s.coutMois < 1.3, `le coût du mois est compté (${s.coutMois} $)`);
s = (await pro(B, "lancer")).serie;
vrai(Boolean(s.lancee), "Entrer dans ma série");


// ─── la semaine (lot P2) ───
vrai((await pro(B, "semaine")).semaine === null, "pas encore de semaine");
vrai((await pro(B, "ecrire")).statut === 400, "écrire sans photo : refusé");
const PHOTO = `data:image/jpeg;base64,${(await sharp({ create: { width: 800, height: 600, channels: 3, background: { r: 200, g: 140, b: 60 } } }).jpeg().toBuffer()).toString("base64")}`;
r = await pro(B, "photo", { photo: PHOTO });
vrai(r.statut === 200 && r.semaine?.photoUrl && r.semaine.episodes.length === 0, "la photo de la semaine");
r = await pro(B, "ecrire");
let sem = r.semaine;
const ids = s.personnages.map((x) => x.id);
vrai(r.statut === 200 && sem.episodes.length === 4 && sem.episodes.every((e) => e.etat === "ecrit" && e.repliques.every((x) => ids.includes(x.qui))), "quatre épisodes écrits, seuls les personnages de la troupe parlent");
vrai(sem.episodes.map((e) => e.jour).join() === "Lundi,Mercredi,Vendredi,Dimanche" && sem.episodes[3].aSuivre === "", "lundi, mercredi, vendredi, dimanche ; pas d'« À suivre » le dimanche");
consignes = await ia();
const ecrite = consignes.find((x) => x.startsWith("GTEXTE"));
vrai(ecrite.includes("« Chez Bergine » (Restaurant)") && ecrite.includes("Vulgarité au plus 0/5") && ecrite.includes("N'invente AUCUN fait réel"), "la consigne : le commerce, le ton Familial, aucun fait inventé");
r = await pro(B, "voix", { n: 1 });
sem = r.semaine;
const e1 = sem.episodes[0];
vrai(e1.etat === "voix" && e1.repliques.every((x) => x.son), "les voix de l'épisode 1");
const voixDites = (await ia()).filter((x) => x.startsWith("GVOIX"));
vrai(voixDites.length === e1.repliques.length && voixDites.some((x) => x.includes(" Charon ")) && voixDites.some((x) => x.includes("avec un bip !")), "une voix fixe par personnage, le gros mot devient « bip »");
vrai(sem.episodes[0].precedemment === undefined && sem.episodes[1].precedemment?.length === 2, "« Précédemment » : rien au tout premier épisode, l'Ange et le Démon au deuxième");
// ★ (P3) l'épisode spectacle
r = await pro(B, "spectacle");
vrai(r.statut === 200 && r.semaine.episodes[0].spectacle?.etat === "commande" && r.semaine.spectacles === 1, "★ le spectacle part en tournage");
consignes = await ia();
vrai(consignes.some((x) => x.startsWith("GIMAGE gemini-3-pro-image") && x.includes("real photo of a small business")) && consignes.some((x) => x.startsWith("OMNI") && x.includes("720p") && x.includes("8s") && x.includes("come to life")), "★ la troupe entre dans la photo, puis 8 s en 720p");
vrai((await pro(B, "spectacle")).statut === 400, "★ pas deux tournages à la fois");
await pro(B, "spectacle-suivre");
r = await pro(B, "spectacle-suivre");
vrai(r.semaine.episodes[0].spectacle?.etat === "pret" && r.semaine.episodes[0].spectacleVideo, "★ la scène animée est prête");
vrai((await pro(B, "spectacle")).statut === 429, "★ un spectacle par semaine");
r = await pro(B, "ecrire", { n: 2 });
sem = r.semaine;
vrai(sem.episodes[1].titre.includes("revu") && sem.episodes[1].refaits === 1 && sem.episodes[0].repliques.every((x) => x.son), "« Refaire » l'épisode 2 seul : le 1 ne bouge pas");
r = await pro(B, "depot", { n: 1, type: "video/webm" });
vrai(r.statut === 200 && r.jeton && /^ep1-[a-z0-9]+\.webm$/.test(r.fichier), "où déposer l'épisode monté");
const forme = new FormData();
forme.append("", new Blob([Buffer.alloc(20_000, 1)], { type: "video/webm" }), "ep.webm");
const envoi = await fetch(`${FAUX}/storage/v1/object/upload/sign/${r.seau}/${r.chemin}?token=${r.jeton}`, { method: "PUT", body: forme });
vrai(envoi.ok, "le téléphone le dépose");
vrai((await pro(B, "valider-episode", { n: 1, fichier: "ep1-faux.webm" })).statut === 400, "valider un épisode qui n'est pas arrivé : refusé");
r = await pro(B, "valider-episode", { n: 1, fichier: r.fichier });
vrai(r.statut === 200 && r.semaine.episodes[0].etat === "valide" && r.semaine.episodes[0].video, "l'épisode 1 est validé, gardé");
vrai((await pro(B, "ecrire")).statut === 400 && (await pro(B, "ecrire", { n: 1 })).statut === 400, "un épisode validé n'est jamais réécrit");
// 📤 (P4) partager : le lien public, ce qu'il a partagé, le rappel
vrai((await pro(B, "lien-episode", { n: 2 })).statut === 400, "📤 pas de lien pour un épisode pas encore validé");
r = await pro(B, "lien-episode", { n: 1 });
const lienEp = r.lien;
vrai(r.statut === 200 && /^\/serie-pro\/episode\/[A-Za-z0-9_-]{16,}$/.test(lienEp) && (await pro(B, "lien-episode", { n: 1 })).lien === lienEp, "📤 le lien public de l'épisode 1, toujours le même");
const pagePublique = await fetch(`${BASE}${lienEp}`);
const htmlPublic = await pagePublique.text();
vrai(pagePublique.ok && htmlPublic.includes("data-episode-public") && htmlPublic.includes("Le croissant de la discorde 1"), "📤 la page publique montre la vidéo et son titre");
vrai((await fetch(`${BASE}/serie-pro/episode/faux-lien-qui-n-existe-pas`)).status === 404, "📤 un faux lien : rien");
r = await pro(B, "partage", { n: 1, ou: "whatsapp" });
vrai(r.statut === 200 && r.semaine.episodes[0].partage?.ou.includes("whatsapp"), "📤 « partagé sur WhatsApp » est noté");
vrai((await pro(B, "partage", { n: 1, ou: "ailleurs" })).statut === 400 && (await pro(B, "partage", { n: 3, ou: "lien" })).statut === 400, "📤 un partage inconnu, ou d'un épisode pas validé : refusé");
vrai((await pro(B, "reglages", { rappel: 18 })).serie.rappel?.heure === 18, "🔔 le rappel à 18 h");
vrai((await pro(B, "reglages", { rappel: 3 })).serie.rappel?.heure === 18, "🔔 une heure hors de 6 h à 22 h : refusée");
vrai((await pro(B, "reglages", { rappel: null })).serie.rappel === null, "🔔 le rappel éteint");
r = await pro(B, "ecrire", { n: 3 });
vrai(r.statut === 200 && (await ia()).filter((x) => x.startsWith("GTEXTE")).pop().includes("LA MÉMOIRE DE LA SÉRIE") && (await ia()).filter((x) => x.startsWith("GTEXTE")).pop().includes("« Le croissant de la discorde 1 »"), "🧠 l'épisode validé entre dans la mémoire, la suite l'écrit avec");
r = await pro(B, "voix", { n: 2 });
vrai(r.semaine.episodes[1].precedemment.every((x) => x.son) && r.semaine.episodes[1].repliques.every((x) => x.son), "les voix de « Précédemment » aussi");
vrai((await pro(B, "photo", { photo: PHOTO })).statut === 400, "la photo reste celle de la semaine");

// elle sort de la série
vrai((await invite(jeton, "sortir")).sorti === true, "Élodie sort de la série");
s = (await pro(B, "etat")).serie;
vrai(!s.personnages.some((p) => p.id === elodie), "elle n'est plus dans la troupe");
vrai((await invite(jeton, "etat")).statut === 404, "son lien ne marche plus");
vrai((await pro(B, "retirer", { id: role(s, "ange").id })).statut === 400, "l'Ange ne se retire pas");

// ─── l'écran ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const L = SITES.lou.slug;
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, acceptDownloads: true });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (m) => m.type() === "error" && !/Failed to load resource|favicon|404/.test(m.text()) && erreurs.push(m.text()));
await p.goto(`${BASE}/autour-de-moi/assistante?site=${L}&k=jeton-test`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-ma-serie]", { timeout: 20_000 });
vrai(true, "la carte « Ma série » au comptoir");
await p.click("[data-ma-serie]");
await p.waitForSelector("text=Ton commerce devient", { timeout: 20_000 });
vrai((await p.inputValue('input[aria-label="Ton commerce"]')) === "L'Atelier de Lou", "le nom du commerce est déjà là");
await p.click("button:has-text('Coiffure')");
await p.screenshot({ path: `${D}/serie-pro-1-commerce.png` });
await p.click("button:has-text('Continuer')");
await p.waitForSelector("text=Le ton de ta série");
await p.click("button:has-text('Irrévérencieux')");
await p.click("button:has-text('Continuer')");
await p.waitForSelector("text=5 personnages compris");
await p.screenshot({ path: `${D}/serie-pro-2-troupe.png` });
vrai(await p.isDisabled(".bas .btn"), "pas de suite sans le selfie du patron");
await p.click("text=Toi, le patron");
await p.setInputFiles("[data-selfie]", { name: "selfie.jpg", mimeType: "image/jpeg", buffer: Buffer.from(SELFIE.split(",")[1], "base64") });
vrai(await p.isDisabled(".bas .btn"), "pas de fabrication sans l'accord");
await p.check("[data-accord]");
await p.click("button:has-text('Fabriquer mon Mini-moi')");
await p.waitForSelector("[data-mini-moi]", { timeout: 60_000 });
await p.screenshot({ path: `${D}/serie-pro-3-mini-moi.png` });
await p.click("button:has-text('C’est moi')");
await p.fill("[data-prenom]", "Lou");
await p.screenshot({ path: `${D}/serie-pro-4-fiche.png` });
await p.click("[data-valider]");
await p.waitForSelector("text=Ton Ange et ton Démon");
await p.click(".bas .btn");
await p.waitForSelector("text=On fabrique ta troupe");
await avancerJusqua(L, (x) => x.personnages.every((y) => y.fabrication === "pret"));
await p.waitForSelector("[data-voir-troupe]:not([disabled])", { timeout: 30_000 });
await p.screenshot({ path: `${D}/serie-pro-5-fabrique.png` });
await p.click("[data-voir-troupe]");
await p.waitForSelector("[data-entrer]");
await p.click("[data-entrer]");
await p.waitForSelector("nav.barre");
await p.click("[data-onglet-troupe]");
await p.waitForSelector(".perso");
vrai((await p.locator(".perso:not(.ajout)").count()) === 4, "Ma troupe : Lou, son Ange, son Démon, le client fidèle");
await p.screenshot({ path: `${D}/serie-pro-6-ma-troupe.png` });
// la semaine, à l'écran
await p.click("[data-creer]");
await p.setInputFiles("[data-photo-semaine]", { name: "photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from(PHOTO.split(",")[1], "base64") });
await p.waitForSelector('[data-episode="1"]', { timeout: 60_000 });
vrai((await p.locator("[data-episode]").count()) === 4, "à l'écran : les quatre épisodes de la semaine");
await p.screenshot({ path: `${D}/serie-pro-7-semaine.png` });
await p.click('[data-episode="1"]');
await p.click("[data-monter]");
await p.waitForTimeout(3500);
await p.screenshot({ path: `${D}/serie-pro-8-montage.png` });
await p.waitForSelector("[data-valider-episode]", { timeout: 40_000 });
await p.click("[data-valider-episode]");
await p.waitForSelector('[data-episode="1"]:has-text("Prêt")', { timeout: 30_000 });
vrai(true, "l'épisode monté dans le téléphone, filmé, validé");
await p.click('[data-episode="2"]');
await p.click("[data-monter]");
await p.waitForTimeout(1500);
await p.screenshot({ path: `${D}/serie-pro-9-precedemment.png` });
await p.waitForSelector("[data-valider-episode]", { timeout: 40_000 });
await p.click("[data-valider-episode]");
await p.waitForSelector('[data-episode="2"]:has-text("Prêt")', { timeout: 30_000 });
vrai(true, "l'épisode 2, avec « Précédemment » sur une image de l'épisode 1");
// 📤 (P4) l'épisode validé : Partager, Enregistrer
await p.click('[data-episode="2"]');
await p.waitForSelector("[data-partager]");
const telechargement = p.waitForEvent("download", { timeout: 20_000 });
await p.click("[data-enregistrer]");
vrai(/-episode-2\.(webm|mp4)$/.test((await telechargement).suggestedFilename()), "⬇️ Enregistrer : la vidéo de l'épisode 2 se télécharge");
await p.click("[data-partager]");
await p.waitForSelector("[data-copier]:not([disabled])", { timeout: 20_000 });
await p.screenshot({ path: `${D}/serie-pro-10-partager.png` });
await p.click("[data-copier]");
await p.waitForSelector("[data-partage-mot]");
vrai((await p.textContent("[data-partage-mot]")).includes("/serie-pro/episode/") || (await p.textContent("[data-partage-mot]")).includes("Lien copié"), "🔗 le lien de l'épisode est copié");
await p.click(".haut .ret");
await p.waitForSelector('[data-episode="2"]:has-text("Partagé")', { timeout: 20_000 });
vrai(true, "la semaine montre « ✓ Partagé »");
await p.click(".haut .ret");
await p.click("nav.barre button:has-text('Ma série')");
await p.waitForSelector("[data-vignette='2']", { timeout: 20_000 });
vrai((await p.locator("[data-vignette]").count()) === 4 && (await p.textContent("[data-vignette='2']")).includes("Partagé"), "Ma série : les 4 vignettes de la semaine");
await p.screenshot({ path: `${D}/serie-pro-11-ma-serie.png` });
await p.click("nav.barre button:has-text('Compte')");
await p.click("[data-rappel-heure='18']");
await p.waitForSelector("[data-agenda]");
const agenda = p.waitForEvent("download", { timeout: 10_000 });
await p.click("[data-agenda]");
const ics = await (await agenda).path().then((x) => import("node:fs").then((fs) => fs.readFileSync(x, "utf8")));
vrai(ics.includes("RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR,SU") && /DTSTART:\d{8}T180000/.test(ics), "🔔 le rappel part dans l'agenda : lundi, mercredi, vendredi, dimanche à 18 h");
const deborde = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
vrai(!deborde, "rien ne déborde");
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
await b.close();
console.log("🎬 Ma série : tout est bon.");
