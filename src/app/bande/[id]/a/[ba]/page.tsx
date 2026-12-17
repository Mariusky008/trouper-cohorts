// 🎬 LA BANDE-ANNONCE DE L'INVITATION — `clikme.fr/bande/<table>/a/<ba>` (lot AM2, `docs/univers/inviter-ajouter-partager.md`).
//
// Le lien que ma figurine envoie (WhatsApp, SMS) : son aperçu est la chaise à son prénom (`opengraph-image.tsx`). Le
// portail sans compte (la bande-annonce jouée, le vrai dernier post, « Crée ta figurine pour lui répondre ») est le lot
// AM3 ; en attendant, la page mène à l'invitation de la table, avec son prénom.
import type { Metadata } from "next";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { lireBandeAnnonce } from "@/lib/direct/bande-annonce-serveur";
import { PHRASES_BA as P, lienPour } from "@/lib/direct/amis";

export const dynamic = "force-dynamic";

const lire = cache(async (id: string, ba: string) => lireBandeAnnonce(createAdminClient(), id, ba).catch(() => null));

export async function generateMetadata({ params }: { params: Promise<{ id: string; ba: string }> }): Promise<Metadata> {
  const { id, ba } = await params;
  const x = await lire(id, ba);
  if (!x) return { title: "ClikMe", robots: { index: false, follow: false } };
  const titre = P.titreApercu(x.hote.prenom, x.pour);
  return { title: `${titre} · ClikMe`, description: P.descriptionApercu, robots: { index: false, follow: false }, openGraph: { title: titre, description: P.descriptionApercu }, twitter: { card: "summary_large_image", title: titre, description: P.descriptionApercu } };
}

export default async function PageBandeAnnonce({ params }: { params: Promise<{ id: string; ba: string }> }) {
  const { id, ba } = await params;
  const x = await lire(id, ba);
  const vers = x ? lienPour(`/bande/${encodeURIComponent(id)}`, x.pour) : `/bande/${encodeURIComponent(id)}`;
  // (pas de redirection serveur : WhatsApp doit lire l'aperçu de CETTE page, la chaise à son prénom)
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "#0b0806", color: "#fff4e6", fontFamily: "system-ui, sans-serif" }}>
      <a href={vers} data-vers-table style={{ color: "#FF2E9A", fontWeight: 800, fontSize: 18 }}>
        {x ? P.titreApercu(x.hote.prenom, x.pour) : "ClikMe"} ›
      </a>
      <script dangerouslySetInnerHTML={{ __html: `location.replace(${JSON.stringify(vers)})` }} />
    </main>
  );
}
