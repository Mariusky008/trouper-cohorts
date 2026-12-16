"use client";
/**
 * 😇😈 La page de vote sans compte (lot V1, `page.tsx`) : la photo où l'ange et le démon répondent, puis deux boutons.
 * Un prénom (facultatif) et un toucher suffisent ; juste après, le score et « ✨ Crée ton ange et ton démon ».
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PHRASES_VERDICT, PHRASES_VOTE, PRENOM_MAX, type Camp, type QuestionVue } from "@/lib/direct/ange-demon-question";
import { ScenePhoto } from "../scene-photo";
import { Verdict } from "../verdict";

export function Voter({ depart }: { depart: QuestionVue | null }) {
  const toile = useRef<HTMLCanvasElement | null>(null);
  const [q, setQ] = useState(depart);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [debut, setDebut] = useState<number | null>(null);
  const [prenom, setPrenom] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const photo = q?.photo ?? "";

  useEffect(() => {
    if (!photo) return;
    const i = new Image();
    i.onload = () => {
      setImage(i);
      setDebut(performance.now() + 700);
    };
    i.src = photo;
  }, [photo]);

  async function voter(camp: Camp) {
    if (!q || envoi) return;
    setEnvoi(true);
    setErreur("");
    try {
      const r = await fetch("/api/direct/ange-demon-question", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "voter", id: q.id, camp, prenom }) });
      const j = (await r.json().catch(() => ({}))) as { question?: QuestionVue; error?: string };
      if (!j.question) return setErreur(j.error || "Le vote n'est pas passé. Réessaie.");
      setQ({ ...j.question, photo: q.photo, repliques: q.repliques });
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  const bouton = (fond: string, couleur = "#fff"): React.CSSProperties => ({ flex: 1, padding: "14px 8px", borderRadius: 99, border: 0, font: "800 17px system-ui", background: fond, color: couleur, minHeight: 52, cursor: "pointer" });
  const total = q ? q.score.ange + q.score.demon : 0;
  const partAnge = total ? Math.round((q!.score.ange / total) * 100) : 50;
  const aVote = Boolean(q?.monVote);

  return (
    <main style={{ minHeight: "100dvh", background: "#140a11", color: "#fff", font: "15px/1.4 system-ui", padding: "12px 12px 34px", maxWidth: 460, margin: "0 auto" }}>
      <Link href="/" style={{ color: "#ff2e8f", fontWeight: 800, fontSize: 18, textDecoration: "none" }}>
        Clik<b style={{ color: "#fff" }}>Me</b>
      </Link>
      {!q ? (
        <p style={{ textAlign: "center", marginTop: 60, color: "#d8c2cd" }}>{PHRASES_VOTE.introuvable}</p>
      ) : (
        <>
          <h1 style={{ font: "800 21px system-ui", margin: "8px 0 10px", textAlign: "center" }} data-verdict={q.gagnant ?? undefined}>
            {q.gagnant ? PHRASES_VERDICT.titre(q.gagnant) : PHRASES_VOTE.titre(q.prenom)}
          </h1>
          <ScenePhoto toile={toile} image={image} qui={q.qui} question={q.question} repliques={q.repliques} debut={debut} />
          <div style={{ display: "flex", justifyContent: "center", marginTop: 6 }}>
            <button type="button" onClick={() => setDebut(performance.now())} style={{ background: "none", border: 0, color: "#d8c2cd", fontSize: 13.5, cursor: "pointer" }}>
              ▶ Rejouer
            </button>
          </div>
          {aVote || q.ferme ? (
            <>
              {q.gagnant ? (
                <Verdict q={q} />
              ) : (
                <p style={{ textAlign: "center", fontWeight: 800, fontSize: 17, margin: "8px 0" }}>{`${PHRASES_VOTE.merci} ${q.monVote === "ange" ? "😇 Team ange" : "😈 Team démon"}`}</p>
              )}
              <div style={{ display: "flex", height: 38, borderRadius: 99, overflow: "hidden", fontWeight: 800 }}>
                <div style={{ width: `${Math.max(18, Math.min(82, partAnge))}%`, background: "linear-gradient(90deg,#f6d77d,#e8b84a)", color: "#3a2a00", display: "flex", alignItems: "center", paddingLeft: 12 }}>😇 {q.score.ange}</div>
                <div style={{ flex: 1, background: "linear-gradient(90deg,#a3182a,#e0384c)", display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 12 }}>{q.score.demon} 😈</div>
              </div>
              <div style={{ marginTop: 18, background: "#24162c", borderRadius: 18, padding: 14, textAlign: "center" }}>
                <b style={{ display: "block", fontSize: 16, marginBottom: 10 }}>{PHRASES_VOTE.envie}</b>
                <Link href="/collection" style={{ ...bouton("#ff2e8f"), display: "block", textDecoration: "none", lineHeight: "24px" }}>
                  {PHRASES_VOTE.creer}
                </Link>
              </div>
            </>
          ) : (
            <>
              <input
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                maxLength={PRENOM_MAX}
                placeholder="Ton prénom"
                aria-label="Ton prénom"
                style={{ width: "100%", marginTop: 8, borderRadius: 99, border: "1.5px solid #3a2832", background: "#1f141b", color: "#fff", padding: "12px 16px", fontSize: 16 }}
              />
              <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                <button type="button" disabled={envoi} onClick={() => voter("ange")} style={bouton("#ffe9a8", "#3a2a00")}>
                  😇 L&apos;ange
                </button>
                <button type="button" disabled={envoi} onClick={() => voter("demon")} style={bouton("#e0384c")}>
                  😈 Le démon
                </button>
              </div>
              <p style={{ textAlign: "center", fontSize: 12.5, color: "#a993a0", margin: "8px 0 0" }}>
                {PHRASES_VOTE.sansCompte} {q.prenom ? `${q.prenom} verra ton prénom.` : ""}
              </p>
            </>
          )}
          {erreur ? <p style={{ color: "#ffb0c8", textAlign: "center" }}>{erreur}</p> : null}
        </>
      )}
    </main>
  );
}

