"use client";

/**
 * 👋 Ce que partagent les deux démos de la bienvenue (l'intro en 40 s, `bienvenue-intro.tsx`, et la version longue mise de
 * côté, `bienvenue-demo.tsx`) : la figurine assise et son rond, la voix de Pablito, la distribution des rôles.
 */
import type { DemoBienvenue, FigurineDemo } from "@/lib/direct/bienvenue-demo";
import { Teinte } from "@/app/univers/visage/figurine-vivante";
import type { ExpressionVisage } from "@/lib/direct/visage-essai";

/**
 * Une figurine de la démo, assise. Sans expression : le corps avec sa tête, d'un seul tenant (plus de raccord au visage) ;
 * avec une expression : le corps sans sa tête, et la tête de l'expression posée au même endroit.
 */
export function FigDemo({ f, h, e, teinte }: { f: FigurineDemo; h: number; e?: ExpressionVisage | null; teinte?: string }) {
  const [bx, by, bw, bh] = f.boite;
  const choisie = e && f.expressions[e] ? e : null;
  return (
    <span className="bd-fig" style={{ width: Math.round(h * f.ratio), height: h }} data-fig-demo={f.id} data-expression={choisie ?? "neutre"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`bd-corps${choisie ? " vue" : ""}`} src={f.corps} alt="" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`bd-corps bd-entier${choisie ? "" : " vue"}`} src={f.corpsEntier} alt="" draggable={false} />
      <span
        className="bd-tete"
        style={{
          left: `${bx * 100}%`,
          top: `${by * 100}%`,
          width: `${bw * 100}%`,
          height: `${bh * 100}%`,
        }}
      >
        {Object.entries(f.expressions).map(([k, src]) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={src} alt="" draggable={false} className={choisie === k ? "vue" : ""} />
        ))}
        {/* (🎬 v7.5 : le grand moment colore la tête de l'émotion, comme dans l'appli) */}
        {teinte && choisie && <Teinte src={f.expressions[choisie]!} couleur={teinte} />}
      </span>
    </span>
  );
}

/** Sa tête dans un rond (comme sur les écrans de l'appli), habituelle ou d'une expression. */
export function Rond({ f, t, e, classe }: { f: FigurineDemo; t: number; e?: ExpressionVisage | null; classe?: string }) {
  const src = (e && f.expressions[e]) || f.tete;
  return (
    <span className={`bd-rond${classe ? ` ${classe}` : ""}`} style={{ width: t, height: t }} data-rond-demo={f.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} />
    </span>
  );
}

/** Fait dire une phrase à Pablito (le même lecteur d'un temps à l'autre : sur iPhone, c'est lui que le toucher a ouvert). */
export function dire(a: HTMLAudioElement, src: string, parle: (oui: boolean) => void) {
  a.pause();
  a.muted = false;
  a.src = src;
  a.onplaying = () => parle(true);
  a.onended = a.onpause = () => parle(false);
  void a.play().catch(() => parle(false));
  return a;
}

/** Les figurines de la démo : l'héroïne, celui qui n'est pas d'accord, et trois autres (jamais la figurine du propriétaire, s'il y en a assez). */
export function distribution(demo: DemoBienvenue | null) {
  const figs = demo?.figurines ?? [];
  const par = (id?: string) => figs.find((f) => f.id === id);
  const autres = figs.filter((f) => !f.moi);
  const ordre = autres.length >= 3 ? autres : figs;
  const elle = par(demo?.histoire?.heroine) ?? ordre[0];
  const lui = par(demo?.histoire?.pote) ?? ordre.find((f) => f !== elle);
  const reste = ordre.filter((f) => f !== elle && f !== lui);
  const b = reste[0] ?? lui;
  const c = reste[1] ?? b;
  return { elle, lui, b, c, d: reste[2] ?? c };
}

