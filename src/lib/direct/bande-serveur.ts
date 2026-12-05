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
import { prevenirUnHabitantAppli } from "./appli-collection-serveur";
import {
  BAROMETRE,
  ID_BANDE,
  PHRASES_BANDE,
  ajouterGeste,
  etiquetteValide,
  idDeBande,
  partageAvec,
  passionCommune,
  chaleur,
  force,
  lesQuatre,
  niveau,
  phraseGeste,
  sorteGeste,
  temperatureDe,
  type BandeVue,
  type BarometreVue,
  type MembreBande,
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
export type QuiBande = { q: string; h?: string; prenom?: string; figurine?: string | null };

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
    const h = s(moi.h) || s(f.h);
    const fiche: FicheLiens = { q: moi.q, ...(h ? { h } : {}), prenom: s(moi.prenom) || f.prenom || "", figurine: moi.figurine !== undefined ? (moi.figurine ?? null) : (f.figurine ?? null), liens: Object.fromEntries(gardes), le: maintenant };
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
  // (🔥 lot L5 : ma bande, si elle existe — elle reste alors au centre ; sinon, quatre brûlantes qui chauffent aussi entre
  // elles la font naître)
  let id = await maBandeId(supabase, q).catch(() => null);
  if (!id && quatre.length === BAROMETRE.places && quatre.every((l) => l.niveau === 3)) id = await fairenaitreBande(supabase, q, quatre, leurs, moi, maintenant).catch(enSilence("bande · naître", null));
  const bande = id ? await vueDeBande(supabase, q, id).catch(enSilence("bande · la voir", null)) : null;
  if (bande) {
    const autres = bande.membres.filter((x) => !x.moi);
    return {
      moi: { prenom: s(prenom) || "Toi", figurine: figurine?.src ?? null },
      places: autres.map((x, i) => ({ k: `b${i}`, niveau: 3, figurine: x.figurine, prenom: x.prenom })),
      foule: Math.min(BAROMETRE.fouleMax, liens.length),
      temperature: "brulant",
      semaine: [],
      bande,
    };
  }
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

// ═══ 🔥 LA BANDE (lot L5) ═══
// `bande/bandes/<id>.json` (`FicheBande`) : son identité, écrite une fois, par celui dont le baromètre la voit naître ;
// `bande/miennes/<q>/<id>.json` = { le } : une marque dans le dossier de chacun des cinq (« tu as une bande ») ;
// `bande/accords/<id>/<q>.json` (`FicheAccord`) : ma réponse (oui, pas maintenant, j'ai quitté) et mon étiquette, écrite par moi.
// Choix simples, en attendant que le propriétaire tranche (`suite.md`, 0.1, « À trancher ») : une seule bande à la fois ;
// le salon s'ouvre entre ceux qui disent oui (dès deux), la place de celui qui dit « Pas maintenant » ne se rouvre pas ;
// la bande formée reste au centre du baromètre. Quitter la bande rouvre le baromètre (pour celui qui part).
export const cheminBande = (id: string) => `bande/bandes/${id}.json`;
export const dossierMiennes = (q: string) => `bande/miennes/${q}`;
export const cheminAccord = (id: string, q: string) => `bande/accords/${id}/${q}.json`;
export type FicheBande = { id: string; membres: string[]; passion: string | null; le: number };
export type FicheAccord = { q: string; oui?: boolean; pasMaintenant?: boolean; quitte?: boolean; etiquette?: string; le: number };

const lireAccord = (supabase: Supabase, id: string, q: string) => lireJson<FicheAccord>(supabase, cheminAccord(id, q)).catch(() => ({}) as Partial<FicheAccord>);
const lireBande = (supabase: Supabase, id: string) => lireJson<FicheBande>(supabase, cheminBande(id)).catch(() => ({}) as Partial<FicheBande>);

/** Ma bande (celle que je n'ai pas quittée), la plus récente d'abord. */
export async function maBandeId(supabase: Supabase, q: string): Promise<string | null> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossierMiennes(q), { limit: 10, sortBy: { column: "updated_at", order: "desc" } });
  const ids = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name).replace(/\.json$/, "")).filter((x) => ID_BANDE.test(x));
  for (const id of ids) {
    const a = await lireAccord(supabase, id, q);
    if (!a.quitte) return id;
  }
  return null;
}

/**
 * Quatre brûlantes avec moi : chaque paire entre elles chauffe-t-elle aussi (au moins « ça chauffe ») ? Aucune n'a-t-elle
 * déjà une bande ? Alors la bande naît : son identité, une marque chez chacun, et une notification à ceux qu'on peut prévenir.
 */
