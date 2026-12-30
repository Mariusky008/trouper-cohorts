// 💌 LE PETIT CLIKME : LA RÉPONSE D'UN AMI, SANS COMPTE (`docs/univers/album.md` § 12, protections du § 6.2), contre le faux Supabase.
//
// Jade (16 ans) envoie son Ange à Léo : un lien. Léo lui répond sans compte ; elle accepte, lit, et ils continuent (§ 16). Puis tout ce qui ne doit
// pas passer : deux réponses, moins de 15 ans, un adulte et un mineur, un numéro, bloqué, signalé, effacé, trop vieux.
import { createHash } from "node:crypto";
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, poster, vrai } from "./mini-commun.mjs";

const [JADE, PAUL] = ["essai-lettre-jade-0123456789abcd", "essai-lettre-paul-0123456789abcd"];
const an = new Date().getFullYear();
const ne = (age) => `${an - age - 1}-01`;
const le = new Date().toISOString();
const ange = { ange: fs.readFileSync("public/mini/costumes/ange.webp") };
await poserCarnet(JADE, { id: "babababababa", prenom: "Jade", ville: "Dax", role: "ange", roles: { ange: { le, par: "achat" } } }, ange);
await poserCarnet(PAUL, { id: "cacacacacaca", prenom: "Paul", ville: "Dax", role: "ange", naissance: ne(40), roles: { ange: { le, par: "achat" } } }, ange);
const avant = (await ia()).length;
const lettresDe = async (j) => (await mini(j, "etat")).carnet.lettres;

const b = await lancer();
const erreurs = [];
const contexte = async (o = {}) => {
  const x = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, reducedMotion: "reduce", ...o });
  const p = await x.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  p.on("console", (e) => e.type() === "error" && !/Failed to load resource|favicon/i.test(e.text()) && erreurs.push(e.text()));
  p.on("dialog", (d) => d.accept());
  return { x, p };
};
const vue = async (p, nom) => {
  await p.waitForTimeout(300);
  const l = p.viewportSize().width;
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= l && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/lettres-${nom}.png` });
};

// ─── Jade envoie son Mini-moi ───
const jade = await contexte();
await jade.x.addInitScript(() => {
  navigator.share = async (o) => {
    window.__partage = o.text;
  };
});
const p = jade.p;
const messages = async () => {
  await p.goto(`${BASE}/m/${JADE}`, { waitUntil: "networkidle" });
  await p.click("[data-onglet-mini=messages]");
};
await messages();
await p.click("[data-ecrire-ailleurs]");
vrai(await p.locator("[data-envoyer-a-un-ami]").isDisabled(), "rien d'écrit : rien à envoyer");
vrai(!(await p.locator("[data-ouvrir-choix=mini]").count()), "un seul Mini-moi : rien à choisir");
await p.click("[data-ouvrir-choix=decor]");
await p.click("[data-prendre=soleil]");
await p.click("[data-prendre=toit]");
// (30 décembre 2026 : sur ordinateur, le ciel restait sous le nouveau décor, et cachait le muret)
vrai(await p.waitForFunction(() => [...document.querySelectorAll(".pm-bord [data-fond]")].map((x) => x.dataset.fond).join() === "toit", null, { timeout: 5000 }).then(() => true, () => false), "un autre décor : l'ancien s'en va");
await p.fill("[data-ma-phrase]", "On se voit dimanche ?");
await p.waitForSelector("[data-envoyer-a-un-ami]:enabled", { timeout: 20_000 });
await p.click("[data-envoyer-a-un-ami]");
await p.waitForSelector("[data-dire-mon-age]");
vrai(await p.locator("[data-dire-mon-age]").isDisabled(), "son mois de naissance d'abord, une fois");
await vue(p, "1-age");
await p.selectOption("[data-naissance-mois]", "01");
await p.selectOption("[data-naissance-annee]", String(an - 17));
await p.click("[data-dire-mon-age]");
await p.waitForSelector("[data-envoyer-a-un-ami]:enabled");
await p.click("[data-envoyer-a-un-ami]");
await p.waitForSelector("[data-previens]");
await vue(p, "1b-previens");
await p.click("[data-plus-tard]");
await p.waitForSelector("[data-suite=partage]");
const lien = (await p.evaluate(() => window.__partage)).match(/\/m\/mot\/([\w-]{32})$/)?.[1];
vrai(lien, "un lien part, avec un mot");
await mini(JADE, "dire-age", { naissance: ne(30) });
const carnetPose = await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/babababababa/carnet.json`)).json();
vrai(carnetPose.naissance === `${an - 17}-01`, "son âge ne se change pas d'un toucher");
vrai(!JSON.stringify((await mini(JADE, "etat")).carnet).includes(`${an - 17}-01`), "et il ne ressort jamais");

