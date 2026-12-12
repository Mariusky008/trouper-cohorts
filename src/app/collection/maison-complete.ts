"use client";

/**
 * 🧭 (menu à 4, lot L4) Ma maison complète (l'ancienne) ou « Ma maison = moi » : l'interrupteur `MA_MAISON_COMPLETE`
 * pour tous, et sur un téléphone la roue de secours `?maison=complete` (retenue ; `?maison=moi` l'enlève), comme
 * `?fil=pieces` ou `?salon=0`.
 */
import { useEffect, useSyncExternalStore } from "react";
import { MA_MAISON_COMPLETE, MEMOIRE_MAISON_COMPLETE } from "@/lib/direct/ma-maison-moi";

const abonnes = new Set<() => void>();
function lire(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get("maison");
    if (q === "complete") return true;
    if (q === "moi") return false;
    return window.localStorage.getItem(MEMOIRE_MAISON_COMPLETE) === "1";
  } catch {
    return false;
  }
}
function sAbonner(f: () => void) {
  abonnes.add(f);
  return () => void abonnes.delete(f);
}

/** Ma maison complète sur ce téléphone ? */
export function useMaisonComplete(): boolean {
  const ici = useSyncExternalStore(sAbonner, lire, () => false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("maison");
    if (q !== "complete" && q !== "moi") return;
    try {
      if (q === "complete") window.localStorage.setItem(MEMOIRE_MAISON_COMPLETE, "1");
      else window.localStorage.removeItem(MEMOIRE_MAISON_COMPLETE);
    } catch {
      /* rien : l'adresse le porte */
    }
    for (const f of abonnes) f();
  }, []);
  return MA_MAISON_COMPLETE || ici;
}
