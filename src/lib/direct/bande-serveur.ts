/**
 * 🌡️ LE BAROMÈTRE CLIKME, CÔTÉ SERVEUR (lot L4 ; `bande.ts` pour le calcul, `docs/univers/suite.md` section 0.1).
 *
 * Un fichier par personne, comme partout : personne n'écrit jamais le fichier d'un autre.
 *   · `bande/liens/<q>.json` (`FicheLiens`) : mes gestes avec chacun (sa sorte, quand, le thème de la vidéo), le prénom et
 *     la figurine de l'autre au moment du geste, et les miens (pour que les autres me voient tel que je suis) ;
 *   · `bande/vers/<autre>/<q>.json` = { le } : une marque, à mon nom, dans le dossier de l'autre — « q a fait un geste avec
 *     toi » ; c'est ainsi qu'il me retrouve même si lui n'a rien noté (un rire à la même seconde n'est noté que par celui
 *     qui rit le second).
 *
 * Les gestes sont notés là où ils se font (`fil-videos-serveur.ts`) : un rire à la même seconde dans la salle, un geste à
 * quelqu'un de la salle, un duel accepté, un soutien ❤️ dans la salle d'un duel. Noter ne fait jamais échouer le geste.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { enSilence } from "@/lib/signaler";
import { SEAU_FIGURINES, ecrireJson, lireJson, prenomDe } from "./ma-figurine-serveur";
import { qui8 } from "./talkie-serveur";
import { figurineDesSalles } from "./ma-maison-serveur";
import { mesCaches } from "./salons-ouverts-serveur";
import {
  BAROMETRE,
  ajouterGeste,
  chaleur,
  force,
  lesQuatre,
  niveau,
  phraseGeste,
  sorteGeste,
  temperatureDe,
  type BarometreVue,
  type ChaleurRecente,
  type FicheLiens,
  type FigurineBarometre,
  type LienCalcule,
  type SorteGeste,
} from "./bande";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const Q = /^[A-Za-z0-9_-]{4,16}$/;

export const cheminLiens = (q: string) => `bande/liens/${q}.json`;
export const dossierVers = (q: string) => `bande/vers/${q}`;

/** Qui fait le geste, ou avec qui : son identifiant court, son prénom, sa figurine (jamais son compte). */
export type QuiBande = { q: string; prenom?: string; figurine?: string | null };

const lireLiens = (supabase: Supabase, q: string) => lireJson<FicheLiens>(supabase, cheminLiens(q)).catch(() => ({}) as Partial<FicheLiens>);

/**
 * 🔥 Note un geste fait avec quelqu'un (dans mon fichier, et une marque dans son dossier). Une rafale de la même sorte
 * avec la même personne compte une fois. Ne lève jamais : un geste qui chauffe ne doit pas faire échouer le geste lui-même.
 */
export async function noterGesteBande(supabase: Supabase, moi: QuiBande, autre: QuiBande, sorte: SorteGeste, o: { th?: string | null; maintenant?: number } = {}): Promise<boolean> {
  try {
    if (!Q.test(moi.q) || !Q.test(autre.q) || moi.q === autre.q || !sorteGeste(sorte)) return false;
    const maintenant = o.maintenant ?? Date.now();
    const f = await lireLiens(supabase, moi.q);
    const liens = { ...(f.liens ?? {}) };
    const avant = liens[autre.q];
    const lien = ajouterGeste(avant, { s: sorte, le: maintenant, ...(o.th ? { th: s(o.th).slice(0, 30) } : {}) }, maintenant);
    if (!lien) return false;
    liens[autre.q] = { ...lien, prenom: s(autre.prenom) || avant?.prenom || "", figurine: autre.figurine !== undefined ? (autre.figurine ?? null) : (avant?.figurine ?? null) };
    // (au-delà de 80 liens, les plus froids s'en vont : ils étaient déjà retournés dans la foule)
    const gardes = Object.entries(liens)
      .sort((a, b) => force(b[1].g, maintenant) - force(a[1].g, maintenant))
      .slice(0, BAROMETRE.liensGardes);
    const fiche: FicheLiens = { q: moi.q, prenom: s(moi.prenom) || f.prenom || "", figurine: moi.figurine !== undefined ? (moi.figurine ?? null) : (f.figurine ?? null), liens: Object.fromEntries(gardes), le: maintenant };
    const [ok] = await Promise.all([ecrireJson(supabase, cheminLiens(moi.q), fiche), ecrireJson(supabase, `${dossierVers(autre.q)}/${moi.q}.json`, { le: maintenant })]);
    return Boolean(ok);
  } catch (e) {
    enSilence("bande · noter un geste", false)(e);
    return false;
  }
}

/** Ceux qui ont fait un geste avec moi (leurs marques dans mon dossier), les plus récents d'abord. */
async function versMoi(supabase: Supabase, q: string): Promise<string[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierVers(q), { limit: 100, sortBy: { column: "updated_at", order: "desc" } });
  return ((Array.isArray(data) ? data : []) as { name?: string }[])
    .map((f) => s(f.name))
    .filter((n) => n.endsWith(".json"))
    .map((n) => n.slice(0, -5))
    .filter((x) => Q.test(x));
}

