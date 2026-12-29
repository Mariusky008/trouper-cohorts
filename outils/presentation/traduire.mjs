// 🌍 LA PRÉSENTATION EN TROIS LANGUES (28 décembre 2026) : docs/presentation.md.
// Le français est la source (`public/presentation/index.html`, `jeu.js`, `vivre.js`) ; ce script en tire `en.html`, `es.html` et
// leurs scripts (`jeu.en.js`…) avec les phrases de `textes.txt` (français | anglais | espagnol). Une phrase sans traduction
// arrête tout. Lancer : node outils/presentation/traduire.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { chaines, lisible, morceaux } from "./textes.mjs";

const ici = new URL("./", import.meta.url), page = new URL("../../public/presentation/", import.meta.url);
const lit = (n, d = page) => readFileSync(new URL(n, d), "utf8");
const DICO = new Map(lit("textes.txt", ici).split("\n").filter((l) => l.trim()).map((l) => {
  const [fr, en, es] = l.split(" | ").map((x) => x.trim());
  if (!en || !es) throw new Error(`Il manque une langue : ${l}`);
  return [fr, { en, es }];
}));
const MEMES = new Set(["ClikMe", "Élodie", "Kilian", "New York"]); // pareils dans les trois langues
const ENTETE = {
  en: { description: "Three minutes with Kilian and Élodie. Turn the sound on.", locale: "en_GB", bonjour: "Hello Jean-Philippe, I have just seen ClikMe." },
  es: { description: "Tres minutos con Kilian y Élodie. Active el sonido.", locale: "es_ES", bonjour: "Hola Jean-Philippe, acabo de ver ClikMe." },
};
const manque = new Set(), servis = new Set();
const traduit = (s, langue) => {
  let r = "", fin = 0;
  for (const [debut, m] of morceaux(s)) {
    const cle = m.trim(), t = DICO.get(cle);
    if (!t) { if (lisible(m) && !MEMES.has(cle)) manque.add(cle); continue; }
    servis.add(cle); r += s.slice(fin, debut) + m.replace(cle, () => t[langue]); fin = debut + m.length;
  }
  return r + s.slice(fin);
};
for (const langue of ["en", "es"]) {
  const E = ENTETE[langue];
  for (const f of ["jeu", "vivre"]) {
    const code = lit(`${f}.js`); let r = "", fin = 0;
    for (const [a, b, s, q] of chaines(code).sort((x, y) => x[0] - y[0])) { const t = traduit(s, langue); if (q !== "`" && t !== s && t.includes(q)) throw new Error(`Guillemet dans : ${t}`); r += code.slice(fin, a) + t; fin = b; }
    r += code.slice(fin);
    writeFileSync(new URL(`${f}.${langue}.js`, page), `// Fait par outils/presentation/traduire.mjs : ne pas modifier ici.\n${r.replace(encodeURIComponent("Bonjour Jean-Philippe, je viens de voir ClikMe."), encodeURIComponent(E.bonjour))}`);
  }
  const html = traduit(lit("index.html"), langue)
    .replace('lang="fr"', `lang="${langue}"`).replace("presentation/fr", `presentation/${langue}`).replaceAll("apercu.jpg", `apercu-${langue}.jpg`).replace("fr_FR", E.locale)
    .replace(/(property="og:title" content=")[^"]*/, (_, a) => a + DICO.get("Et si vos messages prenaient vie ?")[langue])
    .replace(/((?:property="og:description"|name="description") content=")[^"]*/g, (_, a) => a + E.description)
    .replace(/(src="(?:jeu|vivre))\.js/g, `$1.${langue}.js`);
  writeFileSync(new URL(`${langue}.html`, page), html);
}
if (manque.size) { console.error("Sans traduction :\n" + [...manque].join("\n")); process.exit(1); }
const vides = [...DICO.keys()].filter((k) => !servis.has(k));
if (vides.length) console.warn("Ne servent plus :\n" + vides.join("\n"));
console.log(`Anglais et espagnol à jour : ${servis.size} textes.`);
