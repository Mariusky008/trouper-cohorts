// 🌅 LE PETIT CLIKME : LA SURPRISE DU MATIN (`docs/univers/album.md` § 31), contre le faux Supabase (rien ne se génère, 0 €).
//
// Les cinq matins, l'un après l'autre (l'horloge du téléphone avance d'un jour) : elle s'ouvre toute seule à la première visite, se joue
// avec les Mini-moi de Lina, et ne revient pas. Lina l'envoie à Tom (un mot, puis sa voix), et à une amie sans compte ; jamais sans mot.
import fs from "node:fs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poserCarnet, tournerRush, vrai } from "./mini-commun.mjs";

const le = new Date().toISOString();
const costume = (r) => fs.readFileSync(`public/mini/costumes/${r}.webp`);
const [LINA, TOM, JADE, NOUR] = ["lina", "tomm", "jade", "nour"].map((x) => `essai-matin-${x}-0123456789abcde`);
const ID = { LINA: "1a1a1a1a1a1a", TOM: "2b2b2b2b2b2b", JADE: "3c3c3c3c3c3c", NOUR: "4d4d4d4d4d4d" };
const naissance = `${new Date().getFullYear() - 25}-01`;
await poserCarnet(LINA, { id: ID.LINA, prenom: "Lina", ville: "Dax", naissance, role: "normal", roles: { normal: { le, par: "achat" }, ange: { le, par: "achat" }, demon: { le, par: "achat" } }, amis: [{ id: ID.TOM, prenom: "Tom", le }] }, { normal: costume("normal"), ange: costume("ange"), demon: costume("demon") });
await poserCarnet(TOM, { id: ID.TOM, prenom: "Tom", ville: "Dax", naissance, role: "normal", roles: { normal: { le, par: "achat" } }, amis: [{ id: ID.LINA, prenom: "Lina", le }] }, { normal: costume("normal") });
await poserCarnet(JADE, { id: ID.JADE, prenom: "Jade", ville: "Dax", naissance, role: "heros", roles: { heros: { le, par: "achat" } } }, { heros: costume("heros") });
await poserCarnet(NOUR, { id: ID.NOUR, prenom: "Nour", ville: "Dax", naissance, role: "ange", roles: { ange: { le, par: "achat" }, bebe: { le, par: "achat" } } }, { ange: costume("ange"), bebe: costume("bebe") });
const avant = (await ia()).length;

const b = await lancer({ matin: true, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const erreurs = [];
const CINQ = ["casse", "buee", "geant", "etoiles", "photos"];
/** Combien de jours plus tard tombe ce matin-là (de 0 à 5 ; le sixième, « immeuble » : mini-immeuble.mjs). */
const jours = (cle) => {
  const n = Math.floor(Date.parse(`${new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Paris" })}T12:00:00Z`) / 86_400_000);
  return (CINQ.indexOf(cle) - (n % 6) + 6) % 6;
};
/** Un téléphone dont l'horloge avance de `plus` jours. */
const page = async (plus = 0, o = {}) => {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ["microphone"], ...o });
  await ctx.addInitScript((ms) => {
    const Vraie = Date;
    window.__plus = ms;
    window.Date = class extends Vraie {
      constructor(...a) {
        super(...(a.length ? a : [Vraie.now() + window.__plus]));
      }
      static now() {
        return Vraie.now() + window.__plus;
      }
    };
  }, plus * 86_400_000);
  const p = await ctx.newPage();
  p.on("pageerror", (x) => erreurs.push(String(x)));
  p.on("console", (x) => (x.type() === "error" || /\[matin\]|THREE/.test(x.text())) && !/Failed to load resource|favicon/i.test(x.text()) && erreurs.push(x.text().slice(0, 600)));
  return p;
};
const vue = async (p, nom) => {
  vrai((await p.evaluate(() => document.documentElement.scrollWidth)) <= p.viewportSize().width && !/figurine|exemple/i.test(await p.innerText("body")), `${nom} : rien ne déborde, ni « figurine » ni « exemple »`);
  await p.screenshot({ path: `${D}/matin-${nom}.png` });
};
const joue = (p) => p.waitForSelector("[data-matin][data-etat=joue], [data-matin][data-etat=fini]", { timeout: 40_000 });
const finie = (p) => p.waitForSelector("[data-matin][data-etat=fini]", { timeout: 90_000 });
/** Il y a vraiment quelque chose à l'écran : la capture n'est pas unie. */
const sharp = (await import("sharp")).default;
const vivante = async (p) => (await sharp(await p.screenshot({ clip: { x: 60, y: 200, width: 270, height: 330 } })).stats()).channels.slice(0, 3).some((c) => c.stdev > 18);

