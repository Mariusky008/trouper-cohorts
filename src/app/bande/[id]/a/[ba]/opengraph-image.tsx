// 🎬 L'APERÇU DE LA BANDE-ANNONCE (lot AM2) : dans WhatsApp, avant même d'ouvrir le lien, l'invité voit la chaise à son
// prénom en néon, la figurine de celui qui l'invite à côté, et « J'AI GARDÉ UNE PLACE POUR TOI ! ». Couleurs ClikMe.
import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { lireBandeAnnonce } from "@/lib/direct/bande-annonce-serveur";
import { PHRASES_BA as P } from "@/lib/direct/amis";
import { OG_CONTENT_TYPE, OG_SIZE, policesClikme } from "@/lib/og/clikme-og";
import { telecharger } from "@/lib/direct/ma-figurine-serveur";
import { NOM_FICHIER_SALON, cheminFichierSalon } from "@/lib/direct/salon-fichiers-serveur";
import sharp from "sharp";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Une chaise à ton nom t’attend sur ClikMe";

type Supabase = ReturnType<typeof createAdminClient>;

/** (comme l'aperçu de la table : la figurine lue par nous, passée en PNG ; au moindre souci, rien) */
async function figurinePourApercu(supabase: Supabase, src: string | null): Promise<string | null> {
  if (!src) return null;
  try {
    let octets: Buffer | null = null;
    const nom = src.match(/\/api\/direct\/salon\/fichier\/([^/?#]+)/)?.[1];
    if (nom) octets = NOM_FICHIER_SALON.test(nom) ? await telecharger(supabase, cheminFichierSalon(nom)) : null;
    else if (/^https?:\/\//.test(src)) {
      const r = await fetch(src, { signal: AbortSignal.timeout(4000) });
      octets = r.ok ? Buffer.from(await r.arrayBuffer()) : null;
    } else if (src.startsWith("data:image/png") || src.startsWith("data:image/jpeg")) return src;
    if (!octets) return null;
    const png = await sharp(octets).resize({ height: 440, withoutEnlargement: true }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

const ROSE = "#FF2E9A";
const OR = "#F2C46B";
const CHAISE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 170" width="240" height="340"><path d="M28 10 Q60 0 92 10 L92 84 L28 84 Z" fill="rgba(255,46,154,.16)" stroke="#ffb3d6" stroke-width="4" stroke-linejoin="round"/><path d="M14 84 H106 Q110 84 110 90 V100 H10 V90 Q10 84 14 84Z" fill="rgba(242,196,107,.22)" stroke="#ffb3d6" stroke-width="4"/><path d="M22 100 L16 166 M98 100 L104 166 M38 100 L36 146 M82 100 L84 146" stroke="#ffb3d6" stroke-width="5" stroke-linecap="round"/></svg>`;
const CHAISE_SRC = `data:image/svg+xml;base64,${Buffer.from(CHAISE).toString("base64")}`;

export default async function Image({ params }: { params: Promise<{ id: string; ba: string }> }) {
  const { id, ba } = await params;
  const supabase = createAdminClient();
  const [x, fonts] = await Promise.all([lireBandeAnnonce(supabase, id, ba).catch(() => null), policesClikme()]);
  const figurine = await figurinePourApercu(supabase, x?.hote.figurine ?? null);
  const pour = (x?.pour || "").toUpperCase();
  const neon = `0 0 6px ${ROSE}, 0 0 18px ${ROSE}, 0 0 34px ${OR}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Poppins", color: "#fff4e6", backgroundColor: "#0b0806", backgroundImage: "radial-gradient(circle at 62% 55%, #5a1c30 0%, #1c1411 45%, #0b0806 80%)" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 40, display: "flex", justifyContent: "center", fontSize: 58, fontWeight: 800, color: "#ffe3f1", textShadow: neon, letterSpacing: -1 }}>{P.garde}</div>
        {figurine ? <img src={figurine} alt="" height={400} style={{ position: "absolute", left: 250, bottom: 40, height: 400, objectFit: "contain" }} /> : null}
        <div style={{ position: "absolute", left: 640, top: 200, width: 300, height: 400, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ position: "absolute", left: 40, top: 60, width: 220, height: 260, borderRadius: 80, boxShadow: `0 0 90px 30px rgba(255,46,154,.35)` }} />
          {pour ? <div style={{ position: "absolute", top: 34, left: 0, right: 0, display: "flex", justifyContent: "center", fontSize: pour.length > 9 ? 30 : 40, fontWeight: 800, color: "#fff", textShadow: neon, letterSpacing: 2 }}>{pour}</div> : null}
          <img src={CHAISE_SRC} alt="" width={240} height={340} style={{ position: "absolute", left: 30, top: 0 }} />
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, display: "flex", justifyContent: "center", fontSize: 26, fontWeight: 600, color: "#cdb8a4" }}>{x ? P.titreApercu(x.hote.prenom, x.pour) : "ClikMe"} · ClikMe</div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
