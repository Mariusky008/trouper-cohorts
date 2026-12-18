// 🎭 SON VISAGE ANIMÉ (2 décembre 2026 ; `lib/direct/visage-anime-serveur.ts`, l'essai `/essai-video`) — le sien seulement
// (le cookie d'habitant).
//
// GET  → { visage } : ses têtes animées déjà faites, pour son image d'aujourd'hui.
// POST → fabrique ce qui manque (huit images du moteur, en même temps : une à deux minutes), puis { visage }.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { fabriquerVisageAnime, sonVisageAnime } from "@/lib/direct/visage-anime-serveur";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi sur ce téléphone." };

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  return NextResponse.json({ ok: true, visage: await sonVisageAnime(supabase, moi.id) }, { headers: sansCache });
}

export async function POST() {
  const avant = Date.now() + (maxDuration - 20) * 1000;
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const r = await fabriquerVisageAnime(supabase, moi.id, { avant });
  if (!r.etat) return NextResponse.json({ error: r.erreur ?? "Ça n’a pas marché." }, { status: 400, headers: sansCache });
  return NextResponse.json({ ok: true, visage: r.etat, ...(r.erreur ? { erreur: r.erreur } : {}) }, { headers: sansCache });
}
