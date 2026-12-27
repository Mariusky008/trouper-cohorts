// 🗣️ LA SCÈNE COMPREND CE QUI S'ÉCRIT (`docs/univers/album.md` § 35), SANS TÉLÉPHONE — `src/lib/direct/mini-mots.ts`.
//
//   node scripts/verifier-mini-mots.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const ts = createRequire(import.meta.url)("typescript");
const lire = (fichier) => {
  const boite = { exports: {} };
  new Function("exports", "module", ts.transpileModule(readFileSync(fichier, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(boite.exports, boite);
  return boite.exports;
};
const { comprendre, NOMBRE_D_EXPRESSIONS } = lire("src/lib/direct/mini-mots.ts");
const { motInterdit } = lire("src/lib/direct/mots-interdits.ts");

const ATTENDU = {
  fatigue: ["je suis crevé", "je suis fatigué", "chui creveee", "trop fatiguée", "je suis mort", "je suis fatigé", "KO", "je suis HS", "nuit blanche", "je suis épuisée", "je suis claqué"],
  malade: ["malade", "j'ai chopé la mort", "j'ai chopé la crève", "la creve", "j'ai la gripe", "J'ai mal au ventre", "🤒"],
  retard: ["je suis en retard", "jsuis à la bourre", "j'ai raté mon bus"],
  arrive: ["j'arrive", "j arriveeee", "je rentre", "je suis de retour", "2 min"],
  faim: ["j'ai la dalle", "je crève de faim", "on mange quoi ?"],
  rire: ["je suis morte de rire", "je pleure de rire", "😂😂"],
  grave: ["mon chat est mort", "ma mère est malade", "j'ai pas eu le poste", "j'ai raté mon permis", "Il m'a quittée", "je me sens seule"],
  fete: ["j'ai eu le poste !!"],
  matin: ["bonjour", "slt"],
  nuit: ["Bonne nuit", "je dors"],
  soir: ["bonsoir"],
  pluie: ["il pleut"],
  voyage: ["on part à la mer ?", "on va à Tokyo"],
  bisou: ["je t'aime", "❤️"],
  ou: ["t'es où", "tu fais quoi ce soir ?", "C'est qui ce mec"],
  tomate: ["T'es nulle"],
  honte: ["dsl", "j'ai oublié ton livre", "oups"],
  secret: ["devine quoi"],
  quoi: ["sérieux ?!", "quoi ?", "non ?!"],
  rien: ["je suis pas malade", "il est midi", "je mets mon pull bleu", "le train est à 8h", "je suis KO", "la grève", "C'est pas grave", "j'ai pas faim", "je suis au travail", "t'inquiète pas", "ça va ?", "ok", "oui", "demain je travaille", "c'est quoi ton adresse"],
  ennui: ["je m'ennuie en réunion"],
  colere: ["j'en ai marre", "ca me saoule grave", "j'ai le seum", "j'suis dégoutée"],
  danse: ["on danse ?"],
  peur: ["je flippe pour mon entretien"],
  froid: ["j'ai froid"],
  chaud: ["il fait trop chaud"],
  pars: ["je file,  à plus", "à demain"],
  bravo: ["merci !", "joyeux anniversaire"],
  pousse: ["pousse-toi"],
};
/** (des phrases de tous les jours qui ne parlent de rien de tout ça : la scène reste tranquille) */
const RIEN = ["J’ai mis du sel dans mon café", "Chaque jour pareil", "On se voit ce soir ?", "Il a fait une partie de cartes", "J’ai des soucis avec mon ordi", "Tu as vu le château ?", "Ma cousine arrive à 8 h", "Attention, danger", "Il joue du violon", "Tu viens ?", "Je dois partir au travail", "Il boit de l’eau"];
let echecs = 0;
let n = 0;
for (const [sujet, phrases] of Object.entries(ATTENDU))
  for (const p of phrases) {
    n++;
    // (ce que la scène comprend doit pouvoir s'envoyer)
    if (motInterdit(p)) {
      echecs++;
      console.log(`ÉCHEC  « ${p} » : refusé à l’envoi`);
    }
    const vu = comprendre(p) ?? "rien";
    if (vu === sujet) continue;
    echecs++;
    console.log(`ÉCHEC  « ${p} » : ${vu}, au lieu de ${sujet}`);
  }
for (const p of RIEN)
  if (comprendre(p) !== null) {
    echecs++;
    console.log(`ÉCHEC  « ${p} » : ${comprendre(p)}, au lieu de rien`);
  }
for (const [p, attendu] of [["Crève !", true], ["va, crève", true], ["creve sale chien", true], ["t'es crevée ?", false], ["Crevé…", false], ["jsuis trop creve", false], ["je crève de chaud", false]])
  if (motInterdit(p) !== attendu) {
    echecs++;
    console.log(`ÉCHEC  « ${p} » : ${attendu ? "accepté" : "refusé"} à l’envoi`);
  }
if (NOMBRE_D_EXPRESSIONS < 850) {
  echecs++;
  console.log(`ÉCHEC  il ne reste que ${NOMBRE_D_EXPRESSIONS} expressions`);
}
console.log(echecs ? `${echecs} échec(s)` : `  ok   ${n} phrases comprises, ${NOMBRE_D_EXPRESSIONS} expressions`);
process.exit(echecs ? 1 : 0);
