// 💼 LA VISITE D'UN INVESTISSEUR (docs/page-investisseur.md).
//
// POST { code, etape } depuis `public/investisseur/jeu.js`, seulement si sa fiche porte "suivi": true. `effacer` supprime tout
// ce qui est gardé sur ce lien. Un code inconnu reçoit la même réponse qu'un code connu : on n'apprend rien en essayant.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { codeValide, effacerVisites, etapeValide, ficheSuivie, noterVisite, prevenir } from "@/lib/investisseur/visites-serveur";

export const dynamic = "force-dynamic";
const recu = () => new NextResponse(null, { status: 204, headers: { "cache-control": "no-store" } });

export async function POST(request: Request) {
  const p = (await request.json().catch(() => null)) as { code?: unknown; etape?: unknown } | null;
  const code = codeValide(p?.code);
  const effacer = p?.etape === "effacer";
  const etape = etapeValide(p?.etape);
  if (!code || (!etape && !effacer)) return recu();
  const fiche = await ficheSuivie(code);
  if (!fiche) return recu();
  try {
    const supabase = createAdminClient();
    if (!etape) await effacerVisites(supabase, code);
    else if ((await noterVisite(supabase, code, fiche.nom, etape)) && (etape === "ouverture" || etape === "contact")) await prevenir(fiche.nom, etape);
  } catch (e) {
    console.error("[investisseur] visite non notée", e);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return recu();
}
