// 🔔 LE PETIT CLIKME : PRÉVENU QUAND ON LUI ÉCRIT (`docs/univers/album.md` § 19), contre le faux Supabase, son faux service de
// notifications et son faux Resend.
//
// Jade écrit à Léo : juste après, « Préviens-moi ». Léo lui répond sans compte : son téléphone le dit, sans ses mots tant qu'elle n'a
// pas accepté ; lui aussi peut être prévenu. Paul n'a que son e-mail : un seul pour dix messages. Sur iPhone, l'écran d'accueil d'abord.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, mini, poser, poserCarnet, poster, vrai } from "./mini-commun.mjs";
import { ANDROID, IPHONE, commeUnTelephone, dechiffrer, telephone } from "./telephone.mjs";

const [JADE, PAUL, INES] = ["essai-notif-jade-0123456789abcdef", "essai-notif-paul-0123456789abcdef", "essai-notif-ines-0123456789abcdef"].map((x) => x.slice(0, 32));
const an = new Date().getFullYear();
const le = new Date().toISOString();
const ange = { ange: fs.readFileSync("public/mini/costumes/ange.webp") };
const [J, P, I] = ["dadadadadada", "fafafafafafa", "abababababab"];
const ami = (id, prenom) => ({ id, prenom, le });
await poserCarnet(JADE, { id: J, prenom: "Jade", ville: "Dax", role: "ange", naissance: `${an - 17}-01`, email: "jade@essai.invalid", amis: [ami(P, "Paul"), ami(I, "Inès")], roles: { ange: { le, par: "achat" } } }, ange);
await poserCarnet(PAUL, { id: P, prenom: "Paul", ville: "Dax", role: "ange", email: "paul@essai.invalid", amis: [ami(J, "Jade")], roles: { ange: { le, par: "achat" } } }, ange);
await poserCarnet(INES, { id: I, prenom: "Inès", ville: "Dax", essaiGestes: true, role: "ange", amis: [ami(J, "Jade")], roles: { ange: { le, par: "achat" } } }, ange);

const lire = async (x) => (await fetch(`${FAUX}/${x}`)).json();
const fiche = (id) => lire(`storage/v1/object/figurines-clients/mini/_notif/${id}.json`);
const mails = async (a) => (await lire("__courriels")).filter((m) => [m.to].flat().includes(a));
const recus = async (t) => (await lire("__push")).filter((x) => x.adresse === new URL(t.endpoint).pathname).map((x) => ({ ...x, n: x.mort ? null : dechiffrer(t, x.corps) }));
/** (l'envoi part après la réponse) */
const attendre = async (faire, m) => {
  for (let i = 0; i < 60; i++) {
    const x = await faire();
    if (x) return x;
    await new Promise((r) => setTimeout(r, 100));
  }
  vrai(false, m);
};
const dernier = (t, n) => attendre(async () => ((await recus(t)).length >= n ? (await recus(t)).at(-1) : null), `${n} notification(s) attendue(s)`);

const b = await lancer();
const erreurs = [];
async function ouvrir(ua, o = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", ...(ua ? { userAgent: ua, isMobile: true, hasTouch: true } : {}) });
  await commeUnTelephone(ctx, o);
  await ctx.addInitScript(() => {
    navigator.share = async (x) => {
      window.__partage = x.text;
    };
  });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  p.on("dialog", (d) => d.accept());
  return p;
}
const vue = async (p, nom) => {
  await p.waitForTimeout(400);
  const l = p.viewportSize().width;
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= l && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/notif-${nom}.png` });
};
const ecrireAUnAmi = async (p, jeton, mot) => {
  await p.goto(`${BASE}/m/${jeton}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
  if (await p.locator("[data-ecrire-ailleurs]:visible").count()) await p.click("[data-ecrire-ailleurs]");
  await p.fill("[data-ma-phrase]", mot);
  await p.waitForSelector("[data-envoyer-a-un-ami]:enabled", { timeout: 20_000 });
  await p.click("[data-envoyer-a-un-ami]");
};

