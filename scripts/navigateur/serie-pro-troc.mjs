// 🔁 CLIKME PRO — « TROC » (`docs/univers/troc.md`, 1er janvier 2027), contre le faux Supabase.
//
// Un restaurateur met son repas au troc, attend que sa ville s'ouvre (3 pros ici, 12 en ligne), passe une offre d'un geste,
// prend une coupe sans sortir d'argent ; la coiffeuse valide son code ; il rend ce qu'il doit en servant un voisin. Puis les
// petits écrans, l'ordinateur, et la page `/bon/<code>` qui sait qu'il est chez ClikMe Pro.
import { BASE, D, F, lancer } from "./commun.mjs";

const PHOTOS = process.env.ESSAI_PHOTOS ?? "";
const echec = (m) => {
  console.error(`❌ ÉCHEC ${m}`);
  process.exit(1);
};
const vrai = (c, m) => (c ? console.log(`  ok  ${m}`) : echec(m));
const sharp = (await import("sharp")).default;
const jpeg = async (fichier, r, g, b) => (PHOTOS ? sharp(`${PHOTOS}/${fichier}`) : sharp({ create: { width: 800, height: 1000, channels: 3, background: { r, g, b } } })).jpeg().toBuffer();
const url64 = (x) => `data:image/jpeg;base64,${x.toString("base64")}`;

const PROS = {
  kilian: { id: "eeeeeeee-0000-4000-8000-000000000021", slug: "chez-kilian-pau", nom: "Chez Kilian", activite: "Restaurant" },
  elodie: { id: "eeeeeeee-0000-4000-8000-000000000022", slug: "salon-elodie-pau", nom: "Salon Élodie", activite: "Coiffeur" },
  fleurs: { id: "eeeeeeee-0000-4000-8000-000000000023", slug: "fleurs-de-pau", nom: "Fleurs de Pau", activite: "Fleuriste" },
};
await fetch(`${F}/human_vitrine_sites`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(
    Object.values(PROS).map((x, i) => ({
      id: x.id, slug: x.slug, channel: "letter", business_name: x.nom, city: "Pau", activite: x.activite, address: "1 place Royale, 64000 Pau, France", latitude: 43.295 + i * 0.002, longitude: -0.37,
      pro_token: "jeton-test", published: true, est_client: true, diagnostic: {}, metadata: { serie_pro: true }, gallery_photos: [], services: [], assistant_kb: {},
    })),
  ),
});
const appel = async (route, slug, action, plus = {}) => {
  const r = await fetch(`${BASE}/api/site-internet/pro/${route}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, token: "jeton-test", action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const troc = (qui, action, plus) => appel("echanges", PROS[qui].slug, action, plus);

// ─── deux séries lancées (leurs Mini-moi s'assoient sur les photos) ; la fleuriste n'a pas de Mini-moi ───
const SELFIE = url64(await sharp({ create: { width: 300, height: 400, channels: 3, background: { r: 210, g: 170, b: 140 } } }).jpeg().toBuffer());
for (const qui of ["kilian", "elodie"]) {
  const { slug, nom, activite } = PROS[qui];
  const serie = (action, plus) => appel("serie", slug, action, plus);
  await serie("commencer", { nom, metier: activite });
  const role = (s, r) => s.personnages.find((p) => p.role === r);
  let s = (await serie("etat")).serie;
  await serie("selfie", { id: role(s, "patron").id, selfie: SELFIE, accord: true });
  for (let i = 0; i < 40 && !["patron", "ange", "demon"].every((r) => role(s, r)?.fabrication === "pret"); i++) s = (await serie("avancer")).serie;
  s = (await serie("lancer")).serie;
  vrai(Boolean(s?.lancee), `la série de ${nom} est lancée`);
}

const b = await lancer();
const erreurs = [];
const ouvrir = async (qui, width = 390, height = 844) => {
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await ctx.route("https://photos.essai.invalid/**", async (x) => x.fulfill({ contentType: "image/jpeg", body: x.request().url().includes("kilian") ? await jpeg("repas1.jpg", 180, 90, 40) : await jpeg("coupe.jpg", 200, 120, 160) }));
  const p = await ctx.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  await p.goto(`${BASE}/autour-de-moi/assistante/serie?site=${PROS[qui].slug}&k=jeton-test`, { waitUntil: "load" });
  await p.click("[data-onglet-troc]");
  return p;
};
const sansDebord = async (p, m) => vrai((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, `📱 rien ne déborde : ${m}`);
const vue = (p, n) => p.screenshot({ path: `${D}/troc-${n}.png` });

// ─── 1. il met son repas au troc ───
const p = await ouvrir("kilian");
await p.waitForSelector("[data-troc-debut]");
await p.waitForTimeout(700);
await vue(p, "1-debut");
await p.click("[data-troc-proposer]");
vrai((await p.inputValue("[data-troc-titre]")).length > 2 && Number(await p.inputValue("[data-troc-prix]")) >= 5, "son métier propose déjà un titre et un prix");
vrai(await p.locator("[data-troc-publier]").isDisabled(), "sans photo, rien ne part");
await p.setInputFiles("[data-troc-photo]", { name: "repas.jpg", mimeType: "image/jpeg", buffer: await jpeg("repas1.jpg", 180, 90, 40) });
await p.fill("[data-troc-titre]", "Un repas pour une personne");
await p.fill("[data-troc-prix]", "3");
vrai(await p.locator("[data-troc-publier]").isDisabled(), "3 € : trop peu, le bouton le dit");
await p.fill("[data-troc-prix]", "30");
await p.click("[data-troc-mois='4']");
await p.waitForSelector("[data-troc-publier]:enabled");
await p.waitForTimeout(400);
await vue(p, "2-offre");
await p.click("[data-troc-regles]");
vrai((await p.textContent("[role=dialog]")).includes("Jamais en euros"), "les règles se lisent avant de publier");
await p.keyboard.press("Escape");
await p.click("[data-troc-publier]");

// ─── 2. sa ville n'est pas ouverte ───
await p.waitForSelector("[data-troc-attente='1']");
const lien = decodeURIComponent((await p.getAttribute("[data-troc-inviter]", "href")) ?? "");
vrai(lien.startsWith("https://wa.me/?text=") && lien.includes("Pau"), "seul dans sa ville : il invite un pro sur WhatsApp");
await p.waitForSelector(".tr-visages .la span");
await vue(p, "3-attente");
await sansDebord(p, "l'attente");

// ─── 3. deux voisines arrivent : la ville s'ouvre ───
await troc("elodie", "offre", { titre: "Une coupe et un brushing", prix: 38, parMois: 4, paiement: "credits", accepte: true, photo: url64(await jpeg("coupe.jpg", 200, 120, 160)) });
await troc("fleurs", "offre", { titre: "Un bouquet de saison", prix: 25, parMois: 4, paiement: "credits", accepte: true });
const m = await troc("kilian", "minis", { sites: [PROS.elodie.id, PROS.fleurs.id, "aaaaaaaa-0000-4000-8000-000000000099"] });
vrai(m.ok && m.moi === PROS.kilian.id && Boolean(m.minis[PROS.elodie.id]) && !m.minis[PROS.fleurs.id], "les Mini-moi de ceux qui en ont un, seulement");
vrai((await troc("kilian", "etat", { token: "faux" })).statut === 403, "sans la bonne clé, rien");

// (le faux stockage rend des adresses en http, que la route refuse de montrer : les photos viennent d'une adresse en https)
for (const qui of ["kilian", "elodie"])
  await fetch(`${F}/human_echanges_offres?site_id=eq.${PROS[qui].id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ photo: `https://photos.essai.invalid/${qui}.jpg` }) });

