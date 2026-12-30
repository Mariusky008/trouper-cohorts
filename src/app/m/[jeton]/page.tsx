// 🎭 LE PETIT CLIKME de quelqu'un (`docs/univers/mini-clikme.md`) : son lien, à lui seul, sans compte. Voir `petit.tsx` ;
// la route : `/api/mini`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { JETON_MINI, miniAllumee } from "@/lib/direct/mini-clikme";
import { VERSION_EN_LIGNE } from "@/lib/direct/mini-version";
import { Petit } from "./petit";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
// (l'adresse est secrète : ni moteur de recherche, ni site où il irait ensuite ; et l'aperçu du lien montre son Mini-moi, mais ni son nom ni sa ville, et dit de le garder pour soi)
type Props = { params: Promise<{ jeton: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { jeton } = await params;
  return {
    ...metaPartage({ titre: "Mon Mini-moi, à garder pour moi", description: "Ce lien ouvre mon espace : je ne le transfère à personne.", image: `m=${encodeURIComponent(jeton)}`, prive: true }),
    // (📲 posé sur l'écran d'accueil, il s'ouvre chez lui : la seule façon d'avoir des notifications sur un iPhone)
    ...(JETON_MINI.test(jeton) ? { manifest: `/m/${jeton}/manifest.webmanifest`, appleWebApp: { capable: true, title: "ClikMe", statusBarStyle: "black-translucent" as const } } : {}),
  };
}

export default async function Page({ params }: Props) {
  const { jeton } = await params;
  if (!miniAllumee() || !JETON_MINI.test(jeton)) notFound();
  return <Petit jeton={jeton} version={VERSION_EN_LIGNE} />;
}
