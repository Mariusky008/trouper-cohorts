/**
 * 🎨 LES MINI-MOI QU'ON CRÉE (`docs/univers/onglet-mini-moi.md`, `mini-crees-serveur.ts`). Le jeton de son lien suffit.
 * POST {jeton, action} : `catalogue` ; `miens` (le tiroir d'une conversation) ;
 * `verifier` {qui, geste} rend `idee`, à payer ensuite, `double`, et `nom`, `court` (ce qui s'affichera) ; ou `refus`, avec une idée à la place ; `creer` {idee} (avec ses crédits) rend `id` ;
 * `publier` {id, oui} ; `prendre` {id} (en émoticône) ; `avec-ma-tete` {id} ; `voter` {id} ; `signaler` {id} ; `envoyer` {ami, id, sur ?} (`sur` : le message à attraper) rend `fil` ; `dire-age` {naissance} ;
 * `concours` rend `palmares` (le dernier résultat, les gagnants d'avant).
 */
import { NextResponse, after } from "next/server";
import { envoyerEmoticone } from "@/lib/direct/mini-amis-serveur";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { carnetDuLien } from "@/lib/direct/mini-clikme-serveur";
import { palmares, voter } from "@/lib/direct/mini-concours-serveur";
import { minisOuverts } from "@/lib/direct/mini-crees";
import { avancer, avecMaTete, cataloguePublic, miensPublics, prendreEmoticone, publier, signalerMini, verifierIdee } from "@/lib/direct/mini-crees-serveur";
import { creerSonMini } from "@/lib/direct/mini-creation-achat-serveur";
import { poserLesOfferts } from "@/lib/direct/mini-offerts-serveur";
import { direAge } from "@/lib/direct/mini-lettres-serveur";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
/** Une image, puis une vidéo de trois secondes : deux à quatre minutes. */
export const maxDuration = 300;

const non = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (!miniAllumee()) return non("Pas encore ouvert.", 404);
  const p = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const supabase = createAdminClient();
  try {
    let c = await carnetDuLien(supabase, String(p?.jeton ?? "").trim());
    if (!c) return non("Ce lien n’est plus valable.", 404);
    if (!minisOuverts(c)) return non("Pas encore ouvert.", 404);
    const tourner = (ids: string[]) => {
      if (ids.length) after(() => Promise.all(ids.map((id) => avancer(supabase, id).catch((e) => console.warn("[mini] création", id, e instanceof Error ? e.message : String(e))))));
    };
    const action = String(p?.action ?? "");
    if (action === "verifier") {
      const r = await verifierIdee(supabase, c, { qui: p?.qui, geste: p?.geste });
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, ...r });
    }
    if (action === "envoyer") {
      const r = await envoyerEmoticone(supabase, c, p?.ami, p?.id, p?.sur);
      return "erreur" in r ? non(r.erreur, r.statut) : NextResponse.json({ ok: true, fil: r.fil });
    }
    if (action === "concours") return NextResponse.json({ ok: true, palmares: await palmares(supabase) });
    if (action === "miens") {
      const miens = await miensPublics(supabase, c);
      tourner(miens.filter((x) => x.etat === "tourne").map((x) => x.id));
      return NextResponse.json({ ok: true, miens });
    }
    let id = "";
    if (action === "creer") {
      const r = await creerSonMini(supabase, c, p?.idee);
      if ("erreur" in r) return non(r.erreur, r.statut);
      id = r.id;
    } else if (action === "avec-ma-tete") {
      const r = await avecMaTete(supabase, c, p?.id);
      if ("erreur" in r) return non(r.erreur, r.statut);
      id = r.id;
    } else if (action === "publier" || action === "prendre" || action === "voter") {
      const r = action === "publier" ? await publier(supabase, c, p?.id, p?.oui === true) : action === "prendre" ? await prendreEmoticone(supabase, c, p?.id) : await voter(supabase, c, p?.id);
      if ("erreur" in r) return non(r.erreur, r.statut);
    } else if (action === "dire-age") {
      const r = await direAge(supabase, c, p?.naissance);
      if ("erreur" in r) return non(r.erreur, r.statut);
      c = r.carnet;
    } else if (action === "signaler") {
      await signalerMini(supabase, c, p?.id);
      return NextResponse.json({ ok: true });
    } else if (action !== "catalogue") return non("Action inconnue.");
    let catalogue = await cataloguePublic(supabase, c);
    if (action === "catalogue" && (await poserLesOfferts(supabase, c, catalogue.miens, new URL(request.url).origin).catch((e) => (console.warn("[mini] offerts", e instanceof Error ? e.message : String(e)), false)))) catalogue = await cataloguePublic(supabase, c);
    tourner(catalogue.miens.filter((x) => x.etat === "tourne").map((x) => x.id));
    return NextResponse.json({ ok: true, catalogue, ...(id ? { id } : {}) });
  } catch (e) {
    console.warn("[mini] crees", e instanceof Error ? e.message : String(e));
    return non("Ça n’a pas marché. Réessaie.", 500);
  }
}
