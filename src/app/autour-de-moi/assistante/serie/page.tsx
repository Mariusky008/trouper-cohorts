// 🎬 CLIKME PRO — « MA SÉRIE », l'écran du commerçant (voir `ma-serie.tsx`). Comme le comptoir : `?site=<adresse>&k=<jeton>`,
// le jeton vérifié ici (et par chaque geste de l'API). Éteint tant que `CLIKME_PRO_SERIE` n'est pas à 1.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MARQUE } from "@/lib/marque";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { createAdminClient } from "@/lib/supabase/admin";
import { lireLeSite } from "@/lib/site-internet/fiche-du-site";
import { MaSerie } from "./ma-serie";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0d0a1a" };
export const metadata: Metadata = { title: { absolute: `Ma série — ${MARQUE}` }, robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ site?: string; k?: string; depart?: string }> }) {
  if (!serieProAllumee()) notFound();
  const sp = await searchParams;
  const slug = String(sp.site ?? "");
  const token = String(sp.k ?? "");
  if (!/^[a-z0-9-]{2,120}$/i.test(slug) || !token || token.length > 80) notFound();
  const { data } = await createAdminClient().from("human_vitrine_sites").select("pro_token").eq("slug", slug).eq("channel", "letter").maybeSingle();
  const attendu = String((data as Record<string, unknown> | null)?.pro_token ?? "");
  if (!attendu || attendu !== token) notFound();
  const lu = await lireLeSite(slug).catch(() => null);
  return <MaSerie slug={slug} token={token} nom={lu?.carte.nom ?? ""} metier={lu?.carte.metier ?? ""} depart={sp.depart === "selfie" ? "selfie" : undefined} />;
}
