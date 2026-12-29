// 🥇 Combien de places offertes il reste (`mini-premiers-serveur.ts`), pour l'accueil et l'entrée. Gardé vingt secondes au bord du réseau :
// une page très visitée ne réveille pas le serveur à chaque fois. La place, elle, se vérifie toujours en la prenant.
import { NextResponse } from "next/server";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { offrePremiers } from "@/lib/direct/mini-premiers-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export async function GET() {
  const offre = miniAllumee() ? await offrePremiers(createAdminClient()).catch(() => null) : null;
  return NextResponse.json(offre ?? { total: 0, reste: 0 }, { headers: { "cache-control": offre ? "public, max-age=0, s-maxage=20" : "no-store" } });
}
