// 🛋️ LES QUATRE HABITUÉS DU SALON (3 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/habitues-salle.ts`.
//
// Ce qui se vérifie ici : combien sont assis selon les vraies personnes, chacun son tour, leurs répliques (à mes gestes,
// la seconde), le Chambreur plus doux chez les 15-17 ans, les phrases.
//
//   node scripts/verifier-habitues.mjs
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
const H = charger("src/lib/direct/habitues-salle.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const cles = ["rire", "coeur", "surprise", "fache", "triste", "bravo", "reflexion"];
ok(H.HABITUES.map((h) => h.prenom).join() === "Jojo,Gus,Titi,Lou", "quatre habitués : Jojo, Gus, Titi, Lou");
ok(H.nomComplet(H.HABITUES[0]) === "Jojo · l’Enthousiaste" && H.nomComplet(H.HABITUES[2]) === "Titi · le Chambreur", "toujours avec leur rôle : « Jojo · l’Enthousiaste »");
ok([0, 1, 2, 3, 4, 9].map(H.combienDHabitues).join() === "1,1,1,1,1,1", "un habitué au plus, toujours (14 décembre 2026)");
ok(H.habituesAssis(0, 6).length === 1 && H.habituesAssis(3, 1).length === 1 && H.habituesAssis(4, 0).length === 0, "assis seulement s'il reste un fauteuil après les vraies personnes");
ok(H.habituesAssis(0, 6, 2).length === 1 && H.habituesAssis(0, 6, 0).length === 0, "seulement s'il a le Mini-moi d'un ami : sans Mini-moi, pas d'habitué");
ok(H.teteDHabitue(H.HABITUES[0], "rire") === "rire" && H.teteDHabitue(H.HABITUES[1], "rire") === "bof" && H.teteDHabitue(H.HABITUES[0], "inconnue") === "sourire", "la tête qu'il fait : Jojo rit, Gus fait « bof »");
ok(H.HABITUES.every((h) => cles.every((c) => ["sourire", "rire", "surprise", "bof", "grimace"].includes(H.teteDHabitue(h, c)))), "une tête de l'essai du visage pour chaque réaction");
const assis = H.HABITUES.slice(0, 4);
ok([0, 1, 2, 3, 4].map((n) => H.quiRepond(assis, n).prenom).join() === "Jojo,Gus,Titi,Lou,Jojo", "chacun son tour (s'ils sont plusieurs)");
ok(H.quiRepond(H.habituesAssis(0, 6), 3).prenom === "Jojo", "un seul assis : c'est lui qui répond");
ok(H.quiRepond([], 3) === null, "personne d'assis : personne ne répond");
ok(H.HABITUES.every((h) => cles.every((c) => typeof H.repliqueDHabitue(h, c, 10) === "string")), "une réplique à chacune des 7 réactions, pour chacun");
ok(H.repliqueDHabitue(H.HABITUES[3], "rire", 74.6) === "Noté : 😂 à 1:14", "Lou dit la seconde : « Noté : 😂 à 1:14 »");
ok(H.repliqueDHabitue(H.HABITUES[0], "inconnue", 3) === null, "une réaction inconnue : rien");
const titi = H.HABITUES[2];
ok(H.repliqueDHabitue(titi, "triste", 5) === "Tiens, un mouchoir" && H.repliqueDHabitue(titi, "triste", 5, true) === "Je suis là 🫶", "chez les 15-17 ans, Titi ne taquine pas une émotion");
ok(H.repliqueDHabitue(titi, "rire", 5, true) === H.repliqueDHabitue(titi, "rire", 5), "… mais garde sa taquinerie sur le rire");
ok(H.HABITUES_REGLES.animeMs === 1500 && H.HABITUES_REGLES.ecartMs >= 8000, "1,5 s au plus, une réplique toutes les 8 s au plus");
const tout = JSON.stringify([H.HABITUES, H.PHRASES_HABITUES]);
ok(/écrites d’avance/.test(H.PHRASES_HABITUES.fiche) && /je ne connais pas la vidéo/.test(H.PHRASES_HABITUES.fiche) && /jamais parmi ceux qui regardent/.test(H.PHRASES_HABITUES.fiche), "la fiche dit tout : pas une vraie personne, phrases écrites d’avance, ne connaît pas la vidéo, jamais compté");
ok(!/exemple/i.test(tout), "jamais le mot « exemple »");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLes habitués du salon : tout est bon.");
process.exit(echecs ? 1 : 0);
