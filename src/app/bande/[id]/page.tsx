// 🎟️ L'INVITATION DANS UNE BANDE DE POTES — `clikme.fr/bande/<id>`, le lien qu'un ami envoie depuis Mes bandes
// (`app/collection/bande-amis.tsx`, `lib/direct/bande-amis-serveur.ts`, `docs/univers/mes-bandes.md`).
//
// Sans compte : celui qui invite assis à sa table, ceux qui sont déjà là, sa chaise libre qui s'allume, pourquoi venir
// (chaque soir un truc à vivre ensemble), et « Prendre ma place ». L'aperçu du lien dans WhatsApp montre la même table
// (`opengraph-image.tsx`). Ouvrir la page ne prend pas de place : seul le bouton le fait.
import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { universPourTous } from "@/lib/direct/univers-pour-tous";
import { habitantCourant } from "@/lib/direct/habitant";
import { invitationBandeAmis } from "@/lib/direct/bande-amis-serveur";
import { PHRASES_MES_BANDES as P } from "@/lib/direct/mes-bandes";
import { InvitationBande } from "./invitation";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0c0a18" };

const lireInvitation = cache(async (id: string) => invitationBandeAmis(createAdminClient(), id).catch(() => null));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const inv = await lireInvitation((await params).id);
  if (!inv) return { title: "ClikMe", robots: { index: false, follow: false } };
  const titre = P.invTitre(inv.hote.prenom);
  const description = inv.mot ? `« ${inv.mot} » · ${P.invReste(inv.libres)}` : `${P.invReste(inv.libres)} · ${P.raisons[0].t}.`;
  return { title: `${titre} · ClikMe`, description, robots: { index: false, follow: false }, openGraph: { title: titre, description }, twitter: { card: "summary_large_image", title: titre, description } };
}

export default async function PageInvitationBande({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const [inv, moi] = await Promise.all([lireInvitation(id), habitantCourant(supabase).catch(() => null)]);
  return <InvitationBande invitation={inv} id={id} aUneFigurine={Boolean(moi)} univers={universPourTous()} />;
}
