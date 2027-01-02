// 🌙 LE PETIT CLIKME : « 3 MINUTES AVEC QUELQU'UN » (`docs/univers/trois-minutes.md`), contre le faux Supabase (0 $).
//
// 1. Fermé au public : rien sans l'essai, rien avant 18 ans. 2. À l'écran, deux téléphones : la place sur le muret, l'inconnu qui arrive, un
// blanc et la même question des deux côtés, deux « oui » qui mènent à leur conversation ; puis un « non », un départ, un signalement.
// 3. Ouvert à tous, sur deux autres apps : une où il est 21 h (chacun une seule rencontre, jamais deux fois la même personne), une où il
// est 20 h 57 (le rappel).
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { lancerSecondeApp } from "../seconde-app.mjs";
import { BASE, D, lancer } from "./commun.mjs";
import { FAUX, ia, mini, poser, poserCarnet, vrai } from "./mini-commun.mjs";

const sharp = (await import("sharp")).default;
const le = new Date(Date.now() - 60_000).toISOString();
const ne = (ans) => `${new Date().getFullYear() - ans}-01`;
const unique = randomBytes(4).toString("hex");
const visage = (f) => sharp(`public/essai-live/${f}.jpg`).resize({ width: 480 }).webp().toBuffer();
const [elodie, kilian] = await Promise.all([visage("elodie-ange"), visage("kilian-demon")]);
let n = 0;
/** Quelqu'un : son jeton, son id. */
const quelquun = async (prenom, plus = {}, image = kilian, role = "normal") => {
  const k = String(++n).padStart(2, "0");
  const x = { prenom, jeton: `essai-trois-minutes-0${k}-${unique}`, id: `${k}bb${unique}` };
  await poserCarnet(x.jeton, { id: x.id, prenom, ville: "Dax", role, roles: { [role]: { le, par: "achat" } }, pretes: [role], amis: [], ...plus }, { [role]: image });
  return x;
};
const trois = (x, faire, plus = {}) => mini(x.jeton, "trois", { faire, ...plus });
const avant = (await ia()).length;

// ─── fermé au public ───
const [lina, tom, max] = [await quelquun("Lina", { naissance: ne(25) }, elodie), await quelquun("Tom"), await quelquun("Max", { naissance: ne(16) })];
vrai((await mini(lina.jeton, "etat")).carnet.trois === null && (await trois(lina, "chercher")).statut === 403, "fermé au public : pas de place sur le muret, et le serveur refuse");
vrai((await trois(max, "essayer")).carnet.trois === null && (await trois(max, "chercher")).statut === 403 && (await trois(max, "garder")).statut === 403, "à 16 ans, même avec l'essai : rien");
vrai((await trois(tom, "essayer")).carnet.trois.age === true && (await trois(tom, "chercher")).statut === 403, "sans date de naissance : on la demande d'abord");

