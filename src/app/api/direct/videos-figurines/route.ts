// 🎭 LE FIL DES FIGURINES (`lib/direct/videos-figurines.ts`, `videos-figurines-serveur.ts` ; `docs/univers/fil-figurines.md`).
//
// GET : les vidéos de figurines de sa maison, d'aujourd'hui et d'hier (une requête, quand on ouvre le fil).
// POST { action: "depot", type } : où déposer sa vidéo (une adresse signée ; la vidéo ne passe pas par ici).
// POST { action: "publier", id, type, duree, images, sujet } : la publier (relue, contrôlée, rangée).
// POST { action: "effacer", id } : effacer la sienne.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { depotVideoFigurine, effacerVideoFigurine, publierVideoFigurine, videosFigurinesDuJour } from "@/lib/direct/videos-figurines-serveur";

export const dynamic = "force-dynamic";
// (la relecture d'une vidéo d'une minute et le contrôle de ses images)
export const maxDuration = 60;

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ta figurine sur ce téléphone." };
const repondre = (r: { error?: string; statut?: number; age?: true }, ok: Record<string, unknown> = {}) =>
  NextResponse.json(r.error ? { error: r.error, ...(r.age ? { age: true } : {}) } : { ok: true, ...ok }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const r = await videosFigurinesDuJour(supabase, moi);
  return repondre(r, { videos: r.videos ?? [] });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (p.action === "depot") {
    const r = await depotVideoFigurine(supabase, moi, p.type);
    return repondre(r, { seau: r.seau, chemin: r.chemin, jeton: r.jeton, id: r.id });
  }
  if (p.action === "publier") {
    const r = await publierVideoFigurine(supabase, moi, p);
    return repondre(r, { video: r.video });
  }
  if (p.action === "effacer") return repondre(await effacerVideoFigurine(supabase, moi, p.id));
  return NextResponse.json({ error: "Demande inconnue." }, { status: 400, headers: sansCache });
}
