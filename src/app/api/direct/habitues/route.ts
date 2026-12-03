// 🛋️ LES FIGURINES DES HABITUÉS DU SALON (`lib/direct/habitues-salle-serveur.ts`) : celles des amis de l'essai du visage,
// qui ont donné leur accord ; un rôle chacune. Publique comme la démo de la bienvenue, et gardée une heure (une lecture
// pour tous : rien de plus à calculer sur Vercel).
//
// GET → { figurines } : dans l'ordre des rôles (l'Enthousiaste, le Sceptique, le Chambreur, l'Analyste).
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { figurinesDesHabitues } from "@/lib/direct/habitues-salle-serveur";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const figurines = await figurinesDesHabitues(createAdminClient());
    return NextResponse.json({ ok: true, figurines }, { headers: { "cache-control": "public, max-age=600, s-maxage=3600" } });
  } catch (e) {
    console.error("[habitues]", e instanceof Error ? e.message : String(e));
    return NextResponse.json({ ok: true, figurines: [] }, { headers: { "cache-control": "no-store" } });
  }
}
