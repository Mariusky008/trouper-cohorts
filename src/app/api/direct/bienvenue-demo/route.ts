// 👋 LA BIENVENUE EN DÉMO (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo-serveur.ts`, `docs/audit-ux.md` section 15).
// Publique : le nouveau venu n'a pas encore de compte.
//
// GET → { demo } : les figurines de la démo (leurs fichiers par la route `image`), le fil (trois vidéos du jour), la vidéo
//       (choisie par l'administrateur, sinon la première vidéo animaux du jour) et la seconde de son moment drôle.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { demoBienvenue } from "@/lib/direct/bienvenue-demo-serveur";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const demo = await demoBienvenue(createAdminClient());
    return NextResponse.json({ ok: true, demo }, { headers: { "cache-control": "public, max-age=60, s-maxage=300" } });
  } catch (e) {
    console.error("[bienvenue-demo]", e instanceof Error ? e.message : String(e));
    return NextResponse.json({ error: "La démo ne répond pas pour l’instant." }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
