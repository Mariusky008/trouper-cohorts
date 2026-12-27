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
import http from "node:http";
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
const OUVERTURE_ET_UNE_REPLIQUE = 4500;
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
vrai(role(s, "ange").fabrication === "a-fabriquer" && !(await ia()).some((x) => /^G?IMAGE /.test(x)), "sans le Mini-moi du patron, rien ne se fabrique");
const patron = role(s, "patron");
vrai((await pro(B, "selfie", { id: patron.id, selfie: SELFIE })).statut === 400, "un selfie sans accord est refusé");
let r = await pro(B, "selfie", { id: patron.id, selfie: SELFIE, accord: true });
vrai(r.statut === 200, `le selfie du patron passe (${r.error ?? ""})`);
s = r.serie;
vrai(Boolean(role(s, "patron").image) && role(s, "patron").fabrication === "en-cours" && role(s, "patron").accord?.par === "pro", "son Mini-moi est fait, son accord noté, ses rushes à venir");
let consignes = await ia();
vrai(consignes.some((x) => x.startsWith("IMAGE ") && x.includes("high") && x.includes("transparent") && x.includes("CARICATURE FIGURINE") && x.includes("Restaurant") && x.includes("invisible ledge")), "la recette de ClikMe (OpenAI, tête re-sculptée, fond transparent) : son métier, assis au bord");
vrai(!consignes.some((x) => x.startsWith("GIMAGE")), "plus aucun Mini-moi fait par l'autre moteur");
vrai(consignes.some((x) => x.startsWith("IMAGE ") && x.includes("ANGEL version")), "l'Ange part tout de suite, à partir de son Mini-moi");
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
vrai(consignes.some((x) => x.startsWith("IMAGE ") && x.includes("DEVIL version")) && consignes.some((x) => x.startsWith("IMAGE ") && x.includes("regular customer")), "le Démon et le client fidèle (inventé) faits à partir du patron");
vrai(consignes.filter((x) => x.startsWith("OMNI") && x.includes("360p") && x.includes("invisible green cube")).length === 10, "dix rushes de 3 s en 360p commandés");
vrai(s.coutMois > 1 && s.coutMois < 1.3, `le coût du mois est compté (${s.coutMois} $)`);

// ↻ un personnage « raté » (ses vidéos) se relance sans refaire son image (le propriétaire, 23 décembre 2026)
{
  const chemin = `${FAUX}/storage/v1/object/figurines-clients/serie-pro/${SITES.bergine.id}/serie.json`;
  const brut0 = await (await fetch(chemin)).json();
  const demon0 = brut0.personnages.find((x) => x.role === "demon");
  await fetch(chemin, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...brut0, personnages: brut0.personnages.map((x) => (x.id === demon0.id ? { ...x, fabrication: "rate", erreur: "Le moteur vidéo a échoué trois fois : 429 quota" } : x)) }) });
  const imagesAvant = (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
  const rr = await pro(B, "refaire", { id: demon0.id });
  vrai(rr.statut === 200 && role(rr.serie, "demon").fabrication === "en-cours" && role(rr.serie, "demon").image, "↻ le Démon raté repart : son image est gardée");
  s = await avancerJusqua(B, (x) => x.personnages.every((p) => p.fabrication === "pret"));
  vrai(role(s, "demon").rushes.calme && (await ia()).filter((x) => /^G?IMAGE /.test(x)).length === imagesAvant, "↻ seules ses vidéos sont refaites (aucune image repayée)");
}
// 🚫 Google refuse d'animer l'image (« guardrails… third-party ») : relancer dessine une nouvelle tête (24 décembre 2026)
{
  const chemin = `${FAUX}/storage/v1/object/figurines-clients/serie-pro/${SITES.bergine.id}/serie.json`;
  const brut0 = await (await fetch(chemin)).json();
  const ange0 = brut0.personnages.find((x) => x.role === "ange");
  const refus = "Le moteur vidéo a échoué trois fois : La vidéo a échoué : failed (Input blocked: You cannot generate a response to this prompt due to Google's guardrails related to third-party content)";
  await fetch(chemin, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...brut0, personnages: brut0.personnages.map((x) => (x.id === ange0.id ? { ...x, fabrication: "rate", erreur: refus } : x)) }) });
  const imagesAvant = (await ia()).filter((x) => /^G?IMAGE /.test(x)).length;
  const rr = await pro(B, "refaire", { id: ange0.id });
  vrai(rr.statut === 200 && role(rr.serie, "ange").fabrication === "a-fabriquer", "🚫 l'Ange refusé par Google : relancer lui refait une tête (pas la même image)");
  s = await avancerJusqua(B, (x) => x.personnages.every((p) => p.fabrication === "pret"));
  vrai(role(s, "ange").rushes.calme && (await ia()).filter((x) => /^G?IMAGE /.test(x)).length === imagesAvant + 1, "🚫 … une seule nouvelle image");
}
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
vrai(ecrite.includes("« Chez Bergine » (son métier : Restaurant)") && ecrite.includes("Vulgarité au plus 0/5") && ecrite.includes("N'invente AUCUN fait réel"), "la consigne : le commerce, le ton Familial, aucun fait inventé");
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
// 🎟️ refaire le spectacle : 2 Refaire gratuits par mois, puis des crédits achetés (5 pour 4,90 €, hors plafond)
const refaireSpectacle = async () => {
  const x = await pro(B, "spectacle");
  if (x.statut === 200) {
    await pro(B, "spectacle-suivre");
    await pro(B, "spectacle-suivre");
  }
  return x;
};
const moisRefaits = new Date().toISOString().slice(0, 7);
r = await refaireSpectacle();
vrai(r.statut === 200 && r.serie.refaits?.[moisRefaits] === 1 && r.semaine.spectacles === 2, "🎟️ 1er Refaire du spectacle : gratuit");
r = await refaireSpectacle();
vrai(r.statut === 200 && r.serie.refaits?.[moisRefaits] === 2, "🎟️ 2e Refaire : gratuit");
r = await refaireSpectacle();
vrai(r.statut === 402 && /crédits/.test(r.error ?? ""), "🎟️ 3e Refaire sans crédit : il faut des crédits");
r = await pro(B, "acheter-credits");
vrai(r.statut === 200 && r.url.includes("/serie-pro/paye?commande=") && !r.url.includes("jeton-test") && (await ia()).includes("STRIPE 588 serie-pro-credits"), "🎟️ 5 crédits : la page de paiement, 4,90 €");
vrai((await (await fetch(r.url)).text()).includes("5 crédits ajoutés"), "🎟️ au retour : 5 crédits ajoutés");
await fetch(r.url);
vrai((await pro(B, "etat")).serie.credits === 5, "🎟️ le retour noté deux fois ne compte qu'une fois");
const usageAvantCredit = (await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/serie-pro/${SITES.bergine.id}/serie.json`)).json()).usage?.[moisRefaits];
r = await refaireSpectacle();
const apresCredit = await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/serie-pro/${SITES.bergine.id}/serie.json`)).json();
vrai(r.statut === 200 && apresCredit.credits === 4 && apresCredit.usage?.[moisRefaits] === usageAvantCredit, "🎟️ 3e Refaire : un crédit pris, hors plafond");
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

