// 💌 LE LIEN D'UN MINI-MOI ENVOYÉ À UN AMI (`docs/univers/album.md` § 12) : dans WhatsApp, l'image de ce qu'il dit ; ouvert, on lui
// répond, sans compte. Hors de Google.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { deQui, miniAllumee } from "@/lib/direct/mini-clikme";
import { lettrePublique } from "@/lib/direct/mini-lettres-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { UnMot } from "./mot";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };

type Props = { params: Promise<{ jeton: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { jeton } = await params;
  const x = miniAllumee() ? await lettrePublique(createAdminClient(), jeton).catch(() => null) : null;
  const titre = x ? `Le Mini-moi ${deQui(x.prenom)} est chez toi` : `Mon Mini-moi — ${MARQUE}`;
  const description = x ? "Touche pour lui répondre." : "";
  return {
    title: { absolute: titre },
    description,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    openGraph: { title: titre, description, images: x ? [{ url: `/api/mini/apercu?l=${jeton}`, width: 630, height: 788 }] : [] },
  };
}
export default async function Page({ params }: Props) {
  if (!miniAllumee()) notFound();
  const { jeton } = await params;
  return <UnMot jeton={jeton} lettre={await lettrePublique(createAdminClient(), jeton)} />;
}
