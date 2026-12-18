// 🎞️ L'ORDRE DU FIL DES VIDÉOS (lot FV1, 28 novembre 2026), SANS TÉLÉPHONE — `src/lib/direct/fil-videos.ts`
// (`ordreDesVideos`, `themesDuFiltre`, les phrases).
//
// Ce qui se vérifie ici :
//   · l'ordre voulu par le propriétaire (« Oui pour les cinq ») : ce que ses proches ont aimé, puis ses passions, puis le
//     plus regardé du jour, mélangés (un de ses proches, deux de ses passions, un du plus regardé, et on recommence) ;
//   · jamais deux vidéos du même thème de suite, quand on peut l'éviter ;
//   · rien ne se perd ni ne se double (une vidéo dans deux thèmes n'y est qu'une fois) ;
//   · le filtre : ses passions d'abord, puis les autres thèmes qui ont des vidéos ;
//   · les phrases : « Léa a réagi », « Toi, Léa et 9 autres ont réagi », les vues ; jamais le mot interdit ;
//   · (lot FV4) où glisser les séances de ses proches et le rendez-vous de Mes groupes, entre les vidéos.
//
//   node scripts/verifier-fil-videos.mjs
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
const F = charger("src/lib/direct/fil-videos.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// (des vidéos réduites à ce que l'ordre regarde : leur id, leurs vues)
const v = (id, vues) => ({ id, titre: id, chaine: "c", duree: 60, vues });
const parTheme = {
  foot: [v("foot-a", 900), v("foot-b", 500), v("foot-c", 100)],
  cuisine: [v("cuis-a", 300), v("cuis-b", 200)],
  humour: [v("hum-a", 5000), v("hum-b", 4000), v("hum-c", 10)],
  musique: [v("mus-a", 8000), v("foot-a", 1)],
  animaux: [v("ani-a", 700)],
};
const fil = F.ordreDesVideos({ parTheme, passions: ["foot", "cuisine"], aimees: { "hum-b": ["Léa"], "ani-a": ["Léa", "Hugo"] } });
const ids = fil.map((c) => c.id);
console.log("  (l'ordre : " + ids.join(", ") + ")");

// ═══ RIEN NE SE PERD, RIEN NE SE DOUBLE ═══
ok(ids.length === 10 && new Set(ids).size === 10, `toutes les vidéos, une fois chacune (${ids.length} : foot-a, dans deux thèmes, compte une fois)`);
ok(fil.find((c) => c.id === "foot-a")?.theme === "foot", "une vidéo dans deux thèmes reste dans le premier (foot-a : foot, pas musique)");

// ═══ L'ORDRE ═══
ok(ids[0] === "ani-a" && fil[0].raison.sorte === "proches" && fil[0].raison.prenoms.join(",") === "Léa,Hugo", "d'abord ce que ses proches ont aimé (le plus de proches d'abord) : « Léa et Hugo »");
ok(fil[1].raison.sorte === "passion" && fil[2].raison.sorte === "passion", "puis deux de ses passions");
ok(fil[1].id === "foot-a" && fil[2].id === "cuis-a", "… à tour de rôle, la plus regardée de chaque passion d'abord (foot-a, puis cuis-a)");
ok(fil[3].raison.sorte === "tendance" && fil[3].id === "mus-a", "puis le plus regardé du jour (mus-a, 8 000 vues)");
ok(fil[4].id === "hum-b" && fil[4].raison.sorte === "proches", "et on recommence : ce que Léa a aimé (hum-b)");
const premiers = ids.slice(0, 8).join(",");
ok(premiers === "ani-a,foot-a,cuis-a,mus-a,hum-b,foot-b,cuis-b,hum-a", `le mélange, motif après motif (${premiers})`);
ok(
  fil.every((c, i) => i === 0 || c.theme !== fil[i - 1].theme || !fil.slice(i).some((x) => x.theme !== c.theme)),
  "jamais deux vidéos du même thème de suite, quand il en reste d'un autre",
);

// ═══ SANS PROCHES, SANS PASSIONS ═══
const seul = F.ordreDesVideos({ parTheme: { humour: [v("h1", 3), v("h2", 2), v("h3", 1)], foot: [v("f1", 10)] }, passions: [], aimees: {} });
ok(seul.map((c) => c.id).join(",") === "f1,h1,h2,h3" && seul.every((c) => c.raison.sorte === "tendance"), "sans proches ni passions : le plus regardé ; d'un seul thème à la fin, elles se suivent");
const sansVues = F.ordreDesVideos({ parTheme: { foot: [{ id: "x", titre: "x", chaine: "c", duree: 60 }, v("y", 1)] }, passions: [], aimees: {} });
ok(sansVues[0].id === "y" && sansVues.length === 2, "une vidéo sans ses vues passe après celles qui les ont");
ok(F.ordreDesVideos({ parTheme: {}, passions: ["foot"], aimees: { z: ["Léa"] } }).length === 0, "pas de vidéos : un fil vide (et ce que Léa a aimé hors du fil n'y entre pas)");

// ═══ LE FILTRE ═══
const themes = F.themesDuFiltre(fil, ["cuisine", "foot", "jeux"]);
ok(themes.join(",") === "cuisine,foot,musique,humour,animaux", `le filtre : ses passions d'abord (celles qui ont des vidéos), puis les autres dans l'ordre du catalogue (${themes.join(",")})`);

// ═══ LES PHRASES ═══
ok(F.phraseDesProches(["Léa"]) === "Léa a réagi" && F.phraseDesProches(["Léa", "Hugo"]) === "Léa et Hugo ont réagi" && F.phraseDesProches(["Léa", "Hugo", "Sam"]) === "Léa, Hugo et Sam ont réagi", "« Léa a réagi », « Léa et Hugo ont réagi », « Léa, Hugo et Sam ont réagi »");
ok(F.phraseDeLaRangee(["Léa", "Hugo"], 12, true) === "Toi, Léa et 10 autres ont réagi", `la rangée, toi d'abord : « ${F.phraseDeLaRangee(["Léa", "Hugo"], 12, true)} »`);
ok(F.phraseDeLaRangee(["Léa", "Hugo"], 11, false) === "Léa, Hugo et 9 autres ont réagi", `la rangée : « ${F.phraseDeLaRangee(["Léa", "Hugo"], 11, false)} »`);
ok(F.phraseDeLaRangee(["Léa"], 1, false) === "Léa a réagi" && F.phraseDeLaRangee([], 1, true) === "Tu as réagi" && F.phraseDeLaRangee(["Léa"], 2, true) === "Toi et Léa ont réagi", "la rangée à un ou deux");
ok(F.phraseDeLaRangee([], 0, false) === "" && !("personne" in F.PHRASES_FIL_VIDEOS) && F.phraseDeLaRangee([], 3, false) === "3 ont réagi", "personne : rien (plus de « Sois le premier à réagir », lot FV10) ; des gens qu'on ne montre pas : « 3 ont réagi »");
ok(F.vuesLisibles(1_234_567) === "1,2 M de vues" && F.vuesLisibles(860_400) === "860 k vues" && F.vuesLisibles(412) === "412 vues" && F.vuesLisibles(1) === "1 vue" && F.vuesLisibles(undefined) === "", "les vues : « 1,2 M de vues », « 860 k vues », « 412 vues »");
ok(F.PHRASES_FIL_VIDEOS.pourToi("foot") === "Pour toi : 🏅 Sport", "« Pour toi : 🏅 Sport »");
const phrases = JSON.stringify(F.PHRASES_FIL_VIDEOS) + [1, 30, 90, 600, 3000].map((m) => F.PHRASES_FIL_VIDEOS.ilYa(m * 60_000)).join(" ");
ok(!/exemple/i.test(phrases), "jamais le mot interdit dans les phrases du fil");
// ═══ 🛋️ LA SALLE, EN DIRECT (lot FV2) ═══
ok(F.phraseDeLaSalle(["Léa", "Hugo", "Karim"], 9, false) === "Léa, Hugo et Karim sont dans la salle · 9 autres regardent, sans entrer", `« ${F.phraseDeLaSalle(["Léa", "Hugo", "Karim"], 9, false)} »`);
ok(F.phraseDeLaSalle(["Léa"], 0, true) === "Toi et Léa sont dans la salle" && F.phraseDeLaSalle([], 0, true) === "Toi, dans la salle", "toi dedans : « Toi et Léa sont dans la salle », « Toi, dans la salle »");
ok(F.phraseDeLaSalle(["Léa"], 1, false) === "Léa est dans la salle · 1 autre regarde, sans entrer", `au singulier : « ${F.phraseDeLaSalle(["Léa"], 1, false)} »`);
ok(F.phraseDeLaSalle([], 4, false) === "4 la regardent en ce moment, personne dans la salle" && F.phraseDeLaSalle([], 1, false) === "1 la regarde en ce moment, personne dans la salle", "personne dedans : « 4 la regardent en ce moment, personne dans la salle »");
ok(F.phraseDeLaSalle([], 0, false) === null, "personne en ce moment : rien (la rangée dit qui a réagi avant)");
ok(F.enDirect({ dedans: [{}, {}, {}], regardent: 9 }) === 12 && F.enDirect(null) === 0, "« 🔴 12 en direct » : ceux qui sont dedans et ceux qui regardent sans entrer");
ok(F.PHRASES_FIL_VIDEOS.sansEntrer(9) === "👀 9 autres regardent, sans entrer" && F.PHRASES_FIL_VIDEOS.sansEntrer(1) === "👀 1 autre regarde, sans entrer", "sous la salle : « 👀 9 autres regardent, sans entrer »");
ok(F.FIL_PRESENCE.sortieMs >= 3000 && F.FIL_PRESENCE.fraisMs > F.FIL_PRESENCE.battementMs * 2 && F.FIL_PRESENCE.poulsMs < F.FIL_PRESENCE.battementMs, "les délais : on sort quelques secondes après, un battement manqué ne fait pas partir");
ok(!/exemple/i.test(JSON.stringify(F.PHRASES_FIL_VIDEOS) + F.PHRASES_FIL_VIDEOS.enDirect(3) + F.PHRASES_FIL_VIDEOS.sansEntrer(2)), "jamais le mot interdit dans les phrases de la salle");
// ═══ 📊 LA MESURE, SANS NOM (lot FV3) ═══
ok(F.CLES_MESURE_FIL.every((k) => /^[a-zA-Z]{1,40}$/.test(k) && k.startsWith("fil")), "les compteurs : des clés que la table des mesures accepte, toutes en « fil… » (elles ne se mêlent pas aux messages)");
ok(Object.values(F.COMPTEURS_DU_GESTE).flatMap((c) => [c.videos, c.personnes]).sort().join(",") === [...F.CLES_MESURE_FIL].sort().join(","), "chaque geste a son compteur de vidéos et son compteur de personnes, et rien d'autre");
const m = { ...F.MESURE_FIL_VIDE, filVues: 40, filDeplies: 6, filReactions: 12, filEcrits: 3, filPersonnes: 10, filPersonnesReagi: 4 };
const pa = F.partsDeLaMesure(m);
ok(pa.deplie === 15 && pa.reagi === 30 && pa.ecrit === 8 && pa.personnesReagi === 40, `les parts : 15 % dépliées, 30 % avec une réaction, 8 % avec un mot, 40 % des personnes ont réagi`);
const vide = F.partsDeLaMesure(F.MESURE_FIL_VIDE);
ok(vide.deplie === null && vide.personnesReagi === null, "rien encore : pas de part (pas de division par zéro)");
ok(F.REACTIONS_FIL.length === 7 && F.reactionDuFil("rire")?.e === "😂" && F.reactionDuFil("reflexion")?.e === "🤔" && !F.reactionDuFil("feu"), "les réactions : celles des salons (😂 ❤️ 😱 😠 😢 👏 🤔), la même mémoire");

// ═══ 🧭 AUTOUR DES VIDÉOS (lot FV4) : LES SÉANCES DE SES PROCHES, UN RENDEZ-VOUS ═══
const seance = (cle, invite) => ({ sorte: "seance", cle, hote: cle, hoteLa: true, presents: [], video: null, ...(invite ? { invite: true } : {}) });
const rdv = { id: "rdv-1", nom: "Soirée foot", theme: "foot", e: "⚽", video: null, quand: 0, pour: "tous", places: 8, de: "Sam", confirmes: [] };
const sorte = (l) => l.map((x) => (x.sorte === "video" ? x.c.id : x.sorte === "seance" ? `S:${x.s.cle}` : `R:${x.p.id}`));
const autour = sorte(F.filAvecAutour(fil, [seance("Léa"), seance("Sam", true)], rdv));
console.log("  (avec les séances et le rendez-vous : " + autour.join(", ") + ")");
ok(autour[0] === ids[0] && autour[1] === "S:Sam" && autour[2] === ids[1] && autour[5] === "S:Léa" && autour[4] === ids[3], "le fil s'ouvre sur une vidéo ; puis la séance où il est invité, d'abord ; la suivante trois vidéos plus loin");
ok(autour.indexOf("R:rdv-1") === 9 && autour.length === ids.length + 3, "puis le rendez-vous, trois vidéos plus loin ; aucune vidéo perdue");
ok(sorte(F.filAvecAutour(fil.slice(0, 2), [seance("Léa"), seance("Sam")], rdv)).join() === [ids[0], "S:Léa", ids[1], "S:Sam", "R:rdv-1"].join(), "peu de vidéos : ce qui n'a pas trouvé de place vient à la fin");
ok(sorte(F.filAvecAutour([], [seance("Léa")], null)).join() === "S:Léa", "aucune vidéo encore (la nuit n'est pas passée) : la séance quand même");
// (⚔️ phase 3, lot E2 : un débat terminé hier passe d'abord, après la première vidéo)
const avecDebat = F.filAvecAutour(fil, [seance("Léa")], null, [{ titre: "x", duel: { id: "d1" }, salle: {} }]).map((x) => (x.sorte === "debat" ? `D:${x.d.duel.id}` : x.sorte === "video" ? x.c.id : `S:${x.s.cle}`));
ok(avecDebat[0] === ids[0] && avecDebat[1] === "D:d1" && avecDebat[5] === "S:Léa", "⚔️ un débat d'hier : juste après la première vidéo, la séance trois vidéos plus loin");
ok(F.filAvecAutour(fil, ["a", "b", "c", "d", "e"].map((x) => seance(x)), null).filter((x) => x.sorte === "seance").length === F.SEANCES_DANS_LE_FIL, `${F.SEANCES_DANS_LE_FIL} séances au plus`);
// (🛋️ 14 décembre 2026, Découvrir simplifié, lot D2a : cinq réactions par vidéo, dix secondes entre deux)
const L = F.LIMITE_REACTIONS;
ok(L.parVideo === 5 && L.ecartMs === 10_000, "🛋️ cinq réactions par vidéo, dix secondes entre deux");
ok(JSON.stringify(F.etatDesReactions([], 1000)) === JSON.stringify({ faites: 0, reste: 5, attendreMs: 0 }), "🛋️ rien encore : cinq, tout de suite");
ok(F.etatDesReactions([1000], 4000).attendreMs === 7000 && F.etatDesReactions([1000], 11_000).attendreMs === 0, "🛋️ une réaction : attendre le reste des dix secondes, puis plus rien");
ok(F.etatDesReactions([0, 20_000, 40_000, 60_000, 80_000], 80_500).reste === 0 && F.etatDesReactions([0, 20_000, 40_000, 60_000, 80_000], 80_500).attendreMs === 0, "🛋️ cinq faites : plus rien, sans compte à rebours");
// ⚔️ (lot D3a) le duel à la une, et ceux qui se défient
const du = (id, etat, extra = {}) => ({ id, video: "v", t: null, question: "", camps: [{ e: "🔥", texte: "" }, { e: "🧊", texte: "" }], a: { q: "qa", prenom: "Sam", figurine: null, camp: 1, moi: false }, b: { q: "qb", prenom: "Léa", figurine: null, camp: 2, moi: false }, etat, tours: [], accord: { a: false, b: false }, ...extra });
ok(F.duelALaUne([]) === null && F.duelALaUne(undefined) === null && F.duelALaUne([du("x", "eteint")]) === null, "⚔️ pas de duel (ou éteint) : pas de bandeau");
ok(F.duelALaUne([du("f", "fini"), du("j", "attend-b"), du("d", "attend-a", { direct: { etape: "tours", maintenant: 0 } })])?.id === "d", "⚔️ celui qui se joue en direct passe d'abord");
ok(F.duelALaUne([du("f", "fini"), du("m", "attend-b", { aMoi: "b" }), du("j", "attend-a")])?.id === "m", "⚔️ puis celui qui m'attend");
ok(F.duelALaUne([du("s", "attend-b", { b: null }), du("f", "fini"), du("j", "attend-a")])?.id === "j", "⚔️ puis un duel à deux qui se joue, avant un fini et un défi sans adversaire");
const ed = F.enDuel([du("j", "attend-a"), du("f", "fini", { a: { q: "qx", prenom: "X", figurine: null, camp: 1, moi: false } }), du("m", "attend-b", { a: { q: "qm", prenom: "Moi", figurine: null, camp: 1, moi: true }, b: null })]);
ok(ed.has("qa") && ed.has("qb") && ed.has("toi") && !ed.has("qx") && !ed.has("qm"), "⚔️ en duel : ceux d'un duel qui se joue (moi = « toi »), pas ceux d'un duel fini");
// 😇😈 (lot AD5) les mêmes places, avec le côté qui joue pour chacun
const ec = F.enDuelAvecCote([du("j", "attend-a", { a: { q: "qa", prenom: "Kilian", figurine: null, camp: 1, moi: false, cote: "demon" }, b: { q: "qm", prenom: "Moi", figurine: null, camp: 2, moi: true, cote: "ange" } })]);
ok(ec.get("qa") === "demon" && ec.get("toi") === "ange" && F.PHRASES_FIL_VIDEOS.enDuelAvec("demon", false) === "⚔️ 😈 son Démon en duel" && F.PHRASES_FIL_VIDEOS.enDuelAvec("ange", true) === "⚔️ 😇 ton Ange en duel", "😇😈 sur les places : « ⚔️ 😈 son Démon en duel », « ⚔️ 😇 ton Ange en duel »");
const fr = F.duelsSurLaFrise([du("a", "attend-a", { t: 12.2 }), du("b", "fini", { t: 12.4 }), du("c", "eteint", { t: 30 }), du("d", "attend-b", { t: null }), du("e", "fini", { t: 40 }), du("f", "fini", { t: 50 }), du("g", "fini", { t: 60 })]);
ok(fr.map((x) => x.id).join() === "a,e,f", "⚔️ sur la frise : un par seconde, jamais éteint ni sans seconde, trois au plus");
const cv = (mien) => ({ question: "", cotes: [{ e: "😂", texte: "", qui: [{ q: "q1", moi: false }, { q: "moi", moi: true }] }, { e: "😐", texte: "", qui: [{ q: "q2", moi: false }] }], ...(mien ? { mien } : {}) });
ok(F.pensentLeContraire(cv()).size === 0 && F.pensentLeContraire(undefined).size === 0, "⚔️ sans camp choisi : personne ne « pense le contraire »");
ok([...F.pensentLeContraire(cv(1))].join() === "q2" && [...F.pensentLeContraire(cv(2))].join() === "q1", "⚔️ l'autre camp que le mien, jamais moi");
ok(F.pointsDesReactions(2) === "●●○○○" && F.pointsDesReactions(9) === "●●●●●", "🛋️ les points : « ●●○○○ »");
ok(F.PHRASES_FIL_VIDEOS.resteReactions(0) === "Tu as tout dit sur cette vidéo" && F.PHRASES_FIL_VIDEOS.attendsUnPeu(7) === "Encore 7 s avant ta prochaine réaction.", "🛋️ les mots de la limite");
// (🛋️ 14 décembre 2026, Découvrir simplifié, lot D1 : les vidéos et les débats terminés, rien d'autre)
const simple = F.filSimple(fil, [{ titre: "x", duel: { id: "d1" }, salle: {} }]);
ok(F.DECOUVRIR_SIMPLE === true && simple.every((x) => x.sorte === "video" || x.sorte === "debat"), "🛋️ le fil simplifié : des vidéos et des débats, ni séance, ni rendez-vous");
ok(simple[0].sorte === "video" && simple[1].sorte === "debat" && simple.filter((x) => x.sorte === "video").length === ids.length, "🛋️ il s'ouvre sur une vidéo, le débat juste après, aucune vidéo perdue");
ok(sorte(F.filAvecAutour(fil, [], null)).join() === ids.join(), "rien autour : les vidéos seules");

// ═══ 🎯 LES 40 VIDÉOS DU JOUR (phase 1, 3 décembre 2026) ═══
const grand = {};
for (const t of ["humour", "foot", "cuisine", "animaux", "musique"]) grand[t] = Array.from({ length: 15 }, (_, i) => v(`${t}-${i}`, 1000 - i));
grand.foot.push(v("humour-0", 5));
const j40 = F.videosDuJour(grand);
const tous40 = Object.values(j40).flat();
ok(tous40.length === F.VIDEOS_DU_JOUR && new Set(tous40.map((x) => x.id)).size === tous40.length, `quarante vidéos, chacune une fois (${tous40.length})`);
ok(Object.values(j40).every((l) => l.length === 8) && j40.humour[0].id === "humour-0" && j40.humour[7].id === "humour-7", "les thèmes à tour de rôle, chacun par vues décroissantes (8 × 5)");
ok(JSON.stringify(F.videosDuJour(grand)) === JSON.stringify(j40), "le même calcul pour toute la maison");
const peu = F.videosDuJour({ humour: [v("h1", 3), v("h2", 2)], foot: [v("f1", 10)] });
ok(Object.values(peu).flat().length === 3, "moins de quarante dans la sélection : toutes");
const filDuJour = F.ordreDesVideos({ parTheme: j40, passions: ["cuisine"], aimees: {} });
ok(filDuJour.length === 40 && filDuJour.every((c) => tous40.some((x) => x.id === c.id)), "le fil de chacun : ces quarante, dans son ordre");

// 🏅 (lot T4 de `choisir-ses-themes.md`) les vidéos de ses chaînes, de temps en temps
const ch = (id) => ({ id, titre: id, chaine: "Son club", duree: 60, theme: "foot", raison: { sorte: "chaine", nom: "Son club" } });
const glisse = F.glisserMesChaines(filDuJour, [ch("c1"), ch("c2"), ch(filDuJour[5].id), ch("c3"), ch("c4")]);
const ou = glisse.map((c, i) => (c.raison.sorte === "chaine" ? i : -1)).filter((i) => i >= 0);
ok(glisse.length === 43 && ou.join() === "2,10,18", `trois vidéos de ses chaînes au plus, en 3ᵉ puis toutes les 8 places (${ou.join()})`);
ok(new Set(glisse.map((c) => c.id)).size === glisse.length, "… jamais une vidéo déjà dans le fil, jamais deux fois");
ok(F.glisserMesChaines(filDuJour, []).length === 40, "sans chaîne : le fil tel quel");
ok(F.glisserMesChaines([], [ch("c1")]).map((c) => c.id).join() === "c1", "un fil vide : la vidéo de sa chaîne quand même");
ok(F.PHRASES_FIL_VIDEOS.deTaChaine("OM") === "⭐ OM", "« ⭐ OM » sur la carte");

console.log(echecs ? `\n${echecs} échec(s).` : "\nL'ordre du fil des vidéos : tout est bon.");
process.exit(echecs ? 1 : 0);