// 📣 (P5) les annonces
const deposerVers = async (d, octets, type) => {
  const f = new FormData();
  f.append("", new Blob([octets], { type }), "x");
  return (await fetch(`${FAUX}/storage/v1/object/upload/sign/${d.seau}/${d.chemin}?token=${d.jeton}`, { method: "PUT", body: f })).ok;
};
s = (await pro(B, "etat")).serie;
const [pat, ang, dem] = [role(s, "patron").id, role(s, "ange").id, role(s, "demon").id];
r = await pro(B, "annonces");
vrai(r.statut === 200 && r.annonces.length === 0 && r.quotas.scene === 10 && r.quotas.animee === 1, "📣 pas encore d'annonce ; ce mois : 10 dans la scène, 1 animée");
vrai((await pro(B, "annonce-nouvelle", { texte: "", qui: [pat], ou: "bord" })).statut === 400, "📣 une annonce sans mots : refusée");
vrai((await pro(B, "annonce-nouvelle", { texte: "Fermé lundi", qui: [pat, ang, dem, "zzzzzzzz"], ou: "bord" })).statut === 200, "📣 un Mini-moi inconnu est ignoré");
vrai((await pro(B, "annonce-nouvelle", { texte: "Fermé lundi", qui: [], ou: "bord" })).statut === 400, "📣 il faut au moins un Mini-moi");
r = await pro(B, "annonce-nouvelle", { texte: "Nouveau : la galette maison arrive samedi", qui: [pat, dem], ou: "bord", voix: "ia" });
const an = r.annonce;
vrai(r.statut === 200 && an.id && an.photoUrl && an.repliques.length === 0, "📣 l'annonce au bord, sur la photo de la semaine");
r = await pro(B, "annonce-proposer", { id: an.id });
const consigneAnnonce = (await ia()).filter((x) => x.startsWith("GTEXTE")).pop();
vrai(r.annonce.propositions.length === 3 && consigneAnnonce.includes("« Nouveau : la galette maison arrive samedi »") && consigneAnnonce.includes("N'ajoute AUCUN fait"), "✨ trois dialogues, à partir de ses seuls mots");
r = await pro(B, "annonce-texte", { id: an.id, k: 1 });
vrai(r.annonce.repliques.length === 2 && r.annonce.repliques[0].texte.includes("version 2"), "✨ il choisit la deuxième");
const voixAvant = (await ia()).filter((x) => x.startsWith("GVOIX")).length;
r = await pro(B, "annonce-voix", { id: an.id });
vrai(r.annonce.repliques.every((x) => x.son) && (await ia()).filter((x) => x.startsWith("GVOIX")).length === voixAvant + 2, "🔊 leurs voix");
let d = await pro(B, "annonce-depot", { id: an.id, quoi: "video", type: "video/webm" });
vrai(d.statut === 200 && (await deposerVers(d, Buffer.alloc(20_000, 1), "video/webm")), "l'annonce montée part du téléphone");
r = await pro(B, "annonce-valider", { id: an.id, fichier: d.fichier });
vrai(r.statut === 200 && r.annonce.video && r.annonce.epinglee, "✓ gardée, épinglée 7 jours");
r = await pro(B, "annonce-lien", { id: an.id });
const pageAnnonce = await (await fetch(`${BASE}${r.lien}`)).text();
vrai(pageAnnonce.includes("data-episode-public") && pageAnnonce.includes("la galette maison"), "📤 la page publique de l'annonce");
vrai((await pro(B, "annonce-partage", { id: an.id, ou: "facebook" })).annonce.partage.ou.includes("facebook"), "📤 partagée sur Facebook, notée");
r = await pro(B, "ecrire", { n: 4 });
const ecritApres = (await ia()).filter((x) => x.startsWith("GTEXTE")).pop();
vrai(ecritApres.includes("DÉJÀ ANNONCÉ") && ecritApres.includes("la galette maison"), "🧠 la mémoire sait ce qui a été annoncé (pas une histoire)");
// dans la scène
r = await pro(B, "annonce-nouvelle", { texte: "Ouvert dimanche matin", qui: [pat, ang], ou: "scene", voix: "bulles", photo: PHOTO });
const sc = r.annonce;
await pro(B, "annonce-texte", { id: sc.id, lignes: [{ qui: pat, texte: "Ouvert dimanche matin !" }, { qui: ang, texte: "Enfin." }] });
r = await pro(B, "annonce-scene", { id: sc.id });
vrai(r.annonce.scene?.etat === "pret" && r.annonce.sceneUrl && r.quotas.scene === 9 && (await ia()).filter((x) => x.startsWith("GIMAGE")).pop().startsWith("GIMAGE gemini-3.1-flash-image"), "🖼️ dans la scène : une image (moteur rapide), 9 restantes ce mois");
// animée
r = await pro(B, "annonce-nouvelle", { texte: "Soirée dégustation vendredi", qui: [dem], ou: "animee", voix: "moi" });
const am = r.annonce;
vrai((await pro(B, "annonce-scene", { id: am.id })).statut === 400, "🎬 pas d'animée avant le texte");
r = await pro(B, "annonce-texte", { id: am.id, lignes: [{ qui: dem, texte: "Vendredi, on goûte tout." }] });
d = await pro(B, "annonce-depot", { id: am.id, quoi: "voix", i: 0, type: "audio/webm" });
vrai(d.statut === 200 && (await deposerVers(d, Buffer.alloc(3000, 2), "audio/webm")), "🎙️ sa voix part du téléphone");
r = await pro(B, "annonce-ma-voix", { id: am.id, i: 0, fichier: d.fichier });
vrai(r.annonce.repliques[0].son, "🎙️ sa voix dit la réplique");
r = await pro(B, "annonce-scene", { id: am.id });
vrai(r.annonce.animee?.etat === "commande" && r.quotas.animee === 0 && (await ia()).filter((x) => x.startsWith("OMNI")).pop().includes("720p"), "🎬 l'animée se tourne (720p), la seule du mois");
vrai((await pro(B, "annonce-nouvelle", { texte: "Encore une", qui: [dem], ou: "animee" })).statut === 429, "🎬 une 2e animée ce mois : refusée");
await pro(B, "annonce-suivre", { id: am.id });
r = await pro(B, "annonce-suivre", { id: am.id });
vrai(r.annonce.animee?.etat === "pret" && r.annonce.animeeUrl, "🎬 l'animée est prête");
// ⚡ l'annonce express : au bord, ses répliques déjà écrites, sa pastille, épinglée jusqu'à minuit
vrai((await pro(B, "annonce-nouvelle", { texte: "Fermé demain", qui: [pat], ou: "scene", express: true, lignes: [{ qui: pat, texte: "Fermé demain" }] })).statut === 400, "⚡ l'express se dit au bord seulement");
const iaAvantExpress = (await ia()).length;
r = await pro(B, "annonce-nouvelle", {
  texte: "Il me reste une place aujourd'hui à 15 h.",
  qui: [pat, dem],
  ou: "bord",
  voix: "bulles",
  express: true,
  etiquette: "1 place · 15 h",
  lignes: [{ qui: pat, texte: "Il me reste une place aujourd'hui à 15 h." }, { qui: dem, texte: "Moi je dis : fonce." }, { qui: "zzzzzzzz", texte: "intrus" }],
});
const ex = r.annonce;
vrai(r.statut === 200 && ex.express && ex.etiquette === "1 place · 15 h" && ex.repliques.length === 2 && ex.repliques[0].qui === pat && ex.repliques[1].texte === "Moi je dis : fonce.", "⚡ l'express : ses deux répliques et sa pastille, tout de suite");
vrai((await ia()).length === iaAvantExpress, "⚡ l'express n'appelle aucune IA");
d = await pro(B, "annonce-depot", { id: ex.id, quoi: "video", type: "video/webm" });
await deposerVers(d, Buffer.alloc(20_000, 1), "video/webm");
r = await pro(B, "annonce-valider", { id: ex.id, fichier: d.fichier });
const minuit = new Date(r.annonce.epingleeJusqua).getTime() - Date.now();
vrai(r.annonce.epinglee && minuit > 0 && minuit <= 86_400_000, "⚡ gardée, épinglée jusqu'à minuit (pas 7 jours)");
await pro(B, "annonce-effacer", { id: ex.id });
r = await pro(B, "annonce-effacer", { id: sc.id });
vrai(!r.annonces.some((x) => x.id === sc.id) && r.annonces.length === 3, "🗑️ une annonce effacée");

