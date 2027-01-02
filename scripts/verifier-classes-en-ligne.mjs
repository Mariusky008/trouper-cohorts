// 🎨 LES COULEURS SONT-ELLES PARTIES AVEC LA PAGE ? À lancer après une mise en ligne :
//   node scripts/verifier-classes-en-ligne.mjs https://www.clikme.fr/essai-chasse src/app/essai-chasse
// Lit les classes de Tailwind écrites entre crochets dans un dossier, et les cherche dans les feuilles de style de la vraie page. Le 2 janvier
// 2027, elles manquaient toutes : `scripts/styles-toujours-frais.cjs`.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const [adresse, dossier] = process.argv.slice(2);
if (!adresse || !dossier) {
  console.error("Il faut une adresse et un dossier.");
  process.exit(2);
}
const page = await (await fetch(adresse)).text();
const feuilles = [...new Set(page.match(/\/_next\/static\/css\/[^"']+\.css/g) ?? [])];
const css = (await Promise.all(feuilles.map(async (f) => (await fetch(new URL(f, adresse))).text()))).join("\n").replaceAll("\\", "");
const texte = readdirSync(dossier, { recursive: true })
  .filter((f) => /\.tsx$/.test(String(f)))
  .map((f) => readFileSync(path.join(dossier, String(f)), "utf8"))
  .join("\n");
const classes = [...new Set(texte.match(/(?<![\w:/-])(?:bg|text)-\[(?:#[0-9a-f]{6}|[\d.]+(?:rem|px))\](?![/\w])/g) ?? [])];
const absentes = classes.filter((c) => !css.includes(`.${c}`));
console.log(`${feuilles.length} feuille(s), ${classes.length} classes cherchées, ${absentes.length} absente(s) ${absentes.slice(0, 8).join(" ")}`);
process.exit(absentes.length || !feuilles.length || !classes.length ? 1 : 0);