// ─── ce que montre le lien ───
const html = await (await fetch(`${BASE}/m/mot/${lien}`)).text();
vrai(/noindex/.test(html) && html.includes(`/api/mini/apercu?l=${lien}`), "hors de Google ; WhatsApp montre l'image");
const image = await fetch(`${BASE}/api/mini/apercu?l=${lien}`);
vrai(image.status === 200 && image.headers.get("x-robots-tag") === "noindex", "l'image du lien, hors de Google aussi");
fs.writeFileSync(`${D}/lettres-apercu.jpg`, Buffer.from(await image.arrayBuffer()));

// ─── Léo répond, sans compte ───
const leo = await contexte();
const q = leo.p;
await q.goto(`${BASE}/m/mot/${lien}`, { waitUntil: "networkidle" });
vrai((await q.innerText("[data-bulle]")) === "On se voit dimanche ?" && /Jade\s+t’a écrit/.test(await q.innerText("body")), "l'Ange de Jade est chez Léo, il dit son message");
const surLeToit = (y) => y.waitForSelector('[data-rebord][src*="toit"]');
await surLeToit(q);
await vue(q, "2-chez-leo");
await q.fill("[data-mot]", "Oui, au parc dimanche ?");
await q.click("[data-envoyer-mot]");
await q.fill("[data-mon-prenom]", "Léo");
await q.selectOption("[data-naissance-mois]", "01");
await q.selectOption("[data-naissance-annee]", String(an - 20));
await vue(q, "3-qui-es-tu");
await q.click("[data-envoyer-reponse]");
await q.waitForSelector("[data-vue=partie]");
vrai((await q.innerText("[data-place=mienne]")).includes("Prendre ma place") && (await q.locator("[data-voisin=place-libre]").count()), "c'est parti ; à côté de Jade, une place libre : la sienne");
vrai(!/18 ans|moins de/.test(await q.innerText("body")), "on ne lui dit pas que Jade a moins de 18 ans");
await surLeToit(q);
await vue(q, "4-partie");
await q.reload({ waitUntil: "networkidle" });
await q.waitForSelector("[data-vue=partie]");
vrai(!(await q.locator("[data-proposer-amis]").count()), "sans Mini-moi à lui, pas d'ami dans l'appli");
vrai(true, "revenu sur le lien : sa réponse est partie");
const autre = await contexte();
await autre.p.goto(`${BASE}/m/mot/${lien}`, { waitUntil: "networkidle" });
vrai(await autre.p.locator("[data-plus-la]").count(), "quelqu'un d'autre ouvre le lien : il a déjà servi");
await vue(autre.p, "5-deja-servi");
const repondre = (lettre, plus = {}) => poster("/api/mini", { action: "repondre-lettre", lettre, texte: "Salut !", prenom: "Léo", naissance: ne(20), appareil: "appareil-de-leo-0001", ...plus });
vrai((await repondre(lien)).statut === 410, "une seule réponse par lien");

// ─── Jade accepte, lit, répond ───
let l = await lettresDe(JADE);
vrai(l.reponses.length === 1 && l.reponses[0].texte === null && l.reponses[0].majeur, "Jade sait qui, et « 18 ans ou plus », pas encore quoi");
await messages();
await p.waitForSelector("[data-une-reponse=attend]");
vrai((await p.innerText("[data-pastille]")) === "1", "une pastille sur Messages");
await vue(p, "6-messages");
await p.click("[data-une-reponse]");
await p.waitForSelector("[data-lire]");
vrai((await p.innerText("body")).includes("18 ans ou plus") && !(await p.innerText("body")).includes("au parc"), "son texte n'est pas là avant d'accepter");
await vue(p, "7-accepter");
await p.click("[data-lire]");
await p.waitForSelector("[data-reponse=lue]");
vrai((await p.innerText("[data-reponse=lue]")).includes("Oui, au parc dimanche ?"), "elle accepte, elle lit");
await surLeToit(p);
await vue(p, "8-lue");
await p.setViewportSize({ width: 1264, height: 830 });
vrai(await p.locator(".pm-cote-liste [aria-current=true]").isVisible(), "sur un ordinateur : ses conversations à gauche, celle-ci à droite");
await vue(p, "9-lue-ordinateur");
await p.setViewportSize({ width: 390, height: 844 });