// elle sort de la série
vrai((await invite(jeton, "sortir")).sorti === true, "Élodie sort de la série");
s = (await pro(B, "etat")).serie;
vrai(!s.personnages.some((p) => p.id === elodie), "elle n'est plus dans la troupe");
vrai((await invite(jeton, "etat")).statut === 404, "son lien ne marche plus");
vrai((await pro(B, "retirer", { id: role(s, "ange").id })).statut === 400, "l'Ange ne se retire pas");

// 💳 (P6) un personnage de plus : 9,90 € une fois
r = await pro(B, "ajouter", { role: "client", nom: "Madame Rose", reel: false });
vrai(r.statut === 200, "le 5e personnage compris");
vrai((await pro(B, "ajouter", { role: "employe", nom: "Fabiano", reel: false })).statut === 402, "💳 au-delà de 5 : il faut payer");
vrai((await pro(B, "acheter", { role: "employe", nom: "", reel: false })).statut === 400, "💳 sans prénom : non");
r = await pro(B, "acheter", { role: "employe", nom: "Fabiano", metier: "Apprenti", reel: false });
vrai(r.statut === 200 && r.url.includes("/serie-pro/paye?commande=") && !r.url.includes("jeton-test") && (await ia()).includes("STRIPE 1188 serie-pro-personnage"), "💳 la page de paiement : 9,90 €, et son lien privé ne part pas chez Stripe");
const retourPaye = await (await fetch(r.url)).text();
vrai(retourPaye.includes("Fabiano entre dans ta série"), "💳 au retour : payé, vérifié chez Stripe");
await fetch(r.url);
s = (await pro(B, "etat")).serie;
const fab = s.personnages.filter((x) => x.nom === "Fabiano");
vrai(fab.length === 1 && fab[0].compris === false && fab[0].commande && !("paiement" in fab[0]), "💳 Fabiano entre dans la troupe une seule fois, payé (hors des 5 compris)");
vrai((await (await fetch(r.url.replace(/session=[^&]+/, "session=cs_faux_inconnu123"))).text()).includes("Paiement pas trouvé"), "💳 une session inconnue : rien");
await avancerJusqua(B, (x) => x.personnages.every((y) => y.fabrication === "pret" || y.fabrication === "attend-selfie"));
await pro(B, "ecrire", { n: 4 });
vrai((await ia()).filter((x) => x.startsWith("GTEXTE")).pop().match(/Fabiano[^\n]*NOUVEAU DANS LA SÉRIE/), "💳 la semaine écrit son arrivée");
// 🪪 la fiche d'identité de Fabiano : marquée sur l'épisode validé où il parle d'abord, et seulement là
{
  const semB = (await pro(B, "semaine")).semaine;
  const cheminSem = `${FAUX}/storage/v1/object/figurines-clients/serie-pro/${SITES.bergine.id}/semaines/${semB.id}/semaine.json`;
  const semBrute = await (await fetch(cheminSem)).json();
  semBrute.episodes = semBrute.episodes.map((e) => (e.n === 3 || e.n === 4 ? { ...e, repliques: e.repliques.map((x, i) => (i === 0 ? { ...x, qui: fab[0].id } : x)) } : e));
  await fetch(cheminSem, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(semBrute) });
  for (const n of [4, 3]) {
    const d = await pro(B, "depot", { n, type: "video/webm" });
    await deposerVers(d, Buffer.alloc(20_000, 1), "video/webm");
    r = await pro(B, "valider-episode", { n, fichier: d.fichier });
  }
  const fabEnsuite = r.serie.personnages.find((x) => x.id === fab[0].id);
  vrai(fabEnsuite?.presente === `${semB.id}#3`, `🪪 la fiche de Fabiano passe dans l'épisode 3, où il parle d'abord (pas le 4) (${fabEnsuite?.presente})`);
  vrai(!r.serie.personnages.some((x) => x.id !== fab[0].id && x.presente), "🪪 la troupe du lancement n'a pas de fiche");
}

