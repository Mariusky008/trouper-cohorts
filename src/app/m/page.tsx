// 🚪 L'ENTRÉE DE LA NOUVELLE APPLI (`docs/univers/mini-clikme.md` § 3.8) : clikme.fr mène ici. Voir `entree.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { codeDansTexte, codeLisible, miniAllumee } from "@/lib/direct/mini-clikme";
import { venteMiniOuverte } from "@/lib/direct/mini-achat-serveur";
import { offrePremiers } from "@/lib/direct/mini-premiers-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { Entree } from "./entree";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
type Props = { searchParams: Promise<{ code?: string | string[] }> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return (await searchParams).code
    ? metaPartage({ titre: "Un trio de Mini-moi t’est offert", description: "Ton code est déjà dans le lien. Il ne manque que ton selfie.", image: "x=cadeau" })
    : metaPartage({ titre: "Crée ton Mini-moi", description: "Toi, ton Ange et ton Démon, avec un seul selfie.", image: "x=entree" });
}

export default async function Page({ searchParams }: Props) {
  if (!miniAllumee()) notFound();
  // (🎁 le lien envoyé par le propriétaire porte son code)
  const { code } = await searchParams;
  const lisible = typeof code === "string" ? codeLisible(codeDansTexte(code)) : "";
  // (🥇 les 50 premiers : son code passe d'abord, il ne prend la place de personne)
  const offre = lisible ? null : await offrePremiers(createAdminClient()).catch(() => null);
  return <Entree vente={venteMiniOuverte()} code={lisible} offre={offre?.reste ? offre : null} />;
}
