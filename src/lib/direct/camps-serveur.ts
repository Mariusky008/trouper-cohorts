/**
 * ⚖️ CHOISIR SON CAMP, CÔTÉ SERVEUR (phase 1, lot P4 — `docs/univers/suite.md`, 2.3 ; `camps.ts`).
 *
 * Une fiche par personne et par vidéo : `decouvrir/camps/<maison>/<vidéo>/<q>.json` = { q, h, prenom, figurine, camp, le }
 * — son prénom et sa figurine gardés au moment du choix. On peut changer de camp (la fiche est remplacée). Les camps
 * d'une vidéo sont relus au plus toutes les 30 s par serveur (un choix l'oublie sur ce serveur) : aucune relecture en
 * boucle. « Mes camps » (privé) : `<h>/mes-camps.json`.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, ecrireJson, lireJson, prochesDe } from "./ma-figurine-serveur";
import { souvenu, oublier } from "./memoire-courte";
import { CAMPS_REGLES, campValide, campsDuTheme, type CampsVus, type DansLeCamp } from "./camps";
import type { MaisonSalons } from "./salons-ouverts";

type Supabase = ReturnType<typeof createAdminClient>;
export type FicheCamp = { q?: string; h?: string; prenom?: string; figurine?: string | null; camp?: number; le?: number };
/** (`th` : le thème de la vidéo, gardé depuis le 6 décembre 2026 pour le portrait de la figurine) */
export type MesCamps = { l?: { video: string; titre: string; camp: 1 | 2; texte: string; le: number; th?: string }[] };

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const GARDES_MS = 30_000;
const dossier = (m: MaisonSalons, video: string) => `decouvrir/camps/${m}/${video}`;
const cleMemoire = (m: MaisonSalons, video: string) => `camps:${m}:${video}`;

export async function fichesDeLaVideo(supabase: Supabase, m: MaisonSalons, video: string): Promise<FicheCamp[]> {
  return souvenu(cleMemoire(m, video), GARDES_MS, async () => {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(m, video), { limit: 300, sortBy: { column: "name", order: "asc" } });
    const noms = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => /^[A-Za-z0-9_-]{4,16}\.json$/.test(n));
    const fiches = await Promise.all(noms.map((n) => lireJson<FicheCamp>(supabase, `${dossier(m, video)}/${n}`).catch(() => ({}) as FicheCamp)));
    return fiches.filter((f) => s(f.q) && campValide(f.camp));
  });
}

/** Les camps d'une vidéo pour moi (son thème en a) : les têtes de chaque côté, mes proches d'abord ; mon camp. */
export async function campsDeLaVideo(supabase: Supabase, h: string, m: MaisonSalons, video: { id: string; theme: string }, o: { q: string; caches: Set<string> }): Promise<CampsVus | null> {
  const c = campsDuTheme(video.theme);
  if (!c) return null;
  const fiches = (await fichesDeLaVideo(supabase, m, video.id)).filter((f) => !o.caches.has(s(f.q)));
  const proches = fiches.some((f) => s(f.q) !== o.q) ? await prochesDe(supabase, h).catch(() => new Set<string>()) : new Set<string>();
  const cote = (n: 1 | 2): DansLeCamp[] =>
    fiches
      .filter((f) => f.camp === n)
      .map((f) => ({ q: s(f.q), prenom: s(f.q) === o.q ? "Toi" : s(f.prenom) || "Quelqu’un", figurine: f.figurine ? s(f.figurine) : null, proche: proches.has(s(f.h)), moi: s(f.q) === o.q, le: Number(f.le) || 0 }))
      .sort((a, b) => Number(b.moi) - Number(a.moi) || Number(b.proche) - Number(a.proche) || b.le - a.le)
      .slice(0, CAMPS_REGLES.tetes)
      .map((x) => ({ q: x.q, prenom: x.prenom, figurine: x.figurine, proche: x.proche, moi: x.moi }));
  const mien = campValide(fiches.find((f) => s(f.q) === o.q)?.camp);
  return { question: c.question, cotes: [{ ...c.camps[0], qui: cote(1) }, { ...c.camps[1], qui: cote(2) }], ...(mien ? { mien } : {}) };
}

/** ⚖️ Choisir (ou changer) son camp ; gardé aussi dans « Mes camps », privé. */
export async function choisirCamp(
  supabase: Supabase,
  m: MaisonSalons,
  video: { id: string; theme: string; titre: string },
  qui: { q: string; h: string; prenom: string; figurine: string | null },
  camp: unknown,
  maintenant = Date.now(),
): Promise<{ ok?: true; error?: string; statut?: number }> {
  const c = campsDuTheme(video.theme);
  if (!c) return { error: "Pas de camps pour cette vidéo.", statut: 404 };
  const n = campValide(camp);
  if (!n) return { error: "Quel camp ?", statut: 400 };
  const fiche: FicheCamp = { q: qui.q, h: qui.h, prenom: qui.prenom, figurine: qui.figurine, camp: n, le: maintenant };
  if (!(await ecrireJson(supabase, `${dossier(m, video.id)}/${qui.q}.json`, fiche))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  oublier(cleMemoire(m, video.id));
  const mes = await lireJson<MesCamps>(supabase, `${qui.h}/mes-camps.json`).catch(() => ({}) as MesCamps);
  const l = (Array.isArray(mes.l) ? mes.l : []).filter((x) => x.video !== video.id);
  await ecrireJson(supabase, `${qui.h}/mes-camps.json`, { l: [{ video: video.id, titre: video.titre, camp: n, texte: c.camps[n - 1].texte, le: maintenant, th: video.theme }, ...l].slice(0, CAMPS_REGLES.mesCamps) }).catch(() => false);
  return { ok: true };
}
