/**
 * 👋 LA BIENVENUE EN DÉMO, LE SERVEUR (l'audit UX, lot 2 ; `bienvenue-demo.ts`, `docs/audit-ux.md`, section 15).
 *
 * Ce que la démo montre, lu à chaque fois (elle ne se joue qu'une fois par téléphone) :
 * - **les figurines** : celles de l'essai du visage (`essais-visage/`, `figurinesDeLaDemo`), la sienne d'abord ; leurs
 *   fichiers passent par la route publique de la démo (`/api/direct/bienvenue-demo/image/<id>/<nom>`) : le nouveau venu
 *   n'a pas encore de compte ;
 * - **la vidéo** : celle que l'administrateur a choisie (`bienvenue/demo.json` = { video, debut, gag }), sinon la première
 *   vidéo animaux du jour (puis humour), le moment drôle quelques secondes après l'entrée ;
 * - **le fil** : deux autres vidéos du jour, puis celle de la démo.
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis, jourAvant } from "@/lib/jour-paris";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { lireSelection } from "./selection-serveur";
import { THEMES_DECOUVRIR, type IdTheme } from "./decouvrir";
import { figurinesDeLaDemo } from "./visage-essai-serveur";
import { DEMO_BIENVENUE, type CarteDemo, type DemoBienvenue, type FigurineDemo, type VideoDemo } from "./bienvenue-demo";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const ID_VIDEO = /^[A-Za-z0-9_-]{11}$/;
const CHEMIN_REGLAGE = "bienvenue/demo.json";
type Reglage = { video?: string; titre?: string; debut?: number; gag?: number; le?: string };

/** L'adresse publique d'un fichier d'une figurine de la démo. */
export const adresseDemo = (id: string, nom: string) => `/api/direct/bienvenue-demo/image/${id}/${nom}`;

/**
 * Les vidéos du jour (celles d'hier si la nuit n'est pas passée), thème par thème : la sélection des 15-17 ans, la plus
 * prudente (on ne sait pas encore l'âge du nouveau venu).
 */
async function videosDuJour(supabase: Supabase): Promise<{ theme: IdTheme; id: string; titre: string }[]> {
  const jour = jourParis();
  const l = await Promise.all(
    THEMES_DECOUVRIR.filter((t) => !t.adultes).map(async (t) => {
      const sel = (await lireSelection(supabase, jour, t.id, true).catch(() => null)) ?? (await lireSelection(supabase, jourAvant(jour, 1), t.id, true).catch(() => null));
      return (sel?.videos ?? []).filter((v) => ID_VIDEO.test(s(v.id))).map((v) => ({ theme: t.id, id: s(v.id), titre: s(v.titre) }));
    }),
  );
  return l.flat();
}

/** 👋 La démo : les figurines, le fil, la vidéo. */
export async function demoBienvenue(supabase: Supabase): Promise<DemoBienvenue> {
  const [figs, reglage, videos] = await Promise.all([
    figurinesDeLaDemo(supabase).catch(() => []),
    lireJson<Reglage>(supabase, CHEMIN_REGLAGE).catch(() => ({}) as Reglage),
    videosDuJour(supabase).catch(() => [] as { theme: IdTheme; id: string; titre: string }[]),
  ]);
  const figurines: FigurineDemo[] = figs.slice(0, DEMO_BIENVENUE.fauteuils).map((f) => ({
    id: f.id,
    // (la sienne : Pablito, comme le dit la démo — son prénom de l'essai ne sort pas)
    prenom: f.moi ? "Pablito" : f.prenom,
    moi: f.moi,
    ratio: f.ratio,
    corps: adresseDemo(f.id, f.corps),
    tete: adresseDemo(f.id, f.tete),
    boite: f.boite,
    pivot: f.pivot,
    expressions: Object.fromEntries(Object.entries(f.expressions).map(([e, nom]) => [e, adresseDemo(f.id, nom as string)])),
  }));
  // (la vidéo : celle de l'administrateur, sinon la première vidéo animaux du jour, puis humour)
  const choisie = ID_VIDEO.test(s(reglage.video)) ? s(reglage.video) : "";
  const duJour = videos.find((v) => v.theme === "animaux") ?? videos.find((v) => v.theme === "humour") ?? videos[0];
  const borne = (x: unknown, d: number) => (Number.isFinite(Number(x)) ? Math.max(0, Math.min(DEMO_BIENVENUE.secondesMax, Math.round(Number(x)))) : d);
  const video: VideoDemo | null = choisie
    ? { id: choisie, titre: s(reglage.titre) || videos.find((v) => v.id === choisie)?.titre || "", debut: borne(reglage.debut, 0), gag: borne(reglage.gag, DEMO_BIENVENUE.gagParDefaut) }
    : duJour
      ? { id: duJour.id, titre: duJour.titre, debut: 0, gag: DEMO_BIENVENUE.gagParDefaut }
      : null;
  // (le fil : deux autres vidéos du jour, de deux thèmes différents, puis celle de la démo)
  const autres: CarteDemo[] = [];
  for (const v of videos) {
    if (autres.length >= 2) break;
    if (v.id === video?.id || autres.some((x) => x.theme === v.theme)) continue;
    autres.push({ id: v.id, titre: v.titre, theme: v.theme });
  }
  const themeVideo = (video && videos.find((v) => v.id === video.id)?.theme) || "animaux";
  const cartes: CarteDemo[] = video ? [...autres, { id: video.id, titre: video.titre, theme: themeVideo }] : autres;
  return { figurines, cartes, video };
}

/** ⚙️ (l'administrateur) la vidéo de la démo : un lien YouTube (ou son identifiant), où elle commence, le moment drôle. */
export async function reglerVideoDemo(supabase: Supabase, p: Record<string, unknown>): Promise<{ ok?: true; error?: string; reglage?: Reglage }> {
  const brut = s(p.video);
  if (!brut) {
    await ecrireJson(supabase, CHEMIN_REGLAGE, { le: new Date().toISOString() });
    return { ok: true, reglage: {} };
  }
  const id = /(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/.exec(brut)?.[1] ?? (ID_VIDEO.test(brut) ? brut : "");
  if (!id) return { error: "Ce lien YouTube n’est pas lisible." };
  const n = (x: unknown) => Math.max(0, Math.min(DEMO_BIENVENUE.secondesMax, Math.round(Number(x) || 0)));
  const reglage: Reglage = { video: id, ...(s(p.titre) ? { titre: s(p.titre).slice(0, 120) } : {}), debut: n(p.debut), gag: n(p.gag) || DEMO_BIENVENUE.gagParDefaut, le: new Date().toISOString() };
  if (!(await ecrireJson(supabase, CHEMIN_REGLAGE, reglage))) return { error: "Ça n’a pas marché. Réessaie." };
  return { ok: true, reglage };
}
/** (l'administrateur) le réglage actuel. */
export const reglageVideoDemo = (supabase: Supabase) => lireJson<Reglage>(supabase, CHEMIN_REGLAGE).catch(() => ({}) as Reglage);
