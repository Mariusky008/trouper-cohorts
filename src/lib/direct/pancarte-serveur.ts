/**
 * 🪧 LA PANCARTE PLANTÉE À LA SECONDE, CÔTÉ SERVEUR (phase 1, lot P3 — `docs/univers/suite.md`, 2.2 ; `pancarte.ts`).
 *
 * Une fiche par personne et par vidéo : `decouvrir/pancartes/<maison>/<vidéo>/<q>.json` = { q, h, prenom, figurine,
 * texte, t, le, signale } — son prénom et sa figurine gardés au moment où elle l'a plantée. Jamais réécrite : on l'efface,
 * et on peut en planter une autre. Les pancartes d'une vidéo sont relues au plus toutes les 30 s par serveur (planter,
 * effacer ou signaler l'oublie sur ce serveur) : aucune relecture en boucle.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import type { Habitant } from "./habitant";
import { SEAU_FIGURINES, ecrireJson, lireJson, prochesDe } from "./ma-figurine-serveur";
import { souvenu, oublier } from "./memoire-courte";
import { PANCARTE, texteDePancarte, PHRASES_PANCARTE, type PancarteVue } from "./pancarte";
import type { MaisonSalons } from "./salons-ouverts";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T = object> = T & { error?: string; statut?: number; refus?: string };
export type FichePancarte = { q?: string; h?: string; prenom?: string; figurine?: string | null; texte?: string; t?: number; le?: number; signale?: string[] };

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const ID_Q = /^[A-Za-z0-9_-]{4,16}$/;
const GARDEES_MS = 30_000;
const dossier = (m: MaisonSalons, video: string) => `decouvrir/pancartes/${m}/${video}`;
const cleMemoire = (m: MaisonSalons, video: string) => `pancartes:${m}:${video}`;

/** Toutes les fiches d'une vidéo (gardées 30 s sur ce serveur). */
export async function fichesDeLaVideo(supabase: Supabase, m: MaisonSalons, video: string): Promise<FichePancarte[]> {
  return souvenu(cleMemoire(m, video), GARDEES_MS, async () => {
    const { data } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(m, video), { limit: 200, sortBy: { column: "name", order: "asc" } });
    const noms = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => /^[A-Za-z0-9_-]{4,16}\.json$/.test(n));
    const fiches = await Promise.all(noms.map((n) => lireJson<FichePancarte>(supabase, `${dossier(m, video)}/${n}`).catch(() => ({}) as FichePancarte)));
    return fiches.filter((f) => s(f.q) && s(f.texte) && Number.isFinite(Number(f.t)));
  });
}

/** Les pancartes d'une vidéo, pour moi : sans ceux que je ne veux plus voir, ni celles signalées (par moi, ou par trois). */
export async function pancartesDeLaVideo(supabase: Supabase, moi: Habitant, m: MaisonSalons, video: string, o: { q: string; caches: Set<string> }): Promise<PancarteVue[]> {
  const fiches = (await fichesDeLaVideo(supabase, m, video))
    .filter((f) => !o.caches.has(s(f.q)))
    .filter((f) => {
      const sig = Array.isArray(f.signale) ? f.signale : [];
      return !sig.includes(o.q) && sig.length < PANCARTE.seuilSignalements;
    })
    .sort((a, b) => Number(b.le) - Number(a.le))
    .slice(0, PANCARTE.parVideo);
  if (!fiches.length) return [];
  const proches = fiches.some((f) => s(f.q) !== o.q) ? await prochesDe(supabase, moi.id).catch(() => new Set<string>()) : new Set<string>();
  return fiches
    .map((f) => ({
      q: s(f.q),
      prenom: s(f.q) === o.q ? "Toi" : s(f.prenom) || "Quelqu’un",
      figurine: f.figurine ? s(f.figurine) : null,
      texte: s(f.texte),
      t: Math.max(0, Math.floor(Number(f.t))),
      le: Number(f.le) || 0,
      moi: s(f.q) === o.q,
      proche: proches.has(s(f.h)),
    }))
    .sort((a, b) => a.t - b.t || a.le - b.le);
}

