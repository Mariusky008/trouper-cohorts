/**
 * 🎬 (lot P5) Les passages dans une vidéo ＋ Créer (`src/lib/direct/passages-video-serveur.ts`).
 * GET ?id=<vidéo>                                       → { passages }
 * POST { action: "passer", id, seconde, passage, dit, voix } → { passages } (sa voix : `action: "voix"` de /api/direct/scene)
 * POST { action: "repondre", id, ami, texte }           → { passages } (l'auteur ; un texte vide efface sa réponse)
 */
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { passagesDeLaVideo, passerDansLaVideo, repondreAUnPassageVideo } from "@/lib/direct/passages-video-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi sur ce téléphone." };
const repondre = (r: { error?: string; statut?: number; passages?: unknown }) =>
  NextResponse.json(r.error ? { error: r.error } : { ok: true, passages: r.passages }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  return repondre(await passagesDeLaVideo(supabase, moi, new URL(request.url).searchParams.get("id")));
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (p.action === "passer") return repondre(await passerDansLaVideo(supabase, moi, p));
  if (p.action === "repondre") return repondre(await repondreAUnPassageVideo(supabase, moi, p));
  return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: sansCache });
}
