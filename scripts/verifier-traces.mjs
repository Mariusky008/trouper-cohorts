// 📦 CE QUE CHAQUE FONCTION EMPORTE — à lancer après `npm run build`.
//
// Vercel garde les fonctions de chaque déploiement, et l'offre gratuite n'en stocke que 10 Go (« Functions
// Storage »). Le 14 décembre 2026, ils étaient pleins : 32 fonctions emportaient tout `public/` (100 Mo chacune),
// et 178 emportaient sharp en double. Ce script lit les traces de Next (`.next/server/**/*.nft.json`), écrit le bilan
// dans le résumé de la CI, et échoue si l'un des deux gaspillages revient :
//   · une fonction qui emporte plus de `TRACES_PUBLIC_MAX_MO` de `public/` (30 Mo par défaut) : un code serveur lit
//     `public/` par un chemin calculé sans passer par `lireFichierPublic` (`src/lib/fichier-public.ts`) ;
//   · une fonction qui emporte la version musl de sharp (voir `outputFileTracingExcludes`, `next.config.ts`).
//
//   node scripts/verifier-traces.mjs
import { appendFileSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";

const RACINE = process.cwd();
const PUBLIC_MAX = Number(process.env.TRACES_PUBLIC_MAX_MO || 30) * 1e6;

function traces(dossier) {
  const out = [];
  for (const e of readdirSync(dossier, { withFileTypes: true })) {
    const p = join(dossier, e.name);
    if (e.isDirectory()) out.push(...traces(p));
    else if (e.name.endsWith(".nft.json")) out.push(p);
  }
  return out;
}

const tailles = new Map();
function taille(p) {
  if (!tailles.has(p)) {
    try {
      tailles.set(p, statSync(p).size);
    } catch {
      tailles.set(p, 0);
    }
  }
  return tailles.get(p);
}

const mo = (o) => `${(o / 1e6).toFixed(1)} Mo`;
const fautes = [];
const routes = [];
for (const t of traces(join(RACINE, ".next", "server"))) {
  const route = relative(join(RACINE, ".next", "server"), t).replace(/\.nft\.json$/, "");
  const fichiers = JSON.parse(readFileSync(t, "utf8")).files.map((f) => relative(RACINE, normalize(join(dirname(t), f))));
  const total = fichiers.reduce((s, f) => s + taille(f), 0);
  const pub = fichiers.filter((f) => f.startsWith("public/")).reduce((s, f) => s + taille(f), 0);
  routes.push({ route, total });
  if (pub > PUBLIC_MAX) fautes.push(`${route} emporte ${mo(pub)} de public/`);
  if (fichiers.some((f) => f.includes("linuxmusl"))) fautes.push(`${route} emporte sharp pour musl`);
}

routes.sort((a, b) => b.total - a.total);
const somme = routes.reduce((s, r) => s + r.total, 0);
const lignes = [
  `### 📦 Ce que les fonctions emportent : ${(somme / 1e9).toFixed(2)} Go pour ${routes.length} routes`,
  "",
  "(additionné route par route, avant que Vercel les regroupe ; le 14 décembre 2026 : 12,3 Go avant le ménage)",
  "",
  "| Route | Taille |",
  "|---|---|",
  ...routes.slice(0, 5).map((r) => `| \`${r.route}\` | ${mo(r.total)} |`),
  "",
  ...(fautes.length ? ["**❌ À corriger :**", ...fautes.slice(0, 20).map((f) => `- ${f}`)] : ["✅ Aucune fonction n'emporte `public/` en bloc ni sharp en double."]),
  "",
];
console.log(lignes.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lignes.join("\n") + "\n");
if (fautes.length) process.exit(1);
