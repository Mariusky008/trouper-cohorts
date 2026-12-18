// 🧸 LA NOUVELLE FIGURINE (« Univers », lot 2) — l'adresse d'essai `/univers/figurine`, sur un iPhone, contre le faux
// Supabase et son faux moteur d'image (jamais la vraie base, jamais OpenAI).
//
// Un visiteur sans session d'administrateur est renvoyé. Le propriétaire : « Créons ta figurine ! », « Créer ma
// figurine » attend sa photo, ses deux cases, sa ville et son prénom (rangés sur son compte) ; l'atelier de Pablito ; « La voilà ! », sa figurine dans son fauteuil ;
// « ✏️ Retoucher », une idée toute prête (« Les cheveux plus courts ») : « Retouchée », ses deux essais en petit (on
// revient au premier d'un toucher) ; « C'est moi ! » : « Ta figurine est prête ! », sa pose debout arrive, « Fais-la
// parler ». Rien ne déborde, jamais le mot interdit, aucune erreur dans la page.
import { BASE, D, F, lancer } from "./commun.mjs";

const FAUX = F.replace("/rest/v1", "");
let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });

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

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
// (un visiteur sans session : renvoyé)
const anonyme = await (await b.newContext()).newPage();
await anonyme.goto(`${BASE}/univers/figurine`, { waitUntil: "domcontentloaded" });
ok(!new URL(anonyme.url()).pathname.startsWith("/univers/figurine"), `l'adresse d'essai renvoie qui n'est pas administrateur (${new URL(anonyme.url()).pathname})`);

const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: IPHONE, isMobile: true, hasTouch: true });
await ctx.addCookies([{ name: "sb-127-auth-token", value: `base64-${b64(session)}`, url: BASE }]);
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(String(e)));
const texte = async (sel) => (await p.locator(sel).first().innerText({ timeout: 15000 }).catch(() => "")).replace(/\s+/g, " ").trim();
const debordement = () => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const sansMotInterdit = async () => !/exemple/i.test(await p.evaluate(() => document.body.innerText));

// ═══ LE SELFIE ═══
await p.goto(`${BASE}/univers/figurine`, { waitUntil: "networkidle" });
await p.waitForSelector(".nf-selfie", { timeout: 60000 }).catch(() => null);
const ici = `${new URL(p.url()).pathname} — ${(await p.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 120)}`;
ok((await texte(".nf-selfie h1")) === "Créons ton Mini-moi !", `« Créons ton Mini-moi ! »${(await p.locator(".nf-selfie").count()) ? "" : ` (${ici})`}`);
const creer = p.locator(".nf-selfie .nf-bouton");
ok(await creer.isDisabled(), "« Créer mon Mini-moi » attend sa photo et ses deux cases");
// (l'audit du 28/11 : le bouton grisé dit ce qui manque)
ok(/^Il manque : ton selfie, ton prénom, ta ville, « C’est bien moi », ton âge\.$/.test(await texte("[data-manque]")), `… et dit ce qui manque (« ${await texte("[data-manque]")} »)`);
// (🔞 l'audit du 28/11, lot 5b : une seule question d'âge — 15 à 17 ans, ou 18 ans et plus)
ok((await p.locator('.nf-selfie [data-age] input[name="age"]').count()) === 2 && /J’ai 15 à 17 ans/.test(await texte("[data-age]")) && /J’ai 18 ans ou plus/.test(await texte("[data-age]")), "« Ton âge » : « J’ai 15 à 17 ans » ou « J’ai 18 ans ou plus »");
await p.locator('.nf-selfie input[name="photo"]').setInputFiles("public/direct/double/content.webp");
await p.waitForSelector(".nf-photo.prise img", { timeout: 10000 }).catch(() => null);
await p.locator('.nf-selfie input[name="moi"]').check();
ok(await creer.isDisabled(), "sans son âge : toujours pas");
await p.locator('.nf-selfie input[name="age"][value="adulte"]').check();
ok(await creer.isDisabled() && (await p.locator('.nf-selfie input[name="ville"]').count()) === 1, "🏙️ sans sa ville (pas encore de compte) : toujours pas");
await p.locator('.nf-selfie input[name="ville"]').fill("Bordeaux");
// ✍️ son prénom (le 19 novembre 2026 : « à aucun moment à l'inscription on me demande mon prénom »)
const champPrenom = p.locator('.nf-selfie input[name="prenom"]');
ok((await creer.isDisabled()) && (await champPrenom.count()) === 1 && (await champPrenom.getAttribute("autocomplete")) === "given-name", "✍️ sans son prénom : toujours pas");
await champPrenom.fill("Camille");
ok(!(await creer.isDisabled()) && (await debordement()) <= 0 && (await sansMotInterdit()), "sa photo, son prénom, sa ville, ses deux cases : « Créer mon Mini-moi » (rien ne déborde)");
ok((await p.locator("[data-manque]").count()) === 0, "… et plus rien ne manque");
await p.screenshot({ path: `${D}/nouvelle-figurine-1-selfie.png` });
await creer.click();
// (l'atelier : le faux moteur est rapide, il peut passer en un éclair)
const atelier = await p.waitForSelector(".nf-atelier", { timeout: 5000 }).then(() => true).catch(() => false);
if (atelier) await p.screenshot({ path: `${D}/nouvelle-figurine-2-atelier.png` });
await p.waitForSelector(".nf-decouverte .nf-figurine", { timeout: 60000 }).catch(() => null);
ok((await texte(".nf-decouverte .nf-titre")) === "La voilà !" && (await p.locator(".nf-decouverte .nf-scene img.nf-figurine").count()) === 1, `« La voilà ! » : son Mini-moi, dans son fauteuil${atelier ? " (après l'atelier)" : ""}`);
const premiere = await p.locator(".nf-decouverte").getAttribute("data-proposition");
const jeton = (await ctx.cookies()).find((c) => c.name === "clikme_habitant")?.value;
const compte = jeton ? (await (await fetch(`${F}/human_habitants?device_token=eq.${jeton}&select=prenom,ville_slug`)).json())[0] : null;
ok(compte?.prenom === "Camille" && compte.ville_slug === "bordeaux", `son prénom et sa ville, rangés sur son compte (${compte?.prenom}, ${compte?.ville_slug})`);
const idCamille = jeton ? (await (await fetch(`${F}/human_habitants?device_token=eq.${jeton}&select=id`)).json())[0]?.id : null;
const majeur = idCamille ? await (await fetch(`${F.replace("/rest/v1", "/storage/v1/object")}/figurines-clients/${idCamille}/majeur.json`)).json().catch(() => ({})) : {};
ok(majeur.adulte === true && Boolean(majeur.le), `« J’ai 18 ans ou plus » : ses 18 ans rangés, une fois pour toutes (${JSON.stringify(majeur)})`);
await p.screenshot({ path: `${D}/nouvelle-figurine-3-decouverte.png` });

