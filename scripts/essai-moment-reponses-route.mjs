// 📸 « MON MOMENT », LOT M2 : ET TOI, TU AURAIS RÉAGI COMMENT ? (`moment-reponses-serveur.ts` ;
// `GET|POST /api/direct/moment/<id>/reponses` ; la page `/moment/<id>` ; `docs/univers/grands-moments.md`, section 10),
// PAR LES ROUTES — contre le faux Supabase et le faux service de notifications (jamais la vraie base).
//
// Léa a envoyé son moment. Sami, sans compte, le reçoit : il répond d'un toucher et de son prénom ; un cookie de
// visiteur est posé (seize signes, rien d'autre) ; Léa est prévenue (« Sami a réagi à ton moment 😱 »). Il change
// d'avis : une seule réponse, Léa n'est pas prévenue deux fois. Hugo, qui a sa figurine, répond sans écrire son prénom.
// Ce qui est refusé : pas d'émotion, une émotion hors des cinq, pas de prénom, un lien, un prénom trop long, son propre
// moment, un moment effacé ou un brouillon. Soixante réponses au plus ; dix notifications par jour au plus. Jamais une
// clé dans ce que la page reçoit. La page : « Et toi ? » pour Sami, « Ce qu'ils ont répondu » pour Léa.
import { recus, telephone } from "./navigateur/commun.mjs";

