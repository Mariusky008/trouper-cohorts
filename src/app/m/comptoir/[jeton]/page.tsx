// 📍 LE QR DU COMPTOIR D’UN PRO (`docs/univers/mini-clikme.md`, lot MC3). Voir `comptoir.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { JETON_MINI, miniAllumee } from "@/lib/direct/mini-clikme";
import { Comptoir } from "./comptoir";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
const titre = `Ton Mini-moi est ici — ${MARQUE}`;
export const metadata: Metadata = { title: { absolute: titre }, description: "Réveille ton Mini-moi au comptoir.", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  if (!miniAllumee() || !JETON_MINI.test(jeton)) notFound();
  return <Comptoir jeton={jeton} />;
}
