// 👯 INVITER, AJOUTER, PARTAGER (17 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/amis.ts`.
//
// Ce qui se vérifie ici :
//   · le prénom de l'invité, nettoyé (pas de lien ni de balise glissés dans la chaise ou l'adresse) ;
//   · le lien d'invitation garde le lien de la table et y ajoute le prénom ;
//   · les textes : jamais le mot « exemple », jamais vides.
//
//   node scripts/verifier-amis.mjs
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const charges = new Map();
function charger(fichier) {
  if (charges.has(fichier)) return charges.get(fichier).exports;
  const js = ts.transpileModule(readFileSync(fichier, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const boite = { exports: {} };
  charges.set(fichier, boite);
  new Function("exports", "module", "require", js)(boite.exports, boite, (x) => {
    const base = x.startsWith("@/") ? path.join("src", x.slice(2)) : x.startsWith(".") ? path.join(path.dirname(fichier), x) : null;
    if (!base) return exige(x);
    const f = [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find((c) => existsSync(c));
    if (!f) throw new Error(`introuvable : ${x}`);
    return charger(f);
  });
  return boite.exports;
}
const A = charger("src/lib/direct/amis.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

console.log("· le prénom de l'invité");
ok(A.prenomInvite("  Aurélia  ") === "Aurélia", "les espaces autour partent, les accents restent");
ok(A.prenomInvite("Jean-Philippe") === "Jean-Philippe", "le tiret reste");
ok(A.prenomInvite("<b>Gus</b>") === "bGusb", "pas de balise");
ok(A.prenomInvite("https://x.y") === "httpsxy", "pas d'adresse");
ok(A.prenomInvite("Maximilienne-Alexandra").length === 14, "14 signes au plus");
ok(A.prenomInvite("🎉🎉") === "", "que des émojis : rien");

console.log("· le lien d'invitation");
const t = "https://clikme.fr/bande/abc";
ok(A.lienPour(t, "Aurélia") === `${t}?pour=Aur%C3%A9lia`, "le prénom s'ajoute au lien de la table");
ok(A.lienPour(t, "") === t, "sans prénom : le lien tel quel");
ok(A.lienPour(`${t}?x=1`, "Lou") === `${t}?x=1&pour=Lou`, "un lien qui a déjà une question garde la sienne");
ok(A.lienSms("Hé", t).startsWith("sms:?&body=") && A.lienSms("Hé", t).includes(encodeURIComponent(t)), "le SMS porte le texte et le lien");
ok(A.PHRASES_AMIS.texteInvitation("Aurélia") === "Hé Aurélia ! J’ai un truc à te montrer… 👀", "le message d'invitation, à son prénom");

console.log("· ✊ toc toc (AM4)");
ok(A.memeTrancheAge(true, true) && A.memeTrancheAge(true, null) && A.memeTrancheAge(null, null), "adultes, ou âge pas dit : on peut s'ajouter");
ok(A.memeTrancheAge(false, false), "deux 15-17 ans : oui");
ok(!A.memeTrancheAge(false, true) && !A.memeTrancheAge(true, false), "un 15-17 ans et un adulte : non");
ok(!A.memeTrancheAge(false, null) && !A.memeTrancheAge(null, false), "un 15-17 ans et quelqu'un qui n'a pas dit son âge : non");
ok(A.MOTS_TOC.includes(A.motTocValide(A.MOTS_TOC[2])), "un mot proposé passe");
ok(A.motTocValide("<script>") === A.MOTS_TOC[0] && A.motTocValide(undefined) === A.MOTS_TOC[0], "un texte libre devient « On devient proches ? »");
ok(A.TOCS_PAR_JOUR > 0 && A.TOCS_PAR_JOUR <= 30, "un nombre de portes par jour, limité");
const textesToc = Object.values(A.PHRASES_TOC).map((v) => (typeof v === "function" ? v("Élodie") : v));
ok(textesToc.every((x) => typeof x === "string" && x.length > 0 && !/exemple/i.test(x)), "les textes du toc toc : jamais vides, jamais « exemple »");

console.log("· 🎬 la bande-annonce (AM2)");
const rd = A.repliquesParDefaut("Aurélia");
ok(rd.length === A.REPLIQUES_BA && rd[0].includes("Aurélia"), "5 répliques, la première à son prénom");
ok(!A.repliquesParDefaut("")[0].includes(", ,") && !A.repliquesParDefaut("")[0].includes("undefined"), "sans prénom : une première réplique qui tient debout");
ok(A.repliqueNette("  Salut <b>toi</b>\n ") === "Salut b toi /b", "une ligne, sans balise");
ok(A.repliqueNette("x".repeat(300)).length === A.REPLIQUE_MAX, "110 signes au plus");
const rn = A.repliquesNettes(["Coucou", "", null], "Lou");
ok(rn.length === 5 && rn[0] === "Coucou" && rn[1] === A.repliquesParDefaut("Lou")[1] && rn[4] === A.repliquesParDefaut("Lou")[4], "une réplique vide reprend celle par défaut");
ok(A.repliquesNettes("pas une liste", "Lou").join() === A.repliquesParDefaut("Lou").join(), "n'importe quoi : les répliques par défaut");
ok(A.lienBandeAnnonce("https://clikme.fr/bande/b123", "a0123456789") === "https://clikme.fr/bande/b123/a/a0123456789", "le lien de la bande-annonce, sur la page de la table");
ok(A.lienBandeAnnonce("https://clikme.fr/bande/b123?pour=Lou", "a0123456789") === "https://clikme.fr/bande/b123/a/a0123456789", "le lien de la table sans sa question");
ok(A.ID_BA.test("a0123456789") && !A.ID_BA.test("a01") && !A.ID_BA.test("../x"), "un identifiant de bande-annonce bien formé");
ok(A.BANDES_ANNONCES_PAR_JOUR > 0 && A.BANDES_ANNONCES_PAR_JOUR <= 30, "un nombre d'invitations par jour, limité");
const textesBa = [...Object.values(A.PHRASES_BA).map((v) => (typeof v === "function" ? v("Kilian", "Aurélia") : v)), ...rd];
ok(textesBa.every((x) => typeof x === "string" && x.length > 0 && !/exemple/i.test(x)), "les textes de la bande-annonce : jamais vides, jamais « exemple »");

console.log("· 🎬 le portail sans compte (AM3)");
ok(A.DUREES_PORTAIL.length === 3 && A.DUREES_PORTAIL.reduce((a, b) => a + b, 0) <= 15000, "les trois temps qui passent seuls : 15 s au plus");
ok(A.TEMPS_PORTAIL === 6, "six temps, du portail à ton Mini-moi");
ok(A.PHRASES_PORTAIL.attendu("") === "On t’attend quelque part…" && A.PHRASES_PORTAIL.attendu("Lou").startsWith("Lou,"), "l'accueil, avec ou sans prénom");
const textesPo = Object.values(A.PHRASES_PORTAIL).map((v) => (typeof v === "function" ? v("Kilian") : v));
ok(textesPo.every((x) => typeof x === "string" && x.length > 0 && !/exemple/i.test(x)), "les textes du portail : jamais vides, jamais « exemple »");
const portail = readFileSync("src/app/bande/[id]/a/[ba]/portail.tsx", "utf8");
ok(portail.includes("data-passer") && portail.includes("prefers-reduced-motion"), "le portail se passe, et se calme avec « moins d'animations »");
ok(!/speechSynthesis|SpeechSynthesisUtterance/.test(portail), "jamais de voix de synthèse");
const serveurPhoto = readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8");
const dernier = serveurPhoto.slice(serveurPhoto.indexOf("export async function dernierPostPourInvite"));
ok(!/sesDixHuitAns/.test(dernier.slice(0, dernier.indexOf("\n}\n"))), "le post d'un 15-17 ans s'ouvre aussi dans le portail (décidé le 19/12)");
ok(/f\.sans \|\| f\.extrait \|\| f\.ami/.test(dernier), "ni phrase sans photo, ni moment de vidéo, ni ami mis en scène");
const figurine = readFileSync("src/app/univers/figurine/page.tsx", "utf8");
ok(figurine.includes("invite") && figurine.includes("ID_BANDE_AMIS"), "l'invitation suit l'inscription dans l'adresse");

console.log("· 📰 le Mini-moi qui invite (F4)");
ok(A.MINIS_INVITE.join() === "moi,rit,ange,demon" && A.miniInviteValide("ange") && !A.miniInviteValide("pirate") && !A.miniInviteValide(undefined), "moi, moi qui rit, mon Ange, mon Démon ; rien d'autre");
ok(A.MINIS_INVITE.every((m) => A.NOMS_MINIS_INVITE[m] && !/figurine|exemple/i.test(A.NOMS_MINIS_INVITE[m])), "chacun a son nom à l'écran (Mini-moi, jamais « figurine »)");
const baServeur = readFileSync("src/lib/direct/bande-annonce-serveur.ts", "utf8");
ok(/miniInviteValide\(mini\)/.test(baServeur) && /minisPourInviter\(supabase, f\.h\)/.test(baServeur), "le Mini-moi choisi est gardé, puis rejoué vivant (sinon moi, sinon l'image d'avant)");
ok(!/po-anneau/.test(portail) && /RushEnBoucle/.test(portail), "le portail : plus de rond derrière, le Mini-moi vivant");
const feuille = readFileSync("src/app/collection/feuille-amis.tsx", "utf8");
ok(/data-minis/.test(feuille) && /mini \}\)/.test(feuille), "la feuille : choisir son Mini-moi, envoyé avec l'invitation");

console.log("· 💬 partager la conversation (F5)");
ok(A.CONVERSATION_PARTAGE_MAX > 0 && A.CONVERSATION_PARTAGE_MAX <= 8 && A.CONVERSATION_PARTAGE_MS >= 800, "une conversation courte, un message toutes les secondes ou plus");
ok(Object.values(A.PHRASES_REGLAGE_PARTAGE).every((x) => typeof x === "string" && x.length > 0 && !/exemple|figurine/i.test(x)), "les textes du réglage : jamais vides, jamais « exemple » ni « figurine »");
const convServeur = readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8");
const conv = convServeur.slice(convServeur.indexOf("export async function conversationDuPost"));
ok(/!c\.prive/.test(conv) && /sesDixHuitAns/.test(conv) && /if \(!e\?\.adulte\) continue/.test(conv) && /prenom: null, texte: null/.test(conv), "rien de privé, jamais un 15-17 ans, une silhouette sans texte sans le oui");
const partageServeurF5 = readFileSync("src/lib/direct/partage-post-serveur.ts", "utf8");
ok(/f\.h !== moi\.id/.test(partageServeurF5) && /sesDixHuitAns\(supabase, moi\.id\)/.test(partageServeurF5), "seulement mon partage, et seulement à 18 ans ou plus");

console.log("· 📲 face à face (AM5)");
ok(A.nouvellesCles(["a", "b"], ["b", "a", "c"]).join() === "c" && A.nouvellesCles([], []).length === 0, "le nouveau venu : une clé qui n'était pas là");
const O = "https://clikme.fr";
ok(A.lienScanne(`${O}/bande/b12ab`, O) === "/bande/b12ab", "une pancarte ClikMe : sa table");
ok(A.lienScanne(`${O}/bande/b12ab/a/a0123456789`, O) === "/bande/b12ab/a/a0123456789", "une bande-annonce : aussi");
ok(A.lienScanne(`https://ailleurs.fr/bande/b12ab`, O) === null, "un autre site : rien");
ok(A.lienScanne(`${O}/admin`, O) === null && A.lienScanne("bonjour", O) === null && A.lienScanne(`javascript:alert(1)`, O) === null, "une autre page, un texte, un script : rien");
ok(A.FACE_GUET_MS >= 3000 && A.FACE_GUET_MAX_MS <= 300_000, "on guette peu souvent, et pas longtemps (peu de calcul)");
const textesFace = Object.values(A.PHRASES_FACE).map((v) => (typeof v === "function" ? v("Lou") : v));
ok(textesFace.every((x) => typeof x === "string" && x.length > 0 && !/exemple/i.test(x)), "les textes du face à face : jamais vides, jamais « exemple »");

console.log("· 📤 partager le post (AM6) et sa page sans compte (AM7)");
ok(A.ID_PARTAGE.test("p0123456789") && !A.ID_PARTAGE.test("p012345678") && !A.ID_PARTAGE.test("../p012345678") && !A.ID_PARTAGE.test("a0123456789"), "l'identifiant d'un partage : p + 10 lettres ou chiffres, rien d'autre");
ok(A.lienPartage("https://clikme.fr/", "p0123456789") === "https://clikme.fr/post/p0123456789", "le lien : /post/<id> (/p/ est le lien court de l'Espace Pro)");
ok(A.PARTAGES_PAR_JOUR === 20 && A.PARTAGE_JOURS === 60, "20 partages par jour au plus, gardés 60 jours");
ok(A.VIDEO_POST.ms === 8000 && A.VIDEO_POST.largeur === 720 && A.VIDEO_POST.hauteur === 1280, "la vidéo : 8 s, 720 × 1280");
const M = A.MONTAGE_POST;
ok(M.photo < M.assise && M.assise < M.bulle && M.bulle < M.place && M.place < M.fin && M.fin < A.VIDEO_POST.ms / 1000, "le montage dans l'ordre : photo, figurine assise, bulle, place, fin");
const textesPa = Object.values(A.PHRASES_PARTAGE).map((v) => (typeof v === "function" ? v("Lou") : v));
ok(textesPa.every((x) => typeof x === "string" && x.length > 0 && !/exemple/i.test(x)), "les textes du partage : jamais vides, jamais « exemple »");
ok(A.PHRASES_PARTAGE.texte("").length > 0 && A.PHRASES_PARTAGE.titreApercu("").length > 0, "sans prénom : une phrase quand même");
const aPartager = serveurPhoto.slice(serveurPhoto.indexOf("export async function maPhotoAPartager"));
ok(/s\(f\.h\) !== moi\.id/.test(aPartager) && /f\.sans \|\| f\.extrait \|\| f\.ami/.test(aPartager), "seulement MES posts avec une photo : ni sans photo, ni moment de vidéo, ni ami mis en scène");
const partageServeur = readFileSync("src/lib/direct/partage-post-serveur.ts", "utf8");
ok(partageServeur.includes("PARTAGES_PAR_JOUR") && partageServeur.includes("PARTAGE_JOURS") && partageServeur.includes("maPhotoAPartager"), "le serveur compte les partages, les fait vieillir, et relit le post à chaque ouverture");
const videoPost = readFileSync("src/app/collection/photo-commentee/video-du-post.ts", "utf8");
const feuillePost = readFileSync("src/app/collection/photo-commentee/partager-post.tsx", "utf8");
const pagePost = readFileSync("src/app/post/[id]/post-partage.tsx", "utf8");
ok(![videoPost, feuillePost, pagePost].some((x) => /speechSynthesis|SpeechSynthesisUtterance/.test(x)), "jamais de voix de synthèse");
ok(videoPost.includes("/post/${id}/photo") && videoPost.includes("/post/${id}/figurine"), "la vidéo lit la photo et la figurine à notre adresse (la toile reste filmable)");
ok(pagePost.includes("MEMOIRE_INVITATION") && pagePost.includes("bande-amis="), "la page sans compte : l'invitation suit jusqu'à ma table");
ok(pagePost.includes("prefers-reduced-motion"), "… et se calme avec « moins d'animations »");

console.log("· les textes");
const textes = Object.values(A.PHRASES_AMIS).map((v) => (typeof v === "function" ? v("Aurélia") : v));
ok(textes.every((x) => typeof x === "string" && x.length > 0), "aucun texte vide");
ok(textes.every((x) => !/exemple/i.test(x)), "jamais le mot « exemple »");

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nTout est bon.");
