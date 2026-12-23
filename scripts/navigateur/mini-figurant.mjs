// 🎬 LE PETIT CLIKME, LOT MC6 (`docs/univers/mini-clikme.md` § 3.6), contre le faux Supabase (aucune image fabriquée).
//
// Kilian cherche un figurant : ses clients, ou tout Dax ; seulement ceux qui ont dit oui. Il écrit la phrase ; la demande
// arrive dans les messages. Un non est un non ; au oui, le Mini-moi entre dans l'épisode spectacle et dit cette phrase, mot
// pour mot. Et la garde : personne sans son accord, une autre ville ne se voit pas, changer d'avis le retire.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { ID_K, K, SELFIE, ia, kilianPret, mini, poserCarnet, pro, vrai } from "./mini-commun.mjs";

await kilianPret();
const images = async () => (await ia()).filter((x) => x.startsWith("GIMAGE")).length;
const le = new Date(Date.now() - 86_400_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const jeton = (n) => `essai-mini-${n}-0123456789abcdef`;
const chez = [{ site: ID_K, nom: "Chez Kilian", avis: "x", le }];
const gens = [
  ["toma", "aaaaaaaaaaaa", "Thomas", "Dax", "demon", chez],
  ["aure", "bbbbbbbbbbbb", "Aurélia", "DAX 40100", "ange", []],
  ["rose", "cccccccccccc", "Rose", "Dax", "normal", chez],
  ["jean", "dddddddddddd", "Jean", "Bordeaux", "heros", []],
];
for (const [n, id, prenom, ville, role, commerces] of gens) await poserCarnet(jeton(n), { id, prenom, ville, role, roles: { [role]: { le, par: "avis" } }, commerces }, { [role]: costume(role) });
const [THOMAS, AURELIA, , JEAN] = gens.map(([n]) => jeton(n));
const demandes = async (j) => (await mini(j, "etat")).carnet.demandes;

await pro("photo", { photo: SELFIE });
await pro("ecrire");
vrai((await pro("figurants", { ou: "ville" })).figurants.length === 0, "personne n'a encore dit oui : personne à trouver");
for (const j of [THOMAS, AURELIA, JEAN]) await mini(j, "figurant", { oui: true });
let r = await pro("figurants", { ou: "ville" });
vrai(r.ville === "Dax" && r.figurants.map((f) => f.prenom).sort().join() === "Aurélia,Thomas", "tout Dax : ceux qui ont dit oui, pas Rose, ni Jean de Bordeaux");
vrai((await pro("figurants", { ou: "clients" })).figurants.map((f) => f.prenom).join() === "Thomas", "mes clients : Thomas");
vrai((await pro("figurant-demander", { figurant: "cccccccccccc", phrase: "Coucou" })).statut === 409, "Rose n'a pas dit oui : on ne lui demande rien");
vrai((await pro("figurant-demander", { figurant: "../aaaa", phrase: "Coucou" })).statut === 409 && (await pro("figurant-demander", { figurant: "aaaaaaaaaaaa", phrase: "" })).statut === 400, "un inconnu, une phrase vide : refusés");
const avant = await images();

const b = await lancer();
const erreurs = [];
const telephone = async () => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
  p.on("dialog", (d) => void d.accept());
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(300);
  const l = await p.evaluate(() => document.documentElement.scrollWidth);
  vrai(l <= 390 && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/figurant-${nom}.png` });
};

// ─── le pro cherche, et demande ───
const k = await telephone();
await k.goto(`${BASE}/autour-de-moi/assistante/serie?site=${K}&k=jeton-test`, { waitUntil: "networkidle" });
await ouvrirLEpisode(k);
await k.click("[data-trouver-figurant]");
await k.waitForSelector("[data-figurant-trouve=aaaaaaaaaaaa]");
await k.click("[data-ou=ville]");
await k.waitForSelector("[data-figurant-trouve=bbbbbbbbbbbb]");
await vue(k, "1-trouver");
await k.fill("[data-chercher]", "aurel");
vrai((await k.locator("[data-figurant-trouve]").count()) === 1, "« aurel » trouve Aurélia");
await k.click("[data-figurant-trouve=bbbbbbbbbbbb]");
await k.fill("[data-figurant-phrase]", "Je suis venue pour le croissant.");
await vue(k, "2-la-phrase");
await k.click("[data-envoyer-demande]");
await k.waitForFunction(() => document.body.innerText.includes("Demande envoyée à Aurélia"));
await vue(k, "3-envoyee");

// ─── elle dit non ───
const a = await telephone();
const versLaDemande = async (p, j) => {
  await p.goto(`${BASE}/m/${j}`, { waitUntil: "networkidle" });
  await p.waitForSelector("[data-pastille]");
  await p.click("[data-onglet-mini=messages]");
  await p.click("[data-demande-pro]");
  await p.waitForSelector("[data-repondre=oui]");
};
await versLaDemande(a, AURELIA);
vrai((await a.innerText("[data-bulle]")) === "Je suis venue pour le croissant.", "elle voit la phrase exacte, sur la photo du commerce");
await vue(a, "4-la-demande");
const [d0] = await demandes(AURELIA);
vrai((await mini(THOMAS, "repondre-pro", { demande: d0.id, oui: true })).statut === 410, "personne ne répond à sa place");
await a.click("[data-repondre=non]");
await a.waitForFunction(() => !document.querySelector("[data-demande-pro]") && document.body.innerText.includes("Messages"));
vrai((await demandes(AURELIA)).length === 0, "non, c'est non : la demande disparaît");
vrai((await pro("figurant-demander", { figurant: "bbbbbbbbbbbb", phrase: "Allez !" })).statut === 409, "on n'insiste pas la même semaine");

// ─── lui dit oui ───
const PHRASE = "Je viens juste pour le pain.";
await pro("figurant-demander", { figurant: "aaaaaaaaaaaa", phrase: PHRASE });
vrai((await pro("figurant-demander", { figurant: "aaaaaaaaaaaa", phrase: "Encore" })).statut === 409, "un seul figurant par semaine");
const t = await telephone();
await versLaDemande(t, THOMAS);
await t.click("[data-repondre=oui]");
await t.waitForFunction(() => document.body.innerText.includes("Tu joues dans l’épisode"));
await vue(t, "5-oui");
let sem = (await pro("semaine")).semaine;
let i = sem.invites.find((x) => x.etat === "pret");
vrai(i?.nom === "Thomas" && i.phrase === PHRASE && !i.figurant && i.persos[0].image, "son Mini-moi est dans l'épisode (et son carnet reste secret)");
sem = (await pro("ecrire", { n: 1 })).semaine;
const dites = sem.episodes.find((e) => e.n === 1).repliques.filter((x) => x.qui === i.persos[0].id);
vrai(dites.length === 1 && dites[0].texte === PHRASE, "l'épisode réécrit : il dit sa phrase, mot pour mot, et rien d'autre");
await k.reload({ waitUntil: "networkidle" });
await ouvrirLEpisode(k);
await k.waitForSelector("[data-invite-etat=pret]");
await vue(k, "6-il-joue");

// ─── il change d'avis ───
await t.click("[data-ne-plus-jouer]");
await t.waitForFunction(() => !document.querySelector("[data-ne-plus-jouer]"));
sem = (await pro("semaine")).semaine;
i = sem.invites.find((x) => x.nom === "Thomas");
vrai(i.etat === "retire" && !sem.episodes[0].repliques.some((x) => x.qui === i.persos[0].id), "il se retire : il n'est plus dans l'épisode");
await mini(THOMAS, "figurant", { oui: false });
await mini(AURELIA, "effacer");
vrai((await pro("figurants", { ou: "ville" })).figurants.length === 0, "réglage éteint, ou tout effacé : on ne les trouve plus");
vrai((await images()) === avant, "aucune image fabriquée");
vrai(erreurs.length === 0, `aucune erreur (${erreurs.join(" | ")})`);
await b.close();
console.log("🎬 Le petit ClikMe, lot 6 : tout est bon.");

async function ouvrirLEpisode(p) {
  await p.waitForSelector("[data-creer]");
  await p.click("[data-creer]");
  await p.click("[data-creer-semaine]");
  await p.click('[data-episode="1"]');
  await p.waitForSelector("[data-invites]");
}
