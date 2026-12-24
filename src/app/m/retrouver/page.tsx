// 🔑 « J'AI DÉJÀ UN MINI-MOI » (`docs/univers/album.md`, lot AL2) : son e-mail, un code. Voir `../compte.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { miniAllumee } from "@/lib/direct/mini-clikme";
import { Retrouver } from "../compte";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
export const metadata: Metadata = metaPartage({ titre: "Retrouver mon Mini-moi", description: "Mon e-mail, un code, et le revoilà.", image: "x=entree", prive: true });

export default function Page() {
  if (!miniAllumee()) notFound();
  return <Retrouver />;
}
