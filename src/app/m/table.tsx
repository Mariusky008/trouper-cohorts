"use client";

/**
 * 🍽️ LE COMPTOIR (`docs/univers/mes-pros.md`, maquette https://claude.ai/artifact/14Eo1eMcAahffdSEJ8gbPU) : le pro et son client assis
 * au bord, le plat en grand derrière eux, le menu debout entre les deux. La même scène des deux côtés : ce que le pro prépare est
 * exactement ce que le client reçoit. Le comptoir, la cloche et leurs ombres sont rendus en 3D une fois pour toutes (`public/mini/table/`).
 */
import type { CSSProperties, ReactNode } from "react";
import { Bangers, Nunito, Playfair_Display } from "next/font/google";
import type { Plat } from "@/lib/direct/mes-pros";

export const bd = Bangers({ subsets: ["latin"], weight: "400", variable: "--tb-bd", display: "swap" });
export const texte = Nunito({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--tb-texte", display: "swap" });
export const carte = Playfair_Display({ subsets: ["latin"], weight: "600", variable: "--tb-carte", display: "swap" });

export type Dit = { qui: "pro" | "client"; texte: string } | null;

/**
 * `bas` : le comptoir plus bas, pour la cloche en grand ; `lignes` : les plats écrits dessous (sur un petit téléphone, le comptoir remonte) ; `plat` : la photo derrière eux (vide : le restaurant) ; `client` : son Mini-moi,
 * s'il est là ; `pose` : ce qui est sur le comptoir ; `children` : le devant du comptoir et les boutons.
 */
export function SceneTable({ nom, lieu = "bar", bas, lignes = 0, plat, pro, client, dit, pose, vapeur, tete, erreur, children }: { nom: string; /** le comptoir du restaurant, ou le cabinet */ lieu?: "bar" | "cabinet"; bas?: boolean; lignes?: number; plat?: string; pro: string; client?: string; dit?: Dit; pose?: ReactNode; vapeur?: boolean; tete?: ReactNode; erreur?: string; children?: ReactNode }) {
  return (
    <div className={`tb ${bd.variable} ${texte.variable} ${carte.variable}`} role="region" aria-label={nom}>
      <style href="tb-comptoir" precedence="default">
        {STYLES}
      </style>
      <div className="tb-tel">
        <div className={bas ? "tb-jeu bas" : "tb-jeu"} data-lignes={lignes} style={{ "--n": lignes } as CSSProperties}>
          <div className="tb-fond" style={{ backgroundImage: `url(/mini/table/${lieu}.webp)` }} />
          {plat ? <div key={plat} className="tb-photo" style={{ backgroundImage: `url("${plat}")` }} data-photo-du-plat /> : null}
          <div className="tb-scene">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="tb-comptoir" src={`/mini/table/${client ? "table" : "solo"}-${lieu}.webp`} alt="" />
            <div className="tb-pose">{pose}</div>
            {vapeur ? (
              <div className="tb-vapeur" aria-hidden="true">
                {VAPEUR.map(([x, d]) => (
                  <i key={x} style={{ left: x, animationDelay: d }} />
                ))}
              </div>
            ) : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {client ? <img key={client} className="tb-qui client" src={client} alt="" draggable={false} data-le-client /> : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {pro ? <img className="tb-qui pro" src={pro} alt="" draggable={false} data-le-pro /> : null}
            {dit ? (
              <div key={dit.texte} className={`tb-bulle ${dit.qui}`} role="status" data-dit={dit.qui}>
                {dit.texte}
              </div>
            ) : null}
          </div>
          {children}
        </div>
        {tete ? <header className="tb-tete">{tete}</header> : null}
        {erreur ? (
          <p className="tb-erreur" role="alert">
            {erreur}
          </p>
        ) : null}
      </div>
    </div>
  );
}
const VAPEUR = [
  ["5%", "0s"],
  ["34%", ".12s"],
  ["62%", ".05s"],
  ["20%", ".3s"],
  ["50%", ".38s"],
] as const;

/** La photo du menu, debout sur le comptoir : on la touche pour la lire. */
export function MenuDebout({ src, x = 50, lire }: { src: string; x?: number; lire: () => void }) {
  return (
    <button type="button" className="tb-menu" style={{ left: `${x}%` }} onClick={lire} aria-label="Lire le menu" data-lire-le-menu>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" />
    </button>
  );
}
export function MenuEnGrand({ src, fermer }: { src: string; fermer: () => void }) {
  return (
    <button type="button" className="tb-grand" onClick={fermer} aria-label="Fermer le menu" data-menu-en-grand>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Le menu" />
    </button>
  );
}
/** ⏰ Le réveil : ses aiguilles tournent jusqu'à l'heure touchée ; `sonne` change : il sonne. */
export function Reveil({ heure, sonne }: { heure: string; sonne?: string }) {
  const [h, m] = heure.split(":").map(Number);
  return (
    <div key={sonne || "-"} className={sonne ? "tb-reveil sonne" : "tb-reveil"} aria-hidden="true" data-reveil={heure}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mini/table/reveil.webp" alt="" />
      <svg viewBox="0 0 561 671">
        <g style={{ "--a": `${((h % 12) + m / 60) * 30}deg` } as CSSProperties}>
          <path d="M280.5 291v-49" strokeWidth="9" />
        </g>
        <g style={{ "--a": `${m * 6}deg` } as CSSProperties}>
          <path d="M280.5 293v-73" strokeWidth="5.5" />
        </g>
        <circle cx="280.5" cy="283" r="6.5" />
      </svg>
    </div>
  );
}
/** Les plats et leurs prix, écrits sur le devant du comptoir. */
export function LaCarte({ plats, haut }: { plats: Plat[]; /** ce qu'il y a dessous est plus haut */ haut?: boolean }) {
  return (
    <div className={haut ? "tb-carte releve" : "tb-carte"} data-la-carte>
      {plats.map((p, k) => (
        <div key={k} className="tb-ligne">
          <b>{p.nom}</b>
          <i />
          {p.prix}
        </div>
      ))}
    </div>
  );
}

const STYLES = `
.tb{position:fixed;inset:0;z-index:30;background:#120a08;color:#fff;font:600 16px/1.35 var(--tb-texte),system-ui,sans-serif;display:flex;justify-content:center}
.tb *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.tb button,.tb input{font:inherit;color:inherit}.tb button,.tb label{cursor:pointer}.tb button{border:0;background:none;padding:0}
.tb button:disabled{cursor:default}
.tb :focus-visible{outline:3px solid #ffe27a;outline-offset:2px}
.tb-tel{position:relative;width:100%;max-width:max(430px,58dvh);height:100%;overflow:hidden;container-type:size;background:#160d0a;isolation:isolate}
.tb-jeu{position:absolute;inset:0;--W:max(100cqw,min(120cqw,74cqh));--H:calc(var(--W)/.9);--L:clamp(32px,6.2cqh,46px);--E:min(50cqh,100cqh - .165*var(--H) - var(--n)*var(--L) - 130px)}
.tb-jeu.bas{--E:63cqh}
.tb-fond,.tb-scene{position:absolute;top:0;left:calc(50% - var(--W)/2);width:var(--W);transition:transform .9s cubic-bezier(.4,0,.2,1)}
.tb-fond{height:calc(.49*var(--H) + 26cqh);transform:translateY(calc(var(--E) - .604*var(--H) - 26cqh));background:50% 100%/cover no-repeat}
.tb-photo{position:absolute;left:0;right:0;top:0;height:calc(var(--E) - .114*var(--H));background:50% 50%/cover no-repeat;transform-origin:50% 100%;animation:tb-plat .75s cubic-bezier(.2,1,.3,1);transition:height .9s cubic-bezier(.4,0,.2,1)}
@keyframes tb-plat{from{transform:scale(.12);opacity:0}}
.tb-photo:after{content:"";position:absolute;inset:0;background:linear-gradient(#120a08b3,#120a0800 32%,#120a0800 76%,#120a0899)}
.tb-scene{height:var(--H);transform:translateY(calc(var(--E) - .604*var(--H)));container-type:inline-size}
.tb-scene>*{position:absolute}
.tb-comptoir{left:0;top:0;width:100%;height:141.7%}
.tb-pose{inset:0;z-index:5;pointer-events:none}.tb-pose>*{position:absolute;pointer-events:auto}
.tb-qui{height:46.6%;top:29.1%;translate:-50% 0;z-index:4;filter:drop-shadow(0 0 1.2cqw #0006);animation:tb-ap .5s;user-select:none;-webkit-user-select:none}
.tb-qui.client{left:24%}.tb-qui.pro{left:76%}
.tb-bulle{z-index:7;bottom:73%;width:max-content;max-width:74cqw;background:#ffe27a;color:#111;border:2px solid #111;border-radius:16px;padding:8px 13px 7px;font:400 21px/1.12 var(--tb-bd),sans-serif;letter-spacing:.4px;text-align:center;text-wrap:balance;animation:tb-pop .3s}
.tb-bulle.pro{right:10%;--p:74%}.tb-bulle.client{left:10%;--p:26%;background:#fff}
.tb-bulle:after{content:"";position:absolute;left:var(--p);bottom:-10px;margin-left:-7px;border:solid #0000;border-width:10px 7px 0;border-top-color:#111}
@keyframes tb-pop{from{opacity:0;scale:.7}}@keyframes tb-ap{from{opacity:0}}
.tb-cloche{left:24%;top:22%;width:52%;height:56%;scale:1.24;translate:0 -1.5%;z-index:3;pointer-events:none!important;animation:tb-tombe .55s cubic-bezier(.3,1.5,.5,1);transition:transform .8s cubic-bezier(.5,0,.3,1),opacity .4s .4s}
@keyframes tb-tombe{from{transform:translateY(-60%);opacity:0}}
.tb-cloche.leve{animation:none;transform:translate(10%,-95%) rotate(16deg);opacity:0}
.tb-reveil{left:24%;top:22%;width:52%;height:56%;pointer-events:none!important}
.tb-reveil img,.tb-reveil svg{position:absolute;inset:0;width:100%;height:100%}
.tb-reveil path{stroke:#2a2422;stroke-linecap:round;fill:none}.tb-reveil circle{fill:#d9a24e;stroke:#7a4d17;stroke-width:1.5}
.tb-reveil g{transform-origin:280.5px 283px;transform:rotate(var(--a));filter:drop-shadow(1px 2px 1px #0004)}
.tb-reveil.sonne g{animation:tb-aiguille .7s cubic-bezier(.3,1.3,.5,1)}@keyframes tb-aiguille{from{transform:rotate(calc(var(--a) - 150deg))}}
.tb-reveil.sonne{transform-origin:50% 57%;animation:tb-sonne .55s .55s}@keyframes tb-sonne{0%,to{transform:none}15%,45%,75%{transform:rotate(-5deg)}30%,60%,90%{transform:rotate(5deg)}}
.tb-puces{width:100%;max-width:360px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.tb-puces.quatre{grid-template-columns:repeat(4,1fr);gap:7px}
.tb .tb-puces>*{height:clamp(44px,6.4cqh,50px);border-radius:16px;background:#ffffff21;color:#fff;font-weight:800;font-size:17px;white-space:nowrap;line-height:1.1;overflow:hidden}
.tb .tb-puces small{display:block;font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;padding:0 6px}
.tb .tb-puces button[aria-pressed=true],.tb .tb-puces .pris{background:#ffe27a;color:#1c1026}
.tb .tb-puces .barree,.tb .tb-puces .fermee[aria-pressed=true]{background:#ffffff12;color:#ffffffa6}.tb .tb-puces .barree{text-decoration:line-through}
.tb .tb-puces.quatre button:disabled{opacity:.38}
.tb-petit{margin:9px 0 0;font-size:15px;color:#ffffffd0;text-align:center}
.tb-toucher{left:26%;top:30%;width:48%;height:32%}
.tb-vapeur{left:30%;top:20%;width:40%;height:38%;z-index:3;pointer-events:none}
.tb-vapeur i{position:absolute;bottom:0;width:34%;height:70%;border-radius:50%;background:#fff;filter:blur(3cqw);opacity:0;animation:tb-vapeur 1.7s forwards}
@keyframes tb-vapeur{25%{opacity:.6}to{transform:translateY(-75%) scale(2);opacity:0}}
.tb-menu{bottom:41.5%;width:16%;aspect-ratio:3/4;translate:-50% 0;border-radius:1cqw;overflow:hidden;box-shadow:-.6cqw .9cqw 2cqw #000a;animation:tb-tombe .5s}
.tb-menu img{width:100%;height:100%;object-fit:cover;object-position:50% 0;display:block}
.tb-grand{position:absolute;inset:0;z-index:15;background:#0c0605e6!important;display:grid;place-items:center;padding:24px!important;animation:tb-ap .25s}
.tb-grand img{max-width:100%;max-height:calc(100cqh - 48px);border-radius:10px}
.tb-carte{position:absolute;left:0;right:0;top:calc(var(--E) + .165*var(--H));bottom:90px;display:grid;align-content:center;justify-items:center;z-index:6;padding:0 20px;animation:tb-ap .4s}
.tb-carte.releve{bottom:128px}
.tb-ligne{width:100%;max-width:340px;height:var(--L);display:flex;align-items:center;gap:8px;font:600 clamp(17px,2.9cqh,21px)/1.2 var(--tb-carte),Georgia,serif;color:#f0d8aa;padding:0 9px;white-space:nowrap}
.tb-ligne b{font-weight:600;overflow:hidden;text-overflow:ellipsis}.tb-ligne i{flex:1;min-width:14px;border-bottom:1.5px dotted #f0d8aa66;margin-top:9px}
.tb-pied{position:absolute;left:14px;right:14px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:7;display:grid;gap:9px}
.tb-mot{margin:0;text-align:center;font-weight:800;font-size:18px;text-wrap:balance}
.tb-mot.jour{margin-bottom:10px}.tb-mot.grand{font-size:25px}
@container (max-height:650px){.tb-jeu[data-lignes="4"] .tb-bulle{display:none}}
.tb-heures{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}
.tb .tb-heures button{height:54px;border-radius:27px;background:#ffe27a;color:#1c1026;font-weight:800;font-size:17px;white-space:nowrap}
.tb .tb-heures.prise button{background:#ffffff24;color:#fff}.tb .tb-heures.prise button[aria-pressed=true]{background:#ffe27a;color:#1c1026}
.tb .tb-btn{width:100%;min-height:54px;border-radius:27px;background:linear-gradient(#e8278a,#c41468);color:#fff;display:flex;align-items:center;justify-content:center;gap:9px;font-weight:800;font-size:17px;padding:8px 18px;text-align:center}
.tb .tb-btn:disabled{opacity:.45}
.tb .tb-btn.verre,.tb-verre{background:#2a1a30a6;-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3);box-shadow:inset 0 0 0 1px #ffffff33}
.tb .tb-lien{justify-self:center;min-height:44px;padding:0 14px;text-decoration:underline;font-weight:700;font-size:15px;color:#ffffffd9}
.tb-tete{position:absolute;z-index:8;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));display:flex;align-items:center;gap:9px}
.tb .tb-rond{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;flex:none}
.tb-nom{min-height:44px;border-radius:22px;padding:0 16px 0 5px;display:flex;align-items:center;gap:9px;font-weight:800;min-width:0}
.tb-nom>span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb-visage{width:34px;height:34px;border-radius:50%;overflow:hidden;flex:none;display:flex;justify-content:center;background:linear-gradient(#8a5a3c,#d99a6a);font-weight:800;align-items:center}
.tb-visage img{height:200%;max-width:none;align-self:flex-start;margin-top:4%}
.tb-erreur{position:absolute;z-index:40;left:50%;top:calc(68px + env(safe-area-inset-top));transform:translateX(-50%);margin:0;background:#fff;color:#1c1026;border-radius:20px;padding:10px 17px;font-weight:800;font-size:15px;width:max-content;max-width:88%;text-align:center}
/* (chez le client, sur un ordinateur : « Messages » et le menu restent à gauche) */
@media (min-width:900px){.pm-c.table~.tb{left:404px}}
@media (prefers-reduced-motion:reduce){.tb *{animation:none!important;transition:none!important}}
`;
