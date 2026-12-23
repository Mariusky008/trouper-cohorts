// 💼 LA PAGE DES INVESTISSEURS (docs/page-investisseur.md) : elle s'ouvre, elle reste hors de Google, tous ses fichiers
// répondent ; le suivi ne note que les liens permis, prévient une fois par jour, s'efface, et la liste est à l'admin seul.
//
//   node scripts/faux-supabase.mjs
//   (l'app sur :3821, avec les variables de la CI)
//   node scripts/navigateur/page-investisseur.mjs
const pw = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const { chromium } = pw.default ?? pw;
const FAUX = "http://127.0.0.1:54321";
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// ─── la page ───
const r = await fetch(`${BASE}/investisseur`);
ok(r.status === 200, `/investisseur répond (${r.status})`);
ok(/noindex/.test(r.headers.get("x-robots-tag") || ""), "elle reste hors de Google");
const film = await fetch(`${BASE}/investisseur/v/jean-philippe.mp4`, { headers: { range: "bytes=0-99" } });
ok(film.status === 206 && /noindex/.test(film.headers.get("x-robots-tag") || ""), `ses vidéos aussi, lues par morceaux (${film.status})`);

const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [nom, width, height] of [["téléphone", 390, 844], ["petit téléphone", 360, 640], ["ordinateur", 1280, 800]]) {
  const page = await nav.newPage({ viewport: { width, height } });
  const fautes = [];
  page.on("pageerror", (e) => fautes.push(e.message));
  page.on("response", (x) => x.status() >= 400 && x.url().startsWith(BASE) && fautes.push(`${x.status()} ${x.url()}`));
  await page.goto(`${BASE}/investisseur?i=essai`);
  await page.waitForSelector("#entrer:visible");
  // la question 4 : six mois de la vie d'un Mini-moi, puis son clone sans passé
  await page.evaluate(() => localStorage.setItem("clikme-investisseur-2-essai", JSON.stringify({ pas: 8, max: 8, pari: "demon" })));
  await page.reload();
  await page.click("#reprendre");
  await page.click("#vivre");
  await page.waitForSelector("#vivre.rouge:not([disabled])");
  ok((await page.locator(".vie li.la").count()) === 4 && (await page.innerText("#jour")) === "180", `${nom} : la vie de Fabiano, du jour 1 au jour 180`);
  await page.click("#vivre");
  ok(await page.locator(".vie.clone").isVisible(), `${nom} : le clone arrive sans passé`);
  await page.evaluate(() => localStorage.setItem("clikme-investisseur-2-essai", JSON.stringify({ pas: 9, max: 9, pari: "demon" })));
  await page.reload();
  await page.click("#reprendre");
  await page.waitForSelector("#jpfilm video");
// (le Chromium libre de la CI ne lit pas le H.264 : on y vérifie que la vidéo arrive ; ailleurs, qu'elle se lit)
  const lisible = await page.evaluate(() => document.createElement("video").canPlayType('video/mp4; codecs="avc1.4d401f"') !== "");
  const arrivee = await page.evaluate(async () => {
    const x = await fetch(document.querySelector("#jpfilm video").src.split("#")[0], { headers: { range: "bytes=0-11" } });
    return x.ok && (await x.text()).includes("ftyp");
  });
  if (!arrivee) fautes.push("la vidéo n'arrive pas");
  if (lisible) await page.waitForFunction(() => document.querySelector("#jpfilm video").readyState >= 1, null, { timeout: 15000 }).catch(() => fautes.push("la vidéo ne se lit pas"));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} : rien ne déborde`);
  ok(!fautes.length, `${nom} : aucune erreur ${fautes.join(" | ")}`);
  await page.close();
}
await nav.close();

// ─── le suivi ───
const visite = (code, etape) => fetch(`${BASE}/api/investisseur/visite`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, etape }) });
const mails = async () => (await (await fetch(`${FAUX}/__courriels`)).json()).filter((m) => /Essai/.test(m.subject || ""));
const liste = async (dossier) => (await (await fetch(`${FAUX}/storage/v1/object/list/figurines-clients`, { method: "POST", body: JSON.stringify({ prefix: `investisseurs/${dossier}` }) })).json()).map((f) => f.name);

ok((await visite("inconnu-xyz", "ouverture")).status === 204 && !(await liste("_dernieres")).length, "un code inconnu : rien n'est gardé, rien n'est dit");
ok((await visite("essai", "piratage")).status === 204 && !(await liste("_dernieres")).length, "une étape inconnue : rien");
ok((await visite("ESSAI", "ouverture")).status === 204, "l'ouverture d'un lien permis");
await visite("essai", "ouverture");
await visite("essai", 3);
await visite("essai", "contact");
await visite("essai", "contact");
const m = await mails();
ok(m.length === 2, `deux ouvertures et deux contacts le même jour : deux alertes (${m.length})`);
ok((await liste("essai")).includes("3.json"), "l'étape atteinte est gardée");

const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await fetch(`${FAUX}/rest/v1/admins`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ user_id: ADMIN }]) });
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };
const cookie = `sb-127-auth-token=base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
const page = await (await fetch(`${BASE}/admin/humain/investisseurs`, { headers: { cookie } })).text();
ok(page.includes("Essai") && page.includes("Épisode 2"), "l'admin voit qui est venu, et jusqu'où");
const sans = await fetch(`${BASE}/admin/humain/investisseurs`, { redirect: "manual" });
ok(!(await sans.text()).includes("Épisode 2"), `personne d'autre ne voit la liste (${sans.status})`);

await visite("essai", "effacer");
ok(!(await liste("essai")).length && !(await liste("_dernieres")).length, "« Arrêter et effacer » efface tout");

console.log(echecs ? `\n${echecs} échec(s)` : "\nTout passe.");
process.exit(echecs ? 1 : 0);
