// 📷 LA PHOTO COMMENTÉE (l'onglet Figurines refait, lot PC1, 16 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/photo-commentee.ts`.
//
// Ce qui se vérifie ici : cinq tons (une même figurine, pas de figurines en plus), le rush assis est bien un des six rushes
// du lieu (offerts à tous), les limites, les identifiants, et jamais « exemple » ni de voix de synthèse dans les mots montrés.
//
//   node scripts/verifier-photo-commentee.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
// (le fichier et ce qu'il importe de `src/lib/direct/`, transpilés à la volée — rien d'autre)
const charges = new Map();
function charger(fichier) {
  if (charges.has(fichier)) return charges.get(fichier).exports;
  const js = ts.transpileModule(readFileSync(fichier, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const boite = { exports: {} };
  charges.set(fichier, boite);
  new Function("exports", "module", "require", js)(boite.exports, boite, (x) => {
    if (!x.startsWith("./")) throw new Error(`import inattendu : ${x}`);
    return charger(path.join(path.dirname(fichier), `${x}.ts`));
  });
  return boite.exports;
}

const C = charger("src/lib/direct/photo-commentee.ts");
const L = charger("src/lib/direct/rushes-du-lieu.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

ok(C.TONS.join(",") === "piquant,complice,curieux,convaincant,soutien", "les cinq tons décidés le 16 décembre, dans l'ordre");
ok(C.TONS.every((t) => C.NOMS_TONS[t]?.nom && C.NOMS_TONS[t]?.e && C.NOMS_TONS[t]?.aide), "chaque ton a son nom, son émoji et son aide");
ok(C.tonValide("piquant") === "piquant" && C.tonValide("méchant") === null && C.tonValide(null) === null, "un ton inconnu est refusé");
ok(L.CLES_RUSHES_DU_LIEU.includes(C.RUSH_ASSIS), "le rush assis est un des six rushes du lieu (offerts avec les douze)");
ok(C.ASSISE_DANS_LE_RUSH > 0.5 && C.ASSISE_DANS_LE_RUSH < 0.9, "l'assise tombe dans le bas du rush");
ok(C.PHRASE_MAX <= 160 && C.PHRASE_MAX >= 80, "une phrase tient dans une bulle BD");
ok(C.PUBLICATIONS_PAR_JOUR > 0 && C.PROPOSITIONS_PAR_JOUR >= C.PUBLICATIONS_PAR_JOUR, "les limites du jour");
ok(C.idPhotoValide("abc123def456") === "abc123def456", "un identifiant de photo valide passe");
ok([null, "", "../etc/passwd", "ABC123DEF456", "abc123def45", 12].every((x) => C.idPhotoValide(x) === null), "un identifiant mal formé est refusé");
// (lot PC2) s'asseoir à côté
ok(C.idCommentaireValide("abc123def4") === "abc123def4" && C.idCommentaireValide("abc123def456") === null && C.idCommentaireValide("../x") === null, "les identifiants de commentaire");
ok(C.COMMENTAIRES_MAX > 0 && C.COMMENTAIRES_MAX <= 100, "une limite de commentaires par photo");
ok(C.PHRASES_PHOTO_COMMENTEE.pastillePrive("Élodie") === "🔒 Privé · Élodie et toi", "la pastille du privé dit avec qui");
ok(C.PHRASES_PHOTO_COMMENTEE.priveAide("Élodie").includes("Élodie"), "l'aide du privé nomme l'auteur");
// (lot PC3) Suivant, répondre, tout lire
ok(C.PHRASES_PHOTO_COMMENTEE.repondreA("Kilian") === "Répondre à Kilian", "répondre nomme l'invité");
ok(Boolean(C.PHRASES_PHOTO_COMMENTEE.suivant && C.PHRASES_PHOTO_COMMENTEE.toutLire), "Suivant et Tout lire");
const serveur = readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8");
ok(/x\.pour === moi\.id/.test(serveur), "une réponse à un privé reste visible seulement des deux");
ok(/prive: cible\.prive === true/.test(serveur), "la réponse à un privé est privée");
// (lot PC1b) qui parle, les attitudes, la feuille Créer
ok(C.QUI.join(",") === "moi,ange-demon,reaction" && C.quiValide("x") === "moi", "qui parle : moi, ange et démon, une réaction (pas de Mini-moi en plus)");
ok(C.ATTITUDES.every((a) => a.cle && a.e && a.nom) && C.attitudeValide("rit") === "rit" && C.attitudeValide("danse") === null, "les attitudes sont des rushes connus");
ok(C.CHOIX_CREER.length === 10 && C.CHOIX_CREER[3].cle === "balade" && C.CHOIX_CREER[5].cle === "verdict", "la feuille Créer : les huit choix de la maquette (écran 11), plus « 🚶 Une balade » sous « Une vidéo » (lot AB2) et « 📸 Le Double Verdict » sous « Ange et démon » (lot DV1)");
ok(C.PIEDS_DANS_LE_RUSH > C.ASSISE_DANS_LE_RUSH && C.PIEDS_DANS_LE_RUSH < 1, "debout : les pieds plus bas que l'assise");
// (lot PC12) garder une place
ok(C.PLACE_HEURES === 24, "une place gardée dure 24 h");
ok(C.PHRASES_PHOTO_COMMENTEE.teGarde("Élodie") === "🪑 Élodie te garde une place", "l'ami voit qui lui garde la place");
const serveur12 = readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8");
ok(/r\.h === moi\.id \|\| pour === moi\.id/.test(serveur12), "la place gardée n'est vue que de l'auteur et de l'ami");
ok(/cle: q\.cle/.test(serveur12) && !/h: q\./.test(serveur12), "le téléphone reçoit la clé de profil des proches, jamais leur identifiant");
// (lot PC13) ta vraie voix
ok(C.VOIX_MAX_S === 5 && C.VOIX_MIN_S >= 1, "ta vraie voix dure 5 s au plus");
ok(C.idVoixValide("abc123def4.webm") === "abc123def4.webm" && [null, "../x.webm", "abc123def4.wav", "abc123def4"].every((x) => C.idVoixValide(x) === null), "un identifiant de voix mal formé est refusé");
ok(/voix:/.test(serveur12) && /sousTitrer/.test(serveur12), "la voix est la sienne, enregistrée, et sous-titrée");
// (lot PC14) pousser l'invité du rebord
ok(C.AU_REVOIR.length > 0 && C.AU_REVOIR.every((m) => m.startsWith("👋")), "l'invité salue en sautant du rebord (sortie gentille)");
ok(C.SORTIE_MS > 0 && C.SORTIE_MS <= 1000 && C.GLISSER_PX > 20, "la sortie est courte, le geste assez franc");
ok(C.PHRASES_PHOTO_COMMENTEE.attendent(3) === "3 attendent" && C.PHRASES_PHOTO_COMMENTEE.attendent(1) === "1 attend", "la file dit combien attendent");
// (lot PC10) Messages au format photo
const maintenant = Date.parse("2026-12-17T12:00:00Z");
const ilYaJ = (j) => new Date(maintenant - j * 86_400_000).toISOString();
ok(C.joursSurSept([{ moi: true, le: ilYaJ(0) }, { moi: false, le: ilYaJ(0) }, { moi: true, le: ilYaJ(1) }, { moi: false, le: ilYaJ(9) }, { moi: true, le: ilYaJ(9) }], maintenant) === 1, "🔥 N jours sur 7 : seulement les jours où vous vous êtes écrit tous les deux, cette semaine");
ok(C.joursSurSept([], maintenant) === 0, "pas de flamme inventée sans messages");
ok(C.GESTES_DUO.length === 5 && Object.values(C.REAGIR).every((r) => ["applaudir", "mdr", "coeur", "check", "front", "waouh"].includes(r)), "Réagir et Un geste reprennent les réactions et gestes qui existent");
const duoServeur = readFileSync("src/lib/direct/notre-photo-serveur.ts", "utf8");
ok(/seParlent/.test(duoServeur) && /fiche\.h !== moi\.id && fiche\.h !== d\.h/.test(duoServeur), "notre photo : seulement entre proches, et seulement une photo de l'un des deux");
// (lot PC11) Ma maison au format photo
const maison = readFileSync("src/app/collection/photo-commentee/ma-photo-du-moment.tsx", "utf8");
// (🐞 audit du 18 déc. 2026, B10 : plus de tuile « Bientôt » ; une tuile sans destination ne s'ouvrirait pas)
ok(!/aide: M\.bientot/.test(maison) && /disabled=\{!t\.vers\}/.test(maison), "pas de tuile « Bientôt », et une tuile sans destination ne s'ouvre pas (jamais une fausse page)");
ok(/id="mes-duels"/.test(readFileSync("src/app/collection/maison-catalogue.tsx", "utf8")), "les tuiles mènent aux parties qui existent dans Ma maison");
// (lot PC4) sans photo
ok(C.GENRES_SANS.map((g) => g.cle).join(",") === "pensee,question,deux-choix" && C.CHOIX_CREER.filter((c) => ["pensee", "question", "deux-choix"].includes(c.cle)).every((c) => c.pret), "sans photo : pensée, question, deux choix, ouverts dans « ＋ Créer »");
ok(C.FONDS_SANS.length === 6 && C.fondSansValide("inconnu") === "auto" && C.genreSansValide("x") === null, "les familles de fonds, et la mise en scène auto par défaut");
ok(/hue-rotate\(47deg\)/.test(C.fondSansCss("pensee", "degrade", 1).filter ?? "") && !C.fondSansCss("pensee", "auto", 0).filter, "🎲 une variante change la teinte ; sans variante, le fond tel quel");
const serveurPC4 = readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8");
ok(/Choisis ton camp/.test(serveurPC4) && /sans: true/.test(serveurPC4), "deux choix : on s'assoit d'un côté ; une publication sans photo n'est jamais reprise comme image");
// (lot PC5) commenter une vidéo du jour au format photo
ok(C.EXTRAIT_S === 6 && C.extraitValide({ youtube: "abcdefghijk", debut: 98, duree: 200, titre: "  x  " })?.titre === "x", "🎬 un moment de 6 s d'une vidéo du jour");
ok(C.extraitValide({ youtube: "trop-court", debut: 1 }) === null && C.extraitValide({ youtube: "abcdefghijk", debut: 198, duree: 200 }) === null && C.extraitValide({ youtube: "abcdefghijk", debut: -1 }) === null, "un moment hors de la vidéo ou une vidéo inconnue est refusé");
const filPC5 = readFileSync("src/app/collection/photo-commentee/fil-photos.tsx", "utf8");
ok(/onVideo\(\)/.test(filPC5) && !/adresseCommenter/.test(filPC5), "« ＋ Créer » › Commenter une vidéo du jour s'ouvre ici, au format photo");
ok(/videoMetadata/.test(serveurPC4) && /sans \|\| extrait \? \{ sans: true \}/.test(serveurPC4), "l'IA regarde ces 6 secondes ; un moment de vidéo n'est jamais repris comme image");
// (lot PC7) l'ami mis en scène
ok(C.REGLES_SCENE.map((r) => r.cle).join(",") === "accord,libre,personne" && C.regleSceneValide("x") === "accord", "« Qui peut me mettre en scène ? » : avec mon accord par défaut");
ok(C.regleEntre("libre", true, false) === "personne" && C.regleEntre("libre", false, true) === "personne" && C.regleEntre("libre", false, false) === "accord" && C.regleEntre("libre", true, true) === "libre" && C.regleEntre("personne", true, true) === "personne", "15-17 ans : entre eux seulement, toujours avec l'accord");
const serveurPC7 = readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8");
ok(/statut === "demande" && moi\.id !== r\.h && moi\.id !== s\(ami\.h\)/.test(serveurPC7), "une mise en scène en attente ne se voit que de l'auteur et de l'ami");
ok(/pcm-bulle-invite\.mise\{[^}]*dashed/.test(readFileSync("src/app/collection/photo-commentee/ami-en-scene.tsx", "utf8")) && /!invite\.mise/.test(filPC5), "une mise en scène se voit (pointillés) et ne se confond pas avec une vraie parole");
// (lot PC8) Mes scènes, et la rencontre du jour assise
ok(C.SCENES_JOURS === 14 && C.FILTRES_SCENES.map((f) => f.cle).join(",") === "toutes,a-moi,miennes", "🗂 Mes scènes : deux semaines, trois filtres");
ok(/SCENES_JOURS \* 86_400_000/.test(serveurPC7) && /export async function mesScenes/.test(serveurPC7), "on revient sur ses scènes depuis Mes scènes (et on y répond)");
const rencontreServeur = readFileSync("src/lib/direct/rencontre-serveur.ts", "utf8");
ok(/oui && sv\[r\.autre\] === true/.test(rencontreServeur) && /ensemble: oui === true && sv\[autre\] === true/.test(rencontreServeur) && !/sv\[autre\] === false/.test(rencontreServeur), "« On continue ? » : oui des deux côtés, et le non de l'autre ne se voit jamais");
// 👥 (lot PC9) le face à face : à la demande, jamais pour tout le monde
const rushesServeur = readFileSync("src/lib/direct/rushes-serveur.ts", "utf8");
const conversation = readFileSync("src/app/collection/photo-commentee/conversation-photo.tsx", "utf8");
ok(/x === "profil" \? profil :/.test(rushesServeur) && /profil-demande\.json/.test(rushesServeur), "face à face : la base de profil n'est faite que si elle est demandée");
ok(/\.\.\.\(profil \? \[\{ \.\.\.RUSH_PROFIL/.test(rushesServeur), "face à face : le rush de profil n'est tourné que s'il est demandé");
ok(C.FACE_A_FACE_MESSAGES === 2 && /action: "face-a-face"/.test(conversation) && /duo\?\.profil\?\.lui && duo\?\.profil\?\.moi/.test(conversation), "face à face : au deuxième échange, avec les deux profils, sinon côte à côte");
// 💬 (lot PC10c) les petits bouts de Messages
const notrePhoto = readFileSync("src/lib/direct/notre-photo-serveur.ts", "utf8");
ok(C.BONUS_JOURS === 7 && /fond\.fond === FOND_BONUS && !\(await aLeBonus/.test(notrePhoto), "bonus : le fond animé n'est accepté qu'à 7 jours sur 7, compté par le serveur");
ok(C.fondDuoValide("anime", 3)?.fond === "anime" && C.fondDuoValide("auto", 0) === null && C.fondDuoValide("degrade", 99)?.variante === 19, "fonds de la conversation : familles connues, variante bornée");
ok(/texteLuDuMessage\(m\)/.test(notrePhoto) && /nomsDuFil\(supabase, d\.pair\)/.test(notrePhoto), "souvenirs : on épingle le vrai texte d'un message de la conversation");
ok(/capture="environment"/.test(conversation) && /ici: true/.test(conversation), "Là où je suis : l'appareil photo, et la photo marquée « ici »");
// 📷 (lot PC15) pour tout le monde, freinable côté serveur
const interrupteurs = readFileSync("src/lib/direct/interrupteurs-serveur.ts", "utf8");
ok(/lu\("CLIKME_PHOTO_COMMENTEE", true\)/.test(interrupteurs) && /CLIKME_PHOTO_COMMENTEE: "0"/.test(readFileSync(".github/workflows/clikme-verifications.yml", "utf8")), "pour tous : allumé, freinable par CLIKME_PHOTO_COMMENTEE, freiné dans la CI");
ok(!/photos=1/.test(readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8")), "les liens des notifications ne forcent plus ?photos=1");
const montres = [
  ...Object.values(C.PHRASES_PHOTO_COMMENTEE).map((v) => (typeof v === "function" ? v("Élodie") : v)),
  ...C.TONS.flatMap((t) => [C.NOMS_TONS[t].nom, C.NOMS_TONS[t].aide]),
  ...C.CHOIX_CREER.flatMap((c) => [c.nom, c.aide]),
  ...C.ATTITUDES.map((a) => a.nom),
  ...C.AU_REVOIR,
  readFileSync("src/app/collection/photo-commentee/fil-photos.tsx", "utf8"),
  readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8"),
  readFileSync("src/app/collection/photo-commentee/conversation-photo.tsx", "utf8"),
  ...Object.values(C.PHRASES_MAISON),
  ...Object.values(C.PHRASES_SANS).map((v) => (typeof v === "function" ? v("question") : v)),
  ...C.GENRES_SANS.flatMap((g) => [g.nom, g.place, g.etiquette]),
  ...C.FONDS_SANS.map((f) => f.nom),
  readFileSync("src/app/collection/photo-commentee/sans-photo.tsx", "utf8"),
  readFileSync("src/app/collection/photo-commentee/video-du-jour.tsx", "utf8"),
  ...Object.values(C.PHRASES_EXTRAIT),
  ...Object.values(C.PHRASES_AMI).map((v) => (typeof v === "function" ? v("Élodie") : v)),
  ...C.REGLES_SCENE.map((r) => r.nom),
  readFileSync("src/app/collection/photo-commentee/ami-en-scene.tsx", "utf8"),
  readFileSync("src/app/collection/photo-commentee/rencontre-assise.tsx", "utf8"),
  ...Object.values(C.PHRASES_SCENES),
  readFileSync("src/app/collection/photo-commentee/ma-photo-du-moment.tsx", "utf8"),
  ...Object.values(C.PHRASES_DUO).map((v) => (typeof v === "function" ? v("Élodie") : v)),
];
// 📰 (lots F1 et F2, 19 décembre 2026, `docs/univers/fil-mini-moi.md`) un vrai fil : les bulles dans la photo sans la
// cacher, et répondre en choisissant qui parle
ok(C.quiParleValide("ange") === "ange" && C.quiParleValide("demon") === "demon" && C.quiParleValide("reaction") === "reaction" && C.quiParleValide("moi") === null && C.quiParleValide("<b>") === null, "qui répond : son Ange, son Démon, une attitude, sinon son Mini-moi");
const serveurF2 = readFileSync("src/lib/direct/photo-commentee-serveur.ts", "utf8");
ok(/\.\.\.parleRecu\(quiBrut, attBrut\) \}\);[\s\S]*\.\.\.parleRecu\(quiBrut, attBrut\) \}\);/.test(serveurF2) && /attitudeValide\(attBrut\)/.test(serveurF2), "commenter et répondre gardent qui parle, une attitude connue seulement");
ok(/p\.qui, p\.att\);[\s\S]*p\.qui, p\.att\);/.test(readFileSync("src/app/api/direct/photo-commentee/route.ts", "utf8")), "la route transmet qui parle, pour commenter et pour répondre");
ok(/backdrop-filter:blur/.test(filPC5) && /\.pcm-verre\{/.test(filPC5) && /useZoneCalme/.test(filPC5) && /sansBulles/.test(filPC5), "les bulles du fil : en verre dépoli, dans la zone calme de la photo");
ok(/data-reagir/.test(filPC5) && /data-repondre/.test(filPC5) && /data-ange-demon/.test(filPC5) && /<QuiRepond /.test(filPC5), "la barre : Réagir, Répondre, Ange/Démon ; « Qui répond ? » dans les feuilles");
ok(montres.every((m) => !/exemple/i.test(m)), "jamais le mot « exemple »");
ok(!/speechSynthesis|SpeechSynthesis/.test(montres.join("\n")), "jamais de voix de synthèse");

// 📰 (lot F3) la discussion comme une messagerie, les nouveaux messages
{
  const f = readFileSync("src/app/collection/photo-commentee/fil-photos.tsx", "utf8");
  ok(/data-messagerie/.test(f) && /data-puces/.test(f) && /pcm-msg-nouveau/.test(f) && /data-repondre-message/.test(f), "F3 : conversation par personne, « Nouveau », répondre à un message");
  ok(/CLE_LU = "pcm-lu"/.test(f) && /data-bandeau-nouveaux/.test(f) && /data-nouveaux/.test(f), "F3 : mes lectures sur le téléphone, le bandeau et la pastille roses");
  ok(typeof C.PHRASES_PHOTO_COMMENTEE.nouveaux === "function" && C.PHRASES_PHOTO_COMMENTEE.nouveaux(2) === "2 nouveaux", "F3 : « 2 nouveaux »");
}
console.log(echecs ? `\n${echecs} échec(s).` : "\nLa photo commentée : tout est bon.");
process.exit(echecs ? 1 : 0);
