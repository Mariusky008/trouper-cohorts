// 💳 CLIKME PRO — LE RETOUR DU PAIEMENT D'UN PERSONNAGE DE PLUS (lot P6, `serie-pro-paiement-serveur.ts`) : on vérifie chez
// Stripe que la commande est payée, le personnage entre dans la troupe, puis le téléphone revient dans « Ma série » (son
// adresse privée est gardée par le téléphone : elle ne passe jamais chez Stripe).
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifierAchat } from "@/lib/direct/serie-pro-paiement-serveur";
import { Retour } from "./retour";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };
export const metadata: Metadata = { title: { absolute: `Ta série — ${MARQUE}` }, robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ commande?: string; session?: string; annule?: string }> }) {
  if (!serieProAllumee()) notFound();
  const sp = await searchParams;
  if (sp.annule) return <Retour titre="Paiement annulé" texte="Rien n’a été payé. Tu peux réessayer quand tu veux." ok={false} />;
  const r = await verifierAchat(createAdminClient(), String(sp.commande ?? ""), String(sp.session ?? ""));
  if ("erreur" in r) return <Retour titre="Paiement pas trouvé" texte={r.erreur} ok={false} />;
  if (r.avis) return <Retour titre="⭐ L’option avis est active" texte={`Paiement reçu. Jusqu’au ${new Date(r.avis).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" })}, tes clients entrent dans la scène de ${r.commerce} avec leur Mini-moi.`} ok />;
  if (r.credits) return <Retour titre={`${r.credits} crédits ajoutés`} texte={`Paiement reçu. Chaque crédit refait un spectacle de ${r.commerce}.`} ok />;
  return <Retour titre={`${r.nom} entre dans ta série`} texte={`Paiement reçu. ${r.nom} rejoint la troupe de ${r.commerce}.`} ok />;
}
