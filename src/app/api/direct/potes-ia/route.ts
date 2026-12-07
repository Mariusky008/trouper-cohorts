// 🤖 LA BANDE DES POTES IA (lot P2, `docs/univers/potes-ia.md` ; `lib/direct/potes-ia-bande-serveur.ts`).
//
// GET [?video=<id>]                              → { bande } : mes potes IA, leurs messages, la vidéo dont on parle
// POST { action: "choisir", choix: "oui"|"non" } → { bande } : « Dire bonjour à ma bande » ou « Sans potes IA, merci »
// POST { action: "regler", reglage? , retirer? } → { bande } : Bavards, Discrets, En pause ; retirer un pote
// POST { action: "ecrire", texte, video? }       → { bande, nouveaux } : mon message, puis un ou deux potes répondent
// POST { action: "signaler", id }                → { bande } : une réponse retirée, partie à la relecture
// POST { action: "duel", pote, camp, video? }     → { bande } : ⚔️ (lot P4) un duel d'entraînement, le pote IA joue son tour
// POST { action: "jouer", id, arme, texte?|t?|duree? } → { bande } : mon tour, les trois autres traversent (rien de publié)
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { choisirBandeIA, ecrireABandeIA, jouerDuelIA, lancerDuelIA, maBandeIA, reglerBandeIA, signalerReponseIA } from "@/lib/direct/potes-ia-bande-serveur";

export const dynamic = "force-dynamic";
// (deux potes qui répondent l'un après l'autre : une dizaine de secondes au plus)
export const maxDuration = 60;

const sansCache = { "cache-control": "private, no-store" };

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Pas de figurine sur ce téléphone." }, { status: 401, headers: sansCache });
  const video = new URL(request.url).searchParams.get("video") ?? undefined;
  const bande = await maBandeIA(supabase, moi, { video }).catch(() => null);
  if (!bande) return NextResponse.json({ error: "Tes potes IA ne répondent pas pour l’instant." }, { status: 503, headers: sansCache });
  return NextResponse.json({ ok: true, bande }, { headers: sansCache });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json({ error: "Pas de figurine sur ce téléphone." }, { status: 401, headers: sansCache });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!p) return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: sansCache });
  const r =
    p.action === "choisir"
      ? await choisirBandeIA(supabase, moi, p.choix)
      : p.action === "regler"
        ? await reglerBandeIA(supabase, moi, p)
        : p.action === "ecrire"
          ? await ecrireABandeIA(supabase, moi, p)
          : p.action === "signaler"
            ? await signalerReponseIA(supabase, moi, p.id)
            : p.action === "duel"
              ? await lancerDuelIA(supabase, moi, p)
              : p.action === "jouer"
                ? await jouerDuelIA(supabase, moi, p)
                : { error: "Que faire ? (choisir, regler, ecrire, signaler, duel, jouer)", statut: 400 };
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
  return NextResponse.json({ ok: true, ...r }, { headers: sansCache });
}