// ─── ils continuent, des deux côtés ───
const ecrit = async (y, t) => {
  await y.fill("[data-mot]", t);
  await y.click("[data-envoyer-mot]");
  await y.waitForFunction((v) => [...document.querySelectorAll(".pm-mot.moi")].at(-1)?.textContent === v, t);
};
await ecrit(p, "10 h devant la fontaine");
vrai((await p.innerText("[data-bulle]")) === "10 h devant la fontaine" && decodeURIComponent(await p.getAttribute("[data-lui-envoyer]", "href")).endsWith(`/m/mot/${lien}`), "elle lui répond ; de quoi le lui envoyer sur WhatsApp, le même lien");
await q.reload({ waitUntil: "networkidle" });
await q.waitForSelector("[data-vue=conversation]");
vrai((await q.innerText("[data-vue=conversation]")).includes("10 h devant la fontaine"), "Léo la rouvre : sa réponse l'attend");
await ecrit(q, "J’y serai");
await vue(q, "10-conversation-chez-leo");
await q.setViewportSize({ width: 1264, height: 830 });
await vue(q, "10-ami-ordinateur");
await messages();
await p.waitForSelector("[data-une-reponse][data-nouveau]");
vrai((await p.innerText("[data-pastille]")) === "1" && (await p.innerText("[data-une-reponse]")).includes("J’y serai"), "chez Jade : nouveau, dans la liste");
await p.click("[data-une-reponse]");
await p.waitForFunction(() => document.querySelector("[data-reponse=lue]")?.textContent.includes("J’y serai"));
await p.waitForTimeout(1500);
vrai(!(await lettresDe(JADE)).reponses[0].nouveaux, "elle l'a sous les yeux : c'est lu");
await vue(p, "8b-conversation");
await p.click("[data-points]");
vrai((await p.locator(".pm-menu [data-choix]").count()) === 3, "effacer, bloquer, signaler : derrière « ··· »");
await vue(p, "8c-menu");
await p.keyboard.press("Escape");
const empreinte = (j) => createHash("sha256").update(`clikme-lettre:${j}`).digest("hex");
const cleDeLeo = await q.evaluate((j) => localStorage.getItem(`clikme-mot-${j}`), lien);
const suiteDe = (cle) => poster("/api/mini", { action: "suite-lettre", lettre: lien, cle });
vrai((await suiteDe(cleDeLeo)).suite.mots.length === 2 && (await suiteDe("une-autre-cle")).statut === 410 && (await suiteDe("")).statut === 410, "sans la clé de Léo, la conversation ne s'ouvre pas");
vrai((await poster("/api/mini", { action: "continuer-lettre", lettre: lien, cle: cleDeLeo, texte: "Appelle-moi au 06 12 34 56 78" })).statut === 400 && (await mini(JADE, "mot-lettre", { id: empreinte(lien), texte: "Ajoute-moi sur insta" })).statut === 400, "un numéro, un réseau : pas plus que dans le premier message");
vrai((await mini(PAUL, "mot-lettre", { id: empreinte(lien), texte: "Coucou" })).statut === 410, "personne d'autre n'écrit dedans");

await p.setViewportSize({ width: 1264, height: 830 });
await p.click("[data-ecrire-ailleurs]");
await p.click("[data-idee-message='0']");
await p.waitForSelector("[data-envoyer-a-un-ami]:enabled");
await vue(p, "11-ordinateur-ecrire");
await jade.x.route(/whatsapp\.com|wa\.me/, (r) => r.fulfill({ body: "ok" }));
await p.click("[data-envoyer-a-un-ami]");
await p.waitForSelector("[data-choix-partage]");
await vue(p, "11-ordinateur-partage");
const [wa] = await Promise.all([jade.x.waitForEvent("page"), p.click("[data-par-whatsapp]")]);
await wa.waitForURL(/wa\.me/); // (la fenêtre naît vide)
vrai(/^https:\/\/wa\.me\/\?text=.*%2Fm%2Fmot%2F[\w-]{32}$/.test(wa.url()), "sur un ordinateur : WhatsApp s'ouvre, le lien déjà écrit");
await p.waitForSelector("[data-suite=partage]", { state: "attached" });
vrai(!(await p.locator("[data-choix-partage]").count()), "la fenêtre se referme : à qui d'autre ?");

