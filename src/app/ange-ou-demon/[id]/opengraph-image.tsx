// 😇😈 L'APERÇU DU LIEN « TEAM ANGE OU TEAM DÉMON » (dans WhatsApp ; lot V1) : la photo, la question, « L'ange ou le démon ? ».
// Les octets de la photo sont lus ici et posés en `data:` ; au moindre souci, sans photo.
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { createAdminClient } from "@/lib/supabase/admin";
import { questionVue } from "@/lib/direct/ange-demon-question-serveur";
import { PHRASES_VERDICT, PHRASES_VOTE } from "@/lib/direct/ange-demon-question";
import { OG_SIZE, policesClikme, texteDessinable } from "@/lib/og/clikme-og";
import { APERCU_TYPE, apercuLeger } from "@/lib/og/apercu-leger";

export const size = OG_SIZE;
export const contentType = APERCU_TYPE;
export const alt = "Team ange ou team démon : vote sur ClikMe";

async function enJpeg(src: string): Promise<string | null> {
  if (!/^https?:\/\//.test(src)) return null;
  try {
    const r = await fetch(src, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const jpg = await sharp(Buffer.from(await r.arrayBuffer())).resize({ width: 480, height: 630, fit: "cover" }).jpeg({ quality: 80 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [q, fonts] = await Promise.all([questionVue(createAdminClient(), id, null).catch(() => null), policesClikme()]);
  const photo = q ? await enJpeg(q.photo) : null;
  // (pas d'émoji : la police de l'aperçu n'en a pas)
  // (⚖️ lot V3 : fermé, l'aperçu montre le verdict : qui l'emporte, les chiffres, la réplique gagnante)
  const g = q?.gagnant ?? null;
  const titre = !q ? "L’ange ou le démon ? Vote sur ClikMe" : g ? PHRASES_VERDICT.titreApercu(g) : PHRASES_VOTE.titreApercu(texteDessinable(q.prenom));
  const gagnante = q && (g === "ange" || g === "demon") ? q.repliques[g] : "";
  const bas = !q ? "Vote sans compte, en un toucher" : g ? (g === "personne" ? "Le vote est fermé" : `${Math.max(q.score.ange, q.score.demon)} à ${Math.min(q.score.ange, q.score.demon)}`) : "Vote sans compte, en un toucher";
  const citation = gagnante || q?.question || "";
  return apercuLeger(new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", fontFamily: "Poppins", color: "#FFF4E6", backgroundColor: "#140a11", backgroundImage: "radial-gradient(circle at 70% 40%, #4a0f1c 0%, #140a11 70%)" }}>
        {photo ? <img src={photo} alt="" width={480} height={630} style={{ width: 480, height: 630, objectFit: "cover" }} /> : null}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 56px" }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: "#FF2E9A" }}>ClikMe</div>
          <div style={{ marginTop: 14, fontSize: 52, fontWeight: 800, lineHeight: 1.1, letterSpacing: -1 }}>{titre}</div>
          {citation ? <div style={{ marginTop: 22, fontSize: 32, fontWeight: 600, color: g === "demon" ? "#ff8a96" : "#FFD27A" }}>{`« ${texteDessinable(citation).slice(0, 90)} »`}</div> : null}
          <div style={{ marginTop: 26, fontSize: g && g !== "personne" ? 44 : 28, fontWeight: g && g !== "personne" ? 800 : 600, color: "#f2c3cb" }}>{bas}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  ));
}
