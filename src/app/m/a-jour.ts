"use client";
/**
 * 🔄 L'APPLI SE MET À JOUR TOUTE SEULE (30 décembre 2026 : le propriétaire voyait encore l'ancien onglet « Mini-moi », sa page était restée
 * ouverte depuis la veille). Quand on y revient, elle demande la version en ligne ; si ce n'est plus la sienne, elle se recharge et rouvre le
 * même onglet.
 *
 * JAMAIS AU MILIEU DE QUELQUE CHOSE : seulement depuis un des trois onglets nus (Messages, Mini-moi, Moi), rien d'ouvert par-dessus, rien en
 * route, rien d'écrit. Sinon elle attend qu'il y repasse. Une conversation, un live, « Créer », une création, un paiement : jamais.
 */
import { useEffect, useRef, useState } from "react";

const CLE = "pm-mise-a-jour";
const dejaFaite = (v: string) => {
  try {
    return sessionStorage.getItem(CLE) === v;
  } catch {
    // (on ne pourrait pas le noter : elle se rechargerait sans fin)
    return true;
  }
};
/** Rien d'écrit, aucune feuille ouverte, aucune caméra, et (onglet « Mini-moi ») l’immeuble ou la pile, pas une création ni un achat. */
function rienEnCours(onglet: string): boolean {
  const champs = [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("textarea, input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range])")];
  if (champs.some((x) => x.value || x === document.activeElement) || document.querySelector("[role=dialog]")) return false;
  if ([...document.querySelectorAll("video")].some((v) => v.srcObject)) return false;
  return onglet !== "minis" || Boolean(document.querySelector("[data-pile],[data-immeuble]"));
}

/** `nu` : aucun écran par-dessus ses onglets, aucune attente. */
export function useAJour(version: string, onglet: string, nu: boolean): void {
  // (un objet neuf à chaque retour : « pas maintenant » se redemande)
  const [neuve, setNeuve] = useState<{ v: string } | null>(null);
  const demande = useRef(0);
  useEffect(() => {
    const revenir = () => {
      // (« visible » et « au premier plan » arrivent ensemble)
      if (document.visibilityState !== "visible" || Date.now() - demande.current < 5_000) return;
      demande.current = Date.now();
      void fetch("/api/mini/version", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ version?: string }>) : null))
        .then((j) => j?.version && j.version !== version && !dejaFaite(j.version) && setNeuve({ v: j.version }))
        .catch(() => undefined);
    };
    document.addEventListener("visibilitychange", revenir);
    window.addEventListener("focus", revenir);
    return () => {
      document.removeEventListener("visibilitychange", revenir);
      window.removeEventListener("focus", revenir);
    };
  }, [version]);
  useEffect(() => {
    if (!neuve || !nu || !["messages", "minis", "moi"].includes(onglet)) return;
    // (l'onglet qu'il vient d'ouvrir a le temps de se dessiner)
    const t = window.setTimeout(() => {
      if (!rienEnCours(onglet) || dejaFaite(neuve.v)) return;
      try {
        sessionStorage.setItem(CLE, neuve.v);
      } catch {
        return;
      }
      window.history.replaceState(null, "", `${window.location.pathname}#onglet-${onglet}`);
      window.location.reload();
    }, 400);
    return () => window.clearTimeout(t);
  }, [neuve, nu, onglet]);
}
