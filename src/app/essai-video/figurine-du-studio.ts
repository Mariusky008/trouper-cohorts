// 🎥 LA FIGURINE DU STUDIO (l'essai `/essai-video` et « ＋ Créer » du fil des figurines, `/collection/creer-video`) : sa
// figurine vivante (le cookie d'habitant), sa pièce, son visage animé ; sans compte ou sans base, la figurine de
// démonstration. FICHIER SERVEUR.
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant, type Habitant } from "@/lib/direct/habitant";
import { figurineVivante } from "@/lib/direct/expressions-figurine-serveur";
import { lireSaPiece, sceneDeLaMaison } from "@/lib/direct/ma-maison-serveur";
import { IMAGES_DEMO } from "@/lib/direct/ma-figurine";
import { sonVisageAnime } from "@/lib/direct/visage-anime-serveur";
import type { FigurineStudio } from "./studio";

export async function figurineDuStudio(): Promise<{ fig: FigurineStudio; moi: Habitant | null }> {
  let fig: FigurineStudio = { genre: "demo", neutre: IMAGES_DEMO.neutre, parle: IMAGES_DEMO.parle };
  let moi: Habitant | null = null;
  try {
    const supabase = createAdminClient();
    moi = await habitantCourant(supabase);
    if (moi) {
      const [vivante, piece, anime] = await Promise.all([figurineVivante(supabase, moi.id).catch(() => null), lireSaPiece(supabase, moi.id).catch(() => null), sonVisageAnime(supabase, moi.id).catch(() => null)]);
      const scene = piece ? await sceneDeLaMaison(supabase, piece).catch(() => null) : null;
      if (vivante) fig = { genre: "vivante", v: vivante, fond: scene ? { src: scene.panorama.src, x: scene.centre.x } : null, anime: anime?.tetes ?? {}, ...(anime?.debout ? { debout: anime.debout } : {}) };
    }
  } catch {
    // (pas de base : la figurine de démonstration)
  }
  return { fig, moi };
}

/**
 * ⚡ (8 décembre 2026, « il faut que ce soit immédiat ») seulement : a-t-il sa figurine vivante sur ce téléphone ? Pour les
 * pages qui n'ont pas besoin de sa pièce ni de son visage animé (commenter une vidéo du jour) : deux lectures au lieu de six.
 */
export async function aSaFigurineVivante(): Promise<boolean> {
  try {
    const supabase = createAdminClient();
    const moi = await habitantCourant(supabase);
    return Boolean(moi && (await figurineVivante(supabase, moi.id).catch(() => null)));
  } catch {
    return false;
  }
}
