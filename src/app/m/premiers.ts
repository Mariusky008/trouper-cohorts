"use client";
/** 🥇 L'offre des 50 premiers, dans l'appli (`mini-premiers-serveur.ts`) : combien de places il reste. */
import { useEffect, useState } from "react";

export type Offre = { total: number; reste: number };
export const resteEnMots = (o: Offre) => `Il reste ${o.reste} place${o.reste > 1 ? "s" : ""} sur ${o.total}.`;
/** `null` : pas encore lu ; sans réseau, plus aucune (le prix reste affiché). */
export function useOffre(): Offre | null {
  const [offre, setOffre] = useState<Offre | null>(null);
  useEffect(() => {
    let parti = false;
    void fetch("/api/mini/premiers")
      .then((r) => (r.ok ? (r.json() as Promise<Offre>) : { total: 0, reste: 0 }))
      .catch(() => ({ total: 0, reste: 0 }))
      .then((o) => !parti && setOffre(o));
    return () => {
      parti = true;
    };
  }, []);
  return offre;
}
