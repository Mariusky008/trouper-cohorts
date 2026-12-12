// 🎭 LA SCÈNE DU JOUR, SANS TÉLÉPHONE — `src/lib/direct/scene-du-jour.ts` (`docs/univers/scene-du-jour.md`).
//
// Ce qui se vérifie ici :
//   · les gestes pour entrer : ceux du salon du duo (mêmes clés), en un toucher ;
//   · « Qui la voit » : tous ses amis par défaut, ou seulement une à cinq personnes ;
//   · les entrées : une par ami (la dernière gagne), dans l'ordre ;
//   · l'ordre de l'onglet : les scènes où l'on n'est pas encore entré d'abord ;
//   · 21 h, heure de Paris (l'heure d'hiver et l'heure d'été) ;
//   · les mots : ni « exemple », ni accord au masculin ou au féminin.
//
//   node scripts/verifier-scene-du-jour.mjs
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
const js = ts.transpileModule(readFileSync("src/lib/direct/scene-du-jour.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const boite = { exports: {} };
new Function("exports", "module", "require", js)(boite.exports, boite, (x) => {
  throw new Error(`import inattendu : ${x}`);
});
const S = boite.exports;

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// ═══ LES GESTES ═══
const salon = readFileSync("src/lib/direct/salon.ts", "utf8");
ok(S.GESTES_SCENE.length >= 6 && S.GESTES_SCENE.length <= 8, `entre six et huit gestes (${S.GESTES_SCENE.length})`);
ok(S.GESTES_SCENE.every((g) => salon.includes(`cle: "${g.cle}"`)), "chaque geste est un geste du salon du duo (même clé)");
ok(S.gesteValide("cafe") === "cafe" && S.gesteValide("clip") === null && S.gesteValide(undefined) === null, "un geste inconnu est refusé");

// ═══ QUI LA VOIT ═══
const a = "11111111-1111-1111-1111-111111111111";
const b = "22222222-2222-2222-2222-222222222222";
ok(S.pourLu(undefined) === "amis" && S.pourLu("amis") === "amis" && S.pourLu([]) === "amis", "par défaut : tous ses amis");
ok(JSON.stringify(S.pourLu([a, a, "pas-un-id", b])) === JSON.stringify([a, b]), "« Seulement… » : des identifiants, sans doublon");
const six = Array.from({ length: 7 }, (_, i) => `${i}1111111-1111-1111-1111-111111111111`);
ok(S.pourLu(six).length === 5, "« Seulement… » : cinq personnes au plus");
ok(S.voitLaScene("amis", b) && S.voitLaScene([a], a) && !S.voitLaScene([a], b), "un ami hors de « Seulement… » ne la voit pas");

// ═══ LES ENTRÉES ═══
const e = (cle, le) => ({ de: { cle }, le });
const r = S.entreesRangees([e("sam", "2026-12-09T09:00:00Z"), e("ines", "2026-12-09T08:00:00Z"), e("sam", "2026-12-09T10:00:00Z")]);
ok(r.length === 2 && r[0].de.cle === "ines" && r[1].le === "2026-12-09T10:00:00Z", "une entrée par ami, la dernière gagne, dans l'ordre");

// ═══ L'ORDRE DE L'ONGLET ═══
const sc = (cle, le, o = {}) => ({ de: { cle }, le, entrees: o.dedans ? [{ moi: true, de: { cle: "moi" }, le }] : [], ...(o.prive ? { prive: true } : {}) });
const ordre = S.scenesRangees([sc("a", "2026-12-09T07:00:00Z", { dedans: true }), sc("b", "2026-12-09T08:00:00Z"), sc("c", "2026-12-09T06:00:00Z", { prive: true }), sc("d", "2026-12-09T09:00:00Z")]).map((x) => x.de.cle);
ok(ordre.join() === "c,d,b,a", `pas encore entré d'abord, « Rien que pour toi » devant, puis les plus récentes (${ordre.join()})`);

// ═══ 21 H, HEURE DE PARIS ═══
ok(S.SCENE.heureClip === 21, "le clip est à 21 h");
ok(!S.apresLeClip(new Date("2026-12-09T19:59:00Z")) && S.apresLeClip(new Date("2026-12-09T20:00:00Z")), "en hiver, 21 h à Paris = 20 h UTC");
ok(!S.apresLeClip(new Date("2026-07-09T18:59:00Z")) && S.apresLeClip(new Date("2026-07-09T19:00:00Z")), "en été, 21 h à Paris = 19 h UTC");
ok(!S.apresLeClip(new Date("2026-12-09T23:30:00Z")), "après minuit à Paris, une nouvelle journée commence");

// ═══ 🎲 DÉCORS ET ENVIES (lot SC5) ═══
ok(S.decorValide("parc") === "parc" && S.decorValide("lune") === "lune" && S.decorValide("couette") === "couette" && S.decorValide("mars") === null && S.decorValide(undefined) === null, "un décor de la liste (photo, ou ancien univers dessiné), sinon rien");
ok([0, 0.3, 0.99].every((h) => S.autreDecor("parc", h) !== "parc" && S.decorValide(S.autreDecor("parc", h))), "🎲 donne toujours un autre décor");
ok(S.envieValide("rire") === "rire" && S.envieValide("seduire") === null && S.envieDe(null) === null && S.envieDe("fete")?.e === "🎉", "une envie de la liste, sinon rien");
ok(S.ENVIES_SCENE.length === 7, "sept envies, comme la maquette");

// ═══ 🎬 LA SCÈNE MISE EN SCÈNE (lot SM1, maquette v3 du 10 décembre 2026) ═══
ok(S.DECORS_SCENE.length === 8 && S.DECORS_SCENE.every((d) => d.surprises.length >= 2 && d.surprises[0] === ""), "huit univers, chacun avec sa scène de base et au moins une surprise");
ok(["joie", "rire", "normal", "euphorie", "amour", "grimace", "tete", "tristesse", "colere"].every((h) => S.decorValide(S.UNIVERS_DE_L_HUMEUR[h])), "chaque humeur a son univers de départ");
ok(S.UNIVERS_DE_L_HUMEUR.amour === "rooftop" && S.UNIVERS_DE_L_HUMEUR.tete === "bureau" && S.UNIVERS_DE_L_HUMEUR.tristesse === "chambre" && S.UNIVERS_DE_L_HUMEUR.normal === "cuisine", "📸 « Amour » ouvre le rooftop, « Oh non » le bureau, la tristesse la chambre, Normal la cuisine");
ok(Object.values(S.UNIVERS_DE_L_HUMEUR).every((k) => S.estDecorPhoto(k)), "📸 chaque humeur part d'un décor photo");

// ═══ 📸 LES DÉCORS PHOTO (12 décembre 2026, cahier § 10) ═══
ok(S.DECORS_PHOTO.length === 16, "seize décors photo");
ok(["principal", "flash", "imaginaire"].every((st) => S.DECORS_PHOTO.some((d) => d.style === st)), "les trois niveaux de style ont leurs décors");
ok(S.DECORS_PHOTO.every((d) => d.places.length >= 3 && d.places.every((p) => p.x > 0 && p.x < 1 && p.bas > p.h && p.bas <= 1 && p.h > 0.1 && p.h < 0.4)), "chaque décor a au moins trois places, dans l'image");
ok(S.DECORS_PHOTO.every((d) => d.places.every((p, i) => d.places.every((q, j) => i === j || Math.abs(p.x - q.x) >= 0.3))), "deux places d'un décor sont assez écartées pour deux figurines");
ok(S.DECORS_PHOTO.every((d) => existsSync(new URL(`../public/collection/decors/${d.cle}.webp`, import.meta.url))), "chaque décor a sa version vide");
ok(S.decorPhotoDe("piece").cle === "coloc" && S.decorPhotoDe("couette").cle === "chambre" && S.decorPhotoDe(null).cle === "coloc" && S.decorPhotoDe("plage").cle === "plage", "un ancien univers dessiné a son décor photo");
ok(S.imageDecorVide("fete") === "/collection/decors/soiree.webp", "la version vide d'un décor");
ok(S.placeDuDecor("coloc", 1) === S.DECORS_PHOTO[0].places[1] && [3, 4, 5, 6].every((n) => { const p = S.placeDuDecor("coloc", n); return p.x >= 0.1 && p.x <= 0.9; }), "au-delà de ses places, les amis se serrent dans l'image");
ok(S.decorDe("lune").surprises.length === 1 && S.surpriseLue(2, "lune") === 0, "un décor photo n'a pas de surprise");
ok(S.surpriseLue(2, "nuit") === 2 && S.surpriseLue(2, "cuisine") === 0 && S.surpriseLue(-1, "nuit") === 0 && S.surpriseLue("x", "parc") === 0 && S.surpriseLue(1, null) === 1, "une surprise de l'univers, sinon la scène de base");
ok(S.effetValide("neon") === "neon" && S.effetValide("feu") === null, "un effet de la liste, sinon rien");
ok(S.phraseLue("  Café <b>d’abord</b>\n ") === "Café  b d’abord /b".replace(/\s+/g, " ") && S.phraseLue("x".repeat(80)).length === S.PHRASE_SCENE_MAX && S.phraseLue(null) === "", "la phrase : une ligne, sans balise, 40 signes au plus");

// ═══ 🎥 LE STUDIO POUR LA SCÈNE (lot SC5b) ═══
ok(S.SCENE.videoMax === 15, "15 s au plus pour la scène");
ok(S.adresseStudioScene("moi") === "/collection/creer-video?scene=moi" && S.SCENE_STUDIO.test("moi") && S.SCENE_STUDIO.test("0123456789abcdef") && !S.SCENE_STUDIO.test("../x") && !S.SCENE_STUDIO.test(""), "le studio s'ouvre pour « moi » ou une clé de profil, rien d'autre");
ok(S.PHRASES_SCENE.studioEnvoyer("toi") === "🎭 Mettre dans ma scène" && S.PHRASES_SCENE.studioEnvoyer("Léa") === "🎭 Entrer dans la scène de Léa", "le bouton du studio dit où elle va");

// ═══ LES MOTS ═══
const mots = [
  ...Object.values(S.PHRASES_SCENE).map((v) => (typeof v === "function" ? v(["Sam", "Inès"]) : v)),
  ...Object.values(S.notifNouvelleScene("Léa", "😄")),
  ...Object.values(S.notifEntree("Sam", "☕")),
  ...S.DECORS_SCENE.map((d) => d.nom),
  ...S.ENVIES_SCENE.map((e) => e.nom),
  ...S.DECORS_SCENE.flatMap((d) => d.surprises),
  ...S.PHRASES_PROPOSEES,
  ...S.EFFETS_SCENE.map((e) => e.nom),
];
ok(mots.every((t) => !/exemple/i.test(t)), "jamais le mot « exemple »");
const GENRE = /\b(entrée?s?|venue?s?|seule?|content[e]?|heureu(x|se)|lui|elle)\b/i;
ok(mots.every((t) => !GENRE.test(t.replace(/Entre dans|Entrer dans|entrer dans|entre dans/gi, ""))), `aucun accord au masculin ou au féminin (${mots.filter((t) => GENRE.test(t.replace(/Entre dans|Entrer dans|entrer dans|entre dans/gi, ""))).join(" | ") || "aucun"})`);
ok(S.listePrenoms(["Sam"]) === "Sam" && S.listePrenoms(["Sam", "Inès"]) === "Sam et Inès" && S.listePrenoms(["Sam", "Inès", "Hugo"]) === "Sam, Inès et Hugo", "les prénoms se lisent");

// 💬 (lot FA2) les mots sous une scène
ok(S.motSceneLu("  Trop <b>beau</b>   ce parc ") === "Trop bbeau/b ce parc" && S.motSceneLu("x".repeat(200)).length === S.MOT_SCENE_MAX && S.motSceneLu(42) === "", "un mot : une ligne, sans balise, 80 caractères au plus");
ok(!/exemple/i.test(Object.values(S.notifMot("Sam")).join(" ")), "la notification d'un mot, sans « exemple »");

// 🧍 (lot SM2) les poses de scène : six, et chaque scène en prend une de la liste (ou le fauteuil)
ok(S.POSES_SCENE.length === 6 && S.poseSceneValide("danse") && !S.poseSceneValide("marche-1"), "six poses de scène");
const humeurs = Object.keys(S.UNIVERS_DE_L_HUMEUR);
const toutes = S.DECORS_SCENE.flatMap((d) => d.surprises.map((_, n) => humeurs.map((h) => S.poseDeScene(d.cle, n, h)))).flat().filter(Boolean);
ok(toutes.every((p) => p === null || S.poseSceneValide(p)), "chaque scène : une pose de scène, ou le fauteuil");
ok(toutes.every((p) => S.POSES_SCENE.includes(p)), "une scène ne demande qu'une pose de scène");
ok(S.poseDeScene("coloc", 0, "tete") === "debout" && S.poseDeScene("soiree", 0, "euphorie") === "danse" && S.poseDeScene("plage", 0, "rire") === "bras-leves", "📸 debout à sa place, la danse quand l'humeur est joyeuse, les bras levés quand elle rit");
const posesEssai = readFileSync(new URL("../src/lib/direct/poses-figurine.ts", import.meta.url), "utf8");
ok(S.POSES_SCENE.every((p) => posesEssai.includes(`cle: "${p}"`)), "chaque pose de scène se fabrique (une pose de l'essai)");

// 📷 (lot SM3) la photo d'ici et sa voix : des noms tirés au sort, rien d'autre ; 5 s au plus
ok(S.nomPhotoIci("ici-abcde12345.jpg") === "ici-abcde12345.jpg" && !S.nomPhotoIci("../x/ici-abcde12345.jpg") && !S.nomPhotoIci("ici-abc.jpg"), "le nom d'une photo d'ici");
ok(S.voixLue({ nom: "voix-abcde12345.m4a", duree: 3.24 })?.duree === 3.2 && !S.voixLue({ nom: "voix-abcde12345.m4a", duree: 8 }) && !S.voixLue({ nom: "voix-abcde12345.exe", duree: 2 }) && !S.voixLue({ nom: "voix-abcde12345.webm", duree: 0.2 }), "sa voix : un son de 0,5 à 5 s");

// 🎵 (lot SM4) une vraie musique libre de droits par humeur, chacune légère et citée dans SOURCES.md
const dossierMusiques = new URL("../public/collection/musiques/", import.meta.url);
const sources = readFileSync(new URL("SOURCES.md", dossierMusiques), "utf8");
for (const h of humeurs) {
  let taille = 0;
  try {
    taille = statSync(new URL(`${h}.mp3`, dossierMusiques)).size;
  } catch {}
  ok(taille > 50_000 && taille < 600_000, `la musique de « ${h} » est là et légère (${Math.round(taille / 1000)} ko)`);
  ok(sources.includes(`| ${h}.mp3 |`) && /CC0/.test(sources), `la musique de « ${h} » est citée, CC0`);
}
const musique = readFileSync(new URL("../src/app/collection/musique-scene.ts", import.meta.url), "utf8");
ok(humeurs.every((h) => musique.includes(`"${h}"`)), "chaque humeur de la scène a son morceau dans musique-scene.ts");

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