// ─── Jade, sur Android : son premier message, puis « Préviens-moi » ───
const telJade = telephone("jade");
const p = await ouvrir(ANDROID, { faux: telJade });
await ecrireAUnAmi(p, JADE, "On se voit dimanche ?");
await p.waitForSelector("[data-previens=ici]");
vrai((await p.locator(".pm-btn:visible").count()) === 1 && !(await p.locator("[data-plutot-email]").count()), "un seul bouton ; elle a déjà donné son e-mail, on ne le redemande pas");
await vue(p, "1-previens-moi");
const lettre = (await p.evaluate(() => window.__partage)).match(/\/m\/mot\/([\w-]{32})$/)[1];
await p.click("[data-allumer-notif]");
await p.waitForSelector("[data-previens]", { state: "detached" });
const regle = await dernier(telJade, 1);
vrai(regle.n.title === "C’est réglé" && regle.vapid, "« C'est réglé » arrive tout de suite sur son téléphone");

// ─── Léo répond, sans compte ───
const telLeo = telephone("leo");
const q = await ouvrir(ANDROID, { faux: telLeo });
await q.goto(`${BASE}/m/mot/${lettre}`, { waitUntil: "networkidle" });
const r = await poster("/api/mini", { action: "repondre-lettre", lettre, texte: "Dimanche, parfait !", prenom: "Léo", naissance: `${an - 17}-01`, appareil: "appareil-de-leo-0123456789" });
const une = await dernier(telJade, 2);
vrai(une.n.title === "Léo t’a répondu" && !JSON.stringify(une.n).includes("Dimanche"), "Jade est prévenue, sans ses mots : elle n'a pas encore accepté de le lire");
vrai(Number(une.ttl) >= 86_400, "son téléphone est éteint : elle l'aura encore demain");
await q.evaluate(([l, c]) => localStorage.setItem(`clikme-mot-${l}`, c), [lettre, r.cle]);
await q.reload({ waitUntil: "networkidle" });
await q.click("[data-oui-previens]");
await dernier(telLeo, 1);
await vue(q, "2-leo-prevenu");
vrai(!(await q.locator("[data-ligne-previens]").count()), "Léo aussi sera prévenu, sans compte");

// ─── toucher la notification ouvre la bonne conversation ───
await p.goto(`${BASE}${une.n.url}`, { waitUntil: "networkidle" });
await p.waitForSelector("[data-reponse=attend]", { state: "attached" });
await p.click("[data-lire]");
await p.waitForSelector("[data-reponse=lue]", { state: "attached" });
await mini(JADE, "mot-lettre", { id: une.n.url.split("reponse-")[1], texte: "À 15 h ?" });
const deJade = await dernier(telLeo, 2);
vrai(deJade.n.title === "Jade" && deJade.n.body === "À 15 h ?" && deJade.n.url === `/m/mot/${lettre}`, "Léo reçoit ses mots, et son lien rouvre la conversation");
await poster("/api/mini", { action: "continuer-lettre", lettre, cle: r.cle, texte: "Oui !" });
const deLeo = await dernier(telJade, 3);
vrai(deLeo.n.title === "Léo" && deLeo.n.body === "Oui !", "acceptée, la conversation montre ses mots");
vrai((await poster("/api/mini", { action: "notif", lettre, cle: "pas-la-sienne", abonnement: telephone("x").abonnement })).statut === 410, "sans la clé de Léo, personne ne s'abonne à sa conversation");
vrai(!(await mails("jade@essai.invalid")).length, "son téléphone est prévenu : aucun e-mail");

// ─── l'appli ouverte ailleurs : la notification l'emmène à la bonne conversation, sans recharger ───
await p.click("[aria-label=Retour]");
await p.evaluate(() => (window.__meme = true));
const [sw] = p.context().serviceWorkers();
await sw.evaluate((url) => {
  const e = new ExtendableEvent("notificationclick");
  e.notification = { close() {}, data: { url } };
  self.dispatchEvent(e);
}, `/m#fil-${I}`);
await p.waitForSelector(`[data-conversation="${I}"]`, { state: "attached" });
vrai(await p.evaluate(() => window.__meme), "l'appli déjà ouverte va à la conversation d'Inès, sans se recharger");
await mini(INES, "mot", { ami: J, texte: "Coucou Jade" });
const deInes = await dernier(telJade, 4);
vrai(deInes.n.title === "Inès" && deInes.n.body === "Coucou Jade" && deInes.n.tag === `fil-${I}`, "le mot d'une amie : son prénom, ses mots");
await sw.evaluate(async () => (await self.clients.matchAll({ includeUncontrolled: true })).forEach((c) => c.postMessage({ mini: "nouveau" })));
await p.waitForSelector(".pm-defile >> text=Coucou Jade", { timeout: 5000 });
vrai(true, "la conversation ouverte se met à jour tout de suite");
await mini(INES, "demander", { ami: J, role: "ange" });
vrai((await dernier(telJade, 5)).n.title === "Inès voudrait jouer avec un de tes Mini-moi", "ce qui n'est pas un mot est dit simplement");

