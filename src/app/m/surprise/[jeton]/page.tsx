// 🎁 LE LIEN D'UNE SURPRISE (`docs/univers/mini-clikme.md` § 3.4) : dans WhatsApp, une image cachée ; ouvert, il mène chez
// celui qu'on surprend (son téléphone garde son lien privé).
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { JETON_MINI, miniAllumee } from "@/lib/direct/mini-clikme";
import { apercuSurprise } from "@/lib/direct/mini-amis-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { VersLaSurprise } from "./vers";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };

type Props = { params: Promise<{ jeton: string }> };
const lue = async (jeton: string) => (miniAllumee() && JETON_MINI.test(jeton) ? apercuSurprise(createAdminClient(), jeton) : null);
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { jeton } = await params;
  const x = await lue(jeton);
  const titre = x ? `${x.de} te fait parler` : `Mon Mini-moi — ${MARQUE}`;
  const description = "Regarde ce que tu viens de dire…";
  return {
    title: { absolute: titre },
    description,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    openGraph: { title: titre, description, images: x ? [{ url: `/api/mini/apercu?s=${jeton}`, width: 630, height: 788 }] : [] },
  };
}
export default async function Page({ params }: Props) {
  if (!miniAllumee()) notFound();
  const { jeton } = await params;
  const x = await lue(jeton);
  return <VersLaSurprise jeton={jeton} de={x?.de ?? ""} />;
}
