"use client";

/**
 * 🎭 COMME QUI, ET OÙ (`docs/univers/album.md` § 34, maquette https://claude.ai/artifact/NE2dyo2yV9nn7VPtNTemBK) : avant
 * d'écrire à un ami, il choisit lequel de ses Mini-moi y va, et le décor où il est assis. L'image de WhatsApp et la page de
 * son ami les montrent. Tout est déjà fait : rien ne se génère.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { roleMini, type RoleMini } from "@/lib/direct/mini-clikme";
import { FONDS_LETTRE, fondDuMonde, fondDuRole, type CleFond } from "@/lib/direct/mini-monde";
import { garderIci, lireIci } from "../ecrans";
import type { Lui } from "./amis";

type Quoi = "mini" | "decor";
type Choix = { /** vide : celui de son profil */ role?: RoleMini; /** vide : le décor de ce Mini-moi */ fond?: CleFond };

const cleDecor = (jeton: string) => `clikme-decor-${jeton.slice(0, 16)}`;

/** Il part avec le Mini-moi de son profil, et le dernier décor choisi sur ce téléphone. */
export function useComme({ jeton, depart, minis }: { jeton: string; depart: Lui; minis: Lui[] }) {
  const [choix, setChoix] = useState<Choix>(() => ({ fond: FONDS_LETTRE.find((f) => f.cle === lireIci(cleDecor(jeton)))?.cle }));
  const [ouvert, setOuvert] = useState<Quoi | "">("");
  const moi = minis.find((m) => m.role === choix.role) ?? depart;
  const fond = choix.fond ?? fondDuRole(moi.role);
  const choisir = (x: Choix) => {
    setChoix({ ...choix, ...x });
    if (x.fond) garderIci(cleDecor(jeton), x.fond);
  };
  const la = FONDS_LETTRE.findIndex((f) => f.cle === fond);
  return {
    moi,
    fond,
    /** la couleur derrière, quand le décor n'est plus celui de ce Mini-moi */
    sol: fond === fondDuRole(moi.role) ? undefined : fondDuMonde(fond)?.sol,
    ouvert,
    ouvrir: (q: Quoi) => setOuvert(ouvert === q ? "" : q),
    choisir,
    voisin: (pas: 1 | -1) => choisir({ fond: FONDS_LETTRE[(la + pas + FONDS_LETTRE.length) % FONDS_LETTRE.length].cle }),
  };
}
type Comme = ReturnType<typeof useComme>;

/** Glisser sur la scène : le décor d'à côté. */
export function Glisser({ vers }: { vers: Comme["voisin"] }) {
  const debut = useRef<number | null>(null);
  return (
    <div
      className="pm-glisser"
      onPointerDown={(e) => {
        debut.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={(e) => {
        const d = debut.current === null ? 0 : e.clientX - debut.current;
        debut.current = null;
        if (Math.abs(d) >= 40) vers(d < 0 ? 1 : -1);
      }}
      onPointerCancel={() => (debut.current = null)}
      data-glisser
    />
  );
}

const Fleche = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);
const Vue = ({ mini, fond }: { mini?: Lui; fond?: CleFond }) => (
  <i style={fond ? { backgroundImage: `url(/mini/mondes/${fond}-petit.webp)` } : undefined}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {mini ? <img src={mini.image} alt="" /> : null}
  </i>
);

/** Deux petits boutons, et ce que chacun ouvre. (Un seul Mini-moi : seul le décor se choisit.) */
export function ChoisirLaScene({ moi, fond, minis, ouvert, ouvrir, choisir }: Pick<Comme, "moi" | "fond" | "ouvert" | "ouvrir" | "choisir"> & { minis: Lui[] }) {
  const bande = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    // (seulement la bande, jamais la page)
    const b = bande.current;
    const x = b?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (b && x) b.scrollLeft = x.offsetLeft - (b.clientWidth - x.offsetWidth) / 2;
  }, [ouvert]);
  const nomDuFond = FONDS_LETTRE.find((f) => f.cle === fond)!.nom;
  const bouton = (q: Quoi, titre: string, nom: string, vue: ReactNode) => (
    <button type="button" className="pm-verre" aria-expanded={ouvert === q} aria-label={`${titre} : ${nom}`} onClick={() => ouvrir(q)} data-ouvrir-choix={q}>
      {vue}
      <span>{nom}</span>
      <Fleche />
    </button>
  );
  const une = (cle: string, nom: string, pris: boolean, faire: () => void, vue: ReactNode) => (
    <button key={cle} type="button" aria-pressed={pris} onClick={faire} data-prendre={cle}>
      {vue}
      {nom}
    </button>
  );
  return (
    <>
      <style>{STYLES}</style>
      <div className="pm-comme">
        {minis.length > 1 ? bouton("mini", "Ton Mini-moi", roleMini(moi.role).nom, <Vue mini={moi} />) : null}
        {bouton("decor", "Ton décor", nomDuFond, <Vue fond={fond} />)}
      </div>
      {ouvert ? (
        <div className="pm-bande" ref={bande} role="group" aria-label={ouvert === "mini" ? "Lequel de tes Mini-moi" : "Où il est assis"}>
          {ouvert === "mini"
            ? minis.map((m) => une(m.role, roleMini(m.role).nom, m.role === moi.role, () => choisir({ role: m.role }), <Vue mini={m} />))
            : FONDS_LETTRE.map((f) => une(f.cle, f.nom, f.cle === fond, () => choisir({ fond: f.cle }), <Vue fond={f.cle} />))}
        </div>
      ) : null}
    </>
  );
}

