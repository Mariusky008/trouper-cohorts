/**
 * 🛋️ LE DIRECT D'UNE SALLE, DANS LA VRAIE BASE (phase 0, lot S5 — `docs/univers/suite.md`, 4.1 ; 2 décembre 2026).
 *
 * Qui regarde la vidéo, qui est entré dans sa salle, ce qui vient de s'y passer. C'étaient des petits fichiers du Storage
 * (`<dossier>/regardent/<q>.json`, `dedans/<q>.json`, `direct/<ms>-<q>-<hasard>.json`) : chaque téléphone relisait la
 * salle toutes les 4 s — trois listes et des dizaines de lectures, chacune une connexion à la base, jusqu'à « Too many
 * connections issued to the database » (les journaux de Vercel du 2 décembre au soir). Ici, deux tables
 * (`supabase/migrations/20261202190000_clik_salles_direct.sql`) : la salle se lit en deux requêtes.
 *
 * Tant que la migration n'est pas appliquée (la table manque), chaque fonction garde les anciens fichiers : rien ne casse.
 * Le `lieu` d'une ligne est le dossier de la salle dans le seau (`decouvrir/fil-salles/<maison>/<vidéo>`).
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { signaler } from "@/lib/signaler";
import { SEAU_FIGURINES, ecrireJson, lireJson } from "./ma-figurine-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (x: unknown) => (typeof x === "string" ? x.trim() : "");

export type FicheDedans = { h?: string; prenom?: string; figurine?: string | null; depuis?: number; le?: number };
export type FicheEvenement = {
  q?: string;
  h?: string;
  prenom?: string;
  figurine?: string | null;
  sorte?: string;
  reaction?: string;
  /** (🛋️ lot L1) la seconde de la vidéo d'une réaction */
  t?: number;
  texte?: string;
  geste?: string;
  a?: string;
  aPrenom?: string;
  /** (⚔️ lot L2) un duel en direct dans la salle : lequel, et ce qui vient de s'y passer */
  duel?: string;
  quoi?: string;
  /** 😇😈 (lot AD4) une réaction de son ange ou de son démon, et le rush de ce côté */
  cote?: string;
  rush?: unknown;
  le?: number;
};
export type Presences = { regardent: { q: string; ms: number }[]; dedans: { q: string; ms: number; fiche: FicheDedans }[] };

const PRESENCE = "clik_salle_presence";
const EVENEMENTS = "clik_salle_evenements";
export const ID_EVENEMENT = /^(\d{13})-([A-Za-z0-9_-]{4,16})-[0-9a-f]{6}$/;

// ─── la table est-elle là ? (une table absente : on le retient une minute, sans redemander à chaque fois) ─────────────
let absenteJusqua = 0;
const tablesLa = () => Date.now() >= absenteJusqua;
/** `true` : la table manque (la migration n'est pas appliquée) — l'appelant passe aux fichiers. */
function absente(error: unknown): boolean {
  const e = (error ?? {}) as { code?: unknown; message?: unknown };
  if (e.code === "42P01" || e.code === "PGRST205" || /does not exist|could not find the table/i.test(String(e.message ?? ""))) {
    absenteJusqua = Date.now() + 60_000;
    return true;
  }
  return false;
}
/** Une requête aux tables : `null` si elles manquent (les fichiers prennent le relais), sinon le résultat. Une autre panne est signalée. */
async function enTable<T>(lieu: string, f: () => PromiseLike<{ data: unknown; error: unknown }>, lire: (data: unknown) => T): Promise<T | null> {
  if (!tablesLa()) return null;
  const { data, error } = await Promise.resolve(f()).then(
    (r) => r,
    (e: unknown) => ({ data: null, error: e }),
  );
  if (!error) return lire(data);
  if (absente(error)) return null;
  signaler(`salle · ${lieu}`, error);
  throw error;
}
const lignes = (data: unknown) => (Array.isArray(data) ? data : []) as Record<string, unknown>[];
const ficheDe = (x: unknown): Record<string, unknown> => (x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

// ─── les anciens fichiers (tant que la migration n'est pas appliquée) ───────────────────────────────────────────────
async function listerDates(supabase: Supabase, dossier: string): Promise<{ nom: string; ms: number }[]> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossier, { limit: 1000, sortBy: { column: "name", order: "asc" } });
  return ((Array.isArray(data) ? data : []) as { name?: string; updated_at?: string | null; created_at?: string | null }[])
    .map((f) => ({ nom: s(f.name), ms: Date.parse(s(f.updated_at) || s(f.created_at)) || 0 }))
    .filter((f) => f.nom.endsWith(".json"));
}
const effacer = (supabase: Supabase, chemins: string[]) => (chemins.length ? supabase.storage.from(SEAU_FIGURINES).remove(chemins).then(() => undefined, () => undefined) : Promise.resolve());
const sansJson = (nom: string) => nom.replace(/\.json$/, "");