// ═══ UNE RETOUCHE ═══
await p.locator(".nf-gestes .nf-bouton.clair").click();
await p.locator(".nf-idees button", { hasText: "Les cheveux plus courts" }).click();
ok((await p.locator('.nf-retouche input[name="demande"]').inputValue()) === "Les cheveux plus courts" && (await p.locator(".nf-idees button").count()) === 6, "« ✏️ Retoucher » : ses mots, ou une idée toute prête");
await p.screenshot({ path: `${D}/nouvelle-figurine-4-retouche.png` });
await p.locator(".nf-retouche .nf-bouton").click();
await p.waitForFunction((id) => document.querySelector(".nf-decouverte")?.getAttribute("data-proposition") !== id && document.querySelector(".nf-decouverte .nf-demande"), premiere, { timeout: 60000 }).catch(() => null);
ok((await texte(".nf-decouverte .nf-titre")) === "Retouchée" && (await texte(".nf-decouverte .nf-demande")).includes("Les cheveux plus courts") && (await p.locator(".nf-essais button").count()) === 2, "« Retouchée » : ses mots, ses deux essais en petit");
const ia = (await (await fetch(`${FAUX}/__ia`)).json()).filter((c) => c.startsWith("IMAGE "));
ok(ia.length === 2 && ia[1].includes("« Les cheveux plus courts »") && ia[1].includes("EXACTLY THE SAME FIGURINE"), "la retouche part au moteur avec ses mots");
await p.locator(".nf-essais button").last().click();
ok((await p.locator(".nf-decouverte").getAttribute("data-proposition")) === premiere && (await texte(".nf-decouverte .nf-titre")) === "La voilà !", "un toucher sur un essai d'avant : on y revient");
await p.locator(".nf-essais button").first().click();
await p.screenshot({ path: `${D}/nouvelle-figurine-5-retouchee.png` });

// ═══ « C'EST MOI ! » ═══
await p.locator(".nf-gestes .nf-bouton").first().click();
await p.waitForSelector(".nf-validee", { timeout: 30000 }).catch(() => null);
ok((await texte(".nf-validee .nf-titre")) === "Ton Mini-moi est prêt !", "« C'est moi ! » : « Ton Mini-moi est prêt ! »");
// (🧭 l'audit du 28/11 : ce téléphone retient le jour de l'inscription — ce jour-là, l'humeur ne s'ouvre pas d'elle-même)
const inscrit = await p.evaluate(() => [window.localStorage.getItem("clikme-inscrit-le"), new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" })]);
ok(inscrit[0] === inscrit[1], `… ce téléphone retient le jour de l'inscription (${inscrit[0]})`);
// (🔐 S4, l'audit du 2 décembre 2026 : l'adresse proposée juste au moment où on tient à sa figurine)
ok((await p.locator("[data-proteger-apres] .cn-proteger").isVisible()) && (await p.locator('[data-proteger-apres] input[type="email"]').isVisible()) && (await texte("[data-proteger-apres] .cn-proteger > b")).includes("Ne perds jamais ton Mini-moi"), "… et tout de suite « 🔐 Ne perds jamais ton Mini-moi » : son adresse, un code");
await p.waitForSelector(".nf-poses img", { timeout: 60000 }).catch(() => null);
ok((await p.locator(".nf-poses img").count()) === 1 && (await p.locator(".nf-parler").count()) === 1, "sa pose debout arrive ; « Fais-la parler »");
await p.locator(".nf-parler").click();
ok((await debordement()) <= 0 && (await sansMotInterdit()) && (await texte(".nf-suite")).includes("ton univers"), "« Maintenant, j'aimerais découvrir ce qui fait ton univers… » ; rien ne déborde, sans le mot interdit");
await p.screenshot({ path: `${D}/nouvelle-figurine-6-prete.png` });

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nla nouveau Mini-moi tient ✓");
process.exit(echecs ? 1 : 0);
