// 🚪 L'ENTRÉE DE LA NOUVELLE APPLI (`docs/univers/mini-clikme.md` § 3.8) : clikme.fr mène ici. Voir `entree.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { codeDansTexte, codeLisible, miniAllumee } from "@/lib/direct/mini-clikme";
import { venteMiniOuverte } from "@/lib/direct/mini-achat-serveur";
import { Entree } from "./entree";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
export const metadata: Metadata = { title: { absolute: `Mon Mini-moi — ${MARQUE}` }, description: "Un selfie, et ton Mini-moi entre en scène." };

export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  if (!miniAllumee()) notFound();
  // (🎁 le lien envoyé par le propriétaire porte son code)
  const { code } = await searchParams;
  return <Entree vente={venteMiniOuverte()} code={typeof code === "string" ? codeLisible(codeDansTexte(code)) : ""} />;
}