// ─── 👀 la présence ─────────────────────────────────────────────────────────────────────────────────────────────
/** Ce que la salle sait de lui : sa fiche « dedans » (avec `le` : la dernière fois qu'il l'a dit) et son « je regarde ». */
export async function maPresence(supabase: Supabase, lieu: string, q: string): Promise<{ dedans: FicheDedans; regarde: { h?: string; le?: number } }> {
  const t = await enTable(
    "ma présence",
    () => supabase.from(PRESENCE).select("h, regarde_le, dedans_le, fiche").eq("lieu", lieu).eq("q", q).maybeSingle(),
    (data) => {
      const l = ficheDe(data);
      if (!s(l.h)) return { dedans: {}, regarde: {} };
      const f = ficheDe(l.fiche);
      return {
        dedans: l.dedans_le ? ({ ...f, h: s(l.h), le: Number(l.dedans_le) } as FicheDedans) : {},
        regarde: l.regarde_le ? { h: s(l.h), le: Number(l.regarde_le) } : {},
      };
    },
  );
  if (t) return t;
  const [dedans, regarde] = await Promise.all([
    lireJson<FicheDedans>(supabase, `${lieu}/dedans/${q}.json`).catch(() => ({}) as FicheDedans),
    lireJson<{ h?: string; le?: number }>(supabase, `${lieu}/regardent/${q}.json`).catch(() => ({}) as { h?: string; le?: number }),
  ]);
  return { dedans, regarde };
}

/** Sa fiche « dedans » seule (`{}` s'il n'y est pas). */
export async function saFicheDedans(supabase: Supabase, lieu: string, q: string): Promise<FicheDedans> {
  return (await maPresence(supabase, lieu, q)).dedans;
}

/** 👀 Il la regarde (redit toutes les 12 s). */
export async function noterRegarde(supabase: Supabase, lieu: string, q: string, h: string, le: number): Promise<void> {
  const t = await enTable("je regarde", () => supabase.from(PRESENCE).upsert({ lieu, q, h, regarde_le: le }, { onConflict: "lieu,q" }), () => true);
  if (t) return;
  await ecrireJson(supabase, `${lieu}/regardent/${q}.json`, { h, le });
}

/** 🚪 Il est dans la salle (et il la regarde). */
export async function noterDedans(supabase: Supabase, lieu: string, q: string, f: Required<Pick<FicheDedans, "h" | "prenom" | "depuis" | "le">> & { figurine: string | null }): Promise<void> {
  const t = await enTable(
    "dedans",
    () => supabase.from(PRESENCE).upsert({ lieu, q, h: f.h, regarde_le: f.le, dedans_le: f.le, fiche: { prenom: f.prenom, figurine: f.figurine, depuis: f.depuis } }, { onConflict: "lieu,q" }),
    () => true,
  );
  if (t) return;
  await Promise.all([ecrireJson(supabase, `${lieu}/dedans/${q}.json`, f), ecrireJson(supabase, `${lieu}/regardent/${q}.json`, { h: f.h, le: f.le })]);
}

/** 👋 Il s'en va : ni dans la salle, ni compté. */
export async function noterSorti(supabase: Supabase, lieu: string, q: string): Promise<void> {
  const t = await enTable("sortir", () => supabase.from(PRESENCE).delete().eq("lieu", lieu).eq("q", q), () => true);
  if (t) return;
  await effacer(supabase, [`${lieu}/dedans/${q}.json`, `${lieu}/regardent/${q}.json`]);
}

