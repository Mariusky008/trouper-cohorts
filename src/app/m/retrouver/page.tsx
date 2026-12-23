// 🔑 « J'AI DÉJÀ UN MINI-MOI » (`docs/univers/album.md`, lot AL2) : son e-mail, un code. Voir `../compte.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { Retrouver } from "../compte";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
export const metadata: Metadata = { title: { absolute: `Retrouver mon Mini-moi — ${MARQUE}` }, description: "Mon e-mail, un code, et le revoilà.", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function Page() {
  if (!miniAllumee()) notFound();
  return <Retrouver />;
}