await mini(INES, "reagir", { ami: J, geste: "rire", role: "ange" });
vrai((await dernier(telJade, 6)).n.title === "Inès a ri", "une réaction prévient aussi");
const carnetJade = await lire(`storage/v1/object/figurines-clients/mini/${J}/carnet.json`);
await poser(`${J}/carnet.json`, { ...carnetJade, sansGestes: [I] });
await mini(INES, "reagir", { ami: J, geste: "rire", role: "ange" });
await mini(INES, "mot", { ami: J, texte: "Pardon !" });
vrai((await dernier(telJade, 7)).n.body === "Pardon !" && (await recus(telJade)).filter((x) => x.n.title === "Inès a ri").length === 1, "« Plus de gestes ici » : plus de notification pour un geste, ses mots oui");
await poser(`${J}/carnet.json`, carnetJade);

// ─── elle coupe, dans « Mon compte » ───
await p.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
await p.click("[data-onglet-mini=moi]");
await p.click("[data-mon-compte]");
vrai((await p.getAttribute("[data-regle-notif]", "aria-checked")) === "true", "l'interrupteur est allumé");
await p.locator("[data-regle-notif]").scrollIntoViewIfNeeded();
await vue(p, "3-compte");
await p.click("[data-regle-notif]");
await p.waitForSelector("[data-regle-notif][aria-checked=false]");
vrai(!(await fiche(J)).abonnements.length, "coupé : le serveur n'a plus son téléphone");

// ─── Paul n'a que son e-mail : un seul, même pour trois messages ───
for (const t of ["Tu viens ?", "Allô ?", "Paul ?"]) await mini(JADE, "mot", { ami: P, texte: t });
await attendre(async () => (await mails("paul@essai.invalid")).length, "l'e-mail de secours");
await new Promise((x) => setTimeout(x, 600));
let m = await mails("paul@essai.invalid");
vrai(m.length === 1 && m[0].subject === "Jade t’a écrit sur ClikMe" && !m[0].text.includes("Tu viens") && !m[0].text.includes(PAUL), "trois messages, un seul e-mail, sans ses mots ni son lien privé");
await mini(PAUL, "fil", { ami: J });
await attendre(async () => !(await fiche(P)).mail, "son retour est noté");
await mini(JADE, "mot", { ami: P, texte: "Ah te voilà" });
await new Promise((x) => setTimeout(x, 600));
vrai((await mails("paul@essai.invalid")).length === 1, "il est là, en train de lire : pas d'e-mail");
await poser(`_notif/${P}.json`, { la: new Date(Date.now() - 3600_000).toISOString() });
await mini(JADE, "mot", { ami: P, texte: "Bon, à demain" });
await attendre(async () => (await mails("paul@essai.invalid")).length === 2, "reparti depuis une heure : un nouvel e-mail");
vrai(true, "reparti depuis une heure : un nouvel e-mail");

// ─── un téléphone abandonné : oublié, et l'e-mail prend le relais ───
await poser(`_notif/${P}.json`, { abonnements: [telephone("paul", true).abonnement] });
await mini(JADE, "mot", { ami: P, texte: "Toujours là ?" });
await attendre(async () => (await mails("paul@essai.invalid")).length === 3, "l'e-mail prend le relais");
vrai(!(await fiche(P)).abonnements.length, "un téléphone abandonné est oublié, l'e-mail prend le relais");

