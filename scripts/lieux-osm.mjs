// 📍 LES LIEUX D'OPENSTREETMAP, RANGÉS CHEZ NOUS (les bons plans des figurines, lot BP1 ; `docs/univers/bons-plans.md`).
//
// Décidé par le propriétaire le 17 décembre 2026 : la liste « 📍 Où es-tu ? » vient d'OpenStreetMap, téléchargée une fois
// (puis une fois par mois), et rangée en petits fichiers statiques `public/lieux/<i>_<j>.json` (une tuile de 0,05°). Le
// téléphone lit la tuile où il se trouve : 0 €, aucune limite d'appels, aucun calcul sur Vercel.
//
// (🔁 18 décembre 2026 : les serveurs publics d'Overpass n'ont pas tenu deux soirs de suite, 502 et réponses coupées même
// sur la mer, et la passe dépassait 2 h 30. On ne leur demande plus rien : le travail GitHub télécharge l'extrait France
// de Geofabrik, un seul fichier mis à jour chaque jour, le filtre avec `osmium`, et ce script lit le résultat.)
//
// Il tourne dans GitHub (`.github/workflows/clikme-lieux-osm.yml`), à la main ou le 1er de chaque mois :
//
//   osmium tags-filter france-latest.osm.pbf nwr/amenity=… nwr/shop=bakery,pastry -o lieux.osm.pbf
//   osmium export lieux.osm.pbf -f geojsonseq --add-unique-id=type_id -o lieux.geojsonseq
//   node scripts/lieux-osm.mjs lieux.geojsonseq                      → toute la France, remplace les tuiles
//   node scripts/lieux-osm.mjs lieux.geojsonseq --zone 48.8,2.3,48.9,2.4   → un seul rectangle (sud,ouest,nord,est), sans rien effacer
//
// Il garde les cafés, restos, bars, glaciers, boulangeries et marchés qui ont un nom.
// Les données sont © les contributeurs d'OpenStreetMap, sous licence ODbL : l'écran le dit sous la liste.
import { createReadStream, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline";

const TUILE_DEG = 0.05; // (le même que `TUILE_DEG` de `src/lib/direct/bons-plans.ts`)
const DOSSIER = path.join("public", "lieux");
// (une passe complète qui trouve moins que ça s'est mal passée, fichier tronqué ou filtre cassé : on ne remplace rien)
const MINIMUM_FRANCE = Number(process.env.LIEUX_MINIMUM || 20000);

// Les étiquettes d'OpenStreetMap → les types de `TYPES_LIEU`. (le filtre `osmium` du travail GitHub reprend ces clés)
const TYPE = {
  cafe: "cafe",
  restaurant: "restaurant",
  food_court: "restaurant",
  fast_food: "rapide",
  bar: "bar",
  pub: "bar",
  biergarten: "bar",
  ice_cream: "glacier",
  bakery: "boulangerie",
  pastry: "boulangerie",
  marketplace: "marche",
};

const fichier = process.argv[2];
if (!fichier || fichier.startsWith("--")) throw new Error("node scripts/lieux-osm.mjs <lieux.geojsonseq> [--zone sud,ouest,nord,est]");
const iz = process.argv.indexOf("--zone");
const zone = iz > 0 ? process.argv[iz + 1].split(",").map(Number) : null;
if (zone && (zone.length !== 4 || zone.some((x) => !Number.isFinite(x)))) throw new Error("--zone sud,ouest,nord,est");

const nomPropre = (v) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
const arrondi = (x) => Math.round(x * 1e5) / 1e5;

// (le centre d'un lieu dessiné en surface ou en ligne : le milieu de son rectangle, comme le « center » d'Overpass)
function centre(g) {
  if (!g) return null;
  if (g.type === "Point") return [g.coordinates[1], g.coordinates[0]];
  let s = Infinity, w = Infinity, n = -Infinity, e = -Infinity;
  const parcourir = (c) => {
    if (typeof c[0] === "number") {
      if (c[0] < w) w = c[0];
      if (c[0] > e) e = c[0];
      if (c[1] < s) s = c[1];
      if (c[1] > n) n = c[1];
    } else for (const x of c) parcourir(x);
  };
  parcourir(g.coordinates);
  return Number.isFinite(s) ? [(s + n) / 2, (w + e) / 2] : null;
}

const tuiles = new Map();
let total = 0;
const lignes = readline.createInterface({ input: createReadStream(fichier, "utf8"), crlfDelay: Infinity });
for await (const brute of lignes) {
  // (geojsonseq : une entité par ligne, parfois précédée du séparateur RS)
  const ligne = brute.replace(/^\u001e/, "").trim();
  if (!ligne) continue;
  const f = JSON.parse(ligne);
  const t = f.properties ?? {};
  const type = TYPE[t.amenity] ?? TYPE[t.shop];
  const nom = nomPropre(t.name);
  const c = centre(f.geometry);
  if (!type || !nom || !c) continue;
  const [lat, lon] = c;
  if (zone && !(lat >= zone[0] && lat < zone[2] && lon >= zone[1] && lon < zone[3])) continue;
  // (`--add-unique-id=type_id` : « n123 », « w456 », « r789 », les mêmes identifiants qu'avant ; une surface sort en
  // « a<k> » : k pair = le chemin k/2, k impair = la relation (k-1)/2, et la même surface sort parfois aussi en ligne)
  let id = String(f.id ?? "");
  const a = /^a(\d+)$/.exec(id);
  if (a) id = BigInt(a[1]) % 2n ? `r${(BigInt(a[1]) - 1n) / 2n}` : `w${BigInt(a[1]) / 2n}`;
  if (!/^[nwr]\d+$/.test(id)) continue;
  const cle = `${Math.floor(lat / TUILE_DEG)}_${Math.floor(lon / TUILE_DEG)}`;
  if (!tuiles.has(cle)) tuiles.set(cle, new Map());
  const m = tuiles.get(cle);
  if (!m.has(id)) total++;
  m.set(id, [id, nom, type, arrondi(lat), arrondi(lon)]);
}

if (!total) throw new Error("Aucun lieu trouvé : rien n'est remplacé.");
if (!zone && total < MINIMUM_FRANCE) throw new Error(`Seulement ${total} lieux pour toute la France : rien n'est remplacé.`);
mkdirSync(DOSSIER, { recursive: true });
// (une passe complète remplace tout ; un essai sur une zone n'efface rien)
if (!zone) for (const f of readdirSync(DOSSIER)) if (/^-?\d+_-?\d+\.json$/.test(f)) rmSync(path.join(DOSSIER, f));
for (const [cle, m] of tuiles) {
  const l = [...m.values()].sort((a, b) => a[0].localeCompare(b[0]));
  writeFileSync(path.join(DOSSIER, `${cle}.json`), JSON.stringify({ v: 1, l }));
}
if (!zone)
  writeFileSync(
    path.join(DOSSIER, "a-propos.json"),
    JSON.stringify({ source: "© les contributeurs d'OpenStreetMap (ODbL)", le: new Date().toISOString().slice(0, 10), lieux: total, tuiles: tuiles.size }, null, 1) + "\n",
  );
console.log(`✓ ${total} lieux dans ${tuiles.size} tuiles (${DOSSIER})`);