/** Qui la regarde, qui est dedans — depuis `apres` (ms). Ceux qui sont dedans viennent avec leur fiche (au plus 40). */
export async function presences(supabase: Supabase, lieu: string, apres: number): Promise<Presences> {
  const t = await enTable(
    "présences",
    () => supabase.from(PRESENCE).select("q, h, regarde_le, dedans_le, fiche").eq("lieu", lieu).gt("regarde_le", apres).limit(500),
    (data): Presences => {
      const l = lignes(data);
      return {
        regardent: l.map((x) => ({ q: s(x.q), ms: Number(x.regarde_le) || 0 })),
        dedans: l
          .filter((x) => Number(x.dedans_le) > apres)
          .slice(0, 40)
          .map((x) => ({ q: s(x.q), ms: Number(x.dedans_le), fiche: { ...ficheDe(x.fiche), h: s(x.h), le: Number(x.dedans_le) } as FicheDedans })),
      };
    },
  );
  if (t) {
    // (de temps en temps, les lignes de plus d'une heure s'en vont)
    if (Math.random() < 0.02) void Promise.resolve(supabase.from(PRESENCE).delete().lt("regarde_le", Date.now() - 3_600_000)).catch(() => undefined);
    return t;
  }
  const [regardent, dedans] = await Promise.all([listerDates(supabase, `${lieu}/regardent`), listerDates(supabase, `${lieu}/dedans`)]);
  const fraisDedans = dedans.filter((e) => e.ms > apres).slice(0, 40);
  const fiches = await Promise.all(fraisDedans.map(async (e) => ({ q: sansJson(e.nom), ms: e.ms, fiche: await lireJson<FicheDedans>(supabase, `${lieu}/dedans/${e.nom}`).catch(() => ({}) as FicheDedans) })));
  return { regardent: regardent.filter((e) => e.ms > apres).map((e) => ({ q: sansJson(e.nom), ms: e.ms })), dedans: fiches };
}

/** Ceux qui sont dans la salle depuis `apres` (leur clé seulement). */
export async function clesDedans(supabase: Supabase, lieu: string, apres: number): Promise<string[]> {
  const t = await enTable("qui est dedans", () => supabase.from(PRESENCE).select("q").eq("lieu", lieu).gt("dedans_le", apres).limit(500), (data) => lignes(data).map((x) => s(x.q)));
  if (t) return t;
  return (await listerDates(supabase, `${lieu}/dedans`)).filter((e) => e.ms > apres).map((e) => sansJson(e.nom));
}

// ─── ⚡ ce qui vient de se passer ─────────────────────────────────────────────────────────────────────────────────
/** Une réaction, un mot, un geste : `id` = `<ms>-<q>-<hasard>`. */
export async function noterEvenementIci(supabase: Supabase, lieu: string, id: string, fiche: FicheEvenement & { q: string; le: number }): Promise<void> {
  const t = await enTable("noter", () => supabase.from(EVENEMENTS).insert({ id, lieu, q: fiche.q, le: fiche.le, fiche }), () => true);
  if (t) return;
  await ecrireJson(supabase, `${lieu}/direct/${id}.json`, fiche);
}

/** Ce qui s'est passé après `apres` (ms), le plus ancien d'abord (au plus `n`, les plus récents) ; les vieux (avant `garde`) s'en vont. */
export async function evenementsDepuis(supabase: Supabase, lieu: string, apres: number, garde: number, n = 40): Promise<{ id: string; f: FicheEvenement }[]> {
  const t = await enTable(
    "ce qui s'est passé",
    () => supabase.from(EVENEMENTS).select("id, fiche").eq("lieu", lieu).gt("le", apres).order("le", { ascending: false }).limit(n),
    (data) => lignes(data).map((x) => ({ id: s(x.id), f: ficheDe(x.fiche) as FicheEvenement })).reverse(),
  );
  if (t) {
    // (de temps en temps, les vieux s'en vont — seulement ceux des salles du même genre : les messages des salons, dans
    // la même table, se gardent 48 h)
    if (Math.random() < 0.02) void Promise.resolve(supabase.from(EVENEMENTS).delete().like("lieu", `${genreDe(lieu)}/%`).lt("le", garde)).catch(() => undefined);
    return t;
  }
  const direct = await listerDates(supabase, `${lieu}/direct`);
  const vieux = direct.filter((e) => Number(ID_EVENEMENT.exec(sansJson(e.nom))?.[1]) < garde).map((e) => `${lieu}/direct/${e.nom}`);
  if (vieux.length) void effacer(supabase, vieux.slice(0, 100));
  const choisis = direct.filter((e) => Number(ID_EVENEMENT.exec(sansJson(e.nom))?.[1]) > apres).slice(-n);
  return Promise.all(choisis.map(async (e) => ({ id: sansJson(e.nom), f: await lireJson<FicheEvenement>(supabase, `${lieu}/direct/${e.nom}`).catch(() => ({}) as FicheEvenement) })));
}

