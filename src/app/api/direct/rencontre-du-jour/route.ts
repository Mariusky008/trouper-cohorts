// 🤝 LA RENCONTRE DU JOUR (`lib/direct/rencontre.ts`, `rencontre-serveur.ts` ; `docs/univers/rencontre-du-jour.md`) — le
// cookie d'habitant.
//
// GET → { rencontre, recues, non? } : sa rencontre du jour (choisie une fois, à la première lecture), et celles où on lui
//       a répondu (aujourd'hui et hier).
// POST { action: "repondre", de?, jour?, phrase, son?, duree? } → { rencontre } : sa réplique (l'autre prévenu) ;
//      { action: "camp", de?, jour?, camp }                     → { rencontre } : « Et toi ? », son vrai camp sur la vidéo ;
//      { action: "continuer", de?, jour?, oui }               → { rencontre } : (lot PC8) « On continue ? » ;
// GET ?suites=1 → { suites } : (lot PC8) ses rencontres continuées (oui des deux côtés), pour « Mes scènes ».
//      { action: "masquer", de?, jour? }                        → { ok }        : ne plus voir cette personne ;
//      { action: "couper" | "remettre" }                        → { ok }        : « Ne plus me faire rencontrer », ou l'inverse.
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { continuerLaRencontre, mesRencontresContinuees, campDansLaRencontre, masquerLaRencontre, mesRencontres, reglerLesRencontres, repondreALaRencontre } from "@/lib/direct/rencontre-serveur";

export const dynamic = "force-dynamic";
const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi sur ce téléphone." };

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  if (new URL(request.url).searchParams.get("suites") === "1") return NextResponse.json({ ok: true, suites: await mesRencontresContinuees(supabase, moi) }, { headers: sansCache });
  return NextResponse.json({ ok: true, ...(await mesRencontres(supabase, moi)) }, { headers: sansCache });
}

export async function POST(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 401, headers: sansCache });
  const p = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const r =
    p.action === "repondre"
      ? await repondreALaRencontre(supabase, moi, p)
      : p.action === "camp"
        ? await campDansLaRencontre(supabase, moi, p)
        : p.action === "continuer"
          ? await continuerLaRencontre(supabase, moi, p)
        : p.action === "masquer"
          ? await masquerLaRencontre(supabase, moi, p)
          : p.action === "couper" || p.action === "remettre"
            ? await reglerLesRencontres(supabase, moi, p.action === "couper")
            : { error: "Je ne sais pas faire ça.", statut: 400 };
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.statut || 400, headers: sansCache });
  return NextResponse.json({ ok: true, ...r }, { headers: sansCache });
}
