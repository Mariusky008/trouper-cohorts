// ✨ LE PORTRAIT DE LA FIGURINE (phase 4 ; `lib/direct/portrait.ts`, `portrait-serveur.ts` ; `docs/univers/ma-figurine.md`,
// section 8) — le sien seulement (le cookie d'habitant) : on ne lit jamais le portrait de quelqu'un d'autre.
//
// GET                          → { portrait: PortraitVu } : les phrases du jour (cinq au plus), son prénom, ses têtes
// POST { action: "taire", cle } → { ok } : 🙅 « Ça ne me ressemble pas » — ce sujet se tait pour toujours
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { monPortrait, taireSujet } from "@/lib/direct/portrait-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi sur ce téléphone." };

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  return NextResponse.json({ ok: true, portrait: await monPortrait(supabase, moi) }, { headers: sansCache });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const p = (await request.json().catch(() => ({}))) as { action?: unknown; cle?: unknown };
  if (p.action !== "taire") return NextResponse.json({ error: "Que faire ?" }, { status: 400, headers: sansCache });
  const r = await taireSujet(supabase, moi, p.cle);
  return NextResponse.json(r, { status: r.statut ?? (r.ok ? 200 : 500), headers: sansCache });
}
