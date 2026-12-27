// 🎬 CLIKME PRO — LA PAGE PUBLIQUE D'UN ÉPISODE (lot P4, `docs/univers/clikme-pro.md` § 11.3) : le lien que le commerçant
// partage (WhatsApp, Facebook, copié), ou celui d'une annonce (P5). La vidéo en grand ; sous l'épisode d'une démo tournée
// devant le pro, « Je veux la suite » (§ 12.16). Le lien meurt si l'épisode est remonté ailleurs.
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { JETON_EPISODE } from "@/lib/direct/serie-pro-semaine";
import { abonnementAllume, serieProAllumee } from "@/lib/direct/serie-pro";
import { SuiteDemo } from "./suite-demo";
import { episodePublic } from "@/lib/direct/serie-pro-semaine-serveur";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#000000" };

const lire = cache(async (jeton: string) => (serieProAllumee() && JETON_EPISODE.test(jeton) ? episodePublic(createAdminClient(), jeton).catch(() => null) : null));

export async function generateMetadata({ params }: { params: Promise<{ jeton: string }> }): Promise<Metadata> {
  const e = await lire((await params).jeton);
  if (!e) return metaPartage({ titre: "La série ClikMe", description: "Votre activité devient une série.", image: "x=pro", prive: true });
  const titre = e.n ? `${e.commerce} · Épisode ${e.n} : ${e.titre}` : `${e.commerce} · ${e.titre}`;
  return {
    title: { absolute: titre },
    description: e.n ? `La série de ${e.commerce}, ${e.jour.toLowerCase()}.` : `L’annonce de ${e.commerce}.`,
    robots: { index: false, follow: false },
    openGraph: { title: titre, description: `La série de ${e.commerce}`, type: "video.episode", images: [{ url: e.photo || "/api/mini/apercu?x=pro" }] },
  };
}

export default async function Page({ params }: { params: Promise<{ jeton: string }> }) {
  const e = await lire((await params).jeton);
  if (!e) notFound();
  return (
    <main style={{ minHeight: "100dvh", background: "#000", color: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "env(safe-area-inset-top) 0 env(safe-area-inset-bottom)", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ width: "min(100vw, calc(100dvh * 9 / 16 - 40px))", aspectRatio: "9/16", background: "#000" }}>
        <video src={e.video} controls autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "contain" }} data-episode-public />
      </div>
      <p style={{ margin: "10px 16px 12px", fontSize: 14, opacity: 0.85, textAlign: "center" }}>
        <b>{e.commerce}</b> · {e.n ? `Épisode ${e.n} : ${e.titre}` : e.titre}
      </p>
      {e.demo && <SuiteDemo jeton={e.demo.jeton} prenom={e.demo.prenom} photo={e.photo} abonnement={abonnementAllume()} />}
    </main>
  );
}
