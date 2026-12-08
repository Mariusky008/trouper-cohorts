// 🪑 TA BANDE DE POTES (Mes bandes, 8 décembre 2026 ; `lib/direct/bande-amis-serveur.ts`, `docs/univers/mes-bandes.md`).
//
// GET                                   → { bande, figurine } : ma bande de potes (null tant que je ne l'ai ni créée ni rejointe)
// GET ?invitation=<id>                  → { invitation } : l'invitation (l'hôte, qui est à table, les places), sans compte
// POST { action: "creer", mot? }        → { bande } : ma table (créée au premier « Inviter »), le mot de l'invitation
// POST { action: "rejoindre", bande }   → { bande, hote } : « Prendre ma place »
// POST { action: "quitter" }            → { bande: null }
//
// (à part de la route de Mes groupes : son salon, lui, passe par elle, comme celui de la bande des inconnus)
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { figurineDesSalles } from "@/lib/direct/ma-maison-serveur";
import { creerBandeAmis, invitationBandeAmis, maBandeAmis, quitterBandeAmis, rejoindreBandeAmis } from "@/lib/direct/bande-amis-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_FIGURINE = "Pas de figurine sur ce téléphone.";

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const inv = new URL(request.url).searchParams.get("invitation");
  if (inv !== null) {
    const invitation = await invitationBandeAmis(supabase, inv).catch(() => null);
    return invitation ? NextResponse.json({ ok: true, invitation }, { headers: sansCache }) : NextResponse.json({ error: "Cette bande n’existe plus." }, { status: 404, headers: sansCache });
  }
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: SANS_FIGURINE }, { status: 401, headers: sansCache });
  const [bande, figurine] = await Promise.all([maBandeAmis(supabase, moi).catch(() => undefined), figurineDesSalles(supabase, moi.id).catch(() => null)]);
  if (bande === undefined) return NextResponse.json({ error: "Ta bande ne répond pas pour l’instant." }, { status: 503, headers: sansCache });
  return NextResponse.json({ ok: true, bande, figurine: figurine?.src ?? null }, { headers: sansCache });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: SANS_FIGURINE }, { status: 401, headers: sansCache });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!p) return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: sansCache });
  const r =
    p.action === "creer"
      ? await creerBandeAmis(supabase, moi, p)
      : p.action === "rejoindre"
        ? await rejoindreBandeAmis(supabase, moi, p)
        : p.action === "quitter"
          ? await quitterBandeAmis(supabase, moi)
          : { error: "Que faire ? (creer, rejoindre, quitter)", statut: 400 };
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
  return NextResponse.json({ ok: true, ...r }, { headers: sansCache });
}
