"use client";

/**
 * 🎭 UN MINI-MOI EN LIVE : sa vidéo calme (il respire, il cligne des yeux, ses ailes bougent), et par-dessus, à l'endroit exact
 * où est sa tête sur cette image, la bouche que la voix demande (24 positions, tirées de sa vraie bouche ouverte ;
 * fabriquées par `outils/essai-live/bouches.py`).
 */
import { useEffect, useRef } from "react";
import { caseDeBouche, type Bouche } from "@/lib/direct/live-bouche";

export const PERSOS = [
  { id: "kilian-ange", nom: "Kilian Ange" },
  { id: "elodie-ange", nom: "Élodie Ange" },
  { id: "kilian-demon", nom: "Kilian Démon" },
  { id: "elodie-demon", nom: "Élodie Démon" },
] as const;
export type Perso = (typeof PERSOS)[number]["id"];
export const estPerso = (p: string): p is Perso => PERSOS.some((x) => x.id === p);

type Fiche = { w: number; h: number; images: number; x: number; y: number; l: number; t: number; ouvertures: number[]; tete: number[][] };

export function MiniMoiLive({ perso, bouche, nom }: { perso: Perso; bouche: () => Bouche; nom: string }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const lire = useRef(bouche);
  useEffect(() => {
    lire.current = bouche;
  }, [bouche]);

  useEffect(() => {
    const c = toile.current;
    const v = video.current;
    const g = c?.getContext("2d", { alpha: false });
    if (!c || !v || !g) return;
    let fini = false;
    let raf = 0;
    let fiche: Fiche | null = null;
    let elan = 0;
    const planche = new Image();
    const fixe = new Image();
    planche.src = `/essai-live/${perso}-bouches.webp`;
    fixe.src = `/essai-live/${perso}.jpg`;
    void fetch(`/essai-live/${perso}.json`)
      .then((r) => r.json())
      .then((f: Fiche) => {
        fiche = f;
      })
      .catch(() => undefined);
    const dessine = () => {
      if (fini) return;
      raf = requestAnimationFrame(dessine);
      if (!fiche) return;
      if (c.width !== fiche.w) {
        c.width = fiche.w;
        c.height = fiche.h;
      }
      // (iPhone en économie d'énergie : la vidéo ne part pas toujours ; on garde l'image, la bouche bouge quand même)
      const vivante = v.readyState >= 2 && v.videoWidth > 0;
      if (vivante) g.drawImage(v, 0, 0, fiche.w, fiche.h);
      else if (fixe.complete && fixe.naturalWidth) g.drawImage(fixe, 0, 0, fiche.w, fiche.h);
      const b = lire.current();
      const k = caseDeBouche(b, fiche.ouvertures);
      if (k && planche.complete && planche.naturalWidth) {
        const n = fiche.tete.length;
        const i = vivante ? Math.min(fiche.images - 1, Math.floor(v.currentTime * 24 + 0.01)) : 0;
        const m = fiche.tete[i < n ? i : Math.max(0, 2 * n - 2 - i)];
        g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
        g.drawImage(planche, k.colonne * fiche.l, k.rang * fiche.t, fiche.l, fiche.t, fiche.x, fiche.y, fiche.l, fiche.t);
        g.setTransform(1, 0, 0, 1, 0, 0);
      }
      // celui qui parle s'avance un peu
      elan += (Math.min(1, b.ouverture * 1.6) - elan) * 0.08;
      c.style.transform = `scale(${(1 + elan * 0.035).toFixed(4)})`;
      c.dataset.ouverture = b.ouverture.toFixed(3);
    };
    raf = requestAnimationFrame(dessine);
    const relancer = () => void v.play().catch(() => undefined);
    relancer();
    document.addEventListener("pointerdown", relancer);
    document.addEventListener("visibilitychange", relancer);
    return () => {
      fini = true;
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", relancer);
      document.removeEventListener("visibilitychange", relancer);
    };
  }, [perso]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0d1020]">
      {/* (presque invisible, mais jamais « display: none » : Safari n'avancerait plus la vidéo) */}
      <video ref={video} src={`/essai-live/${perso}.mp4`} poster={`/essai-live/${perso}.jpg`} muted loop playsInline autoPlay preload="auto" aria-hidden className="pointer-events-none absolute h-2 w-2 opacity-0" />
      <canvas ref={toile} role="img" aria-label={nom} className="h-full w-full object-cover object-[50%_38%]" style={{ transformOrigin: "50% 55%" }} />
    </div>
  );
}
