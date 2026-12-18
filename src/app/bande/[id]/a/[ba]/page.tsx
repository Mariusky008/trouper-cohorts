// 🎬 LA BANDE-ANNONCE DE L'INVITATION — `clikme.fr/bande/<table>/a/<ba>` (lot AM2, `docs/univers/inviter-ajouter-partager.md`).
//
// Le lien que ma figurine envoie (WhatsApp, SMS) : son aperçu est la chaise à son prénom (`opengraph-image.tsx`). La page
// est le portail sans compte (lot AM3, `portail.tsx`) : la bande-annonce jouée, le vrai dernier post, « Crée ta figurine
// pour lui répondre ».
import type { Metadata } from "next";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Viewport } from "next";
import { lireBandeAnnonce, postDeLaBandeAnnonce } from "@/lib/direct/bande-annonce-serveur";
import { universPourTous } from "@/lib/direct/univers-pour-tous";
import { habitantCourant } from "@/lib/direct/habitant";
import { Portail } from "./portail";
import { PHRASES_BA as P } from "@/lib/direct/amis";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b0806" };

const lire = cache(async (id: string, ba: string) => lireBandeAnnonce(createAdminClient(), id, ba).catch(() => null));

export async function generateMetadata({ params }: { params: Promise<{ id: string; ba: string }> }): Promise<Metadata> {
  const { id, ba } = await params;
  const x = await lire(id, ba);
  if (!x) return { title: "ClikMe", robots: { index: false, follow: false } };
  const titre = P.titreApercu(x.hote.prenom, x.pour);
  return { title: `${titre} · ClikMe`, description: P.descriptionApercu, robots: { index: false, follow: false }, openGraph: { title: titre, description: P.descriptionApercu }, twitter: { card: "summary_large_image", title: titre, description: P.descriptionApercu } };
}

export default async function PageBandeAnnonce({ params }: { params: Promise<{ id: string; ba: string }> }) {
  const { id, ba } = await params;
  const supabase = createAdminClient();
  const [x, post, moi] = await Promise.all([lire(id, ba), postDeLaBandeAnnonce(supabase, id, ba).catch(() => null), habitantCourant(supabase).catch(() => null)]);
  return <Portail x={x} post={post} aUneFigurine={Boolean(moi)} univers={universPourTous()} />;
}
