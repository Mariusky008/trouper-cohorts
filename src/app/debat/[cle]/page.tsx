// ↗ UN DÉBAT ENVOYÉ (`clikme.fr/debat/<a|j>.<vidéo>.<id>`) — phase 3, lot E6 (`docs/univers/suite.md`, 2.11 ; maquette
// validée le 4 décembre 2026, https://claude.ai/artifact/4jHD4QgfBsDCP3GreZobe2, cadre « L'amie qui arrive par le lien »).
//
// Celle qui touche le lien arrive directement sur le duel : l'épisode (chaque joueur selon son accord), « Et toi, tu
// serais dans quelle tribune ? » sans compte (sa silhouette s'y assoit), puis « ✨ Créer ma figurine ». Jamais de
// cul-de-sac : « ▶ Voir d'autres débats du jour ». Jamais dans les moteurs de recherche.
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { habitantCourant } from "@/lib/direct/habitant";
import { qui8 } from "@/lib/direct/talkie-serveur";
import { REPONSES_MOMENT as R, cleVisiteurValide } from "@/lib/direct/moment-reponses";
import { debatPublic } from "@/lib/direct/duel-eclair-serveur";
import { PHRASES_DUEL as P } from "@/lib/direct/duel-eclair";
import { DebatOuvert } from "./debat-ouvert";

export const dynamic = "force-dynamic";

const charger = cache(async (cle: string) => {
  try {
    const supabase = createAdminClient();
    const [moi, jar] = await Promise.all([habitantCourant(supabase).catch(() => null), cookies()]);
    const v = jar.get(R.cookie)?.value?.trim();
    const qui = moi ? `h${qui8(moi.id)}` : cleVisiteurValide(v) ? `v${v}` : null;
    return { debat: await debatPublic(supabase, cle, qui), habitant: Boolean(moi) };
  } catch {
    return { debat: null, habitant: false };
  }
});

export async function generateMetadata({ params }: { params: Promise<{ cle: string }> }): Promise<Metadata> {
  const { debat } = await charger((await params).cle);
  const titre = debat?.duel.b ? `⚔️ ${debat.duel.question} · ${debat.duel.a.prenom} ⚔️ ${debat.duel.b.prenom}` : "Qui a raison ? · Clikme";
  const description = debat ? P.etToi : P.debatEfface;
  return { title: titre, description, robots: { index: false, follow: false }, openGraph: { title: titre, description, type: "website" } };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#120c09" };

export default async function PageDebat({ params }: { params: Promise<{ cle: string }> }) {
  const cle = (await params).cle;
  const { debat, habitant } = await charger(cle);
  if (!debat)
    return (
      <main className="db db-efface" data-debat-efface>
        <p>{P.debatEfface}</p>
        <Link className="db-bouton" href="/collection#decouvrir">
          {P.autres}
        </Link>
        <style>{`body{margin:0;background:#120c09}.db{min-height:100dvh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;color:#fff4e6;font-family:system-ui,sans-serif;padding:16px}.db-bouton{padding:13px 18px;border-radius:999px;background:#ff2e9a;color:#fff;font-weight:800;text-decoration:none}`}</style>
      </main>
    );
  return <DebatOuvert cle={cle} depart={debat} habitant={habitant} />;
}
