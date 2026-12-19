// 🧍 LES POSES DE SCÈNE (lot SM2 de la scène du jour, `docs/univers/scene-du-jour.md` § 6 ;
// `lib/direct/poses-figurine-serveur.ts`) : ses six poses (debout, assise, qui danse, une tasse, les bras levés, affalée),
// faites une fois, en fond, pendant qu'il a l'onglet Figurines ouvert.
//
// POST → { fait?, reste } : un passage, une image (la prochaine pose qui manque ; « debout » d'abord)
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { fabriquerPoseDeScene } from "@/lib/direct/poses-figurine-serveur";

export const dynamic = "force-dynamic";
// (une image : une minute environ)
export const maxDuration = 300;

const sansCache = { "cache-control": "private, no-store" };

export async function POST() {
  const avant = Date.now() + maxDuration * 1000 - 20_000;
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Crée d’abord ton Mini-moi." }, { status: 401, headers: sansCache });
  const r = await fabriquerPoseDeScene(supabase, moi.id, avant);
  return NextResponse.json({ ok: !r.erreur, ...(r.fait ? { fait: r.fait } : {}), reste: r.reste }, { headers: sansCache });
}
