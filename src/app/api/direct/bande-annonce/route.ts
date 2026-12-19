// 🎬 LA BANDE-ANNONCE DE L'INVITATION (lot AM2 ; `lib/direct/bande-annonce-serveur.ts`).
//
// POST { pour, repliques, mini? }  → { ok, id, table } : l'invitation gardée ; le lien est `/bande/<table>/a/<id>`
// GET                        → { minis } : 📰 (lot F4) mes Mini-moi qui peuvent inviter (moi, rit, ange, demon)
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { creerBandeAnnonce, minisPourInviter } from "@/lib/direct/bande-annonce-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Pas de Mini-moi sur ce téléphone." }, { status: 401, headers: sansCache });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!p) return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: sansCache });
  const r = await creerBandeAnnonce(supabase, moi, p.pour, p.repliques, Date.now(), p.mini);
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
  return NextResponse.json({ ok: true, id: r.id, table: r.table }, { headers: sansCache });
}

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Pas de Mini-moi sur ce téléphone." }, { status: 401, headers: sansCache });
  return NextResponse.json({ minis: await minisPourInviter(supabase, moi.id).catch(() => ({})) }, { headers: sansCache });
}
