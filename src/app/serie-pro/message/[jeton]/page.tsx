// 💌 CLIKME PRO — UNE VIDÉO-MESSAGE D'UN COMMERCE (option avis, `lib/direct/serie-pro-avis-serveur.ts`) : le prénom du
// client, la vidéo, son cadeau (son Mini-moi, sa vidéo en scène, une promo), et « Ne plus rien recevoir ».
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { metaPartage } from "@/lib/og/partage";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { serieProAllumee } from "@/lib/direct/serie-pro";
import { JETON_AVIS } from "@/lib/direct/serie-pro-avis";
import { messageClient } from "@/lib/direct/serie-pro-avis-serveur";
import { Stop } from "./stop";

export const dynamic = "force-dynamic";
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d0a1a",
};

const lire = cache(async (jeton: string) =>
  serieProAllumee() && JETON_AVIS.test(jeton)
    ? messageClient(createAdminClient(), jeton).catch(() => null)
    : null,
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ jeton: string }>;
}): Promise<Metadata> {
  const { jeton } = await params;
  const m = await lire(jeton);
  return metaPartage({
    titre: m ? `${m.commerce} : un message pour toi` : "Un message pour toi",
    description: "Une petite vidéo, rien que pour toi.",
    image: `message=${encodeURIComponent(jeton)}`,
    prive: true,
  });
}

const bouton = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  textAlign: "center",
  marginTop: 10,
  color: "#0d2b17",
  background: "#7ef0a8",
  padding: "14px 18px",
  borderRadius: 16,
  fontWeight: 800,
  textDecoration: "none",
} as const;

export default async function Page({
  params,
}: {
  params: Promise<{ jeton: string }>;
}) {
  const { jeton } = await params;
  const m = await lire(jeton);
  if (!m) notFound();
  return (
    <main
      style={{
        minHeight: "100dvh",
        background: "#0d0a1a",
        color: "#f4f0ff",
        fontFamily: "system-ui, sans-serif",
        padding:
          "calc(env(safe-area-inset-top) + 18px) 18px calc(env(safe-area-inset-bottom) + 24px)",
        maxWidth: 480,
        margin: "0 auto",
      }}
      data-message-client
    >
      <p
        style={{
          margin: 0,
          color: "#a78bfa",
          fontWeight: 800,
          letterSpacing: 1,
          fontSize: 13,
        }}
      >
        {m.commerce.toUpperCase()}
      </p>
      <h1 style={{ fontSize: 26, margin: "6px 0 14px" }}>
        {m.prenom
          ? `${m.prenom}, un message pour toi 💌`
          : "Un message pour toi 💌"}
      </h1>
      <div
        style={{
          width: "100%",
          aspectRatio: "9/16",
          maxHeight: "62dvh",
          borderRadius: 18,
          overflow: "hidden",
          background: "#000",
          margin: "0 auto",
        }}
      >
        <video
          src={m.video}
          controls
          autoPlay
          playsInline
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      </div>
      <div
        style={{
          marginTop: 16,
          background: "#1c1535",
          borderRadius: 16,
          padding: 16,
        }}
        data-cadeau-client={m.cadeau}
      >
        <b style={{ fontSize: 17 }}>🎁 Ton cadeau</b>
        {m.cadeau === "promo" && (
          <p
            style={{
              fontSize: 20,
              fontWeight: 900,
              margin: "10px 0 4px",
              color: "#ffc83d",
            }}
            data-promo-client
          >
            {m.promo}
          </p>
        )}
        {m.cadeau === "promo" && (
          <p style={{ margin: 0, color: "#a79fc4", fontSize: 14 }}>
            Montre ce message en arrivant chez {m.commerce}.
          </p>
        )}
        {m.cadeau === "mini" &&
          (m.mini ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.mini}
                alt="Ton Mini-moi"
                style={{
                  width: "60%",
                  display: "block",
                  margin: "12px auto 0",
                  borderRadius: 14,
                }}
              />
              <a href={m.mini} download="mon-mini-moi.png" style={bouton}>
                ⬇️ Garder mon Mini-moi
              </a>
            </>
          ) : (
            <p style={{ color: "#a79fc4" }}>
              Ton Mini-moi n’est plus disponible.
            </p>
          ))}
        {m.cadeau === "video" &&
          (m.saVideo ? (
            <a
              href={m.saVideo}
              download="mon-avis-en-scene.mp4"
              style={bouton}
              data-sa-video
            >
              ⬇️ Ma vidéo en scène
            </a>
          ) : (
            <p style={{ color: "#a79fc4" }}>Ta vidéo n’est plus disponible.</p>
          ))}
        <a
          href="/m"
          style={{
            ...bouton,
            background: "linear-gradient(135deg,#8b5cf6,#ff3d8b)",
            color: "#fff",
          }}
        >
          ✨ Mon Mini-moi sur ClikMe
        </a>
      </div>
      <Stop jeton={jeton} commerce={m.commerce} deja={m.stop} />
    </main>
  );
}
