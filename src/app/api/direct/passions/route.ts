// 🧭 SES PASSIONS (`lib/direct/decouvrir.ts`, `passions-serveur.ts` ; `docs/univers/decouvrir.md`, section 3 ; le lot D0).
//
// GET                         → { passions, themes, adulte } : ses passions, et les thèmes qu'il peut choisir (le salon
//                               des jeunes parents seulement s'il a dit ses 18 ans)
// POST { passions: [ids] }    → { passions } : de 3 à 5 ; sinon 400
// (le lot D9, `decouvrir.md` section 23.2) GET rend aussi { perso } : sa passion à soi ({ mots, refusee? }) ;
// POST { action: "perso", mots } → { perso, bientot? } : écrite librement, relue (400 : « Choisis une autre passion ») ;
//                               des mots vides l'enlèvent ; ses vidéos sont cherchées tout de suite s'il le faut
// (🏅 lot T3 de `choisir-ses-themes.md`) GET rend aussi { equipes: { sports, styles } } ;
// POST { action: "equipes", sports, styles } → { equipes } : 2 sports au plus (connus ou écrits), des styles connus
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { choisirPassions, vuePassions } from "@/lib/direct/passions-serveur";
import { choisirPassionPerso } from "@/lib/direct/passion-perso-serveur";
import { choisirEquipes, mesEquipes } from "@/lib/direct/mes-equipes-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi sur ce téléphone." };

export async function GET() {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const [vue, equipes] = await Promise.all([vuePassions(supabase, moi.id), mesEquipes(supabase, moi.id)]);
  return NextResponse.json({ ok: true, ...vue, equipes }, { headers: sansCache });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (p?.action === "equipes") {
    const r = await choisirEquipes(supabase, moi.id, { sports: p.sports, styles: p.styles });
    if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, equipes: { sports: r.sports, styles: r.styles } }, { headers: sansCache });
  }
  if (p?.action === "perso") {
    const r = await choisirPassionPerso(supabase, moi, p.mots ?? "");
    if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
    return NextResponse.json({ ok: true, perso: r.perso ?? null, ...(r.bientot ? { bientot: true } : {}) }, { headers: sansCache });
  }
  const r = await choisirPassions(supabase, moi.id, p?.passions);
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut ?? 400, headers: sansCache });
  return NextResponse.json({ ok: true, passions: r.passions }, { headers: sansCache });
}
