// 🎬 « ＋ CRÉER » : FILMER SA VIDÉO POUR LE FIL DES FIGURINES (lot F1 ; `docs/univers/fil-figurines.md`).
//
// Le studio de l'essai (`/essai-video`) : sa caméra fait bouger SA figurine, avec sa vraie voix, une minute au plus ; on
// choisit un sujet (et sa question du jour) si on veut, on revoit, on publie. Il faut sa figurine : sans compte sur ce
// navigateur, retour à l'appli.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { jourParis } from "@/lib/jour-paris";
import { StudioFigurine } from "@/app/essai-video/studio";
import { figurineDuStudio } from "@/app/essai-video/figurine-du-studio";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Ma vidéo — ClikMe", robots: { index: false, follow: false } };

export default async function PageCreerVideo() {
  const { fig, moi } = await figurineDuStudio();
  if (!moi || fig.genre !== "vivante") redirect("/collection");
  return <StudioFigurine fig={fig} publication={{ jour: jourParis() }} />;
}
