// 👀 LA SCÈNE FILMÉE (« Ma vidéo » qui comprend la scène, lot L2 ; `lib/direct/scene-filmee-serveur.ts`,
// `docs/univers/ma-video-scene.md`).
//
// POST { images: [dataURL JPEG, 1 à 3] } → { scene } : ce que voit sa figurine, où la poser, le rush de départ, trois
//   répliques ; ou { error } (429 : assez pour aujourd'hui ; 503 : pas branchée ; 502 : rien de lisible). Rien n'est gardé.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { PHRASES_SCENE } from "@/lib/direct/scene-filmee";
import { imagesRecues, regarderLaScene } from "@/lib/direct/scene-filmee-serveur";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
const sansCache = { "cache-control": "private, no-store" };

export async function POST(req: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Crée d’abord ton Mini-moi." }, { status: 403, headers: sansCache });
  const corps = (await req.json().catch(() => null)) as { images?: unknown } | null;
  const images = imagesRecues(corps?.images);
  if (!images) return NextResponse.json({ error: "Images illisibles." }, { status: 400, headers: sansCache });
  const r = await regarderLaScene(supabase, moi, images);
  if ("scene" in r) return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  const [statut, error] =
    r.erreur === "plus-aujourdhui" ? [429, PHRASES_SCENE.plusAujourdhui] : r.erreur === "pas-branchee" ? [503, PHRASES_SCENE.rate] : [502, PHRASES_SCENE.rate];
  return NextResponse.json({ error }, { status: statut, headers: sansCache });
}