// ─── 🛋️ les salons ouverts (une fiche par présent, sa date dit quand on l'a vu) ───────────────────────────────────
// (Ces fonctions rendent `null` quand la table manque : `salons-ouverts-serveur.ts` garde alors ses fichiers.)

/** Sa fiche de présent, et quand on l'a vu (ms). */
export async function lireFicheIci<T extends object>(supabase: Supabase, lieu: string, q: string): Promise<{ fiche: Partial<T>; ms: number } | null | undefined> {
  return enTable(
    "salon · lire une fiche",
    () => supabase.from(PRESENCE).select("dedans_le, fiche").eq("lieu", lieu).eq("q", q).maybeSingle(),
    (data) => {
      const l = ficheDe(data);
      return l.dedans_le ? { fiche: ficheDe(l.fiche) as Partial<T>, ms: Number(l.dedans_le) } : undefined;
    },
  );
}

/** Il est là : sa fiche (redite : la date avance). `false` si ça n'a pas marché ; `null` si la table manque. */
export async function ecrireFicheIci(supabase: Supabase, lieu: string, q: string, h: string, fiche: object, le = Date.now()): Promise<boolean | null> {
  return enTable("salon · écrire une fiche", () => supabase.from(PRESENCE).upsert({ lieu, q, h, regarde_le: le, dedans_le: le, fiche }, { onConflict: "lieu,q" }), () => true).catch(() => false);
}

/** Il n'est plus là. `null` si la table manque. */
export async function effacerFicheIci(supabase: Supabase, lieu: string, q: string): Promise<true | null> {
  return enTable("salon · effacer une fiche", () => supabase.from(PRESENCE).delete().eq("lieu", lieu).eq("q", q), () => true as const);
}

/** Ceux d'un lieu vus après `apres` (ms), avec leur fiche. `null` si la table manque. */
export async function fichesIci<T extends object>(supabase: Supabase, lieu: string, apres: number): Promise<{ q: string; ms: number; fiche: Partial<T> }[] | null> {
  return enTable(
    "salon · présents",
    () => supabase.from(PRESENCE).select("q, dedans_le, fiche").eq("lieu", lieu).gt("dedans_le", apres).order("q", { ascending: true }).limit(200),
    (data) => lignes(data).map((x) => ({ q: s(x.q), ms: Number(x.dedans_le) || 0, fiche: ficheDe(x.fiche) as Partial<T> })),
  );
}

/** Les présents (avec leur fiche) de plusieurs lieux d'un coup, en UNE requête : lieu → ses présents. `null` si la table manque. */
export async function fichesDesLieux<T extends object>(supabase: Supabase, lieux: string[], apres: number): Promise<Map<string, { q: string; ms: number; fiche: Partial<T> }[]> | null> {
  if (!lieux.length) return new Map();
  return enTable(
    "salons · présents de plusieurs lieux",
    () => supabase.from(PRESENCE).select("lieu, q, dedans_le, fiche").in("lieu", lieux).gt("dedans_le", apres).order("q", { ascending: true }).limit(1000),
    (data) => {
      const m = new Map<string, { q: string; ms: number; fiche: Partial<T> }[]>();
      for (const x of lignes(data)) {
        const l = s(x.lieu);
        if (!m.has(l)) m.set(l, []);
        m.get(l)!.push({ q: s(x.q), ms: Number(x.dedans_le) || 0, fiche: ficheDe(x.fiche) as Partial<T> });
      }
      return m;
    },
  );
}

