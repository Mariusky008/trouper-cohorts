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
import { useEffect, useRef, type CSSProperties } from "react";
import { EXPRESSIONS_FIGURINE, type ExpressionFigurine, type FigurineVivante } from "@/lib/direct/expressions-figurine";
import { detourer } from "@/lib/direct/detourage-vert";
import { ASSISE_DANS_LE_RUSH, margeValide } from "@/lib/direct/photo-commentee";

const borne = (v: number, a: number) => Math.max(-a, Math.min(a, v));

/**
 * 🎬 (FJ1) Un rush en boucle (muet) ; chez Hailuo, seulement les secondes gardées (`debut` → `fin`). Rempli par son
 * cadre (`object-fit: cover`).
 */
export function RushEnBoucle({ r, className, style, fond, onPret }: { r: { video: string; debut?: number; fin?: number; vert?: true; marge?: number }; className?: string; style?: CSSProperties; /** 🟩 (rush sur fond vert) ce qu'il y a derrière la figurine détourée ; par défaut, un salon chaud */ fond?: string; /** (sur fond vert) sa première image est peinte */ onPret?: () => void }) {
  if (r.vert) return <RushDetoure r={r} className={className} style={style} fond={fond} onPret={onPret} />;
  return <RushVideo r={r} className={className} style={style} />;
}

/** Le fond par défaut d'un rush détouré : la lumière chaude d'un salon le soir (là où les rushes étaient tournés avant). */
export const FOND_RUSH = "radial-gradient(70% 55% at 50% 38%, #8a5a3e 0%, #4a2e22 55%, #241510 100%)";

/**
 * 🟩 Un rush tourné sur fond vert, détouré à chaque image dans un canevas (`detourage-vert.ts`) ; la vidéo, muette et
 * cachée, n'est qu'une source. Le canevas suit la taille où il est montré (jamais plus que la vidéo : 360 × 640), et
 * s'arrête hors de l'écran.
 */
function RushDetoure({ r, className, style, fond = FOND_RUSH, onPret }: { r: { video: string; debut?: number; fin?: number; marge?: number }; className?: string; style?: CSSProperties; fond?: string; onPret?: () => void }) {
  const quandPret = useRef(onPret);
  useEffect(() => {
    quandPret.current = onPret;
  });
  const toile = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const c = toile.current;
    const v = video.current;
    if (!c || !v) return;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (!x) return;
    let fini = false;
    let visible = true;
    let attente = 0;
    const debut = r.debut ?? 0;
    const peindre = () => {
      if (fini) return;
      if (visible && v.readyState >= 2 && v.videoWidth) {
        // (la taille montrée, en points de l'écran, sans dépasser la vidéo)
        const k = Math.min(1, Math.max(0.25, ((c.clientHeight || 320) * Math.min(2, window.devicePixelRatio || 1)) / v.videoHeight));
        const w = Math.round(v.videoWidth * k);
        const h = Math.round(v.videoHeight * k);
        if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
        x.drawImage(v, 0, 0, w, h);
        const im = x.getImageData(0, 0, w, h);
        detourer(im.data);
        x.putImageData(im, 0, 0);
        quandPret.current?.();
        quandPret.current = undefined;
      }
      if (r.fin !== undefined && v.currentTime >= r.fin) v.currentTime = debut;
      const rv = (v as HTMLVideoElement & { requestVideoFrameCallback?: (f: () => void) => number }).requestVideoFrameCallback;
      if (rv && visible) rv.call(v, peindre);
      else attente = window.setTimeout(() => requestAnimationFrame(peindre), visible ? 0 : 400);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = Boolean(e?.isIntersecting);
      if (visible) void v.play().catch(() => undefined);
      else v.pause();
    });
    io.observe(c);
    const pret = () => {
      if (debut > 0) v.currentTime = debut;
      void v.play().catch(() => undefined);
      peindre();
    };
    if (v.readyState >= 1) pret();
    else v.addEventListener("loadedmetadata", pret, { once: true });
    return () => {
      fini = true;
      io.disconnect();
      window.clearTimeout(attente);
      v.removeEventListener("loadedmetadata", pret);
    };
  }, [r.video, r.debut, r.fin]);
  // (😇😈 `MARGE_AILES` : tourné rapetissé autour de son assise ; agrandi d'autant, il déborde de sa place, ailes en entier)
  const m = margeValide(r.marge);
  return (
    <span className={className} style={{ position: "relative", display: "block", overflow: m ? "visible" : "hidden", background: fond, ...style }} data-rush-vert>
      <canvas ref={toile} style={m ? { position: "absolute", left: `${50 * (1 - 1 / m)}%`, top: `${ASSISE_DANS_LE_RUSH * 100 * (1 - 1 / m)}%`, width: `${100 / m}%`, height: `${100 / m}%` } : { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%" }} />
      {/* (la source : dans la page, mais invisible — sinon Safari ne la lit pas) */}
      <video ref={video} src={r.video} muted loop playsInline preload="auto" crossOrigin="anonymous" aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }} />
    </span>
  );
}

function RushVideo({ r, className, style }: { r: { video: string; debut?: number; fin?: number }; className?: string; style?: CSSProperties }) {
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
  // (🛋️ 15 décembre 2026, le propriétaire : « quand je réagis j'ai pas la figurine détourée mais celle avec le décor ») seul
  // un rush tourné sur fond vert joue le grand moment, détouré, sans cadre ni fond ; un rush tourné dans son salon (le
  // décor dans l'image) laisse la place à sa figurine détourée et à sa tête de l'émotion
  const rush = moment === "rire" || moment === "choc" ? v.rushes?.[moment] : undefined;
  if (rush?.vert)
    return (
      <span className="fvv fvv-rush" style={{ width: Math.round((hauteur * 9) / 16), height: hauteur }} data-vivante data-rush-moment={moment}>
        <RushEnBoucle r={rush} fond="transparent" style={{ width: "100%", height: "100%", display: "block", filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))" }} />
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
