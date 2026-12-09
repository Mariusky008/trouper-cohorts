/**
 * ⭐ LES CHAÎNES DE LA SEMAINE, CÔTÉ SERVEUR (`chaines-semaine.ts` ; `docs/univers/suite.md`, section 4.4).
 *
 * Rien ne tourne en boucle (Vercel Hobby) : le classement est calculé à la lecture, au plus une fois par heure et par
 * maison, et gardé dans le seau.
 *
 * LE SEAU :
 * - `decouvrir/chaines-semaine/<jour>/<maison>/<q>.json` = { h, prenom, videos: { <id>: { le, c, t } } } — écrite quand
 *   quelqu'un met un ❤️ ou un 👏 dans le fil (seulement si « Ma figurine peut réapparaître dans les salons » est allumé,
 *   comme ce qu'il a aimé aujourd'hui) ; `c` : le nom de la chaîne, `t` : le titre ;
 * - `decouvrir/chaines-semaine/classement/<maison>.json` = { le, chaines } : le classement, avec les têtes.
 *
 * Pour les jours d'avant (aucune fiche ce jour-là), le classement relit ce qui existait déjà : ce que chacun a aimé ce
 * jour-là (`fil-aime`), ses réactions gardées (`salons-vus`) et la sélection du jour (la chaîne de chaque vidéo).
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { jourAvant, jourParis } from "@/lib/jour-paris";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { listerLeSeau, maisonDeMoi, reapparaitDansLesSalons } from "./salons-ouverts-serveur";
import type { MaisonSalons } from "./salons-ouverts";
import { figurineDesSalles } from "./ma-maison-serveur";
import { mesChaines } from "./chaines-serveur";
import { lireSelection } from "./selection-serveur";
import { THEMES_DECOUVRIR } from "./decouvrir";
import { dossierAimees, type FicheAimees } from "./fil-aimees-serveur";
import { garde, oublier, souvenu } from "./memoire-courte";
import { CHAINES_SEMAINE, classerLesChaines, cleDeChaine, reactionQuiCompte, type AimeDeLaSemaine, type ChaineClassee, type ChainesDeLaSemaine, type TeteDeLaSemaine } from "./chaines-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
type FicheSemaine = { h?: string; prenom?: string; videos?: Record<string, { le?: number; c?: string; t?: string }> };
type Tetes = { tetes: TeteDeLaSemaine[]; autres: boolean };
type ChaineGardee = ChaineClassee & Tetes & { meilleureTetes: Tetes };
type Classement = { le?: number; chaines?: ChaineGardee[] };

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const ID_VIDEO = /^[A-Za-z0-9_-]{11}$/;
const CLE_Q = /^[A-Za-z0-9_-]{4,16}$/;
const dossierDuJour = (jour: string, m: MaisonSalons) => `decouvrir/chaines-semaine/${jour}/${m}`;
const cheminFiche = (jour: string, m: MaisonSalons, q: string) => `${dossierDuJour(jour, m)}/${q}.json`;
const cheminClassement = (m: MaisonSalons) => `decouvrir/chaines-semaine/classement/${m}.json`;
/** (une fiche ne garde pas plus de vidéos que ça par jour) */
const VIDEOS_MAX = 80;
/** (les jours d'avant : pas plus de lectures que ça) */
const LECTURES_D_AVANT = 300;

/** ❤️ ou 👏 dans le fil : la fiche du jour garde la vidéo et sa chaîne (l'appelant a vérifié « réapparaître »). */
export async function noterPourLesChaines(supabase: Supabase, m: MaisonSalons, moi: { q: string; h: string; prenom: string }, video: { id: string; titre: string; chaine: string }, cle: string, maintenant = Date.now()): Promise<void> {
  if (!reactionQuiCompte(cle) || !ID_VIDEO.test(video.id) || !cleDeChaine(s(video.chaine))) return;
  const chemin = cheminFiche(jourParis(new Date(maintenant)), m, moi.q);
  const f = await lireJson<FicheSemaine>(supabase, chemin).catch(() => ({}) as FicheSemaine);
  const videos = { ...(f.videos && typeof f.videos === "object" ? f.videos : {}), [video.id]: { le: maintenant, c: s(video.chaine).slice(0, 100), t: s(video.titre).slice(0, 200) } };
  const gardees = Object.entries(videos)
    .sort((a, b) => Number(b[1]?.le) - Number(a[1]?.le))
    .slice(0, VIDEOS_MAX);
  await ecrireJson(supabase, chemin, { h: moi.h, prenom: s(moi.prenom) || "Quelqu’un", videos: Object.fromEntries(gardees) });
}

