/**
 * ⚡ LA FRISE DES MOMENTS, CÔTÉ SERVEUR (phase 1, lot P2 — `docs/univers/suite.md`, 2.1 ; `frise.ts`).
 *
 * Chaque réaction gardée (dans le fil ou dans un salon ouvert, `noterVuAuSalon`) écrit aussi une ligne de
 * `clik_reactions_secondes` : sa maison, la vidéo, sa clé courte, la seconde, la réaction. La frise d'une vidéo se lit en
 * une requête, au lieu d'une lecture de fichier par personne. Une personne garde une ligne par seconde et par réaction.
 *
 * Tant que la migration `20261203090000_clik_reactions_secondes.sql` n'est pas appliquée : rien ne casse, pas de frise.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { signaler } from "@/lib/signaler";
import { calculerFrise, type Frise, type LigneFrise } from "./frise";
import { souvenu, oublier } from "./memoire-courte";
import type { MaisonSalons } from "./salons-ouverts";

type Supabase = ReturnType<typeof createAdminClient>;
const TABLE = "clik_reactions_secondes";
/** les lignes lues pour une vidéo, au plus (les plus récentes) */
const LIGNES_MAX = 3000;
/** une frise relue au plus toutes les 30 s par serveur (une nouvelle réaction l'oublie sur ce serveur) */
const GARDEE_MS = 30_000;

let absenteJusqua = 0;
function absente(error: unknown): boolean {
  const e = (error ?? {}) as { code?: unknown; message?: unknown };
  if (e.code === "42P01" || e.code === "PGRST205" || /does not exist|could not find the table/i.test(String(e.message ?? ""))) {
    absenteJusqua = Date.now() + 60_000;
    return true;
  }
  return false;
}

/** Ma réaction à sa seconde, pour la frise (une panne est signalée, jamais bloquante). */
export async function noterALaSeconde(supabase: Supabase, m: MaisonSalons, video: string, q: string, t: number, cle: string, le: number): Promise<void> {
  if (Date.now() < absenteJusqua || !Number.isFinite(t) || t < 0) return;
  const { error } = await supabase.from(TABLE).upsert({ maison: m, video, q, t: Math.floor(t), cle, le }, { onConflict: "maison,video,q,t,cle", ignoreDuplicates: true });
  if (error && !absente(error)) signaler("frise · écrire", error);
  oublier(`frise:${m}:${video}`);
}

/** La frise d'une vidéo (`null` : pas assez de monde, ou la table manque). `exclus` : ceux que je ne veux plus voir. */
export async function friseDeLaVideo(supabase: Supabase, m: MaisonSalons, video: string, exclus: Set<string> = new Set()): Promise<Frise | null> {
  if (Date.now() < absenteJusqua) return null;
  const lignes = await souvenu(`frise:${m}:${video}`, GARDEE_MS, async (): Promise<LigneFrise[]> => {
    const { data, error } = await supabase.from(TABLE).select("q,t,cle").eq("maison", m).eq("video", video).order("le", { ascending: false }).limit(LIGNES_MAX);
    if (error) {
      if (absente(error)) return [];
      throw error;
    }
    return ((Array.isArray(data) ? data : []) as { q?: unknown; t?: unknown; cle?: unknown }[]).map((x) => ({ q: String(x.q ?? ""), t: Number(x.t), cle: String(x.cle ?? "") }));
  }).catch((e: unknown) => {
    signaler("frise · lire", e);
    return [] as LigneFrise[];
  });
  return calculerFrise(exclus.size ? lignes.filter((l) => !exclus.has(l.q)) : lignes);
}
