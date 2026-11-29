// 📸 L'IMAGE D'UN MOMENT ENVOYÉ (les grands moments, lot R3) : `/api/direct/moment/<id>/image` — l'image story (JPEG), telle
// qu'elle a été fabriquée ; publique (c'est l'aperçu du lien dans WhatsApp), à une adresse qui ne change pas. Inconnu ou
// de plus de trente jours : 404.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { imageDeMoment } from "@/lib/direct/moment-partage-serveur";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const image = await imageDeMoment(createAdminClient(), (await params).id).catch(() => null);
  if (!image) return NextResponse.json({ error: "Ce moment s’est effacé." }, { status: 404, headers: { "cache-control": "no-store" } });
  // (⚡ audit UX, lot 4 : en JPEG depuis le 29 novembre 2026 ; les moments d'avant restent en PNG)
  const jpeg = image[0] === 0xff && image[1] === 0xd8;
  return new NextResponse(new Uint8Array(image), { headers: { "content-type": jpeg ? "image/jpeg" : "image/png", "cache-control": "public, max-age=86400, immutable", "content-disposition": `inline; filename="clikme-moment.${jpeg ? "jpg" : "png"}"` } });
}
