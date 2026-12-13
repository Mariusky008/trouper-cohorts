// 🎬 LA FABRIQUE DES RUSHES (mini-série, lot MS1 ; `lib/direct/rushes-serveur.ts`, `docs/univers/mini-serie.md`).
// L'administrateur seulement : rien ne se dépense sans lui.
//
// GET ?h=<habitant>                      → { etat } (sans h : { gens } — les figurines prêtes)
// POST { action: "avancer", h }          → { fait?, etat } : un passage (une image de base, ou les vidéos)
// POST { action: "refaire", h, quoi }    → { etat } : `base-<salon|assise|debout|cube|haut|loin>` ou un rush (dont les 6 « du lieu »)
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { avancerLesRushes, etatDesRushes, figurinesPourRushes, refaireUnRush } from "@/lib/direct/rushes-serveur";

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
  return NextResponse.json({ ok: true, etat: await etatDesRushes(supabase, h) }, { headers: sansCache });
}

export async function POST(request: Request) {
  if (!(await isCurrentUserAdmin())) return NextResponse.json(REFUS, { status: 403, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const h = str(p.h);
  if (!/^[0-9a-f-]{36}$/i.test(h)) return NextResponse.json({ error: "Qui ?" }, { status: 400, headers: sansCache });
  const supabase = createAdminClient();
  const r = p.action === "avancer" ? await avancerLesRushes(supabase, h) : p.action === "refaire" ? await refaireUnRush(supabase, h, p.quoi) : { erreur: "Action inconnue." };
  const etat = await etatDesRushes(supabase, h);
  if (r.erreur) return NextResponse.json({ error: r.erreur, etat }, { status: 502, headers: sansCache });
  return NextResponse.json({ ok: true, ...("fait" in r && r.fait ? { fait: r.fait } : {}), etat }, { headers: sansCache });
}
