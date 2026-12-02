// 🎥 L'ESSAI « MA FIGURINE À L'ÉCRAN » (2 décembre 2026, le propriétaire : « j'aurais aimé que ce fil soit comme des
// vidéos YouTube, mais à la place des gens ce sont des figurines ») — une page d'essai, liée de nulle part, pour voir si la
// figurine suit bien le visage sur un iPhone, et s'enregistrer en vidéo verticale avec sa vraie voix.
//
// Sa figurine (le cookie d'habitant) dans sa pièce ; sans compte sur ce navigateur, la figurine de démonstration (celle du
// propriétaire). Le visage ne quitte jamais le téléphone, la vidéo n'est envoyée nulle part.
import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { figurineVivante } from "@/lib/direct/expressions-figurine-serveur";
import { lireSaPiece, sceneDeLaMaison } from "@/lib/direct/ma-maison-serveur";
import { IMAGES_DEMO } from "@/lib/direct/ma-figurine";
import { sonVisageAnime } from "@/lib/direct/visage-anime-serveur";
import { StudioFigurine, type FigurineStudio } from "./studio";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Ma figurine à l’écran — essai", robots: { index: false, follow: false } };

export default async function PageEssaiVideo() {
  let fig: FigurineStudio = { genre: "demo", neutre: IMAGES_DEMO.neutre, parle: IMAGES_DEMO.parle };
  try {
    const supabase = createAdminClient();
    const moi = await habitantCourant(supabase);
    if (moi) {
      const [vivante, piece, anime] = await Promise.all([figurineVivante(supabase, moi.id).catch(() => null), lireSaPiece(supabase, moi.id).catch(() => null), sonVisageAnime(supabase, moi.id).catch(() => null)]);
      const scene = piece ? await sceneDeLaMaison(supabase, piece).catch(() => null) : null;
      if (vivante) fig = { genre: "vivante", v: vivante, fond: scene ? { src: scene.panorama.src, x: scene.centre.x } : null, anime: anime?.tetes ?? {}, ...(anime?.debout ? { debout: anime.debout } : {}) };
    }
  } catch {
    // (pas de base : la figurine de démonstration)
  }
  return <StudioFigurine fig={fig} />;
}
