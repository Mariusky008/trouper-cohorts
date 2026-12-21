// Lien court de l'Espace Pro : /p/<jeton> → redirige vers l'espace du commerçant.
// Le jeton EST le secret (on retrouve le site par pro_token). Bien plus court à
// envoyer que /site-internet/pro/<slug>?k=<jeton>.
//
// IL OUVRE MAINTENANT SON COMPTOIR. « Le lien pro sera donc l'admin commerçant
// qu'on vient de créer. » Son fantôme lui pose les questions de son métier, et
// ce qu'il publie part sur sa page et dans Le Direct. L'ancien espace reste à
// un geste : le lien « Réglages » du comptoir (horaires, galerie, voix du
// double, WhatsApp…).
//
// 🎬 SAUF POUR UN PRO DE CLIKME PRO (21 décembre 2026) : celui qui s'est inscrit par « Créer ma série » sur pro.clikme.fr
// (`metadata.serie_pro`) n'a pas de comptoir : son lien ouvre Ma série.
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function ProShortLink({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const t = String(token || "").trim();

  let slug = "";
  let seriePro = false;
  if (t) {
    const supabase = createAdminClient();
    try {
      const { data } = await supabase
        .from("human_vitrine_sites")
        .select("slug, metadata")
        .eq("pro_token", t)
        .eq("channel", "letter")
        .maybeSingle();
      const ligne = data as Record<string, unknown> | null;
      slug = String(ligne?.slug || "");
      seriePro = (ligne?.metadata as Record<string, unknown> | null)?.serie_pro === true;
    } catch {
      /* introuvable → message ci-dessous */
    }
  }
  // redirect() lève une exception (NEXT_REDIRECT) : JAMAIS dans un try/catch.
  if (slug && seriePro) redirect(`/autour-de-moi/assistante/serie?site=${encodeURIComponent(slug)}&k=${encodeURIComponent(t)}`);
  if (slug) redirect(`/autour-de-moi/assistante?site=${encodeURIComponent(slug)}&k=${encodeURIComponent(t)}`);

  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui", padding: 24, textAlign: "center" }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Lien introuvable</h1>
        <p style={{ color: "#666" }}>Ce lien privé n&apos;est plus valide. Contactez-nous directement.</p>
      </div>
    </main>
  );
}
