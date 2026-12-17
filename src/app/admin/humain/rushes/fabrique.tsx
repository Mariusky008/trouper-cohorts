"use client";
// 🎬 La fabrique des rushes : choisir une figurine, lancer, voir les rushes arriver (`/api/admin/direct/rushes`).
import { useCallback, useEffect, useRef, useState } from "react";
import type { EtatRushes } from "@/lib/direct/rushes-serveur";
import { FabriqueAngeDemon } from "./ange-demon";

type Gens = { h: string; prenom: string }[];

/** Un rush en boucle ; de Hailuo, seulement ses secondes gardées (`coupe`). */
function Rush({ src, coupe }: { src: string; coupe?: { debut: number; fin: number } }) {
  return (
    <video
      src={src}
      autoPlay
      muted
      loop={!coupe}
      playsInline
      onLoadedMetadata={(e) => {
        if (coupe) e.currentTarget.currentTime = coupe.debut;
      }}
      onTimeUpdate={(e) => {
        const v = e.currentTarget;
        if (coupe && (v.currentTime >= coupe.fin || v.currentTime < coupe.debut - 0.3)) v.currentTime = coupe.debut;
      }}
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  );
}
const bouton = { minHeight: 44, padding: "0 16px", borderRadius: 12, border: 0, fontWeight: 700, fontSize: 15, cursor: "pointer" } as const;

export function FabriqueRushes() {
  const [gens, setGens] = useState<Gens>([]);
  const [h, setH] = useState("");
  const [etat, setEtat] = useState<EtatRushes | null>(null);
  const [message, setMessage] = useState("");
  const [enMarche, setEnMarche] = useState(false);
  const occupe = useRef(false);

  useEffect(() => {
    fetch("/api/admin/direct/rushes")
      .then((r) => r.json())
      .then((j) => setGens(j.gens ?? []))
      .catch(() => setMessage("La liste des figurines ne s’est pas chargée."));
  }, []);

  const lire = useCallback(async (qui: string) => {
    setEtat(null);
    if (!qui) return;
    const j = await fetch(`/api/admin/direct/rushes?h=${encodeURIComponent(qui)}`).then((r) => r.json()).catch(() => null);
    setEtat(j?.etat ?? null);
  }, []);

  const envoyer = useCallback(
    async (corps: Record<string, unknown>) => {
      if (occupe.current || !h) return;
      occupe.current = true;
      setMessage("…");
      try {
        const j = await fetch("/api/admin/direct/rushes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ h, ...corps }) })
          .then((r) => r.json())
          .catch(() => null);
        if (j?.etat) setEtat(j.etat);
        setMessage(j?.error ? `⚠️ ${j.error}` : j?.fait ? `✓ ${j.fait}` : "✓");
        return j;
      } finally {
        occupe.current = false;
      }
    },
    [h],
  );

  // (tant qu'elle est lancée et que tout n'est pas fait : un passage toutes les 20 s, page visible seulement)
  useEffect(() => {
    if (!enMarche || !h) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void envoyer({ action: "avancer" });
    }, 20_000);
    return () => clearInterval(t);
  }, [enMarche, h, envoyer]);
  useEffect(() => {
    if (etat && etat.faits === etat.total) setEnMarche(false);
  }, [etat]);

  return (
    <section style={{ marginTop: 16, display: "grid", gap: 12 }}>
      <select
        value={h}
        onChange={(e) => {
          setH(e.target.value);
          setEnMarche(false);
          setMessage("");
          void lire(e.target.value);
        }}
        style={{ minHeight: 44, fontSize: 16, borderRadius: 10, padding: "0 10px" }}
      >
        <option value="">Choisir une figurine…</option>
        {gens.map((g) => (
          <option key={g.h} value={g.h}>
            {g.prenom} · {g.h.slice(0, 8)}
          </option>
        ))}
      </select>
      {etat?.sansFigurine && <p style={{ margin: 0, color: "#b00" }}>Cette personne n’a pas de figurine assise : rien à lancer.</p>}
      {h && etat && !etat.sansFigurine && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button
            style={{ ...bouton, background: enMarche ? "#eee" : "#FF2E9A", color: enMarche ? "#333" : "#fff" }}
            onClick={() => {
              if (enMarche) return setEnMarche(false);
              setEnMarche(true);
              void envoyer({ action: "avancer" });
            }}
          >
            {enMarche ? "⏸ Arrêter" : etat.faits ? "▶ Continuer" : "▶ Lancer"}
          </button>
          <span>
            {etat.faits} / {etat.total} vidéos
          </span>
          {/* (👥 le face à face, lot PC9 : fait à la demande ; ce bouton le demande pour un essai) */}
          {!etat.rushes.some((r) => r.cle === "profil-parle") && (
            <button style={{ ...bouton, background: "#eee", color: "#333" }} onClick={() => void envoyer({ action: "profil" })}>
              👥 Face à face (≈ 0,14 $)
            </button>
          )}
          <span style={{ color: "#555" }}>{message}</span>
        </div>
      )}
      {etat && Object.keys(etat.bases).length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
          {(["salon", "assise", "debout", "cube", "haut", "loin", "profil"] as const).map((b) =>
            etat.bases[b] ? (
              <figure key={b} style={{ margin: 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={etat.bases[b]} alt={`Base ${b}`} style={{ width: "100%", borderRadius: 12, display: "block" }} />
                <figcaption style={{ fontSize: 13, display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                  {NOM_BASE[b]}
                  <button style={{ border: 0, background: "none", color: "#06c", cursor: "pointer" }} onClick={() => void envoyer({ action: "refaire", quoi: `base-${b}` })}>
                    ↺ Refaire
                  </button>
                </figcaption>
              </figure>
            ) : null,
          )}
        </div>
      )}
      {etat && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
          {etat.rushes.map((r) => (
            <figure key={r.cle} style={{ margin: 0 }}>
              <div style={{ aspectRatio: "9 / 16", background: "#111", borderRadius: 10, overflow: "hidden", display: "grid", placeItems: "center", color: "#fff", fontSize: 12, textAlign: "center", padding: r.video ? 0 : 6 }}>
                {r.video ? (
                  <Rush src={r.video} coupe={r.coupe} />
                ) : r.enCours ? (
                  `⏳ ${r.enCours.progres ?? 0} %`
                ) : r.erreur ? (
                  `⚠️ ${r.arrete ? "arrêté" : "raté"} : ${r.erreur.slice(0, 120)}`
                ) : (
                  "à faire"
                )}
              </div>
              <figcaption style={{ fontSize: 12.5, display: "flex", justifyContent: "space-between", marginTop: 3 }}>
                <span>
                  {r.nom}
                  {r.secours ? " · Hailuo" : ""}
                </span>
                {(r.video || r.erreur) && (
                  <button style={{ border: 0, background: "none", color: "#06c", cursor: "pointer", fontSize: 12.5 }} onClick={() => void envoyer({ action: "refaire", quoi: r.cle })}>
                    ↺
                  </button>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {h && <FabriqueAngeDemon h={h} />}
    </section>
  );
}

const NOM_BASE = {
  salon: "Salon (bonjour)",
  assise: "Assise · fond vert",
  debout: "Debout · fond vert",
  cube: "📍 Sur le cube vert",
  haut: "📍 Vue d’en haut",
  loin: "📍 Debout au loin",
  profil: "👥 De profil (face à face)",
} as const;
