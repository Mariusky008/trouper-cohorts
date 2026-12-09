// 🎭 LA SCÈNE DU JOUR (`docs/univers/scene-du-jour.md` ; `lib/direct/scene-du-jour-serveur.ts`).
//
// GET                                   → { jour, soir, humeur, mienne, amis } : sa scène, et celles de ses amis
// GET ?amis=1                           → { amis: [{ cle, prenom, image }] } : pour « Seulement… »
// POST { action: "entrer", cle, geste } → { scene } : il entre dans la scène de cet ami, d'un geste (avant 21 h) ; l'ami
//                                          est prévenu tout de suite (après la réponse)
// POST { action: "pour", cles | "amis" } → { scene } : « Qui la voit » (tous ses amis, ou seulement une à cinq personnes)
// (sa scène naît avec son humeur : `POST /api/direct/rituel { action: "humeur" }`)
// Un ami se désigne toujours par sa clé de profil, jamais par son identifiant.
import { NextResponse, after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { amisPourSeulement, changerQuiLaVoit, entrerDansLaScene, mesScenes } from "@/lib/direct/scene-du-jour-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ta figurine." };

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 403, headers: sansCache });
  if (new URL(request.url).searchParams.get("amis")) return NextResponse.json({ ok: true, amis: await amisPourSeulement(supabase, moi) }, { headers: sansCache });
  return NextResponse.json({ ok: true, ...(await mesScenes(supabase, moi)) }, { headers: sansCache });
}

export async function POST(request: Request) {
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 403, headers: sansCache });
  if (p?.action === "entrer") {
    const r = await entrerDansLaScene(supabase, moi, p.cle, p.geste);
    if (!r.scene) return NextResponse.json({ error: r.error ?? "Ce n’est pas parti." }, { status: r.statut ?? 400, headers: sansCache });
    const prevenir = r.prevenir;
    if (prevenir) after(() => prevenir().catch(() => null));
    return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  }
  if (p?.action === "pour") {
    const r = await changerQuiLaVoit(supabase, moi, p.cles);
    if (!r.scene) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, scene: r.scene }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: sansCache });
}
