// 📍 LES LIEUX D'OPENSTREETMAP, RANGÉS CHEZ NOUS (les bons plans des figurines, lot BP1 ; `docs/univers/bons-plans.md`).
//
// Décidé par le propriétaire le 17 décembre 2026 : la liste « 📍 Où es-tu ? » vient d'OpenStreetMap, téléchargée une fois
// (puis une fois par mois), et rangée en petits fichiers statiques `public/lieux/<i>_<j>.json` (une tuile de 0,05°). Le
// téléphone lit la tuile où il se trouve : 0 €, aucune limite d'appels, aucun calcul sur Vercel.
//
// Ce script interroge l'API Overpass d'OpenStreetMap, morceau de France par morceau de France (un à la fois, avec une pause,
// comme le demandent ses règles d'usage), et garde les cafés, restos, bars, glaciers, boulangeries et marchés qui ont un nom.
// Il tourne dans GitHub (`.github/workflows/clikme-lieux-osm.yml`), à la main ou le 1er de chaque mois.
//
//   node scripts/lieux-osm.mjs                       → toute la France métropolitaine et la Corse
//   node scripts/lieux-osm.mjs --zone 48.8,2.3,48.9,2.4   → un seul rectangle (sud,ouest,nord,est), pour essayer
//
// Les données sont © les contributeurs d'OpenStreetMap, sous licence ODbL : l'écran le dit sous la liste.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const TUILE_DEG = 0.05; // (le même que `TUILE_DEG` de `src/lib/direct/bons-plans.ts`)
const DOSSIER = path.join("public", "lieux");
const OVERPASS = process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";
const PAUSE_MS = Number(process.env.LIEUX_PAUSE_MS || 8000);

// Les étiquettes d'OpenStreetMap → les types de `TYPES_LIEU`.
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

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

function rectangles() {
  const i = process.argv.indexOf("--zone");
  if (i > 0) {
    const z = process.argv[i + 1].split(",").map(Number);
    if (z.length !== 4 || z.some((x) => !Number.isFinite(x))) throw new Error("--zone sud,ouest,nord,est");
    return [z];
  }
  // (la France métropolitaine et la Corse, en carrés de 2° ; le filtre « FR » de la requête écarte les voisins)
  const r = [];
  for (let s = 41; s < 51.5; s += 2) for (let w = -5.5; w < 10; w += 2) r.push([s, w, Math.min(s + 2, 51.5), Math.min(w + 2, 10)]);
  return r;
}

function requete([s, w, n, e]) {
  const b = `${s},${w},${n},${e}`;
  return `[out:json][timeout:600];
area["ISO3166-1"="FR"][admin_level=2]->.fr;
(
  nwr["amenity"~"^(cafe|restaurant|food_court|fast_food|bar|pub|biergarten|ice_cream|marketplace)$"]["name"](area.fr)(${b});
  nwr["shop"~"^(bakery|pastry)$"]["name"](area.fr)(${b});
);
out center tags;`;
}

// (un carré trop chargé, comme Paris et l'Île-de-France, fait tomber Overpass en 502 ou 504 : après trois échecs, on le
// coupe en quatre et on demande chaque quart à part, jusqu'à des carrés de 0,5°)
const ESSAIS_AVANT_COUPE = 3;
const COTE_MIN = 0.5;

async function interroger(rect) {
  const [s, w, n, e] = rect;
  const coupable = n - s > COTE_MIN && e - w > COTE_MIN;
  const essais = coupable ? ESSAIS_AVANT_COUPE : 6;
  for (let essai = 1; essai <= essais; essai++) {
    const r = await fetch(OVERPASS, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "clikme-lieux/1 (github actions)" },
      body: new URLSearchParams({ data: requete(rect) }),
    }).catch((e) => ({ ok: false, status: 0, statusText: String(e) }));
    if (r.ok) return (await r.json()).elements ?? [];
    // (429 ou 504 : le serveur est chargé ; on attend au moins 30 s, comme le demandent ses règles)
    console.log(`  ${rect.join(",")} : ${r.status} ${r.statusText ?? ""}, nouvel essai ${essai} dans ${30 * essai} s`);
    await attendre(30_000 * essai);
  }
  if (!coupable) throw new Error(`Overpass ne répond pas pour ${rect.join(",")}`);
  const ms = (s + n) / 2;
  const mw = (w + e) / 2;
  const quarts = [
    [s, w, ms, mw],
    [s, mw, ms, e],
    [ms, w, n, mw],
    [ms, mw, n, e],
  ];
  console.log(`  ${rect.join(",")} : coupé en quatre`);
  const tout = [];
  for (const q of quarts) {
    await attendre(PAUSE_MS);
    tout.push(...(await interroger(q)));
  }
  return tout;
}

const nomPropre = (v) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
const arrondi = (x) => Math.round(x * 1e5) / 1e5;

const tuiles = new Map();
let total = 0;
const rects = rectangles();
for (const [k, rect] of rects.entries()) {
  const elements = await interroger(rect);
  let gardes = 0;
  for (const el of elements) {
    const t = el.tags ?? {};
    const type = TYPE[t.amenity] ?? TYPE[t.shop];
    const nom = nomPropre(t.name);
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (!type || !nom || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const id = `${el.type[0]}${el.id}`;
    const cle = `${Math.floor(lat / TUILE_DEG)}_${Math.floor(lon / TUILE_DEG)}`;
    if (!tuiles.has(cle)) tuiles.set(cle, new Map());
    tuiles.get(cle).set(id, [id, nom, type, arrondi(lat), arrondi(lon)]);
    gardes++;
  }
  total += gardes;
  console.log(`${k + 1}/${rects.length} ${rect.join(",")} : ${gardes} lieux`);
  if (k < rects.length - 1) await attendre(PAUSE_MS);
}

if (!total) throw new Error("Aucun lieu reçu : rien n'est remplacé.");
mkdirSync(DOSSIER, { recursive: true });
// (une passe complète remplace tout ; un essai sur une zone n'efface rien)
if (!process.argv.includes("--zone")) for (const f of readdirSync(DOSSIER)) if (/^-?\d+_-?\d+\.json$/.test(f)) rmSync(path.join(DOSSIER, f));
for (const [cle, m] of tuiles) {
  const l = [...m.values()].sort((a, b) => a[0].localeCompare(b[0]));
  writeFileSync(path.join(DOSSIER, `${cle}.json`), JSON.stringify({ v: 1, l }));
}
writeFileSync(
  path.join(DOSSIER, "a-propos.json"),
  JSON.stringify({ source: "© les contributeurs d'OpenStreetMap (ODbL)", le: new Date().toISOString().slice(0, 10), lieux: total, tuiles: tuiles.size }, null, 1) + "\n",
);
console.log(`✓ ${total} lieux dans ${tuiles.size} tuiles (${DOSSIER})`);