// ─── Léo efface ce qu'il a écrit ───
await q.click("[data-points]");
await q.click("[data-choix=effacer]");
await q.waitForSelector("[data-vue=effacee]");
vrai((await lettresDe(JADE)).reponses.length === 0, "effacée par Léo : elle disparaît chez Jade");

// ─── Zoé a son Mini-moi : devenir amies, si les deux le veulent ───
const ZOE = "essai-lettre-zoe-00123456789abcd";
await poserCarnet(ZOE, { id: "dadadadadada", prenom: "Zoé", ville: "Dax", role: "ange", roles: { ange: { le, par: "achat" } } }, ange);
const zoe = await contexte();
await zoe.p.goto(`${BASE}/m/${ZOE}`, { waitUntil: "networkidle" });
const pourZoe = (await mini(JADE, "lettre", { phrase: "Coucou !", role: "ange", image: `data:image/jpeg;base64,${fs.readFileSync(`${D}/lettres-apercu.jpg`).toString("base64")}` })).lettre;
await zoe.p.goto(`${BASE}/m/mot/${pourZoe}`, { waitUntil: "networkidle" });
await zoe.p.fill("[data-mot]", "Oui !");
await zoe.p.click("[data-envoyer-mot]");
if (await zoe.p.locator("[data-mon-prenom]").count()) await zoe.p.fill("[data-mon-prenom]", "Zoé");
await zoe.p.selectOption("[data-naissance-mois]", "01");
await zoe.p.selectOption("[data-naissance-annee]", String(an - 17));
await zoe.p.click("[data-envoyer-reponse]");
await zoe.p.waitForSelector("[data-proposer-amis]");
vrai(await zoe.p.locator("[data-voisin=la]").count(), "Zoé a son Mini-moi : il s'assoit à côté");
const deZoe = async () => (await lettresDe(JADE)).reponses.find((y) => y.prenom === "Zoé");
await mini(JADE, "reponse", { id: (await deZoe()).id, quoi: "lire" });
vrai((await mini(JADE, "reponse", { id: (await deZoe()).id, quoi: "amis" })).statut === 409, "Zoé n'a rien proposé : Jade ne peut pas l'ajouter toute seule");
await zoe.p.click("[data-proposer-amis]");
await zoe.p.waitForFunction(() => document.querySelector("[data-proposer-amis]")?.textContent.includes("C’est demandé"));
await vue(zoe.p, "12-proposer");
vrai(!(await mini(ZOE, "etat")).carnet.amis.length, "tant que Jade n'a pas dit oui, elles ne sont pas amies");
await p.setViewportSize({ width: 390, height: 844 });
await messages();
await p.click(`[data-une-reponse]:has-text("Zoé")`);
await p.waitForSelector("[data-devenir-amis]");
await vue(p, "13-devenir-amies");
await p.click("[data-devenir-amis]");
await p.waitForSelector("[data-fil=dadadadadada]");
await p.click("[data-fil=dadadadadada]");
await p.waitForSelector("[data-conversation] .pm-mot");
vrai((await p.innerText("[data-conversation]")).includes("Oui !"), "leurs mots les suivent dans leur fil d'amies");
await vue(p, "14-amies");
await zoe.p.reload({ waitUntil: "networkidle" });
await zoe.p.waitForSelector("[data-vers-messages]");
await zoe.p.click("[data-vers-messages]");
await zoe.p.waitForSelector("[data-fil=babababababa]");
vrai(true, "Zoé rouvre le lien : ses messages, dans l'appli");
vrai((await mini(ZOE, "etat")).carnet.amis[0]?.prenom === "Jade", "les deux l'ont voulu : amies dans Messages");

