// ⚡ LA FRISE DES MOMENTS (phase 1, lot P2, 3 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/frise.ts`.
//
// Ce qui se vérifie ici :
//   · jamais un chiffre inventé : moins de trois personnes sur la vidéo, pas de frise ; une personne seule sur un passage,
//     pas de repère ; une personne compte une fois par réaction ;
//   · ⚡ : des réactions opposées au même passage (😂 contre 😠, ❤️ contre 🤔, 👏 contre 😠), le plus fort annoncé ;
//   · sinon, la réaction la plus partagée du passage ;
//   · douze repères au plus ; dans l'ordre de la vidéo ;
//   · 🎚️ la courbe des émotions : les passages d'au moins deux personnes, deux réactions chacun, leur part rapportée au
//     passage le plus fourni (jamais un chiffre), une personne seule sur un passage n'y est pas.
//
//   node scripts/verifier-frise.mjs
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
const F = charger("src/lib/direct/frise.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const L = (q, t, cle) => ({ q, t, cle });

ok(F.calculerFrise([]) === null, "personne : pas de frise");
ok(F.calculerFrise([L("a", 10, "rire"), L("b", 10, "rire"), L("a", 40, "coeur"), L("b", 41, "coeur"), L("a", 42, "coeur")]) === null, "deux personnes seulement : pas de frise (jamais un chiffre inventé)");

const f = F.calculerFrise([
  // (à 0:10, trois rires : un repère 😂)
  L("a", 10, "rire"), L("b", 11, "rire"), L("c", 11, "rire"),
  // (à 1:14, deux rires contre deux colères : ⚡)
  L("a", 74, "rire"), L("d", 75, "rire"), L("b", 74, "fache"), L("e", 76, "fache"),
  // (à 0:30, une seule personne, trois fois : pas de repère)
  L("c", 30, "coeur"), L("c", 31, "coeur"), L("c", 32, "coeur"),
  // (à 2:00, ❤️ contre 🤔 : un autre ⚡, moins fort)
  L("a", 120, "coeur"), L("c", 121, "reflexion"),
]);
console.log("  (" + JSON.stringify(f) + ")");
ok(f && f.personnes === 5, "cinq personnes en tout");
ok(f && f.reperes.map((r) => `${r.t}:${r.e}`).join() === "10:😂,74:⚡,120:⚡", "les repères dans l'ordre : 😂 à 0:10, ⚡ à 1:14, ⚡ à 2:00 ; rien à 0:30 (une seule personne)");
ok(f?.fort?.t === 74 && f.fort.cotes[0].e === "😂" && f.fort.cotes[0].qs.join() === "a,d" && f.fort.cotes[1].e === "😠" && f.fort.cotes[1].qs.join() === "b,e", "le plus fort : 😂 (a, d) contre 😠 (b, e)");
ok(F.PHRASES_FRISE.bandeau(74) === "⚡ à 1:14, la salle se coupe en deux", "« ⚡ à 1:14, la salle se coupe en deux »");

// (quelqu'un qui a les deux réactions opposées n'est d'aucun côté)
const g = F.calculerFrise([L("a", 5, "rire"), L("a", 5, "fache"), L("b", 5, "rire"), L("c", 50, "bravo")]);
ok(g && g.reperes.length === 1 && g.reperes[0].e === "😂" && !g.fort, "les deux réactions opposées chez la même personne : pas un ⚡");

// (douze repères au plus, les ⚡ et les plus fournis d'abord)
const beaucoup = [];
for (let i = 0; i < 20; i++) for (const q of ["a", "b", "c"]) beaucoup.push(L(q, i * 10, "coeur"));
const h = F.calculerFrise(beaucoup);
ok(h && h.reperes.length === F.FRISE.reperesMax && h.reperes.every((r, i, l) => !i || l[i - 1].t < r.t), "douze repères au plus, dans l'ordre de la vidéo");
ok(F.calculerFrise([L("a", 5, "inconnue"), L("b", 5, "inconnue"), L("c", 5, "inconnue")]) === null, "une réaction inconnue ne compte pas");

// ═══ 🎚️ LA COURBE DES ÉMOTIONS (la partie 1 du 1er décembre) ═══
const c = f?.courbe ?? [];
ok(c.map((b) => `${b.t}:${b.cle}:${b.p}`).join() === "10:rire:0.75,30:coeur:0.25,74:rire:0.5,74:fache:0.5,120:coeur:0.25,120:reflexion:0.25", `la courbe : une bosse par réaction de chaque passage, rapportée au plus fourni, 1:14 et ses quatre personnes (${c.map((b) => `${b.t}:${b.cle}:${b.p}`).join(" ")})`);
ok(c.some((b) => b.t === 30 && b.p === 0.25) && f?.unite === 0.25 && !f.reperes.some((r) => r.t === 30), "… le passage d'une seule personne y est, petit (pas un repère pour autant) ; la hauteur d'une personne (pour le direct)");
const cinq = F.calculerFrise([L("a", 8, "rire"), L("b", 8, "rire"), L("c", 9, "coeur"), L("d", 9, "surprise"), L("e", 8, "bravo"), L("a", 8, "triste")]);
ok(cinq?.courbe?.length === 2 && cinq.courbe.map((b) => b.cle).join() === "rire,coeur" && cinq.courbe[0].p === 0.4, `… les deux réactions les plus partagées du passage (${cinq?.courbe?.map((b) => `${b.cle}:${b.p}`).join(" ")})`);
ok(h?.courbe?.length === 20 && h.courbe.every((b) => b.p === 1), "… tous les passages, pas seulement les douze repères");
ok(F.calculerFrise([L("a", 5, "rire"), L("b", 50, "rire"), L("c", 90, "coeur")])?.courbe?.length === 3, "trois personnes, jamais deux au même passage : trois petites bosses, chacune à sa seconde");
// (🎚️ 7 décembre 2026, le propriétaire : « la courbe, je ne la vois pas sur les vidéos » — la salle la dessine avec ce qu'elle a)
const maisonF = F.calculerFrise([L("a", 10, "rire"), L("b", 10, "rire"), L("c", 11, "rire")]);
ok(F.friseDeLaSalle(maisonF, [], []) === maisonF, "la salle : la frise de la maison, quand elle existe");
const seule = F.friseDeLaSalle(null, [{ cle: "hugo", reactions: [{ t: 22, cle: "rire" }, { t: 40, cle: "fache" }] }], [{ t: 40.5, cle: "rire" }]);
ok(seule?.courbe?.map((b) => `${b.t}:${b.cle}`).join() === "22:rire,40:rire,40:fache" && seule.reperes.map((r) => `${r.t}:${r.e}`).join() === "22:😂,40:⚡", `… sinon, dessinée avec ceux d'avant et moi, dès la première réaction (${seule?.courbe?.map((b) => `${b.t}:${b.cle}`).join(" ")} ; ${seule?.reperes.map((r) => r.e).join(" ")})`);
ok(F.friseDeLaSalle(null, [], []) === null && F.friseDeLaSalle(undefined, [{ cle: "x", reactions: [] }], []) === null, "… personne n'a réagi : rien d'inventé");
ok(F.calculerFrise([L("a", 10, "rire"), L("b", 10, "rire")]) === null, "la carte du fil garde sa règle : moins de trois personnes, pas de frise");
ok(!/exemple/i.test(JSON.stringify(F.PHRASES_FRISE)), "jamais le mot « exemple »");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLa frise des moments : tout est bon.");
process.exit(echecs ? 1 : 0);
