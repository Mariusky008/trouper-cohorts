// 🎬 LA FABRIQUE DES RUSHES (mini-série, lot MS1 ; `lib/direct/rushes-serveur.ts`, `docs/univers/mini-serie.md`).
// L'administrateur seulement : rien ne se dépense sans lui.
//
// GET ?h=<habitant>                      → { etat } (sans h : { gens } — les figurines prêtes)
// POST { action: "avancer", h }          → { fait?, etat } : un passage (une image de base, ou les vidéos)
// POST { action: "refaire", h, quoi }    → { etat } : `base-<salon|assise|debout|cube|haut|loin>` ou un rush (dont les 6 « du lieu »)
// 😇😈 (lot AD1) GET ?h=<habitant>&ange=1 → { angeDemon } ; POST { action: "ange-lancer" | "ange-avancer" | "ange-refaire", h, quoi? }
//   → { angeDemon } : son ange et son démon, jeu essentiel (`lib/direct/ange-demon-fabrique-serveur.ts`)
// 🚶 (jeu « balade ») GET … &ange=1 rend aussi { balade } ; POST { action: "balade-lancer" | "balade-avancer" | "balade-refaire", h, quoi? }
//   → { balade } : l'ange et le démon qui marchent, pour « Une balade »
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { avancerAngeDemon, etatAngeDemon, lancerAngeDemon, refaireAngeDemon } from "@/lib/direct/ange-demon-fabrique-serveur";
import { avancerLesRushes, demanderLeProfil, etatDesRushes, figurinesPourRushes, refaireUnRush } from "@/lib/direct/rushes-serveur";

export const dynamic = "force-dynamic";
// (une image de base : une minute environ)
export const maxDuration = 300;

const sansCache = { "cache-control": "private, no-store" };
const REFUS = { error: "Accès refusé." };
const str = (v: unknown) => (v == null ? "" : String(v)).trim();

export async function GET(request: Request) {
  if (!(await isCurrentUserAdmin())) return NextResponse.json(REFUS, { status: 403, headers: sansCache });
  const supabase = createAdminClient();
  const h = str(new URL(request.url).searchParams.get("h"));
  if (!h) return NextResponse.json({ ok: true, gens: await figurinesPourRushes(supabase) }, { headers: sansCache });
  if (!/^[0-9a-f-]{36}$/i.test(h)) return NextResponse.json({ error: "Qui ?" }, { status: 400, headers: sansCache });
  if (new URL(request.url).searchParams.get("ange")) {
    const [angeDemon, balade] = await Promise.all([etatAngeDemon(supabase, h), etatAngeDemon(supabase, h, "balade")]);
    return NextResponse.json({ ok: true, angeDemon, balade }, { headers: sansCache });
  }
  return NextResponse.json({ ok: true, etat: await etatDesRushes(supabase, h) }, { headers: sansCache });
}

export async function POST(request: Request) {
  if (!(await isCurrentUserAdmin())) return NextResponse.json(REFUS, { status: 403, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const h = str(p.h);
  if (!/^[0-9a-f-]{36}$/i.test(h)) return NextResponse.json({ error: "Qui ?" }, { status: 400, headers: sansCache });
  const supabase = createAdminClient();
  // (🚶 jeu « balade »)
  if (typeof p.action === "string" && p.action.startsWith("balade-")) {
    const r =
      p.action === "balade-lancer"
        ? await lancerAngeDemon(supabase, h, "balade")
        : p.action === "balade-avancer"
          ? await avancerAngeDemon(supabase, h, "balade")
          : p.action === "balade-refaire"
            ? await refaireAngeDemon(supabase, h, p.quoi, "balade")
            : { erreur: "Action inconnue." };
    const balade = await etatAngeDemon(supabase, h, "balade");
    if (r.erreur) return NextResponse.json({ error: r.erreur, balade }, { status: 502, headers: sansCache });
    return NextResponse.json({ ok: true, ...("fait" in r && r.fait ? { fait: r.fait } : {}), balade }, { headers: sansCache });
  }
  // (😇😈 lot AD1)
  if (typeof p.action === "string" && p.action.startsWith("ange-")) {
    const r = p.action === "ange-lancer" ? await lancerAngeDemon(supabase, h) : p.action === "ange-avancer" ? await avancerAngeDemon(supabase, h) : p.action === "ange-refaire" ? await refaireAngeDemon(supabase, h, p.quoi) : { erreur: "Action inconnue." };
    const angeDemon = await etatAngeDemon(supabase, h);
    if (r.erreur) return NextResponse.json({ error: r.erreur, angeDemon }, { status: 502, headers: sansCache });
    return NextResponse.json({ ok: true, ...("fait" in r && r.fait ? { fait: r.fait } : {}), angeDemon }, { headers: sansCache });
  }
  // (👥 lot PC9 : le face à face demandé pour un essai, puis un premier passage)
  if (p.action === "profil") await demanderLeProfil(supabase, h);
  const r = p.action === "avancer" || p.action === "profil" ? await avancerLesRushes(supabase, h) : p.action === "refaire" ? await refaireUnRush(supabase, h, p.quoi) : { erreur: "Action inconnue." };
  const etat = await etatDesRushes(supabase, h);
  if (r.erreur) return NextResponse.json({ error: r.erreur, etat }, { status: 502, headers: sansCache });
  return NextResponse.json({ ok: true, ...("fait" in r && r.fait ? { fait: r.fait } : {}), etat }, { headers: sansCache });
}
