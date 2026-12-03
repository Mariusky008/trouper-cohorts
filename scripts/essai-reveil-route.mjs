// ⏰ LE RÉVEIL, PAR LES ROUTES. Audit UX du 28 novembre 2026, `docs/audit-ux.md`, section 13, et
// `.github/workflows/clikme-reveil.yml`. Il tourne contre le faux Supabase, jamais contre la vraie base.
//
// Toutes les quatre minutes, Supabase (et, en secours, GitHub toutes les cinq) appelle sans cookie chaque route du premier
// écran, pour garder leurs fonctions chaudes. Cet essai fait les mêmes appels, lus dans le fichier du travail (une seule liste), et vérifie :
// - qu'aucun ne tombe en erreur (jamais de 5xx) ;
// - qu'aucun ne répond comme à quelqu'un : pas de figurine, pas de maison, pas de proches ;
// - qu'aucun n'écrit rien : la base reste la même ;
// - que tous répondent vite.
//
//   node scripts/faux-supabase.mjs
//   (l'app sur :3821, avec les variables de la CI)
//   node scripts/essai-reveil-route.mjs
import fs from "node:fs";

const F = "http://127.0.0.1:54321";
const BASE = process.env.ESSAI_BASE || "http://localhost:3821";

let echecs = 0;
const ok = (c, m) => {
  if (!c) echecs++;
  console.log(c ? "  ok  " : "ÉCHEC ", m);
};

// (la liste du travail : la boucle `for r in … ; do`)
const travail = fs.readFileSync(new URL("../.github/workflows/clikme-reveil.yml", import.meta.url), "utf8");
const boucle = travail.match(/for r in (.+?); do/)?.[1] ?? "";
const routes = [...boucle.matchAll(/"([^"]+)"|(\S+)/g)].map((x) => x[1] ?? x[2]);
ok(routes.length >= 9 && routes.includes("fil-videos") && routes.includes("fil-videos?autour=1") && !routes.includes("fil-decouvrir") && routes.includes("ma-figurine"), `le travail appelle les routes du premier écran (${routes.length} : ${routes.join(", ")})`);
// (🚦 3 décembre 2026 : le réveil est arrêté — Vercel a mis le site en pause pour trop de calcul ; il ne part plus qu'à la main)
ok(!/^\s*schedule:/m.test(travail) && /workflow_dispatch/.test(travail), "… à la main seulement (plus de passage planifié)");
const arret = fs.readFileSync(new URL("../supabase/migrations/20261203060000_clik_reveil_arrete.sql", import.meta.url), "utf8");
ok(/cron\.unschedule\(jobid\) from cron\.job where jobname = 'clikme-reveil'/.test(arret), "… et Supabase ne l'appelle plus");
ok(!/cookie|Authorization|secrets\./i.test(travail.replace(/^#.*$/gm, "")), "… sans cookie ni secret");

// (⏰ 29 novembre 2026 : GitHub ne tient pas ses « toutes les cinq minutes » — c'est Supabase qui appelle, toutes les quatre
// minutes, `supabase/migrations/20261129160000_clik_reveil.sql` ; le travail GitHub reste en secours, avec la même liste)
const sql = fs.readFileSync(new URL("../supabase/migrations/20261129160000_clik_reveil.sql", import.meta.url), "utf8");
const routesSql = [...(sql.match(/unnest\(array\[([\s\S]+?)\]\)/)?.[1] ?? "").matchAll(/'([^']+)'/g)].map((x) => x[1]);
ok(routesSql.join(" ") === routes.join(" "), `Supabase appelle la même liste (${routesSql.length} routes)`);
ok(/'clikme-reveil',\s*'\*\/4 \* \* \* \*'/.test(sql) && /'clikme-groupes-rappels',\s*'\*\/5 \* \* \* \*'/.test(sql), "… le réveil toutes les quatre minutes, les rappels de Mes groupes toutes les cinq");
const sqlSansCommentaires = sql.replace(/^--.*$/gm, "");
ok(!/cookie/i.test(sqlSansCommentaires) && !/Bearer [A-Za-z0-9_-]{6,}/.test(sqlSansCommentaires) && /vault\.decrypted_secrets/.test(sqlSansCommentaires), "… sans cookie ; le secret des rappels lu dans le coffre de Supabase, jamais écrit");

const etat = async () => (await fetch(`${F}/__etat`)).json();
const avant = await etat();
for (const r of routes) {
  const t0 = Date.now();
  const rep = await fetch(`${BASE}/api/direct/${r}`, { headers: { "user-agent": "clikme-reveil" } });
  const ms = Date.now() - t0;
  const corps = await rep.json().catch(() => ({}));
  ok(rep.status < 500, `/api/direct/${r} : ${rep.status}, en ${ms} ms`);
  // (sans cookie : personne — ni sa figurine, ni sa maison, ni ses proches, ni son fil ; 👀 S4, 2 décembre 2026 : le fil
  // d'un visiteur, les vidéos du jour seules, n'est celui de personne)
  const filDeQuelquun = corps?.fil && !(corps.fil.visiteur === true && corps.fil.moi?.figurine === null);
  const quelquun = Boolean(corps?.etat?.compte || corps?.maison || corps?.proches?.length || filDeQuelquun || corps?.groupes?.length || corps?.etat?.prenom);
  ok(!quelquun, "… et ne répond pour personne");
  ok(ms < 5000, "… vite (moins de 5 s, même au premier appel)");
}
const apres = await etat();
ok(JSON.stringify(apres) === JSON.stringify(avant), "aucun appel n'a rien écrit dans la base");

console.log(echecs ? `\n${echecs} échec(s).` : "\nLe réveil : tout est bon.");
process.exit(echecs ? 1 : 0);
