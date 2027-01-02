// 🏃 LA CHASSE EN VRAIE RUE (essai), À L'ÉCRAN : quatre téléphones simulés jouent une partie entière (0 $, aucun serveur).
//   node scripts/navigateur/chasse.mjs faux     une accusation fausse, puis la proie est trouvée
//   node scripts/navigateur/chasse.mjs juste    la taupe est démasquée, puis la proie tient jusqu'au bout
// Chaque page a son faux GPS et sa montre, qu'on avance d'un coup : un quart d'heure tient en une minute.
import { BASE, D, lancer } from "./commun.mjs";

const CAS = process.argv[2] === "juste" ? "juste" : "faux";
const vrai = (ok, quoi) => {
  console.log(`${ok ? "✅" : "❌"} ${quoi}`);
  if (!ok) throw new Error(quoi);
};
const b = await lancer({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ["microphone", "geolocation"] });
await ctx.addInitScript(() => {
  const C = { lat: 43.71, lng: -1.05 };
  const vraie = Date.now.bind(Date);
  let avance = Number(sessionStorage.getItem("avance") ?? 0);
  Date.now = () => vraie() + avance;
  window.__saute = (s) => sessionStorage.setItem("avance", String((avance += s * 1000)));
  const la = JSON.parse(sessionStorage.getItem("la") ?? '{"x":0,"y":0}');
  window.__va = (x, y) => sessionStorage.setItem("la", JSON.stringify(Object.assign(la, { x, y })));
  // (quatre pages d'un même navigateur partagent leur mémoire ; quatre téléphones, non)
  if (!sessionStorage.getItem("qui")) sessionStorage.setItem("qui", Math.random().toString(36).slice(2));
  const { getItem, setItem } = Storage.prototype;
  const cle = (ou, k) => (ou === localStorage ? `${getItem.call(sessionStorage, "qui")}-${k}` : k);
  Storage.prototype.getItem = function (k) { return getItem.call(this, cle(this, k)); };
  Storage.prototype.setItem = function (k, v) { return setItem.call(this, cle(this, k), v); };
  const lire = () => ({ timestamp: Date.now(), coords: { latitude: C.lat + la.y / 110574, longitude: C.lng + la.x / (111320 * Math.cos((C.lat * Math.PI) / 180)), accuracy: 8 } });
  Object.defineProperty(navigator, "geolocation", { value: { getCurrentPosition: (ok) => setTimeout(() => ok(lire()), 50), watchPosition: (ok) => setInterval(() => ok(lire()), 250), clearWatch: (i) => clearInterval(i) } });
});
const NOMS = ["Aurélia", "Kilian", "Élodie", "Fabiano"];
const pages = [];
try {
  let lien = `${BASE}/essai-chasse`;
  for (const [i, nom] of NOMS.entries()) {
    const p = await ctx.newPage();
    p.on("pageerror", (x) => erreurs.push(String(x)));
    p.setDefaultTimeout(20_000);
    await p.goto(lien, { waitUntil: "domcontentloaded" });
    if (!i) {
      await p.waitForFunction(() => Object.keys(document.querySelector("[data-amis]") ?? {}).some((k) => k.startsWith("__reactProps")));
      await p.click("[data-amis]");
    }
    // (la page répond seulement une fois React réveillé)
    await p.waitForFunction(() => Object.keys(document.querySelector("#prenom") ?? {}).some((k) => k.startsWith("__reactProps")));
    await p.fill("#prenom", nom);
    vrai(i > 0 || (await p.locator("[data-entrer]").isDisabled()), i ? `${nom} arrive par le lien` : "sans accepter, on n'entre pas");
    if (!i) await p.screenshot({ path: `${D}/chasse-${CAS}-entree.png` });
    await p.click("[type=checkbox]");
    await p.locator("[role=radio]").nth(i).click();
    await p.click("[data-entrer]");
    await p.waitForSelector("text=Inviter par un lien");
    lien = p.url();
    pages.push(p);
  }
  const chef = pages[0];
  await chef.waitForSelector("li >> nth=3");
  await chef.waitForSelector("[data-lancer]:not([disabled])");
  vrai((await chef.locator("li").count()) === 4 && !(await pages[1].locator("[data-lancer]").count()), "ils sont quatre, et seul celui qui a invité peut lancer");
  await chef.screenshot({ path: `${D}/chasse-${CAS}-salle.png` });
  await chef.click("[data-lancer]");
  const par = { chasseur: [] };
  for (const [i, p] of pages.entries()) {
    await p.click("[data-voir-role]");
    const role = await p.locator("[data-role]").getAttribute("data-role");
    const j = { p, nom: NOMS[i], dit: await p.locator("main").innerText() };
    if (role === "chasseur") par.chasseur.push(j);
    else par[role] = j;
    await p.waitForTimeout(150);
    await p.screenshot({ path: `${D}/chasse-${CAS}-role-${role}.png` });
    await p.click("[data-partir]");
  }
  const { proie, taupe } = par;
  const [c1, c2] = par.chasseur;
  vrai(proie && taupe && c1 && c2, `une proie (${proie.nom}), une taupe (${taupe.nom}), deux chasseurs`);
  vrai(proie.dit.includes(`${taupe.nom} est la taupe`) && ![c1, c2].some((c) => c.dit.includes(taupe.nom)), "la proie sait qui est sa taupe, les chasseurs ne savent pas");

  const tous = (f, x) => Promise.all(pages.map((p) => p.evaluate(f, x)));
  const saute = (s) => tous((n) => window.__saute(n), s);
  const va = (j, x, y) => j.p.evaluate(([a, c]) => window.__va(a, c), [x, y]);
  const etat = (j) => j.p.locator("[data-etat]").innerText();
  const attendre = (j, sel) => j.p.waitForSelector(sel, { timeout: 9000 });
  const photo = (j, n) => j.p.screenshot({ path: `${D}/chasse-${CAS}-${n}.png` });

  // ─── la proie part, et laisse un mot ───
  await va(proie, 80, 40);
  await proie.p.waitForTimeout(700);
  await proie.p.click("[data-phrase]");
  await proie.p.fill("[aria-label='Ta phrase']", "Trop tard !");
  await proie.p.click("[data-poser]");
  await va(proie, 150, 60);
  await saute(70);
  await proie.p.waitForTimeout(900);
  const secret = await c1.p.locator("[data-vu-ici]").evaluateAll((l) => l.map((e) => e.getAttribute("data-vu-ici")));
  vrai(!secret.includes(proie.nom) && (await etat(c1)).includes("avance"), "pendant l'avance, les chasseurs ne voient pas la proie");
  await saute(40);
  await va(c1, 80, 35);
  await attendre(c1, "text=Trop tard !");
  vrai(!(await c2.p.locator("text=Trop tard !").count()), "celui qui marche sur la phrase la lit, les autres non");
  await photo(c1, "phrase");

  // ─── les voix ───
  const parle = async (j, ou) => {
    const q = await j.p.locator(`[data-parler=${ou}]`).boundingBox();
    await j.p.bringToFront();
    await j.p.mouse.move(q.x + q.width / 2, q.y + q.height / 2);
    await j.p.mouse.down();
    await j.p.waitForTimeout(1500);
    await j.p.mouse.up();
  };
  const entend = (j, qui) => attendre(j, `text=${qui.nom} parle`);
  await parle(taupe, "tous");
  await Promise.all([entend(c1, taupe), entend(c2, taupe)]);
  vrai(!(await proie.p.locator(`text=${taupe.nom} parle`).count()), "la taupe parle aux chasseurs avec sa vraie voix, la proie n'entend pas");
  await parle(proie, "bas");
  await entend(taupe, proie);
  vrai(!(await c1.p.locator(`text=${proie.nom} parle`).count()), "la proie parle tout bas à sa taupe, eux n'entendent rien");
  await photo(taupe, "taupe");

  // ─── la page rechargée en pleine partie ───
  await c2.p.reload({ waitUntil: "domcontentloaded" });
  await c2.p.waitForSelector("text=Reprendre");
  await c2.p.click("[data-entrer]");
  await attendre(c2, "[data-jeu=chasseur]");
  vrai(true, "la page rechargée reprend la partie");

  // ─── la ville s'allume ───
  const reste = await proie.p.locator("[data-reste]").innerText();
  const t = 900 - reste.split(":").reduce((m, v) => m * 60 + Number(v), 0);
  await saute(Math.max(0, 181 - t));
  await attendre(c1, `[data-vu-ici="${proie.nom}"]`);
  await attendre(proie, "[data-vu=ville]");
  await attendre(proie, "g[data-vu-ici] >> nth=2");
  vrai(/à \d+ m/.test(await etat(c1)) && (await proie.p.locator("[data-vu-ici]").count()) === 3, "la ville s'allume : tout le monde se voit, avec la distance");
  await photo(c1, "ville");
  await photo(proie, "proie-vue");
  await saute(12);
  await proie.p.waitForTimeout(900);
  vrai((await proie.p.locator("[data-vu='']").count()) === 1 && (await proie.p.locator("[data-vu-ici]").count()) === 0, "dix secondes plus tard, elle s'éteint");

  // ─── qui court se voit ───
  for (let i = 1; i <= 8; i++) {
    await va(proie, 150, 60 - i * 7);
    await saute(1.7);
    await proie.p.waitForTimeout(300);
  }
  await attendre(proie, "[data-vu=court]");
  await attendre(c1, `text=${proie.nom} court !`);
  vrai(true, "la proie court : les chasseurs la voient");

  // ─── l'accusation ───
  await c1.p.click("[data-accuser]");
  await c1.p.waitForTimeout(150);
  await photo(c1, "accuser");
  await c1.p.click(`[data-suspect="${(CAS === "juste" ? taupe : c2).nom}"]`);
  if (CAS === "faux") {
    await attendre(c1, "text=Téléphone éteint");
    await attendre(c2, "text=Téléphone éteint");
    vrai(!(await c1.p.locator("[data-parler]").count()) && !(await c1.p.locator("[data-accuser]").count()), "accusation fausse : plus de voix, plus de carte, et plus d'accusation");
    await photo(c1, "eteint");
    await saute(122);
    // ─── trouvée ───
    await va(proie, 90, 10);
    await va(c1, 75, 5);
    await attendre(c1, "[data-attraper]");
    await attendre(proie, "text=Quelqu’un est tout près");
    vrai(!(await c2.p.locator("[data-attraper]").count()), "à moins de trente mètres, « C'est toi ! » apparaît, et seulement chez celui qui est là");
    await photo(c1, "attraper");
    await c1.p.click("[data-attraper]");
    await Promise.all(pages.map((p) => p.waitForSelector("[data-fin=attrapee]")));
    vrai(true, "la partie finit sur les quatre téléphones");
  } else {
    await attendre(c2, `text=C’était ${taupe.nom}, la taupe !`);
    await attendre(proie, "[data-vu=taupe]");
    vrai(!(await taupe.p.locator("[data-parler=tous]").count()) && (await taupe.p.locator("[data-parler=bas]").count()) === 1, "démasquée, la taupe ne parle plus aux chasseurs");
    await saute(100);
    await va(proie, 0, -400);
    await proie.p.waitForTimeout(700);
    await saute(16);
    await attendre(proie, "[data-vu=dehors]");
    vrai(true, "sortir du cercle se voit");
    await va(proie, 0, -90);
    await saute(600);
    await Promise.all(pages.map((p) => p.waitForSelector("[data-fin=temps]")));
    vrai(true, "le quart d'heure passé, la proie a gagné sur les quatre téléphones");
  }

  // ─── le film, et ce que le jeu retient ───
  await c1.p.waitForSelector("[data-voir-film]", { timeout: 15_000 });
  vrai((await c1.p.locator("[data-taupe]").getAttribute("data-taupe")) === taupe.nom, "la taupe est révélée à tous");
  await c1.p.waitForTimeout(2500);
  await c1.p.bringToFront();
  await photo(c1, "fin");
  const debut = Date.now();
  await c1.p.click("[data-voir-film]");
  for (let i = 1; i <= 9 && !(await c1.p.locator("[data-film=pret]").count()); i++) {
    await c1.p.waitForTimeout(i === 1 ? 1300 : 2500);
    await c1.p.locator("canvas").screenshot({ path: `${D}/chasse-${CAS}-film${i}.png` });
  }
  await c1.p.waitForSelector("[data-film=pret]", { timeout: 25_000 });
  vrai(await c1.p.locator("text=Envoyer le film").isVisible(), `le film s'est joué (${((Date.now() - debut) / 1000).toFixed(0)} s), on peut l'envoyer`);
  await c1.p.click("[data-encore]");
  await c1.p.click("[data-entrer]");
  await c1.p.waitForSelector("text=Inviter par un lien");
  for (const j of [taupe, proie]) {
    await j.p.click("[data-encore]");
    await j.p.click("[data-entrer]");
  }
  await c1.p.waitForSelector("[data-rappel]", { timeout: 15_000 });
  vrai((await c1.p.locator("[data-rappel]").first().innerText()).startsWith(`${taupe.nom} t’a déjà menti`), "à la partie suivante, le jeu s'en souvient");
  await photo(c1, "souvenir");
  vrai(!erreurs.length, `aucune erreur de page ${erreurs.slice(0, 2).join(" | ")}`);
} finally {
  await b.close();
}
