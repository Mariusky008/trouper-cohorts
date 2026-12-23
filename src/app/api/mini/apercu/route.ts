/** 🔗 L'image que montre le lien d'une surprise dans WhatsApp : floutée (`mini-amis-serveur.ts`), jamais la scène. */
import { createAdminClient } from "@/lib/supabase/admin";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { apercuSurprise } from "@/lib/direct/mini-amis-serveur";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const x = miniAllumee() ? await apercuSurprise(createAdminClient(), new URL(request.url).searchParams.get("s") ?? "") : null;
  if (!x) return new Response("Introuvable", { status: 404 });
  return new Response(new Uint8Array(x.image), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=3600" } });
}
