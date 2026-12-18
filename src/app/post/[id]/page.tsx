// 📤 LE POST PARTAGÉ — `clikme.fr/post/<id>` (lots AM6 et AM7, `docs/univers/inviter-ajouter-partager.md`).
//
// Le lien que j'envoie avec ma vidéo de 8 s : son aperçu est ma photo, ma figurine au bord et « TA PLACE ? »
// (`opengraph-image.tsx`). La page, sans compte : la photo, ma figurine assise au bord avec ma phrase, une place libre qui
// brille, et « Crée ton Mini-moi pour t'asseoir » ; l'invitation suit jusqu'à ma table, comme la bande-annonce.
// (`/p/<jeton>` est déjà le lien court de l'Espace Pro : d'où `/post/`.)
import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { lirePartage } from "@/lib/direct/partage-post-serveur";
import { habitantCourant } from "@/lib/direct/habitant";
import { PHRASES_PARTAGE as P } from "@/lib/direct/amis";
import { PostPartage } from "./post-partage";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b0806" };

const lire = cache(async (id: string) => lirePartage(createAdminClient(), id).catch(() => null));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const x = await lire(id);
  if (!x) return { title: "ClikMe", robots: { index: false, follow: false } };
  const titre = P.titreApercu(x.hote.prenom);
  return { title: `${titre} · ClikMe`, description: P.descriptionApercu, robots: { index: false, follow: false }, openGraph: { title: titre, description: P.descriptionApercu }, twitter: { card: "summary_large_image", title: titre, description: P.descriptionApercu } };
}

export default async function PagePostPartage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [x, moi] = await Promise.all([lire(id), habitantCourant(createAdminClient()).catch(() => null)]);
  return <PostPartage x={x} aUneFigurine={Boolean(moi)} />;
}
