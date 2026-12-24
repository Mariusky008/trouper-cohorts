// ⭐ CLIKME PRO — LE LIEN DU CLIENT GUEST (`lib/direct/serie-pro-invites.ts`) : sans compte. Voir `guest.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { JETON_GUEST, lireGuest } from "@/lib/direct/serie-pro-invites-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { Guest } from "./guest";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };
type Props = { params: Promise<{ jeton: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { jeton } = await params;
  const g = serieProAllumee() ? await lireGuest(createAdminClient(), jeton).catch(() => null) : null;
  return metaPartage({ titre: g ? `${g.serie.commerce.nom} t’invite dans son épisode` : "Une invitation dans l’épisode", description: "Un selfie, et ton Mini-moi joue dans la série.", image: `guest=${encodeURIComponent(jeton)}`, prive: true });
}

export default async function Page({ params }: Props) {
  if (!serieProAllumee()) notFound();
  const { jeton } = await params;
  if (!JETON_GUEST.test(jeton)) notFound();
  return <Guest jeton={jeton} />;
}
