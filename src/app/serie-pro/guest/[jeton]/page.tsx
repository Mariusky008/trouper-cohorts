// ⭐ CLIKME PRO — LE LIEN DU CLIENT GUEST (`lib/direct/serie-pro-invites.ts`) : sans compte. Voir `guest.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { JETON_GUEST } from "@/lib/direct/serie-pro-invites-serveur";
import { Guest } from "./guest";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };
export const metadata: Metadata = { title: { absolute: `Tu es invité dans l’épisode — ${MARQUE}` }, robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  if (!serieProAllumee()) notFound();
  const { jeton } = await params;
  if (!JETON_GUEST.test(jeton)) notFound();
  return <Guest jeton={jeton} />;
}
