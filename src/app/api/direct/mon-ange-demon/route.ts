// 😇😈 (lot AD7) Son ange et son démon se fabriquent tout seuls : son téléphone, dans Découvrir, demande ici où ils en
// sont, et la fabrique avance d'un cran (au plus une fois toutes les 20 s, 10 nouveaux départs par jour au plus).
// POST → { etat: "fait" | "en-cours" | "attente" | "sans", angeDemon? } (angeDemon quand c'est fait).
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { avancerMonAngeDemon, monAngeEtMonDemon } from "@/lib/direct/ange-demon-fabrique-serveur";
import { oublier } from "@/lib/direct/memoire-courte";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const sansCache = { "cache-control": "private, no-store" };

export async function POST() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ etat: "sans" }, { headers: sansCache });
  const etat = await avancerMonAngeDemon(supabase, moi.id).catch(() => "attente" as const);
  if (etat !== "fait") return NextResponse.json({ etat }, { headers: sansCache });
  oublier(`ange-demon:${moi.id}`);
  const angeDemon = await monAngeEtMonDemon(supabase, moi.id).catch(() => null);
  return NextResponse.json({ etat, ...(angeDemon ? { angeDemon } : {}) }, { headers: sansCache });
}