// ─── ce qui ne passe pas ───
const carte = `data:image/jpeg;base64,${fs.readFileSync(`${D}/lettres-apercu.jpg`).toString("base64")}`;
const envoyer = async (j, phrase = "Coucou !") => (await mini(j, "lettre", { phrase, role: "ange", image: carte })).lettre;
for (const [t, pourquoi] of [["Appelle-moi au 06 12 34 56 78", "un numéro"], ["Ajoute-moi sur insta", "un réseau"], ["Je suis au lycée Borda", "le nom de son lycée"]]) {
  vrai((await mini(JADE, "lettre", { phrase: t, role: "ange", image: carte })).statut === 400, `${pourquoi} : il ne part pas chez l'ami`);
  vrai((await repondre(await envoyer(JADE), { texte: t })).statut === 400, `${pourquoi} : il n'arrive pas chez elle`);
}
let x = await envoyer(JADE);
vrai((await repondre(x, { naissance: ne(13) })).statut === 403 && (await repondre(x)).statut === 410 && !(await lettresDe(JADE)).reponses.length, "13 ans : fermé, rien n'est gardé, et on ne recommence pas en changeant l'année");
x = await envoyer(PAUL);
let r = await repondre(x, { naissance: ne(16) });
vrai(r.adulte === true && !(await lettresDe(PAUL)).reponses.length, "16 ans chez un adulte : on le lui dit, rien n'est parti");
r = await repondre(x, { naissance: ne(16), confirme: true });
l = await lettresDe(PAUL);
vrai(r.cle && l.reponses.length === 1 && l.reponses[0].majeur === false, "il confirme : Paul reçoit, sans rien savoir de son âge");
x = await envoyer(PAUL);
await repondre(x, { appareil: "appareil-de-lea-0002" });
vrai((await lettresDe(PAUL)).reponses.every((y) => y.majeur === false), "un adulte ne voit d'âge pour personne");
x = await envoyer(JADE);
await repondre(x);
await mini(JADE, "reponse", { id: (await lettresDe(JADE)).reponses[0].id, quoi: "bloquer" });
vrai(!(await lettresDe(JADE)).reponses.length, "bloqué : sa réponse disparaît");
r = await repondre(await envoyer(JADE), { texte: "Tu m'as bloqué ?" });
vrai(r.cle && !(await lettresDe(JADE)).reponses.length, "il réécrit : il n'en sait rien, elle ne reçoit rien");
await repondre(await envoyer(JADE), { appareil: "appareil-de-max-0003", prenom: "Max", texte: "Un mot à relire" });
await mini(JADE, "reponse", { id: (await lettresDe(JADE)).reponses[0].id, quoi: "signaler" });
x = await envoyer(JADE);
await poster("/api/mini", { action: "signaler-lettre", lettre: x });
vrai((await repondre(x)).statut === 410 && !(await lettresDe(JADE)).reponses.length, "signalés, dans les deux sens : fermés tout de suite");
vrai((await mini(PAUL, "reponse", { id: empreinte(lien), quoi: "lire" })).statut === 410, "on ne lit pas la réponse d'un autre");

// ─── le propriétaire les relit ───
const ADMIN = "00000000-0000-4000-8000-0000000ad001";
await fetch(`${FAUX}/rest/v1/admins`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([{ user_id: ADMIN }]) });
const session = { access_token: "faux-admin", token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "faux", user: { id: ADMIN, aud: "authenticated", role: "authenticated", email: "admin@example.invalid", app_metadata: {}, user_metadata: {} } };
vrai(!(await (await fetch(`${BASE}/admin/humain/signales`, { redirect: "manual" })).text()).includes("Un mot à relire"), "personne d'autre ne lit les messages signalés");
const admin = await contexte();
await admin.x.addCookies([{ name: "sb-127-auth-token", value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`, url: BASE }]);
await admin.p.goto(`${BASE}/admin/humain/signales`, { waitUntil: "networkidle" });
vrai((await admin.p.locator("[data-signale]").count()) === 2 && (await admin.p.innerText("main")).includes("Un mot à relire"), "le propriétaire relit les deux messages signalés");
await admin.p.screenshot({ path: `${D}/lettres-11-admin.png` });
await admin.p.click("[data-signale=reponse] button");
await admin.p.waitForFunction(() => document.querySelectorAll("[data-signale]").length === 1);
vrai(true, "vu, effacé");

x = await envoyer(JADE);
await poser(`_lettres/${empreinte(x)}.json`, { version: 1, de: "babababababa", prenom: "Jade", role: "ange", phrase: "Coucou !", le: new Date(Date.now() - 8 * 86_400_000).toISOString(), majeur: false });
vrai((await repondre(x)).statut === 410, "une semaine passée : le lien s'éteint");
x = await envoyer(JADE);
await mini(JADE, "effacer");
vrai((await repondre(x)).statut === 410 && (await fetch(`${BASE}/api/mini/apercu?l=${x}`)).status === 404, "Jade efface tout : ses liens aussi");

vrai((await ia()).length === avant, "rien ne se fabrique : 0 $");
vrai(erreurs.length === 0, `aucune erreur dans les pages ${erreurs.join(" | ").slice(0, 300)}`);
await b.close();
console.log("✅ La réponse d'un ami, sans compte : tout va bien");
