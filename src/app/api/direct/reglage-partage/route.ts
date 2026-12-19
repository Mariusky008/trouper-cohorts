// 💬 (lot F5) MON RÉGLAGE DE PARTAGE (`lib/direct/reglage-partage-serveur.ts`).
//
// GET          → { oui: boolean | null, demander } : `demander`, seulement un adulte qui n'a pas encore répondu
// POST { oui } → { ok, oui }
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { direMonReglagePartage, monReglagePartage } from "@/lib/direct/reglage-partage-serveur";
import { sesDixHuitAns } from "@/lib/direct/majorite-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Pas de Mini-moi sur ce téléphone." }, { status: 401, headers: sansCache });
  const [oui, adulte] = await Promise.all([monReglagePartage(supabase, moi.id), sesDixHuitAns(supabase, moi.id).catch(() => null)]);
  // (un 15-17 ans : ni question ni réglage, ses réponses ne sortent jamais)
  return NextResponse.json({ oui: adulte === true ? oui : null, demander: adulte === true && oui === null }, { headers: sansCache });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Pas de Mini-moi sur ce téléphone." }, { status: 401, headers: sansCache });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if ((await sesDixHuitAns(supabase, moi.id).catch(() => null)) !== true) return NextResponse.json({ error: "Réservé aux 18 ans et plus." }, { status: 403, headers: sansCache });
  const r = await direMonReglagePartage(supabase, moi.id, p?.oui);
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
  return NextResponse.json({ ok: true, oui: r.oui }, { headers: sansCache });
}
