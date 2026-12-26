"use client";

// 🎁 CLIKME PRO — « J'ai un code » (26 décembre 2026, `docs/univers/clikme-pro.md` § 12.14), partout où un pro achète.
import { useState } from "react";
import { OFFRES_PRO, type OffrePro } from "@/lib/direct/serie-pro-codes";
import type { SeriePublique } from "@/lib/direct/serie-pro-serveur";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<unknown>;
const jour = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }) : "");

/** `apres` : ce que l'écran doit relire quand le code a servi. */
export function CodePro({ appel, apres }: { appel: Appel; apres?: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [code, setCode] = useState("");
  const [part, setPart] = useState(false);
  const [recu, setRecu] = useState("");
  const [refus, setRefus] = useState("");
  const valider = async () => {
    setPart(true);
    setRefus("");
    const k = (await appel("code", { code })) as { offre?: OffrePro; error?: string; serie?: SeriePublique } | null;
    setPart(false);
    if (!k?.offre) return setRefus(k?.error ?? "Ça n’a pas marché. Réessaie.");
    setRecu(k.offre === "mois" ? `Un mois offert, jusqu’au ${jour(k.serie?.abonnement?.offertJusqua)}. Rien ne sera prélevé.` : `C’est à toi : ${OFFRES_PRO[k.offre].offert}.`);
    setCode("");
    setOuvert(false);
    apres?.();
  };
  return (
    <div style={{ marginTop: 10 }} data-code-pro>
      {recu && (
        <p style={{ margin: "0 0 8px", fontWeight: 700 }} role="status" data-code-recu>
          🎁 {recu}
        </p>
      )}
      {!ouvert ? (
        <button type="button" className="puce" onClick={() => setOuvert(true)} data-j-ai-un-code>
          🎁 J’ai un code
        </button>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void valider();
          }}
        >
          <input className="champ" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABCD-EFGH" aria-label="Ton code" autoComplete="off" autoCapitalize="characters" autoFocus data-code-saisie />
          {refus && (
            <p style={{ margin: "8px 0 0" }} role="alert" data-code-refus>
              {refus}
            </p>
          )}
          <button type="submit" className="btn petit" style={{ marginTop: 8 }} disabled={part || !code.trim()} data-code-valider>
            {part ? "Un instant…" : "Valider mon code"}
          </button>
        </form>
      )}
    </div>
  );
}
