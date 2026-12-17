// 📍 LES BONS PLANS DES FIGURINES (lot BP1, 17 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/bons-plans.ts`.
//
// Ce qui se vérifie ici : la tuile d'une position et ses voisines, la distance, les lieux proches (300 m, six au plus,
// les plus près d'abord), un lieu reçu (jamais de balise, un nom écrit à la main a son identifiant), l'avis facultatif,
// la position qui ne part jamais au serveur, et jamais « exemple » ni de voix de synthèse dans les mots montrés.
//
//   node scripts/verifier-bons-plans.mjs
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

const B = charger("src/lib/direct/bons-plans.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// (la tuile : 0,05° ; le même pas que le script qui les prépare)
ok(B.TUILE_DEG === 0.05 && /const TUILE_DEG = 0\.05;/.test(readFileSync("scripts/lieux-osm.mjs", "utf8")), "la tuile fait 0,05°, ici et dans scripts/lieux-osm.mjs");
ok(B.nomTuile(...B.indicesTuile(48.8566, 2.3522)) === "977_47", "Paris, place de l'Hôtel-de-Ville → la tuile 977_47");
ok(B.nomTuile(...B.indicesTuile(48.2, -4.48)) === "964_-90", "une longitude ouest donne un indice négatif");
ok(B.tuilesAutour(48.8766, 2.3766).length === 1, "au milieu d'une tuile, on ne lit qu'elle");
ok(B.tuilesAutour(48.8501, 2.3522).includes("976_47"), "près du bord sud, on lit aussi la tuile voisine");
const d = B.distanceM(48.8566, 2.3522, 48.8584, 2.2945);
ok(d > 4_200 && d < 4_300, "de l'Hôtel de Ville à la tour Eiffel : environ 4,2 km");

const tuile = {
  v: 1,
  l: [
    ["n1", "Café des Lilas", "cafe", 48.8567, 2.3523],
    ["n2", "Chez Mamie Rose", "restaurant", 48.857, 2.353],
    ["w3", "Loin d'ici", "bar", 48.87, 2.36],
    ["n4", "<b>Balise</b>", "bar", 48.8566, 2.3522],
    ["zz", "Mauvais identifiant", "bar", 48.8566, 2.3522],
    ["n1", "Café des Lilas", "cafe", 48.8567, 2.3523],
  ],
};
const p = B.lieuxProches([tuile, null, { l: "rien" }], 48.8566, 2.3522);
ok(p.length === 3 && p[0].id === "n4" && !p.some((x) => x.id === "w3"), "seulement les lieux à moins de 300 m, les plus près d'abord, sans doublon");
ok(p.every((x) => !/[<>]/.test(x.nom)), "un nom ne garde jamais de balise");
ok(!p.some((x) => x.nom === "Mauvais identifiant"), "un identifiant inconnu d'OpenStreetMap n'entre pas dans la liste");
ok(B.lieuxProches([{ v: 1, l: Array.from({ length: 20 }, (_, k) => [`n${k + 10}`, `Lieu ${k}`, "cafe", 48.8566 + k * 1e-5, 2.3522]) }], 48.8566, 2.3522).length === B.LIEUX_PROPOSES, "six lieux au plus");
ok(B.distanceLue(10) === "ici" && B.distanceLue(63) === "60 m", "« ici », puis arrondi à 10 m");

const e = B.lieuRecu({ nom: "  Le   Petit Zinc ", type: "bar" });
ok(e && e.id === "x-le-petit-zinc" && e.type === "autre" && e.nom === "Le Petit Zinc", "un lieu écrit à la main : son nom simplifié pour identifiant, type « Lieu »");
ok(B.lieuRecu({ id: "n42", nom: "Café", type: "cafe" })?.id === "n42", "un lieu d'OpenStreetMap garde son identifiant");
ok(B.lieuRecu({ id: "n42", nom: "Café", type: "piscine" })?.type === "autre", "un type inconnu devient « Lieu »");
ok(B.lieuRecu({ nom: "   " }) === null && B.lieuRecu({ nom: "!!!" }) === null && B.lieuRecu(null) === null, "pas de nom, pas de lieu");
ok(B.lieuRecu({ nom: "x".repeat(200) }).nom.length === B.NOM_LIEU_MAX, "60 signes au plus");
ok(B.avisValide("oui") === "oui" && B.avisValide("5 étoiles") === null, "l'avis : oui, bof ou non, jamais une note");
ok(B.AVIS.every((a) => B.NOMS_AVIS[a].choix && B.NOMS_AVIS[a].pastille), "chaque avis a ses mots");
ok(Object.values(B.TYPES_LIEU).every((t) => t.e && t.nom), "chaque type de lieu a son émoji et son nom");

// (la position ne quitte jamais le téléphone : la feuille n'envoie que le lieu et l'avis)
const fil = readFileSync("src/app/collection/photo-commentee/fil-photos.tsx", "utf8");
const ouEsTu = readFileSync("src/app/collection/photo-commentee/ou-es-tu.tsx", "utf8");
ok(/\.\.\.\(lieu && !video \? \{ lieu, avis \} : \{\}\)/.test(fil), "« Publier » envoie le lieu et l'avis, rien d'autre");
ok(!/appeler|\/api\//.test(ouEsTu) && /fetch\(`\/lieux\/\$\{t\}\.json`\)/.test(ouEsTu), "« Où es-tu ? » ne lit que les fichiers statiques des lieux, jamais une route");
ok(/getCurrentPosition/.test(ouEsTu) && !/watchPosition/.test(ouEsTu), "la position est demandée une fois, au toucher, jamais suivie");

const montres = [...Object.values(B.PHRASES_BONS_PLANS), ouEsTu];
ok(montres.every((m) => !/exemple/i.test(m)), "jamais le mot « exemple »");
ok(!/speechSynthesis|SpeechSynthesis/.test(montres.join("\n")), "jamais de voix de synthèse");
ok(/OpenStreetMap/.test(B.PHRASES_BONS_PLANS.osm), "OpenStreetMap est cité sous la liste");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLes bons plans : tout est bon.");
process.exit(echecs ? 1 : 0);
