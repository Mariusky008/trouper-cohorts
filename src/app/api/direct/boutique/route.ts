// 🛍️ LA BOUTIQUE DE TA FIGURINE (lot B1, `docs/univers/boutique.md`, `lib/direct/boutique.ts`) — la sienne seulement
// (le cookie d'habitant).
//
// GET  → { vente, achetes } : la vente est-elle ouverte (`BOUTIQUE_VENTE=1` et Stripe), ses packs achetés ;
//      ?pack=… → aussi { etat } : ses rushes de ce pack (lot B2), et la fabrique avance d'un cran s'il en manque ;
// POST { action: "payer", pack }             → { url } : la page de paiement Stripe Checkout ;
//      { action: "verifier", pack, session } → { ok, achetes } : au retour, le paiement vérifié auprès de Stripe, l'achat noté.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { PACKS, PACKS_EN_VITRINE, PHRASES_BOUTIQUE } from "@/lib/direct/boutique";
import { avancerSesPacks, etatDuPack, packsAchetes, sessionDePaiement, venteOuverte, verifierEtNoter } from "@/lib/direct/boutique-serveur";
import { SITE_URL } from "@/lib/site-url";

export const dynamic = "force-dynamic";
/** (une image de base de la fabrique peut prendre trois minutes) */
export const maxDuration = 300;
const sansCache = { "cache-control": "private, no-store" };
const s = (v: unknown) => (v == null ? "" : String(v)).trim();

export async function GET(req: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ vente: venteOuverte(), achetes: [], sansFigurine: true }, { headers: sansCache });
  const achetes = await packsAchetes(supabase, moi.id).catch(() => [] as string[]);
  const pack = PACKS.find((p) => p.cle === s(new URL(req.url).searchParams.get("pack")) && achetes.includes(p.cle));
  if (!pack) return NextResponse.json({ vente: venteOuverte(), achetes }, { headers: sansCache });
  let etat = await etatDuPack(supabase, moi.id, pack);
  // (🎬 lot B2 : il manque des rushes → la fabrique avance d'un cran, puis on relit)
  if (etat.faits < etat.total) {
    await avancerSesPacks(supabase, moi.id, [pack]);
    etat = await etatDuPack(supabase, moi.id, pack);
  }
  return NextResponse.json({ vente: venteOuverte(), achetes, etat }, { headers: sansCache });
}

export async function POST(req: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: PHRASES_BOUTIQUE.sansFigurine }, { status: 403, headers: sansCache });
  const corps = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const pack = PACKS_EN_VITRINE.find((p) => p.cle === s(corps.pack));
  if (!pack) return NextResponse.json({ error: "Ce pack n’existe pas." }, { status: 404, headers: sansCache });

  if (s(corps.action) === "payer") {
    if (!venteOuverte()) return NextResponse.json({ error: PHRASES_BOUTIQUE.venteFermee }, { status: 409, headers: sansCache });
    if ((await packsAchetes(supabase, moi.id).catch(() => [] as string[])).includes(pack.cle)) return NextResponse.json({ error: PHRASES_BOUTIQUE.dejaAToi }, { status: 409, headers: sansCache });
    const r = await sessionDePaiement(moi.id, pack, SITE_URL.replace(/\/+$/, ""));
    return "url" in r ? NextResponse.json({ url: r.url }, { headers: sansCache }) : NextResponse.json({ error: r.erreur }, { status: 502, headers: sansCache });
  }
  if (s(corps.action) === "verifier") {
    const r = await verifierEtNoter(supabase, moi.id, pack, s(corps.session));
    if ("erreur" in r) return NextResponse.json({ error: r.erreur, pasPaye: Boolean(r.pasPaye) }, { status: 402, headers: sansCache });
    const achetes = await packsAchetes(supabase, moi.id).catch(() => [pack.cle]);
    return NextResponse.json({ ok: true, achetes }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Action inconnue." }, { status: 400, headers: sansCache });
}
