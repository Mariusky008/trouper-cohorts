"use client";

// 🎟️ CLIKME PRO — refaire le spectacle (décidé le 21 décembre 2026) : 2 Refaire gratuits par mois, puis des crédits
// achetés par 5 à 4,90 € (Stripe Checkout, comme un personnage de plus ; le téléphone garde où revenir).
import { PACK_CREDITS, PRIX_PACK_CREDITS_CENTIMES, refairesGratuitsRestants } from "@/lib/direct/serie-pro";
import type { SeriePublique } from "@/lib/direct/serie-pro-serveur";
import { CLE_RETOUR } from "@/app/serie-pro/paye/retour";

type Appel = (action: string, plus?: Record<string, unknown>, mot?: string) => Promise<unknown>;
const prix = `${(PRIX_PACK_CREDITS_CENTIMES / 100).toFixed(2).replace(".", ",")} € HT`;

/** Ce qu'il reste pour refaire le spectacle ce mois-ci. */
export function refairesRestants(serie: Pick<SeriePublique, "refaits" | "credits">) {
  return { gratuits: refairesGratuitsRestants(serie, new Date().toISOString().slice(0, 7)), credits: serie.credits ?? 0 };
}

/** 💳 Partir payer 5 crédits ; au retour, le téléphone revient dans Ma série. */
export async function prendreDesCredits(appel: Appel) {
  const k = (await appel("acheter-credits", {}, "On ouvre le paiement…")) as { url?: string } | null;
  if (!k?.url) return;
  try {
    window.sessionStorage.setItem(CLE_RETOUR, `${window.location.pathname}${window.location.search}`);
  } catch {
    /* (sans mémoire : la page de retour propose de revenir par son lien) */
  }
  window.location.assign(k.url);
}

/** La ligne « 🎟️ Refaire le spectacle » (Compte). */
export function LigneCredits({ serie, appel }: { serie: SeriePublique; appel: Appel }) {
  const { gratuits, credits } = refairesRestants(serie);
  return (
    <div className="ligne" style={{ display: "block" }} data-credits={credits} data-gratuits={gratuits}>
      <b>🎟️ Refaire le spectacle</b>
      <small style={{ display: "block", marginTop: 4 }}>
        {gratuits} Refaire gratuit{gratuits > 1 ? "s" : ""} ce mois-ci · {credits} crédit{credits > 1 ? "s" : ""}
      </small>
      <button type="button" className="puce" style={{ marginTop: 10 }} onClick={() => void prendreDesCredits(appel)} data-acheter-credits>
        Prendre {PACK_CREDITS} crédits · {prix}
      </button>
    </div>
  );
}

export const PRIX_CREDITS = prix;
