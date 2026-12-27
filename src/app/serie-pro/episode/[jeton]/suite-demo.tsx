"use client";

/**
 * 🎬 « JE VEUX LA SUITE » (la démo devant un pro, `docs/univers/clikme-pro.md` § 12.16) : sous l'épisode 1 tourné devant
 * lui, sa semaine (l'épisode 1, puis trois cadenas) et le bouton qui lui donne sa série.
 */
import { useState } from "react";

export function SuiteDemo({ jeton, prenom, photo, abonnement }: { jeton: string; prenom: string; photo: string; abonnement: boolean }) {
  const [attente, setAttente] = useState(false);
  const [erreur, setErreur] = useState("");
  const prendre = async () => {
    setAttente(true);
    setErreur("");
    try {
      const r = await fetch("/api/serie-pro/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jeton }) });
      const j = (await r.json().catch(() => ({}))) as { lien?: string; error?: string };
      if (!r.ok || !j.lien) throw new Error(j.error || "Ça n’a pas marché. Réessaie.");
      window.location.href = j.lien;
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Ça n’a pas marché. Réessaie.");
      setAttente(false);
    }
  };
  const jours = ["Épisode 1", "Lundi", "Mercredi", "Vendredi"];
  return (
    <section style={{ width: "min(100vw, 520px)", padding: "8px 16px 28px", display: "flex", flexDirection: "column", gap: 12, alignItems: "stretch" }} data-suite-demo>
      <h2 style={{ margin: "6px 0 0", fontSize: 24, textAlign: "center" }}>{prenom ? `${prenom}, ta série a commencé` : "Ta série a commencé"}</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
        {jours.map((j, i) => (
          <div key={j} style={{ position: "relative", aspectRatio: "9/16", borderRadius: 12, overflow: "hidden", background: `#1a1430 url(${photo}) center/cover`, filter: i ? "grayscale(.6) brightness(.55)" : undefined }}>
            {i > 0 && <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 24 }}>🔒</span>}
            <b style={{ position: "absolute", left: 0, right: 0, bottom: 6, textAlign: "center", fontSize: 11, textShadow: "0 1px 4px #000" }}>{j}</b>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => void prendre()}
        disabled={attente}
        style={{ border: 0, borderRadius: 18, padding: 17, fontSize: 18, fontWeight: 800, color: "#fff", background: "linear-gradient(135deg,#8b5cf6,#ff3d8b)", cursor: "pointer", opacity: attente ? 0.6 : 1 }}
        data-je-veux-la-suite
      >
        {attente ? "Ta série arrive…" : "Je veux la suite"}
      </button>
      {erreur && <p style={{ margin: 0, color: "#ffb4c8", textAlign: "center", fontSize: 14 }}>{erreur}</p>}
      <p style={{ margin: 0, textAlign: "center", fontSize: 13, opacity: 0.75 }}>{abonnement ? "1 semaine gratuite, puis 29,90 € HT par mois" : "Ta troupe est déjà prête."}</p>
    </section>
  );
}
