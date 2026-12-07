// 📺 « COMMENTER UNE VIDÉO DU JOUR » (lot R9 ; `docs/univers/fil-figurines.md`, section 7 quater).
//
// On choisit une vidéo du jour, puis son moment (en jaune, là où la salle a réagi) ; « 💬 Commenter ce moment » : une
// pancarte, un écrit ou sa voix, et des gags. À cette seconde, la vidéo s'arrête pour ceux qui la regardent et sa figurine
// surgit dessus. `?video=<id>` : la vidéo déjà choisie (le « ⏱ Commenter » d'une carte du fil). Il faut sa figurine : sans
// compte sur ce navigateur, retour à l'appli.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { figurineDuStudio } from "@/app/essai-video/figurine-du-studio";
import { CommenterUnMoment } from "./commenter";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Commenter une vidéo du jour — ClikMe", robots: { index: false, follow: false } };

export default async function PageCommenter({ searchParams }: { searchParams: Promise<{ video?: string }> }) {
  const { fig, moi } = await figurineDuStudio();
  if (!moi || fig.genre !== "vivante") redirect("/collection");
  const { video } = await searchParams;
  return <CommenterUnMoment video={typeof video === "string" && /^[\w-]{6,20}$/.test(video) ? video : null} />;
}
