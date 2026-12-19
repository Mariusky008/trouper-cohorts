// 🕵️ « Qui a fait ça ? », l'interrogatoire du jour de sa bande de potes (lot FJ4, `src/lib/direct/qui-a-fait-ca.ts`).
// GET → { affaire } (null : pas de bande de potes, ou seul à table)
// POST { action: "role", role } → { affaire } : son rôle en un toucher (avant 21 h) ; sa bande est prévenue, une fois
// POST { action: "voter", pour } → { affaire } : son vote (après 21 h), pour un de la table qui a joué
import { NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { choisirSonRole, monAffaire, voterAffaire } from "@/lib/direct/qui-a-fait-ca-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi." };

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 403, headers: sansCache });
  return NextResponse.json({ ok: true, affaire: await monAffaire(supabase, moi) }, { headers: sansCache });
}

export async function POST(request: Request) {
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 403, headers: sansCache });
  if (p?.action === "role") {
    const r = await choisirSonRole(supabase, moi, p.role);
    if (!r.affaire) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: r.statut ?? 400, headers: sansCache });
    const prevenir = r.prevenir;
    if (prevenir) after(() => prevenir().catch(() => null));
    return NextResponse.json({ ok: true, affaire: r.affaire }, { headers: sansCache });
  }
  if (p?.action === "voter") {
    const r = await voterAffaire(supabase, moi, p.pour);
    if (!r.affaire) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, affaire: r.affaire }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Quelle action ?" }, { status: 400, headers: sansCache });
}
