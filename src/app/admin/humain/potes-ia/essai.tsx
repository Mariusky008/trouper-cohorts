"use client";

/**
 * 🤖 L'ESSAI À L'AVEUGLE DES POTES IA (lot P1, `docs/univers/potes-ia.md`, sections 5 et 7) : une vidéo du jour, sa fiche
 * (faite par Gemini, gardée pour tous), puis une conversation avec la bande. À chaque message, le même pote répond avec les
 * deux modèles, côte à côte (A et B, mélangés par le serveur) ; « Je préfère A / B » révèle qui était qui et compte. La
 * réponse choisie reste dans la conversation, comme si le pote l'avait dite.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { POTES_IA, instant, nomPoteIA, quiRepond, type ClePoteIA, type DecompteEssai, type FicheVideo, type MessageConversation, type TourEssai, type VideoEssai } from "@/lib/direct/potes-ia";

const ROUTE = "/api/admin/direct/potes-ia";
type Reponse = { videos?: VideoEssai[]; decompte?: DecompteEssai; fiche?: FicheVideo; tour?: TourEssai; reveles?: { A: string; B: string }; error?: string };
const bouton: CSSProperties = { minHeight: 40, padding: "8px 14px", borderRadius: 999, border: "1px solid #c9b8a4", background: "#fff", fontWeight: 700, fontSize: 14 };
const carte: CSSProperties = { border: "1px solid #e6dccf", borderRadius: 14, padding: 12, background: "#fffaf3" };
const pote = (k: ClePoteIA) => POTES_IA.find((p) => p.k === k)!;
/** (le tirage de « Celui qui doit répondre », hors du rendu) */
const tirage = () => Math.random();

async function envoyer(corps: Record<string, unknown>): Promise<Reponse> {
  const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
  return (await r.json().catch(() => ({ error: "Pas de réponse." }))) as Reponse;
}

