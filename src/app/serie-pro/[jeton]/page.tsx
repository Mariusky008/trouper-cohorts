// 🎬 CLIKME PRO — LE LIEN D'UN EMPLOYÉ (`docs/univers/clikme-pro.md` § 12.4) : sans compte, gratuit. Voir `invite.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { JETON_INVITATION, serieProAllumee } from "@/lib/direct/serie-pro";
import { lireInvitation } from "@/lib/direct/serie-pro-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { Invite } from "./invite";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };
type Props = { params: Promise<{ jeton: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { jeton } = await params;
  const g = serieProAllumee() ? await lireInvitation(createAdminClient(), jeton).catch(() => null) : null;
  return metaPartage({ titre: g ? `${g.perso.nom || "Toi"}, tu entres dans la série de ${g.serie.commerce.nom}` : "Tu entres dans la série", description: "Un selfie, un caractère : ton Mini-moi rejoint l’équipe.", image: `employe=${encodeURIComponent(jeton)}`, prive: true });
}

export default async function Page({ params }: Props) {
  if (!serieProAllumee()) notFound();
  const { jeton } = await params;
  if (!JETON_INVITATION.test(jeton)) notFound();
  return <Invite jeton={jeton} />;
}
