// 📅 LES ABONNEMENTS DU PETIT CLIKME, CHAQUE MATIN (`lib/direct/mini-abo-serveur.ts`) : les crédits du mois qui commence, et l'e-mail
// qui prévient trois jours avant le paiement. Tant que personne n'est abonné, il ne fait rien.
import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { veillerSurLesAbos } from "@/lib/direct/mini-abo-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  return NextResponse.json({ ok: true, ...(await veillerSurLesAbos(createAdminClient(), { fin: Date.now() + 45_000 })) });
}