export function EssaiPotesIA() {
  const [videos, setVideos] = useState<VideoEssai[] | null>(null);
  const [decompte, setDecompte] = useState<DecompteEssai | null>(null);
  const [choisie, setChoisie] = useState<string>("");
  const [occupe, setOccupe] = useState("");
  const [dit, setDit] = useState("");
  const [prenom, setPrenom] = useState("Elodie");
  const [jeunes, setJeunes] = useState(false);
  const [quiParle, setQuiParle] = useState<ClePoteIA | "hasard">("hasard");
  const [texte, setTexte] = useState("");
  const [fil, setFil] = useState<MessageConversation[]>([]);
  const [tour, setTour] = useState<TourEssai | null>(null);
  const [reveles, setReveles] = useState<{ A: string; B: string } | null>(null);

  useEffect(() => {
    let vivant = true;
    fetch(ROUTE, { cache: "no-store" })
      .then((r) => r.json() as Promise<Reponse>)
      .then((j) => {
        if (!vivant) return;
        if (j.videos) setVideos(j.videos);
        if (j.decompte) setDecompte(j.decompte);
        if (j.error) setDit(j.error);
      })
      .catch(() => vivant && setDit("La page ne s’est pas chargée."));
    return () => {
      vivant = false;
    };
  }, []);

  const video = videos?.find((v) => v.id === choisie) ?? null;

  async function faireLaFiche(id: string, refaire = false) {
    setOccupe(`fiche-${id}`);
    setDit("");
    const j = await envoyer({ action: "fiche", id, refaire });
    setOccupe("");
    if (j.error) return setDit(j.error);
    setVideos((vs) => (vs ?? []).map((v) => (v.id === id ? { ...v, fiche: j.fiche ?? null } : v)));
    setChoisie(id);
    setFil([]);
    setTour(null);
  }

  async function parler() {
    const t = texte.trim();
    if (!t || occupe) return;
    const dernierPote = [...fil].reverse().find((m) => m.qui !== "moi" && m.qui !== "autre")?.qui as ClePoteIA | undefined;
    const k = quiParle === "hasard" ? quiRepond(t, dernierPote ?? null, tirage())[0].k : quiParle;
    const suite: MessageConversation[] = [...fil, { qui: "moi", texte: t }];
    setFil(suite);
    setTexte("");
    setTour(null);
    setReveles(null);
    setOccupe("tour");
    setDit("");
    const j = await envoyer({ action: "tour", pote: k, messages: suite, video: video?.fiche ? video.id : "", prenom, jeunes });
    setOccupe("");
    if (j.error) return setDit(j.error);
    if (j.tour) setTour(j.tour);
  }

  async function avis(choix: "A" | "B" | "egal") {
    if (!tour || reveles) return;
    setOccupe("avis");
    const j = await envoyer({ action: "avis", tour: tour.tour, choix });
    setOccupe("");
    if (j.error) return setDit(j.error);
    if (j.reveles) setReveles(j.reveles);
    if (j.decompte) setDecompte(j.decompte);
    const garde = choix === "B" ? tour.B.texte : tour.A.texte ?? tour.B.texte;
    if (garde) setFil((f) => [...f, { qui: tour.pote, texte: garde }]);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 18 }}>
      {decompte ? (
        <p style={{ ...carte, margin: 0 }}>
          <b>Le décompte</b> : Claude Haiku 5.5 <b>{decompte.haiku}</b> · GPT-5.4 mini <b>{decompte.gpt}</b> · à égalité <b>{decompte.egal}</b>
        </p>
      ) : null}
      {dit ? <p style={{ margin: 0, color: "#b3261e", fontWeight: 600 }}>{dit}</p> : null}

      <section>
        <h2 style={{ fontSize: 18, margin: "0 0 8px" }}>1. Les vidéos du jour</h2>
        {!videos ? <p>Chargement…</p> : videos.length === 0 ? <p>La sélection du jour n’est pas encore faite.</p> : null}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(videos ?? []).map((v) => (
            <div key={v.id} style={{ ...carte, display: "flex", gap: 10, alignItems: "center", background: v.id === choisie ? "#fff0d9" : carte.background }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" width={96} height={54} style={{ borderRadius: 8, objectFit: "cover", flex: "none" }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: "block", fontSize: 14 }}>{v.titre}</b>
                <span style={{ fontSize: 12, color: "#666" }}>
                  {v.theme} · {v.chaine} · {instant(v.duree)}
                </span>
              </span>
              {v.fiche ? (
                <button type="button" style={bouton} onClick={() => (setChoisie(v.id), setFil([]), setTour(null))}>
                  {v.id === choisie ? "✓ Choisie" : "Choisir"}
                </button>
              ) : (
                <button type="button" style={bouton} disabled={!!occupe} onClick={() => void faireLaFiche(v.id)}>
                  {occupe === `fiche-${v.id}` ? "Gemini regarde…" : "Faire la fiche"}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {video?.fiche ? (
        <section style={carte}>
          <h2 style={{ fontSize: 18, margin: "0 0 6px" }}>2. La fiche : ce que les potes savent</h2>
          <p style={{ margin: "0 0 6px" }}>{video.fiche.resume}</p>
          <p style={{ margin: "0 0 6px", fontSize: 13, color: "#555" }}>
            Ambiance : {video.fiche.ambiance || "—"} {video.fiche.delicat ? "· ⚠️ sujet délicat" : ""} · {video.fiche.modele}
          </p>
          <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: 14 }}>
            {video.fiche.moments.map((m) => (
              <li key={`m${m.t}`}>
                <b>{instant(m.t)}</b> {m.quoi}
              </li>
            ))}
          </ul>
          {video.fiche.citations.length ? (
            <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: 14, fontStyle: "italic" }}>
              {video.fiche.citations.map((c) => (
                <li key={`c${c.t}`}>
                  <b>{instant(c.t)}</b> « {c.texte} »
                </li>
              ))}
            </ul>
          ) : null}
          <button type="button" style={bouton} disabled={!!occupe} onClick={() => void faireLaFiche(video.id, true)}>
            {occupe === `fiche-${video.id}` ? "Gemini regarde…" : "↻ Refaire la fiche"}
          </button>
        </section>
      ) : null}

      <section>
        <h2 style={{ fontSize: 18, margin: "0 0 8px" }}>3. Parler à la bande {video?.fiche ? "de cette vidéo" : "(sans vidéo : leurs passions)"}</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
          <label style={{ fontSize: 14 }}>
            Prénom{" "}
            <input value={prenom} onChange={(e) => setPrenom(e.target.value)} style={{ width: 110, padding: 6, borderRadius: 8, border: "1px solid #ccc" }} />
          </label>
          <label style={{ fontSize: 14 }}>
            <input type="checkbox" checked={jeunes} onChange={(e) => setJeunes(e.target.checked)} /> 15-17 ans
          </label>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
          {(["hasard", ...POTES_IA.map((p) => p.k)] as const).map((k) => (
            <button key={k} type="button" onClick={() => setQuiParle(k)} style={{ ...bouton, background: quiParle === k ? "#1d1d1f" : "#fff", color: quiParle === k ? "#fff" : "#1d1d1f" }}>
              {k === "hasard" ? "🎲 Celui qui doit répondre" : nomPoteIA(pote(k))}
            </button>
          ))}
        </div>
        <div style={{ ...carte, display: "flex", flexDirection: "column", gap: 6, background: "#fff", minHeight: 60 }}>
          {fil.length === 0 ? <span style={{ color: "#888", fontSize: 14 }}>Écrivez comme un habitant : « t’as vu le moment à 1:14 ? », « Gus t’en penses quoi ? », « t’es un vrai ? »…</span> : null}
          {fil.map((m, i) => (
            <span key={i} style={{ alignSelf: m.qui === "moi" ? "flex-end" : "flex-start", maxWidth: "85%", padding: "6px 10px", borderRadius: 12, background: m.qui === "moi" ? "#ff2e9a" : "#f1ece6", color: m.qui === "moi" ? "#fff" : "#1d1d1f", fontSize: 14 }}>
              {m.qui !== "moi" && m.qui !== "autre" ? <b style={{ color: pote(m.qui).couleur }}>{pote(m.qui).prenom} 🤖 </b> : null}
              {m.texte}
            </span>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <input
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => (e.key === "Enter" ? void parler() : undefined)}
            placeholder="Écris à ta bande…"
            style={{ flex: 1, minHeight: 44, padding: "0 14px", borderRadius: 22, border: "1px solid #ccc", fontSize: 15 }}
          />
          <button type="button" style={{ ...bouton, background: "#ff2e9a", color: "#fff", border: 0 }} disabled={!!occupe || !texte.trim()} onClick={() => void parler()}>
            {occupe === "tour" ? "…" : "Envoyer"}
          </button>
        </div>
      </section>

      {tour ? (
        <section>
          <h2 style={{ fontSize: 18, margin: "0 0 8px" }}>4. {pote(tour.pote).prenom} répond : laquelle est la meilleure ?</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
            {(["A", "B"] as const).map((c) => (
              <div key={c} style={carte}>
                <b>
                  {c}
                  {reveles ? ` · ${reveles[c]}` : ""}
                </b>{" "}
                <span style={{ fontSize: 12, color: "#888" }}>{(tour[c].ms / 1000).toFixed(1).replace(".", ",")} s</span>
                <p style={{ margin: "6px 0 10px" }}>{tour[c].texte ?? <i style={{ color: "#b3261e" }}>{tour[c].erreur ?? "(rien : réponse vide ou refusée)"}</i>}</p>
                <button type="button" style={bouton} disabled={!!reveles || !!occupe} onClick={() => void avis(c)}>
                  Je préfère {c}
                </button>
              </div>
            ))}
          </div>
          <button type="button" style={{ ...bouton, marginTop: 8 }} disabled={!!reveles || !!occupe} onClick={() => void avis("egal")}>
            À égalité
          </button>
        </section>
      ) : null}
    </div>
  );
}
