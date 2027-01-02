// ⏰ LES RÉVEILS DONT LA PAGE S'EST FERMÉE (`docs/univers/reveil.md` § 7). Appelée par la base, seulement quand un réveil est dû
// (`supabase/migrations/20270102140000_clik_mini_reveils.sql`).
import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { sonnerEnSecours } from "@/lib/direct/mini-reveil-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  return NextResponse.json({ ok: true, partis: await sonnerEnSecours(createAdminClient()) });
}
