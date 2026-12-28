"use client";

/** ⏳ LE VRAI DÉLAI DU SUPER MINI-MOI, dit avant de payer (`docs/univers/super-mini-moi.md` § 4) : lu au serveur, chaque fois qu'on le regarde. */
import { useEffect, useState } from "react";
import { quandPret } from "@/lib/direct/mini-super";
import { appelMini } from "../appel";

/** `undefined` : on le cherche ; `null` : pas trouvé ; sinon, dans combien de jours. */
export function useDelaiSuper(regarde: boolean): number | null | undefined {
  const [jours, setJours] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    if (!regarde) return;
    let parti = false;
    void appelMini<{ jours: number }>({ action: "super-delai" }).then((r) => {
      if (!parti) setJours(r.erreur === undefined && typeof r.jours === "number" ? r.jours : null);
    });
    return () => {
      parti = true;
    };
  }, [regarde]);
  return jours;
}

export function DelaiSuper({ jours }: { jours: number | null | undefined }) {
  return (
    <p role="status" style={{ fontWeight: 800, minHeight: "1.3em" }} data-delai-super={jours ?? ""}>
      {jours === undefined ? "" : jours === null ? "On n’arrive pas à lire son délai. Réessaie dans un instant." : quandPret(jours)}
    </p>
  );
}
