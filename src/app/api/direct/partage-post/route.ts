// 📤 PARTAGER UN DE MES POSTS HORS DE CLIKME (lot AM6 ; `lib/direct/partage-post-serveur.ts`).
//
// POST { photo }  → { ok, id } : le partage gardé (60 jours) ; le lien est `/post/<id>` (lot AM7)
// POST { id, conversation: true|false } → { ok, conversation } : 💬 (lot F5) avec ou sans la conversation
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { changerConversation, creerPartage } from "@/lib/direct/partage-post-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Pas de Mini-moi sur ce téléphone." }, { status: 401, headers: sansCache });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!p) return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: sansCache });
  if (typeof p.conversation === "boolean") {
    const c = await changerConversation(supabase, moi, p.id, p.conversation);
    if (c.error) return NextResponse.json({ error: c.error }, { status: c.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, conversation: c.conversation ?? [] }, { headers: sansCache });
  }
  const r = await creerPartage(supabase, moi, p.photo);
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
  return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
}
