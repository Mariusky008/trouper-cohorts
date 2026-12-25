// 🎁 LE PETIT CLIKME — LE RETOUR DU PAIEMENT D'UN CADEAU (`mini-cadeau-serveur.ts`) : on vérifie chez Stripe, puis son téléphone (qui
// garde son lien privé) revient à la conversation.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { MARQUE } from "@/lib/marque";
import { deQui, miniAllumee } from "@/lib/direct/mini-clikme";
import { cadeauPaye } from "@/lib/direct/mini-lettres-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { RetourCadeau } from "./retour";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
export const metadata: Metadata = metaPartage({ titre: `Mon Mini-moi — ${MARQUE}`, description: "Un selfie, et il entre en scène.", image: "x=entree", prive: true });

export default async function Page({ searchParams }: { searchParams: Promise<{ commande?: string; annule?: string }> }) {
  if (!miniAllumee()) notFound();
  const sp = await searchParams;
  if (sp.annule) return <RetourCadeau titre="Rien n’a été payé" mot="Sa place l’attend toujours." paye={false} />;
  const r = await cadeauPaye(createAdminClient(), String(sp.commande ?? "")).catch(() => ({ erreur: "On n’a pas pu vérifier ton paiement. Rouvre tes messages dans un instant : rien n’est perdu." }));
  if ("erreur" in r) return <RetourCadeau titre="Paiement pas trouvé" mot={r.erreur} paye={false} />;
  return <RetourCadeau titre="C’est offert, merci !" mot={`La place ${deQui(r.pour)} brille : il ne manque que son selfie.`} lettre={r.lettre} paye />;
}
