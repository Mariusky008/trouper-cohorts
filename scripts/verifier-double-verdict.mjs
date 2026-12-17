// 📸 LE DOUBLE VERDICT (lot DV1, 17 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/double-verdict.ts`.
//
// Ce qui se vérifie ici : la scène du modèle (ils parlent chacun leur tour, au moins quatre répliques, jamais un
// chiffre inventé, « je sais » sans source redevient « j'en pense »), les trois camps, la consigne (une scène, pas une
// fiche ; prudente avec les moins de 18 ans), et jamais « exemple » ni de voix de synthèse dans les mots montrés.
//
//   node scripts/verifier-double-verdict.mjs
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

const D = charger("src/lib/direct/double-verdict.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const r = (qui, texte, etiquette = "pense") => ({ qui, texte, etiquette });
const bonne = [
  r("ange", "Regarde cette croûte dorée, elle chante !", "vois"),
  r("démon", "Elle chante surtout « reviens demain »."),
  r("ange", "Une terrasse au soleil, c'est déjà un oui.", "vois"),
  r("demon", "Le soleil ne remplit pas l'assiette.", "sais-pas"),
  r("ange", "Toi, tu boudes parce que tu as faim."),
  r("demon", "Je boude parce que j'ai raison."),
];
const lue = D.lireScene({ scene: bonne });
ok(lue && lue.length === 6 && lue[1].qui === "demon", "une scène de six répliques, chacun son tour, est lue (« démon » accentué compris)");
ok(D.lireScene({ scene: [bonne[0], bonne[2], bonne[1], bonne[3]] }) === null, "deux répliques de suite du même : refusée (ce n'est plus un dialogue)");
ok(D.lireScene({ scene: bonne.slice(0, 3) }) === null, "moins de quatre répliques : refusée");
ok(D.lireScene({ scene: [r("ange", "Ça vaut 4/5 au moins"), ...bonne.slice(1)] }) === null, "une note inventée (4/5) : refusée");
ok(D.lireScene({ scene: [r("ange", "Un café à 2 € !"), ...bonne.slice(1)] }) === null, "un prix inventé : refusé");
ok(D.lireScene({ scene: [r("ange", "Un café à 2 € !"), ...bonne.slice(1)] }, ["Élodie : un café à 2 € et un sourire"]) !== null, "le même prix dit par une amie : gardé");
const sais = D.lireScene({ scene: [r("ange", "C'est ouvert le dimanche.", "sais"), ...bonne.slice(1)] });
ok(sais && sais[0].etiquette === "pense", "« je sais » sans aucune source : redevient « j'en pense »");
const saisAmi = D.lireScene({ scene: [r("ange", "Élodie y retourne.", "sais"), ...bonne.slice(1)] }, ["Élodie : j'y retourne"]);
ok(saisAmi && saisAmi[0].etiquette === "sais", "« je sais » avec une amie passée : gardé");
ok(D.lireScene(null) === null && D.lireScene({}) === null, "rien de lisible : refusé (jamais une fausse scène)");

ok(D.CAMPS.length === 3 && D.campValide("deux") === "deux" && D.campValide("piège") === null, "trois camps, rien d'autre");
ok(D.NOMS_CAMPS.ange.pastille("") === "😇 Tu donnes raison à l'ange" && /Kilian/.test(D.NOMS_CAMPS.demon.pastille("Kilian")), "la pastille sous la photo : « Tu… » ou le prénom");

const consigne = D.consigneVerdict({ prenom: "Kilian", lieu: "Café des Lilas", amis: [], mineur: false });
ok(/scène/i.test(consigne) && /JSON/.test(consigne), "la consigne demande une scène, en JSON");
const jeune = D.consigneVerdict({ prenom: "Kilian", lieu: "", amis: [], mineur: true });
ok(jeune !== consigne && /alcool/i.test(jeune), "moins de 18 ans : la consigne le dit (pas d'alcool)");

const ecran = readFileSync("src/app/collection/photo-commentee/double-verdict.tsx", "utf8");
const montres = [...Object.values(D.PHRASES_VERDICT).map((p) => (typeof p === "function" ? p("Élodie") : p)), ...Object.values(D.ETIQUETTES).map((e) => JSON.stringify(e)), ecran];
ok(montres.every((m) => !/exemple/i.test(m)), "jamais le mot « exemple »");
ok(!/speechSynthesis|SpeechSynthesis/.test(montres.join("\n")), "jamais de voix de synthèse");
ok(!/note google|google maps/i.test(readFileSync("src/lib/direct/double-verdict-serveur.ts", "utf8")), "aucune note Google lue ni montrée");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLe Double Verdict : tout est bon.");
process.exit(echecs ? 1 : 0);
