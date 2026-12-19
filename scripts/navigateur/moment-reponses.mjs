// 📸 « MON MOMENT », LOTS M1 ET M2, DANS UN VRAI NAVIGATEUR (un iPhone) : la page d'un moment envoyé
// (`app/moment/[id]` : `rejouer.tsx`, `et-toi.tsx` ; `docs/univers/grands-moments.md`, section 10). YouTube est simulé
// (le temps de la vidéo avance pour de vrai, la pause est notée), contre le faux Supabase.
//
// Sami, sans compte, reçoit le moment de Léa : « ▶ Revoir le moment » repart quatre secondes avant ; à sa seconde, la
// figurine de Léa prend la scène ; quatre secondes après, la vidéo s'arrête, « ↻ Revoir » paraît et « Et toi ? »
// s'allume. Il choisit 😱, oublie son prénom (on le lui dit), l'écrit, envoie : « Ta réaction est partie chez Léa ✓ »,
// sa réaction à côté de celle de Léa, « Crée ta figurine ». Revenu : sa réaction est là ; il change d'avis sans retaper
// son prénom. Léa, sur sa page : « Ce qu'ils ont répondu ».
import { createRequire } from "node:module";
import { BASE, D, F, lancer } from "./commun.mjs";

const sharp = createRequire(import.meta.url)("sharp");
const STOCK = `${F.replace("/rest/v1", "")}/storage/v1/object`;
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const LEA = { id: "4a4a4a4a-0000-4000-8000-0000004a7101", jeton: "jeton-moment-reponses-nav-01", prenom: "Léa" };
await semer("human_habitants", [{ id: LEA.id, device_token: LEA.jeton, prenom: LEA.prenom, ville_slug: "dax" }]);
const ID = "e1e2e3e4e5";
const T = 30;
await json(`moments/${ID}.json`, { id: ID, prenom: "Léa", video: { id: "dQw4w9WgXcQ", titre: "Le but de la soirée" }, t: T, e: "rire", mot: "MDR !!!", le: Date.now(), h: LEA.id });
const figurine = await sharp({ create: { width: 400, height: 600, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="500"><rect y="200" width="300" height="300" rx="45" fill="#7a3e2a"/><circle cx="150" cy="130" r="110" fill="#f0c8a0"/></svg>`), left: 50, top: 80 }])
  .png()
  .toBuffer();
await deposer(`moments/${ID}-figurine.png`, figurine, "image/png");
const vignette = await sharp({ create: { width: 480, height: 360, channels: 3, background: "#c84" } }).jpeg().toBuffer();

// (le faux lecteur : le temps avance depuis `start` une fois lancé ; la pause et chaque lecteur sont notés)
const FAUX_YT = `
window.__lecteurs = [];
window.YT = { Player: function (el, o) {
  var d = document.createElement("div");
  d.setAttribute("data-faux-yt", o.videoId);
  d.style.cssText = "width:100%;height:100%;background:#123";
  el.replaceWith(d);
  var debut = Number(o.playerVars && o.playerVars.start) || 0, parti = 0, arrete = null;
  var self = {
    getCurrentTime: function () { return arrete !== null ? arrete : parti ? debut + (Date.now() - parti) / 1000 : 0; },
    playVideo: function () { if (!parti) parti = Date.now(); arrete = null; },
    pauseVideo: function () { arrete = self.getCurrentTime(); window.__pause = arrete; },
    unMute: function () {},
    destroy: function () { d.remove(); self.detruit = true; }
  };
  window.__lecteurs.push({ debut: debut, self: self });
  setTimeout(function () { o.events.onReady({ target: self }); }, 60);
  return self;
} };
setTimeout(function () { window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady(); }, 10);
`;

const b = await lancer();
const { devices } = createRequire(import.meta.url)("playwright");
const ctx = await b.newContext({ ...devices["iPhone 13"] });
await ctx.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
await ctx.route("https://i.ytimg.com/**", (r) => r.fulfill({ status: 200, contentType: "image/jpeg", body: vignette }));
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (e) => erreurs.push(String(e)));
const texte = async (l) => ((await l.first().textContent().catch(() => "")) ?? "").replace(/\s+/g, " ").trim();
const deborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);

// ═══ SAMI OUVRE LE MOMENT ═══
await p.goto(`${BASE}/moment/${ID}`, { waitUntil: "networkidle" });
ok(/Et toi, tu aurais réagi comment/.test(await texte(p.locator("[data-et-toi=\"choisir\"] h2"))), "« Et toi, tu aurais réagi comment ? » sous le moment");
const choix = await p.locator("[data-choix]").evaluateAll((l) => l.map((x) => ({ c: x.getAttribute("data-choix"), y: Math.round(x.getBoundingClientRect().top), h: Math.round(x.getBoundingClientRect().height) })));
ok(choix.map((x) => x.c).join(",") === "rire,choc,reflexion,coeur,triste" && new Set(choix.map((x) => x.y)).size === 1 && choix.every((x) => x.h >= 44), `cinq réactions sur une ligne, assez grandes pour le pouce (${choix.map((x) => `${x.c}:${x.h}px`).join(" ")})`);
ok((await p.locator("[data-prenom]").isVisible()) && (await p.locator("[data-envoyer]").isDisabled()), "son prénom à écrire ; « Envoyer » attend une réaction");
ok(!(await deborde(p)), "rien ne déborde");
await p.screenshot({ path: `${D}/moment-reponses-1-arrivee.png`, fullPage: true });

// ═══ M1 : QUATRE SECONDES AVANT, SA SECONDE, QUATRE SECONDES APRÈS ═══
for (let i = 0; i < 20 && (await p.locator("[data-rejouer=\"attente\"]").count()) === 1; i++) {
  await p.locator("[data-revoir]").click().catch(() => {});
  await p.waitForTimeout(500);
}
await p.waitForFunction(() => (window.__lecteurs ?? []).length > 0, null, { timeout: 15000 });
ok((await p.evaluate(() => window.__lecteurs[0].debut)) === T - 4, `« ▶ Revoir le moment » : la vidéo repart quatre secondes avant (${await p.evaluate(() => window.__lecteurs[0].debut)} s, sa seconde : ${T} s)`);
const t0 = Date.now();
await p.locator("[data-grand-moment]").waitFor({ timeout: 10000 });
const msMoment = Date.now() - t0;
ok(msMoment > 2500 && msMoment < 6000, `… à sa seconde, le Mini-moi de Léa prend la scène (${msMoment} ms après)`);
await p.locator("[data-rejouer=\"fini\"]").waitFor({ timeout: 10000 });
const pause = await p.evaluate(() => window.__pause);
ok(typeof pause === "number" && pause >= T + 3.6 && pause <= T + 5, `quatre secondes après, la vidéo s'arrête (à ${pause?.toFixed?.(1)} s)`);
ok(await p.locator("[data-revoir-encore]").isVisible(), "… « ↻ Revoir » paraît sur la vidéo");
ok((await p.locator(".et.allume").count()) === 1, "… et « Et toi ? » s'allume");
ok(/Léa a réagi à 0:30/.test(await texte(p.locator(".rm-legende"))), `… « ${await texte(p.locator(".rm-legende"))} »`);
await p.screenshot({ path: `${D}/moment-reponses-2-fini.png`, fullPage: true });
await p.locator("[data-revoir-encore]").click();
await p.waitForFunction(() => (window.__lecteurs ?? []).length === 2, null, { timeout: 15000 });
ok((await p.evaluate(() => window.__lecteurs[0].self.detruit === true && window.__lecteurs[1].debut)) === T - 4, "« ↻ Revoir » : un nouveau lecteur repart quatre secondes avant (l'ancien s'en va)");
await p.locator("[data-grand-moment]").waitFor({ timeout: 10000 });
ok(true, "… et le moment se rejoue");

// ═══ M2 : SAMI RÉPOND ═══
await p.locator("[data-choix=\"choc\"]").click();
ok((await p.locator("[data-choix=\"choc\"]").getAttribute("aria-checked")) === "true" && /😱/.test(await texte(p.locator("[data-envoyer]"))), `😱 choisi : « ${await texte(p.locator("[data-envoyer]"))} »`);
await p.locator("[data-envoyer]").click();
ok(/Écris ton prénom/.test(await texte(p.locator("[data-erreur-reponse]"))), `sans prénom : « ${await texte(p.locator("[data-erreur-reponse]"))} »`);
await p.locator("[data-prenom]").fill("Sami");
await p.locator("[data-envoyer]").click();
await p.locator("[data-et-toi=\"envoye\"]").waitFor({ timeout: 10000 });
ok((await texte(p.locator("[data-partie]"))) === "Ta réaction est partie chez Léa ✓", `« ${await texte(p.locator("[data-partie]"))} »`);
const duo = await p.locator("[data-duo] span").allTextContents();
ok(duo.length === 2 && /😂\s*Léa/.test(duo[0]) && /😱\s*Toi/.test(duo[1]), `sa réaction à côté de celle de Léa (${duo.map((x) => x.trim()).join(" · ")})`);
const cta = p.locator("[data-reagis]");
ok(/Crée ton Mini-moi : la prochaine fois, c’est ta tête qui réagit/.test(await texte(cta)) && (await cta.getAttribute("class"))?.includes("plein") && (await cta.getAttribute("href")) === "/collection", "« ✨ Crée ton Mini-moi : la prochaine fois, c'est ta tête qui réagit » (en rose, vers l'appli)");
ok(!(await deborde(p)), "rien ne déborde");
await p.screenshot({ path: `${D}/moment-reponses-3-envoye.png`, fullPage: true });

// ═══ REVENU : SA RÉACTION EST LÀ ; IL CHANGE D'AVIS ═══
await p.reload({ waitUntil: "networkidle" });
ok(/Tu as réagi : 😱 Le choc/.test(await texte(p.locator(".et-ok"))), `revenu : « ${await texte(p.locator(".et-ok"))} »`);
await p.locator("[data-changer]").click();
ok((await p.locator("[data-choix=\"choc\"]").getAttribute("aria-checked")) === "true" && (await p.locator("[data-prenom]").inputValue()) === "Sami", "« Changer ma réaction » : 😱 déjà choisi, son prénom déjà écrit");
await p.locator("[data-choix=\"reflexion\"]").click();
await p.locator("[data-envoyer]").click();
await p.locator("[data-et-toi=\"envoye\"]").waitFor({ timeout: 10000 });
ok(/🤔\s*Toi/.test((await p.locator("[data-duo] span").allTextContents())[1] ?? ""), "… 🤔 : sa nouvelle réaction");

// ═══ LÉA, SUR SA PAGE ═══
const ctxL = await b.newContext({ ...devices["iPhone 13"] });
await ctxL.addCookies([{ name: "clikme_habitant", value: LEA.jeton, url: BASE }]);
await ctxL.route("https://www.youtube.com/iframe_api", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAUX_YT }));
const pl = await ctxL.newPage();
pl.on("pageerror", (e) => erreurs.push(String(e)));
await pl.goto(`${BASE}/moment/${ID}`, { waitUntil: "networkidle" });
ok((await pl.locator("[data-et-toi=\"auteur\"]").count()) === 1 && (await pl.locator("[data-choix]").count()) === 0, "Léa, sur sa page : pas de « Et toi ? »");
ok(/Ce qu’ils ont répondu/.test(await texte(pl.locator(".et-autres h3"))) && /🤔\s*Sami/.test(await texte(pl.locator(".et-liste li"))) && (await texte(pl.locator("[data-comptes]"))) === "🤔 1", `« Ce qu'ils ont répondu » : ${await texte(pl.locator(".et-liste li"))} (${await texte(pl.locator("[data-comptes]"))})`);
await pl.screenshot({ path: `${D}/moment-reponses-4-lea.png`, fullPage: true });

const sansYT = erreurs.filter((e) => !/youtube|ytimg/i.test(e));
ok(!sansYT.length, `aucune erreur${sansYT.length ? ` : ${sansYT.slice(0, 3).join(" | ")}` : ""}`);
ok(!/exemple/i.test((await p.content()) + (await pl.content())), "jamais le mot « exemple »");
await b.close();
console.log(echecs ? `\n${echecs} ÉCHEC(S)` : "\nMon moment, M1 et M2 : tout est bon.");
process.exit(echecs ? 1 : 0);
