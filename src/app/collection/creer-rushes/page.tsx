// 🎬 « ＋ CRÉER » → « AVEC MES RUSHES » (11 décembre 2026, maquette validée https://claude.ai/artifact/EMaNmnbLTJwE88HtguJvWF) :
// une vidéo montée sur le téléphone avec ses rushes déjà tournés (sur fond vert, détourés) : un décor des univers de la
// scène, jusqu'à six plans dans l'ordre, une bulle par plan, et sa vraie voix en une prise pendant que le montage défile
// (sans voix : les bulles et la musique de son humeur). Rien n'est généré. Elle part dans le fil des figurines comme
// toute vidéo ＋ Créer. Il faut sa figurine : sans compte sur ce navigateur, retour à l'appli.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { aSaFigurineVivante } from "@/app/essai-video/figurine-du-studio";
import { MontageRushes } from "./montage";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Avec mes rushes — ClikMe", robots: { index: false, follow: false } };

export default async function PageCreerRushes() {
  if (!(await aSaFigurineVivante())) redirect("/collection");
  return <MontageRushes />;
}
