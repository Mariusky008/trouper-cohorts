/**
 * 🎬 CLIKME PRO — « JE VEUX LA SUITE » (la démo devant un pro, `docs/univers/clikme-pro.md` § 12.16). POST {jeton} : la
 * série tournée devant lui passe au pro (un nouveau lien privé, sa semaine gratuite commence), une seule fois.
 */
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { reclamerDemo } from "@/lib/direct/serie-pro-demo-serveur";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!serieProAllumee()) return NextResponse.json({ error: "Pas encore ouvert." }, { status: 404 });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const r = await reclamerDemo(createAdminClient(), String(p?.jeton ?? ""));
  if ("erreur" in r) return NextResponse.json({ error: r.erreur }, { status: r.statut });
  return NextResponse.json({ ok: true, lien: r.lien });
}
