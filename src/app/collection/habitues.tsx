"use client";
/**
 * 🛋️ LES HABITUÉS DU SALON, À L'ÉCRAN : leurs figurines (celles des amis de l'essai du visage, qui ont donné leur accord ;
 * lues une fois, `GET /api/direct/habitues`) et leur fiche, partagées par la salle du fil (`fil-videos.tsx`) et les
 * salons ouverts (`salon-ouvert.tsx`). Les règles : `src/lib/direct/habitues-salle.ts`.
 */
import { useEffect, useState } from "react";
import { FigurineVivanteVue } from "@/app/univers/visage/figurine-vivante";
import type { FigurineVivante } from "@/lib/direct/expressions-figurine";
import { HABITUES, PHRASES_HABITUES, nomComplet, type Habitue } from "@/lib/direct/habitues-salle";
import type { ExpressionVisage } from "@/lib/direct/visage-essai";

let promesse: Promise<FigurineVivante[]> | null = null;
let lues: FigurineVivante[] | null = null;
const lire = () =>
  (promesse ??= fetch("/api/direct/habitues")
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (lues = Array.isArray(j?.figurines) ? (j.figurines as FigurineVivante[]).slice(0, HABITUES.length) : []))
    .catch(() => {
      promesse = null;
      return [] as FigurineVivante[];
    }));

/** Les figurines des habitués, dans l'ordre des rôles (lues une fois par page, seulement quand `actif`). */
export function useFigurinesHabitues(actif: boolean): FigurineVivante[] {
  const [l, setL] = useState<FigurineVivante[]>(() => lues ?? []);
  useEffect(() => {
    if (!actif) return;
    let vivant = true;
    void lire().then((x) => vivant && setL(x));
    return () => {
      vivant = false;
    };
  }, [actif]);
  return l;
}

/** La figurine de l'ami qui joue cet habitué (`e` : la tête qu'il fait en répondant), et son badge « H ». */
export function FigurineHabitue({ h, v, hauteur, e = null }: { h: Habitue; v: FigurineVivante; hauteur: number; e?: ExpressionVisage | null }) {
  return (
    <span className="hab-fig" style={{ width: Math.round(hauteur * v.ratio), height: hauteur }} data-figurine-habitue={h.k}>
      <style>{STYLES_HABITUES}</style>
      {hauteur > 0 && <FigurineVivanteVue v={v} hauteur={hauteur} e={e} />}
      <b className="hab-h" aria-hidden="true">
        H
      </b>
    </span>
  );
}

/** Sa fiche, qui le dit en clair : pas une vraie personne présente. */
export function FicheHabitue({ h, v, onFermer }: { h: Habitue; v?: FigurineVivante; onFermer: () => void }) {
  return (
    <div className="hab-fiche" role="dialog" aria-label={nomComplet(h)} data-fiche-habitue={h.k}>
      <style>{STYLES_HABITUES}</style>
      {v && <FigurineHabitue h={h} v={v} hauteur={84} />}
      <div>
        <b>{nomComplet(h)}</b>
        <span className="hab-badge">{PHRASES_HABITUES.badge}</span>
        <p>{h.desc}</p>
        <p>{PHRASES_HABITUES.fiche}</p>
        <button type="button" data-fermer-habitue onClick={onFermer}>
          {PHRASES_HABITUES.fermer}
        </button>
      </div>
    </div>
  );
}

const STYLES_HABITUES = `
.hab-fig{position:relative;display:inline-block;flex:none}
.hab-fig .fvv{display:block}
.hab-h{position:absolute;right:-2px;top:2px;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;background:#F5B53D;color:#1b1020;font-size:11px;font-weight:900;line-height:1;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.hab-fiche{position:fixed;left:0;right:0;bottom:0;z-index:80;display:flex;gap:14px;align-items:flex-start;padding:18px max(16px,env(safe-area-inset-left,0px)) calc(18px + env(safe-area-inset-bottom,0px));background:#1d1219;color:#FBF3EA;border-radius:22px 22px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.4);animation:hab-monte .3s ease-out}
.hab-fiche b{display:block;font-size:17px}
.hab-fiche .hab-h{font-size:11px}
.hab-badge{color:#F5B53D;font-weight:800;font-size:12.5px}
.hab-fiche p{margin:6px 0;font-size:13.5px;line-height:1.45;opacity:.88}
.hab-fiche button{margin-top:6px;font:inherit;font-weight:800;border:0;border-radius:12px;padding:9px 14px;background:rgba(255,255,255,.12);color:inherit;cursor:pointer}
@keyframes hab-monte{from{transform:translateY(100%)}to{transform:none}}
@media (prefers-reduced-motion:reduce){.hab-fiche{animation:none}}
`;
