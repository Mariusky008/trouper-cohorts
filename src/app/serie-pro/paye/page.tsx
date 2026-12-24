// 💳 CLIKME PRO — LE RETOUR DU PAIEMENT D'UN PERSONNAGE DE PLUS (lot P6, `serie-pro-paiement-serveur.ts`) : on vérifie chez
// Stripe que la commande est payée, le personnage entre dans la troupe, puis le téléphone revient dans « Ma série » (son
// adresse privée est gardée par le téléphone : elle ne passe jamais chez Stripe).
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { MARQUE } from "@/lib/marque";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifierAchat } from "@/lib/direct/serie-pro-paiement-serveur";
import { Retour } from "./retour";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };
export const metadata: Metadata = metaPartage({ titre: `Ta série — ${MARQUE}`, description: "Votre activité devient une série.", image: "x=pro", prive: true });

export default async function Page({ searchParams }: { searchParams: Promise<{ commande?: string; session?: string; annule?: string }> }) {
  if (!serieProAllumee()) notFound();
  const sp = await searchParams;
  if (sp.annule) return <Retour titre="Paiement annulé" texte="Rien n’a été payé. Tu peux réessayer quand tu veux." ok={false} />;
  const r = await verifierAchat(createAdminClient(), String(sp.commande ?? ""), String(sp.session ?? ""));
  if ("erreur" in r) return <Retour titre="Paiement pas trouvé" texte={r.erreur} ok={false} />;
  if (r.abonnement !== undefined) return <Retour titre="📅 Tu es abonné à ClikMe Pro" texte={`Paiement reçu. La série de ${r.commerce} continue chaque semaine${r.abonnement ? ` ; prochain renouvellement le ${new Date(r.abonnement).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" })}` : ""}. Tu peux résilier quand tu veux, dans ⚙️ Compte.`} ok />;
  if (r.avis) return <Retour titre="⭐ Ton pack avis est là" texte={`Paiement reçu. ${r.avis} clients peuvent entrer dans la scène de ${r.commerce} avec leur Mini-moi.`} ok />;
  if (r.credits) return <Retour titre={`${r.credits} crédits ajoutés`} texte={`Paiement reçu. Chaque crédit refait un spectacle de ${r.commerce}.`} ok />;
  return <Retour titre={`${r.nom} entre dans ta série`} texte={`Paiement reçu. ${r.nom} rejoint la troupe de ${r.commerce}.`} ok />;
}
