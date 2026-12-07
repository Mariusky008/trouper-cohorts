// 🤖 LES POTES IA — LE LOT P1 (`docs/univers/potes-ia.md`, `lib/direct/potes-ia-serveur.ts`) : la fiche de chaque vidéo
// du jour et l'essai à l'aveugle des deux modèles. Réservé à l'administrateur.
//
// GET                                                        → { videos, decompte } : les vidéos du jour et leur fiche
// GET ?suivi=1                                               → { mesure, signalees } : 📊 (lot P5) la mesure, les réponses signalées
// POST { action: "fiche", id, refaire? }                     → { fiche } : Gemini regarde la vidéo (une minute au plus)
// POST { action: "tour", pote, messages, video?, prenom?,    → { tour } : le même pote, les deux modèles, A et B mélangés
//        passions?, jeunes? }
// POST { action: "avis", tour, choix: "A" | "B" | "egal" }   → { reveles, decompte }
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { mesureDesPotesIA, reponsesSignalees } from "@/lib/direct/potes-ia-bande-serveur";
import { avisDEssai, decompteDeLEssai, ficheDeLaVideo, tourDEssai, videosDeLEssai } from "@/lib/direct/potes-ia-serveur";

export const dynamic = "force-dynamic";
// (Gemini regarde une vidéo : une minute environ)
export const maxDuration = 120;

const sansCache = { "cache-control": "private, no-store" };
const REFUS = { error: "Accès refusé." };

export async function GET(request: Request) {
  if (!(await isCurrentUserAdmin())) return NextResponse.json(REFUS, { status: 403 });
  const supabase = createAdminClient();
  if (new URL(request.url).searchParams.get("suivi") === "1") {
    const [mesure, signalees] = await Promise.all([mesureDesPotesIA(supabase), reponsesSignalees(supabase)]);
    return NextResponse.json({ ok: true, mesure, signalees }, { headers: sansCache });
  }
  const [videos, decompte] = await Promise.all([videosDeLEssai(supabase), decompteDeLEssai(supabase)]);
  return NextResponse.json({ ok: true, videos, decompte }, { headers: sansCache });
}

export async function POST(request: Request) {
  if (!(await isCurrentUserAdmin())) return NextResponse.json(REFUS, { status: 403 });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!p) return NextResponse.json({ error: "Demande incomplète." }, { status: 400, headers: sansCache });
  const supabase = createAdminClient();
  if (p.action === "fiche") {
    const id = String(p.id ?? "");
    const video = (await videosDeLEssai(supabase)).find((v) => v.id === id);
    if (!video) return NextResponse.json({ error: "Cette vidéo n’est pas dans la sélection du jour." }, { status: 404, headers: sansCache });
    const r = await ficheDeLaVideo(supabase, video, { refaire: p.refaire === true });
    if (r.erreur) return NextResponse.json({ error: r.erreur }, { status: 502, headers: sansCache });
    return NextResponse.json({ ok: true, fiche: r.fiche }, { headers: sansCache });
  }
  if (p.action === "tour") {
    const r = await tourDEssai(supabase, p);
    if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, tour: r.tour }, { headers: sansCache });
  }
  if (p.action === "avis") {
    const r = await avisDEssai(supabase, p);
    if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, reveles: r.reveles, decompte: r.decompte }, { headers: sansCache });
  }
  return NextResponse.json({ error: "Que faire ? (fiche, tour, avis)" }, { status: 400, headers: sansCache });
}
