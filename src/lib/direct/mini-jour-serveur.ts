/**
 * 📺 LE PETIT CLIKME — LA VIDÉO DU JOUR (lot MC7) : quatre vidéos de la sélection du jour (celle des moins de 18 ans : on ne
 * demande pas l'âge ici), et quatre moments de chacune, les images que YouTube donne lui-même. Son Mini-moi les commente.
 */
import sharp from "sharp";
import type { createAdminClient } from "@/lib/supabase/admin";
import { filDuVisiteur } from "./fil-videos-serveur";
import { MOMENTS_DU_JOUR, type VideoDuJour } from "./mini-clikme";

const MOMENTS = ["hqdefault", "hq1", "hq2", "hq3"] as const;

/** (chaque image redemande la sélection : gardée cinq minutes) */
let gardees: { le: number; videos: VideoDuJour[] } | null = null;
export async function videosDuJourMini(supabase: ReturnType<typeof createAdminClient>): Promise<VideoDuJour[]> {
  if (gardees && Date.now() - gardees.le < 5 * 60_000) return gardees.videos;
  const { fil } = await filDuVisiteur(supabase);
  const videos = fil.cartes
    .filter((c) => !c.figurine && !c.hauteur)
    .slice(0, 4)
    .map((c) => ({ id: c.id, titre: c.titre, chaine: c.chaine }));
  if (videos.length) gardees = { le: Date.now(), videos };
  return videos;
}
/** L'image d'un moment, sans ses bandes noires ; rien si la vidéo n'est pas de la sélection du jour. */
export async function momentDuJour(supabase: ReturnType<typeof createAdminClient>, id: string, n: number): Promise<Buffer | null> {
  if (!/^[\w-]{6,20}$/.test(id) || !Number.isInteger(n) || n < 0 || n >= MOMENTS_DU_JOUR) return null;
  if (!(await videosDuJourMini(supabase)).some((v) => v.id === id)) return null;
  const base = (process.env.YOUTUBE_MINIATURE_BASE || "").trim() || "https://i.ytimg.com";
  const r = await fetch(`${base}/vi/${id}/${MOMENTS[n]}.jpg`, { signal: AbortSignal.timeout(5000) }).catch(() => null);
  if (!r?.ok) return null;
  return sharp(Buffer.from(await r.arrayBuffer()))
    .resize(960, 540, { fit: "cover" })
    .jpeg({ quality: 84 })
    .toBuffer()
    .catch(() => null);
}