const STYLES = `
.pm-glisser{position:absolute;inset:0;z-index:3;touch-action:pan-y;cursor:grab}
.pm-comme{display:flex;justify-content:center;gap:8px;min-width:0}
.pm-comme button{display:flex;align-items:center;gap:9px;min-width:0;height:44px;padding:0 14px 0 5px;border-radius:22px;font:700 15px var(--pm-texte),sans-serif;color:#fff;cursor:pointer;background:#1d1229a6;transition:background .2s,color .2s}
.pm-comme button[aria-expanded=true]{background:#ffffffeb;color:#1c1026}
.pm-comme span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-comme svg{flex:none;opacity:.8;transition:transform .2s}.pm-comme [aria-expanded=true] svg{transform:rotate(180deg)}
.pm-comme i,.pm-bande i{display:block;flex:none;overflow:hidden;background:#ffffff1f center/cover}
.pm-comme i{width:34px;height:34px;border-radius:50%}
.pm-comme i img,.pm-bande i img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 0}
.pm-bande{position:relative;display:flex;gap:9px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;margin:0 -16px;padding:3px 16px}
.pm-bande::-webkit-scrollbar{display:none}.pm-bande:before,.pm-bande:after{content:"";margin:auto}
.pm-bande button{flex:none;width:74px;border:0;padding:0;background:none;cursor:pointer;color:#fff;font:700 13px/1.15 var(--pm-texte),sans-serif;text-align:center;text-shadow:0 1px 6px #1d1229}
.pm-bande i{height:72px;border-radius:18px;margin-bottom:6px;box-shadow:0 0 0 1px #ffffff30;transition:box-shadow .15s}
.pm-bande [aria-pressed=true] i{box-shadow:0 0 0 2.5px #ffe27a}
@media(max-height:700px){.pm-bande i{height:58px}}
/* (à la souris : une fine barre pour aller jusqu'au bout) */
@media(hover:hover) and (pointer:fine){.pm-bande{scrollbar-width:thin;scrollbar-color:#ffffff70 #0000}}
/* (sur un ordinateur : la bande ouverte prend sa place sous ses pieds, pas celle du gros bouton) */
@media(min-width:900px){.pm .pm-c.tchat.message:has(.pm-bande) .pm-bord{margin-bottom:min(160px,18dvh)}}
@media(min-width:900px) and (max-height:860px){.pm-bande i{height:58px}}
@media(min-width:900px) and (max-height:780px){.pm .pm-c.tchat.message .pm-bord,.pm .pm-c.tchat.message:has(.pm-bande) .pm-bord{min-height:0;margin-bottom:104px}.pm .pm-c.tchat.message .pm-pose{zoom:1}}
@media(min-width:900px) and (max-height:690px){.pm .pm-c.tchat.message .pm-pose{zoom:.72}.pm .pm-c.tchat.message .pm-bord,.pm .pm-c.tchat.message:has(.pm-bande) .pm-bord{margin-bottom:84px}.pm .pm-c.tchat.message .pm-message{gap:9px;padding-bottom:14px}}
/* (un très petit écran : le titre prend la place du logo, le gros bouton reste visible) */
@media(max-width:899px) and (max-height:640px){.pm .pm-c.message .pm-haut img{display:none}.pm .pm-c.message .pm-bord{min-height:205px;padding-top:12px}.pm .pm-c.message .pm-message{gap:9px;padding-bottom:12px}.pm-bande i{height:48px}}
`;
