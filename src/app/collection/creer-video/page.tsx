// 🎬 « ＋ CRÉER » : FILMER SA VIDÉO POUR LE FIL DES FIGURINES (lot F1 ; `docs/univers/fil-figurines.md`).
//
// Le studio de l'essai (`/essai-video`) : sa caméra fait bouger SA figurine, avec sa vraie voix, une minute au plus ; on
// choisit un sujet (et sa question du jour) si on veut, on revoit, on publie. `?reponse=<vidéo>` (lot F3) : une réponse
// en vidéo, qui se colle à la suite de la conversation. `?bande=<id>` (lot L5) : filmée pour sa bande seule, envoyée dans
// le salon de la bande, sans aller dans le fil. `?mode=pancarte` et `?gags=1` (lot R8) : la façon de départ — la pancarte
// (sans micro), le tiroir des gags ouvert — depuis la carte toutes les cinq vidéos et depuis « Répondre ». Il faut sa figurine : sans compte sur ce
// navigateur, retour à l'appli. `?scene=moi|<clé>` (lot SC5b de la scène du jour) : filmée pour une scène — « 🎥 Là où je
// suis » dans la sienne, ou entrer dans celle d'un ami en vidéo — 15 s au plus, elle reste dans la scène. `?balade=1` (lot
// AB2) : « 🚶 Une balade », son ange, son démon ou sa figurine qui marchent dans ce qu'il filme (`lib/direct/balade.ts`).
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { jourParis } from "@/lib/jour-paris";
import { StudioFigurine } from "@/app/essai-video/studio";
import { figurineDuStudio } from "@/app/essai-video/figurine-du-studio";
import { createAdminClient } from "@/lib/supabase/admin";
import { videoARepondre } from "@/lib/direct/videos-figurines-serveur";
import { ID_BANDE } from "@/lib/direct/bande";
import { modeCreer } from "@/lib/direct/creer";
import { sceneDuStudio } from "@/lib/direct/scene-du-jour-serveur";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata: Metadata = { title: "Ma vidéo — ClikMe", robots: { index: false, follow: false } };

export default async function PageCreerVideo({ searchParams }: { searchParams: Promise<{ reponse?: string; bande?: string; mode?: string; gags?: string; scene?: string; balade?: string }> }) {
  const { fig, moi } = await figurineDuStudio();
  if (!moi || fig.genre !== "vivante") redirect("/collection");
  // ↩ (lot F3) « Répondre en vidéo » : la vidéo à laquelle il répond (absente ou d'une autre maison : une vidéo à lui)
  const { reponse, bande: b, mode, gags, scene: sc, balade } = await searchParams;
  // 🚶 (lot AB2) une balade : publiée dans le fil des figurines, comme une vidéo
  if (balade === "1") return <StudioFigurine fig={fig} publication={{ jour: jourParis(), mode: modeCreer(mode), balade: true }} />;
  // 🎭 pour une scène du jour (la sienne ou celle d'un ami) : fermée, ou pas la sienne à voir → retour à l'onglet
  if (sc) {
    const scene = await sceneDuStudio(createAdminClient(), moi, sc).catch(() => null);
    if (!scene) redirect("/collection#figurines");
    return <StudioFigurine fig={fig} publication={{ jour: jourParis(), mode: modeCreer(mode), gags: gags === "1", scene }} />;
  }
  // 🔥 pour sa bande (l'identifiant seul ; le serveur vérifie, à l'envoi, qu'il en est et qu'il a dit oui)
  const bande = typeof b === "string" && ID_BANDE.test(b) ? b : null;
  const cible = !bande && reponse ? await videoARepondre(createAdminClient(), moi, reponse).catch(() => null) : null;
  return <StudioFigurine fig={fig} publication={{ jour: jourParis(), mode: modeCreer(mode), gags: gags === "1", ...(bande ? { bande } : {}), ...(cible ? { reponse: { id: cible.id, prenom: cible.moi ? "toi" : cible.prenom, vignette: cible.vignette, ...(cible.question ? { question: cible.question } : {}) } } : {}) }} />;
}
