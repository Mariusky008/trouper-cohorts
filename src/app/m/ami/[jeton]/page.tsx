// 🔳 ON VIENT DE SCANNER LE QR CODE DE QUELQU'UN (`docs/univers/album.md` § 38). Hors de Google. Voir `ami.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { qrPublic } from "@/lib/direct/mini-qr-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { Scanne } from "./ami";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
export const metadata: Metadata = metaPartage({ titre: "On devient amis ?", description: "Touche pour me retrouver sur ClikMe.", image: "x=entree", prive: true });

type Props = { params: Promise<{ jeton: string }> };
export default async function Page({ params }: Props) {
  if (!miniAllumee()) notFound();
  const { jeton } = await params;
  return <Scanne qr={jeton} x={await qrPublic(createAdminClient(), jeton)} />;
}
