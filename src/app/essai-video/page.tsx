// 🎥 L'ESSAI « MA FIGURINE À L'ÉCRAN » (2 décembre 2026, le propriétaire : « j'aurais aimé que ce fil soit comme des
// vidéos YouTube, mais à la place des gens ce sont des figurines ») — une page d'essai, liée de nulle part, pour voir si la
// figurine suit bien le visage sur un iPhone, et s'enregistrer en vidéo verticale avec sa vraie voix.
//
// Sa figurine (le cookie d'habitant) dans sa pièce ; sans compte sur ce navigateur, la figurine de démonstration (celle du
// propriétaire). Le visage ne quitte jamais le téléphone, la vidéo n'est envoyée nulle part. (Le studio qui publie dans le
// fil des figurines : `/collection/creer-video`.)
import type { Metadata } from "next";
import { StudioFigurine } from "./studio";
import { figurineDuStudio } from "./figurine-du-studio";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Mon Mini-moi à l’écran — essai", robots: { index: false, follow: false } };

export default async function PageEssaiVideo() {
  const { fig } = await figurineDuStudio();
  return <StudioFigurine fig={fig} />;
}