/** 🪧 Planter ma pancarte à cette seconde (une par vidéo, jamais réécrite). */
export async function planterPancarte(
  supabase: Supabase,
  m: MaisonSalons,
  video: { id: string; duree: number },
  qui: { q: string; h: string; prenom: string; figurine: string | null },
  p: { texte: unknown; t: unknown; accord: unknown },
  maintenant = Date.now(),
): Promise<Resultat<{ pancarte?: PancarteVue }>> {
  if (p.accord !== true) return { error: "Il nous faut ton accord pour planter ta pancarte.", statut: 400 };
  const t = Number(p.t);
  if (typeof p.t !== "number" || !Number.isFinite(t) || t < 0 || t > Math.max(video.duree, 0) + 5) return { error: "À quel moment de la vidéo ?", statut: 400 };
  const x = texteDePancarte(p.texte);
  if ("refus" in x) return { error: PHRASES_PANCARTE.refus(x.refus), statut: 400, refus: x.refus };
  const chemin = `${dossier(m, video.id)}/${qui.q}.json`;
  const deja = await lireJson<FichePancarte>(supabase, chemin).catch(() => ({}) as FichePancarte);
  if (s(deja.texte)) return { error: PHRASES_PANCARTE.dejaPlantee, statut: 409 };
  const fiche: FichePancarte = { q: qui.q, h: qui.h, prenom: qui.prenom, figurine: qui.figurine, texte: x.texte, t: Math.floor(t), le: maintenant, signale: [] };
  if (!(await ecrireJson(supabase, chemin, fiche))) return { error: "Ça n’a pas marché. Réessaie.", statut: 502 };
  oublier(cleMemoire(m, video.id));
  return { pancarte: { q: qui.q, prenom: "Toi", figurine: qui.figurine, texte: x.texte, t: Math.floor(t), le: maintenant, moi: true, proche: false } };
}

/** 🗑️ Effacer ma pancarte : elle disparaît pour tout le monde. */
export async function effacerPancarte(supabase: Supabase, m: MaisonSalons, video: string, q: string): Promise<Resultat<{ ok?: true }>> {
  await supabase.storage
    .from(SEAU_FIGURINES)
    .remove([`${dossier(m, video)}/${q}.json`])
    .then(
      () => undefined,
      () => undefined,
    );
  oublier(cleMemoire(m, video));
  return { ok: true };
}

/** 🚩 Signaler une pancarte : elle ne passe plus chez moi ; à trois personnes, chez personne ; l'administrateur la voit. */
export async function signalerPancarte(supabase: Supabase, m: MaisonSalons, video: string, auteur: { q: string; h: string }, de: unknown, maintenant = Date.now()): Promise<Resultat<{ ok?: true; cache?: boolean }>> {
  const q = s(de);
  if (!ID_Q.test(q) || q === auteur.q) return { error: "Quelle pancarte ?", statut: 400 };
  const chemin = `${dossier(m, video)}/${q}.json`;
  const f = await lireJson<FichePancarte>(supabase, chemin).catch(() => ({}) as FichePancarte);
  if (!s(f.texte)) return { error: "Cette pancarte n’est plus là.", statut: 404 };
  const signale = [...new Set([...(Array.isArray(f.signale) ? f.signale : []), auteur.q])];
  await ecrireJson(supabase, chemin, { ...f, signale });
  // (pour l'administrateur, avec ceux des salons : `/admin/humain/salons`)
  await ecrireJson(supabase, `decouvrir/signalements/${q}/${maintenant}-${auteur.q}.json`, {
    le: maintenant,
    motif: "pancarte",
    salon: `pancarte:${video}`,
    maison: m,
    q,
    h: s(f.h),
    prenom: s(f.prenom),
    auteur,
    texte: s(f.texte),
    ecrit: chemin,
  });
  oublier(cleMemoire(m, video));
  return { ok: true, cache: signale.length >= PANCARTE.seuilSignalements };
}
