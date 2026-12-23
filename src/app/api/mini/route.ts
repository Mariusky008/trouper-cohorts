/**
 * 🎭 LE PETIT CLIKME (`mini-clikme-serveur.ts`), sans compte : le jeton de son lien suffit.
 * POST {jeton, action} : `etat` ; `role` {role} ; `figurant` {oui} ;
 * `scene` {idee, place, textes, role, image} (elle devient un souvenir) ; `retirer-souvenir` {id} ; `effacer`.
 */
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { carnetDuLien, carnetPublic, choisirRole, direFigurant, effacerCarnet, garderScene, retirerSouvenir } from "@/lib/direct/mini-clikme-serveur";

export const dynamic = "force-dynamic";

const s = (v: unknown) => String(v ?? "").trim();
const non = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (!miniAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  try {
    const jeton = s(p?.jeton);
    let c = await carnetDuLien(supabase, jeton);
    if (!c) return non("Ce lien n’est plus valable.", 404);
    const action = s(p?.action) || "etat";
    if (action === "role") {
      const r = await choisirRole(supabase, c, p?.role);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "figurant") {
      if (typeof p?.oui !== "boolean") return non("Oui ou non ?");
      c = await direFigurant(supabase, c, p.oui);
    } else if (action === "scene") {
      const r = await garderScene(supabase, c, { idee: p?.idee, place: p?.place, textes: p?.textes, role: p?.role, image: p?.image });
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, souvenir: r.id, carnet: await carnetPublic(supabase, r.carnet) });
    } else if (action === "retirer-souvenir") {
      c = await retirerSouvenir(supabase, c, p?.id);
    } else if (action === "effacer") {
      await effacerCarnet(supabase, c, jeton);
      return NextResponse.json({ ok: true, efface: true });
    } else if (action !== "etat") return non("Action inconnue.");
    return NextResponse.json({ ok: true, carnet: await carnetPublic(supabase, c) });
  } catch (e) {
    console.warn("[mini]", e instanceof Error ? e.message : String(e));
    return non("Ça n’a pas marché. Réessaie.", 500);
  }
}
