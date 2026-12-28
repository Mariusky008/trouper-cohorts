// 🪙 LE PETIT CLIKME — LE RETOUR DU PAIEMENT DES CRÉDITS (`mini-credits-achat-serveur.ts`) : on vérifie chez Stripe, puis son téléphone
// (qui garde son lien privé) revient à ses messages.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { verifierAchatCredits } from "@/lib/direct/mini-credits-achat-serveur";
import { PREMIER_FILM, enCredits, enFilms, filmsEnMots } from "@/lib/direct/mini-film";
import { metaPartage } from "@/lib/og/partage";
import { createAdminClient } from "@/lib/supabase/admin";
import { RetourCredits } from "./retour";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
export const metadata: Metadata = metaPartage({ titre: `Mes crédits — ${MARQUE}`, description: "Un film de vous deux.", image: "x=entree", prive: true });

export default async function Page({ searchParams }: { searchParams: Promise<{ commande?: string; annule?: string }> }) {
  if (!miniAllumee()) notFound();
  const sp = await searchParams;
  if (sp.annule) return <RetourCredits titre="Rien n’a été payé" mot="Tout t’attend, comme avant." paye={false} />;
  const r = await verifierAchatCredits(createAdminClient(), String(sp.commande ?? ""));
  if ("erreur" in r) return <RetourCredits titre="Paiement pas trouvé" mot={r.erreur} paye={false} />;
  if (r.credits === PREMIER_FILM) return <RetourCredits titre="Ton film est payé" mot="Vos deux Mini-moi sont prêts. S’il rate, tes crédits te sont rendus." ami={r.ami} pour={r.pour} paye />;
  if (r.formule) return <RetourCredits titre="Ton abonnement a commencé" mot={`De quoi tourner ${filmsEnMots(r.credits)}, ce mois-ci.`} ami={r.ami} pour={r.pour} abonne paye />;
  if (r.pour) return <RetourCredits titre={`${enCredits(r.credits)} de plus, merci\u00a0!`} mot="Ils n’ont pas de date limite." pour={r.pour} paye />;
  const { reste } = enFilms(r.credits);
  return <RetourCredits titre={`${enCredits(r.credits)} de plus, merci\u00a0!`} mot={`De quoi tourner ${filmsEnMots(r.credits)}${reste ? `. Et ${enCredits(reste)} d’avance pour le suivant` : ""}.`} ami={r.ami} pour={r.pour} paye />;
}
