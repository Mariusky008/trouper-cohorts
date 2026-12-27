/**
 * 🎬 CLIKME PRO — LA DÉMO DEVANT UN PRO (27 décembre 2026, `docs/univers/clikme-pro.md` § 12.16) : réservée au propriétaire
 * (un admin). POST {prenom, metier} : une vraie série, « Chez <prénom> », sa troupe à fabriquer (lui, son Ange, son Démon).
 * Le téléphone fait la suite avec le jeton pro rendu (selfie, photo, épisode 1), comme dans « Ma série ».
 */
import { NextResponse } from "next/server";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { serieProAllumee, texteCourt } from "@/lib/direct/serie-pro";
import { creerDemo } from "@/lib/direct/serie-pro-demo-serveur";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!serieProAllumee()) return NextResponse.json({ error: "Pas encore ouvert." }, { status: 404 });
  if (!(await isCurrentUserAdmin())) return NextResponse.json({ error: "Réservé au propriétaire." }, { status: 403 });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const prenom = texteCourt(p?.prenom, 40);
  const metier = texteCourt(p?.metier, 40);
  if (prenom.length < 2 || metier.length < 2) return NextResponse.json({ error: "Son prénom et son métier." }, { status: 400 });
  const d = await creerDemo(createAdminClient(), { prenom, metier, par: "admin" });
  if (!d) return NextResponse.json({ error: "La création a échoué. Réessaie dans un instant." }, { status: 500 });
  return NextResponse.json({ ok: true, ...d }, { status: 201 });
}
