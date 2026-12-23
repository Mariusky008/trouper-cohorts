/**
 * ⭐ CLIKME PRO — LE LIEN DE L'INVITATION À LAISSER UN AVIS (`serie-pro-avis-serveur.ts`), sans compte. Le téléphone du
 * client garde son avis (`id`) et sa clé (`cle`).
 *
 * POST {jeton, action, id?, cle?} : `etat` ; `entrer` {selfie?, prenom?} (son Mini-moi, ou la silhouette) ; `suivre` (son
 * rush) ; `avis` {prenom, note, texte, accord} (les compliments) ; `depot` {type} ; `garder` {fichier} ; `contact`
 * {email, tel, cadeaux} ; `garder-mini` {prenom, ville, tel?, cadeaux?, mini?} (son petit ClikMe) ; `retirer`. Et, depuis une vidéo-message : POST {message, action: "stop"}.
 */
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { telValide } from "@/lib/direct/serie-pro-avis";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { garderMiniMoi, oublierAvis } from "@/lib/direct/mini-clikme-serveur";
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
        role: p?.role,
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
    // 🎭 « Garder mon Mini-moi » : son petit ClikMe (`/m/<jeton>`). Son numéro ne va au commerce que s'il coche la case.
    if (action === "garder-mini") {
      if (!miniAllumee()) return non("Pas encore ouvert.", 404);
      if (p?.cadeaux === true && !telValide(p?.tel))
        return non(p?.tel ? "Ce numéro n’a pas l’air juste." : "Ton numéro, pour recevoir les cadeaux.");
      const r = await garderMiniMoi(supabase, g, a, {
        jeton: p?.mini,
        prenom: p?.prenom,
        ville: p?.ville,
        tel: p?.tel,
      });
      if ("erreur" in r) return non(r.erreur, r.statut);
      a = r.avis;
      if (p?.cadeaux === true) {
        const k = await donnerContact(supabase, g.siteId, a, {
          email: a.contact?.email,
          tel: p?.tel,
          cadeaux: true,
        });
        if (!("erreur" in k)) a = k.avis;
      }
      return rendre({ mini: r.jeton });
    }
    if (action === "retirer") {
      // (« Ton Mini-moi, ton avis et ta vidéo » : celui qu'il avait gardé aussi, s'il ne vient que de cet avis)
      if (a.carnet) await oublierAvis(supabase, a.carnet, a.id);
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
