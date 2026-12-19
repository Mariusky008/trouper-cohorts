// 📤 (lots AM6 et AM7) La figurine de qui partage, en PNG, servie depuis notre adresse (même origine : le canevas de la
// vidéo de 8 s peut la dessiner et la filmer). Rien si le lien est mort.
import { createAdminClient } from "@/lib/supabase/admin";
import { lirePartage } from "@/lib/direct/partage-post-serveur";
import { octetsDeFigurine } from "@/lib/og/figurine-apercu";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const x = await lirePartage(supabase, id).catch(() => null);
  const png = x ? await octetsDeFigurine(supabase, x.hote.figurine, 900) : null;
  if (!png) return new Response("Pas de figurine.", { status: 404 });
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "public, max-age=300" } });
}
