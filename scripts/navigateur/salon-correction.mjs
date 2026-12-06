// ✏️ LA CORRECTION DE L'ÉCRIT, DANS LE SALON DU DUO (`src/lib/direct/correction.ts`, `src/app/salon/corriger.tsx` ; décidée
// le 6 décembre 2026) — l'adresse d'essai `/univers/salon?avec=<clé>`, sur un iPhone, contre le faux Supabase et sa fausse
// IA de texte (jamais OpenAI).
//
// Léa écrit à Sam. Un seul mot : pas de crayon. « jsp si sa vaut le cou mais jai trop rit 😂 » : « ✏️ Corriger » paraît
// au-dessus du champ ; rien n'a bougé dans le champ. Un toucher : la carte, quatre mots verts (« ça », « coup », « j’ai »,
// « ri »), « jsp » et 😂 restent ; un toucher sur « j’ai » remet « jai » (ambre) ; « ✓ Prendre » met le texte choisi dans le
// champ, rien n'est parti. « Garder mes mots » ne change rien. Une phrase réécrite par l'IA : jetée (« Je n'y touche
// pas »). Pas de faute : « ✓ Rien à corriger ». Ni débordement, ni erreur, ni le mot « exemple ».
import sharp from "sharp";
import crypto from "node:crypto";
import { BASE, D, F, lancer } from "./commun.mjs";

const STOCK = F.replace("/rest/v1", "/storage/v1/object");
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const cleProfil = (h) => crypto.createHash("sha256").update(`clikme-profil:${h}`).digest("hex").slice(0, 16);

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await semer("admins", [{ user_id: ADMIN }]);
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const session = {
  access_token: "faux-admin",
  token_type: "bearer",
  expires_in: 86400,
  expires_at: Math.floor(Date.now() / 1000) + 86400,
  refresh_token: "faux",
  user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} },
};
const qui = (n, prenom) => ({ id: `5a105a10-0000-4000-8000-0000000f40${String(n).padStart(2, "0")}`, jeton: `jeton-salon-conv-nav-00${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const SAM = qui(2, "Sam");
for (const x of [LEA, SAM]) x.cle = cleProfil(x.id);
const maintenant = new Date().toISOString();
await semer("human_habitants", [LEA, SAM].map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
for (const x of [LEA, SAM]) {
  await deposer(`${x.id}/neutre-essai.png`, PNG, "image/png");
  await json(`profils/${x.cle}.json`, { h: x.id });
}
await semer(
  "clik_ma_figurine",
  [LEA, SAM].map((x) => ({ habitant_id: x.id, prenom: x.prenom, photo: `${x.id}/photo.jpg`, accord_le: maintenant, neutre: `${x.id}/neutre-essai.png`, parle: `${x.id}/neutre-essai.png`, prete_le: maintenant })),
);
await json(`${LEA.id}/proches.json`, { ids: [SAM.id] });
await json(`${SAM.id}/proches.json`, { ids: [LEA.id] });
// (🚪 le duo s'est déjà installé dans le salon : pas de « Où vous installez-vous ? » — c'est l'essai `salon-pieces.mjs`)
await json(`fils/${[LEA.id, SAM.id].sort().join("_")}/piece.json`, { piece: "salon", le: maintenant });
// (le salon : une pièce en hauteur, ses places relevées)
const piece = (fond) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1536"><rect width="1024" height="1000" fill="${fond}"/><rect y="1000" width="1024" height="536" fill="#8a6a4a"/><rect x="160" y="1050" width="704" height="300" rx="60" fill="#3c6e8a"/><rect x="620" y="200" width="300" height="260" fill="#bfe3ff"/></svg>`))
    .png()
    .toBuffer();
for (const [n, f] of [["decor.png", "#5b4a6e"], ["lumiere-matin.png", "#9a8ab0"], ["lumiere-nuit.png", "#1d1830"]]) await deposer(`pieces-duo/salon/${n}`, await piece(f), "image/png");
await json("pieces-duo/salon/releve.json", { le: maintenant, emplacements: { cadres: [], places: [{ x: 0.3, y: 0.72, hauteur: 0.3 }, { x: 0.7, y: 0.72, hauteur: 0.3 }] } });
// (leurs figurines du nouveau style, et leurs calques déjà faits)
const assise = (couleur) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200"><ellipse cx="400" cy="330" rx="200" ry="190" fill="${couleur}"/><rect x="355" y="500" width="90" height="70" fill="${couleur}"/><rect x="160" y="550" width="480" height="560" rx="50" fill="#5a3a2a"/></svg>`))
    .png()
    .toBuffer();
const poster = (q, corps) => fetch(`${BASE}/api/direct/${corps.action === "calques" ? "salon" : "proches"}`, { method: "POST", headers: { "content-type": "application/json", cookie: `clikme_habitant=${q.jeton}` }, body: JSON.stringify(corps) });
for (const x of [LEA, SAM]) {
  await deposer(`${x.id}/perso/v1/assise.png`, await assise(x === LEA ? "#e0a070" : "#7090e0"), "image/png");
  const fiche = { version: 1, style: "collection-1", creee_le: maintenant, validee_le: maintenant, references: { assise: { chemin: `${x.id}/perso/v1/assise.png` } }, historique: [{ version: 1, le: maintenant, raison: "« C’est moi ! »", style: "collection-1" }] };
  await json(`${x.id}/perso/v1/fiche.json`, fiche);
  await json(`${x.id}/perso/fiche.json`, fiche);
  ok((await poster(x, { action: "calques" })).status === 200, `les calques de ${x.prenom}, faits`);
}
// (Sam a écrit deux messages, et il est là)
for (const t of ["J’ai trouvé le resto 🍝", "Coucou Léa ! Tu viens ce soir ?"]) ok((await poster(SAM, { action: "ecrire", cle: LEA.cle, texte: t })).status === 200, `Sam écrit « ${t} »`);
await poster(SAM, { action: "la" });

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([
  { name: "sb-127-auth-token", value: `base64-${b64(session)}`, url: BASE },
  { name: "clikme_habitant", value: LEA.jeton, url: BASE },
]);
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(String(e)));
p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && erreurs.push(m.text()));
const attendre = async (f, ms = 8000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (await f().catch(() => false)) return true;
    await p.waitForTimeout(100);
  }
  return false;
};
const texte = async (sel) => (await p.locator(sel).first().innerText({ timeout: 5000 }).catch(() => "")).replace(/\s+/g, " ").trim();

