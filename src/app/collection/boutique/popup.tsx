"use client";

/**
 * 🛍️🪟 LA BOUTIQUE EN POP-UP (12/12, marius : « un système de pop-up plutôt que des pages extérieures », et des raccourcis
 * pour s'y rendre en un clic). La vitrine (`vitrine.tsx`) s'ouvre par-dessus l'écran où l'on est, et se ferme d'un ✕ (ou
 * Échap) : on retrouve son écran tel quel.
 *
 * - `ouvrirLaBoutique(pack?)` l'ouvre de n'importe où (les raccourcis : 🛍️ en haut de l'appli, « Moi », les ronds de
 *   l'onglet Figurines, « ✨ Ma figurine », « ＋ Plus de rushes » du montage) ;
 * - `?boutique=<pack | sur-mesure | vide>` (avec `&session=…` au retour de Stripe) l'ouvre à l'arrivée ;
 * - `BoutonBoutique` : le raccourci rond du haut, seulement quand la vente est ouverte.
 */
import { useCallback, useEffect, useState } from "react";
import { packDe } from "@/lib/direct/boutique";
import { Vitrine } from "./vitrine";
import { useVenteOuverte } from "./vente-ouverte";

const EVENEMENT = "clikme:boutique";

export function ouvrirLaBoutique(pack = "") {
  window.dispatchEvent(new CustomEvent(EVENEMENT, { detail: { pack } }));
}

type Ouverte = { pack: string; session: string; surMesure: boolean; n: number };

export function BoutiqueEnPopup() {
  const [ouverte, setOuverte] = useState<Ouverte | null>(null);
  useEffect(() => {
    let t = 0;
    try {
      const q = new URLSearchParams(window.location.search);
      const b = q.get("boutique");
      if (b !== null) {
        const o: Ouverte = { pack: packDe(b) ? b : "", session: q.get("session") ?? "", surMesure: b === "sur-mesure", n: Date.now() };
        t = window.setTimeout(() => setOuverte(o), 0);
      }
    } catch {}
    const ouvrir = (e: Event) => {
      const pack = String((e as CustomEvent<{ pack?: string }>).detail?.pack ?? "");
      setOuverte({ pack: packDe(pack) ? pack : "", session: "", surMesure: pack === "sur-mesure", n: Date.now() });
      // (l'adresse la garde : un rafraîchissement la rouvre)
      try {
        const u = new URL(window.location.href);
        u.searchParams.set("boutique", pack);
        window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
      } catch {}
    };
    window.addEventListener(EVENEMENT, ouvrir);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener(EVENEMENT, ouvrir);
    };
  }, []);

  const fermer = useCallback(() => {
    setOuverte(null);
    try {
      const u = new URL(window.location.href);
      for (const k of ["boutique", "session", "pack", "sur-mesure"]) u.searchParams.delete(k);
      window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    } catch {}
  }, []);

  const ouverteOui = ouverte !== null;
  useEffect(() => {
    if (!ouverteOui) return;
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermer();
    };
    window.addEventListener("keydown", touche);
    return () => {
      document.body.style.overflow = avant;
      window.removeEventListener("keydown", touche);
    };
  }, [ouverteOui, fermer]);

  if (!ouverte) return null;
  return (
    <div className="bqp" role="dialog" aria-modal="true" aria-label="La boutique" data-boutique-popup>
      <Vitrine key={ouverte.n} pack={ouverte.pack} session={ouverte.session} surMesure={ouverte.surMesure} onFermer={fermer} />
      <style>{STYLES_POPUP}</style>
    </div>
  );

}

/** 🛍️ Le raccourci rond, à côté de la cloche (seulement quand la vente est ouverte). */
export function BoutonBoutiqueRond({ className = "" }: { className?: string }) {
  if (!useVenteOuverte()) return null;
  return (
    <button type="button" className={className} aria-label="La boutique de ton Mini-moi" aria-haspopup="dialog" onClick={() => ouvrirLaBoutique()} data-boutique-raccourci="haut">
      <span aria-hidden="true">🛍️</span>
    </button>
  );
}

const STYLES_POPUP = `
.bqp{position:fixed;inset:0;z-index:1050;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:rgba(6,3,8,.72);animation:bqp-entre .28s cubic-bezier(.2,.9,.3,1)}
@keyframes bqp-entre{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
.bqp .bq{box-shadow:0 0 0 1px #ffffff12,0 30px 80px rgba(0,0,0,.6)}
@media (min-width:560px){.bqp .bq{margin-top:24px;margin-bottom:24px;min-height:calc(100dvh - 48px);border-radius:24px}}
`;
