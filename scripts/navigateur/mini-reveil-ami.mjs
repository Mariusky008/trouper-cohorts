// ⏰ LE PETIT CLIKME : RÉVEILLER UN AMI (`docs/univers/reveil.md` § 6), contre le faux Supabase (0 $).
//
// Lina laisse un mot à Tom depuis le « + », puis change d'avis et lui laisse sa voix. Tom sait qu'un mot l'attend, jamais ce qu'il dit. Son
// réveil sonne : c'est le Démon de Lina qui parle. Il repousse, le pouvoir, il répond. Et entre un adulte et un mineur : des mots, pas de voix.
import fs from "node:fs";
import { randomBytes } from "node:crypto";
import { BASE, D, lancer } from "./commun.mjs";
import { ia, mini, poserCarnet, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const ne = (ans) => `${new Date().getFullYear() - ans}-01`;
const IMAGES = process.env.ESSAI_REVEIL_IMAGES;
const image = (r) => fs.readFileSync(IMAGES && fs.existsSync(`${IMAGES}/${r}.webp`) ? `${IMAGES}/${r}.webp` : `public/mini/costumes/${r}.webp`);
// (relancé sans rien effacer : des gens neufs à chaque fois)
const unique = randomBytes(4).toString("hex");
const [LINA, TOM, MAX] = ["lina", "tomm", "maxx"].map((x) => `essai-rv-amis-${x}-01234${unique}`);
const ID = { LINA: `7a7b${unique}`, TOM: `8b8c${unique}`, MAX: `9c9d${unique}` };
const ami = (id, prenom) => ({ id, prenom, le });
const carnet = (id, prenom, ans, roles, amis) => ({ id, prenom, ville: "Dax", naissance: ne(ans), role: roles[0], roles: Object.fromEntries(roles.map((r) => [r, { le, par: "achat" }])), pretes: [roles[0]], amis });
const images = (roles) => Object.fromEntries(roles.map((r) => [r, image(r)]));
await poserCarnet(LINA, carnet(ID.LINA, "Lina", 25, ["ange", "demon", "heros"], [ami(ID.TOM, "Tom"), ami(ID.MAX, "Max")]), images(["ange", "demon", "heros"]));
await poserCarnet(TOM, carnet(ID.TOM, "Tom", 27, ["normal"], [ami(ID.LINA, "Lina"), ami(ID.MAX, "Max")]), images(["normal"]));
await poserCarnet(MAX, carnet(ID.MAX, "Max", 16, ["normal"], [ami(ID.LINA, "Lina"), ami(ID.TOM, "Tom")]), images(["normal"]));
const avant = (await ia()).length;
const laisser = (j, a, envoi) => mini(j, "reveil", { ami: a, envoi });
const reveils = async (j, a) => (await mini(j, "fil", { ami: a })).fil.messages.filter((m) => m.quoi === "reveil");

// ─── ce que le serveur refuse ───
vrai((await laisser(LINA, ID.TOM, { role: "demon", mot: " " })).statut === 400 && (await laisser(LINA, ID.TOM, { role: "zombie", mot: "Debout" })).statut === 400 && (await laisser(LINA, ID.TOM, { role: "demon", mot: "sale pute" })).statut === 400, "un mot vide, un Mini-moi pas à elle, un gros mot : rien ne part");
vrai((await laisser(LINA, "abababababab", { role: "demon", mot: "Debout" })).statut >= 400, "on ne réveille pas quelqu'un qui n'est pas son ami");
vrai((await laisser(LINA, ID.MAX, { role: "ange", donnees: `data:audio/webm;base64,${Buffer.alloc(4000).toString("base64")}` })).statut === 403 && (await laisser(LINA, ID.MAX, { role: "ange", mot: "Debout Max" })).ok, "entre un adulte et un mineur : un mot, oui ; une voix, non");

const b = await lancer({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const erreurs = [];
const telephone = async (jeton, largeur = 390, hauteur = 844) => {
  const p = await (await b.newContext({ viewport: { width: largeur, height: hauteur }, locale: "fr-FR", deviceScaleFactor: 1, permissions: ["microphone"], reducedMotion: "reduce" })).newPage();
  p.setDefaultTimeout(20_000);
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => (x.type() === "error" || /réveil\]/.test(x.text())) && !/Failed to load resource|favicon|INFO: Created TensorFlow/i.test(x.text()) && erreurs.push(x.text()));
  p.cle = `clikme-reveil-${jeton}`;
  p.ouvrir = async () => {
    await p.goto("about:blank");
    await p.goto(`${BASE}/m/${jeton}#messages`, { waitUntil: "domcontentloaded" });
    await p.waitForSelector("[data-place-du-reveil]");
    await p.waitForLoadState("networkidle");
  };
  p.conversation = async (a) => {
    await p.click(`[data-fil="${a}"]`);
    await p.waitForSelector(`[data-conversation="${a}"]`, { state: "attached" });
  };
  return p;
};
const vue = async (p, nom) => {
  await p.waitForTimeout(350);
  const mal = await p.evaluate(() => {
    const dehors = [...document.querySelectorAll(".rv button,.rv-nuit button,.rv-dit,.rv-titre,.rv-carte")].filter((e) => !e.closest(".rv-choix")).filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width && (r.left < -1 || r.right > innerWidth + 1 || (!e.closest(".rv-carte") && (r.top < -1 || r.bottom > innerHeight + 1)));
    });
    return (document.documentElement.scrollWidth > innerWidth ? "la page déborde " : "") + dehors.map((e) => e.textContent || e.className).join(" | ");
  });
  vrai(!mal && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple » ${mal}`);
  await p.screenshot({ path: `${D}/reveil-ami-${nom}.png` });
};

// ─── le soir, chez Lina ───
const lina = await telephone(LINA);
await lina.ouvrir();
await lina.conversation(ID.TOM);
const plus = async (p) => {
  // (en local, la pastille de Next est posée dessus)
  await p.evaluate(() => document.querySelector("nextjs-portal")?.remove());
  await p.click("[data-plus]");
  await p.waitForSelector("[data-chose=reveil]");
};
await plus(lina);
vrai(/Réveiller Tom demain/.test(await lina.locator("[data-chose]").first().innerText()), "« Réveiller Tom demain » est le premier choix du « + »");
await vue(lina, "1-plus");
await lina.click("[data-chose=reveil]");
await lina.waitForSelector("[data-reveiller-un-ami=demon]");
await lina.click("[data-son-reveil-en=heros]");
vrai(/Si Tom repousse, il arrache la couette/.test(await lina.innerText(".rv-bas")), "elle choisit qui le réveille, et voit ce qu'il fera");
await vue(lina, "2-ecrire");
await lina.fill("[data-reveiller-un-ami] input", "Debout Tom, le marché ferme à midi.");
await lina.click("[data-reveiller-un-ami] [data-envoyer-mot]");
await lina.waitForSelector("[data-carte-reveil=scelle][data-de=moi]");
vrai(/Tu réveilles Tom demain/.test(await lina.innerText("[data-carte-reveil]")) && /marché/.test(await lina.innerText("[data-carte-reveil]")), "sa carte est dans la conversation, avec son mot");
await vue(lina, "3-carte");
let chezTom = await reveils(TOM, ID.LINA);
const brut = JSON.stringify(await mini(TOM, "fil", { ami: ID.LINA })) + JSON.stringify(await mini(TOM, "fil", { ami: ID.LINA }));
vrai(chezTom.length === 1 && chezTom[0].etat === "scelle" && !chezTom[0].mot && !/marché/.test(brut), "Tom sait qu'un mot l'attend ; le serveur ne lui dit pas lequel");

// (elle change d'avis : sa voix)
await lina.click("[data-changer-le-reveil]");
await lina.waitForSelector("[data-reveiller-un-ami=demon]");
await lina.click("[data-reveiller-un-ami] [data-micro]");
await lina.waitForTimeout(1900);
await lina.click("[data-reveiller-un-ami] [data-envoyer-mot]");
await lina.waitForSelector("[data-reveiller-un-ami]", { state: "detached" });
chezTom = await reveils(TOM, ID.LINA);
const chezLina = await reveils(LINA, ID.TOM);
vrai(chezLina.length === 1 && Boolean(chezLina[0].voix) && chezLina[0].role === "demon" && !chezTom[0].voix, "sa voix remplace son mot : un seul par ami, et il ne peut pas encore l'écouter");

// ─── chez Tom ───
await laisser(MAX, ID.TOM, { role: "normal", mot: "Réveille-toi, on joue à dix heures et c’est toi qui apportes le ballon cette fois, n’oublie pas comme samedi." });
const tom = await telephone(TOM);
await tom.ouvrir();
vrai((await tom.locator("[data-mot-attend='2']").count()) === 1, "sur le muret, deux mots l'attendent");
await vue(tom, "4-muret");
await tom.conversation(ID.LINA);
vrai(/Lina te réveille demain/.test(await tom.innerText("[data-carte-reveil=scelle]")), "la carte, dans leur conversation");
await vue(tom, "5-recue");
await tom.click("[data-regler-mon-reveil]");
await tom.waitForSelector("[data-reveil=regle] [data-mots-du-soir]");
await vue(tom, "6-regle");
await tom.click("[data-bonne-nuit]");
await tom.waitForSelector("[data-reveil=nuit]");
vrai(/Lina et Max|Max et Lina/.test(await tom.innerText("[data-reveil=nuit]")), "la nuit dit qui le réveille");
vrai((await reveils(TOM, ID.LINA))[0].etat === "scelle", "la nuit commencée, rien n'est ouvert");
const avancer = () => tom.evaluate((k) => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), quand: Date.now() - 1000 })), tom.cle);
await avancer();
await tom.waitForSelector("[data-reveil=sonne][data-de-la-part-de=Lina]");
vrai((await tom.getAttribute("[data-reveil]", "data-reveille-par")) === "demon", "il sonne : c'est le Démon de Lina, la première à avoir écrit");
await tom.waitForTimeout(600);
await vue(tom, "7-sonne");
await tom.waitForSelector("[data-de-la-part-de=Max] [data-il-dit]");
vrai(/ballon/.test(await tom.innerText("[data-il-dit]")), "puis Max, avec son mot");
await vue(tom, "8-max");
await tom.reload({ waitUntil: "domcontentloaded" });
await tom.waitForSelector("[data-reveil=sonne][data-de-la-part-de=Lina]");
vrai(true, "une page rechargée pendant qu'il sonne : les mots sont toujours là");
await tom.click("[data-encore]");
await tom.waitForSelector("[data-reveil=nuit]");
await avancer();
await tom.click("[data-c-est-bon]");
await tom.waitForSelector("[data-reveil=pouvoir][data-reveille-par=demon]");
// (la tomate : il essuie)
for (let i = 0; i < 200 && (await tom.locator("[data-reveil=pouvoir]").count()); i++) {
  if (await tom.locator(".rv-toile.la").count()) {
    await tom.mouse.move(20, 80);
    await tom.mouse.down();
    for (let y = 80; y < 680; y += 60) await tom.mouse.move(y % 120 ? 370 : 20, y, { steps: 5 });
    await tom.mouse.up();
  }
  await tom.evaluate(() => [...document.querySelectorAll("[data-reveil=pouvoir] [data-reveil-bouton]:not(:disabled)")].at(-1)?.click());
  await tom.waitForTimeout(150);
}
await tom.waitForSelector("[data-reveil=fin]");
await tom.waitForSelector(`[data-repondre-a="${ID.LINA}"]`);
await vue(tom, "9-repondre");
await tom.click("[data-reponse-du-matin='1']");
await tom.waitForSelector(`[data-repondre-a="${ID.MAX}"]`);
await tom.click("[data-plus-tard-la-reponse]");
await tom.waitForSelector("[data-place-du-reveil]");
await tom.waitForTimeout(500);
const fin = await mini(LINA, "fil", { ami: ID.TOM });
const rv = fin.fil.messages.find((m) => m.quoi === "reveil");
vrai(rv.etat === "ouvert" && rv.encore && rv.debout && fin.fil.messages.some((m) => m.quoi === "mot" && m.texte === "Je te déteste" && !m.moi), "Lina voit qu'il a repoussé, qu'il s'est levé, et sa réponse");
vrai(Boolean((await reveils(TOM, ID.LINA))[0].voix), "sa voix reste dans leur conversation, pour la réécouter");
vrai(((await mini(TOM, "mes-reveils")).mots ?? []).length === 0, "le lendemain, rien ne se redit");
await lina.ouvrir();
await lina.conversation(ID.TOM);
await vue(lina, "10-lendemain");
await laisser(LINA, ID.TOM, { role: "ange", mot: "Encore une fois" });
const dernier = (await reveils(LINA, ID.TOM)).at(-1);
await mini(LINA, "retirer-piece", { ami: ID.TOM, message: dernier.id });
vrai((await reveils(TOM, ID.LINA)).length === 1, "elle change d'avis avant qu'il dorme : son mot s'en va");

// ─── petit téléphone, ordinateur ───
for (const [l, h] of [[360, 640], [1264, 800]]) {
  const p = await telephone(LINA, l, h);
  await p.ouvrir();
  await p.conversation(ID.TOM);
  await plus(p);
  await p.click("[data-chose=reveil]");
  await p.waitForSelector("[data-reveiller-un-ami]");
  await vue(p, `ecrire-${l}`);
  await p.close();
}
// ─── de l'onglet Mini-moi ───
for (const [l, h] of [[390, 844], [360, 640]]) {
  const p = await telephone(LINA, l, h);
  await p.goto(`${BASE}/m/${LINA}#mini-pres-heros`, { waitUntil: "networkidle" });
  await p.waitForSelector("[data-pouvoir-au-reveil=heros]");
  vrai(/arrache la couette/.test(await p.innerText("[data-pouvoir-au-reveil]")), `${l} : la fiche dit son pouvoir au réveil`);
  await p.locator("[data-pouvoir-au-reveil]").scrollIntoViewIfNeeded();
  await vue(p, `fiche-${l}`);
  if (l === 390) {
    await p.click("[data-essayer-au-reveil]");
    await p.waitForSelector("[data-reveil=pouvoir][data-reveille-par=heros]");
    for (let i = 0; i < 200 && (await p.locator("[data-reveil=pouvoir]").count()); i++) {
      await p.evaluate(() => [...document.querySelectorAll("[data-reveil=pouvoir] [data-reveil-bouton]:not(:disabled)")].at(-1)?.click());
      await p.waitForTimeout(150);
    }
    await p.click("[data-quitter-le-reveil]");
    await p.waitForSelector("[data-pouvoir-au-reveil=heros]");
    vrai(true, "il joue son pouvoir, puis on revient chez lui");
    await p.click("[data-reveiller-avec-lui]");
    await p.waitForSelector("[data-reveiller-cet-ami]");
    await vue(p, "a-qui");
    await p.click(`[data-reveiller-cet-ami="${ID.TOM}"]`);
    await p.waitForSelector("[data-reveiller-un-ami=heros]");
    vrai(true, "« Réveiller un ami », avec lui : il n'y a plus qu'à écrire");
  }
  await p.close();
}

// ─── la page s'est fermée pendant la nuit ───
const secours = async () => (await (await fetch(`${BASE}/api/cron/mini-reveils`)).json()).partis;
await secours();
await mini(TOM, "regler-reveil", { quand: Date.now() + 3_600_000 });
vrai((await secours()) === 0, "pas encore l'heure : rien ne part");
await mini(TOM, "regler-reveil", { quand: Date.now() - 59_500 });
await new Promise((ok) => setTimeout(ok, 900));
vrai((await secours()) === 1 && (await secours()) === 0, "une minute après l'heure, une notification, une seule fois");
await mini(TOM, "regler-reveil", { quand: Date.now() - 59_500 });
await mini(TOM, "mes-reveils");
await new Promise((ok) => setTimeout(ok, 900));
vrai((await secours()) === 0, "la page a sonné : pas de notification en plus");
vrai((await ia()).length === avant, "tout cela n'a rien coûté");
vrai(!erreurs.length, `aucune erreur dans la page ${erreurs.slice(0, 4).join(" / ")}`);
await b.close();