// ─── deux téléphones ───
// (un micro qui n'entend rien : c'est le blanc ; la bouche qui suit la voix est essayée par `mini-live.mjs`)
const silence = path.join(os.tmpdir(), `silence-${unique}.wav`);
const wav = Buffer.alloc(44 + 96_000);
wav.write("RIFF", 0);
wav.writeUInt32LE(36 + 96_000, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(48_000, 24);
wav.writeUInt32LE(96_000, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(96_000, 40);
fs.writeFileSync(silence, wav);
const b = await lancer({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-audio-capture=${silence}`, "--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const erreurs = [];
// (un seul contexte : sur cet ordinateur, leurs deux pages se font signe sans passer par internet)
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, permissions: ["microphone"], reducedMotion: "reduce" });
const telephone = async (x) => {
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(String(e)));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource|favicon|INFO: Created TensorFlow/i.test(m.text()) && erreurs.push(m.text()));
  p.setDefaultTimeout(20_000);
  await p.goto(`${BASE}/m/${x.jeton}?minutes=1`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("[data-place-du-soir=heure]");
  return p;
};
const pl = await telephone(lina);
const pt = await telephone(tom);
await pt.screenshot({ path: `${D}/mini-trois-muret.png` });
await pt.click("[data-place-du-soir]");
await pt.selectOption("[data-naissance-mois]", "01");
await pt.selectOption("[data-naissance-annee]", String(new Date().getFullYear() - 27));
await pt.click("[data-trois=age]");
await pt.waitForSelector("[data-trois=asseoir]");
await pt.screenshot({ path: `${D}/mini-trois-feuille.png` });
vrai(true, "Tom dit son âge, une fois ; il peut s'asseoir");
const sAsseoir = async (p) => {
  if (!(await p.locator("[data-trois=asseoir]").count())) await p.click("[data-place-du-soir]");
  await p.click("[data-trois=asseoir]");
};
const phase = (q, ...ps) => Promise.all(ps.map((p) => p.waitForSelector(`[data-rencontre=${q}]`, { timeout: 40_000 })));
/** Les trois minutes passent : l'horloge de la page avance. */
const avancer = (p, s) => p.evaluate((ms) => { const d = Date.now.bind(Date); Date.now = () => d() + ms; }, s * 1000);
await sAsseoir(pt);
await phase("attend", pt);
await pt.waitForTimeout(1500);
await pt.screenshot({ path: `${D}/mini-trois-seul.png` });
await sAsseoir(pl);
await pl.waitForSelector("[data-rencontre=arrive]");
await pl.waitForSelector("[data-assis=ombre]");
vrai(!/Tom/.test(await pl.locator("[data-rencontre]").innerText()), "quelqu'un arrive : une ombre, sans son prénom");
await pl.waitForTimeout(400);
await pl.screenshot({ path: `${D}/mini-trois-ombre.png` });
await phase("parle", pl, pt);
vrai((await pl.textContent("[data-prenom]")) === "Tom" && (await pt.textContent("[data-prenom]")) === "Lina", "ils s'éclairent : chacun voit le prénom de l'autre");
await Promise.all([pl, pt].map((p) => p.waitForFunction(() => document.querySelectorAll(".tm-gens[data-traits=la] canvas").length === 2, null, { timeout: 45_000 })));
await pl.screenshot({ path: `${D}/mini-trois-parle.png` });
await pt.waitForSelector("[data-blanc]");
vrai(true, "un blanc : son Ange et son Démon arrivent");
await pt.screenshot({ path: `${D}/mini-trois-blanc.png` });
await pt.click("[data-question-de=demon]");
await Promise.all([pl, pt].map((p) => p.waitForSelector("[data-question-dite]")));
vrai((await pl.textContent("[data-question-dite]")) === (await pt.textContent("[data-question-dite]")), "la même question sur les deux téléphones");
await pl.screenshot({ path: `${D}/mini-trois-question.png` });
await Promise.all([pl, pt].map((p) => avancer(p, 150)));
await pl.waitForFunction(() => Number(document.querySelector("[data-reste]")?.dataset.reste) <= 25);
await pl.screenshot({ path: `${D}/mini-trois-fin.png` });
await Promise.all([pl, pt].map((p) => avancer(p, 25)));
await phase("vote", pl, pt);
await pl.screenshot({ path: `${D}/mini-trois-vote.png` });
vrai(true, "trois minutes : la voix est coupée, la question arrive aux deux");
await pl.click("[data-trois=oui]");
await phase("choisit", pl);
vrai(!/oui|non/i.test((await pt.locator("[data-rencontre] .tm-bas p").innerText()).replace("ne voit pas ta réponse", "")), "Tom ne voit pas ce qu'elle a répondu");
await pt.click("[data-trois=oui]");
await Promise.all([pl, pt].map((p) => p.getByText("Vous vous êtes rencontrés à 21 h").waitFor({ timeout: 30_000 })));
await pl.screenshot({ path: `${D}/mini-trois-amis.png` });
const ca = (await mini(lina.jeton, "etat")).carnet.amis;
vrai(ca.length === 1 && ca[0].id === tom.id && (await mini(tom.jeton, "etat")).carnet.amis[0].id === lina.id && (await mini(lina.jeton, "fil", { ami: tom.id })).fil.messages.filter((m) => m.quoi === "ami").length === 1, "deux oui : amis des deux côtés, leur conversation s'ouvre, une seule annonce");

// un « non » (d'autres gens, pour que rien ne les ait déjà rendus amis)
const [ana, leo] = [await quelquun("Ana", { naissance: ne(30), essaiTrois: true }, elodie), await quelquun("Léo", { naissance: ne(31), essaiTrois: true })];
await Promise.all([pl.close(), pt.close()]);
const pa = await telephone(ana);
const po = await telephone(leo);
await Promise.all([sAsseoir(pa), sAsseoir(po)]);
await phase("parle", pa, po);
await Promise.all([pa, po].map((p) => avancer(p, 176)));
await phase("vote", pa, po);
await pa.click("[data-trois=oui]");
await po.click("[data-trois=non]");
await phase("non", pa, po);
await pa.waitForTimeout(300);
await pa.screenshot({ path: `${D}/mini-trois-non.png` });
vrai(!(await mini(ana.jeton, "etat")).carnet.amis.length, "un seul « non » : le même écran pour les deux, et pas d'amis");
await Promise.all([pa, po].map((p) => p.click("[data-trois=retour]")));
// il part au milieu
await Promise.all([sAsseoir(pa), sAsseoir(po)]);
await phase("parle", pa, po);
await po.click("[data-trois=partir]");
await phase("moi-parti", po);
await phase("parti", pa);
await pa.screenshot({ path: `${D}/mini-trois-parti.png` });
vrai(!/Léo/.test(await pa.locator(".tm-bas").innerText()), "il part : elle voit seulement que c'est fini");
await Promise.all([pa, po].map((p) => p.click("[data-trois=retour]")));
// elle signale
await Promise.all([sAsseoir(pa), sAsseoir(po)]);
await phase("parle", pa, po);
await pa.click("[data-trois=signaler]");
await phase("raisons", pa);
await pa.screenshot({ path: `${D}/mini-trois-raisons.png` });
await phase("parti", po);
await pa.click('[data-raison="Cette personne a l’air mineure"]');
await phase("signale", pa);
vrai((await mini(leo.jeton, "etat")).carnet.trois === null && (await trois(leo, "chercher")).statut === 403 && (await mini(ana.jeton, "etat")).carnet.trois, "signalé comme mineur : sa place disparaît tout de suite, pas celle d'Ana");
vrai((await ia()).length === avant, "tout cela n'a rien coûté");
vrai(!erreurs.length, `aucune erreur à l'écran ${erreurs.slice(0, 3).join(" | ")}`);
await b.close();
fs.rmSync(silence, { force: true });

// ─── ouvert à tous : 21 h, et 20 h 57 ───
const aParis = (ms) => new Date(Date.now() + ms).toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" });
const [{ base: a21h, arreter: un }, { base: avant21h, arreter: deux }] = await Promise.all([lancerSecondeApp({ port: 3824, env: { CLIKME_TROIS_ESSAI: aParis(-60_000) } }), lancerSecondeApp({ port: 3825, env: { CLIKME_TROIS_ESSAI: aParis(4 * 60_000) } })]);
const vers = (base) => async (x, action, plus = {}) => {
  const r = await fetch(`${base}/api/mini`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton: x.jeton, action, ...plus }) });
  return { statut: r.status, ...(await r.json().catch(() => ({}))) };
};
const a21 = vers(a21h);
const a2057 = vers(avant21h);
const cherche = (x, plus = {}) => a21(x, "trois", { faire: "chercher", ...plus }).then((r) => r.recherche ?? r);
// (ils arrivent tous ensemble, à des serveurs différents : personne ne doit être assis avec deux personnes)
const foule = await Promise.all(Array.from({ length: 6 }, (_, k) => quelquun(`P${k}`, { naissance: ne(20 + k) })));
let vus = [];
for (let k = 0; k < 12; k++) {
  vus = await Promise.all(foule.map((x) => cherche(x)));
  if (vus.every((x) => x.etat === "trouve")) break;
}
const paires = Map.groupBy(vus, (x) => x.rencontre);
vrai(vus.every((x) => x.etat === "trouve" && /^[\w-]{24}$/.test(x.code)) && paires.size === 3 && [...paires.values()].every((x) => x.length === 2 && x[0].code === x[1].code && x[0].prenom !== x[1].prenom), "six personnes à 21 h pile : trois rencontres, chacun dans une seule");
const [p0] = foule;
const r0 = vus[0].rencontre;
const k1 = vus.findIndex((x, k) => k && x.rencontre === r0);
const etranger = foule.find((_, k) => vus[k].rencontre !== r0);
vrai((await a21(etranger, "trois", { faire: "repondre", rencontre: r0, oui: true })).statut === 404, "personne d'autre ne répond à leur place");
await a21(p0, "trois", { faire: "repondre", rencontre: r0, oui: false });
const v = await a21(foule[k1], "trois", { faire: "repondre", rencontre: r0, oui: true });
const encore = await a21(p0, "trois", { faire: "repondre", rencontre: r0, oui: true });
vrai(v.verdict.etat === "non" && encore.verdict.etat === "non", "un « non » ne se change plus en « oui »");
const apres = (await a21(p0, "etat")).carnet.trois;
vrai((await cherche(p0)).etat === "fini" && apres.debut - Date.now() > 20 * 3_600_000, "une seule rencontre par soir : sa place est pour demain");
// déjà rencontrés : jamais deux fois ; et seul, il passe en premier demain
const [d1, d2] = [await quelquun("Dora", { naissance: ne(40) }), await quelquun("Dan", { naissance: ne(41) })];
await poser(`_trois/gens/${d1.id}.json`, { vus: [d2.id] });
for (let k = 0; k < 3; k++) vus = await Promise.all([cherche(d1), cherche(d2)]);
vrai(vus.every((x) => x.etat === "attend"), "deux personnes qui se sont déjà rencontrées ne se retrouvent jamais");
await a21(d1, "trois", { faire: "partir", personne: true });
const gens = await (await fetch(`${FAUX}/storage/v1/object/figurines-clients/mini/_trois/gens/${d1.id}.json`, { headers: { authorization: "Bearer faux" } })).json();
vrai(gens.devant > gens.faite, "personne n'était libre : demain, elle passe en premier");
// le rappel
const g = await quelquun("Gus", { naissance: ne(33) });
vrai((await a2057(g, "trois", { faire: "garder" })).carnet.trois.gardee && (await a2057(g, "trois", { faire: "chercher" })).recherche.etat === "attend", "à 20 h 57 : sa place est gardée, et rien ne commence");
const rappel = async () => (await fetch(`${avant21h}/api/cron/groupes-rappels`, { headers: { authorization: `Bearer ${process.env.CRON_SECRET ?? ""}` } })).json();
vrai((await rappel()).trois === 1 && (await rappel()).trois === 0, "le rappel part une fois, pas deux");
vrai(!(await a2057(g, "trois", { faire: "rendre" })).carnet.trois.gardee, "et il rend sa place");
un();
deux();
