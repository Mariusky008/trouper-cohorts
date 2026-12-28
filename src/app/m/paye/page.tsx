// 💳 LE PETIT CLIKME — LE RETOUR DU PAIEMENT (lot MC4, `mini-achat-serveur.ts`) : on vérifie chez Stripe, puis son téléphone
// (qui garde son lien privé) revient chez lui et fabrique son Mini-moi.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { MARQUE } from "@/lib/marque";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { verifierAchatMini } from "@/lib/direct/mini-achat-serveur";
import { verifierCreation } from "@/lib/direct/mini-creation-achat-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { RetourPaiement } from "./retour";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
export const metadata: Metadata = metaPartage({ titre: `Mon Mini-moi — ${MARQUE}`, description: "Un selfie, et il entre en scène.", image: "x=entree", prive: true });

export default async function Page({ searchParams }: { searchParams: Promise<{ commande?: string; /** 🎨 un Mini-moi inventé */ mini?: string; annule?: string }> }) {
  if (!miniAllumee()) notFound();
  const sp = await searchParams;
  if (sp.annule) return <RetourPaiement titre="Rien n’a été payé" mot="Ton Mini-moi t’attend toujours." role="" />;
  if (sp.mini) {
    const cree = await verifierCreation(createAdminClient(), sp.mini);
    if ("erreur" in cree) return <RetourPaiement titre="Paiement pas trouvé" mot={cree.erreur} role="" />;
    return <RetourPaiement titre="C’est payé, merci !" mot="On le filme avec ta tête." role="" mini={cree.id} />;
  }
  const r = await verifierAchatMini(createAdminClient(), String(sp.commande ?? ""));
  if ("erreur" in r) return <RetourPaiement titre="Paiement pas trouvé" mot={r.erreur} role="" />;
  return <RetourPaiement titre="C’est payé, merci !" mot={r.mouvement ? "Il s’échauffe." : "Il enfile son costume."} role={r.mouvement ?? r.roles[0]} />;
}
