// 🚪 LES VISITES ET LES SOUVENIRS — chantier « Univers », lot 6 (`lib/direct/visites.ts`, `visites-serveur.ts`).
//
// GET ?cle=<clé de profil>                        → { vue } : ce que voit celui qui entre (selon qui peut entrer)
// GET ?moi=1                                       → { visites } : chez moi — qui est passé, les souvenirs, qui entre
// GET ?publics=1                                   → { publics } : les univers ouverts à tous (« Découvrir », lot 7)
// POST { action: "frapper", cle }                  → frapper à la porte (il est prévenu, une fois par jour)
// POST { action: "coucou", cle, geste?, e? }        → 👋 (lot F2 du fil) lui faire coucou : sa figurine apparaît chez lui
//                                                    (« Quoi de neuf ? » : geste coucou | allez (e : l'emoji de la passion) | mdr | bravo)
// POST { action: "souvenir", cle, objet, mot? }    → laisser un souvenir (ses proches seulement ; il l'accepte ou non)
// POST { action: "signaler", cle }                 → signaler un univers (pour l'équipe)
// POST { action: "decider", id, oui }              → chez moi : accepter (il se pose) ou refuser un souvenir
// POST { action: "retirer", id }                   → chez moi : retirer un souvenir posé
// POST { action: "vu" }                            → chez moi : j'ai découvert qui est passé (plus « nouveau »)
// POST { action: "ignorer", cle }                  → chez moi : ignorer la demande d'un inconnu qui a frappé
// POST { action: "visibilite", visibilite, adulte? } → chez moi : qui peut entrer (« tous » : 18 ans ou plus déclarés)
// POST { action: "regarder", cle, id? | lien? }   → 🎬 « Regarder à deux » (ses proches) : une vidéo de ma télé du jour
//                                                   (`id`) ou un lien YouTube ; ma séance est prête, il est invité →
//                                                   { titre } (`ma-maison.md`, section 24)
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { choisirVisibilite, deciderSouvenir, faireCoucou, frapper, ignorerDemande, laisserSouvenir, marquerVisitesVues, mesVisites, retirerSouvenir, signalerUnivers, universPublics, visiterUnivers } from "@/lib/direct/visites-serveur";
import { proposerDeRegarder } from "@/lib/direct/salons-ouverts-serveur";

export const dynamic = "force-dynamic";

const sansCache = { "cache-control": "private, no-store" };
const SANS_COMPTE = { error: "Crée d’abord ton Mini-moi." };

export async function GET(request: Request) {
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  const q = new URL(request.url).searchParams;
  if (q.get("publics")) return NextResponse.json({ ok: true, publics: await universPublics(supabase) }, { headers: sansCache });
  if (q.get("moi")) {
    if (!moi) return NextResponse.json(SANS_COMPTE, { status: 403 });
    const v = await mesVisites(supabase, moi.id);
    return v ? NextResponse.json({ ok: true, visites: v }, { headers: sansCache }) : NextResponse.json({ error: "Crée d’abord ton univers." }, { status: 404, headers: sansCache });
  }
  return NextResponse.json({ ok: true, vue: await visiterUnivers(supabase, moi, q.get("cle")) }, { headers: sansCache });
}

export async function POST(request: Request) {
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  const moi = await habitantCourant(supabase);
  if (!moi) return NextResponse.json(SANS_COMPTE, { status: 403 });
  if (p?.action === "regarder") {
    const x = await proposerDeRegarder(supabase, moi, p);
    return NextResponse.json(x.error ? { error: x.error } : { ok: true, titre: x.titre }, { status: x.error ? (x.statut ?? 400) : 200, headers: sansCache });
  }
  const r =
    p?.action === "frapper"
      ? await frapper(supabase, moi, p.cle)
      : p?.action === "coucou"
        ? await faireCoucou(supabase, moi, p.cle, p.geste, p.e)
        : p?.action === "souvenir"
        ? await laisserSouvenir(supabase, moi, p.cle, p.objet, p.mot)
        : p?.action === "signaler"
          ? await signalerUnivers(supabase, moi, p.cle)
          : p?.action === "decider"
            ? await deciderSouvenir(supabase, moi.id, p.id, p.oui)
            : p?.action === "retirer"
              ? await retirerSouvenir(supabase, moi.id, p.id)
              : p?.action === "visibilite"
                ? await choisirVisibilite(supabase, moi.id, p.visibilite, p.adulte)
                : p?.action === "vu"
                  ? await marquerVisitesVues(supabase, moi.id)
                  : p?.action === "ignorer"
                    ? await ignorerDemande(supabase, moi.id, p.cle)
                    : { error: "Demande incomplète.", statut: 400 };
  return NextResponse.json(r.error ? { error: r.error } : { ok: true }, { status: r.error ? (r.statut ?? 400) : 200, headers: sansCache });
}
