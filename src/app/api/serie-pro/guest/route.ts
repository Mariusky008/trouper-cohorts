/**
 * ⭐ CLIKME PRO — LE LIEN DU CLIENT GUEST (`serie-pro-invites.ts`) : sans compte. Il voit qui l'invite et son rôle, fait
 * son selfie (avec son accord) : son Mini-moi joue dans l'épisode spectacle. Il peut dire non, ou se retirer.
 *
 * POST {jeton, action} : `etat` ; `selfie` {selfie, accord} ; `refuser` ; `retirer`.
 */
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { photoDe } from "@/lib/direct/serie-pro-serveur";
import { guestPublic, lireGuest, retirerGuest, selfieGuest } from "@/lib/direct/serie-pro-invites-serveur";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const s = (v: unknown) => String(v ?? "").trim();
const non = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (!serieProAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const action = s(p?.action) || "etat";
  const supabase = createAdminClient();
  const g = await lireGuest(supabase, s(p?.jeton));
  if (!g) return non("Ce lien n’est plus valable.", 404);
  const rendre = async (x: typeof g) => NextResponse.json({ ok: true, guest: await guestPublic(supabase, x) });
  try {
    if (action === "etat") return rendre(g);
    if (action === "selfie") {
      if (p?.accord !== true) return non("Ton accord d’abord.");
      const photo = photoDe(p?.selfie);
      if (!photo) return non("Photo manquante ou trop lourde.");
      const r = await selfieGuest(supabase, g, photo);
      if ("erreur" in r) return non(r.erreur, r.statut);
      return rendre({ ...g, sem: r.semaine, invite: r.semaine.invites!.find((i) => i.id === g.invite.id)! });
    }
    if (action === "refuser" || action === "retirer") {
      const sem = await retirerGuest(supabase, g, action === "refuser");
      return rendre({ ...g, sem, invite: sem.invites!.find((i) => i.id === g.invite.id)! });
    }
    return non("Action inconnue.");
  } catch (e) {
    console.warn("[serie-pro guest]", e instanceof Error ? e.message : String(e));
    return non("Ça n’a pas marché. Réessaie.", 500);
  }
}
