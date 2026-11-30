// 📸 UN MOMENT ENVOYÉ (`clikme.fr/moment/<id>`) — les grands moments, lot R3 (`lib/direct/moment-partage.ts`).
//
// Quelqu'un a réagi à une seconde d'une vidéo et l'a envoyé (WhatsApp, Instagram, TikTok…). Ici : son image (la
// miniature de la vidéo puis la vidéo qui repart quatre secondes avant et s'arrête quatre secondes après, sa figurine
// qui rejoue son grand moment — lots R4 et M1), puis « Et toi, tu aurais réagi comment ? » (lot M2, sans compte :
// `et-toi.tsx`), « ✨ Crée ta figurine » et « ▶ Voir à 2:47 sur YouTube ». L'aperçu du lien (lot M3) : sa carte à lui,
// qui annonce « Et toi ? » (`apercuDeMoment`). Trente jours ; jamais dans les moteurs de recherche.
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { APERCU, lireMoment } from "@/lib/direct/moment-partage-serveur";
import { reponsesDuMoment } from "@/lib/direct/moment-reponses-serveur";
import { PHRASES_MOMENT as P, lienYouTubeDuMoment, minuteDuMoment } from "@/lib/direct/moment-partage";
import { REPONSES_MOMENT, type VueReponses } from "@/lib/direct/moment-reponses";
import { MOMENTS } from "@/lib/direct/grands-moments";
import { RejouerLeMoment } from "./rejouer";
import { EtToi } from "./et-toi";

export const dynamic = "force-dynamic";

const charger = cache(async (id: string) => {
  try {
    return await lireMoment(createAdminClient(), id);
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const id = (await params).id;
  const m = await charger(id);
  // (📸 « Mon Moment », M3 : le lien annonce « Et toi ? » — son titre, sa description, et sa carte)
  const titre = m ? P.titreLien(MOMENTS[m.e].e, m.prenom, minuteDuMoment(m.t)) : "Un moment ClikMe";
  const description = m ? (m.video.titre ? `« ${m.video.titre} » · ${P.descriptionLien}` : P.descriptionLien) : P.efface;
  // (l'aperçu du lien : 1200 × 630 en JPEG — WhatsApp n'affiche pas une image story de plus d'un mégaoctet)
  const images = m ? [{ url: `/api/direct/moment/${encodeURIComponent(id)}/apercu`, width: APERCU.largeur, height: APERCU.hauteur, type: "image/jpeg", alt: titre }] : [];
  return {
    title: titre,
    description,
    robots: { index: false, follow: false },
    openGraph: { title: titre, description, type: "website", images },
    twitter: { card: "summary_large_image", title: titre, description, images: images.map((x) => x.url) },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1B0A17" };

export default async function PageMoment({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  const m = await charger(id);
  if (!m)
    return (
      <main className="mo mo-efface" data-moment-efface>
        <p>{P.efface}</p>
        <Link className="mo-bouton" href="/collection">
          {P.reagis}
        </Link>
        <style>{STYLES}</style>
      </main>
    );
  const minute = minuteDuMoment(m.t);
  // (📸 M2 : les réponses, et la mienne si j'ai déjà répondu — lues ici, la page arrive complète)
  const sansReponses: VueReponses = { reponses: [], total: 0, auteur: false, habitant: false, mienne: null };
  const depart = await (async () => {
    try {
      const supabase = createAdminClient();
      const [moi, jar] = await Promise.all([habitantCourant(supabase).catch(() => null), cookies()]);
      return (await reponsesDuMoment(supabase, m.id, { moi, visiteur: jar.get(REPONSES_MOMENT.cookie)?.value ?? null })) ?? sansReponses;
    } catch {
      return sansReponses;
    }
  })();
  return (
    <main className="mo" data-moment={m.id} style={{ ["--c" as string]: MOMENTS[m.e].couleur } as React.CSSProperties}>
      <h1>
        {MOMENTS[m.e].e} {P.aReagi(m.prenom, minute)}
      </h1>
      <RejouerLeMoment id={m.id} video={m.video} t={m.t} e={m.e} mot={m.mot} prenom={m.prenom} />
      <EtToi id={m.id} prenom={m.prenom} e={m.e} depart={depart} />
      <div className="mo-boutons">
        <a className="mo-bouton" data-youtube href={lienYouTubeDuMoment(m.video.id, m.t)} target="_blank" rel="noopener noreferrer">
          {P.voirYouTube(minute)}
        </a>
      </div>
      <style>{STYLES}</style>
    </main>
  );
}

const STYLES = `
body{margin:0;background:#1B0A17}
.mo{min-height:100dvh;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:16px;padding:max(20px,env(safe-area-inset-top)) 16px max(24px,env(safe-area-inset-bottom));background:radial-gradient(90% 60% at 50% 40%,color-mix(in srgb,var(--c,#FF2E9A) 22%,transparent),transparent 70%),#1B0A17;color:#FFF4E6;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center}
.mo h1{margin:0;font-size:20px;font-weight:800;line-height:1.25;text-wrap:balance}
.mo-boutons{display:flex;flex-direction:column;gap:10px;width:100%;max-width:360px}
.mo-bouton{display:block;padding:13px 18px;border-radius:999px;background:rgba(255,255,255,.12);color:#FFF4E6;font-weight:800;font-size:16px;text-decoration:none}
.mo-bouton.plein{background:#FF2E9A}
.mo-efface{justify-content:center}
`;