// 🧮 (P7) les compteurs et le plafond du mois
const cheminSerie = `${FAUX}/storage/v1/object/figurines-clients/serie-pro/${SITES.bergine.id}/serie.json`;
const brut = await (await fetch(cheminSerie)).json();
const moisCourant = new Date().toISOString().slice(0, 7);
vrai(brut.usage?.[moisCourant] > 0.69 && brut.couts[moisCourant] > brut.usage[moisCourant] + 0.3, "🧮 tout est compté ; l'usage (comparé au plafond) laisse la fabrication de la troupe de côté");
await fetch(cheminSerie, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...brut, usage: { [moisCourant]: 5.69 } }) });
vrai(Math.abs((await pro(B, "etat")).serie.credit - 5.69 / 5.7) < 0.01, "🧮 le crédit du mois : presque tout pris");
r = await pro(B, "annonce-nouvelle", { texte: "Fermé pour inventaire", qui: [pat], ou: "scene", voix: "ia" });
await pro(B, "annonce-texte", { id: r.annonce.id, lignes: [{ qui: pat, texte: "Fermé pour inventaire." }] });
const imagesAvant = (await ia()).filter((x) => x.startsWith("GIMAGE")).length;
const auPlafond = await pro(B, "annonce-scene", { id: r.annonce.id });
vrai(auPlafond.statut === 402 && auPlafond.error.includes("crédit") && (await ia()).filter((x) => x.startsWith("GIMAGE")).length === imagesAvant, "🧮 au plafond : plus de scène payante (rien ne part)");
vrai((await pro(B, "annonce-voix", { id: r.annonce.id })).annonce.repliques[0].son, "🧮 au plafond : les voix restent libres");

