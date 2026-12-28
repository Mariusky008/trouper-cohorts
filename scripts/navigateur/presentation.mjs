// 🌍 LA PRÉSENTATION JOUABLE (docs/presentation.md) : ses adresses répondent dans la bonne langue, hors de Google, avec leur
// image d'aperçu ; les 14 étapes s'ouvrent sans erreur ni fichier manquant.
//
//   (l'app sur :3821, avec les variables de la CI)
//   node scripts/navigateur/presentation.mjs
const pw = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const { chromium } = pw.default ?? pw;
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

for (const [chemin, langue] of [["", "fr"], ["/fr", "fr"], ["/en", "en"], ["/an", "en"], ["/es", "es"]]) {
  const r = await fetch(`${BASE}/presentation${chemin}`), page = await r.text();
  ok(r.status === 200 && page.includes(`<html lang="${langue}">`), `/presentation${chemin} répond en « ${langue} » (${r.status})`);
  ok(/noindex/.test(r.headers.get("x-robots-tag") || ""), "  hors de Google");
  const image = page.match(/og:image" content="https:\/\/www\.clikme\.fr([^"]+)"/)?.[1], i = await fetch(BASE + image);
  ok(i.status === 200 && Number(i.headers.get("content-length")) < 300_000, `  son image d'aperçu répond (${image})`);
}

const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
await Promise.all(["fr", "en", "es"].map(async (langue) => {
  const page = await nav.newPage({ viewport: { width: 360, height: 740 } }), fautes = [];
  page.on("pageerror", (e) => fautes.push(e.message));
  page.on("response", (x) => x.status() >= 400 && x.url().startsWith(BASE) && fautes.push(`${x.status()} ${x.url()}`));
  await page.goto(`${BASE}/presentation/${langue}`);
  const titres = new Set();
  for (let k = 0; k < 14; k++) {
    await page.evaluate((n) => document.querySelectorAll("#pas button")[n].click(), k);
    await page.waitForTimeout(500);
    titres.add(await page.textContent("#titre"));
    const large = await page.evaluate(() => [document.documentElement.scrollWidth > innerWidth + 1, document.getElementById("aller").scrollWidth - document.getElementById("aller").clientWidth > 2]);
    if (large.some(Boolean)) fautes.push(`étape ${k + 1} : ça déborde`);
  }
  ok(titres.size === 14 && !fautes.length, `${langue} : les 14 étapes s'ouvrent ${fautes.join(" · ")}`);
}));
await nav.close();
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est bon.");
process.exit(echecs ? 1 : 0);
