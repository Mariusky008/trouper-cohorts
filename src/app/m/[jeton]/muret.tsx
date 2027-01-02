"use client";

/**
 * 🧱 LE MURET DE SES AMIS (`docs/univers/album.md` § 32, maquette https://claude.ai/artifact/2AQFn2jiMLyFJohR4xhRd9, C) : en haut de
 * « Messages », ceux qui viennent de lui écrire, assis à côté de lui, leurs mots dans la bulle. On les fait défiler ; lus, ils s'en vont.
 */
import { useRef, type PointerEvent, type ReactNode } from "react";
import type { RoleMini } from "@/lib/direct/mini-clikme";
import { NUAGE, decorDe } from "@/lib/direct/mini-decors";
import { ASSISE, ASSISE_REBORD } from "@/lib/direct/mini-scene";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { Trace } from "../ecrans";
import { Initiale } from "../messagerie";
import { Decor, OmbreAssise, Vivant } from "./moi-vivant";

/** `image` : son Mini-moi assis (vide : il n'en a pas) ; `rond` : la photo d'un commerce. */
export type Assis = { id: string; nom: string; mot: string; image: string; rond?: boolean; faire: () => void };
const HAUTEUR = 136;
/** Assis sur le muret : son image, dans la lumière du décor (`places` s'en sert aussi). */
export function AssisSurLeMuret({ role, image, hauteur = HAUTEUR * 0.96 }: { /** celui dont on voit le décor */ role: RoleMini; image: string; hauteur?: number }) {
  return (
    <span className="pm-vivant" style={{ height: hauteur, filter: decorDe(role).lumiere }}>
      <Dessous role={role} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" draggable={false} style={{ height: hauteur }} />
    </span>
  );
}
/** Son ombre sur la pierre, ou le nuage de l'Ange. */
const Dessous = ({ role }: { role: RoleMini }) =>
  role === "ange" ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="pm-nuage" src={NUAGE} alt="" style={{ width: HAUTEUR * 1.36, bottom: Math.round(HAUTEUR * -0.03) }} />
  ) : (
    <OmbreAssise hauteur={HAUTEUR} />
  );

export function MuretDesAmis({ role, image, vie, dit, places, assis, inviter, changer }: { /** ⏰ ce qui l'attend, à côté de lui : chacun un `button.pm-siege` */ places?: ReactNode; /** 🎭 « Qui s’assoit ? » */ changer: () => void; role: RoleMini; image: string; vie?: ViePublique; dit: string; assis: Assis[]; inviter: () => void }) {
  const { muret, lumiere } = decorDe(role);
  const surNuage = role === "ange";
  // (ce qui pend sous l'arête : leurs jambes)
  const pend = Math.round(HAUTEUR * (1 - (surNuage ? ASSISE : ASSISE_REBORD)));
  // (à la souris, on tire le muret ; au doigt, il défile tout seul)
  const tire = useRef<{ x: number; depart: number; oui: boolean } | null>(null);
  const bouge = (e: PointerEvent<HTMLDivElement>) => {
    const t = tire.current;
    if (!t || !e.buttons) return;
    if (Math.abs(e.clientX - t.x) > 5) t.oui = true;
    if (t.oui) e.currentTarget.scrollLeft = t.depart - (e.clientX - t.x);
  };
  return (
    <section className="pm-bord decor pm-mur">
      <style href="pm-mur" precedence="default">
        {STYLES}
      </style>
      <Decor role={role} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {surNuage ? null : <img className="pm-muret" src={muret} alt="" data-rebord />}
      <h1>Messages</h1>
      <div className="pm-pousse" />
      <div
        className="pm-banc"
        role="group"
        aria-label="Ils t’ont écrit"
        style={{ marginBottom: -pend - 28 }}
        onPointerDown={(e) => {
          tire.current = e.pointerType === "mouse" ? { x: e.clientX, depart: e.currentTarget.scrollLeft, oui: false } : null;
        }}
        onPointerMove={bouge}
        onClickCapture={(e) => {
          if (tire.current?.oui) e.stopPropagation();
          tire.current = null;
        }}
        data-banc={assis.length}
      >
        <button type="button" className="pm-siege" onClick={changer} aria-label="Changer de Mini-moi" data-changer-sur-le-muret>
          {dit ? <div className="pm-bulle">{dit}</div> : null}
          <div className="pm-vivant" style={{ height: HAUTEUR, filter: lumiere }}>
            <Dessous role={role} />
            <Vivant image={image} alt="Ton Mini-moi, assis" vie={vie} parle={false} hauteur={HAUTEUR} />
          </div>
          <b>Moi</b>
        </button>
        {places}
        {assis.map((a) => (
          <button key={a.id} type="button" className="pm-siege" onClick={a.faire} data-sur-le-muret={a.id}>
            <span className="pm-bulle">
              <span>{a.mot}</span>
            </span>
            {a.image && !a.rond ? (
              <AssisSurLeMuret role={role} image={a.image} />
            ) : (
              <span style={{ marginBottom: pend + 8 }}>{a.image ? <span className="pm-rond photo" style={{ width: 62, height: 62, backgroundImage: `url(${a.image})` }} /> : <Initiale nom={a.nom} taille={62} />}</span>
            )}
            <b>{a.nom}</b>
          </button>
        ))}
        <button type="button" className="pm-siege" onClick={inviter} data-inviter-sur-le-muret>
          <span className="libre" style={{ marginBottom: pend + 10 }}>
            <Trace t="plus" taille={24} />
          </span>
          <b>Inviter</b>
        </button>
      </div>
    </section>
  );
}

