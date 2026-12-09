// 🔗 LA SCÈNE DU JOUR, PAR LE LIEN WHATSAPP — `clikme.fr/scene/<id>` (lot SC2, `docs/univers/scene-du-jour.md`).
//
// Sans compte, sans appli, sans selfie : la scène se joue tout de suite, et l'on y entre d'un geste avec la figurine de
// départ. Celui qui a envoyé le lien le voit aussitôt. L'aperçu du lien dans WhatsApp montre sa figurine
// (`opengraph-image.tsx`). Le lien ne vaut que pour la scène de ce jour-là.
import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { jetonInviteValide, sceneDuLien } from "@/lib/direct/scene-du-jour-serveur";
import { PHRASES_SCENE } from "@/lib/direct/scene-du-jour";
import { EntrerParLeLien } from "./entrer";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#12060F" };

const lire = cache(async (id: string) => sceneDuLien(createAdminClient(), id, jetonInviteValide((await cookies()).get("clikme_scene_invite")?.value)).catch(() => null));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const scene = await lire((await params).id);
  if (!scene) return { title: "ClikMe", robots: { index: false, follow: false } };
  const titre = PHRASES_SCENE.lienTitre(scene.de.prenom);
  const description = "Entre dans sa scène en un toucher, sans compte.";
  return { title: `${titre} · ClikMe`, description, robots: { index: false, follow: false }, openGraph: { title: titre, description }, twitter: { card: "summary_large_image", title: titre, description } };
}

export default async function PageScene({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EntrerParLeLien id={id} depart={await lire(id)} />;
}
