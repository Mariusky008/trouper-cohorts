/** ↩️ Renoncer à un achat (`mini-retractation-serveur.ts`). POST {nom, email, achat, jour} rend `numero`, `quand`, `email`. Sans compte. */
import { NextResponse } from "next/server";
import { renoncer } from "@/lib/direct/mini-retractation-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "inconnue";
  try {
    const r = await renoncer(createAdminClient(), p ?? {}, ip);
    return "erreur" in r ? NextResponse.json({ error: r.erreur }, { status: r.statut }) : NextResponse.json({ ok: true, ...r });
  } catch (e) {
    console.error("[mini] rétractation", e instanceof Error ? e.message : String(e));
    return NextResponse.json({ error: "Ça n’a pas marché. Réessaie dans un instant." }, { status: 500 });
  }
}
