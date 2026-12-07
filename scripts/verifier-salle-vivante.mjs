// 🛋️ LA SALLE VIVANTE (lot L1 de `docs/univers/suite.md`, section 0), SANS TÉLÉPHONE — `src/lib/direct/salle-vivante.ts`.
//
// Ce qui se vérifie ici :
//   · « au même moment » : la même réaction, à deux secondes près dans la vidéo, reçue il y a moins de huit secondes ;
//     jamais soi-même ; le plus récent ;
//   · « ça divise » : des réactions opposées au même moment (😂 contre 😠, ❤️ contre 🤔, 👏 contre 😠), une personne une
//     fois (sa dernière réaction) ; sans personne en face, rien ;
//   · les phrases (les places, les annonces, la cartouche), jamais le mot interdit ;
//   · 🌬️ la partie 1 du 1er décembre : le rythme de la respiration (le même pour la même personne, jamais toute la salle
//     d'un bloc), le geste de chaque réaction, la carte de la fin (le passage où le plus de monde était en face ; le même
//     passage une fois), le badge et « ⏪ ».
//
//   node scripts/verifier-salle-vivante.mjs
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
const S = charger("src/lib/direct/salle-vivante.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const T0 = 1_000_000;
const R = (q, cle, t, recu = T0) => ({ q, prenom: q, figurine: null, cle, t, recu });

// ═══ AU MÊME MOMENT ═══
const vues = [R("hugo", "rire", 74, T0 - 2000), R("zoe", "rire", 75.5, T0 - 1000), R("sam", "coeur", 74, T0 - 500)];
ok(S.memeMoment(vues, R("toi", "rire", 74.5))?.q === "zoe", "la même réaction, à la même seconde (à deux près) : le plus récent (Zoé)");
ok(S.memeMoment(vues, R("toi", "coeur", 74))?.q === "sam", "❤️ avec ❤️");
ok(S.memeMoment(vues, R("toi", "rire", 78)) === null, "trois secondes plus loin dans la vidéo : pas au même moment");
ok(S.memeMoment(vues, R("toi", "rire", 74, T0 + 9000)) === null, "reçue il y a plus de huit secondes : pas au même moment");
ok(S.memeMoment(vues, R("zoe", "rire", 75.5))?.q === "hugo", "jamais avec soi-même");
ok(S.memeMoment([], R("toi", "rire", 74)) === null, "personne d'autre : rien (jamais inventé)");

// ═══ ÇA DIVISE ═══
const d1 = S.divise([R("hugo", "rire", 74), R("fab", "fache", 75), R("sam", "coeur", 74)], R("toi", "rire", 74.5));
ok(d1 && d1.cote.map((x) => x.q).sort().join(",") === "hugo,toi" && d1.face.map((x) => x.q).join(",") === "fab", "😂 contre 😠 au même moment : de mon côté Hugo et moi, en face Fabiano ; ❤️ ne compte pas");
ok(d1?.t === 74, `… le passage commence à la première de ces secondes (${d1?.t})`);
ok(S.divise([R("lea", "reflexion", 30)], R("toi", "coeur", 31))?.face[0]?.q === "lea", "❤️ contre 🤔");
ok(S.divise([R("lea", "fache", 30)], R("toi", "bravo", 30))?.face[0]?.q === "lea", "👏 contre 😠");
ok(S.divise([R("hugo", "rire", 74), R("zoe", "coeur", 74)], R("toi", "rire", 74)) === null, "personne en face : rien");
ok(S.divise([R("fab", "fache", 80)], R("toi", "rire", 74)) === null, "en face, mais six secondes plus loin dans la vidéo : rien");
ok(S.divise([R("fab", "fache", 74, T0 - 1000), R("fab", "rire", 74, T0 - 200)], R("toi", "rire", 74)) === null, "une personne compte une fois : sa dernière réaction (Fabiano a fini par rire)");
ok(S.opposees("fache", "rire") && S.opposees("rire", "fache") && !S.opposees("rire", "coeur"), "les paires du cahier, dans les deux sens");

// ═══ LES PHRASES ═══
const P = S.PHRASES_SALLE_VIVANTE;
ok(P.ici(3, 0) === "🛋️ 3 ici" && P.ici(4, 1) === "🛋️ 4 ici · 1 place libre" && P.ici(2, 3) === "🛋️ 2 ici · 3 places libres", `les places (${P.ici(4, 1)})`);
ok(P.arrive("Aurelia") === "👋 Aurelia vient d’entrer dans la salle", "l'arrivée");
ok(P.memeSeconde("😂", "rire", "Kilian") === "😂 Kilian a ri avec toi, à la même seconde" && P.memeSeconde("❤️", "coeur", "Zoé") === "❤️ Zoé a réagi comme toi, à la même seconde", "à la même seconde");
ok(P.auMemeMoment(74) === "🫶 Au même moment · à 1:14" && P.divise(74) === "⚡ 1:14 · la salle se coupe en deux", "le grand moment à deux, la cartouche");
ok(P.pasDAccord(["Fabiano"]) === "Fabiano n’est pas d’accord avec toi" && P.pasDAccord(["Fabiano", "Léa"]) === "Fabiano et Léa ne sont pas d’accord avec toi", "ceux d'en face");

// ═══ 🌬️ LA PARTIE 1 DU 1ER DÉCEMBRE ═══
const r1 = S.respiration("hugo1234");
ok(JSON.stringify(r1) === JSON.stringify(S.respiration("hugo1234")) && r1.duree >= 3.8 && r1.duree <= 4.9 && r1.decalage <= 0 && r1.decalage > -5, `la respiration : la même pour la même personne, entre 3,8 et 4,9 s (${r1.duree} s, ${r1.decalage} s)`);
const rythmes = ["toi", "hugo1234", "sam56789", "lea00001", "habitue-jojo", "habitue-gus"].map((q) => `${S.respiration(q).duree}/${S.respiration(q).decalage}`);
ok(new Set(rythmes).size >= 5, `… jamais toute la salle d'un bloc (${rythmes.join(" ")})`);
ok(S.gesteDuSiege("rire") === "rire" && S.gesteDuSiege("pancarte") === "pancarte" && S.gesteDuSiege("coucou") === null && S.GESTES_SIEGE.length === 8, "un geste par réaction (et la pancarte) ; rien d'autre");
ok(S.SALLE_VIVANTE.siegeMs === 1500 && S.SALLE_VIVANTE.attenteMaxMs === 4000 && S.SALLE_VIVANTE.retourS === 2 && !("carteDiviseMs" in S.SALLE_VIVANTE), "1,5 s dans son fauteuil, 4 s d'attente au plus, « ⏪ » deux secondes avant ; plus de carte pendant la vidéo");
const C = (t, ...qs) => ({ t, contre: qs.map((q) => ({ q, prenom: q, figurine: null })) });
ok(S.coupeDeLaFin([C(12, "hugo"), C(40, "fab", "sam"), C(70, "lea")])?.t === 40, "la carte de la fin : le passage où le plus de monde était en face (0:40)");
ok(S.coupeDeLaFin([C(70, "lea"), C(12, "hugo")])?.t === 12, "… à égalité, le premier de la vidéo");
ok(S.coupeDeLaFin([C(12)]) === null && S.coupeDeLaFin([]) === null, "… personne en face : pas de carte (jamais inventée)");
const deux = S.ajouterCoupe(S.ajouterCoupe([C(40, "fab")], C(41, "fab", "sam")), C(90, "lea"));
ok(deux.length === 2 && deux[0].t === 40 && deux[0].contre.map((x) => x.q).join(",") === "fab,sam", "le même passage (0:40 puis 0:41) n'est gardé qu'une fois, avec tous ceux d'en face (une personne une fois)");
ok(P.pasDAccordA(40, ["Fabiano"]) === "À 0:40, Fabiano n’était pas d’accord avec toi" && P.pasDAccordA(74, ["Fabiano", "Léa"]) === "À 1:14, Fabiano et Léa n’étaient pas d’accord avec toi", "« À 0:40, Fabiano n’était pas d’accord avec toi »");
ok(P.revoir(40) === "⏪ Revoir 0:40" && P.badge("😱", 19.6) === "😱 0:19" && P.rejouer(26) === "⏪ 0:26" && P.rejouerAria(26) === "Revoir la vidéo à 0:26", "« ⏪ Revoir 0:40 », le badge « 😱 0:19 », « ⏪ 0:26 »");

// ═══ 🌅 L'AMBIANCE AUTOUR DES FAUTEUILS ═══
const A = (cle, t, ilYa) => ({ cle, t, recu: T0 - ilYa });
ok(S.ambianceDeLaSalle([A("rire", 10, 3000), A("rire", 11, 2000), A("surprise", 12, 1000)], T0, null)?.cle === "rire", "l'ambiance : la réaction la plus fréquente des 15 dernières secondes (😂)");
ok(S.ambianceDeLaSalle([A("rire", 10, 3000)], T0, null)?.cle === "rire", "… seul, ma réaction allume déjà la salle");
ok(S.ambianceDeLaSalle([A("rire", 10, 3000), A("coeur", 11, 1000)], T0, "rire")?.cle === "rire", "… à égalité, elle ne change pas");
ok(S.ambianceDeLaSalle([A("rire", 10, 3000), A("coeur", 11, 1000)], T0, null)?.cle === "coeur", "… à égalité, sans ambiance d'avant : la plus récente");
ok(S.ambianceDeLaSalle([A("rire", 10, 16000), A("rire", 11, 15500)], T0, "rire") === null, "… sans réaction depuis 15 s : la salle revient au calme");
ok(S.ambianceDeLaSalle([A("coucou", 10, 1000)], T0, null) === null, "… ce qui n'est pas une réaction ne compte pas");
const tab = S.ambianceDeLaSalle([A("reflexion", 19, 3000), A("reflexion", 31, 1000)], T0, null);
ok(tab?.cle === "reflexion" && tab.t === 31 && P.tableau(tab.t) === "🤔 0:31", "🤔 le tableau montre la seconde de la dernière réflexion, rien d'autre");
ok(S.AMBIANCES.length === 7 && S.AMBIANCE.fenetreMs === 15000, "une ambiance par réaction, 15 s");
const tout = JSON.stringify(Object.values(P).map((v) => (typeof v === "function" ? v.toString() : v)));
ok(!/exemple/i.test(tout), "jamais le mot interdit");

// 🔗 le lien de « ＋ Inviter » : la vidéo et sa salle (plus sa discussion)
const L = S;
ok(L.lienSalle("dQw4w9WgXcQ") === "/collection?salle=dQw4w9WgXcQ#decouvrir", "« ＋ Inviter » : la vidéo et sa salle");
ok(L.salleDuLien("dQw4w9WgXcQ") === "dQw4w9WgXcQ" && L.salleDuLien("x") === null && L.salleDuLien(null) === null && L.salleDuLien("dQw4w9WgXcQ/../a") === null, "`?salle=` : une vidéo, sinon rien");

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nla salle vivante : tout est bon");
