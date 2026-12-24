// 🎬 CLIKME PRO — LA PAGE D'ARRIVÉE DES PROS (21 décembre 2026) : la racine de pro.clikme.fr (`lib/hote-pro.ts`), et la
// porte « Je suis commerçant » de clikme.fr. Maquette validée : https://claude.ai/artifact/WAAffWxUt1oh3Jt2gGsqju.
// Voir `accueil-pro.tsx` ; la création : `/api/serie-pro/creer` ; `docs/univers/clikme-pro.md` § 12.9.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { AccueilPro } from "./accueil-pro";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };
export const metadata: Metadata = metaPartage({
  titre: "ClikMe Pro — Votre activité devient une série",
  description: "Votre équipe en Mini-moi, un petit Ange et un petit Démon qui commentent. Une photo par semaine, et 4 épisodes prêts à publier.",
  image: "x=pro",
});

export default async function Page({ searchParams }: { searchParams: Promise<{ creer?: string }> }) {
  if (!serieProAllumee()) notFound();
  const sp = await searchParams;
  return <AccueilPro creer={sp.creer !== undefined} />;
}