// ─── Inès, sur iPhone : l'écran d'accueil d'abord ───
await mini(INES, "dire-age", { naissance: `${an - 20}-01` });
const s = await ouvrir(IPHONE);
await ecrireAUnAmi(s, INES, "Resto samedi soir ?");
await s.waitForSelector("[data-previens=choix]");
await vue(s, "4-choix");
vrai((await s.locator(".pm-voie").count()) === 2 && (await s.locator(".pm-voie").first().getAttribute("data-plutot-email")) !== null, "l'e-mail ou son iPhone, à égalité ; le plus simple d'abord");
await s.click("[data-sur-l-iphone]");
await s.waitForSelector("[data-previens=iphone][data-navigateur=ancien]");
/** (rien ne défile, le logo est entier, et la flèche tombe à l'endroit `x` de la largeur, tout en bas) */
const vise = async (p, x) => {
  const r = await p.evaluate(() => {
    // (elle bouge : on la mesure au repos)
    document.querySelector(".pm-geste .fleche").style.animation = "none";
    const f = document.querySelector(".pm-geste .fleche svg").getBoundingClientRect();
    return { x: (f.left + f.right) / 2 / innerWidth, bas: innerHeight - f.bottom, logo: document.querySelector(".pm-haut img").getBoundingClientRect().top, defile: document.documentElement.scrollHeight - innerHeight };
  });
  console.log("    flèche", JSON.stringify(r));
  return Math.abs(r.x - x) < 0.05 && r.bas >= 0 && r.bas < 32 && r.logo >= 0 && r.defile <= 0;
};
await vue(s, "4-iphone");
vrai(await vise(s, 0.5), "une seule chose à faire : la flèche tombe sur « Partager », au milieu, en bas");
vrai(!(await s.locator(".pm-nav:visible").count()), "pas de menu entre la flèche et Safari");
await s.click("[data-pas-la]");
vrai((await s.getAttribute("[data-previens]", "data-navigateur")) === "neuf" && (await vise(s, 0.93)), "« Je ne le vois pas » : les trois points, en bas à droite");
await vue(s, "4-iphone-neuf");
await s.setViewportSize({ width: 375, height: 553 });
await vue(s, "4-iphone-petit");
vrai(await vise(s, 0.93), "sur un petit iPhone aussi");
await s.setViewportSize({ width: 390, height: 844 });
const recent = await ouvrir(IPHONE.replace("Version/18.0", "Version/26.1"));
await recent.goto(`${BASE}/m/${INES}`, { waitUntil: "networkidle" });
await recent.click("[data-onglet-mini=moi]");
await recent.click("[data-mon-compte]");
await recent.click("[data-regle-notif]");
await recent.click("[data-sur-l-iphone]");
vrai((await recent.getAttribute("[data-previens]", "data-navigateur")) === "neuf", "le Safari récent est reconnu tout seul");
await recent.context().close();
await s.click(".pm-ret");
const manifeste = await (await fetch(new URL(await s.getAttribute("link[rel=manifest]", "href"), BASE))).json();
vrai(manifeste.start_url === `/m/${INES}` && manifeste.display === "standalone" && manifeste.scope === "/m", "sur l'écran d'accueil, il s'ouvrira chez elle");
await s.click("[data-plutot-email]");
await s.waitForSelector("[data-email]");
await vue(s, "5-email");
const telInes = telephone("ines");
const t = await ouvrir(IPHONE, { installee: true, faux: telInes });
await t.goto(`${BASE}${manifeste.start_url}`, { waitUntil: "networkidle" });
await t.waitForSelector("[data-previens=ici]");
await t.click("[data-allumer-notif]");
await dernier(telInes, 1);
await t.waitForSelector("[data-previens]", { state: "detached" });
await mini(JADE, "mot", { ami: I, texte: "Salut Inès" });
vrai((await dernier(telInes, 2)).n.body === "Salut Inès", "ouverte depuis l'écran d'accueil : on le lui demande, et c'est réglé");

// ─── une conversation, sans l'avoir encore dit : une ligne discrète ───
const u = await ouvrir(null, { faux: telephone("ordi") });
await u.setViewportSize({ width: 1280, height: 800 });
await u.goto(`${BASE}/m/${PAUL}#fil-${J}`, { waitUntil: "networkidle" });
await u.waitForSelector(`[data-conversation="${J}"]`, { state: "attached" });
vrai(!(await u.locator(".pm-bas [data-ligne-previens]").count()), "il n'a encore rien écrit : on ne lui demande rien");
await mini(PAUL, "mot", { ami: J, texte: "Oui oui" });
await u.reload({ waitUntil: "networkidle" });
await u.goto(`${BASE}/m/${PAUL}#fil-${J}`);
await u.reload({ waitUntil: "networkidle" });
await u.waitForSelector(".pm-bas [data-ligne-previens]");
await vue(u, "6-ordinateur");
await u.setViewportSize({ width: 390, height: 844 });
await vue(u, "7-conversation");
await u.click(".pm-bas [data-non-previens]");
await u.waitForSelector("[data-ligne-previens]", { state: "detached" });
vrai(true, "« plus tard » : la ligne s'en va");

// ─── tout effacer ───
await mini(INES, "effacer");
vrai((await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_notif/${I}.json`)).status !== 200, "tout effacer emporte aussi son téléphone");
vrai(!erreurs.length, `aucune erreur dans la page ${erreurs.join(" | ")}`);
await b.close();
