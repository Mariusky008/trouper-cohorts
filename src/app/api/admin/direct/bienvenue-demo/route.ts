// 👋 LA VIDÉO DE LA DÉMO DE LA BIENVENUE (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo-serveur.ts`) — l'administrateur.
//
// GET                                   → { reglage } : la vidéo choisie (rien : la première vidéo animaux du jour).
// POST { video, titre?, debut, gag }    → { reglage } : un lien YouTube (ou son identifiant), où elle commence, la
//                                         seconde du moment drôle (depuis ce début). `video` vide : on revient aux vidéos
//                                         du jour.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { reglageVideoDemo, reglerVideoDemo } from "@/lib/direct/bienvenue-demo-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };

export async function GET() {
  if (!(await isCurrentUserAdmin())) return NextResponse.json({ error: "Accès refusé." }, { status: 403, headers: sansCache });
  return NextResponse.json({ ok: true, reglage: await reglageVideoDemo(createAdminClient()) }, { headers: sansCache });
}

export async function POST(request: Request) {
  if (!(await isCurrentUserAdmin())) return NextResponse.json({ error: "Accès refusé." }, { status: 403, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const r = await reglerVideoDemo(createAdminClient(), p);
  return NextResponse.json(r.error ? { error: r.error } : { ok: true, reglage: r.reglage }, { status: r.error ? 400 : 200, headers: sansCache });
}
