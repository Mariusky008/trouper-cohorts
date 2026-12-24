/** 🔗 Le titre, la phrase et l'image d'un lien qu'on s'envoie (`partage-serveur.ts` dit qui est sur l'image). */
import type { Metadata } from "next";
import { MARQUE } from "@/lib/marque";

/** `image` : ce qui suit `/api/mini/apercu?`. `prive` : un lien à jeton, hors de Google et dont l'adresse ne part nulle part. */
export function metaPartage(o: { titre: string; description: string; image: string; prive?: boolean }): Metadata {
  return {
    title: { absolute: o.titre },
    description: o.description,
    ...(o.prive ? { robots: { index: false, follow: false }, referrer: "no-referrer" as const } : {}),
    openGraph: { title: o.titre, description: o.description, siteName: MARQUE, locale: "fr_FR", type: "website", images: [{ url: `/api/mini/apercu?${o.image}`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" },
  };
}
