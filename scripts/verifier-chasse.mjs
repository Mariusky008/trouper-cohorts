// 🏃 LA CHASSE (essai) : les règles, sans téléphone. Le tirage, la ville qui s'allume, « qui court se voit », la voix en petit paquet,
// le film de trente secondes et ce que le jeu retient.   node scripts/verifier-chasse.mjs
import { readFileSync } from "node:fs";
import ts from "typescript";

const code = ts.transpileModule(readFileSync(new URL("../src/lib/direct/chasse.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const R = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
let rates = 0;
const vrai = (ok, quoi) => {
  console.log(`${ok ? "✅" : "❌"} ${quoi}`);
  if (!ok) rates++;
};

// où l'on est
const c = { lat: 43.71, lng: -1.05 };
const p = R.enMetres(c, { lat: 43.71 + 100 / 110574, lng: -1.05 + 50 / (111320 * Math.cos((43.71 * Math.PI) / 180)) });
vrai(Math.abs(p.x - 50) < 0.5 && Math.abs(p.y - 100) < 0.5, "cent mètres au nord, cinquante à l'est");
vrai(Math.round(R.cap({ x: 0, y: 0 }, { x: 10, y: 0 })) === 90 && R.vers(90, 0) === "à droite" && R.vers(90, 90) === "devant toi" && R.vers(10, 200) === "derrière toi", "la direction suit le téléphone");

// la ville, la zone
vrai(!R.villeAllumee(179) && R.villeAllumee(180) && R.villeAllumee(189) && !R.villeAllumee(190) && R.villeAllumee(840) && R.prochaineVille(200) === 360 && R.prochaineVille(850) === null, "la ville s'allume dix secondes, toutes les trois minutes puis chaque minute");
vrai(R.rayonA(0) === 300 && R.rayonA(660) === 225 && R.rayonA(900) === 150, "le terrain se resserre de 300 à 150 mètres");

// courir, rester sur place
const marche = (v, n, pas = 2, p0 = 8) => Array.from({ length: n }, (_, i) => ({ x: v * i * pas, y: 0, t: 100 + i * pas, p: p0 }));
vrai(!R.court(marche(1.5, 10)) && !R.court(marche(2.2, 10)) && R.court(marche(3, 10)), "marcher, même vite, ne se voit pas ; courir se voit");
vrai(!R.court(marche(5, 4)) && !R.court(marche(4, 10, 2, 60)), "ni six secondes pour attraper un feu vert, ni un GPS trop flou");
vrai(!R.court([{ x: 0, y: 0, t: 0 }, { x: 200, y: 0, t: 60 }]), "un trou dans le GPS n'est pas une course");
const assis = marche(0, 110).map((q, i) => ({ ...q, x: (i % 5) * 4 }));
vrai(R.immobile(assis, 120) && !R.immobile(assis.slice(0, 60), 120) && !R.immobile(marche(1, 100), 120) && !R.immobile(assis, 250), "trois minutes au même endroit, pas avant");

// le tirage
const comptes = {};
for (let i = 0; i < 4000; i++) {
  const t = R.tirage(["a", "b", "c", "d"], Math.random);
  if (t.proie === t.taupe || !t.taupe) rates++;
  comptes[t.proie] = (comptes[t.proie] ?? 0) + 1;
}
vrai(Object.values(comptes).length === 4 && Object.values(comptes).every((n) => n > 850 && n < 1150), "chacun a autant de chances d'être la proie, et la taupe est toujours une autre personne");
vrai(R.tirage(["a", "b", "c"], () => 0.5).taupe === null && R.tirage(["a", "b", "c"], () => 1).proie === "c", "à trois, pas de taupe");

// la voix
const onde = Float32Array.from({ length: 8000 }, (_, i) => 0.6 * Math.sin((2 * Math.PI * 440 * i) / 8000));
const rendue = R.deMu(R.enMu(onde));
const erreur = Math.sqrt(onde.reduce((m, v, i) => m + (v - rendue[i]) ** 2, 0) / onde.length);
vrai(erreur < 0.01 && R.enMu(onde).length === 8000 && Math.abs(R.deMu(R.enMu(new Float32Array(3)))[0]) < 1e-6, "la voix tient dans un octet par son, et revient presque pareille");
vrai((R.VOIX_MAX_S * R.F_VOIX * 16) / 9 < 200_000, "la voix la plus longue passe dans un message du canal (256 Ko)");

// le film
const faits = [
  { t: 200, genre: "voix", qui: "k", voix: "1" }, { t: 260, genre: "voix", qui: "k", voix: "2" }, { t: 300, genre: "voix", qui: "k", voix: "3" }, { t: 320, genre: "voix", qui: "k", voix: "4" },
  { t: 400, genre: "voix", qui: "taupe", voix: "5" }, { t: 500, genre: "accusation", qui: "k", texte: "e" }, { t: 150, genre: "phrase", qui: "p", texte: "Par ici" }, { t: 600, genre: "course", qui: "p" },
];
const f = R.moments(faits, "taupe", () => 6, 700);
vrai(f.liste.length === 5 && f.liste.some((m) => m.voix === "5") && f.liste.some((m) => m.genre === "accusation") && f.liste.every((m, i) => !i || m.t >= f.liste[i - 1].t), "cinq moments au plus, dans l'ordre, et toujours le mensonge de la taupe");
vrai(f.total >= 14 && f.total <= 34, `le film dure ${f.total.toFixed(0)} secondes`);
let d = -1;
let droit = true;
for (let s = 3; s < f.total - 4; s += 0.1) {
  const x = R.tempsDuFilm(s, f.liste, f.total, 700).t;
  if (x < d - 0.01 || x > 700.01) droit = false;
  d = x;
}
vrai(droit && d > 680, "le temps du film avance toujours, jusqu'à la fin de la partie");
vrai(R.moments([], null, () => 0, 500).liste.length === 0, "une partie sans un mot a quand même son film");

// ce que le jeu retient
const s = (x) => ({ le: "", moi: "Léa", joueurs: ["Léa", "Kilian", "Élodie", "Tom"], proie: "Élodie", taupe: "Kilian", issue: "temps", ...x });
const r1 = R.rappels([s(), s({ proie: "Tom", issue: "attrapee", par: "Léa" })], "léa", ["Léa", "Kilian", "Élodie", "Tom"]);
vrai(r1[0] === "Kilian t’a menti 2 fois." && r1[1] === "Élodie vous a toujours échappé.", r1.join(" "));
vrai(R.rappels([s({ proie: "Léa" })], "Léa", ["Léa", "Kilian"]).length === 0, "la taupe de la proie ne lui a pas menti");
vrai(R.rappels([s({ taupe: "Léa" })], "Léa", ["Léa", "Tom"])[0].startsWith("La dernière fois, la taupe"), "et il se souvient de toi aussi");
vrai(R.rappels([s()], "Léa", ["Léa", "Zoé"]).length === 0 && R.rappels([], "Léa", ["Léa", "Kilian"]).length === 0, "rien à dire d'un inconnu");
vrai(!/exemple/i.test(["essai.tsx", "film.tsx", "moteur.ts"].map((n) => readFileSync(new URL(`../src/app/essai-chasse/${n}`, import.meta.url), "utf8")).join("")), "jamais « exemple » à l'écran");

// ─── jouer seul : la ville dessinée, et des parties entières jouées par les Mini-moi, montre accélérée ───
{
  const { mkdtempSync, rmSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const la = mkdtempSync(join(tmpdir(), "chasse-"));
  for (const f of ["lib/direct/chasse", "lib/direct/chasse-ville", "app/essai-chasse/moteur", "app/essai-chasse/secret", "app/essai-chasse/seul", "app/essai-live/liaison"]) {
    const js = ts.transpileModule(readFileSync(new URL(`../src/${f}.ts`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    writeFileSync(join(la, `${f.split("/").pop()}.mjs`), js.replace(/from "([^"]+)"/g, (_, x) => `from "./${x.split("/").pop()}.mjs"`));
  }
  const de = (n) => import(pathToFileURL(join(la, `${n}.mjs`)).href);
  let T = 0;
  let n = 0;
  const file = new Map();
  const poser = (x) => (file.set(++n, x), n);
  globalThis.window = { setTimeout: (f, ms = 0) => poser({ f, a: T + ms }), setInterval: (f, ms) => poser({ f, a: T + ms, ms }), clearInterval: (i) => file.delete(i), clearTimeout: (i) => file.delete(i) };
  globalThis.document = { hidden: false, addEventListener() {}, removeEventListener() {} };
  const avance = (ms) => {
    const fin = T + ms;
    for (;;) {
      let b = null;
      for (const [i, x] of file) if (x.a <= fin && (!b || x.a < b[1].a)) b = [i, x];
      if (!b) break;
      T = Math.max(T, b[1].a);
      if (b[1].ms) b[1].a += b[1].ms;
      else file.delete(b[0]);
      b[1].f();
    }
    T = fin;
  };
  const V = await de("chasse-ville");
  const { Seul } = await de("seul");
  const loin = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let arrive = true;
  for (let i = 0; i < 300; i++) {
    const a = V.dansLaRue({ x: (Math.random() - 0.5) * 520, y: (Math.random() - 0.5) * 520 });
    const b = V.dansLaRue({ x: (Math.random() - 0.5) * 520, y: (Math.random() - 0.5) * 520 });
    const ch = V.chemin(a, b);
    const p = V.enLieu(ch.lieux.at(-1) ?? a);
    if (loin(p, V.enLieu(b)) > 0.01 || ch.long < loin(V.enLieu(a), V.enLieu(b)) - 0.01) arrive = false;
  }
  vrai(arrive, "dans la ville, on arrive toujours où l'on a touché, par les rues");
  const i = V.surImage({ x: 120, y: -80 });
  vrai(loin(V.depuisImage(i.u, i.v), { x: 120, y: -80 }) < 0.01, "toucher l'image donne le bon endroit de la ville");
  const bilan = {};
  for (const role of ["proie", "taupe", "chasseur"]) {
    let gagne = 0;
    for (let k = 0; k < 12; k++) {
      file.clear();
      const s = new Seul("jean", {}, role);
      avance(100);
      const p = s.moi;
      if (p.role !== role) rates++;
      let dernier = -99;
      for (let j = 0; !p.issue && j < 2200; j++) {
        s.pas(0.5);
        avance(100);
        const t = p.temps();
        const m = s.monCorps;
        if (t - dernier < 10) continue;
        dernier = t;
        if (role === "proie") {
          const d = p.coeur || R.villeAllumee(t) ? [...p.autres.values()] : t < R.AVANCE ? [{ x: 0, y: 0 }] : [];
          if (!m.suite.length || p.coeur || Math.hypot(m.lieu.x, m.lieu.y) > R.rayonA(t + 50) - 6) m.aller(V.fuir(m.lieu, d, R.rayonA(t + 60), Math.random));
        } else if (!m.suite.length || (role === "chasseur" && p.vueProie)) m.aller(role === "chasseur" && p.vueProie ? V.dansLaRue(p.vueProie) : V.versLe(null, R.rayonA(t), Math.random));
        if (p.pres) p.attraper();
      }
      avance(900);
      if (!p.issue || p.bilans.size !== 4) rates++;
      if ((p.issue?.issue === "temps") === (role !== "chasseur")) gagne++;
      s.fermer();
    }
    bilan[role] = gagne;
  }
  rmSync(la, { recursive: true, force: true });
  vrai(Object.values(bilan).every((g) => g <= 11) && Object.values(bilan).some((g) => g > 0), `seul, 36 parties finies sans accroc ; gagnées sur 12 : proie ${bilan.proie}, taupe ${bilan.taupe}, chasseur ${bilan.chasseur}`);
}

console.log(rates ? `\n${rates} raté(s)` : "\nTout est bon.");
process.exit(rates ? 1 : 0);