/** Les passions de quelqu'un, déduites des thèmes de nos gestes (pour départager deux liens aussi chauds). */
const passionsDes = (gestes: { th?: string }[]) => [...new Set(gestes.map((g) => g.th).filter((x): x is string => Boolean(x)))];

/** Tous mes liens, calculés (avec les gestes des deux côtés), les plus chauds d'abord. */
export async function mesLiens(supabase: Supabase, q: string, caches: Set<string>, maintenant = Date.now()): Promise<{ moi: Partial<FicheLiens>; liens: LienCalcule[]; leurs: Map<string, Partial<FicheLiens>> }> {
  const [moi, vers] = await Promise.all([lireLiens(supabase, q), versMoi(supabase, q).catch(() => [] as string[])]);
  const miens = moi.liens ?? {};
  // (les candidats : ceux avec qui j'ai fait un geste, et ceux qui en ont fait un avec moi ; jamais quelqu'un que j'ai caché)
  const candidats = [...new Set([...Object.keys(miens).sort((a, b) => force(miens[b].g, maintenant) - force(miens[a].g, maintenant)), ...vers])]
    .filter((x) => x !== q && Q.test(x) && !caches.has(x))
    .slice(0, 40);
  const lus = await Promise.all(candidats.map(async (x) => [x, await lireLiens(supabase, x)] as const));
  const leurs = new Map(lus);
  const liens = lus
    .map(([x, f]): LienCalcule | null => {
      const a = miens[x]?.g ?? [];
      const b = f.liens?.[q]?.g ?? [];
      const c = chaleur(a, b, maintenant);
      if (c <= 0) return null;
      const deuxCotes = force(a, maintenant) > 0 && force(b, maintenant) > 0;
      return { q: x, chaleur: c, niveau: niveau(c, deuxCotes), deuxCotes, prenom: s(f.prenom) || s(miens[x]?.prenom) || "", figurine: f.figurine ?? miens[x]?.figurine ?? null, passions: passionsDes([...a, ...b]) };
    })
    .filter((x): x is LienCalcule => Boolean(x))
    .sort((a, b) => b.chaleur - a.chaleur);
  return { moi, liens, leurs };
}

/** Ce qui a chauffé, du plus récent au plus ancien : mes gestes et les leurs, avec le prénom seulement s'il est révélé. */
function chaleursRecentes(q: string, moi: Partial<FicheLiens>, liens: LienCalcule[], leurs: Map<string, Partial<FicheLiens>>, depuis: number): ChaleurRecente[] {
  const l: { s: SorteGeste; le: number; avec: string; deMoi: boolean }[] = [];
  for (const x of liens) {
    for (const g of moi.liens?.[x.q]?.g ?? []) if (g.le >= depuis) l.push({ s: g.s, le: g.le, avec: x.q, deMoi: true });
    for (const g of leurs.get(x.q)?.liens?.[q]?.g ?? []) if (g.le >= depuis) l.push({ s: g.s, le: g.le, avec: x.q, deMoi: false });
  }
  const par = new Map(liens.map((x) => [x.q, x]));
  return l
    .sort((a, b) => b.le - a.le)
    .map((x) => {
      const lien = par.get(x.avec);
      const prenom = lien && lien.niveau === 3 && lien.prenom ? lien.prenom : null;
      return { texte: phraseGeste(x.s, prenom, x.deMoi), quand: x.le };
    })
    .filter((x, i, t) => t.findIndex((y) => y.texte === x.texte) === i);
}

/** 🌡️ Mon baromètre, tel que l'écran le voit : rien qui dise qui est flou. */
export async function monBarometre(supabase: Supabase, habitant: Habitant, maintenant = Date.now()): Promise<BarometreVue> {
  const q = qui8(habitant.id);
  const [caches, prenom, figurine] = await Promise.all([
    mesCaches(supabase, habitant.id).catch(() => [] as string[]),
    prenomDe(supabase, habitant).catch(() => ""),
    figurineDesSalles(supabase, habitant.id).catch(() => null),
  ]);
  const { moi, liens, leurs } = await mesLiens(supabase, q, new Set(caches), maintenant);
  const quatre = lesQuatre(liens);
  const vue = (l: LienCalcule, i: number): FigurineBarometre => ({
    k: `p${i}`,
    niveau: l.niveau,
    // (son visage à partir de « elle s'approche », flouté par l'écran ; son prénom seulement quand c'est brûlant)
    ...(l.niveau >= 1 ? { figurine: l.figurine } : {}),
    ...(l.niveau === 3 && l.prenom ? { prenom: l.prenom } : {}),
  });
  const places = quatre.map(vue);
  const recentes = chaleursRecentes(q, moi, liens, leurs, maintenant - 7 * 86_400_000);
  return {
    moi: { prenom: s(prenom) || "Toi", figurine: figurine?.src ?? null },
    places,
    foule: Math.min(BAROMETRE.fouleMax, Math.max(0, liens.length - quatre.length)),
    temperature: temperatureDe(places),
    ...(recentes[0] ? { dernier: recentes[0] } : {}),
    semaine: recentes.slice(0, 2),
  };
}
