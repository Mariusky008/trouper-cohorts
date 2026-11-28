// 🎞️ DÉCOUVRIR, LE FIL DES VIDÉOS DU JOUR (lot FV1, 28 novembre 2026 ; `lib/direct/fil-videos.ts`,
// `fil-videos-serveur.ts`, `docs/univers/fil-videos.md`). Le sien seulement : celui du cookie d'habitant.
//
// GET              → { fil } : les vidéos du jour de sa maison, dans l'ordre, et les thèmes du filtre.
// GET ?video=<id>  → { details } : ceux qui l'ont vue avant lui (leurs réactions à leur seconde), les mots dits à leur
//                    seconde, combien ont réagi, combien de mots, ses réactions à lui.
// POST { action: "reagir", id, t, cle }            → { ok, garde } : sa réaction à cette seconde.
// POST { action: "dire", id, t, texte, accord }    → { ecrit } : un mot dans la discussion de la vidéo, à sa seconde.
// Sans figurine : 401 ; sans âge dit : 403 avec `age` (l'écran le demande d'abord).
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantOuPanne } from "@/lib/direct/habitant";
import { detailsDeLaVideo, direAuFil, filDesVideos, reagirAuFil } from "@/lib/direct/fil-videos-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_FIGURINE = { error: "Crée d’abord ta figurine sur ce téléphone.", sansFigurine: true };
const PANNE = { error: "Le serveur ne répond pas pour l’instant.", panne: true };

type Reponse = { error?: string; statut?: number; age?: true } & Record<string, unknown>;
const rendre = (r: Reponse) => {
  const { statut, ...corps } = r;
  return NextResponse.json(corps.error ? { error: corps.error, ...(corps.age ? { age: true } : {}), ...(corps.refus ? { refus: corps.refus } : {}) } : { ok: true, ...corps }, { status: corps.error ? (statut ?? 400) : 200, headers: sansCache });
};

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const { moi, panne } = await habitantOuPanne(supabase);
  if (panne) return NextResponse.json(PANNE, { status: 503, headers: sansCache });
  if (!moi) return NextResponse.json(SANS_FIGURINE, { status: 401, headers: sansCache });
  const video = new URL(request.url).searchParams.get("video");
  try {
    return rendre(video !== null ? await detailsDeLaVideo(supabase, moi, video) : await filDesVideos(supabase, moi));
  } catch (e) {
    console.error("[fil-videos]", e instanceof Error ? e.message : String(e));
    return NextResponse.json(PANNE, { status: 503, headers: sansCache });
  }
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const { moi, panne } = await habitantOuPanne(supabase);
  if (panne) return NextResponse.json(PANNE, { status: 503, headers: sansCache });
  if (!moi) return NextResponse.json(SANS_FIGURINE, { status: 401, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (p.action === "reagir") return rendre(await reagirAuFil(supabase, moi, p));
  if (p.action === "dire") return rendre((await direAuFil(supabase, moi, p)) as Reponse);
  return NextResponse.json({ error: "Demande inconnue." }, { status: 400, headers: sansCache });
}
