// ✨ LE PORTRAIT DE LA FIGURINE (phase 4, 6 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/portrait.ts`.
//
// Ce qui se vérifie ici :
//   · rien : la figurine ne dit rien (aucune phrase inventée) ;
//   · chaque phrase vient de vrais gestes et dit d'où elle le sait (« ↳ … ») ; les plus récentes d'abord, cinq au plus ;
//   · le prénom d'une figurine encore floue ne se dit jamais (un fou rire avec elle reste « la salle ») ;
//   · un duel jamais « perdu » ; la vraie voix de l'autre seulement si le serveur l'a donnée (son accord) ;
//   · « Ça ne me ressemble pas » tait le sujet ; seules les phrases sans personne d'autre se partagent ;
//   · les mots : jamais le mot interdit ; « d’Aurelia », « de Léa ».
//
//   node scripts/verifier-portrait.mjs
import { readFileSync, existsSync } from "node:fs";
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
    const base = x.startsWith("@/") ? path.join("src", x.slice(2)) : x.startsWith(".") ? path.join(path.dirname(fichier), x) : null;
    if (!base) return exige(x);
    const f = [`${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find((c) => existsSync(c));
    if (!f) throw new Error(`introuvable : ${x}`);
    return charger(f);
  });
  return boite.exports;
}
const P = charger("src/lib/direct/portrait.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const J = 86_400_000;
const H = 3_600_000;
const T0 = Date.UTC(2026, 11, 6, 10);
const vide = { liens: [], camps: [], traversees: [], episodes: [], tus: [] };
const elodie = { q: "elodie01", prenom: "Elodie", figurine: "/e.webp" };
const teddy = { q: "teddy001", prenom: "Teddy", figurine: "/t.webp" };
const fabiano = { q: "fabiano1", prenom: "Fabiano", figurine: "/f.webp" };
const kilian = { q: "kilian01", prenom: "Kilian", figurine: null };

console.log("· rien d'inventé");
ok(P.phrasesDuPortrait(vide, T0).length === 0, "sans geste, aucune phrase");
ok(P.phrasesDuPortrait({ ...vide, traversees: [{ ...elodie, le: T0 - 20 * J }] }, T0).length === 0, "une traversée d'il y a vingt jours ne compte plus");
ok(P.phrasesDuPortrait({ ...vide, liens: [{ ...teddy, nomme: true, g: [{ s: "rire", le: T0 - H }] }] }, T0).length === 0, "un seul fou rire : rien d'intéressant, rien de dit");

console.log("· les traversées");
let l = P.phrasesDuPortrait({ ...vide, traversees: [{ ...elodie, le: T0 - H }, { ...elodie, le: T0 - 3 * J }] }, T0);
ok(l[0]?.texte === "Dans « Qui a raison ? », tu as changé de tribune deux fois. Les deux fois pour Elodie.", `deux vers Elodie : « ${l[0]?.texte} »`);
ok(l[0]?.source === "↳ tes 2 traversées ces deux semaines, les 2 vers Elodie", `sa source : « ${l[0]?.source} »`);
ok(l[0]?.objet?.sorte === "tete" && l[0].objet.prenom === "Elodie" && !l[0].partageable, "Elodie surgit à côté ; la phrase ne se partage pas");
l = P.phrasesDuPortrait({ ...vide, traversees: [{ ...elodie, le: T0 - H }] }, T0);
ok(l[0]?.texte === "Dans « Qui a raison ? », tu as changé de tribune pour Elodie." && l[0].source.startsWith("↳ ta traversée le "), "une seule : « pour Elodie », sa date");
l = P.phrasesDuPortrait({ ...vide, traversees: [{ ...elodie, le: T0 - H }, { ...teddy, le: T0 - 2 * H }, { ...elodie, le: T0 - 3 * H }] }, T0);
ok(l[0]?.texte.includes("quand on te convainc : trois fois") && l[0].source === "↳ 3 traversées, dont 2 vers Elodie", "mélangées : « quand on te convainc », dont 2 vers Elodie");

console.log("· les fous rires, et le brouillard");
const rires = (n) => Array.from({ length: n }, (_, i) => ({ s: "rire", le: T0 - (i + 1) * H }));
l = P.phrasesDuPortrait({ ...vide, liens: [{ ...teddy, nomme: true, g: rires(4) }] }, T0);
ok(l[0]?.texte === "Toi et Teddy, vous riez aux mêmes secondes." && l[0].source === "↳ 4 fois cette semaine, à la même seconde", "révélé : « Toi et Teddy, vous riez aux mêmes secondes »");
l = P.phrasesDuPortrait({ ...vide, liens: [{ ...teddy, nomme: false, g: rires(4) }] }, T0);
ok(l[0]?.texte === "Tu ris souvent au même moment que la salle." && !JSON.stringify(l).includes("Teddy") && l[0].partageable, "encore flou : jamais son prénom, « la salle », et ça se partage");
l = P.phrasesDuPortrait({ ...vide, liens: [{ ...teddy, nomme: false, g: rires(2) }] }, T0);
ok(l.length === 0, "deux rires avec une figurine floue : rien");

console.log("· l'épisode : jamais « perdu »");
const ep = (issue, voix) => ({ ...vide, episodes: [{ avec: fabiano, titre: "Le penalty", le: T0 - 2 * J, issue, moi: { figurine: "/moi.webp" }, ...(voix ? { voix } : {}) }] });
ok(P.phrasesDuPortrait(ep("moi"), T0)[0]?.texte === "Ton duel avec Fabiano : tu l’as tenu jusqu’au bout, et la salle a basculé chez toi.", "la salle a basculé chez moi");
ok(P.phrasesDuPortrait(ep("lui"), T0)[0]?.texte === "Ton duel avec Fabiano : tu l’as tenu jusqu’au bout.", "chez lui : « tenu jusqu'au bout », jamais « perdu »");
ok(P.phrasesDuPortrait(ep("egal"), T0)[0]?.texte.includes("pas su vous départager"), "à égalité");
ok(!P.phrasesDuPortrait(ep("lui"), T0)[0]?.objet?.voix && P.phrasesDuPortrait(ep("moi", "https://son"), T0)[0]?.objet?.voix === "https://son", "sa vraie voix seulement si le serveur l'a donnée");

console.log("· les camps");
const camps = (n, k) => Array.from({ length: n }, (_, i) => ({ th: "foot", camp: i < k ? 1 : 2, texte: i < k ? "Il méritait" : "Volé", le: T0 - (i + 1) * H }));
l = P.phrasesDuPortrait({ ...vide, camps: camps(7, 6) }, T0);
ok(l[0]?.texte === "Sur les vidéos de sport, tu dis presque toujours « 🏆 Il méritait »." && l[0].source === "↳ tes 7 camps sur ces vidéos, 6 fois 🏆" && l[0].partageable, `six sur sept : « ${l[0]?.texte} »`);
ok(P.phrasesDuPortrait({ ...vide, camps: camps(4, 4) }, T0)[0]?.texte.includes("tu dis toujours"), "quatre sur quatre : « toujours »");
ok(P.phrasesDuPortrait({ ...vide, camps: camps(6, 3) }, T0).length === 0, "moitié-moitié : rien");
ok(P.phrasesDuPortrait({ ...vide, camps: camps(3, 3) }, T0).length === 0, "trois camps : trop peu");
ok(P.themeDuCamp({ texte: "Volé" }) === "foot" && P.themeDuCamp({ texte: "Bof" }) === null, "un vieux camp sans thème : retrouvé si son texte est unique");
ok(P.phrasesDuPortrait({ ...vide, camps: Array.from({ length: 5 }, (_, i) => ({ th: "humour", camp: 1, texte: "Ça m’a fait rire", le: T0 - i * H })) }, T0)[0]?.texte.startsWith("Sur les vidéos d’humour"), "« d’humour »");

console.log("· les duels, les gestes");
const duel = (x, h) => ({ ...x, nomme: false, g: [{ s: "duel", le: T0 - h * H }] });
l = P.phrasesDuPortrait({ ...vide, liens: [duel(fabiano, 1), duel(kilian, 2), duel(teddy, 3)] }, T0);
ok(l[0]?.texte === "Tu as croisé le fer avec 3 personnes ce mois-ci." && l[0].source === "↳ tes duels avec Fabiano, Kilian et Teddy", `trois duels : « ${l[0]?.source} »`);
l = P.phrasesDuPortrait({ ...vide, liens: [{ ...kilian, nomme: false, g: [1, 2, 3].map((h) => ({ s: "geste", le: T0 - h * H })) }] }, T0);
ok(l[0]?.texte === "C’est à Kilian que tu fais le plus de gestes dans les salles.", "trois gestes à Kilian");

console.log("· l'ordre, le nombre, ce qu'on tait");
const tout = { ...vide, traversees: [{ ...elodie, le: T0 - 5 * H }], liens: [{ ...teddy, nomme: true, g: rires(3) }, duel(fabiano, 30), duel(kilian, 40)], camps: camps(7, 6), episodes: ep("moi").episodes };
l = P.phrasesDuPortrait(tout, T0);
ok(l.length === P.PORTRAIT.parJour, `cinq au plus par jour (${l.length})`);
ok(l.every((x, i) => i === 0 || l[i - 1].le >= x.le), "les plus récentes d'abord");
ok(l.every((x) => x.source.startsWith("↳ ") && P.CLE_PORTRAIT.test(x.cle)), "chacune dit d'où elle le sait ; chaque sujet a une clé valide");
const sans = P.phrasesDuPortrait({ ...tout, tus: ["rire:teddy001", "traverse"] }, T0);
ok(!sans.some((x) => x.cle === "rire:teddy001" || x.cle === "traverse"), "« Ça ne me ressemble pas » : le sujet se tait");
ok(l.filter((x) => x.partageable).every((x) => !/Elodie|Teddy|Fabiano|Kilian/.test(x.texte + x.source)), "seules les phrases sans personne d'autre se partagent");
ok(!P.CLE_PORTRAIT.test("rire:../x") && !P.CLE_PORTRAIT.test("autre"), "une clé inconnue est refusée");

console.log("· les mots");
ok(P.PHRASES_PORTRAIT.signature("Aurelia") === "Raconté par la figurine d’Aurelia" && P.PHRASES_PORTRAIT.signature("Léa") === "Raconté par la figurine de Léa", "« d’Aurelia », « de Léa »");
ok(P.sansEmoji("Sur les vidéos de sport, tu dis « 🏆 Il méritait ».") === "Sur les vidéos de sport, tu dis « Il méritait ».", "l'image : le texte sans ses emoji");
const textes = [...Object.values(P.PHRASES_PORTRAIT).filter((x) => typeof x === "string"), ...P.phrasesDuPortrait(tout, T0).flatMap((x) => [x.texte, x.source])];
ok(!textes.some((t) => /exemple/i.test(t)), "jamais le mot interdit");

console.log(echecs ? `\n${echecs} échec(s).` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