type Qui = Map<string, { h: string; prenom: string }>;

/** Les fiches d'un jour : ses ❤️ et ses 👏, et qui est qui. */
async function aimesDuJour(supabase: Supabase, m: MaisonSalons, jour: string, qui: Qui): Promise<AimeDeLaSemaine[] | null> {
  const noms = await listerLeSeau(supabase, dossierDuJour(jour, m), { limite: 1000 }).catch(() => []);
  if (!noms.length) return null;
  const fiches = await Promise.all(
    noms
      .map((e) => e.nom.replace(/\.json$/, ""))
      .filter((q) => CLE_Q.test(q))
      .map(async (q) => ({ q, f: await lireJson<FicheSemaine>(supabase, cheminFiche(jour, m, q)).catch(() => ({}) as FicheSemaine) })),
  );
  const out: AimeDeLaSemaine[] = [];
  for (const { q, f } of fiches) {
    if (!s(f.h) || !f.videos || typeof f.videos !== "object") continue;
    qui.set(q, { h: s(f.h), prenom: s(f.prenom) || "Quelqu’un" });
    for (const [video, x] of Object.entries(f.videos)) out.push({ q, video, chaine: s(x?.c), titre: s(x?.t), le: Number(x?.le) || 0 });
  }
  return out;
}

/** Un jour d'avant les fiches : ce que chacun a aimé ce jour-là, relu dans ses réactions gardées. */
async function aimesDAvant(supabase: Supabase, m: MaisonSalons, jour: string, qui: Qui, budget: { n: number }): Promise<AimeDeLaSemaine[]> {
  if (budget.n <= 0) return [];
  const noms = await listerLeSeau(supabase, dossierAimees(jour, m), { limite: 300 }).catch(() => []);
  if (!noms.length) return [];
  // (la chaîne de chaque vidéo : la sélection de ce jour-là et de la veille)
  const chaines = new Map<string, { chaine: string; titre: string }>();
  const themes = THEMES_DECOUVRIR.filter((t) => !(m === "jeunes" && t.adultes));
  await Promise.all(
    [jour, jourAvant(jour, 1)].flatMap((j) =>
      themes.map(async (t) => {
        const sel = await lireSelection(supabase, j, t.id, m === "jeunes").catch(() => null);
        for (const v of sel?.videos ?? []) if (!chaines.has(v.id) && s(v.chaine)) chaines.set(v.id, { chaine: s(v.chaine), titre: s(v.titre) });
      }),
    ),
  );
  const out: AimeDeLaSemaine[] = [];
  const fiches = await Promise.all(
    noms
      .map((e) => e.nom.replace(/\.json$/, ""))
      .filter((q) => CLE_Q.test(q))
      .map(async (q) => ({ q, f: await lireJson<FicheAimees>(supabase, `${dossierAimees(jour, m)}/${q}.json`).catch(() => ({}) as FicheAimees) })),
  );
  for (const { q, f } of fiches) {
    if (!s(f.h) || !f.videos || typeof f.videos !== "object") continue;
    const videos = Object.keys(f.videos).filter((id) => ID_VIDEO.test(id) && chaines.has(id));
    const lus = videos.slice(0, Math.max(0, budget.n));
    budget.n -= lus.length;
    type Vue = { reactions?: { sorte?: string; le?: number }[] };
    const vues = await Promise.all(lus.map(async (id) => ({ id, v: await lireJson<Vue>(supabase, `decouvrir/salons-vus/${m}/${id}/${q}.json`).catch(() => ({}) as Vue) })));
    for (const { id, v } of vues) {
      const r = (Array.isArray(v.reactions) ? v.reactions : []).filter((x) => reactionQuiCompte(x?.sorte));
      if (!r.length) continue;
      const c = chaines.get(id);
      if (!c) continue;
      qui.set(q, qui.get(q) ?? { h: s(f.h), prenom: s(f.prenom) || "Quelqu’un" });
      out.push({ q, video: id, chaine: c.chaine, titre: c.titre, le: Math.max(...r.map((x) => Number(x.le) || 0)) || Number(f.videos[id]) || 0 });
    }
  }
  return out;
}

