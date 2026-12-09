// ⭐ LES CHAÎNES DE LA SEMAINE (`lib/direct/chaines-semaine.ts`, `chaines-semaine-serveur.ts` ; `docs/univers/suite.md`,
// section 4.4) : celles que sa maison a le plus aimées ces sept jours (le cookie d'habitant).
//
// GET → { chaines, jeunes? } : moins de trois chaînes, une liste vide (ni pastille ni carte). Suivre une chaîne passe par
//       `/api/direct/chaines` (`{ action: "suivre", video }`, sa meilleure vidéo).
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { chainesDeLaSemaine } from "@/lib/direct/chaines-semaine-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ ok: true, chaines: [] }, { headers: sansCache });
  const r = await chainesDeLaSemaine(supabase, moi).catch(() => ({ chaines: [] }));
  return NextResponse.json({ ok: true, ...r }, { headers: sansCache });
}
