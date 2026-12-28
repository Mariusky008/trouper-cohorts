// ↩️ « RENONCER AU CONTRAT ICI » (`mini-retractation.ts`) : ouverte à tous, sans compte, et toujours là (la loi le demande).
import type { Metadata, Viewport } from "next";
import { MARQUE } from "@/lib/marque";
import { metaPartage } from "@/lib/og/partage";
import { Renoncer } from "./renoncer";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
export const metadata: Metadata = metaPartage({ titre: `Renoncer à un achat — ${MARQUE}`, description: "Tu as 14 jours pour changer d’avis.", image: "x=entree", prive: true });

export default function Page() {
  return <Renoncer />;
}
