"use client";
/** 🛍️ (boutique, `docs/univers/boutique.md`) La vente est-elle ouverte ? (les portes vers la boutique ne se montrent qu'alors) */
import { useEffect, useState } from "react";

export function useVenteOuverte(): boolean {
  const [ouverte, setOuverte] = useState(false);
  useEffect(() => {
    let vivant = true;
    void fetch("/api/direct/boutique", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { vente?: boolean }) => vivant && setOuverte(Boolean(j?.vente)))
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, []);
  return ouverte;
}
