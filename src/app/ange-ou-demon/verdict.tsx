"use client";
/**
 * ⚖️ LE VERDICT DE « TEAM ANGE OU TEAM DÉMON » (lot V3 ; `docs/univers/ange-demon.md` § 9) : au bout de 24 h le vote se
 * ferme, et la page du lien comme la carte du fil Figurines montrent qui l'emporte, avec les vrais chiffres, la réplique
 * gagnante, et « 📤 Partager le verdict ».
 */
import { useState } from "react";
import { PHRASES_VERDICT, type QuestionVue } from "@/lib/direct/ange-demon-question";
/** ⚖️ (lot V3) le verdict, une fois le vote fermé : les chiffres, la réplique qui l'emporte, et le partage. */
export function Verdict({ q, petit }: { q: QuestionVue; petit?: boolean }) {
  const [copie, setCopie] = useState(false);
  const g = q.gagnant;
  if (!g) return null;
  const replique = g === "ange" || g === "demon" ? q.repliques[g] : "";
  async function partager() {
    const url = `${location.origin}/ange-ou-demon/${q.id}`;
    const text = PHRASES_VERDICT.partage(g!, q.score);
    try {
      if (navigator.share) return void (await navigator.share({ text, url }));
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopie(true);
    } catch {
      location.href = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
    }
  }
  return (
    <div data-verdict-bloc={g} style={{ textAlign: "center", margin: petit ? "8px 0 0" : "8px 0 10px" }}>
      <p style={{ margin: "0 0 6px", color: "#d8c2cd", fontSize: petit ? 13.5 : 15 }}>{PHRASES_VERDICT.score(q.score)}</p>
      {replique ? (
        <p
          style={{
            margin: "0 auto 10px",
            maxWidth: 380,
            padding: "10px 14px",
            borderRadius: 16,
            fontWeight: 700,
            fontSize: petit ? 14.5 : 16,
            background: g === "ange" ? "#fff9e4" : "#ffe2e2",
            color: g === "ange" ? "#4a3500" : "#5a0a12",
            border: `2px solid ${g === "ange" ? "#c49628" : "#96141e"}`,
          }}
        >
          « {replique} »
        </p>
      ) : null}
      {g !== "personne" ? (
        <button
          type="button"
          onClick={() => void partager()}
          data-partager-verdict
          style={{ border: 0, borderRadius: 99, padding: "12px 20px", minHeight: 46, font: "800 15.5px system-ui", background: "#ff2e8f", color: "#fff", cursor: "pointer" }}
        >
          {PHRASES_VERDICT.partager}
        </button>
      ) : null}
      {copie ? <p style={{ margin: "6px 0 0", fontSize: 13, color: "#d8c2cd" }}>{PHRASES_VERDICT.copie}</p> : null}
    </div>
  );
}
