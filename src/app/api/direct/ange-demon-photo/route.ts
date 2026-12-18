// 😇😈 L'ANGE ET LE DÉMON SUR UNE PHOTO (essai du 15 décembre 2026 ; `lib/direct/ange-demon-photo-serveur.ts`).
//
// POST { photo: dataURL JPEG, question } → { ange, demon } : leurs deux répliques, écrites en regardant la photo ; ou
//   { error } (429 : assez pour aujourd'hui ; 503 : pas branché ; 502 : rien de lisible). Rien n'est gardé.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { PHRASES_PHOTO, faireParlerSurLaPhoto, photoRecue, questionRecue } from "@/lib/direct/ange-demon-photo-serveur";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const sansCache = { "cache-control": "private, no-store" };

export async function POST(req: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Crée d’abord ton Mini-moi." }, { status: 403, headers: sansCache });
  const corps = (await req.json().catch(() => null)) as { photo?: unknown; question?: unknown } | null;
  const photo = photoRecue(corps?.photo);
  if (!photo) return NextResponse.json({ error: "Photo illisible." }, { status: 400, headers: sansCache });
  const r = await faireParlerSurLaPhoto(supabase, moi, photo, questionRecue(corps?.question));
  if ("repliques" in r) return NextResponse.json({ ok: true, ...r.repliques }, { headers: sansCache });
  const statut = r.erreur === "plus-aujourdhui" ? 429 : r.erreur === "pas-branchee" ? 503 : 502;
  // (pendant l'essai, la raison est montrée sous le message, pour savoir quoi réparer)
  const error = r.erreur === "plus-aujourdhui" ? PHRASES_PHOTO.plusAujourdhui : PHRASES_PHOTO.rate;
  return NextResponse.json({ error, detail: r.erreur === "pas-branchee" ? "aucune clé Google" : r.detail }, { status: statut, headers: sansCache });
}