const L = SITES.lou.slug;
// ─── 🔑 retrouver son lien privé (24 décembre 2026) : il ne part qu'à l'adresse que le pro a enregistrée ───────────────────
{
  const courriels = async (a) => (await (await fetch(`${F.replace("/rest/v1", "")}/__courriels`)).json()).filter((m) => [m.to].flat().includes(a) && m.subject === "Votre lien privé ClikMe Pro");
  const perdu = async (email) => {
    const r = await fetch(`${BASE}/api/serie-pro/lien-perdu`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    return { statut: r.status, ...(await r.json().catch(() => ({}))) };
  };
  const inconnu = await perdu("personne@inconnu.fr");
  vrai(inconnu.statut === 200 && (await courriels("personne@inconnu.fr")).length === 0, "🔑 une adresse qu'aucun pro n'a enregistrée : même réponse, et rien ne part");
  vrai((await pro(L, "email", { email: "lou@atelier.fr" }, "mauvais")).statut === 403, "🔑 enregistrer l'adresse demande le lien privé");
  vrai((await pro(L, "email", { email: "pas-une-adresse" })).statut === 400, "🔑 une adresse incomplète est refusée");
  const garde = await pro(L, "email", { email: "Lou@Atelier.fr " });
  vrai(garde.statut === 200 && garde.email === "lou@atelier.fr" && (await pro(L, "email")).email === "lou@atelier.fr", "🔑 Compte : l'adresse est gardée (en minuscules)");
  vrai((await perdu("lou@atelier.fr")).statut === 200, "🔑 « M'envoyer mon lien » répond");
  const m = await courriels("lou@atelier.fr");
  vrai(m.length === 1 && m[0].html.includes("/p/jeton-test") && m[0].text.includes("/p/jeton-test"), "🔑 le lien privé part à cette adresse, et seulement là");
  await perdu("lou@atelier.fr");
  await perdu("lou@atelier.fr");
  await perdu("lou@atelier.fr");
  vrai((await courriels("lou@atelier.fr")).length === 3, "🔑 trois envois par heure au plus");
}

// ─── l'écran ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const b = await lancer();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, acceptDownloads: true });
const p = await ctx.newPage();
/** 🖥️ la même page sur ordinateur (1440 × 900), puis retour au téléphone. */
const ordi = async (n) => { await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(500); await p.screenshot({ path: `${D}/ordi-${n}.png` }); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300); };
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (m) => m.type() === "error" && !/Failed to load resource|favicon|404/.test(m.text()) && erreurs.push(m.text()));
await p.goto(`${BASE}/autour-de-moi/assistante?site=${L}&k=jeton-test`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-ma-serie]", { timeout: 20_000 });
vrai(true, "la carte « Ma série » au comptoir");
await p.click("[data-ma-serie]");
await p.waitForSelector("text=Ton entreprise devient", { timeout: 20_000 });
vrai((await p.inputValue('input[aria-label="Ton entreprise"]')) === "L'Atelier de Lou", "le nom du commerce est déjà là");
await p.click("button:has-text('Coiffure')");
await p.screenshot({ path: `${D}/serie-pro-1-commerce.png` });
await ordi("serie-pro-1-commerce");
await p.click("button:has-text('Continuer')");
await p.waitForSelector("text=Le ton de ta série");
await p.click("button:has-text('Irrévérencieux')");
await p.click("button:has-text('Continuer')");
await p.waitForSelector("text=5 personnages compris");
await p.screenshot({ path: `${D}/serie-pro-2-troupe.png` });
await ordi("serie-pro-2-troupe");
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
vrai((await p.locator("[data-ecouter]").count()) === 6, "▶ les voix d'homme s'écoutent (premier onglet)");
await p.click("[data-voix-genre=femme]");
vrai((await p.locator("[data-ecouter]").count()) === 6, "▶ l'onglet des voix de femme (6)");
await p.click("[data-voix-genre=homme]");
const pctAvant = Number(await p.getAttribute("[data-fiche-complete]", "data-fiche-complete"));
for (let i = 0; i < 6 && Number(await p.getAttribute("[data-fiche-complete]", "data-fiche-complete")) < 100; i++) {
  const libre = p.locator(".badge:not(.on)").first();
  if (!(await libre.count())) break;
  await libre.click();
}
vrai(pctAvant >= 50 && (await p.getAttribute("[data-fiche-complete]", "data-fiche-complete")) === "100", `🎮 la fiche se remplit jusqu'à 100 % (${pctAvant} % avant les badges)`);
const voixOk = await Promise.all(["Fenrir", "Charon", "Achird", "Algenib", "Aoede", "Puck", "Kore", "Orus", "Leda", "Gacrux", "Sulafat", "Pulcherrima"].map(async (v) => (await fetch(`${BASE}/serie-pro/voix/${v}.mp3`)).headers.get("content-type")?.includes("audio")));
vrai(voixOk.every(Boolean), "▶ les 12 extraits sont là");
await p.screenshot({ path: `${D}/serie-pro-4-fiche.png` });
await ordi("serie-pro-4-fiche");
await p.click("[data-valider]");
await p.waitForSelector("text=Ton Ange et ton Démon");
await p.click(".bas .btn");
await p.waitForSelector("text=Ta troupe s’installe");
vrai((await p.locator(".corps [data-scene] .nuage-place").count()) >= 4, "☁️ 6/6 : chacun a sa place sur un nuage");
await avancerJusqua(L, (x) => x.personnages.every((y) => y.fabrication === "pret"));
await p.waitForSelector("[data-voir-troupe]:not([disabled])", { timeout: 30_000 });
await p.screenshot({ path: `${D}/serie-pro-5-fabrique.png` });
await ordi("serie-pro-5-fabrique");
await p.click("[data-voir-troupe]");
await p.waitForSelector("nav.barre");
vrai((await p.locator("text=Ta troupe est prête").count()) === 0, "🎭 le lever de rideau entre directement dans la série (plus d'écran « Ta troupe est prête »)");
await p.screenshot({ path: `${D}/serie-pro-6-accueil.png` });
vrai((await p.locator(".corps [data-scene] .nuage-place .qui").count()) === 4 && (await p.locator(".corps [data-ajouter-nuage]").count()) === 1, "☁️ l'accueil : la troupe assise sur les nuages, et un nuage « ＋ Ajouter »");
vrai(await p.evaluate(() => { const b = document.querySelector(".corps [data-ajouter-nuage]"); const r = b.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b === x || b.contains(x); }), "☁️ … rien ne cache le nuage « ＋ Ajouter »");
// 🖥️ sur ordinateur (comme « Moi » des particuliers) : le ciel et la troupe en grand à gauche, le reste à droite
await p.setViewportSize({ width: 1440, height: 900 });
await p.waitForTimeout(600);
vrai(await p.evaluate(() => { const g = document.querySelector(".decor-gauche"); const c = document.querySelector(".corps"); if (!g || !c) return false; const rg = g.getBoundingClientRect(), rc = c.getBoundingClientRect(); return rg.width > 600 && rg.height >= 880 && rc.left >= rg.right - 1 && g.querySelectorAll(".qui").length === 4 && getComputedStyle(c.querySelector("[data-scene]")).display === "none"; }), "🖥️ sur ordinateur : la troupe en grand à gauche, le reste à droite");
await p.screenshot({ path: "/tmp/captures/serie-pro-6-accueil-ordinateur.png" });
await p.setViewportSize({ width: 390, height: 844 });
await p.waitForTimeout(400);
await p.locator(".corps [data-ajouter-nuage]").dispatchEvent("click");
await p.waitForSelector("text=Ajouter un personnage");
await p.click(".haut .ret");
await p.waitForSelector("nav.barre");
await p.click("[data-onglet-serie]");
await p.click("[data-onglet-troupe]");
await p.waitForSelector(".perso");
vrai((await p.locator(".perso:not(.ajout)").count()) === 4, "Ma troupe : Lou, son Ange, son Démon, le client fidèle");
{
  // ☁️ (maquette du 24 décembre 2026) : on touche le Démon sur son nuage, sa fiche s'ouvre dessous
  const demon = (await pro(L, "etat")).serie.personnages.find((x) => x.role === "demon");
  await p.locator(`.onglet-ciel [data-nuage-de="${demon.id}"]`).dispatchEvent("click");
  await p.waitForSelector(`[data-fiche-troupe="${demon.id}"]`);
  vrai((await p.locator(".fiche-troupe .jauge-ligne").count()) === 4 && (await p.isVisible("[data-modifier-fiche]")), "☁️ Ma troupe : toucher le Démon sur son nuage ouvre sa fiche (jauges, voix, « Modifier sa fiche »)");
}
await p.screenshot({ path: `${D}/serie-pro-6-ma-troupe.png` });
await ordi("serie-pro-6-ma-troupe");
// la semaine, à l'écran
await p.click("[data-creer]");
await p.waitForSelector("[data-feuille-creer]");
vrai((await p.locator(".carte-creer").count()) === 6 && (await p.locator(".carte-creer").first().getAttribute("data-creer-express")) !== null && (await p.isVisible(".onglet-ciel [data-parole]")), "☁️ Créer : six grandes cartes (⏰ les heures libres comprises), l’express en tête, et un Mini-moi qui parle dans le ciel");
await p.screenshot({ path: `${D}/serie-pro-6b-creer.png` });
await ordi("serie-pro-6b-creer");
await p.click("[data-creer-semaine]");
await p.setInputFiles("[data-photo-semaine]", { name: "photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from(PHOTO.split(",")[1], "base64") });
await p.waitForSelector('[data-episode="1"]', { timeout: 60_000 });
vrai((await p.locator("[data-episode]").count()) === 4, "à l'écran : les quatre épisodes de la semaine");
await p.screenshot({ path: `${D}/serie-pro-7-semaine.png` });
await ordi("serie-pro-7-semaine");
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
await ordi("serie-pro-11-ma-serie");
await p.click("nav.barre button:has-text('Compte')");
await p.waitForSelector(".compte-ciel [data-scene]");
vrai((await p.textContent("[data-email-lien]")).includes("lou@atelier.fr"), "🔑 Compte : « Lien perdu ? Il part à lou@atelier.fr »");
vrai((await p.locator(".compte-ciel [data-scene] .nuage-place").count()) === 1, "☁️ Compte : le patron seul sur son nuage");
await ordi("serie-pro-6c-compte");
vrai((await p.getAttribute("[data-credits]", "data-gratuits")) === "2" && (await p.textContent("[data-acheter-credits]")).includes("4,90"), "🎟️ Compte : 2 Refaire gratuits ce mois-ci, « Prendre 5 crédits · 4,90 € »");
await p.click("[data-rappel-heure='18']");
await p.waitForSelector("[data-agenda]");
const agenda = p.waitForEvent("download", { timeout: 10_000 });
await p.click("[data-agenda]");
const ics = await (await agenda).path().then((x) => import("node:fs").then((fs) => fs.readFileSync(x, "utf8")));
vrai(await p.isVisible("[data-credit]"), "🧮 Compte : le crédit d'IA du mois");
vrai(ics.includes("RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR,SU") && /DTSTART:\d{8}T180000/.test(ics), "🔔 le rappel part dans l'agenda : lundi, mercredi, vendredi, dimanche à 18 h");
const deborde = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
// ⚡ l'annonce express, à l'écran : la carte en tête de Créer, une place à 16 h, son Mini-moi le dit
await p.click("[data-creer]");
await p.click("[data-creer-express]");
await p.waitForSelector("[data-express]");
await p.click("[data-heure-express='16']");
vrai((await p.inputValue("[data-texte-express]")).includes("à 16 h"), "⚡ la phrase se remplit avec l'heure touchée");
await p.click("[data-demon-express]");
await p.waitForSelector("[data-ligne-demon]");
await p.click("[data-voix-express='bulles']");
await p.screenshot({ path: `${D}/serie-pro-12-express.png` });
await ordi("serie-pro-12-express");
await p.click("[data-dire-express]");
await p.waitForSelector("[data-monter-annonce]", { timeout: 20_000 });
await p.click("[data-monter-annonce]");
await p.waitForSelector("[data-garder-annonce]", { timeout: 40_000 });
await p.click("[data-garder-annonce]");
await p.waitForSelector("[data-annonce-video]", { timeout: 30_000 });
vrai((await p.textContent("[data-epingler]")).includes("minuit") && (await p.isVisible("[data-partager]")), "⚡ l'annonce express montée, épinglée jusqu'à minuit, prête à partager");
await p.click(".haut .ret");
await p.waitForSelector("[data-nouvelle-express]");
await p.click(".haut .ret");
// 📣 (P5) une annonce, à l'écran
await p.click("[data-creer]");
await p.click("[data-creer-annonce]");
await p.waitForSelector("[data-texte-annonce]");
await p.fill("[data-texte-annonce]", "Nouveau : les mèches couleur arrivent");
await p.click("[data-qui='demon']");
await p.click("[data-voix-annonce='ia']");
await p.screenshot({ path: `${D}/serie-pro-12-annonce.png` });
await ordi("serie-pro-12-annonce");
await p.click("[data-continuer-annonce]");
await p.waitForSelector("[data-proposer]", { timeout: 20_000 });
await p.click("[data-proposer]");
await p.waitForSelector("[data-proposition='0']", { timeout: 20_000 });
await p.screenshot({ path: `${D}/serie-pro-13-propositions.png` });
await p.click("[data-proposition='0']");
await p.click("[data-monter-annonce]");
await p.waitForTimeout(2500);
await p.screenshot({ path: `${D}/serie-pro-14-annonce-montee.png` });
await p.waitForSelector("[data-garder-annonce]", { timeout: 40_000 });
await p.click("[data-garder-annonce]");
await p.waitForSelector("[data-annonce-video]", { timeout: 30_000 });
vrai(await p.isVisible("[data-partager]"), "📣 l'annonce montée, gardée, prête à partager");
await p.click(".haut .ret");
await p.waitForSelector("[data-nouvelle-annonce]");
await p.click(".haut .ret");
await p.click("nav.barre button:has-text('Ma série')");
await p.waitForSelector("[data-epinglee]", { timeout: 20_000 });
vrai(true, "📌 l'annonce épinglée dans Ma série");
await p.screenshot({ path: `${D}/serie-pro-15-epinglee.png` });
// 💳 (P6) à l'écran : le 6e personnage se paie, puis il est dans la troupe
await p.click("[data-onglet-troupe]");
await p.click(".perso.ajout");
await p.fill("[data-nom]", "Nina");
await p.click("[data-mode='invente']");
await p.click("[data-ajouter-ok]");
await p.waitForSelector(".perso:has-text('Nina')", { timeout: 20_000 });
await p.click(".perso.ajout");
await p.fill("[data-nom]", "Hugo");
await p.click("[data-mode='invente']");
await p.waitForSelector("[data-payant]");
vrai((await p.textContent("[data-ajouter-ok]")).includes("9,90"), "💳 au-delà des 5 compris : « Payer 9,90 € »");
await p.screenshot({ path: `${D}/serie-pro-16-payer.png` });
await p.click("[data-ajouter-ok]");
await p.waitForSelector("[data-paye='ok']", { timeout: 20_000 });
await p.screenshot({ path: `${D}/serie-pro-17-paye.png` });
await p.waitForSelector(".perso:has-text('Hugo')", { timeout: 20_000 });
vrai(true, "💳 payé, le téléphone revient dans Ma série : Hugo est dans la troupe");
// 🪪 Hugo parle dans l'épisode 3 de la semaine : sa fiche d'identité passe juste avant sa réplique
{
  const etatLou = await pro(L, "semaine");
  const hugo = etatLou.serie.personnages.find((x) => x.nom === "Hugo");
  const cheminSemL = `${FAUX}/storage/v1/object/figurines-clients/serie-pro/${SITES.lou.id}/semaines/${etatLou.semaine.id}/semaine.json`;
  const semL = await (await fetch(cheminSemL)).json();
  semL.episodes = semL.episodes.map((e) => (e.n === 3 ? { ...e, repliques: e.repliques.map((x, i) => (i === 1 ? { ...x, qui: hugo.id } : x)) } : e));
  await fetch(cheminSemL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(semL) });
  await p.click("[data-creer]");
  await p.click("[data-creer-semaine]");
  await p.waitForSelector('[data-episode="3"]', { timeout: 30_000 });
  await p.click('[data-episode="3"]');
  await p.click("[data-monter]");
  await p.waitForSelector("[data-montage][data-fiches='1']", { timeout: 30_000 });
  vrai(true, "🪪 l'épisode 3 présente Hugo, le nouveau venu");
  for (const k of ["a", "b", "c", "d"]) {
    await p.waitForTimeout(OUVERTURE_ET_UNE_REPLIQUE / 3);
    await p.screenshot({ path: `${D}/serie-pro-18${k}-fiche.png` });
  }
  await p.waitForSelector("[data-valider-episode]", { timeout: 40_000 });
}
vrai(!deborde, "rien ne déborde");
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
await b.close();

// 🌐 pro.clikme.fr : la racine sert la page d'arrivée des pros (/commerce), /<code> le lien privé du pro, les pages de l'appli passent telles quelles.
const surPro = (chemin) =>
  new Promise((ok, ko) => {
    const u = new URL(chemin, BASE);
    const req = http.request({ host: u.hostname, port: u.port, path: u.pathname, headers: { host: "pro.clikme.fr" } }, (res) => {
      let t = "";
      res.on("data", (c) => (t += c));
      res.on("end", () => ok({ statut: res.statusCode, t }));
    });
    req.on("error", ko);
    req.end();
  });
const racinePro = await surPro("/");
vrai(racinePro.statut === 200 && racinePro.t.includes("Votre activité devient une série"), "🌐 pro.clikme.fr ouvre la page d'arrivée des pros");
const codePro = await surPro("/Zz9_inconnu1");
vrai(codePro.t.includes("Lien introuvable"), "🌐 pro.clikme.fr/<code> passe par le lien privé du pro");
const pagePro = await surPro("/inscription");
vrai(pagePro.statut === 200 && pagePro.t.includes("ins-choix"), "🌐 pro.clikme.fr/inscription reste l'inscription");

// 🚪 « Créer ma série » (21 déc.) : la route, puis l'écran — trois questions, et directement le selfie
const CR = `${BASE}/api/serie-pro/creer`;
const creer = async (corps) => {
  const r = await fetch(CR, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
vrai((await creer({ nom: "Chez Max", metier: "Garage" })).statut === 400, "🚪 sans la ville : refusé");
r = await creer({ nom: "chez max", metier: "Garage", ville: "Pau" });
vrai(r.statut === 201 && r.slug && /^[A-Za-z0-9_-]{12}$/.test(r.token), "🚪 la série est créée, avec un lien privé de 12 caractères");
s = (await pro(r.slug, "etat", {}, r.token)).serie;
vrai(s.commerce.nom === "Chez Max" && s.commerce.metier === "Garage" && role(s, "patron").fabrication === "attend-selfie", "🚪 son commerce, son métier, sa troupe de départ ; le patron attend son selfie");
vrai(!(await ia()).some((x) => x.includes("Chez Max")), "🚪 rien de payant à la création");
const lienMax = await fetch(`${BASE}/p/${r.token}`, { redirect: "manual" });
vrai((lienMax.headers.get("location") ?? "").includes("/autour-de-moi/assistante/serie?site="), "🚪 son lien privé ouvre Ma série (pas le comptoir)");
{
  const b2 = await lancer();
  const c2 = await b2.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const q = await c2.newPage();
  const err2 = [];
  q.on("pageerror", (x) => err2.push(String(x)));
  await q.goto(`${BASE}/commerce`, { waitUntil: "networkidle" });
  await q.screenshot({ path: `${D}/serie-pro-30-arrivee.png`, fullPage: true });
  vrai(await q.isVisible("video"), "🚪 la page d'arrivée : l'épisode de Kilian");
  vrai(!(await q.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), "🚪 la page d'arrivée ne déborde pas");
  vrai((await q.locator("[data-dispute]").count()) === 6 && (await q.locator("[data-jour]").count()) === 4, "🚪 la dispute dans six métiers, les quatre épisodes de la semaine");
  vrai((await q.textContent("[data-prix]")).includes("29,90 €"), "🚪 le prix, puisque l'abonnement est ouvert");
  await q.click("[data-dispute='coiffeur']");
  await q.waitForFunction(() => document.querySelector("[data-bulle]")?.textContent.includes("juste les pointes"));
  vrai(true, "🚪 toucher un métier : l'Ange et le Démon s'en mêlent");
  await q.evaluate(() => window.scrollTo(0, 0));
  await q.click("[data-deja]");
  vrai(await q.isVisible("[data-deja-aide]"), "🚪 « J'ai déjà ma série » sans lien gardé : où le retrouver");
  await q.click("[data-creer]");
  await q.waitForSelector("[data-entrer]");
  vrai(await q.isDisabled("[data-entrer]"), "🚪 pas d'entrée sans les trois réponses");
  await q.fill("#ap-nom", "Fleurs de Nina");
  await q.click("[data-metier='Boutique']");
  await q.fill("#ap-ville", "Dax");
  await q.screenshot({ path: `${D}/serie-pro-31-creer.png` });
  await q.click("[data-entrer]");
  await q.waitForSelector("text=Ton selfie", { timeout: 20_000 });
  vrai(!q.url().includes("depart="), "🚪 directement au selfie du patron");
  await q.screenshot({ path: `${D}/serie-pro-32-selfie.png` });
  await q.goto(`${BASE}/commerce`, { waitUntil: "networkidle" });
  await q.click("[data-deja]");
  await q.waitForURL(/assistante\/serie\?site=fleurs-de-nina/, { timeout: 20_000 });
  vrai(true, "🚪 « J'ai déjà ma série » rouvre la sienne sur ce téléphone");
  vrai(!err2.length, `🚪 aucune erreur (${err2.join(" | ")})`);
  await b2.close();
}

// ⭐🏘️ les invités de l'épisode spectacle (21 déc.) : un client guest (sans compte) et un voisin (Chez Bergine, à Dax)
{
  r = await creer({ nom: "Le Fournil", metier: "Boulangerie", ville: "Dax" });
  const M = r.slug;
  const TM = r.token;
  const fo = (action, plus = {}) => pro(M, action, plus, TM);
  s = (await fo("etat")).serie;
  await fo("selfie", { id: role(s, "patron").id, selfie: SELFIE, accord: true });
  for (let i = 0; i < 40 && !(s = (await fo("avancer")).serie).personnages.every((p) => p.fabrication === "pret"); i++);
  vrai((await fo("lancer")).serie.lancee, "⭐ Le Fournil : sa série est lancée");
  await fo("photo", { photo: PHOTO });
  await fo("ecrire");
  // ⭐ le client guest
  r = await fo("invite-client", { prenom: "Aurélia", role: "A tout vu" });
  const lienGuest = r.lien;
  vrai(r.statut === 200 && /^\/serie-pro\/guest\/[A-Za-z0-9_-]{24,}$/.test(lienGuest) && r.semaine.invites[0].etat === "invite", "⭐ le client guest : son lien");
  vrai((await fo("invite-client", { prenom: "Paul", role: "A tout vu" })).statut === 400, "⭐ un seul client guest par semaine");
  const jg = lienGuest.split("/").pop();
  const guest = async (action, plus = {}) => {
    const x = await fetch(`${BASE}/api/serie-pro/guest`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton: jg, action, ...plus }) });
    return { statut: x.status, ...(await x.json().catch(() => ({}))) };
  };
  vrai((await guest("etat")).guest?.prenom === "Aurélia" && (await guest("etat")).guest.commerce === "Le Fournil", "⭐ son lien : qui l'invite, son rôle");
  vrai((await guest("selfie", { selfie: SELFIE })).statut === 400, "⭐ pas de selfie sans son accord");
  r = await guest("selfie", { selfie: SELFIE, accord: true });
  vrai(r.statut === 200 && r.guest.etat === "pret" && r.guest.image, "⭐ son selfie : son Mini-moi est prêt");
  vrai((await ia()).some((x) => x.startsWith("IMAGE ") && x.includes("CARICATURE FIGURINE") && x.includes("everyday clothes")), "⭐ son Mini-moi, avec la recette de ClikMe, dans ses habits");
  // 🏘️ le voisin
  r = await fo("voisins");
  vrai(r.voisins?.some((v) => v.slug === SITES.bergine.slug) && !r.voisins.some((v) => v.slug === M), "🏘️ les commerces de sa ville qui ont leur série");
  r = await fo("invite-voisin", { voisin: SITES.bergine.slug, sujet: "La plus belle vitrine" });
  vrai(r.statut === 200 && r.semaine.invites.some((i) => i.sorte === "voisin" && i.etat === "invite"), "🏘️ la demande part chez Bergine");
  r = await pro(B, "demandes");
  const dem = r.demandes?.[0];
  vrai(dem?.de.nom === "Le Fournil" && dem.etat === "attente" && dem.sujet === "La plus belle vitrine", "🏘️ Bergine reçoit la demande dans sa série");
  r = await pro(B, "demande-repondre", { id: dem.id, oui: true });
  vrai(r.statut === 200 && r.demandes[0].etat === "accepte", "🏘️ Bergine dit oui");
  r = await fo("ecrire", { n: 1 });
  const e1i = r.semaine.episodes[0];
  const idsInvites = r.semaine.invites.flatMap((i) => i.persos.map((p) => p.id));
  vrai(r.statut === 200 && idsInvites.length === 3 && idsInvites.every((id) => e1i.repliques.some((x) => x.qui === id)) && r.semaine.episodes.slice(1).every((e) => e.repliques.every((x) => !idsInvites.includes(x.qui))), "⭐🏘️ l'épisode 1 réécrit : Aurélia, le patron et le Démon de Bergine y jouent, et seulement là");
  const ecritInv = (await ia()).filter((x) => x.startsWith("GTEXTE")).pop();
  vrai(ecritInv.includes("LES INVITÉS DE L'ÉPISODE 1") && ecritInv.includes("« A tout vu »") && ecritInv.includes("« La plus belle vitrine »") && ecritInv.includes("JAMAIS un mot contre son commerce"), "⭐🏘️ la consigne : leur rôle, le sujet de quartier, jamais contre son commerce");
  r = await fo("spectacle");
  vrai(r.statut === 400 && /relit encore/.test(r.error ?? ""), "🏘️ pas de tournage tant que Bergine n'a pas relu");
  r = await pro(B, "demandes");
  const aRelire = r.demandes[0].repliques.find((x) => x.sien);
  vrai(r.demandes[0].ecrit && !r.demandes[0].relu && aRelire, "🏘️ Bergine voit ses répliques à relire");
  r = await pro(B, "demande-relire", { id: dem.id, lignes: [{ i: aRelire.i, texte: "Ma vitrine brille plus que ton four, voisin !" }] });
  vrai(r.statut === 200 && r.demandes[0].relu, "🏘️ Bergine change une réplique et dit « Ça me va »");
  // 🖥️ à l'écran : chez Le Fournil, l'épisode 1 et ses invités ; chez Bergine, la demande
  {
    const b3 = await lancer();
    const q = await (await b3.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
    const err3 = [];
    q.on("pageerror", (x) => err3.push(String(x)));
    await q.goto(`${BASE}/autour-de-moi/assistante/serie?site=${M}&k=${TM}`, { waitUntil: "networkidle" });
    await q.click("[data-creer]");
    await q.click("[data-creer-semaine]");
    await q.click('[data-episode="1"]');
    await q.waitForSelector("[data-invites]");
    vrai((await q.locator("[data-invite]").count()) === 2 && (await q.locator('[data-invite="voisin"]').innerText()).includes("a relu"), "🖥️ l'épisode 1 montre ses deux invités");
    await q.screenshot({ path: `${D}/serie-pro-40-invites.png`, fullPage: true });
    await q.goto(`${BASE}/serie-pro/guest/${jg}`, { waitUntil: "networkidle" });
    vrai(await q.isVisible("[data-guest-retirer]"), "🖥️ la page du client guest : son Mini-moi joue, il peut se retirer");
    await q.screenshot({ path: `${D}/serie-pro-41-guest.png` });
    await q.goto(`${BASE}/autour-de-moi/assistante/serie?site=${B}&k=jeton-test`, { waitUntil: "networkidle" });
    await q.waitForSelector("[data-demande]");
    await q.screenshot({ path: `${D}/serie-pro-42-demande.png` });
    vrai(!err3.length, `🖥️ aucune erreur (${err3.join(" | ")})`);
    await b3.close();
  }
  // ★ le spectacle avec ses invités, et 🛡️ ses garde-fous
  r = await fo("spectacle");
  vrai(r.statut === 200, "★ avec la relecture de Bergine, le spectacle part");
  consignes = await ia();
  const img = consignes.filter((x) => x.startsWith("GIMAGE gemini-3-pro-image")).pop();
  const omni = consignes.filter((x) => x.startsWith("OMNI")).pop();
  vrai(img.includes("Aurélia") && img.includes("Bergine"), "★ Aurélia et Bergine entrent dans la photo");
  vrai(omni.includes("lips stay CLOSED") && omni.includes("never into the void") && omni.includes("NOBODY speaks"), "🛡️ la scène : bouches fermées, regards vers les autres, personne ne parle");
  await fetch(`${FAUX}/__controle-rate`, { method: "POST" });
  await fo("spectacle-suivre");
  r = await fo("spectacle-suivre");
  vrai(r.semaine.episodes[0].spectacle?.etat === "rate" && /gratuit/.test(r.semaine.episodes[0].spectacle.erreur) && (await ia()).some((x) => x.startsWith("GCONTROLE") && x.includes("video/mp4")), "🛡️ le contrôle voit un défaut : la scène n'est pas montrée");
  r = await fo("spectacle");
  vrai(r.statut === 200 && !r.serie.refaits && !r.serie.credits, "🛡️ la scène ratée se retourne sans rien prendre au pro");
  await fo("spectacle-suivre");
  r = await fo("spectacle-suivre");
  vrai(r.semaine.episodes[0].spectacle?.etat === "pret", "🛡️ la scène refaite passe le contrôle");
  r = await fo("voix", { n: 1 });
  vrai(r.semaine.episodes[0].repliques.every((x) => x.son) && (await ia()).some((x) => x.startsWith("GVOIX") && x.includes(" Kore ")), "⭐ les voix de l'épisode, celle d'Aurélia comprise");
  r = await fo("depot", { n: 1, type: "video/webm" });
  const f2 = new FormData();
  f2.append("", new Blob([Buffer.alloc(20_000, 1)], { type: "video/webm" }), "ep.webm");
  await fetch(`${FAUX}/storage/v1/object/upload/sign/${r.seau}/${r.chemin}?token=${r.jeton}`, { method: "PUT", body: f2 });
  r = await fo("valider-episode", { n: 1, fichier: r.fichier });
  vrai(r.statut === 200 && r.semaine.episodes[0].etat === "valide", "★ l'épisode du cross-over est validé");
  r = await pro(B, "demandes");
  vrai(r.demandes[0].sorti && r.demandes[0].lien && (await fetch(`${BASE}/serie-pro/episode/${r.demandes[0].lien}`)).ok, "🏘️ l'épisode revient chez Bergine, à partager dans sa série");
}
console.log("🎬 Ma série : tout est bon.");
