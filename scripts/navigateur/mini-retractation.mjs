// ↩️ RENONCER À UN ACHAT (`docs/univers/album.md` § 22 quater) : la fonction de rétractation en ligne, contre le faux Supabase et le faux
// Resend (rien ne part). Sans compte : il dit quel achat, relit, confirme ; sa preuve arrive avec l'heure, et le propriétaire est prévenu.
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, vrai } from "./mini-commun.mjs";

const MAIL = "rose@essai.invalid";
const courriels = async () => (await fetch(`${FAUX}/__courriels`)).json();
const renoncer = (corps, ip) => fetch(`${BASE}/api/mini/retractation`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(corps) });
const bon = { nom: "Rose Martin", email: MAIL, achat: "credits", jour: "" };

const b = await lancer();
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
const erreurs = [];
p.on("pageerror", (x) => erreurs.push(String(x)));

// ─── on la trouve partout ───
await p.goto(`${BASE}/legal/cgv`, { waitUntil: "domcontentloaded" });
vrai((await p.locator("footer a[href='/m/retractation']").innerText()) === "Renoncer au contrat ici", "en bas des pages, avec les mots de la loi");

// ─── il remplit, relit, confirme ───
await p.goto(`${BASE}/m/retractation`, { waitUntil: "networkidle" });
vrai((await p.innerText("[data-pas-rembourse]")).includes("un Mini-moi fabriqué") && (await p.locator("[data-achat]").count()) === 3, "ce qui est fabriqué ou utilisé n'est pas remboursé, et c'est écrit avant");
await p.click("[data-continuer]");
vrai(!(await p.locator("[data-relire]").count()), "rien de rempli : on n'avance pas");
await p.check("[data-achat=credits]");
await p.fill("[data-nom]", "Rose Martin");
await p.fill("[data-email]", MAIL);
await p.fill("[data-jour]", "2026-12-20");
await p.screenshot({ path: `${D}/retractation-1.png`, fullPage: true });
await p.click("[data-continuer]");
const relu = await p.innerText("[data-relire]");
vrai(relu.includes("20 décembre 2026") && relu.includes(MAIL) && !(await courriels()).length, "il relit ; rien n'est parti");
await p.screenshot({ path: `${D}/retractation-2.png`, fullPage: true });
vrai((await p.innerText("[data-confirmer-retractation]")) === "Confirmer la rétractation", "le bouton porte les mots de la loi");
await p.click("[data-confirmer-retractation]");
await p.waitForSelector("[data-retractation-recue]");
const numero = await p.getAttribute("[data-retractation-recue]", "data-retractation-recue");
await p.screenshot({ path: `${D}/retractation-3.png`, fullPage: true });
const l = await p.evaluate(() => document.documentElement.scrollWidth);
vrai(l <= 390 && !/figurine|exemple/i.test(await p.innerText("body")), "rien ne déborde, ni « figurine » ni « exemple »");

// ─── la preuve, et le propriétaire ───
const envois = await courriels();
const preuve = envois.find((m) => [m.to].flat().includes(MAIL));
vrai(preuve?.text.includes("20 décembre 2026") && preuve.text.includes("Rose Martin") && preuve.text.includes(numero) && /\d\d:\d\d/.test(preuve.text), "sa preuve : ce qu'il a déclaré, la date et l'heure, son numéro");
vrai(envois.length === 2 && envois.some((m) => m.subject.includes("Rétractation") && m.text.includes(MAIL)), "le propriétaire est prévenu");
const garde = await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_retractations/${numero}.json`);
vrai(garde.ok && (await garde.json()).achat === "credits", "sa déclaration est gardée");

// ─── les refus ───
vrai((await renoncer({ ...bon, email: "rose@" }, "10.0.0.1")).status === 400 && (await renoncer({ ...bon, achat: "tout" }, "10.0.0.1")).status === 400 && (await renoncer({ ...bon, nom: " " }, "10.0.0.1")).status === 400, "incomplet : refusé");
const statuts = [];
for (let i = 0; i < 5; i++) statuts.push((await renoncer(bon, `10.0.1.${i}`)).status);
vrai(statuts.join() === "200,200,200,200,429", "un même e-mail ne se fait pas inonder, même depuis plusieurs adresses");
vrai(!erreurs.length, `aucune erreur (${erreurs.join(" ; ")})`);
await b.close();
