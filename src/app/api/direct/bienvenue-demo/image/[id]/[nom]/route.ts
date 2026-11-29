// 👋 UN FICHIER D'UNE FIGURINE DE LA DÉMO DE LA BIENVENUE (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo-serveur.ts`).
// Publique (le nouveau venu n'a pas encore de compte), mais seulement le corps, la tête et les expressions des figurines
// de l'essai du visage — jamais une photo ; leurs propriétaires sont d'accord (le propriétaire, le 29 novembre 2026).
//
// GET /api/direct/bienvenue-demo/image/<id>/<nom> → l'image en WebP (le corps : 420 points de large au plus ; une tête :
// 260), gardée une journée.
import { NextResponse } from "next/server";
import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/admin";
import { fichierDeLaDemo } from "@/lib/direct/visage-essai-serveur";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string; nom: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { id, nom } = await params;
  const octets = await fichierDeLaDemo(createAdminClient(), id, nom).catch(() => null);
  if (!octets) return NextResponse.json({ error: "Cette image n’existe pas." }, { status: 404, headers: { "cache-control": "no-store" } });
  const largeur = nom.startsWith("corps") ? 420 : 260;
  const webp = await sharp(octets).resize({ width: largeur, withoutEnlargement: true }).webp({ quality: 86 }).toBuffer().catch(() => null);
  if (!webp) return NextResponse.json({ error: "Cette image n’est pas lisible." }, { status: 404, headers: { "cache-control": "no-store" } });
  return new NextResponse(new Uint8Array(webp), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=86400, s-maxage=86400" } });
}
