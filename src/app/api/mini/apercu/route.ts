/** 🔗 L'image que montre un lien dans WhatsApp : une surprise floutée (`?s=`, jamais la scène), ou un Mini-moi envoyé à un ami (`?l=`). */
import { createAdminClient } from "@/lib/supabase/admin";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { apercuLettre } from "@/lib/direct/mini-lettres-serveur";
import { apercuSurprise } from "@/lib/direct/mini-amis-serveur";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const lettre = q.get("l");
  const supabase = createAdminClient();
  const x = !miniAllumee() ? null : lettre ? await apercuLettre(supabase, lettre) : await apercuSurprise(supabase, q.get("s") ?? "");
  if (!x) return new Response("Introuvable", { status: 404 });
  return new Response(new Uint8Array(x.image), { headers: { "content-type": "image/jpeg", "x-robots-tag": "noindex", "cache-control": "public, max-age=3600" } });
}