/** Les têtes de ceux qui ont aimé (figurine prête, « réapparaître » allumé), puis « et d'autres ». */
async function tetesDe(supabase: Supabase, qs: string[], qui: Qui, memo: Map<string, Promise<TeteDeLaSemaine | null>>): Promise<Tetes> {
  const tete = (q: string) => {
    if (!memo.has(q)) {
      memo.set(
        q,
        (async () => {
          const x = qui.get(q);
          if (!x || !(await reapparaitDansLesSalons(supabase, x.h).catch(() => false))) return null;
          const f = await figurineDesSalles(supabase, x.h).catch(() => null);
          return f?.src ? { src: f.src, prenom: x.prenom } : null;
        })(),
      );
    }
    return memo.get(q) as Promise<TeteDeLaSemaine | null>;
  };
  const tetes: TeteDeLaSemaine[] = [];
  let i = 0;
  for (; i < qs.length && tetes.length < CHAINES_SEMAINE.tetes; i++) {
    const t = await tete(qs[i]);
    if (t) tetes.push(t);
  }
  return { tetes, autres: i < qs.length };
}

/** Le classement de la maison : celui du seau s'il a moins d'une heure, sinon refait (et gardé). */
async function classementDeLaMaison(supabase: Supabase, m: MaisonSalons, maintenant = Date.now()): Promise<ChaineGardee[]> {
  return souvenu(`chaines-semaine:${m}`, garde(5 * 60_000), async () => {
    const deja = await lireJson<Classement>(supabase, cheminClassement(m)).catch(() => ({}) as Classement);
    if (Number(deja.le) > maintenant - CHAINES_SEMAINE.refaitMs && Array.isArray(deja.chaines)) return deja.chaines;
    const qui: Qui = new Map();
    const budget = { n: LECTURES_D_AVANT };
    const aujourdhui = jourParis(new Date(maintenant));
    // (sept jours glissants : huit dossiers de jour, le filtre fait le reste)
    const jours = Array.from({ length: CHAINES_SEMAINE.jours + 1 }, (_, i) => jourAvant(aujourdhui, i));
    const parJour = await Promise.all(jours.map((j) => aimesDuJour(supabase, m, j, qui)));
    const aimes: AimeDeLaSemaine[] = [];
    for (let i = 0; i < jours.length; i++) aimes.push(...(parJour[i] ?? (await aimesDAvant(supabase, m, jours[i], qui, budget))));
    const classees = classerLesChaines(aimes, maintenant);
    const memo = new Map<string, Promise<TeteDeLaSemaine | null>>();
    const chaines: ChaineGardee[] = [];
    for (const c of classees) chaines.push({ ...c, ...(await tetesDe(supabase, c.qs, qui, memo)), meilleureTetes: await tetesDe(supabase, c.meilleure.qs, qui, memo) });
    await ecrireJson(supabase, cheminClassement(m), { le: maintenant, chaines }).catch(() => undefined);
    return chaines;
  });
}

/** (les essais : oublier le classement gardé sur ce serveur) */
export const oublierLesChaines = (m: MaisonSalons) => oublier(`chaines-semaine:${m}`);

/** ⭐ Les chaînes de la semaine, pour moi : jamais un chiffre ; « ✓ Ta ❤️ l'a fait monter » ; déjà suivie ou non. */
export async function chainesDeLaSemaine(supabase: Supabase, moi: Habitant, maintenant = Date.now()): Promise<ChainesDeLaSemaine & { jeunes?: true }> {
  const m = await maisonDeMoi(supabase, moi.id);
  if (!m) return { chaines: [] };
  const [classement, miennes] = await Promise.all([classementDeLaMaison(supabase, m, maintenant), mesChaines(supabase, moi.id).catch(() => [])]);
  const q = qui8(moi.id);
  const suivies = new Set(miennes.map((c) => cleDeChaine(c.nom)));
  return {
    chaines: classement.map((c) => ({
      cle: c.cle,
      nom: c.nom,
      tetes: c.tetes,
      autres: c.autres,
      moi: c.qs.includes(q),
      suivie: suivies.has(c.cle),
      meilleure: { id: c.meilleure.id, titre: c.meilleure.titre, tetes: c.meilleureTetes.tetes, autres: c.meilleureTetes.autres, moi: c.meilleure.qs.includes(q) },
    })),
    ...(m === "jeunes" ? { jeunes: true as const } : {}),
  };
}
