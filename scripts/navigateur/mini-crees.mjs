// 🎨 LE PETIT CLIKME : L'ONGLET « MINI-MOI » (`docs/univers/onglet-mini-moi.md`), contre le faux Supabase, ses faux moteurs et son faux
// Stripe (0 $).
//
// Rose invente un pirate : vérifié, payé 40 crédits, filmé, à elle. Elle le rend public. Tom n'a pas de crédit : il en achète, le prend en
// émoticône et l'envoie à Rose : il surgit entre eux deux. Le propriétaire le prend avec sa tête, puis en crée un qui attrape un vrai message. Puis le concours, et les gardes.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, poster, tournerRush, vrai } from "./mini-commun.mjs";

const le = new Date(Date.now() - 60_000).toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [ROSE, TOM, LEA, PROPRIO, ZOE] = ["rose", "tomm", "leaa", "prop", "zoee"].map((x) => `essai-cree-${x}-0123456789abcdef`);
const ID = { ROSE: "5e5e5e5e5e5e", TOM: "6e6e6e6e6e6e", LEA: "7e7e7e7e7e7e", PROPRIO: "8e8e8e8e8e8e", ZOE: "9e9e9e9e9e9e" };
const carnet = (jeton, id, prenom, plus = {}) => poserCarnet(jeton, { id, prenom, ville: "Dax", role: "normal", roles: { normal: { le, par: "achat" } }, naissance: "1990-04", ...plus }, { normal: costume("normal") });
await carnet(ROSE, ID.ROSE, "Rose", { amis: [{ id: ID.TOM, prenom: "Tom", le }], naissance: undefined });
await carnet(TOM, ID.TOM, "Tom", { amis: [{ id: ID.ROSE, prenom: "Rose", le }] });
await carnet(LEA, ID.LEA, "Léa", { naissance: `${new Date().getFullYear() - 16}-01` });
await carnet(PROPRIO, ID.PROPRIO, "Max", { essaiGestes: true, amis: [{ id: ID.ZOE, prenom: "Zoé", le }] });
await carnet(ZOE, ID.ZOE, "Zoé", { amis: [{ id: ID.PROPRIO, prenom: "Max", le }] });
const crees = (jeton, action, plus = {}) => poster("/api/mini/crees", { jeton, action, ...plus });
const catalogue = async (j) => (await crees(j, "catalogue")).catalogue;
const compter = async (debut) => (await ia()).filter((x) => x.startsWith(debut)).length;
const jusqua = async (f) => {
  for (let i = 0; i < 60; i++) {
    const r = await f();
    if (r) return r;
    await new Promise((ok) => setTimeout(ok, 500));
  }
  return false;
};
const crediter = (id, n) => poser(`_credits/${id}/offre-essai${n}_${n}.json`, {});