const F = "http://127.0.0.1:54321/rest/v1";
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";
const STOCK = `${F.replace("/rest/v1", "")}/storage/v1/object`;
const semer = (t, l) => fetch(`${F}/${t}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
const deposer = (chemin, corps, type) => fetch(`${STOCK}/figurines-clients/${chemin}`, { method: "POST", headers: { "content-type": type }, body: corps });
const json = (chemin, x) => deposer(chemin, JSON.stringify(x), "application/json");
const lire = async (chemin) => {
  const r = await fetch(`${STOCK}/figurines-clients/${chemin}`);
  return r.status === 200 ? r.json().catch(() => null) : null;
};

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

const qui = (n, prenom) => ({ id: `4a4a4a4a-0000-4000-8000-0000004a70${String(n).padStart(2, "0")}`, jeton: `jeton-moment-reponses-route-${String(n).padStart(2, "0")}`, prenom });
const LEA = qui(1, "Léa");
const HUGO = qui(2, "Hugo");
await semer("human_habitants", [LEA, HUGO].map((x) => ({ id: x.id, device_token: x.jeton, prenom: x.prenom, ville_slug: "dax" })));
const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

// (son moment, tel que « Envoyer ta réaction » le range ; un effacé ; un brouillon)
const ID = "b7c8d9e0f1";
const fiche = { id: ID, prenom: "Léa", video: { id: "dQw4w9WgXcQ", titre: "Le but de la soirée" }, t: 42.3, e: "rire", mot: "MDR !!!", le: Date.now(), h: LEA.id };
await json(`moments/${ID}.json`, fiche);
await json("moments/c0c0c0c0c0.json", { ...fiche, id: "c0c0c0c0c0", le: Date.now() - 31 * 86_400_000 });
await json("moments/d0d0d0d0d0.json", { ...fiche, id: "d0d0d0d0d0", brouillon: true });
// (le téléphone de Léa, abonné aux notifications)
const telLea = telephone("lea-moment-reponses");
await json(`notif/abonnes/${LEA.id}.json`, { h: LEA.id, ville: "dax", abonnements: [telLea.abonnement], le: new Date().toISOString() });
const sonneries = async () => (await recus(telLea)).filter((n) => n.tag === `moment-${ID}`);

const ROUTE = (id = ID) => `${BASE}/api/direct/moment/${id}/reponses`;
const entetes = (cookie) => ({ "content-type": "application/json", ...(cookie ? { cookie } : {}) });
const voir = async (cookie, id) => {
  const r = await fetch(ROUTE(id), { headers: entetes(cookie) });
  return { statut: r.status, ...((await r.json().catch(() => ({}))) ?? {}) };
};
const repondre = async (cookie, corps, id) => {
  const r = await fetch(ROUTE(id), { method: "POST", headers: entetes(cookie), body: JSON.stringify(corps) });
  const pose = /clikme_visiteur=([^;]*)/.exec(r.headers.get("set-cookie") ?? "");
  const brut = await r.text();
  let lu = {};
  try {
    lu = JSON.parse(brut) ?? {};
  } catch {
    /* (pas du JSON) */
  }
  return { statut: r.status, entete: r.headers.get("set-cookie") ?? "", visiteur: pose?.[1] ?? null, brut, ...lu };
};
const habitant = (x) => `clikme_habitant=${x.jeton}`;

// ═══ SAMI, SANS COMPTE, OUVRE LE MOMENT ═══
const v0 = await voir(null);
ok(v0.statut === 200 && Array.isArray(v0.reponses) && v0.reponses.length === 0 && v0.total === 0 && v0.auteur === false && v0.habitant === false && v0.mienne === null, `personne n'a encore répondu (${JSON.stringify(v0)})`);
ok((await voir(null, "a9a9a9a9a9")).statut === 404 && (await voir(null, "c0c0c0c0c0")).statut === 404 && (await voir(null, "d0d0d0d0d0")).statut === 404, "un moment inconnu, effacé (plus de trente jours) ou un brouillon : 404");
ok((await repondre(null, { e: "rire", prenom: "Sami" }, "c0c0c0c0c0")).statut === 404, "… on n'y répond pas");

// ═══ CE QUI EST REFUSÉ ═══
const refus = [
  [{ prenom: "Sami" }, 400, "pas d'émotion"],
  [{ e: "feu", prenom: "Sami" }, 400, "une émotion hors des cinq (🔥)"],
  [{ e: "choc" }, 400, "pas de prénom"],
  [{ e: "choc", prenom: "   " }, 400, "un prénom vide"],
  [{ e: "choc", prenom: "sami.com" }, 400, "un lien à la place du prénom"],
  [{ e: "choc", prenom: "Sami du quartier de la gare" }, 400, "un prénom de plus de vingt signes"],
];
for (const [corps, statut, quoi] of refus) {
  const r = await repondre(null, corps);
  ok(r.statut === statut && r.error && !r.visiteur, `${quoi} : ${r.statut} « ${r.error} », et pas de cookie`);
}
ok((await repondre(null, { e: "choc", prenom: "sami.com" })).error?.startsWith("Ce prénom ne passe pas"), "… le motif est dit (« Ce prénom ne passe pas : … »)");

// ═══ SAMI RÉPOND : 😱 ═══
const s1 = await repondre(null, { e: "choc", prenom: "  Sami " });
ok(s1.statut === 200 && s1.mienne === "choc" && s1.total === 1 && s1.reponses?.[0]?.prenom === "Sami" && s1.reponses[0].moi === true && s1.prenom === "Léa", `Sami répond 😱, sans compte : « partie chez ${s1.prenom} » (${s1.statut})`);
ok(/^[a-f0-9]{16}$/.test(s1.visiteur ?? "") && /httponly/i.test(s1.entete) && /samesite=lax/i.test(s1.entete) && /path=\//i.test(s1.entete), `… un cookie de visiteur : seize signes au hasard, httpOnly (${s1.entete.split(";")[0].slice(0, 32)}…)`);
const SAMI = `clikme_visiteur=${s1.visiteur}`;
ok(!s1.brut.includes(s1.visiteur) && !/"k"\s*:/.test(s1.brut) && !s1.brut.includes(LEA.id), "… sa clé ne revient jamais dans ce que la page reçoit (ni celle de Léa)");
await new Promise((r) => setTimeout(r, 600));
const n1 = await sonneries();
ok(n1.length === 1 && n1[0].title === "Sami a réagi à ton moment 😱" && n1[0].url === `/moment/${ID}` && /MDR/.test(n1[0].body ?? ""), `Léa est prévenue : « ${n1[0]?.title} » — « ${n1[0]?.body} » (${n1[0]?.url})`);
const range = await lire(`moments/${ID}-reponses.json`);
ok(range?.reponses?.length === 1 && range.reponses[0].k === `v:${s1.visiteur}` && range.reponses[0].prenom === "Sami" && !("h" in range) && range.notifs?.jour === jour && range.notifs.n === 1, "… rangé à côté du moment (`moments/<id>-reponses.json`, pas de « h » en haut : le balayage des comptes y lit « h »)");

// ═══ IL CHANGE D'AVIS ═══
const s2 = await repondre(SAMI, { e: "rire" });
ok(s2.statut === 200 && s2.mienne === "rire" && s2.total === 1 && s2.reponses?.[0]?.prenom === "Sami" && !s2.visiteur, "il change d'avis (😂), sans retaper son prénom : toujours une seule réponse, « Sami », pas de nouveau cookie");
await new Promise((r) => setTimeout(r, 600));
ok((await sonneries()).length === 1, "… Léa n'est pas prévenue une deuxième fois");
const vS = await voir(SAMI);
ok(vS.mienne === "rire" && vS.reponses?.[0]?.moi === true && vS.habitant === false, "revenu sur la page : sa réponse est là (« Tu as réagi : 😂 »)");

// ═══ HUGO, QUI A SA FIGURINE ═══
const h1 = await repondre(habitant(HUGO), { e: "reflexion" });
ok(h1.statut === 200 && h1.habitant === true && h1.total === 2 && h1.reponses?.[0]?.prenom === "Hugo" && h1.reponses[0].moi === true && !h1.visiteur, "Hugo répond 🤔 sans écrire son prénom (celui de son Mini-moi) ; pas de cookie de visiteur");
await new Promise((r) => setTimeout(r, 600));
ok((await sonneries()).some((n) => n.title === "Hugo a réagi à ton moment 🤔"), "… Léa est prévenue (« Hugo a réagi à ton moment 🤔 »)");
ok((await voir(null)).reponses?.every((x) => !x.moi), "un autre visiteur ne voit aucune réponse comme la sienne");

// ═══ LÉA, SUR SA PROPRE PAGE ═══
const vL = await voir(habitant(LEA));
ok(vL.auteur === true && vL.total === 2 && vL.mienne === null, "Léa voit ce qu'on lui a répondu (auteur)");
const l1 = await repondre(habitant(LEA), { e: "choc" });
ok(l1.statut === 400 && /ton moment/.test(l1.error ?? ""), `… elle ne répond pas à son propre moment (« ${l1.error} »)`);

// ═══ LA PAGE ═══
const pageSami = await (await fetch(`${BASE}/moment/${ID}`, { headers: { cookie: SAMI } })).text();
ok(pageSami.includes("data-et-toi") && /Tu as réagi : 😂/.test(pageSami), "la page arrive complète : Sami y retrouve sa réaction");
const pageNeuve = await (await fetch(`${BASE}/moment/${ID}`)).text();
ok(pageNeuve.includes("Et toi, tu aurais réagi comment ?") && pageNeuve.includes("Crée ton Mini-moi"), "un nouveau visiteur : « Et toi, tu aurais réagi comment ? » et « Crée ton Mini-moi »");
const pageLea = await (await fetch(`${BASE}/moment/${ID}`, { headers: { cookie: habitant(LEA) } })).text();
ok(pageLea.includes("Ce qu’ils ont répondu") && !pageLea.includes("Et toi, tu aurais réagi comment ?"), "Léa : « Ce qu'ils ont répondu », sans « Et toi ? »");

// ═══ LES LIMITES ═══
const actuel = await lire(`moments/${ID}-reponses.json`);
const remplies = Array.from({ length: 58 }, (_, i) => ({ k: `v:${String(i).padStart(16, "0")}`, prenom: `Ami${i}`, e: "coeur", le: Date.now() - 60_000 - i }));
await json(`moments/${ID}-reponses.json`, { ...actuel, reponses: [...actuel.reponses, ...remplies] });
const plein = await repondre(null, { e: "triste", prenom: "Nora" });
ok(plein.statut === 429 && plein.error === "Ce moment a déjà beaucoup de réactions.", `soixante réponses : la soixante et unième est refusée (${plein.statut})`);
ok((await repondre(SAMI, { e: "choc", prenom: "Sami" })).statut === 200, "… celui qui a déjà répondu peut encore changer d'avis");
await json(`moments/${ID}-reponses.json`, { reponses: actuel.reponses, notifs: { jour, n: 10 } });
const avant = (await sonneries()).length;
const nora = await repondre(null, { e: "triste", prenom: "Nora" });
await new Promise((r) => setTimeout(r, 600));
ok(nora.statut === 200 && (await sonneries()).length === avant, "dix notifications aujourd'hui pour ce moment : Nora répond, Léa n'est plus prévenue");

ok(!/exemple/i.test(JSON.stringify([v0, s1, s2, h1, vL, plein, nora]) + pageSami + pageNeuve + pageLea), "jamais le mot « exemple »");
console.log(echecs ? `\n${echecs} échec(s)` : "\nEt toi, tu aurais réagi comment ? : tout est bon ✓");
process.exit(echecs ? 1 : 0);
