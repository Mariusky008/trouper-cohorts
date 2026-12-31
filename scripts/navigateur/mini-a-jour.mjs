// 🔄 LE PETIT CLIKME SE MET À JOUR TOUT SEUL (`src/app/m/a-jour.ts`), contre le faux Supabase (0 $) : au retour, sur un onglet nu, une seule
// fois, et jamais pendant qu'il écrit, qu'il crée ou qu'il est dans une conversation.
import fs from "node:fs";
import { BASE, lancer } from "./commun.mjs";
import { poser, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const [ZOE, YAN] = ["zoee", "yann"].map((x) => `essai-ajour-${x}-0123456789abcde`);
const image = { normal: fs.readFileSync("public/mini/costumes/normal.webp") };
const carnet = (id, prenom, ami) => ({ id, prenom, ville: "Dax", role: "normal", roles: { normal: { le, par: "achat" } }, naissance: "1990-04", amis: [{ ...ami, le }] });
await poserCarnet(ZOE, carnet("5c5c5c5c5c5c", "Zoé", { id: "5d5d5d5d5d5d", prenom: "Yann" }), image);
await poserCarnet(YAN, carnet("5d5d5d5d5d5d", "Yann", { id: "5c5c5c5c5c5c", prenom: "Zoé" }), image);
const M = "a1a1a1a1a1a1a1a1";
await poser(`_crees/${M}/fiche.json`, { id: M, de: "5d5d5d5d5d5d", par: "Yann", le, etat: "pret", public: true, publieLe: le, nom: "Le pirate", geste: "Il salue", personnage: "x", action: "x", double: "" });
await poser(`_crees/${M}/mini.webp`, image.normal, "image/webp");
await poser(`_crees-publics/${M}.json`, {});

const b = await lancer({});
const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
let [enLigne, demandes, chargements] = ["ici", 0, 0];
await p.route("**/api/mini/version", (r) => (demandes++, r.fulfill({ json: { version: enLigne } })));
p.on("load", () => chargements++);
const revenir = async () => {
  await p.waitForTimeout(5_100);
  await p.evaluate(() => window.dispatchEvent(new Event("focus")));
  await p.waitForTimeout(1_500);
};
const vraie = await (await fetch(`${BASE}/api/mini/version`)).json();
vrai(typeof vraie.version === "string" && vraie.version.length > 2, "le serveur dit sa version");

await p.goto(`${BASE}/m/${ZOE}#messages`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=minis]");
await p.waitForSelector("[data-immeuble]");
chargements = 0;
await revenir();
vrai(demandes === 1 && chargements === 0, "la même version : rien ne bouge");

enLigne = "v2";
await p.click("[data-creer-le-mien]");
await p.waitForSelector("[data-immeuble]", { state: "detached" });
await revenir();
vrai(chargements === 0, "il crée un Mini-moi : elle attend");
await p.click(".pm-ret");
await p.click("[data-onglet-mini=messages]");
await p.waitForTimeout(3_000);
await p.waitForSelector("[data-onglet-mini=messages]");
vrai(chargements === 1, "il repasse par un onglet : elle se met à jour");
await revenir();
vrai(chargements === 1, "une seule fois par version");

enLigne = "v3";
await p.click("[data-fil=\"5d5d5d5d5d5d\"]");
await p.waitForSelector("[data-mot]");
chargements = 0;
await p.fill("[data-mot]", "J'arrive dans cinq minutes");
await revenir();
vrai(chargements === 0 && (await p.inputValue("[data-mot]")) === "J'arrive dans cinq minutes", "dans une conversation : jamais, et ce qu'il écrit reste là");

await p.goto("about:blank");
await p.goto(`${BASE}/m/${ZOE}#messages`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=minis]");
await p.waitForSelector("[data-immeuble]");
chargements = 0;
await revenir();
for (let k = 0; k < 60 && !chargements; k++) await p.waitForTimeout(100);
await p.waitForSelector("[data-immeuble]");
vrai(chargements === 1 && !(await p.evaluate(() => location.hash)), "dans la collection : à jour, et de retour sur le même onglet");
await b.close();
console.log("✅ Le petit ClikMe se met à jour tout seul : tout passe.");
