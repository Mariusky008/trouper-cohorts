// 🎬 CLIKME PRO — LA PAGE D'ARRIVÉE DES PROS (21 décembre 2026) : la racine de pro.clikme.fr (`lib/hote-pro.ts`), et la
// porte « Je suis commerçant » de clikme.fr. Maquette validée le 27 décembre 2026 :
// https://claude.ai/artifact/Uc2N4V88vmxNBPtaCrtYe9 (`vitrine-pro.tsx`) ; celle de la création : WAAffWxUt1oh3Jt2gGsqju.
// Voir `accueil-pro.tsx` ; la création : `/api/serie-pro/creer` ; `docs/univers/clikme-pro.md` § 12.9.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { PRIX_ABONNEMENT_HT_CENTIMES, PRIX_PERSONNAGE_CENTIMES, abonnementAllume, enEuros, serieProAllumee } from "@/lib/direct/serie-pro";
import { MINI_MOI_PAR_PACK, PRIX_OPTION_AVIS_CENTIMES } from "@/lib/direct/serie-pro-avis";
import { AccueilPro } from "./accueil-pro";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#cfe4f6" };
export const metadata: Metadata = metaPartage({
  titre: "ClikMe Pro — Votre activité devient une série",
  description: "Votre équipe en Mini-moi, un petit Ange et un petit Démon qui commentent. Une photo par semaine, et 4 épisodes prêts à publier.",
  image: "x=pro",
});

export default async function Page({ searchParams }: { searchParams: Promise<{ creer?: string }> }) {
  if (!serieProAllumee()) notFound();
  const sp = await searchParams;
  // (les prix et « une semaine gratuite » ne se promettent qu'une fois l'abonnement ouvert)
  const prix = abonnementAllume()
    ? { abonnement: enEuros(PRIX_ABONNEMENT_HT_CENTIMES), personnage: enEuros(PRIX_PERSONNAGE_CENTIMES), avis: enEuros(PRIX_OPTION_AVIS_CENTIMES), clientsParPack: MINI_MOI_PAR_PACK }
    : null;
  return <AccueilPro creer={sp.creer !== undefined} prix={prix} />;
}
