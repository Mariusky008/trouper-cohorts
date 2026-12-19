// 🔗 L'APERÇU DU LIEN DE LA SCÈNE DU JOUR (dans WhatsApp, un SMS ; lot SC2) : sa figurine avec la tête de son humeur, et
// « Léa t'attend dans sa scène du jour ». Les octets de la figurine sont lus ici et posés en `data:` (l'image de partage
// ne suit ni une adresse relative ni un webp) ; au moindre souci, sans figurine.
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/admin";
import { sceneDuLien } from "@/lib/direct/scene-du-jour-serveur";
import { PHRASES_SCENE } from "@/lib/direct/scene-du-jour";
import { OG_SIZE, policesClikme } from "@/lib/og/clikme-og";
import { APERCU_TYPE, apercuLeger } from "@/lib/og/apercu-leger";

export const size = OG_SIZE;
export const contentType = APERCU_TYPE;
export const alt = "Une scène du jour t’attend sur ClikMe";

async function enPng(src: string): Promise<string | null> {
  if (!/^https?:\/\//.test(src)) return null;
  try {
    const r = await fetch(src, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const png = await sharp(Buffer.from(await r.arrayBuffer())).resize({ height: 480, withoutEnlargement: true }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [scene, fonts] = await Promise.all([sceneDuLien(createAdminClient(), id, null).catch(() => null), policesClikme()]);
  const figurine = scene ? ((scene.tete && (await enPng(scene.tete))) || (await enPng(scene.de.image))) : null;
  const titre = scene ? PHRASES_SCENE.lienTitre(scene.de.prenom) : "Une scène t’attend sur ClikMe";
  return apercuLeger(new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Poppins", color: "#FFF4E6", backgroundColor: "#12060F", backgroundImage: "radial-gradient(circle at 30% 40%, #5a2440 0%, #2a0f22 50%, #12060F 85%)" }}>
        <div style={{ position: "absolute", left: 70, top: 110, width: 600, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: "#FF2E9A" }}>ClikMe</div>
          <div style={{ marginTop: 16, fontSize: 60, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>{titre}</div>
          <div style={{ marginTop: 24, fontSize: 32, fontWeight: 600, color: "#FFB547" }}>Entre dedans en un toucher, sans compte</div>
        </div>
        <div style={{ position: "absolute", left: 760, top: 470, width: 340, height: 90, borderRadius: 999, backgroundImage: "radial-gradient(ellipse at 50% 40%, rgba(255,180,210,.28), transparent 70%)" }} />
        {figurine ? <img src={figurine} alt="" height={480} style={{ position: "absolute", right: 90, bottom: 60, height: 480, objectFit: "contain" }} /> : null}
      </div>
    ),
    { ...OG_SIZE, fonts },
  ));
}
