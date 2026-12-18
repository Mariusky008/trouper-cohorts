// ✊ TOC TOC (lot AM4 ; `lib/direct/toc-toc-serveur.ts`, `docs/univers/inviter-ajouter-partager.md`).
//
// GET                                          → { portes } : les figurines qui ont frappé à ma porte, encore à ouvrir
// GET ?face=1                                  → { cles } : 📲 (AM5) mes proches réciproques, en clés (le face à face guette)
// GET ?qui=<clé>                               → { proche } : 📲 (AM5) son prénom et sa figurine, s'il est mon proche
// POST { action: "frapper", cle, mot }         → { ok, deja? } : ma figurine va frapper chez lui
// POST { action: "repondre", cle, oui }        → { ok } : « ✋ Tope là » (oui) ou « Pas maintenant »
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { frapper, mesPortes, mesProchesEnCles, procheEnFace, repondrePorte } from "@/lib/direct/toc-toc-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_FIGURINE = "Pas de Mini-moi sur ce téléphone.";

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: SANS_FIGURINE }, { status: 401, headers: sansCache });
  const q = new URL(request.url).searchParams;
  if (q.get("face")) return NextResponse.json({ ok: true, cles: await mesProchesEnCles(supabase, moi).catch(() => []) }, { headers: sansCache });
  if (q.get("qui")) {
    const r = await procheEnFace(supabase, moi, q.get("qui"));
    if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 404, headers: sansCache });
    return NextResponse.json({ ok: true, proche: r.proche }, { headers: sansCache });
  }
  const portes = await mesPortes(supabase, moi).catch(() => null);
  if (!portes) return NextResponse.json({ error: "Ta porte ne répond pas pour l’instant." }, { status: 503, headers: sansCache });
  return NextResponse.json({ ok: true, portes }, { headers: sansCache });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: SANS_FIGURINE }, { status: 401, headers: sansCache });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!p) return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: sansCache });
  const r =
    p.action === "frapper"
      ? await frapper(supabase, moi, p.cle, p.mot)
      : p.action === "repondre"
        ? await repondrePorte(supabase, moi, p.cle, p.oui)
        : { error: "Que faire ? (frapper, repondre)", statut: 400 };
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
  return NextResponse.json({ ok: true, ...r }, { headers: sansCache });
}
