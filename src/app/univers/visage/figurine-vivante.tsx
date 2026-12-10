"use client";

/**
 * 📷 UNE FIGURINE VIVANTE, POSÉE (le lot V2 ; `lib/direct/expressions-figurine.ts`, `docs/univers/decouvrir.md` section
 * 28.7) : son corps sans sa tête, puis sa tête — l'habituelle, ou l'une de ses expressions, toutes chargées d'avance
 * (changer est instantané) — qui penche (12° au plus : au-delà, on verrait le cou) et se tourne un peu, comme dans un
 * miroir. `hauteur` : de la tête au sol, en points. 🙂 (22 novembre 2026) Sans expression du moment (`e`), l'expression
 * de son humeur du jour (`v.humeur`), si elle est prête ; sinon sa tête habituelle. 🗣️ (25 novembre 2026) `bouche` : sa voix
 * est forte — sa tête « bouche ouverte » (`v.parle`, `lib/direct/bouche.ts`), si elle est prête. 🎆 (27 novembre 2026, les
 * grands moments) `teinte` : son visage prend la couleur de l'émotion (posée sur sa tête seulement, découpée par elle).
 */
import { useRef, type CSSProperties } from "react";
import { EXPRESSIONS_FIGURINE, type ExpressionFigurine, type FigurineVivante } from "@/lib/direct/expressions-figurine";

const borne = (v: number, a: number) => Math.max(-a, Math.min(a, v));

/**
 * 🎬 (FJ1) Un rush en boucle (muet) ; chez Hailuo, seulement les secondes gardées (`debut` → `fin`). Rempli par son
 * cadre (`object-fit: cover`).
 */
export function RushEnBoucle({ r, className, style }: { r: { video: string; debut?: number; fin?: number }; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLVideoElement>(null);
  const debut = r.debut ?? 0;
  const reprendre = () => {
    const x = ref.current;
    if (!x) return;
    x.currentTime = debut;
    void x.play().catch(() => undefined);
  };
  return (
    <video
      ref={ref}
      className={className}
      style={style}
      src={r.video}
      autoPlay
      muted
      playsInline
      preload="auto"
      onLoadedMetadata={() => debut > 0 && ref.current && (ref.current.currentTime = debut)}
      onTimeUpdate={() => r.fin !== undefined && ref.current && ref.current.currentTime >= r.fin && reprendre()}
      onEnded={reprendre}
    />
  );
}

export function FigurineVivanteVue({
  v,
  hauteur,
  e,
  roulis = 0,
  lacet = 0,
  bouche = false,
  teinte,
  moment,
}: {
  v: FigurineVivante;
  hauteur: number;
  e: ExpressionFigurine | null;
  roulis?: number;
  lacet?: number;
  bouche?: boolean;
  teinte?: string;
  /** 🎬 (FJ1) son grand moment : s'il a tourné le rush de cette émotion, c'est lui qui joue, à la place de sa tête figée */
  moment?: string;
}) {
  const rush = moment === "rire" || moment === "choc" ? v.rushes?.[moment] : undefined;
  if (rush)
    return (
      <span className="fvv fvv-rush" style={{ width: Math.round((hauteur * 9) / 16), height: hauteur }} data-vivante data-rush-moment={moment}>
        <RushEnBoucle r={rush} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: Math.round(hauteur * 0.06), boxShadow: "0 10px 30px -10px rgba(0,0,0,.7)", display: "block" }} />
      </span>
    );
  const w = hauteur * v.ratio;
  const ouverte = bouche && Boolean(v.parle);
  const choisie = e && v.expressions[e] ? e : v.humeur && v.expressions[v.humeur] ? v.humeur : null;
  // (la bouche ouverte passe devant, le temps d'un son fort : la tête choisie revient aussitôt)
  const vue = ouverte ? null : choisie;
  const [bx, by, bw, bh] = v.tete.boite;
  const origine = `${(((v.tete.pivot[0] - bx) / Math.max(0.01, bw)) * 100).toFixed(1)}% ${(((v.tete.pivot[1] - by) / Math.max(0.01, bh)) * 100).toFixed(1)}%`;
  const pose: CSSProperties = { left: `${bx * 100}%`, top: `${by * 100}%`, width: `${bw * 100}%`, height: `${bh * 100}%`, transformOrigin: origine, transform: `translateX(${(-borne(lacet, 0.6) * w * 0.08).toFixed(1)}px) rotate(${(-borne(roulis, 0.21) * 57.3).toFixed(1)}deg)` };
  return (
    <span className="fvv" style={{ width: w, height: hauteur }} data-vivante data-expression={choisie ?? "neutre"} data-bouche={ouverte ? "1" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="fvv-corps" src={v.corps} alt="" draggable={false} />
      <span className="fvv-tete" style={pose}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.tete.src} alt="" draggable={false} className={vue || ouverte ? "" : "vue"} />
        {EXPRESSIONS_FIGURINE.map((x) =>
          v.expressions[x.cle] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={x.cle} src={v.expressions[x.cle]} alt="" draggable={false} data-tete={x.cle} className={vue === x.cle ? "vue" : ""} />
          ) : null,
        )}
        {v.parle && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.parle} alt="" draggable={false} data-tete="parle" className={ouverte ? "vue" : ""} />
        )}
        {teinte && <Teinte src={(vue && v.expressions[vue]) || (ouverte && v.parle) || v.tete.src} couleur={teinte} />}
      </span>
      <style>{STYLES_VIVANTE}</style>
    </span>
  );
}

/** 🎆 La couleur de l'émotion sur son visage : un halo au milieu de sa tête, découpé par sa tête (rien autour). */
export function Teinte({ src, couleur }: { src: string; couleur: string }) {
  const masque = `url("${src}")`;
  return (
    <span
      className="fvv-teinte"
      data-teinte
      style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "multiply", background: `radial-gradient(ellipse 48% 44% at 50% 58%, ${couleur}, transparent 78%)`, WebkitMaskImage: masque, maskImage: masque, WebkitMaskSize: "100% 100%", maskSize: "100% 100%", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" }}
    />
  );
}

// (30 novembre 2026 : « fvv- », plus « fv- » — le fil des vidéos a les siennes, `.fv{position:fixed}` ; dans la salle du
// fil, sa figurine vivante cassait sa mise en page)
export const STYLES_VIVANTE = `
.fvv{position:relative;display:block;flex:none}
.fvv-corps{position:absolute;inset:0;width:100%!important;height:100%!important;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5));user-select:none}
.fvv-tete{position:absolute;transition:transform .18s ease-out}
.fvv-tete img{position:absolute;inset:0;width:100%!important;height:100%!important;opacity:0!important;user-select:none;filter:none!important}
.fvv-tete img.vue{opacity:1!important}
@media (prefers-reduced-motion:reduce){.fvv-tete{transition:none}}
`;
