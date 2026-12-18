// 💬 « VOUS FERIEZ QUOI ? » PAR LE LIEN WHATSAPP — `clikme.fr/vous-feriez-quoi/<id>` (lot DV2b, `docs/univers/bons-plans.md`
// § 6, maquette validée le 18 décembre 2026, écran 15).
//
// Sans compte, sans appli : la photo, ce qu'en disent son ange et son démon, sa question, et les trois camps. Un prénom
// (facultatif) et un toucher ; juste après, « 📸 Crée ton Mini-moi ». L'aperçu du lien dans WhatsApp montre la photo et la
// question (`opengraph-image.tsx`).
import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { questionWaVue } from "@/lib/direct/photo-commentee-serveur";
import { PHRASES_WA } from "@/lib/direct/double-verdict";
import { Repondre } from "./repondre";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#140a11" };

const jeton = (x: unknown) => (typeof x === "string" && /^[0-9a-f]{32}$/.test(x) ? x : null);
const lire = cache(async (id: string) => questionWaVue(createAdminClient(), id, jeton((await cookies()).get("clikme_vote")?.value)).catch(() => null));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const q = await lire((await params).id);
  if (!q) return { title: "ClikMe", robots: { index: false, follow: false } };
  const titre = PHRASES_WA.titre(q.prenom);
  const description = q.question ? `« ${q.question} » · ${PHRASES_WA.description}` : PHRASES_WA.description;
  return { title: `${titre} · ClikMe`, description, robots: { index: false, follow: false }, openGraph: { title: titre, description }, twitter: { card: "summary_large_image", title: titre, description } };
}

export default async function PageVousFeriezQuoi({ params }: { params: Promise<{ id: string }> }) {
  return <Repondre depart={await lire((await params).id)} />;
}