/** Tous les lieux sous `prefixe/` qui ont quelqu'un vu après `apres` : lieu → ses présents (sans fiche). `null` si la table manque. */
export async function presentsParLieu(supabase: Supabase, prefixe: string, apres: number): Promise<Map<string, { q: string; ms: number }[]> | null> {
  // (un préfixe du code, sans « % » ni « _ » ; on revérifie quand même chaque lieu)
  const debut = `${prefixe}/`;
  return enTable(
    "salons · qui est où",
    () => supabase.from(PRESENCE).select("lieu, q, dedans_le").like("lieu", `${debut}%`).gt("dedans_le", apres).limit(2000),
    (data) => {
      const m = new Map<string, { q: string; ms: number }[]>();
      for (const x of lignes(data)) {
        const l = s(x.lieu);
        if (!l.startsWith(debut)) continue;
        if (!m.has(l)) m.set(l, []);
        m.get(l)!.push({ q: s(x.q), ms: Number(x.dedans_le) || 0 });
      }
      for (const v of m.values()) v.sort((a, b) => a.q.localeCompare(b.q));
      return m;
    },
  );
}

// ─── 💬 les messages des salons (dans la table des événements, gardés 48 h) ─────────────────────────────────────────
// (Ces fonctions rendent `null` quand la table manque : `salons-ouverts-serveur.ts` garde alors ses fichiers.)

/** « decouvrir/fil-salles/adultes/<vidéo> » → « decouvrir/fil-salles » : le genre du lieu, pour le ménage. */
const genreDe = (lieu: string) => lieu.split("/").slice(0, 2).join("/");

/** Une ligne de plus (un message). `false` si ça n'a pas marché ; `null` si la table manque. */
export async function ecrireLigneIci(supabase: Supabase, lieu: string, id: string, q: string, le: number, fiche: object): Promise<boolean | null> {
  return enTable("salon · écrire un message", () => supabase.from(EVENEMENTS).insert({ id, lieu, q, le, fiche }), () => true).catch(() => false);
}

/** Les lignes après `apres` (ms), les `n` plus récentes, le plus ancien d'abord. `null` si la table manque. */
export async function lignesIci<T extends object>(supabase: Supabase, lieu: string, apres: number, n: number): Promise<{ id: string; fiche: Partial<T> }[] | null> {
  return enTable(
    "salon · les messages",
    () => supabase.from(EVENEMENTS).select("id, fiche").eq("lieu", lieu).gt("le", apres).order("le", { ascending: false }).limit(n),
    (data) => lignes(data).map((x) => ({ id: s(x.id), fiche: ficheDe(x.fiche) as Partial<T> })).reverse(),
  );
}

/** Une ligne par son identifiant (`undefined` : pas là ; `null` : la table manque). */
export async function ligneIci<T extends object>(supabase: Supabase, lieu: string, id: string): Promise<Partial<T> | null | undefined> {
  return enTable(
    "salon · un message",
    () => supabase.from(EVENEMENTS).select("fiche").eq("lieu", lieu).eq("id", id).maybeSingle(),
    (data) => (data ? (ficheDe(ficheDe(data).fiche) as Partial<T>) : undefined),
  );
}

/** Les lieux sous `prefixe/` où quelque chose s'est dit après `apres` (ms). `null` si la table manque. */
export async function lieuxAvecLignes(supabase: Supabase, prefixe: string, apres: number): Promise<Set<string> | null> {
  const debut = `${prefixe}/`;
  return enTable(
    "salons · où l'on a parlé",
    () => supabase.from(EVENEMENTS).select("lieu").like("lieu", `${debut}%`).gt("le", apres).limit(2000),
    (data) => new Set(lignes(data).map((x) => s(x.lieu)).filter((l) => l.startsWith(debut))),
  );
}

/** Les lignes d'un lieu d'avant `avant` (ms) s'en vont. `null` si la table manque. */
export async function effacerLignesAvant(supabase: Supabase, lieu: string, avant: number): Promise<true | null> {
  return enTable("salon · ménage", () => supabase.from(EVENEMENTS).delete().eq("lieu", lieu).lt("le", avant), () => true as const);
}

/** (pour les essais : oublier qu'une table manquait) */
export const _oublierAbsence = () => {
  absenteJusqua = 0;
};
