"use client";
// 😇😈 Lot AD1 : son ange et son démon, jeu essentiel (4 images + 4 rushes assis, ≈ 0,57 $), lancés depuis la fabrique
// (`lib/direct/ange-demon-fabrique-serveur.ts`, maquette https://claude.ai/artifact/V6keUDmrpmtmdUPBzrnNAc).
// 🚶 Et, dessous, le jeu « balade » (2 images bouche ouverte + 4 rushes qui marchent, ≈ 0,44 $) pour « Une balade » de
// ＋ Créer (maquette https://claude.ai/artifact/45hPi3HdkFF4hjTogpFuFh, validée le 17 décembre 2026).
import { useCallback, useEffect, useRef, useState } from "react";
import type { EtatAngeDemon } from "@/lib/direct/ange-demon-fabrique-serveur";

const NOMS: Record<string, string> = {
  "ange-debout": "😇 ange debout",
  "ange-cube": "😇 ange assis",
  "demon-debout": "😈 démon debout",
  "demon-cube": "😈 démon assis",
  "ange-bouche-debout": "😇 bouche ouverte",
  "demon-bouche-debout": "😈 bouche ouverte",
};
type Jeu = "essentiel" | "balade";
const TEXTES: Record<Jeu, { cle: "angeDemon" | "balade"; action: string; titre: string; explication: string; lancer: string; sans: string; fond: string }> = {
  essentiel: {
    cle: "angeDemon",
    action: "ange",
    titre: "😇😈 Son Ange et son Démon",
    explication: "Jeu essentiel : 4 images de base (≈ 0,067 $ chacune) et 4 rushes assis de 3 s, calme et bouche ouverte (≈ 0,076 $ chacun). Environ 0,57 $ en tout, une fois. Même visage, même âge que son Mini-moi.",
    lancer: "🎬 Lancer pour ≈ 0,57 $",
    sans: "Il n’a pas encore son Mini-moi.",
    fond: "#faf5ff",
  },
  balade: {
    cle: "balade",
    action: "balade",
    titre: "🚶 Son Ange et son Démon en balade",
    explication: "Pour « Une balade » de ＋ Créer : 2 images debout bouche grande ouverte (≈ 0,067 $ chacune) et 4 rushes de 3 s qui marchent sur place, de face (en boucle) et de dos (≈ 0,076 $ chacun). Environ 0,44 $ en tout, une fois.",
    lancer: "🚶 Lancer pour ≈ 0,44 $",
    sans: "Il faut d’abord son Ange et son Démon debout (jeu essentiel, au-dessus).",
    fond: "#f0f7ff",
  },
};
const lien = { border: 0, background: "none", color: "#06c", cursor: "pointer", fontSize: 12.5 } as const;

export function FabriqueAngeDemon({ h }: { h: string }) {
  return (
    <>
      <Fabrique h={h} jeu="essentiel" />
      <Fabrique h={h} jeu="balade" />
    </>
  );
}

