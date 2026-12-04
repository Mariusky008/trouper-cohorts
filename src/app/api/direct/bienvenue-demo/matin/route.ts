// 🌅 LA PHOTO DU MATIN DE LA DÉMO DE LA BIENVENUE (🎬 4 décembre 2026, v6 ; `lib/direct/bienvenue-demo-serveur.ts`).
// Publique (le nouveau venu n'a pas encore de compte) : la seule photo que la démo montre, celle de l'héroïne, déposée par
// l'administrateur avec son accord.
//
// GET /api/direct/bienvenue-demo/matin → la photo en WebP (600 points de large au plus), gardée une journée ; sinon 404.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { photoMatinDemo } from "@/lib/direct/bienvenue-demo-serveur";

export const dynamic = "force-dynamic";

export async function GET() {
  const webp = await photoMatinDemo(createAdminClient()).catch(() => null);
  if (!webp) return NextResponse.json({ error: "Pas de photo du matin." }, { status: 404, headers: { "cache-control": "no-store" } });
  return new NextResponse(new Uint8Array(webp), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=86400, s-maxage=86400" } });
}