// ─── le Démon et l'Ange ont déjà ri dans une conversation : ils bougent ; le normal, jamais filmé : son image ───
const f = await page();
await f.goto(`${BASE}/m`, { waitUntil: "domcontentloaded" });
for (const r of ["demon", "ange"]) await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${ID.LINA}/gestes/${r}-rire.mp4`, { method: "POST", headers: { "content-type": "video/mp4" }, body: await tournerRush(f, r) });
await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/${ID.NOUR}/gestes/bebe-numero.mp4`, { method: "POST", headers: { "content-type": "video/mp4" }, body: await tournerRush(f, "bebe") });
await f.context().close();

// ─── 🤡 elle a un Mini-moi pour rire : c'est lui qui joue, avec son numéro filmé ───
const rire = await page(jours("geant"));
await rire.goto(`${BASE}/m/${NOUR}`, { waitUntil: "domcontentloaded" });
await joue(rire);
vrai((await rire.getAttribute("[data-matin]", "data-qui")) === "bebe+", "le bébé passe devant l'Ange, avec son numéro");
await rire.waitForTimeout(3500);
await vue(rire, "bebe");
await finie(rire);
await rire.context().close();

// ─── les cinq matins, deux téléphones à la fois ───
const unMatin = async (cle) => {
  const p = await page(jours(cle));
  await p.goto(`${BASE}/m/${LINA}`, { waitUntil: "domcontentloaded" });
  await joue(p);
  vrai((await p.getAttribute("[data-matin]", "data-matin")) === cle, `${cle} : la surprise s'ouvre toute seule`);
  await p.waitForTimeout(3500);
  await vue(p, `${cle}-1`);
  const [x, y] = [195, 380];
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + 60, y - 80, { steps: 6 });
  await p.mouse.up();
  await finie(p);
  await p.waitForTimeout(700);
  vrai(await vivante(p), `${cle} : elle se joue jusqu'au bout`);
  await vue(p, `${cle}-2`);
  await p.click("[data-matin-bouton=continuer]");
  await p.waitForSelector("[data-ligne-matin]");
  await p.context().close();
};
for (let i = 0; i < CINQ.length; i += 2) await Promise.all(CINQ.slice(i, i + 2).map(unMatin));

// ─── elle ne revient pas, elle attend en haut de Messages ───
const l = await page(jours("casse"));
await l.goto(`${BASE}/m/${LINA}`, { waitUntil: "domcontentloaded" });
await joue(l);
await l.click("[data-passer-matin]");
await l.waitForSelector(".pm-cote-liste.ici [data-ligne-matin]");
vrai((await l.locator("[data-matin]").count()) === 0 && (await l.locator(".pm-cote-liste.ici .pm-lignes button").first().getAttribute("data-ligne-matin")) !== null, "passée d'un toucher : elle attend en haut de « Messages »");
await vue(l, "messages");
await l.reload({ waitUntil: "networkidle" });
vrai((await l.locator("[data-matin]").count()) === 0, "le même jour, elle ne se rejoue pas toute seule");
await l.evaluate(() => {
  window.__plus += 86_400_000;
  document.dispatchEvent(new Event("visibilitychange"));
});
await joue(l);
vrai((await l.getAttribute("[data-matin]", "data-matin")) === "buee", "l'appli restée ouverte : le lendemain, la suivante");
await l.evaluate(() => void (window.__plus -= 86_400_000));
await l.click("[data-passer-matin]");
const calme = await page(0, { reducedMotion: "reduce" });
await calme.goto(`${BASE}/m/${LINA}`, { waitUntil: "networkidle" });
vrai((await calme.locator("[data-matin]").count()) === 0, "qui a demandé moins de mouvement : jamais toute seule");
await calme.context().close();
const n = await page();
await n.goto(`${BASE}/m/${LINA}#messages`, { waitUntil: "networkidle" });
vrai((await n.locator("[data-matin]").count()) === 0, "depuis une notification : ses messages d'abord");
await n.context().close();

