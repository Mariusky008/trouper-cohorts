// 😇😈 TEAM ANGE OU TEAM DÉMON, PAR LE LIEN WHATSAPP — `clikme.fr/ange-ou-demon/<id>` (lot V1 ;
// `lib/direct/ange-demon-question-serveur.ts`, maquette https://claude.ai/artifact/1W8AeNEcy4QWFdbxHJrU2y).
//
// Sans compte, sans appli : la photo, l'ange et le démon qui répondent, et deux boutons pour voter. L'aperçu du lien dans
// WhatsApp montre la photo (`opengraph-image.tsx`). Juste après le vote : le score, et « ✨ Crée ton ange et ton démon ».
import type { Metadata, Viewport } from "next";
import { cache } from "react";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { questionVue } from "@/lib/direct/ange-demon-question-serveur";
import { PHRASES_VERDICT, PHRASES_VOTE } from "@/lib/direct/ange-demon-question";
import { Voter } from "./voter";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#140a11" };

const jeton = (x: unknown) => (typeof x === "string" && /^[0-9a-f]{32}$/.test(x) ? x : null);
const lire = cache(async (id: string) => questionVue(createAdminClient(), id, jeton((await cookies()).get("clikme_vote")?.value)).catch(() => null));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const q = await lire((await params).id);
  if (!q) return { title: "ClikMe", robots: { index: false, follow: false } };
  // (⚖️ lot V3 : fermé, le lien annonce le verdict)
  const titre = q.gagnant ? PHRASES_VERDICT.titre(q.gagnant) : PHRASES_VOTE.titre(q.prenom);
  const suite = q.gagnant ? PHRASES_VERDICT.score(q.score) : PHRASES_VOTE.description;
  const description = q.question ? `« ${q.question} » · ${suite}` : suite;
  return { title: `${titre} · ClikMe`, description, robots: { index: false, follow: false }, openGraph: { title: titre, description }, twitter: { card: "summary_large_image", title: titre, description } };
}

export default async function PageVote({ params }: { params: Promise<{ id: string }> }) {
  return <Voter depart={await lire((await params).id)} />;
}