async function fairenaitreBande(supabase: Supabase, q: string, quatre: LienCalcule[], leurs: Map<string, Partial<FicheLiens>>, moi: Partial<FicheLiens>, maintenant: number): Promise<string | null> {
  const qs = quatre.map((l) => l.q);
  for (let i = 0; i < qs.length; i++)
    for (let j = i + 1; j < qs.length; j++) {
      const a = leurs.get(qs[i])?.liens?.[qs[j]]?.g;
      const b = leurs.get(qs[j])?.liens?.[qs[i]]?.g;
      if (chaleur(a, b, maintenant) < BAROMETRE.seuilEntreEux) return null;
    }
  if ((await Promise.all(qs.map((x) => maBandeId(supabase, x).catch(() => null)))).some(Boolean)) return null;
  const membres = [q, ...qs];
  const id = idDeBande(membres);
  const deja = await lireBande(supabase, id);
  if (deja.id === id) {
    if ((await lireAccord(supabase, id, q)).quitte) return null;
    await ecrireJson(supabase, `${dossierMiennes(q)}/${id}.json`, { le: maintenant });
    return id;
  }
  const gestes = [...quatre.flatMap((l) => moi.liens?.[l.q]?.g ?? []), ...qs.flatMap((x) => Object.values(leurs.get(x)?.liens ?? {}).flatMap((l) => l.g ?? []))];
  const fiche: FicheBande = { id, membres, passion: passionCommune(gestes), le: maintenant };
  if (!(await ecrireJson(supabase, cheminBande(id), fiche))) return null;
  await Promise.all(membres.map((x) => ecrireJson(supabase, `${dossierMiennes(x)}/${id}.json`, { le: maintenant })));
  // (« 🔥 Ta bande de cinq » : à chacun des quatre autres qu'on peut prévenir ; moi, je la vois déjà)
  await Promise.all(
    qs.map((x) => {
      const h = s(leurs.get(x)?.h);
      return h ? prevenirUnHabitantAppli(supabase, h, { titre: PHRASES_BANDE.notifTitre, corps: PHRASES_BANDE.notifCorps, url: "/collection#groupes", tag: `bande-${id}` }).catch(() => "rien") : null;
    }),
  );
  return id;
}

/** 🔥 Ma bande telle que je la vois : les cinq, où en est chacun, ce que j'ai partagé avec chacun. */
export async function vueDeBande(supabase: Supabase, q: string, id: string): Promise<BandeVue | null> {
  const b = await lireBande(supabase, id);
  if (b.id !== id || !Array.isArray(b.membres) || !b.membres.includes(q)) return null;
  const membres = b.membres.filter((x) => Q.test(x)).slice(0, 5);
  const [accords, fiches] = await Promise.all([Promise.all(membres.map((x) => lireAccord(supabase, id, x))), Promise.all(membres.map((x) => lireLiens(supabase, x)))]);
  const mienne = fiches[membres.indexOf(q)] ?? {};
  const vus: MembreBande[] = membres.map((x, i) => {
    const a = accords[i];
    const f = fiches[i];
    const lien = mienne.liens?.[x];
    return {
      q: x,
      prenom: x === q ? "Toi" : s(f.prenom) || s(lien?.prenom) || "Quelqu’un",
      figurine: (f.figurine ?? lien?.figurine ?? null) || null,
      oui: Boolean(a.oui && !a.quitte),
      ...(x === q ? { moi: true as const } : {}),
      ...(a.etiquette ? { etiquette: a.etiquette } : {}),
      ...(a.quitte ? { parti: true as const } : {}),
    };
  });
  const moiA = accords[membres.indexOf(q)];
  const partages = vus
    .filter((x) => !x.moi)
    .map((x, i) => ({ x, i, g: [...(mienne.liens?.[x.q]?.g ?? []), ...(fiches[membres.indexOf(x.q)]?.liens?.[q]?.g ?? [])] }))
    .filter((y) => y.g.length)
    .map((y) => partageAvec(y.g, y.x.prenom, true));
  const oui = vus.filter((x) => x.oui).length;
  return {
    id,
    membres: vus,
    passion: b.passion ?? null,
    partages: partages.slice(0, 4),
    oui: Boolean(moiA.oui),
    ...(moiA.pasMaintenant && !moiA.oui ? { pasMaintenant: true as const } : {}),
    ...(moiA.etiquette ? { etiquette: moiA.etiquette } : {}),
    ouvert: oui >= 2,
  };
}

/** Ma réponse : « ✓ J'en suis », « Pas maintenant », mon étiquette pour le générique, ou je quitte la bande. */
export async function repondreBande(supabase: Supabase, habitant: Habitant, p: Record<string, unknown>, maintenant = Date.now()): Promise<{ bande?: BandeVue | null; error?: string; statut?: number }> {
  const q = qui8(habitant.id);
  const id = s(p.bande);
  if (!ID_BANDE.test(id)) return { error: "Quelle bande ?", statut: 400 };
  const b = await lireBande(supabase, id);
  if (b.id !== id || !b.membres?.includes(q)) return { error: "Cette bande n’est plus là.", statut: 404 };
  const avant = await lireAccord(supabase, id, q);
  const quoi = s(p.reponse);
  let fiche: FicheAccord;
  if (quoi === "oui") fiche = { ...avant, q, oui: true, pasMaintenant: false, quitte: false, le: maintenant };
  else if (quoi === "pas-maintenant") fiche = { ...avant, q, oui: false, pasMaintenant: true, le: maintenant };
  else if (quoi === "quitter") fiche = { ...avant, q, oui: false, quitte: true, le: maintenant };
  else if (quoi === "etiquette") {
    const e = etiquetteValide(p.etiquette);
    if (!e) return { error: "Choisis une étiquette dans la liste.", statut: 400 };
    if (!avant.oui) return { error: "Dis d’abord oui à ta bande.", statut: 409 };
    fiche = { ...avant, q, etiquette: e, le: maintenant } as FicheAccord;
  } else return { error: "Quelle réponse ?", statut: 400 };
  if (!(await ecrireJson(supabase, cheminAccord(id, q), fiche))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  if (quoi === "quitter") return { bande: null };
  return { bande: await vueDeBande(supabase, q, id) };
}