const b = await lancer({ args: ["--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
p.on("pageerror", (x) => erreurs.push(String(x)));
p.on("console", (x) => x.type() === "error" && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text()));
const vue = async (nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/crees-${nom}.png` });
};
const ouvrir = async (j, suite = "") => {
  await p.goto("about:blank");
  await p.goto(`${BASE}/m/${j}${suite || "#messages"}`, { waitUntil: "networkidle" });
};

/** L'écran « Avoir des crédits », jusqu'au retour chez lui. */
const payerDesCredits = async (n) => {
  await p.click(`[data-pack='${n}']`);
  await p.click("[data-continuer]");
  await p.click("[data-accord=majeur]");
  await p.check("[data-renonce-credits]");
  await p.click("[data-payer-credits]");
  await p.waitForSelector("[data-credits=ok]");
  await p.click("a.pm-btn");
};

// ─── Rose invente le sien ───
await ouvrir(ROSE);
await p.click("[data-onglet-mini=minis]");
await p.waitForSelector("[data-immeuble]");
vrai((await p.locator("[data-onglet-mini]").evaluateAll((x) => x.map((y) => y.innerText.trim()).join())) === "Messages,Mini-moi,Moi", "trois onglets");
await vue("1-vide");
await p.click("[data-creer-le-mien]");
/** Sur la scène : qui il devient, puis son geste. */
const inventer = async (qui, geste) => {
  await p.fill("#mm-qui", qui);
  await p.click("[data-ensuite]");
  await p.fill("#mm-geste", geste);
  await p.click("[data-creer=verifier]");
};
await p.click("[data-look=a-dire]");
vrai((await p.inputValue("#mm-qui")) === "Cheveux " && (await p.locator("[data-look=dit]").count()) === 1, "toucher « Ses cheveux » commence la phrase");
await p.click("[data-souffler]");
vrai((await p.inputValue("#mm-qui")).startsWith("Une star du rock") && (await p.locator("[data-look=dit]").count()) === 3, "« Souffle-moi une idée » : une idée complète");
await vue("2-sur-scene");
await inventer("Batman, cape à pois", "Il déplie sa cape et salue");
await p.waitForSelector("[data-refus]");
vrai((await p.innerText("[data-refus] mark")) === "Batman" && !(await compter("STRIPE")), "un personnage connu : refusé avant de payer, le mot qui bloque est barré");
await vue("2-refus");
await p.click("[data-prendre-idee]");
await p.waitForSelector("[data-idee=libre]");
vrai(/justicier en pyjama/.test(await p.innerText("[data-idee]")), "l'idée proposée se prend d'un toucher, vérifiée elle aussi");
await p.click(".pm-ret");
await p.click(".pm-ret");
await inventer("Zorro", "Il signe dans l'air");
await p.waitForSelector(".pm-erreur");
vrai(/existe déjà dans un film/.test(await p.innerText(".pm-erreur")), "une idée proposée qui cite encore le personnage : jamais montrée");
await p.click(".pm-ret");
await inventer("un vieux pirate", "Il perd son chapeau et le rattrape du pied");
await p.waitForSelector("[data-idee=libre]");
vrai(/40\scrédits \(10\s€\)/.test(await p.innerText("[data-idee]")) && /Tu as 0\scrédit/.test(await p.innerText("[data-idee]")), "le prix, et ce qu'elle a : rien");
await vue("2-pas-assez");
await p.evaluate((x) => localStorage.setItem("clikme-mini", x), ROSE);
await p.click("[data-creer=en-avoir]");
await p.waitForSelector("[data-acheter-credits=choix]");
vrai((await p.getAttribute("[data-pack='40']", "aria-pressed")) === "true", "40 crédits, déjà choisis");
await payerDesCredits("40");
vrai((await compter("STRIPE 1000 mini-credits")) === 1, "10 € de crédits chez Stripe");
await p.waitForSelector("[data-creer=payer]");
vrai(/Un vieux pirate/.test(await p.innerText("[data-idee=libre]")), "de retour : son idée, déjà vérifiée, l'attend");
await vue("2-payer");
await p.click("[data-creer=payer]");
await p.waitForSelector("[data-mini-tourne]", { timeout: 30_000 });
vrai((await catalogue(ROSE)).credits === 0 && !(await compter("STRIPE 999")), "40 crédits de moins, sans page de paiement");
await vue("3-on-le-filme");
const PIRATE = await p.getAttribute("[data-mini-tourne]", "data-mini-tourne");
// (elle ferme l'appli : le rideau l'attendra)
await ouvrir(ROSE);
vrai(await jusqua(async () => (await catalogue(ROSE)).miens[0]?.etat === "pret"), "il est prêt");
const consigne = (await ia()).filter((x) => x.startsWith("GIMAGE")).at(-1);
vrai((await compter("GIMAGE")) === 1 && (await compter("OMNI")) === 1 && /SAME person/.test(consigne) && /pirate/.test(consigne), "une image et une vidéo, avec sa tête");
const film = (await ia()).filter((x) => x.startsWith("OMNI")).at(-1);
vrai(/360p/.test(film) && / 3s? /.test(film) && /rattrape du pied/.test(film), "3 s, 360p, son geste à lui");
await poser(`_crees/${PIRATE}/video.mp4`, await tournerRush(p, "vieux"), "video/mp4");
vrai(!(await catalogue(TOM)).minis.length, "tant qu'il est juste pour elle, personne ne le voit");

// ─── elle le rend public ───
await ouvrir(ROSE, `#mini-${PIRATE}`);
await p.waitForSelector(`[data-fiche="${PIRATE}"] [data-lever=ouvert] .pm-joue.la`, { timeout: 20_000 });
await vue("4-a-toi");
await ouvrir(ROSE, `#mini-${PIRATE}`);
await p.waitForSelector(`[data-fiche="${PIRATE}"] [data-en-grand]`, { timeout: 20_000 });
vrai(!(await p.locator("[data-lever]").count()), "le rideau ne s'ouvre qu'une fois");
await p.click("[data-qui-s-en-sert]");
vrai(/12 personnes le prennent\s+1 film offert\s+Il gagne le concours\s+40\scrédits \(10\s€\)/.test(await p.innerText("[data-public=oui]")), "ce que ça rapporte est dit");
await p.selectOption("[data-naissance-mois]", "04");
await p.selectOption("[data-naissance-annee]", "1990");
await vue("5-decider");
await p.click("[data-decider]");
await p.waitForSelector("[data-qui-s-en-sert=tous]");
const t = await catalogue(TOM);
vrai(t.minis.length === 1 && t.minis[0].par === "Rose" && t.minis[0].concourt && t.minis[0].aMoi === "", "il est au catalogue, et au concours");

// ─── Tom : pas de crédit, il en achète, le prend, l'envoie ───
vrai((await crees(TOM, "prendre", { id: PIRATE })).statut === 402 && (await crees(TOM, "envoyer", { ami: ID.ROSE, id: PIRATE })).statut === 403, "ni pris sans crédit, ni envoyé sans l'avoir");
await ouvrir(TOM);
await p.evaluate((x) => localStorage.setItem("clikme-mini", x), TOM);
await p.click("[data-onglet-mini=minis]");
await p.click("[data-tout-le-catalogue]");
await p.waitForSelector(`[data-carte-mini="${PIRATE}"]`);
await vue("6-catalogue");
await p.click("[data-chercher]");
await p.fill("[data-chercher-mini]", "danseuse");
vrai(/Aucun Mini-moi ne correspond/.test(await p.innerText("main")), "chercher un mot qui n'y est pas");
await p.fill("[data-chercher-mini]", "PIRATÉ");
await p.click(`[data-tuile-mini="${PIRATE}"]`);
await p.waitForSelector(`[data-carte-mini="${PIRATE}"] .pm-joue.la`, { timeout: 20_000 });
await p.click(`[data-sa-page="${PIRATE}"]`);
await p.waitForSelector("[data-en-emoticone]");
await vue("7-fiche");
await p.click("[data-voter]");
await p.waitForSelector("[data-voter][aria-pressed=true]");
await p.click("[data-en-emoticone]");
await p.waitForSelector("[data-prendre=manque]");
await vue("8-il-manque-un-credit");
await p.click("[data-en-avoir]");
await p.waitForSelector("[data-acheter-credits=choix]");
await payerDesCredits("20");
await p.waitForSelector("[data-en-emoticone]");
vrai((await compter("STRIPE 500 mini-credits")) === 1, "5 € de crédits, et il revient au même Mini-moi");
await p.click("[data-en-emoticone]");
await p.waitForSelector("[data-prendre=assez]");
await vue("9-le-prendre");
await p.click("[data-le-prendre]");
await p.waitForSelector("[data-envoyer-mini]");
vrai((await catalogue(TOM)).credits === 19, "1 crédit, pas deux");
await crees(TOM, "prendre", { id: PIRATE });
vrai((await catalogue(TOM)).credits === 19, "le reprendre ne coûte rien");
await vue("10-dans-tes-emoticones");
await p.click("[data-envoyer-mini]");
await p.waitForSelector("[data-surgit] .pm-joue.la", { timeout: 20_000 });
await p.waitForTimeout(500);
vrai(/pirate, créé par Rose/.test(await p.innerText("[data-surgit]")), "il surgit entre eux deux, signé Rose");
await vue("11-il-surgit");
await p.waitForSelector("[data-surgit]", { state: "detached", timeout: 15_000 });
vrai((await p.locator("[data-une-emoticone]").count()) === 1, "puis il reste, en petit, envoyé une seule fois");
await p.click("[data-reagir]");
await p.waitForSelector("[data-tiroir-emoticones]");
await vue("12-le-tiroir");
await p.click("[data-mes-gestes]");
await p.waitForSelector("[data-bibliotheque] [data-geste]");
await vue("13-mes-gestes");
await p.click("[data-mes-emoticones]");
await p.click(`[data-emoticone="${PIRATE}"]`);
await p.waitForSelector("[data-surgit]");
let f = (await mini(ROSE, "fil", { ami: ID.TOM })).fil.messages.filter((m) => m.quoi === "emoticone");
vrai(f.length === 2 && f[0].neuf && f[0].emoticone.clip && !f[0].emoticone.prenable, "Rose les reçoit ; c'est le sien, rien à acheter");
await mini(ROSE, "gestes-ici", { ami: ID.TOM, oui: false });
vrai(!(await mini(ROSE, "fil", { ami: ID.TOM })).fil.messages.some((m) => m.quoi === "emoticone"), "« Plus de gestes ici » les cache aussi");

// ─── une deuxième personne : 1 crédit pour Rose ; avec sa tête ───
vrai((await catalogue(ROSE)).credits === 0, "une personne : pas encore de crédit");
await catalogue(PROPRIO);
let r = await crees(PROPRIO, "avec-ma-tete", { id: PIRATE });
const TETE = r.id;
vrai(r.statut === 200 && (await crees(PROPRIO, "avec-ma-tete", { id: PIRATE })).id === TETE, "avec sa tête, une seule fois");
const chezRose = await catalogue(ROSE);
vrai(chezRose.credits === 1 && chezRose.miens[0].personnes === 2, "deux personnes : 1 crédit pour Rose");
const pret = await jusqua(async () => (await catalogue(PROPRIO)).miens.find((x) => x.id === TETE && x.etat === "pret"));
vrai(pret && pret.aMoi === "tete" && pret.par === "Rose" && (await compter("GIMAGE")) === 2, "le même personnage avec son visage, signé Rose");
vrai((await crees(PROPRIO, "publier", { id: TETE, oui: true })).statut === 404, "celui d'une autre ne se publie pas");

// ─── une longue description : elle sert en entier, l'écran n'en montre qu'un résumé ───
const LONG = "Un héros de manga élastique, cheveux bleus en pétard, veste orange et grosses baskets";
const GESTE_LONG = "Son bras s'étire jusqu'en haut de l'écran, attrape le message, le ramène vers lui, puis il le serre fort contre son cœur";
await ouvrir(PROPRIO);
await p.click("[data-onglet-mini=minis]");
await p.click("[data-creer-le-mien]");
const seLit = async (x) => vrai(await p.locator(x).evaluate((y) => y.scrollHeight <= y.clientHeight + 1), `${x} : tout ce qu'il a écrit se lit sans défiler`);
await p.fill("#mm-qui", LONG);
await seLit("#mm-qui");
await vue("14-longue-description");
await p.click("[data-ensuite]");
await p.fill("#mm-geste", GESTE_LONG);
await seLit("#mm-geste");
await vue("14-son-geste");
const images = await compter("GIMAGE");
await p.click("[data-creer=verifier]");
await p.waitForSelector("[data-idee]");
vrai(/Un résumé du nom/.test(await p.innerText("[data-idee]")), "le nom court se voit avant de payer");
await p.click("[data-creer=payer]");
await p.waitForSelector("[data-mini-tourne]", { timeout: 30_000 });
const HEROS = await p.getAttribute("[data-mini-tourne]", "data-mini-tourne");
const heros = await jusqua(async () => (await catalogue(PROPRIO)).miens.find((x) => x.id === HEROS && x.etat === "pret"));
await p.waitForSelector(`[data-fiche="${HEROS}"] [data-lever=ouvert]`, { timeout: 40_000 });
vrai(heros?.nom === "Un résumé du nom" && heros.geste === "Un résumé du geste", "au catalogue : un nom et un geste courts");
vrai((await compter("GIMAGE")) === images + 1 && (await ia()).filter((x) => x.startsWith("GIMAGE")).at(-1).includes(LONG) && (await ia()).filter((x) => x.startsWith("OMNI")).at(-1).includes(GESTE_LONG) && /deforms like rubber/.test((await ia()).filter((x) => x.startsWith("OMNI")).at(-1)), "les moteurs reçoivent toute sa description, et son corps a le droit de s'étirer");

// ─── son bras monte plus haut que l'écran : on recule, rien n'est coupé ───
await poser(`_crees/${HEROS}/video.mp4`, await tournerRush(p, "normal", true), "video/mp4");
await ouvrir(PROPRIO, `#mini-${HEROS}`);
await p.waitForSelector(`[data-fiche="${HEROS}"] .pm-joue.la`, { timeout: 20_000 });
await p.evaluate((x) => localStorage.removeItem(`pm-rideau-${x}`), HEROS);
const reculs = await p.evaluate(async () => {
  const lus = [];
  for (const debut = Date.now(); Date.now() - debut < 2600; await new Promise((ok) => setTimeout(ok, 40))) {
    const c = document.querySelector("[data-rush-geste]");
    if (c) lus.push(new DOMMatrix(getComputedStyle(c).transform).a);
  }
  return lus;
});
vrai(Math.min(...reculs) < 0.75 && reculs.at(-1) > 0.95, `son bras qui s'étire se voit en entier, puis il revient (${Math.min(...reculs).toFixed(2)}, ${reculs.at(-1)?.toFixed(2)})`);

// ─── ✋ il attrape un vrai message de la conversation ───
vrai(heros.attrape && /pure MAGENTA/.test((await ia()).filter((x) => x.startsWith("OMNI")).at(-1)) && !/MAGENTA/.test(film), "son geste attrape un message : il est filmé avec la carte rose, et seulement lui");
await poser(`_crees/${HEROS}/video.mp4`, await tournerRush(p, "normal", true, true), "video/mp4");
await mini(ZOE, "mot", { ami: ID.PROPRIO, texte: "T'es ENCORE en retard ??" });
await mini(PROPRIO, "mot", { ami: ID.ZOE, texte: "J'arrive dans 5 minutes" });
const magenta = () =>
  p.evaluate(() => {
    const c = document.querySelector("[data-rush-geste]");
    if (!c?.width) return 0;
    const { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200 && Math.min(data[i], data[i + 2]) - data[i + 1] > 70) n++;
    return n;
  });
await ouvrir(PROPRIO, `#mini-${HEROS}`);
await p.waitForSelector(`[data-fiche="${HEROS}"] .pm-joue.la`, { timeout: 20_000 });
await p.waitForTimeout(900);
vrai((await magenta()) === 0, "sur sa fiche, il attrape du papier blanc : jamais de rose");
/** Suit le message attrapé, image par image. */
const suivre = (page) =>
  page.evaluate(async () => {
    const lus = [];
    for (const debut = Date.now(); Date.now() - debut < 9000; await new Promise((ok) => setTimeout(ok, 40))) {
      const c = document.querySelector("[data-attrape] .pm-mot");
      if (c) {
        const r = c.getBoundingClientRect();
        lus.push({ y: r.top, g: r.left, d: r.right, mots: c.textContent, vide: document.querySelector(".pm-mot.parti")?.getBoundingClientRect().top ?? 0, doigts: c.nextElementSibling.style.opacity });
      } else if (lus.length) break;
    }
    return { lus, reste: document.querySelectorAll(".pm-mot.parti,[data-attrape]").length };
  });
await ouvrir(PROPRIO);
await p.click("main button:has-text('Zoé')");
await p.click("[data-message-garde]:has-text('dans 5 minutes')");
await p.click("[data-pouvoirs] [data-pouvoir^=attrape]");
await p.waitForSelector("[data-attrape]", { timeout: 20_000 });
const vol = suivre(p);
await p.waitForTimeout(1500);
await vue("15-il-attrape-le-message");
vrai((await magenta()) === 0, "dans la conversation non plus, jamais de rose");
const v1 = await vol;
vrai(v1.lus.every((x) => /arrive dans 5/.test(x.mots) && x.vide) && v1.lus.some((x) => x.doigts === "1"), "le message touché part avec ses vrais mots, sa place reste vide, ses doigts passent devant");
vrai(Math.min(...v1.lus.map((x) => x.y)) < v1.lus[0].vide - 120 && v1.lus.every((x) => x.g > -12 && x.d < 402) && Math.abs(v1.lus.at(-1).y - v1.lus.at(-1).vide) < 40 && !v1.reste, "il monte jusqu'à sa main, sans sortir de l'écran, puis retourne à sa place");
await p.click("[data-reagir]");
await p.click(`[data-emoticone="${HEROS}"]`);
await p.waitForSelector("[data-attrape]", { timeout: 20_000 });
vrai(/ENCORE en retard/.test(await p.innerText("[data-attrape]")), "sans rien toucher : le dernier message de son ami");
f = (await mini(ZOE, "fil", { ami: ID.PROPRIO })).fil.messages;
const [e1, e2] = f.filter((m) => m.quoi === "emoticone");
vrai(f.find((m) => m.id === e1.sur)?.texte === "J'arrive dans 5 minutes" && /ENCORE/.test(f.find((m) => m.id === e2.sur)?.texte), "chez son ami, il attrapera les mêmes");

// ─── le même geste ; l'essai offert ; les gardes ───
r = await crees(PROPRIO, "verifier", { qui: "un robot", geste: "Il perd son chapeau et le rattrape du pied" });
vrai(r.double === "Un vieux pirate", "le même geste existe déjà : c'est dit");
r = await crees(PROPRIO, "creer", { idee: r.idee });
vrai(r.statut === 200 && Boolean(r.id) && (await catalogue(PROPRIO)).miens.filter((x) => x.aMoi === "cree").length === 2, "le propriétaire essaie sans payer");
const ROBOT = r.id;
vrai(await jusqua(async () => (await catalogue(PROPRIO)).miens.find((x) => x.id === ROBOT)?.etat === "pret"), "il se filme aussi");
vrai((await crees(PROPRIO, "publier", { id: ROBOT, oui: true })).statut === 409, "un double reste pour lui");
r = await crees(LEA, "verifier", { qui: "une fée", geste: "Elle éternue des paillettes" });
vrai((await crees(LEA, "creer", { idee: r.idee })).statut === 402 && (await crees(TOM, "creer", { idee: r.idee })).statut === 404, "ni sans crédits, ni avec l'idée d'une autre");

// ─── touché deux fois, trois prises ratées : rendu ───
r = await crees(LEA, "verifier", { qui: "REFUS-ESSAI", geste: "Elle éternue des paillettes" });
await crediter(ID.LEA, 45);
const deux = await Promise.all([1, 2].map(() => crees(LEA, "creer", { idee: r.idee })));
vrai(deux[0].id && deux[0].id === deux[1].id && (await catalogue(LEA)).miens.length === 1, "touché deux fois : un seul Mini-moi");
vrai(await jusqua(async () => (await catalogue(LEA)).miens[0]?.etat === "rate"), "raté trois fois");
vrai((await catalogue(LEA)).miens[0].rendu === "credits" && (await catalogue(LEA)).credits === 45, "ses 40 crédits lui sont rendus, une fois");
await crees(LEA, "creer", { idee: r.idee });
vrai((await catalogue(LEA)).credits === 45 && (await catalogue(LEA)).miens.length === 1, "et l'idée ratée ne repart pas gratuitement");
vrai((await catalogue(LEA)).publier === "non", "à 16 ans, rien de public");

// ─── le concours ───
vrai((await crees(ROSE, "voter", { id: PIRATE })).statut === 403, "on ne vote pas pour le sien");
vrai((await catalogue(TOM)).minis[0].vote && !(await catalogue(TOM)).gagnant, "son vote est gardé ; pas de gagnant inventé");
const { cle } = (await catalogue(TOM)).concours;
const [a, m] = cle.split("-").map(Number);
const avant = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
const fiche = await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_crees/${PIRATE}/fiche.json`)).json();
await poser(`_crees/${PIRATE}/fiche.json`, { ...fiche, concours: avant });
await poser(`_concours/${avant}/votes/${ID.TOM}_${PIRATE}.json`, {});
await fetch(`${FAUX}/storage/v1/object/figurines-clients`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ prefixes: [`mini/_concours/${avant}/gagnant.json`] }) });
vrai((await catalogue(TOM)).gagnant?.id === PIRATE && (await catalogue(ROSE)).credits === 41 && (await catalogue(ROSE)).credits === 41, "le mois fini : Rose gagne, 40 crédits, une seule fois");
await ouvrir(TOM);
await p.click("[data-onglet-mini=minis]");
await p.click("[data-tout-le-catalogue]");
await p.click("[data-chercher]");
await p.click("[data-vers-concours]");
await p.waitForSelector(`[data-resultat="${PIRATE}"]`);
vrai(/a gagné/.test(await p.innerText("main")) && /1 vote\b/.test(await p.innerText("[data-resultat]")), "l'écran du concours dit qui a gagné, avec ses votes");
await p.setViewportSize({ width: 360, height: 640 });
await vue("14-petit");

// ─── elle efface tout ───
vrai((await crees(LEA, "prendre", { id: PIRATE })).statut === 200, "Léa le prend aussi");
vrai((await mini(ROSE, "effacer")).statut === 200, "Rose efface tout");
vrai(!(await catalogue(TOM)).minis.length && (await catalogue(LEA)).credits === 45 && !(await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_crees/${PIRATE}/video.mp4`)).ok, "son visage s'en va de partout, et chacun retrouve son crédit");
const resteTete = (await catalogue(PROPRIO)).miens.find((x) => x.id === TETE);
vrai(resteTete?.etat === "pret" && resteTete.par === "", "celui qui a la tête d'un autre reste à lui, sans le prénom de Rose");
vrai(!erreurs.length, `aucune erreur dans la page (${erreurs.join(" | ").slice(0, 300)})`);
await b.close();
console.log("✅ L'onglet Mini-moi : tout passe.");
