// 🔗 LES APERÇUS DES LIENS (`lib/og/scene-partage.tsx`) : ce que montre WhatsApp quand on envoie un lien, contre le faux Supabase.
//
// Le 24 décembre 2026, le lien « Mon Mini-moi, à garder pour moi » montrait encore le fantôme et « votre commerce en direct dans
// votre ville ». Chaque lien a maintenant son titre, sa phrase et son image : large, légère (WhatsApp laisse tomber au-delà de
// 600 Ko), et plus rien de l'ancien site.
import fs from "node:fs";
import { BASE, D } from "./commun.mjs";
import { FAUX, ID_K, kilianPret, mini, poserCarnet, pro, vrai } from "./mini-commun.mjs";

const sharp = (await import("sharp")).default;
const AVIS = await kilianPret();
const KILIAN = "essai-mini-aper-0123456789abcdef";
const demon = fs.readFileSync("public/serie-pro/accueil/kilian-demon-assis.webp");
await poserCarnet(KILIAN, { id: "aaaaaaaaaaaa", prenom: "Kilian", ville: "Dax", role: "demon", roles: { demon: { le: new Date().toISOString(), par: "avis" } }, commerces: [{ site: ID_K, nom: "Chez Kilian", avis: "x", le: new Date().toISOString() }] }, { demon });
const place = (await mini(KILIAN, "places")).carnet.places[0].jeton;
const { serie } = await pro("etat");
const de = (r) => serie.personnages.find((p) => p.role === r).id;
for (const [r, f] of [["patron", "public/accueil/img/minimoi.webp"], ["ange", "public/serie-pro/accueil/kilian-ange-assis.webp"], ["demon", "public/serie-pro/accueil/kilian-demon-assis.webp"]])
  await fetch(`${FAUX}/storage/v1/object/figurines-clients/serie-pro/${ID_K}/p/${de(r)}/assis.webp`, { method: "POST", headers: { "content-type": "image/webp" }, body: fs.readFileSync(f) });
const fabiano = (await pro("ajouter", { role: "employe", nom: "Fabiano", metier: "Serveur", reel: true })).id;
const employe = (await pro("lien", { id: fabiano })).lien;

const balise = (h, nom) => h.match(new RegExp(`<meta (?:property|name)="${nom}" content="([^"]*)"`))?.[1].replace(/&amp;/g, "&").replace(/&#x27;/g, "'") ?? "";
const LIENS = [
  ["clikme", "/accueil/index.html", /Mini-moi/],
  ["creer", "/m", /Crée ton Mini-moi/],
  ["cadeau", "/m?code=ABCD-2345", /t’est offert/],
  ["mon-espace", `/m/${KILIAN}`, /à garder pour moi/],
  ["place", `/m/place/${place}`, /Kilian t’a gardé une place chez Kilian/],
  ["avis", `/serie-pro/avis/${AVIS}`, /ton avis en scène/],
  ["employe", employe, /Fabiano, tu entres dans la série de Chez Kilian/],
  ["pro", "/commerce", /Votre activité devient une série/],
  ["ancien-lien", `/m/${"x".repeat(32)}`, /à garder pour moi/],
];
const apercus = [];
for (const [nom, chemin, titre] of LIENS) {
  const h = await (await fetch(`${BASE}${chemin}`, { headers: { "user-agent": "WhatsApp/2.23.20.0" } })).text();
  const [t, d, i] = [balise(h, "og:title"), balise(h, "og:description"), balise(h, "og:image")];
  vrai(titre.test(t) && d && !/en direct dans votre ville|fiche Google/i.test(h.slice(0, h.indexOf("</head>"))), `${nom} : « ${t} »`);
  const r = await fetch(i.replace(/^https?:\/\/[^/]+/, BASE));
  const b = Buffer.from(await r.arrayBuffer());
  const m = await sharp(b).metadata();
  vrai(r.status === 200 && m.width === 1200 && m.height === 630 && b.length < 300_000, `${nom} : son image, ${Math.round(b.length / 1000)} Ko`);
  fs.writeFileSync(`${D}/apercu-${nom}.jpg`, b);
  apercus.push({ nom, t, d });
}
const moi = await fetch(`${BASE}/api/mini/apercu?m=${KILIAN}`);
vrai((moi.headers.get("cache-control") ?? "").includes("private"), "l'image d'une personne ne reste pas au bord du réseau");
vrai(!/Kilian|Dax/.test((await (await fetch(`${BASE}/m/${KILIAN}`)).text()).split("</head>")[0]), "son lien privé ne dit ni son prénom ni sa ville");
fs.writeFileSync(`${D}/apercus.json`, JSON.stringify(apercus));
console.log("🔗 Les aperçus des liens : tout est bon.");