const STYLES = `
.pm-c.moi .pm-mur{height:248px;min-height:0;padding-top:12px;flex:none;margin-bottom:70px}
.pm-mur h1{font-size:26px;z-index:4;margin-top:0}
.pm-banc{position:relative;z-index:3;align-self:stretch;margin-left:-16px;margin-right:-16px;padding:0 14px;display:flex;align-items:flex-end;overflow:auto hidden;overscroll-behavior-x:contain;scroll-snap-type:x proximity;scroll-padding:0 14px;scrollbar-width:none;flex:none;user-select:none;-webkit-user-select:none}
.pm-banc::-webkit-scrollbar{display:none}
.pm-siege{position:relative;flex:none;scroll-snap-align:start;min-width:122px;border:0;background:none;color:#fff;padding:6px 3px 0;font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
button.pm-siege{cursor:pointer}
.pm-siege:first-child{min-width:96px}
.pm-siege>b{height:24px;margin-top:4px;max-width:112px;font:800 15px/24px var(--pm-texte),sans-serif;text-shadow:0 1px 6px #000,0 0 2px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative;z-index:2}
.pm.pm .pm-siege .pm-bulle{position:relative;left:auto;transform:none;margin:0 0 15px;width:max-content;max-width:118px;padding:6px 10px 5px;font-size:15px;line-height:1.12;background:#ffe27a;overflow-wrap:anywhere;text-wrap:balance}
.pm-siege:first-child .pm-bulle{max-width:150px}
.pm-siege .pm-bulle>span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.pm-siege .pm-vivant{display:block}
.pm-siege .pm-vivant>img:not(.pm-nuage){position:relative;-webkit-user-drag:none}
.pm-siege .photo{display:block;background-size:cover;background-position:50%;box-shadow:0 6px 12px #0007}
.pm-siege .libre{width:54px;height:54px;border-radius:50%;border:1.5px dashed #ffffffb0;background:#1d122966;display:grid;place-items:center}
@media (min-width:900px){
.pm-c.moi.tchat.liste .pm-mur{height:auto;flex:1;margin-bottom:min(230px,26dvh)}
.pm-mur h1{display:none}
.pm-mur .pm-banc{zoom:1.45;align-self:center;max-width:100%;margin-left:0;margin-right:0;cursor:grab}
}
`;
