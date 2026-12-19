// 📤 L'APERÇU DU POST PARTAGÉ (lot AM6, `docs/univers/inviter-ajouter-partager.md`) : dans WhatsApp, avant même d'ouvrir
// le lien, l'ami voit ma photo, ma figurine assise au bord avec ma phrase, et une place libre qui brille : « TA PLACE ? ».
import sharp from "sharp";
import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { lirePartage, photoDuPartage } from "@/lib/direct/partage-post-serveur";
import { PHRASES_PARTAGE as P } from "@/lib/direct/amis";
import { OG_SIZE, policesClikme, texteDessinable } from "@/lib/og/clikme-og";
import { figurinePourApercu } from "@/lib/og/figurine-apercu";
import { APERCU_TYPE, apercuLeger } from "@/lib/og/apercu-leger";

export const size = OG_SIZE;
export const contentType = APERCU_TYPE;
export const alt = "Une place t’attend au bord de cette photo, sur ClikMe";

const ROSE = "#FF2E9A";
const OR = "#F2C46B";

async function photoPourApercu(octets: Buffer | null): Promise<string | null> {
  if (!octets) return null;
  try {
    const jpg = await sharp(octets).resize({ width: 504, height: 630, fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const [x, octets, fonts] = await Promise.all([lirePartage(supabase, id).catch(() => null), photoDuPartage(supabase, id).catch(() => null), policesClikme()]);
  const [photo, figurine] = await Promise.all([photoPourApercu(octets), figurinePourApercu(supabase, x?.hote.figurine ?? null, 300)]);
  const texte = texteDessinable(x?.texte ?? "");
  const neon = `0 0 6px ${ROSE}, 0 0 18px ${ROSE}, 0 0 34px ${OR}`;

  return apercuLeger(new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Poppins", color: "#fff4e6", backgroundColor: "#0b0806", backgroundImage: "radial-gradient(circle at 75% 45%, #5a1c30 0%, #1c1411 50%, #0b0806 85%)" }}>
        <div style={{ position: "absolute", left: 60, top: 0, width: 504, height: 630, display: "flex", overflow: "hidden", backgroundColor: "#000" }}>
          {photo ? <img src={photo} alt="" width={504} height={630} style={{ position: "absolute", left: 0, top: 0 }} /> : null}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 240, display: "flex", backgroundImage: "linear-gradient(rgba(0,0,0,0), rgba(0,0,0,.6))" }} />
          {texte ? <div style={{ position: "absolute", left: 18, right: 18, top: 18, display: "flex", padding: "10px 16px", backgroundColor: "#fff4e6", color: "#1a0f0a", border: "4px solid #1a0f0a", borderRadius: 22, fontSize: 30, fontWeight: 800, lineHeight: 1.15 }}>{texte.length > 90 ? `${texte.slice(0, 88)}…` : texte}</div> : null}
          {figurine ? <img src={figurine} alt="" height={260} style={{ position: "absolute", left: 16, bottom: 8, height: 260, objectFit: "contain" }} /> : null}
          <div style={{ position: "absolute", right: 26, bottom: 22, width: 150, height: 200, display: "flex", alignItems: "center", justifyContent: "center", border: `5px dashed ${OR}`, borderRadius: 24, boxShadow: `0 0 40px 8px rgba(242,196,107,.55)`, color: OR, fontSize: 30, fontWeight: 800, textAlign: "center" }}>{P.taPlace}</div>
        </div>
        <div style={{ position: "absolute", left: 610, right: 40, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, color: "#ffe3f1", textShadow: neon, letterSpacing: -1, lineHeight: 1 }}>{P.taPlace}</div>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 700, lineHeight: 1.2 }}>{x ? P.titreApercu(x.hote.prenom) : P.partie}</div>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 600, color: "#cdb8a4" }}>ClikMe</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  ));
}