const q = await ouvrir("kilian");
await q.waitForSelector("[data-troc-carte]");
const titre = () => q.textContent("[data-troc-carte] .tr-infos b");
if ((await titre()).includes("bouquet")) await q.click("[data-troc-passe]");
await q.waitForFunction(() => document.querySelector("[data-troc-carte] .tr-infos b")?.textContent.includes("coupe"));
await q.waitForSelector("[data-troc-carte] .tr-mm");
await q.waitForTimeout(1200);
vrai(await q.evaluate(() => document.querySelector("[data-troc-carte] img.tr-photo")?.naturalWidth > 0), "la photo de la coupe est là");
await vue(q, "4-voisins");
await sansDebord(q, "la pile");
const boite = await q.locator("[data-troc-carte]").boundingBox();
const glisser = async (dx) => {
  await q.mouse.move(boite.x + 180, boite.y + 200);
  await q.mouse.down();
  await q.mouse.move(boite.x + 180 + dx / 2, boite.y + 205, { steps: 4 });
  await q.mouse.move(boite.x + 180 + dx, boite.y + 210, { steps: 4 });
  await q.mouse.up();
};
await glisser(30);
await q.waitForTimeout(350);
vrai(!(await q.isVisible("[role=dialog]")) && (await titre()).includes("coupe"), "un petit geste ne prend rien");
await glisser(150);
await q.waitForSelector("[data-troc-valide]");
vrai((await q.textContent("[data-troc-dette]")).startsWith("38"), "glisser à droite : « tu rends 38 € à tes voisins »");
await q.waitForTimeout(400);
await vue(q, "5-confirmer");
await q.click("[data-troc-valide]");
await q.waitForSelector("[data-troc-fete]");
await q.waitForTimeout(2600);
await vue(q, "6-fete");
await q.click("[data-troc-voir-code]");

