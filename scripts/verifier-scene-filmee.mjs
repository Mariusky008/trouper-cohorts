// 👀 LA SCÈNE FILMÉE (« Ma vidéo » qui comprend la scène, lot L2), SANS TÉLÉPHONE NI MODÈLE — `src/lib/direct/scene-filmee.ts`.
//
// Ce qui se vérifie ici : la réponse du modèle triée (le rush déduit de la caméra et de la surface, jamais pris au modèle),
// les répliques sans accord en genre, sans « exemple », sans mot interdit ; la consigne ; les phrases.
//
//   node scripts/verifier-scene-filmee.mjs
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
const S = charger("src/lib/direct/scene-filmee.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// (des réponses du modèle comme celles de l'essai du 13 décembre 2026)
const rue = S.lireScene({
  elle_voit: "un trottoir arboré, des vitrines",
  camera: "avance",
  surface: "trottoir",
  zone_libre: { x0: 0.35, y0: 0.72, x1: 0.65, y1: 0.95 },
  lumiere: { direction: "dessus", couleur: "chaude" },
  repliques: ["Cinq kilomètres avec mes mini jambes, un vrai marathon !", "Je suis contente de sortir enfin", "Avenue privatisée pour notre balade !"],
  alertes: [],
});
ok(rue?.camera === "avance" && rue.surface === "sol", "la rue en marchant : caméra qui avance, au sol");
ok(rue?.rush === "lieu-dos", "la rue : elle trottine devant (rush déduit)");
ok(rue?.repliques.length === 2, "une réplique accordée en genre (« contente ») est retirée");
ok(rue?.lumiere.direction === "dessus" && rue.zone.y1 === 0.95, "la lumière et la zone gardées");

const table = S.lireScene({ elle_voit: "une table de café, deux tasses", camera: "fixe", surface: "table", rush: "assis qui parle", repliques: { humour: "Deux cafés pour moi ? Trop gentil !" }, alertes: ["alcool", "alcool", "n'importe quoi"] });
ok(table?.rush === "lieu-haut-parle", "la table : le rush vu d'en haut, même si le modèle dit « assis qui parle »");
ok(table?.repliques.length === 1, "répliques données en objet : lues aussi");
ok(JSON.stringify(table?.alertes) === '["alcool"]', "alertes : connues seulement, une fois chacune");

const canape = S.lireScene({ elle_voit: "un canapé gris, une table basse", camera: "fixe", surface: "canapé", repliques: [] });
ok(canape?.surface === "assise" && canape.rush === "lieu-assoit", "le canapé : elle s'assoit");
ok(S.rushesPossibles("fixe", "assise").map((r) => r.cle).join() === "lieu-assoit,lieu-assis", "le canapé : s'assoit et parle sur le siège possibles");
ok(S.rushesPossibles("avance", "sol").every((r) => r.camera === "avance"), "en marchant : seulement les rushes de marche");

const rien = S.lireScene({ elle_voit: "une pièce", camera: "tourne", surface: "plafond", zone_libre: { x0: 0.5, x1: 0.5 } });
ok(rien?.camera === "fixe" && rien.surface === "aucune" && rien.rush === null, "inconnu : fixe, aucune surface, aucun rush");
ok(rien?.zone.x1 - rien?.zone.x0 > 0.3, "zone vide : la zone du milieu");
ok(S.lireScene({ camera: "fixe" }) === null, "sans « elle voit » : rien");
ok(S.lireScene("texte") === null, "pas un objet : rien");
ok(S.lireScene({ elle_voit: "un exemple de salon" }) === null, "« exemple » dans ce qu'elle voit : rien");

ok(S.repliqueValide("On se pose deux minutes ici ?"), "une réplique simple passe");
ok(!S.repliqueValide("un deux trois quatre cinq six sept huit neuf dix onze douze treize"), "13 mots : refusée");
ok(!S.repliqueValide("Je suis prête pour la soirée"), "« prête » : refusée");
ok(!S.repliqueValide("Par exemple ici"), "« exemple » : refusée");
ok(!S.repliqueValide("connard"), "un mot interdit : refusée");

const c = S.consigneScene("Élodie<script>");
ok(c.includes("s'appelle Élodie") && !c.includes("<"), "la consigne : le prénom, nettoyé");
ok(/accord en genre/.test(c) && /JSON/.test(c), "la consigne : JSON, pas d'accord en genre");
ok(S.PHRASES_SCENE.elleVoit("un canapé") === "👀 Elle voit : un canapé", "« 👀 Elle voit : … »");
const phrases = JSON.stringify(S.PHRASES_SCENE);
ok(!/exemple/i.test(phrases) && !/\d/.test(phrases.replace(/18/g, "")), "phrases : jamais « exemple », aucun chiffre inventé");
ok(S.ANALYSES_PAR_JOUR > 0 && S.IMAGES_PAR_ANALYSE === 3, "une limite par jour, trois images");

// 📍 (lot L3) le lieu choisi à la main
ok(S.LIEUX_CHOISIS.map((l) => l.cle).join() === "marche,siege,table", "trois lieux : Je marche, Siège, Table");
ok(S.LIEUX_CHOISIS.every((l) => S.rushesPossibles(l.camera, l.surface).length > 0), "chaque lieu ouvre au moins un rush du lieu");
ok(S.lieuDeLaScene({ camera: "avance", surface: "sol" }) === "marche" && S.lieuDeLaScene({ camera: "fixe", surface: "table" }) === "table", "l'analyse retrouve le lieu");
ok(S.lieuDeLaScene({ camera: "fixe", surface: "aucune" }) === null, "rien de spécial : aucun lieu");
ok(!/exemple/i.test(JSON.stringify(S.LIEUX_CHOISIS)), "les noms des lieux sans « exemple »");

// ✋ (lot L4)
ok(/doigt/.test(S.PHRASES_SCENE.devantAide) && !/exemple/i.test(S.PHRASES_SCENE.devantAide), "l'aide du pinceau : au doigt, sans « exemple »");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLa scène filmée : tout est bon.");
process.exit(echecs ? 1 : 0);
