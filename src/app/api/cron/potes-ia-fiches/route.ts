// 🌙 LES FICHES DE LA NUIT (`docs/univers/potes-ia.md`, section 5 ; `lib/direct/potes-ia-serveur.ts`) : la fiche de chaque
// vidéo du jour, pour que les potes IA sachent de quoi elles parlent. `vercel.json` l'appelle à 2 h 37 UTC, une demi-heure
// après la sélection de la nuit ; 280 secondes au plus, huit vidéos à la fois. Sans clé Gemini : rien ne se fait.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCronAuthorized } from "@/lib/cron-auth";
import { fichesDeLaNuit } from "@/lib/direct/potes-ia-serveur";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  if (!isCronAuthorized(request)) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  const r = await fichesDeLaNuit(createAdminClient(), { fin: Date.now() + 280_000 });
  return NextResponse.json({ ok: true, ...r });
}
