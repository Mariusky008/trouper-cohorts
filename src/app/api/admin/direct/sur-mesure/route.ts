// ✨ LE SUR MESURE À RELIRE (lot B4 de la boutique, `docs/univers/boutique.md`). L'administrateur seulement.
//
// GET                                   → { demandes, expressions } : les demandes payées, à relire (les plus anciennes
//                                         d'abord) ; 💬 les expressions demandées (lot B5), regroupées ;
// POST { action: "accepter", h, id }    → la fabrique la tournera (son image de base habillée, puis ses rushes) ;
// POST { action: "refuser", h, id }     → Stripe la rembourse, le client le voit dans la boutique.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { deciderSurMesure, demandesARelire, expressionsDemandees } from "@/lib/direct/boutique-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };
const REFUS = { error: "Accès refusé." };
const str = (v: unknown) => (v == null ? "" : String(v)).trim();

export async function GET() {
  if (!(await isCurrentUserAdmin())) return NextResponse.json(REFUS, { status: 403, headers: sansCache });
  const supabase = createAdminClient();
  const [demandes, expressions] = await Promise.all([demandesARelire(supabase), expressionsDemandees(supabase).catch(() => [])]);
  return NextResponse.json({ ok: true, demandes, expressions }, { headers: sansCache });
}

export async function POST(request: Request) {
  if (!(await isCurrentUserAdmin())) return NextResponse.json(REFUS, { status: 403, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (p.action !== "accepter" && p.action !== "refuser") return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: sansCache });
  const supabase = createAdminClient();
  const r = await deciderSurMesure(supabase, str(p.h), str(p.id), p.action === "accepter");
  if ("erreur" in r) return NextResponse.json({ error: r.erreur }, { status: 400, headers: sansCache });
  return NextResponse.json({ ok: true, demandes: await demandesARelire(supabase) }, { headers: sansCache });
}
