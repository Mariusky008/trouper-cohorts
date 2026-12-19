"use client";

/**
 * ⚡ LE FIL DES VIDÉOS, TÉLÉCHARGÉ AU BESOIN (audit du 18 décembre 2026, la performance).
 *
 * `fil-videos.tsx` et tout ce qu'il emporte (les duels, l'épisode, la discussion, les cartes) pesaient dans le premier
 * téléchargement de l'appli, même pour qui n'ouvrait jamais Découvrir. Le voici chargé à part : dans un temps mort
 * après le premier affichage (`useFilVideosPrecharge`), ou au plus tard quand Découvrir s'ouvre. Ses styles restent
 * posés pour toute l'appli (`fil-videos-styles.ts`), et sa première réponse part toujours dès le premier affichage
 * (`fil-videos-depart.ts`) : rien ne change à l'écran.
 */
import dynamic from "next/dynamic";
import { useEffect } from "react";
import type { FilVideos as FilVideosVrai } from "./fil-videos";

const chargerLeFil = () => import("./fil-videos");

export const FilVideos = dynamic<React.ComponentProps<typeof FilVideosVrai>>(() => chargerLeFil().then((m) => m.FilVideos), {
  ssr: false,
  loading: () => <div className="fv-attente" aria-busy="true" />,
});

/** Le code du fil, téléchargé dans un temps mort après le premier affichage (une fois). */
export function useFilVideosPrecharge(actif = true): void {
  useEffect(() => {
    if (!actif) return;
    const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => void chargerLeFil(), { timeout: 4000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(() => void chargerLeFil(), 2500);
    return () => window.clearTimeout(t);
  }, [actif]);
}
