// 🎬 CLIKME PRO — LE LIEN D'UN EMPLOYÉ (`docs/univers/clikme-pro.md` § 12.4) : sans compte, gratuit. Voir `invite.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { JETON_INVITATION, serieProAllumee } from "@/lib/direct/serie-pro";
import { Invite } from "./invite";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };
export const metadata: Metadata = { title: { absolute: `Tu entres dans la série — ${MARQUE}` }, robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  if (!serieProAllumee()) notFound();
  const { jeton } = await params;
  if (!JETON_INVITATION.test(jeton)) notFound();
  return <Invite jeton={jeton} />;
}
