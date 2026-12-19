// 💬 L'APERÇU DE « VOUS FERIEZ QUOI ? » DANS WHATSAPP (lot DV2b) : la photo, et sa question en grand, 😇 · 😈 · 🤤.
import sharp from "sharp";
import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { photoDeQuestionWa, questionWaVue } from "@/lib/direct/photo-commentee-serveur";
import { PHRASES_WA as P } from "@/lib/direct/double-verdict";
import { OG_SIZE, policesClikme, texteDessinable } from "@/lib/og/clikme-og";
import { APERCU_TYPE, apercuLeger } from "@/lib/og/apercu-leger";

export const size = OG_SIZE;
export const contentType = APERCU_TYPE;
export const alt = "Tu ferais quoi ? Réponds d’un toucher, sur ClikMe";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = createAdminClient();
  const [q, octets, fonts] = await Promise.all([questionWaVue(supabase, id, null).catch(() => null), photoDeQuestionWa(supabase, id).catch(() => null), policesClikme()]);
  const photo = octets ? await sharp(octets).resize({ width: 504, height: 630, fit: "cover" }).jpeg({ quality: 82 }).toBuffer().then((b) => `data:image/jpeg;base64,${b.toString("base64")}`).catch(() => null) : null;
  const question = texteDessinable(q?.question ?? "");
  return apercuLeger(new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Poppins", color: "#fff", backgroundColor: "#140a11", backgroundImage: "radial-gradient(circle at 75% 40%, #3b1530 0%, #140a11 70%)" }}>
        <div style={{ position: "absolute", left: 50, top: 0, width: 504, height: 630, display: "flex", overflow: "hidden", backgroundColor: "#000" }}>{photo ? <img src={photo} alt="" width={504} height={630} /> : null}</div>
        <div style={{ position: "absolute", left: 600, right: 40, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 26 }}>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 800, color: "#ff9fd0" }}>{q ? P.titre(q.prenom).replace(/^🤔\s*/u, "") : "ClikMe"}</div>
          {question ? <div style={{ display: "flex", fontSize: 38, fontWeight: 800, lineHeight: 1.2 }}>« {question.length > 110 ? `${question.slice(0, 108)}…` : question} »</div> : null}
          <div style={{ display: "flex", gap: 14 }}>
            {["#ffe9a8", "#e0384c", "#7a4dff"].map((c, i) => (
              <div key={c} style={{ display: "flex", width: 96, height: 64, borderRadius: 32, backgroundColor: c, alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 800, color: i === 0 ? "#3a2a00" : "#fff" }}>{["Ange", "Démon", "Les 2"][i]}</div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 24, fontWeight: 600, color: "#cdb8c4" }}>ClikMe</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  ));
}