/** Le cadre des deux démos (le plein écran, l'en-tête, la scène, la figurine et son rond, le doigt, les boutons de la fin). */
export const STYLES_BASE_DEMO = `
.bd{position:fixed;inset:0;z-index:1100;display:flex;overscroll-behavior:contain;touch-action:manipulation;justify-content:center;background:radial-gradient(120% 50% at 0% 0%,rgba(245,162,58,.2),transparent 60%),radial-gradient(120% 50% at 100% 0%,rgba(255,46,154,.16),transparent 60%),#120c09;color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif}
.bd-app{position:relative;display:flex;flex-direction:column;width:100%;max-width:480px;height:100%;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
.bd-haut{display:flex;align-items:center;gap:10px;padding:12px 16px 2px;z-index:6}
.bd-logo{font-weight:900;font-size:19px;letter-spacing:-.03em}
.bd-logo b{color:#FF2E9A}
.bd-points{display:flex;flex:1;justify-content:center;gap:5px}
.bd-points i{width:7px;height:7px;border-radius:9px;background:rgba(255,255,255,.18);transition:width .3s,background .3s}
.bd-points i.la{width:20px;background:#FF2E9A}
.bd-points i.fait{background:#FF8FCB}
.bd-passer{min-height:44px;padding:0 8px;border:0;background:none;color:#CDB8A4;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.bd-phrase{min-height:56px;margin:0;padding:2px 18px 8px;font-size:23px;line-height:1.08;font-weight:900;letter-spacing:-.03em;z-index:6}
.bd-phrase:empty{min-height:0;padding:0}
.bd-scene{position:relative;flex:1;min-height:0;overflow:hidden}
.bd-scene>*{position:absolute}
.bd-attente{inset:0}
.bd-fig{position:relative;display:inline-block;flex:none}
.bd-corps{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5));user-select:none;opacity:0}
.bd-corps.vue{opacity:1}
.bd-tete{position:absolute}
.bd-tete img{position:absolute;inset:0;width:100%;height:100%;max-width:none;opacity:0}
.bd-tete img.vue{opacity:1}
.bd-rond{position:relative;display:inline-block;flex:none;border-radius:50%;overflow:hidden;background:#261b16;border:2px solid #120c09;vertical-align:middle}
.bd-rond img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 18%}
.bd-rond.chevauche{margin-left:-9px}
.bd-rond.arrive,.arrive{animation:bd-pop2 .35s cubic-bezier(.2,1.4,.4,1)}
.bd-pablito-grand{width:118px;height:118px;border-radius:50%;overflow:hidden;border:4px solid #FF2E9A;background:#261b16;box-shadow:0 0 0 8px rgba(255,46,154,.16)}
.bd-pablito-grand img,.bd-pablito img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;max-width:none}
.bd-depart-titre{margin:0;max-width:320px;font-size:26px;line-height:1.1;font-weight:900;letter-spacing:-.03em}
.bd-regarder{min-height:54px;padding:0 26px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:18px;box-shadow:0 10px 28px rgba(255,46,154,.4);cursor:pointer}
.bd-pablito{right:10px;bottom:10px;z-index:11;width:48px;height:48px;border-radius:50%;overflow:visible;border:3px solid #FF2E9A;background:#261b16;box-shadow:0 0 0 6px rgba(255,46,154,.16),0 10px 24px -8px rgba(0,0,0,.7)}
.bd-pablito img{border-radius:50%}
.bd-pablito i{position:absolute;left:-30px;top:14px;padding:2px 6px;border-radius:999px;background:#FFF4E6;font-size:13px;font-style:normal;opacity:.5}
.bd-pablito.parle i{opacity:1}
.bd-doigt{z-index:12;width:34px;height:34px;margin:-6px 0 0 -10px;font-size:30px;line-height:1;pointer-events:none;transition:left .7s cubic-bezier(.4,.1,.3,1),top .7s cubic-bezier(.4,.1,.3,1);filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}
.bd-onde{position:absolute;left:4px;top:-2px;width:26px;height:26px;border-radius:50%;border:3px solid #fff;opacity:0;animation:bd-tape .5s ease-out}
.bd-bas{display:grid;gap:4px;padding:8px 16px 12px;z-index:6}
.bd-creer{min-height:50px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:17px;box-shadow:0 10px 28px rgba(255,46,154,.38);cursor:pointer}
.bd-scene[data-temps="fin"]~.bd-bas .bd-creer{animation:bd-appel 1s ease-in-out infinite alternate}
.bd-deja,.bd-revoir{min-height:38px;border:0;background:none;color:#FFF4E6;font:inherit;font-weight:700;font-size:14px;text-decoration:underline;text-underline-offset:3px;opacity:.88;cursor:pointer}
.bd-revoir{text-decoration:none;color:#CDB8A4;font-size:13px}
.bd-passer:focus-visible,.bd-creer:focus-visible,.bd-deja:focus-visible,.bd-revoir:focus-visible,.bd-regarder:focus-visible{outline:2px solid #FFF4E6;outline-offset:3px}
@keyframes bd-rit{to{transform:translateY(-5px) rotate(-4deg)}}
@keyframes bd-pop2{from{transform:scale(0)}}
@keyframes bd-pouf{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
@keyframes bd-tape{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(1.6)}}
@keyframes bd-appel{to{transform:scale(1.03);box-shadow:0 10px 30px rgba(255,46,154,.6)}}
@media (prefers-reduced-motion:reduce){.bd *{animation:none!important;transition:none!important}}
.bd-depart{inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:0 20px;text-align:center}
`;
