// 📷 LA PHOTO COMMENTÉE (lot PC1 ; `lib/direct/photo-commentee-serveur.ts`, `docs/univers/figurines-photo.md`).
//
// GET ?fil=1 → { photos, moi, proches } : ses photos et celles de ses proches (deux derniers jours), et sa figurine (rush assis, image).
// POST { action: "proposer", photo, ia, qui } → { propositions } (ou { repliques } avec l'ange et le démon) : garde la photo en brouillon ; si `ia`, une phrase par ton.
// POST { action: "publier", texte, ton, ia, qui, attitude, texte2 } → { id } : publie la photo du brouillon avec la phrase de sa figurine.
// POST { action: "proposer-commentaire", id } → { propositions } : (lot PC2) une phrase par ton pour venir s'asseoir à côté.
// POST { action: "commenter", id, texte, ton, ia, prive } → { id } : (lot PC2) s'asseoir à côté, en public ou en privé.
// POST { action: "garder-place", id, cle, prevenir } → { prenom } : (lot PC12) garder la place à côté de soi à un proche (24 h).
// POST { action: "repondre", id, a, texte, ton, ia } → { id } : (lot PC3) l'auteur répond à un commentaire (ping-pong).
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { commenter, filDesPhotos, garderPlace, mesProches, moiAssis, proposer, proposerCommentaire, publier, repondre } from "@/lib/direct/photo-commentee-serveur";
import { PHRASES_PHOTO_COMMENTEE as P } from "@/lib/direct/photo-commentee";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const sansCache = { "cache-control": "private, no-store" };
const sansFigurine = () => NextResponse.json({ error: "Crée d’abord ta figurine." }, { status: 403, headers: sansCache });

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return sansFigurine();
  const [photos, mienne, proches] = await Promise.all([filDesPhotos(supabase, moi), moiAssis(supabase, moi), mesProches(supabase, moi)]);
  return NextResponse.json({ ok: true, photos, moi: mienne, proches }, { headers: sansCache });
}

export async function POST(req: Request) {
  const p = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return sansFigurine();
  if (p?.action === "proposer") {
    const r = await proposer(supabase, moi, p.photo, p.ia === true, p.qui);
    if ("propositions" in r) return NextResponse.json({ ok: true, propositions: r.propositions }, { headers: sansCache });
    if ("repliques" in r) return NextResponse.json({ ok: true, repliques: r.repliques }, { headers: sansCache });
    const texte = r.erreur === "plus-aujourdhui" ? "Assez de propositions pour aujourd’hui. Écris ta phrase." : r.erreur === "photo" ? "Cette photo ne passe pas. Choisis-en une autre." : P.rate;
    return NextResponse.json({ error: texte, erreur: r.erreur, detail: r.detail }, { status: r.erreur === "photo" ? 400 : r.erreur === "plus-aujourdhui" ? 429 : 502, headers: sansCache });
  }
  if (p?.action === "proposer-commentaire") {
    const r = await proposerCommentaire(supabase, moi, p.id);
    if ("propositions" in r) return NextResponse.json({ ok: true, propositions: r.propositions }, { headers: sansCache });
    const texte = r.erreur === "plus-aujourdhui" ? "Assez de propositions pour aujourd’hui. Écris ta phrase." : r.erreur === "interdit" || r.erreur === "photo" ? "Cette photo n’est plus là." : P.rate;
    return NextResponse.json({ error: texte, erreur: r.erreur, detail: r.detail }, { status: r.erreur === "interdit" || r.erreur === "photo" ? 404 : r.erreur === "plus-aujourdhui" ? 429 : 502, headers: sansCache });
  }
  if (p?.action === "commenter") {
    const r = await commenter(supabase, moi, p.id, p.texte, p.ton, p.ia, p.prive);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
  }
  if (p?.action === "garder-place") {
    const r = await garderPlace(supabase, moi, p.id, p.cle, p.prevenir === true);
    if (!r.prenom) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, prenom: r.prenom }, { headers: sansCache });
  }
  if (p?.action === "repondre") {
    const r = await repondre(supabase, moi, p.id, p.a, p.texte, p.ton, p.ia);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
  }
  if (p?.action === "publier") {
    const r = await publier(supabase, moi, p);
    if (!r.id) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, id: r.id }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: sansCache });
}
