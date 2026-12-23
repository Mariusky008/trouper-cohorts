/** 📺 Un moment d'une vidéo du jour, relayé : le téléphone peut alors le mettre dans son image (`mini-jour-serveur.ts`). */
import { createAdminClient } from "@/lib/supabase/admin";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { momentDuJour } from "@/lib/direct/mini-jour-serveur";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const image = miniAllumee() ? await momentDuJour(createAdminClient(), q.get("v") ?? "", Number(q.get("n") ?? 0)).catch(() => null) : null;
  if (!image) return new Response("Introuvable", { status: 404 });
  return new Response(new Uint8Array(image), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
}