// ─── 4. ses trocs : le code, la dette ───
await q.waitForSelector("[data-troc-du='38']");
const code = (await q.textContent("[data-troc-mon-code]")).trim();
await q.waitForSelector(".tr-bon .code img");
vrai(/^CLK-/.test(code), `son code et son QR sont là (${code})`);
await q.waitForTimeout(400);
await vue(q, "7-trocs");
await sansDebord(q, "ses trocs");
await q.click("[data-troc-modifier]");
await q.click("[data-troc-pause]");
await q.waitForSelector("[data-mot]");
vrai(/Tant que tu dois/.test(await q.textContent("[data-mot]")), "tant qu'il doit, pas de pause");
await q.click("[data-mot]");
await q.click(".tr-rond");

// ─── 5. la coiffeuse tape son code ; puis elle prend un repas, et il le sert ───
const e = await ouvrir("elodie");
await e.waitForSelector("[data-troc-mes-trocs]");
await e.click("[data-troc-mes-trocs]");
await e.fill("[data-troc-code]", code.toLowerCase());
await e.click("[data-troc-valider-code]");
await e.waitForSelector("[data-troc-servi='utilise']");
vrai(true, "la coiffeuse valide son code");
const prise = await troc("elodie", "prendre", { fournisseur: PROS.kilian.id, mode: "credits" });
const codeRepas = prise.etat.pris.find((x) => x.titre.startsWith("Un repas")).code;
await q.click("[data-troc-mes-trocs]");
await q.fill("[data-troc-code]", codeRepas);
await q.click("[data-troc-valider-code]");
await q.waitForSelector("[data-troc-du='8']");
vrai(true, "il sert un repas à 30 € : il ne lui reste que 8 € à rendre");

// ─── 6. un souci : la coupe n'a pas été faite ───
await q.click("[data-troc-souci]");
await q.waitForSelector("[data-troc-motif]");
await q.waitForTimeout(400);
await vue(q, "8-souci");
await q.click("[data-troc-motif]");
await q.waitForSelector("[data-troc-motif]", { state: "detached" });
vrai(true, "« Un souci ? » part à ClikMe");
if (await q.isVisible("[data-troc-factures]")) {
  await q.click("[data-troc-factures]");
  await q.waitForTimeout(1200);
  await vue(q, "9-factures");
}

// ─── 7. une offre trop chère, puis annuler ───
const r = await troc("fleurs", "offre", { titre: "Une composition", prix: 300, parMois: 1, paiement: "credits", accepte: true });
vrai(r.ok, "la fleuriste monte son prix à 300 €");
const t = await ouvrir("kilian", 360, 640);
await t.waitForSelector("[data-troc-carte]");
while (!(await t.textContent("[data-troc-carte] .tr-infos b")).includes("composition")) {
  await t.click("[data-troc-passe]");
  await t.waitForTimeout(450);
}
await vue(t, "10-petit");
await sansDebord(t, "un téléphone de 360");
await t.click("[data-troc-prendre]");
await t.waitForSelector("[role=dialog]");
vrai(!(await t.isVisible("[data-troc-valide]")) && (await t.textContent("[role=dialog]")).includes("déjà servi des voisins"), "trop cher pour l'avance : il l'apprend avant");
await t.keyboard.press("Escape");

// ─── 8. la page du code, scannée depuis son téléphone ; l'ordinateur ───
const d = await ouvrir("elodie", 1280, 800);
await d.waitForSelector("[data-troc-carte]");
await d.waitForTimeout(1200);
await vue(d, "11-ordinateur");
await sansDebord(d, "l'ordinateur");
await d.click("[data-troc-prendre]");
await d.waitForTimeout(500);
await vue(d, "12-ordinateur-confirmer");
await d.keyboard.press("Escape");
await e.goto(`${BASE}/bon/${codeRepas}`, { waitUntil: "load" });
vrai((await e.textContent("body")).includes(codeRepas), "la page du code s'ouvre");
await vue(e, "13-bon");
await b.close();
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" | ")})`);
console.log("🔁 Le troc entre pros : tout est bon.");
