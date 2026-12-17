// 👯 INVITER, AJOUTER, PARTAGER (17 décembre 2026), SANS TÉLÉPHONE — `src/lib/direct/amis.ts`.
//
// Ce qui se vérifie ici :
//   · le prénom de l'invité, nettoyé (pas de lien ni de balise glissés dans la chaise ou l'adresse) ;
//   · le lien d'invitation garde le lien de la table et y ajoute le prénom ;
//   · les textes : jamais le mot « exemple », jamais vides.
//
//   node scripts/verifier-amis.mjs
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
const A = charger("src/lib/direct/amis.ts");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

console.log("· le prénom de l'invité");
ok(A.prenomInvite("  Aurélia  ") === "Aurélia", "les espaces autour partent, les accents restent");
ok(A.prenomInvite("Jean-Philippe") === "Jean-Philippe", "le tiret reste");
ok(A.prenomInvite("<b>Gus</b>") === "bGusb", "pas de balise");
ok(A.prenomInvite("https://x.y") === "httpsxy", "pas d'adresse");
ok(A.prenomInvite("Maximilienne-Alexandra").length === 14, "14 signes au plus");
ok(A.prenomInvite("🎉🎉") === "", "que des émojis : rien");

console.log("· le lien d'invitation");
const t = "https://clikme.fr/bande/abc";
ok(A.lienPour(t, "Aurélia") === `${t}?pour=Aur%C3%A9lia`, "le prénom s'ajoute au lien de la table");
ok(A.lienPour(t, "") === t, "sans prénom : le lien tel quel");
ok(A.lienPour(`${t}?x=1`, "Lou") === `${t}?x=1&pour=Lou`, "un lien qui a déjà une question garde la sienne");
ok(A.lienSms("Hé", t).startsWith("sms:?&body=") && A.lienSms("Hé", t).includes(encodeURIComponent(t)), "le SMS porte le texte et le lien");
ok(A.PHRASES_AMIS.texteInvitation("Aurélia") === "Hé Aurélia ! J’ai un truc à te montrer… 👀", "le message d'invitation, à son prénom");

console.log("· les textes");
const textes = Object.values(A.PHRASES_AMIS).map((v) => (typeof v === "function" ? v("Aurélia") : v));
ok(textes.every((x) => typeof x === "string" && x.length > 0), "aucun texte vide");
ok(textes.every((x) => !/exemple/i.test(x)), "jamais le mot « exemple »");

if (echecs) {
  console.log(`\n${echecs} échec(s)`);
  process.exit(1);
}
console.log("\nTout est bon.");