function Fabrique({ h, jeu }: { h: string; jeu: Jeu }) {
  const T = TEXTES[jeu];
  const [etat, setEtat] = useState<EtatAngeDemon | null>(null);
  const [message, setMessage] = useState("");
  const [enMarche, setEnMarche] = useState(false);
  const occupe = useRef(false);

  useEffect(() => {
    setEtat(null);
    setEnMarche(false);
    setMessage("");
    if (!h) return;
    void fetch(`/api/admin/direct/rushes?h=${encodeURIComponent(h)}&ange=1`)
      .then((r) => r.json())
      .then((j) => setEtat(j[T.cle] ?? null))
      .catch(() => undefined);
  }, [h, T.cle]);

  const envoyer = useCallback(
    async (corps: Record<string, unknown>) => {
      if (occupe.current || !h) return null;
      occupe.current = true;
      setMessage("…");
      try {
        const j = await fetch("/api/admin/direct/rushes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ h, ...corps }) })
          .then((r) => r.json())
          .catch(() => null);
        if (j?.[T.cle]) setEtat(j[T.cle]);
        setMessage(j?.error ? `⚠️ ${j.error}` : j?.fait ? `✓ ${j.fait}` : "✓");
        return j;
      } finally {
        occupe.current = false;
      }
    },
    [h, T.cle],
  );

  // (lancée : un passage toutes les 20 s, page visible seulement, jusqu'à ce que tout soit fait)
  useEffect(() => {
    if (!enMarche) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void envoyer({ action: `${T.action}-avancer` });
    }, 20_000);
    return () => clearInterval(t);
  }, [enMarche, envoyer, T.action]);
  useEffect(() => {
    if (etat && etat.faits === etat.total) setEnMarche(false);
  }, [etat]);

  if (!h || !etat) return null;
  return (
    <section data-fabrique-ange-demon={jeu} style={{ marginTop: 18, padding: 14, borderRadius: 16, background: T.fond, display: "grid", gap: 10 }}>
      <h2 style={{ margin: 0, fontSize: 19 }}>{T.titre}</h2>
      <p style={{ margin: 0, color: "#555", fontSize: 14, lineHeight: 1.45 }}>{T.explication}</p>
      {etat.sansDebout ? (
        <p style={{ margin: 0, color: "#b00" }}>{T.sans}</p>
      ) : (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            style={{ minHeight: 44, padding: "0 16px", borderRadius: 12, border: 0, fontWeight: 700, fontSize: 15, cursor: "pointer", background: enMarche ? "#eee" : "#FF2E9A", color: enMarche ? "#333" : "#fff" }}
            onClick={async () => {
              if (enMarche) return setEnMarche(false);
              if (!etat.lance) {
                const j = await envoyer({ action: `${T.action}-lancer` });
                if (!j || j.error) return;
              }
              setEnMarche(true);
              void envoyer({ action: `${T.action}-avancer` });
            }}
          >
            {enMarche ? "⏸ Arrêter" : etat.lance ? "▶ Continuer" : T.lancer}
          </button>
          <span>
            {etat.faits} / {etat.total}
          </span>
          <span style={{ color: "#555" }}>{message}</span>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
        {etat.bases.map((b) => (
          <figure key={b.cle} style={{ margin: 0 }}>
            <div style={{ aspectRatio: "9 / 16", background: "#eee", borderRadius: 10, overflow: "hidden", display: "grid", placeItems: "center", fontSize: 12, color: "#777" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {b.image ? <img src={b.image} alt={NOMS[b.cle]} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : "à faire"}
            </div>
            <figcaption style={{ fontSize: 12.5, display: "flex", justifyContent: "space-between", marginTop: 3 }}>
              {NOMS[b.cle]}
              {b.image && (
                <button type="button" style={lien} onClick={() => void envoyer({ action: `${T.action}-refaire`, quoi: b.cle })}>
                  ↺
                </button>
              )}
            </figcaption>
          </figure>
        ))}
        {etat.rushes.map((r) => (
          <figure key={r.cle} style={{ margin: 0 }}>
            <div style={{ aspectRatio: "9 / 16", background: "#111", borderRadius: 10, overflow: "hidden", display: "grid", placeItems: "center", color: "#fff", fontSize: 12, textAlign: "center", padding: r.video ? 0 : 6 }}>
              {r.video ? (
                <video src={r.video} autoPlay muted loop playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : r.enCours ? (
                `⏳ ${r.enCours.progres ?? 0} %`
              ) : r.erreur ? (
                `⚠️ ${r.arrete ? "arrêté" : "raté"} : ${r.erreur.slice(0, 120)}`
              ) : (
                "à faire"
              )}
            </div>
            <figcaption style={{ fontSize: 12.5, display: "flex", justifyContent: "space-between", marginTop: 3 }}>
              {r.nom}
              {(r.video || r.erreur) && (
                <button type="button" style={lien} onClick={() => void envoyer({ action: `${T.action}-refaire`, quoi: r.cle })}>
                  ↺
                </button>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