// ═══ L'ARRIVÉE ═══
await p.goto(`${BASE}/univers/salon?avec=${SAM.cle}`, { waitUntil: "networkidle" });
ok(await attendre(async () => (await p.locator('.sd-scene[data-pret][data-calques="poses"] .sc-fig').count()) === 2, 15000), "le salon : la pièce et les deux figurines posées");
const champ = p.locator(".sd-saisie input");
const crayon = p.locator("[data-crayon]");

// ═══ LE CRAYON ═══
await champ.fill("coucou");
await p.waitForTimeout(200);
ok((await crayon.count()) === 0, "un seul mot : pas de crayon");
const faute = "jsp si sa vaut le cou mais jai trop rit 😂";
await champ.fill(faute);
ok(await attendre(async () => (await crayon.count()) === 1), "deux mots et plus : « ✏️ Corriger » paraît");
ok((await texte("[data-crayon]")) === "✏️ Corriger" && (await champ.inputValue()) === faute, "… et rien n'a bougé dans le champ (rien ne se corrige tout seul)");
const placeCrayon = await p.evaluate(() => {
  const c = document.querySelector("[data-crayon]").getBoundingClientRect();
  const s = document.querySelector(".sd-saisie").getBoundingClientRect();
  return { auDessus: c.bottom <= s.top + 1, aDroite: c.right > s.left + s.width / 2, dedans: c.left >= 0 && c.right <= window.innerWidth };
});
ok(placeCrayon.auDessus && placeCrayon.aDroite && placeCrayon.dedans, `… au-dessus du champ, à droite (${JSON.stringify(placeCrayon)})`);
await p.screenshot({ path: `${D}/salon-correction-1-crayon.png` });

// ═══ LA PROPOSITION ═══
await crayon.tap();
ok(await attendre(async () => (await p.locator("[data-correction]").count()) === 1), "un toucher : la carte de la correction");
const verts = await p.locator("[data-correction] .sd-mot").allInnerTexts();
ok(verts.join("|") === "ça|coup|j’ai|ri", `quatre mots verts (${verts.join(", ")})`);
const phrase = await texte(".sd-correction-phrase");
ok(phrase.startsWith("jsp si ça") && phrase.endsWith("😂"), `« jsp » et 😂 restent (${phrase})`);
ok((await crayon.count()) === 0, "le crayon s'efface pendant la proposition");
await p.waitForTimeout(400);
await p.screenshot({ path: `${D}/salon-correction-2-proposition.png` });
await p.locator('[data-correction] .sd-mot:has-text("j’ai")').tap();
ok(await attendre(async () => (await p.locator("[data-correction] .sd-mot.garde").allInnerTexts()).join() === "jai"), "un toucher sur « j’ai » : son mot revient (« jai », en ambre)");
const envois = [];
p.on("request", (r) => r.url().includes("/api/direct/proches") && r.method() === "POST" && /"ecrire"/.test(r.postData() ?? "") && envois.push(r));
await p.locator("[data-prendre]").tap();
ok(await attendre(async () => (await champ.inputValue()) === "jsp si ça vaut le coup mais jai trop ri 😂"), `« ✓ Prendre » : le texte choisi dans le champ (${await champ.inputValue()})`);
ok((await p.locator("[data-correction]").count()) === 0 && envois.length === 0, "… la carte se ferme, et rien n'est parti");
ok(await attendre(async () => /à toi d’envoyer/.test(await texte("[data-corriger-note]")), 2000), "« ✓ C’est dans le champ, à toi d’envoyer »");

// ═══ GARDER SES MOTS ═══
await champ.fill("sa marche");
await crayon.tap();
ok(await attendre(async () => (await p.locator("[data-correction]").count()) === 1), "une autre relecture : la carte");
await p.locator("[data-garder-mots]").tap();
ok((await p.locator("[data-correction]").count()) === 0 && (await champ.inputValue()) === "sa marche", "« Garder mes mots » : rien ne change");

// ═══ JETÉE, OU RIEN À CORRIGER ═══
await champ.fill("réécris tout stp");
await crayon.tap();
ok(await attendre(async () => /Je n’y touche pas/.test(await texte("[data-corriger-note]"))), "une phrase réécrite par l'IA : jetée (« Je n’y touche pas : c’est toi qui sais »)");
ok((await champ.inputValue()) === "réécris tout stp" && (await p.locator("[data-correction]").count()) === 0, "… le champ n'a pas bougé");
await champ.fill("Tout va bien");
await crayon.tap();
ok(await attendre(async () => /Rien à corriger/.test(await texte("[data-corriger-note]"))), "pas de faute : « ✓ Rien à corriger »");

ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "rien ne déborde");
ok(!/exemple/i.test(await p.evaluate(() => document.body.innerText)), "jamais le mot interdit");
ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.slice(0, 3).join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nla correction de l'écrit dans le salon : tout est bon");
process.exit(echecs ? 1 : 0);
