/**
 * ⭐ CLIKME PRO — LE LIEN DE L'INVITATION À LAISSER UN AVIS (`serie-pro-avis-serveur.ts`), sans compte. Le téléphone du
 * client garde son avis (`id`) et sa clé (`cle`).
 *
 * POST {jeton, action, id?, cle?} : `etat` ; `entrer` {selfie?, prenom?} (son Mini-moi, ou la silhouette) ; `suivre` (son
 * rush) ; `avis` {prenom, note, texte, accord} (les compliments) ; `depot` {type} ; `garder` {fichier} ; `contact`
 * {email, tel, cadeaux} ; `retirer`. Et, depuis une vidéo-message : POST {message, action: "stop"}.
 */
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { photoDe } from "@/lib/direct/serie-pro-serveur";
import {
  avisDuClient,
  avisPublic,
  depotClient,
  donnerAvis,
  donnerContact,
  entrerClient,
  garderClient,
  retirerAvis,
  scenePublique,
  siteDuLienAvis,
  stopMessages,
  suivreClient,
} from "@/lib/direct/serie-pro-avis-serveur";

export const dynamic = "force-dynamic";
/** Son Mini-moi : trente secondes à une minute. */
export const maxDuration = 300;

const s = (v: unknown) => String(v ?? "").trim();
const non = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (!serieProAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const action = s(p?.action) || "etat";
  const supabase = createAdminClient();
  try {
    if (action === "stop")
      return (await stopMessages(supabase, s(p?.message)))
        ? NextResponse.json({ ok: true })
        : non("Ce lien n’est plus valable.", 404);
    const g = await siteDuLienAvis(supabase, s(p?.jeton));
    if (!g) return non("Ce lien n’est plus valable.", 404);
    let a = p?.id ? await avisDuClient(supabase, g.siteId, p.id, p.cle) : null;
    const rendre = async (plus: Record<string, unknown> = {}) =>
      NextResponse.json({
        ok: true,
        scene: await scenePublique(supabase, g),
        avis: a
          ? await avisPublic(supabase, g.siteId, a, { contact: true })
          : null,
        ...plus,
      });
    if (action === "etat") return rendre();
    if (action === "entrer") {
      const selfie = p?.selfie ? photoDe(p.selfie) : null;
      if (p?.selfie && !selfie) return non("Photo manquante ou trop lourde.");
      const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        request.headers.get("x-real-ip") ||
        "inconnue";
      const r = await entrerClient(supabase, g, {
        selfie,
        prenom: p?.prenom,
        ip,
        avis: a,
      });
      if ("erreur" in r) return non(r.erreur, r.statut);
      a = r.avis;
      return rendre(r.cle ? { id: r.avis.id, cle: r.cle } : {});
    }
    if (!a) return non("Ton avis n’est plus là. Recommence.", 404);
    if (action === "suivre") {
      a = await suivreClient(supabase, g.siteId, a);
      return rendre();
    }
    if (action === "avis") {
      const r = await donnerAvis(supabase, g, a, {
        prenom: p?.prenom,
        note: p?.note,
        texte: p?.texte,
        accord: p?.accord,
      });
      if ("erreur" in r) return non(r.erreur, r.statut);
      a = r.avis;
      return rendre();
    }
    if (action === "depot") {
      const r = await depotClient(supabase, g.siteId, a, s(p?.type));
      if ("erreur" in r) return non(r.erreur, r.statut);
      return NextResponse.json({ ok: true, ...r });
    }
    if (action === "garder") {
      const r = await garderClient(supabase, g.siteId, a, s(p?.fichier));
      if ("erreur" in r) return non(r.erreur, r.statut);
      a = r.avis;
      return rendre();
    }
    if (action === "contact") {
      const r = await donnerContact(supabase, g.siteId, a, {
        email: p?.email,
        tel: p?.tel,
        cadeaux: p?.cadeaux,
      });
      if ("erreur" in r) return non(r.erreur, r.statut);
      a = r.avis;
      return rendre();
    }
    if (action === "retirer") {
      await retirerAvis(supabase, g.siteId, a);
      a = null;
      return rendre({ retire: true });
    }
    return non("Action inconnue.");
  } catch (e) {
    console.warn(
      "[serie-pro avis]",
      e instanceof Error ? e.message : String(e),
    );
    return non("Ça n’a pas marché. Réessaie.", 500);
  }
}
