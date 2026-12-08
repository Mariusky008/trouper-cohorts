// 🎟️ L'APERÇU DU LIEN D'UNE BANDE DE POTES (dans WhatsApp, un SMS) : la table de celui qui invite, ceux qui sont assis,
// les chaises libres qui s'allument, « Kilian te garde une place ». Se fabrique même sans figurine (une silhouette).
import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { invitationBandeAmis } from "@/lib/direct/bande-amis-serveur";
import { PHRASES_MES_BANDES as P, PLACES_BANDE } from "@/lib/direct/mes-bandes";
import { OG_CONTENT_TYPE, OG_SIZE, policesClikme } from "@/lib/og/clikme-og";

export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const alt = "Une place t’attend dans une bande de potes sur ClikMe";

const X = [150, 345, 600, 855, 1050];
const ORDRE = [2, 1, 3, 0, 4];

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [inv, fonts] = await Promise.all([invitationBandeAmis(createAdminClient(), id).catch(() => null), policesClikme()]);
  const hote = inv?.assis.find((a) => a.hote) ?? inv?.assis[0];
  const suite = inv ? [hote!, ...inv.assis.filter((a) => a !== hote)] : [];
  const places: ({ prenom: string; figurine: string | null } | null)[] = Array.from({ length: PLACES_BANDE }, () => null);
  suite.slice(0, PLACES_BANDE).forEach((p, i) => (places[ORDRE[i]] = p));
  const titre = inv ? P.invTitre(inv.hote.prenom) : "Une place t’attend sur ClikMe";
  const reste = inv ? (inv.libres ? P.invReste(inv.libres) : P.complete) : "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", fontFamily: "Poppins", color: "#f3f0ff", backgroundColor: "#0c0a18", backgroundImage: "radial-gradient(circle at 50% 30%, #3d1d3f 0%, #1b1734 45%, #0c0a18 80%)" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 36, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontSize: 50, fontWeight: 800, letterSpacing: -1 }}>{titre}</div>
          {reste ? <div style={{ marginTop: 6, fontSize: 32, fontWeight: 600, color: "#ffb347" }}>{reste}</div> : null}
        </div>
        <div style={{ position: "absolute", left: 575, top: 175, width: 50, height: 20, borderRadius: 14, backgroundColor: "#ffcf8a", boxShadow: "0 0 80px 30px rgba(255,207,138,.35)" }} />
        {places.map((p, i) => (
          <div key={i} style={{ position: "absolute", left: X[i] - 85, top: 250, width: 170, height: 230, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
            <div
              style={{
                position: "absolute",
                left: 10,
                right: 10,
                bottom: 0,
                height: 170,
                borderRadius: "48px 48px 18px 18px",
                border: p ? "3px solid rgba(255,255,255,.18)" : "3px solid rgba(255,190,110,.85)",
                backgroundColor: p ? "rgba(255,255,255,.07)" : "rgba(255,179,71,.16)",
                boxShadow: p ? "none" : "0 0 50px 8px rgba(255,179,71,.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 70,
                fontWeight: 600,
                color: "#ffd9a0",
              }}
            >
              {p ? "" : "+"}
            </div>
            {p?.figurine ? (
              <img src={p.figurine} alt="" height={220} style={{ position: "absolute", bottom: 6, height: 220, objectFit: "contain" }} />
            ) : p ? (
              <div style={{ position: "absolute", bottom: 20, width: 110, height: 150, borderRadius: "55px 55px 20px 20px", backgroundColor: "rgba(255,255,255,.25)" }} />
            ) : null}
          </div>
        ))}
        <div style={{ position: "absolute", left: 120, top: 455, width: 960, height: 130, borderRadius: 999, backgroundImage: "radial-gradient(ellipse at 50% 30%, #3a2f63, #1a1530 70%)", boxShadow: "0 30px 50px rgba(0,0,0,.6)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, display: "flex", justifyContent: "center", fontSize: 28, fontWeight: 600, color: "#b4acd6" }}>{P.raisons[0].t} · ClikMe</div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
