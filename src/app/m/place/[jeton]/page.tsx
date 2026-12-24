// 💺 LA PLACE QU’UN AMI T’A GARDÉE (`docs/univers/mini-clikme.md`, lot MC3). Voir `place.tsx`.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { JETON_MINI, chezQui, miniAllumee } from "@/lib/direct/mini-clikme";
import { lireCarnet } from "@/lib/direct/mini-clikme-serveur";
import { placeDuLien } from "@/lib/direct/mini-places-serveur";
import { createAdminClient } from "@/lib/supabase/admin";
import { MaPlace } from "./place";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#160d1f" };
type Props = { params: Promise<{ jeton: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { jeton } = await params;
  const supabase = createAdminClient();
  const g = miniAllumee() ? await placeDuLien(supabase, jeton).catch(() => null) : null;
  const ami = g ? ((await lireCarnet(supabase, g.place.de).catch(() => null))?.prenom ?? "") : "";
  return metaPartage({ titre: `${ami || "On"} t’a gardé une place${g ? ` ${chezQui(g.place.commerce)}` : ""}`, description: "Viens t’asseoir : fais ton Mini-moi avec un selfie.", image: `place=${encodeURIComponent(jeton)}`, prive: true });
}

export default async function Page({ params }: Props) {
  const { jeton } = await params;
  if (!miniAllumee() || !JETON_MINI.test(jeton)) notFound();
  return <MaPlace jeton={jeton} />;
}
