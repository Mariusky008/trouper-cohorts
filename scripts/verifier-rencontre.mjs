// 🤝 LA RENCONTRE DU JOUR, SANS TÉLÉPHONE — `src/lib/direct/rencontre.ts` (`docs/univers/rencontre-du-jour.md`).
//
// Ce qui se vérifie ici : chaque thème a un vrai décor ; la phrase d'un camp, écrite par nous, toujours la même pour une
// personne ; qui passe d'abord (deux camps, quelque chose d'écrit, un futur pote) ; la paire, la même des deux côtés ;
// aucune phrase n'a d'accord en genre ni le mot interdit.
//
//   node scripts/verifier-rencontre.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const exige = createRequire(import.meta.url);
const ts = exige("typescript");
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
const R = charger("src/lib/direct/rencontre.ts");
const D = charger("src/lib/direct/decouvrir.ts");
const decors = readFileSync("src/lib/direct/scene-du-jour.ts", "utf8");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

ok(D.IDS_THEMES.every((t) => new RegExp(`cle: "${R.decorDeLaRencontre(t)}"`).test(decors)), "chaque thème a un des seize décors photo");
ok(R.decorDeLaRencontre("inconnu") === "cafe" && R.decorDeLaRencontre("toString") === "cafe", "un thème inconnu : le café");

const p = R.phraseDuCamp("Énorme", "abc:vid");
ok(p.includes("« Énorme »") && p === R.phraseDuCamp("Énorme", "abc:vid"), "la phrase d'un camp dit le camp, et reste la même pour une personne et une vidéo");
ok(new Set(["a", "b", "c", "d", "e", "f", "g", "h"].map((x) => R.phraseDuCamp("X", x))).size > 1, "… mais tous les Mini-moi ne disent pas la même");

const base = { ecrit: false, voix: false, jAiReagi: false, futurPote: false, passionCommune: false };
ok(R.scoreRencontre({ ...base, sonCamp: 1, monCamp: 2 }) > R.scoreRencontre({ ...base, sonCamp: 1, monCamp: 1 }), "deux camps passent avant le même camp");
ok(R.scoreRencontre({ ...base, sonCamp: 1, ecrit: true }) > R.scoreRencontre({ ...base, sonCamp: 1 }), "quelque chose d'écrit passe avant un camp seul");
ok(R.scoreRencontre({ ...base, sonCamp: 1, futurPote: true }) > R.scoreRencontre({ ...base, sonCamp: 1, ecrit: true }), "un futur pote passe d'abord");

ok(R.ensembleDe(1, 1) === "meme-camp" && R.ensembleDe(1, 2) === "deux-camps" && R.ensembleDe(undefined, 1) === null, "du même avis, pas du même avis, ou rien");
// 😂 rire à la même seconde : seulement deux vrais rires, à une seconde près ; la plus tôt des deux
ok(R.rireALaMemeSeconde([{ t: 161.4, sorte: "rire" }], [{ t: 160.9, sorte: "rire" }]) === 160, "deux rires à une seconde près : la seconde la plus tôt");
ok(R.rireALaMemeSeconde([{ t: 10, sorte: "rire" }], [{ t: 14, sorte: "rire" }]) === null, "deux rires trop loin : rien");
ok(R.rireALaMemeSeconde([{ t: 10, sorte: "coeur" }], [{ t: 10, sorte: "rire" }]) === null, "un cœur n'est pas un rire");
ok(R.rireALaMemeSeconde([{ t: 90, sorte: "rire" }, { t: 20, sorte: "rire" }], [{ t: 20.5, sorte: "rire" }, { t: 90, sorte: "rire" }]) === 20, "plusieurs moments : le premier");
ok(R.rireALaMemeSeconde([], [{ t: 3, sorte: "rire" }]) === null, "sans réaction : rien");
ok(R.PHRASES_RENCONTRE.rireEnsemble(161) === "😂 Vous avez ri à la même seconde · 2:41", "la phrase dit la seconde");
ok(R.idRencontre("aaaa", "bbbb") === R.idRencontre("bbbb", "aaaa"), "la paire est la même pour les deux");
ok(R.phraseRencontreLue("  trop   bien  ") === "trop bien" && R.phraseRencontreLue("x".repeat(200)).length === R.RENCONTRE.phraseMax, "la réplique, nettoyée, 70 signes au plus");

const textes = [...R.PHRASES_DU_CAMP, ...R.PHRASES_REPONDRE_RENCONTRE, ...Object.values(R.PHRASES_RENCONTRE).filter((x) => typeof x === "string")];
ok(!textes.some((t) => /exemple/i.test(t)), "jamais le mot « exemple »");
ok(!textes.some((t) => /\b(seul|seule|prêt|prête|proposé|proposée|venu|venue|content|contente)\b/i.test(t)), "aucun accord en genre dans les phrases");
ok(!textes.some((t) => /\d+ ?(%|personnes|fois)/.test(t)), "aucun chiffre inventé");

if (echecs) {
  console.error(`\n${echecs} échec(s).`);
  process.exit(1);
}
console.log("\nLa rencontre du jour tient.");
