// 💺 LA PLACE QU’UN AMI T’A GARDÉE (`docs/univers/mini-clikme.md`, lot MC3). Voir `place.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { JETON_MINI, miniAllumee } from "@/lib/direct/mini-clikme";
import { MaPlace } from "./place";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
const titre = `On t’a gardé une place — ${MARQUE}`;
export const metadata: Metadata = { title: { absolute: titre }, description: "Viens t’asseoir : ton Mini-moi t’attend.", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  if (!miniAllumee() || !JETON_MINI.test(jeton)) notFound();
  return <MaPlace jeton={jeton} />;
}
