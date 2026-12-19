// 📤 (lots AM6 et AM7) La photo d'un post partagé, servie depuis notre adresse (la page sans compte et la vidéo du
// téléphone la lisent sans toucher au stockage). Rien si le lien est mort ou le post retiré.
import { createAdminClient } from "@/lib/supabase/admin";
import { photoDuPartage } from "@/lib/direct/partage-post-serveur";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const octets = await photoDuPartage(createAdminClient(), id).catch(() => null);
  if (!octets) return new Response("Ce post n’est plus là.", { status: 404 });
  return new Response(new Uint8Array(octets), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=300" } });
}
