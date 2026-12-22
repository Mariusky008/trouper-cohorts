// ⭐ CLIKME PRO — L'INVITATION À LAISSER UN AVIS (`lib/direct/serie-pro-avis.ts`) : le lien que le commerçant diffuse
// (story, WhatsApp, QR au comptoir). Sans compte. Voir `client.tsx` ; le serveur : `/api/serie-pro/avis`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { MARQUE } from "@/lib/marque";
import { createAdminClient } from "@/lib/supabase/admin";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { JETON_AVIS } from "@/lib/direct/serie-pro-avis";
import { siteDuLienAvis } from "@/lib/direct/serie-pro-avis-serveur";
import { ClientAvis } from "./client";

export const dynamic = "force-dynamic";
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d0a1a",
};

const lire = cache(async (jeton: string) =>
  serieProAllumee() && JETON_AVIS.test(jeton)
    ? siteDuLienAvis(createAdminClient(), jeton).catch(() => null)
    : null,
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ jeton: string }>;
}): Promise<Metadata> {
  const g = await lire((await params).jeton);
  if (!g)
    return {
      title: { absolute: MARQUE },
      robots: { index: false, follow: false },
    };
  const titre = `${g.serie.commerce.nom} t’attend : ton avis en scène ⭐`;
  return {
    title: { absolute: titre },
    description: "Fais ton Mini-moi, assieds-toi et donne ton avis.",
    robots: { index: false, follow: false },
    openGraph: {
      title: titre,
      description: "Fais ton Mini-moi, assieds-toi et donne ton avis.",
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ jeton: string }>;
}) {
  const { jeton } = await params;
  if (!(await lire(jeton))) notFound();
  return <ClientAvis jeton={jeton} />;
}
