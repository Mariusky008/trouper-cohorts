// 🎬 LES TROIS DÉMOS COURTES DE PABLITO (18 décembre 2026 ; `app/collection/demo-pablito.tsx`, `lib/direct/demo-pablito.ts`,
// `docs/univers/demo-pablito.md`), contre le faux Supabase.
//
// La CI construit l'appli freinée (`NEXT_PUBLIC_CLIKME_DEMO_PABLITO=0`) : à l'arrivée, l'ancienne bienvenue, comme
// avant. `?demo=photo|ange|figurine` rejoue chaque démo : le départ (un toucher pour le son), les temps avec la phrase
// de Pablito écrite sous la scène, « Passer » ; à la fin seulement, le bouton.
import { BASE, D, lancer } from "./commun.mjs";

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const b = await lancer();
const erreurs = [];
const tel = async () => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, userAgent: IPHONE, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  return p;
};
const texte = async (l) => (await l.innerText().catch(() => "")).replace(/\s+/g, " ").trim();

const TITRES = { photo: "La photo commentée", ange: "Mon Ange et mon Démon", figurine: "Le selfie devient Mini-moi" };
for (const demo of ["photo", "ange", "figurine"]) {
  const p = await tel();
  await p.goto(`${BASE}/collection?demo=${demo}`, { waitUntil: "domcontentloaded" });
  const d = p.locator(`.dp[data-demo-pablito="${demo}"]`);
  await d.waitFor({ timeout: 60000 }).catch(() => null);
  ok((await d.count()) === 1, `« ?demo=${demo} » : la démo s'ouvre`);
  ok((await texte(d)).includes(TITRES[demo]) && (await d.locator("[data-regarder-demo]").count()) === 1, `… le départ : « ${TITRES[demo]} », un toucher pour le son`);
  ok((await d.locator("[data-creer-demo]").count()) === 0, "… pas encore de bouton (il n'apparaît qu'à la fin)");
  await d.locator("[data-regarder-demo]").click();
  await p.waitForTimeout(800);
  const phrase = await texte(d.locator(".dp-phrase"));
  ok(phrase.length > 10, `… un temps : la phrase de Pablito sous la scène (« ${phrase.slice(0, 60)} »)`);
  ok(!/exemple/i.test(await texte(d)), "… jamais le mot « exemple »");
  ok((await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 0, "… rien ne déborde");
  await p.screenshot({ path: `${D}/demo-pablito-${demo}.png` });
  await d.locator("[data-passer-demo]").click();
  await d.waitFor({ state: "detached", timeout: 10000 }).catch(() => null);
  ok((await p.locator(".dp").count()) === 0, "… « Passer » la referme");
  await p.context().close();
}

// (freinée dans la CI : l'arrivée garde l'ancienne bienvenue)
const p = await tel();
await p.goto(`${BASE}/collection`, { waitUntil: "domcontentloaded" });
await p.waitForSelector(".bd, .tu", { timeout: 60000 }).catch(() => null);
ok((await p.locator(".dp").count()) === 0 && (await p.locator(".bd, .tu").count()) >= 1, "freinée : à l'arrivée, l'ancienne bienvenue");

ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ` (${erreurs.join(" | ")})` : ""}`);
await b.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nLes démos de Pablito tiennent ✓");
process.exit(echecs ? 1 : 0);
