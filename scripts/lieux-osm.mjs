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
// (🔁 18 décembre 2026, le 2e lancement : overpass-api.de répondait 502 même sur la mer, il était surchargé. On passe d'un
// serveur public d'Overpass à l'autre au premier refus : les mêmes données, d'autres machines.)
// (`OVERPASS_URL` : un ou plusieurs serveurs, séparés par des virgules)
const SERVEURS = process.env.OVERPASS_URL
  ? process.env.OVERPASS_URL.split(",").map((x) => x.trim()).filter(Boolean)
  : ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
let serveur = 0;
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
  // (la France métropolitaine et la Corse, en carrés de 2° ; le filtre « France » de la requête écarte les voisins : la zone
  // de la relation 2202162 d'OpenStreetMap, lue par son numéro, bien moins lourde à trouver que par ses étiquettes)
  const r = [];
  for (let s = 41; s < 51.5; s += 2) for (let w = -5.5; w < 10; w += 2) r.push([s, w, Math.min(s + 2, 51.5), Math.min(w + 2, 10)]);
  return r;
}

function requete([s, w, n, e]) {
  const b = `${s},${w},${n},${e}`;
  return `[out:json][timeout:600];
area(id:3602202162)->.fr;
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
    const url = SERVEURS[serveur % SERVEURS.length];
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "clikme-lieux/1 (github actions)" },
      body: new URLSearchParams({ data: requete(rect) }),
      signal: AbortSignal.timeout(11 * 60_000),
    }).catch((e) => ({ ok: false, status: 0, statusText: String(e) }));
    if (r.ok) {
      const j = await r.json().catch(() => null);
      // (un serveur qui coupe la requête répond 200 avec une « remark » d'erreur et une liste vide : c'est un échec)
      if (j && !/runtime error|timed out|out of memory/i.test(String(j.remark ?? ""))) return j.elements ?? [];
    }
    // (429 ou 504 : le serveur est chargé ; on attend au moins 30 s, comme le demandent ses règles, et on passe au suivant)
    console.log(`  ${rect.join(",")} : ${r.status} ${r.statusText ?? ""} (${new URL(url).host}), nouvel essai ${essai} dans ${30 * essai} s`);
    serveur++;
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
// (🧱 un carré qui ne répond toujours pas n'arrête plus tout : on le note, on continue, et on le redemande à la fin, après
// une longue pause ; s'il manque encore, la PR le dit, et le passage du mois suivant le remplira)
const rates = [];
async function ranger(k, rect, elements) {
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
}
for (const [k, rect] of rects.entries()) {
  const elements = await interroger(rect).catch((e) => (console.log(`  ${String(e.message ?? e)} : on y revient à la fin`), null));
  if (elements) await ranger(k, rect, elements);
  else rates.push([k, rect]);
  if (k < rects.length - 1) await attendre(PAUSE_MS);
}
const manquent = [];
if (rates.length) {
  console.log(`${rates.length} carré(s) à redemander, dans 5 min`);
  await attendre(5 * 60_000);
  for (const [k, rect] of rates) {
    const elements = await interroger(rect).catch(() => null);
    if (elements) await ranger(k, rect, elements);
    else manquent.push(rect.join(","));
    await attendre(PAUSE_MS);
  }
}
if (manquent.length) console.log(`Toujours sans réponse : ${manquent.join(" ; ")}`);
// (plus d'un carré sur cinq manque : on ne remplace rien, le travail échoue)
if (manquent.length > rects.length / 5) throw new Error(`${manquent.length} carrés sur ${rects.length} sans réponse : rien n'est remplacé.`);

if (!total) throw new Error("Aucun lieu reçu : rien n'est remplacé.");
mkdirSync(DOSSIER, { recursive: true });
// (une passe complète remplace tout ; un essai sur une zone n'efface rien)
// (sauf les tuiles des carrés restés sans réponse : on garde celles du mois d'avant)
const dansUnManquant = (f) => {
  const [i, j] = f.replace(".json", "").split("_").map(Number);
  const lat = (i + 0.5) * TUILE_DEG;
  const lon = (j + 0.5) * TUILE_DEG;
  return manquent.some((m) => {
    const [s, w, n, e] = m.split(",").map(Number);
    return lat >= s && lat < n && lon >= w && lon < e;
  });
};
if (!process.argv.includes("--zone")) for (const f of readdirSync(DOSSIER)) if (/^-?\d+_-?\d+\.json$/.test(f) && !dansUnManquant(f)) rmSync(path.join(DOSSIER, f));
for (const [cle, m] of tuiles) {
  const l = [...m.values()].sort((a, b) => a[0].localeCompare(b[0]));
  writeFileSync(path.join(DOSSIER, `${cle}.json`), JSON.stringify({ v: 1, l }));
}
writeFileSync(
  path.join(DOSSIER, "a-propos.json"),
  JSON.stringify({ source: "© les contributeurs d'OpenStreetMap (ODbL)", le: new Date().toISOString().slice(0, 10), lieux: total, tuiles: tuiles.size, ...(manquent.length ? { manquent } : {}) }, null, 1) + "\n",
);
console.log(`✓ ${total} lieux dans ${tuiles.size} tuiles (${DOSSIER})`);