// ─── à Tom, avec un mot ───
await l.click("[data-ligne-matin]");
await finie(l);
await l.click("[data-matin-bouton=envoyer]");
await vue(l, "a-qui");
await l.click(`[data-matin-a="${ID.TOM}"]`);
await l.waitForSelector("[data-matin-joint]");
await l.waitForSelector("[data-micro]");
await vue(l, "chez-tom");
vrai(!(await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.some((m) => m.quoi === "piece"), "au-dessus du champ : rien n'est parti tout seul");
await l.fill("[data-mot]", "Bonne journée mon Tom !");
await l.click("[data-envoyer-mot]");
await l.waitForSelector("[data-piece=matin]");
vrai((await l.locator("[data-matin-joint]").count()) === 0, "elle est partie, avec son mot");
await vue(l, "partie");
const { piece } = (await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.at(-1);
vrai(piece.quoi === "matin" && piece.matin === "casse" && piece.acteurs[0].role === "demon" && piece.acteurs[0].clip && piece.mot === "Bonne journée mon Tom !", "Tom reçoit le Démon de Lina, filmé, et son mot");
const envoi = (plus) => mini(LINA, "piece", { ami: ID.TOM, piece: { quoi: "matin", matin: "geant", roles: ["ange"], mot: "Coucou", ...plus } });
vrai((await envoi({ mot: "" })).statut === 400 && (await envoi({ mot: "connard" })).statut === 400 && (await envoi({ matin: "confettis" })).statut === 409 && (await envoi({ roles: ["showman"] })).statut === 409, "ni sans mot, ni avec un gros mot, ni inventée, ni avec un Mini-moi qu'elle n'a pas");

// ─── à Tom, avec sa vraie voix ───
await l.click(".pm-ret");
await l.click("[data-ligne-matin]");
await finie(l);
await l.click("[data-matin-bouton=envoyer]");
await l.click(`[data-matin-a="${ID.TOM}"]`);
await l.click("[data-micro]");
await l.waitForSelector("[data-voix-depuis='2']");
await l.click("[data-envoyer-mot]");
await l.waitForFunction(() => document.querySelectorAll("[data-piece=matin]").length === 2);
const voix = (await mini(TOM, "fil", { ami: ID.LINA })).fil.messages.at(-1).piece;
vrai(voix.quoi === "matin" && voix.voix?.adresse && voix.voix.duree > 1 && !voix.mot, "puis avec sa vraie voix");

const t = await page(0, { viewport: { width: 360, height: 640 } });
await t.goto(`${BASE}/m/${TOM}#messages`, { waitUntil: "networkidle" });
vrai(/Une surprise/.test(await t.innerText(`[data-fil="${ID.LINA}"]`)), "dans la liste de Tom : « Une surprise »");
await t.click(`[data-fil="${ID.LINA}"]`);
await t.locator("[data-piece=matin]").first().waitFor();
vrai(!/Bonne journée/.test(await t.innerText("[data-conversation]")), "son mot reste caché tant qu'il ne l'a pas ouverte");
await vue(t, "tom-carte");
await t.locator("[data-piece=matin]").first().click();
await t.waitForFunction(() => /Bonne journée mon Tom/.test(document.querySelector("[data-dit]")?.innerText ?? ""), null, { timeout: 60_000 });
await t.waitForTimeout(500);
await vue(t, "tom-ouvre");
await finie(t);
await t.click("[data-passer-matin]");
await t.locator("[data-piece=matin]").nth(1).click();
await finie(t);
await t.click("[data-passer-matin]");
await t.context().close();

// ─── à une amie sans compte : des mots, par un lien ───
await l.click(".pm-ret");
await l.click("[data-ligne-matin]");
await finie(l);
await l.click("[data-matin-bouton=envoyer]");
await l.click("[data-matin-a=nouveau]");
await l.waitForSelector("[data-matin-joint]");
vrai(await l.locator("[data-envoyer-a-un-ami]").isDisabled(), "par un lien non plus, jamais sans mot");
await vue(l, "nouvelle-amie");
await l.click("[data-idee-message='2']");
await l.evaluate(() => {
  navigator.share = (x) => ((window.__part = x), Promise.resolve());
  navigator.canShare = () => true;
});
await l.waitForFunction(() => !document.querySelector("[data-envoyer-a-un-ami]").disabled);
await l.click("[data-envoyer-a-un-ami]");
await l.waitForFunction(() => window.__part);
const part = await l.evaluate(() => `${window.__part.text ?? ""} ${window.__part.url ?? ""}`);
const lettre = /\/m\/mot\/([\w-]+)/.exec(part)?.[1];
vrai(lettre && /surprise/.test(part), "le lien part : « J'ai une surprise pour toi »");
const a = await page(0, { viewport: { width: 360, height: 640 } });
await a.goto(`${BASE}/m/mot/${lettre}`, { waitUntil: "networkidle" });
vrai(/surprise/i.test(await a.innerText("body")) && !/Je pense à toi/.test(await a.innerText("body")), "Emma ouvre le lien : une surprise l'attend, sans compte");
await vue(a, "amie-1");
await a.click("[data-ouvrir-la-surprise]");
await finie(a);
await vue(a, "amie-2");
vrai((await a.locator("[data-matin-bouton=creer]").count()) === 1, "« Avec ma tête »");
await a.click("[data-matin-bouton=repondre]");
await a.waitForSelector("[data-mot]");
await vue(a, "amie-3");
const r = await mini("", "repondre-lettre", { lettre, texte: "Trop beau !", prenom: "Emma", naissance, appareil: "0123456789abcdef-emma" });
vrai(r.cle, "Emma répond");
await l.goto("about:blank");
await l.goto(`${BASE}/m/${LINA}#messages`, { waitUntil: "networkidle" });
await l.click("[data-une-reponse]");
await l.click("[data-lire]");
await l.waitForSelector("[data-reponse=lue]");
vrai((await l.locator("[data-piece=matin]").count()) === 1, "chez Lina, leur conversation commence par la surprise");
const { lettres } = (await mini(LINA, "etat")).carnet;
vrai((await mini(LINA, "piece", { id: lettres.reponses[0].id, piece: { quoi: "matin", matin: "etoiles", roles: ["ange", "demon"], mot: "Encore une" } })).ok, "et Emma peut en recevoir d'autres");

// ─── un seul Mini-moi, aucun ami, rien de filmé ; un ordinateur ───
const j = await page(jours("etoiles"), { viewport: { width: 1280, height: 800 } });
await j.goto(`${BASE}/m/${JADE}`, { waitUntil: "domcontentloaded" });
await finie(j);
await vue(j, "jade-ordinateur");
await j.click("[data-matin-bouton=envoyer]");
await j.waitForSelector("[data-matin-joint]");
vrai(true, "Jade n'a qu'un Mini-moi et aucun ami : elle se joue, et « Envoyer » mène à un premier ami");

vrai((await ia()).length === avant, "aucune IA");
vrai(!erreurs.length, `aucune erreur dans la page (${erreurs.slice(0, 3).join(" | ")})`);
await b.close();
