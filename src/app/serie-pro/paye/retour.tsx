"use client";

import { useEffect, useState } from "react";

/** La clé où « Ma série » garde son adresse avant de partir payer (`ma-serie.tsx`). */
export const CLE_RETOUR = "serie-pro-retour";

export function Retour({ titre, texte, ok }: { titre: string; texte: string; ok: boolean }) {
  const [retour, setRetour] = useState("");
  useEffect(() => {
    let r = "";
    try {
      r = window.sessionStorage.getItem(CLE_RETOUR) || window.localStorage.getItem(CLE_RETOUR) || "";
    } catch {
      r = "";
    }
    if (!r.startsWith("/autour-de-moi/assistante/serie?")) return;
    const t = window.setTimeout(() => setRetour(r), 0);
    const aller = window.setTimeout(() => window.location.assign(r), ok ? 1800 : 3000);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(aller);
    };
  }, [ok]);
  return (
    <main style={{ minHeight: "100dvh", background: "#0d0a1a", color: "#f4f0ff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 30, textAlign: "center", fontFamily: "system-ui, sans-serif" }} data-paye={ok ? "ok" : "non"}>
      <div style={{ fontSize: 56 }}>{ok ? "🎬" : "💳"}</div>
      <h1 style={{ fontSize: 24, margin: 0 }}>{titre}</h1>
      <p style={{ color: "#a79fc4", margin: 0, maxWidth: 360 }}>{texte}</p>
      {retour ? (
        <a href={retour} style={{ marginTop: 10, color: "#fff", background: "linear-gradient(135deg,#8b5cf6,#ff3d8b)", padding: "14px 22px", borderRadius: 16, fontWeight: 800, textDecoration: "none" }}>
          Retour à Ma série
        </a>
      ) : (
        <p style={{ color: "#a79fc4", fontSize: 14 }}>Retourne dans Ma série avec ton lien de commerçant.</p>
      )}
    </main>
  );
}
