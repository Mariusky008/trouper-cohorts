// 🎬 CLIKME PRO — « MA SÉRIE », lot P1 (`docs/univers/clikme-pro.md` § 12) : la route puis l'écran, contre le faux Supabase
// (et ses faux moteurs d'image et de vidéo de Google : rien ne part, rien ne coûte).
//
// La route, chez Bergine : le jeton ; commencer (le patron, son Ange, son Démon, le client fidèle) ; le ton Familial qui
// éteint la vulgarité ; le selfie du patron (sans accord : refusé ; avec : son Mini-moi, et la consigne envoyée au
// moteur) ; la fabrique qui avance (l'Ange et le Démon à partir du Mini-moi du patron, puis deux rushes par personnage,
// assis avec la marge des ailes) ; un employé par lien (sans compte : sa fiche, son selfie, son accord) ; le 6e
// personnage refusé (5 compris) ; « Entrer dans ma série » ; l'employé qui sort de la série (son lien ne marche plus).
// Puis l'écran, chez Lou : la carte « Ma série » du comptoir, les six étapes de l'inscription jusqu'à « Ma troupe ».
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

// elle sort de la série
vrai((await invite(jeton, "sortir")).sorti === true, "Élodie sort de la série");
s = (await pro(B, "etat")).serie;
vrai(!s.personnages.some((p) => p.id === elodie), "elle n'est plus dans la troupe");
vrai((await invite(jeton, "etat")).statut === 404, "son lien ne marche plus");
vrai((await pro(B, "retirer", { id: role(s, "ange").id })).statut === 400, "l'Ange ne se retire pas");

// ─── l'écran ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const L = SITES.lou.slug;
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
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
const deborde = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
vrai(!deborde, "rien ne déborde");
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
await b.close();
console.log("🎬 Ma série : tout est bon.");
