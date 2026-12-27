"use client";

/** 🌷 LES ATTENTIONS DANS LA CONVERSATION (`docs/univers/album.md` § 36) : la carte, la réponse, le choix ; le plein écran est dans `jouer.tsx`. */
import dynamic from "next/dynamic";
import { useCallback, useState, type ReactNode } from "react";
import { ATTENTIONS, attentionDe, pourTousLesAges, quandEnMots, reponseEnMots, type AttentionPublique, type CleAttention, type Envie } from "@/lib/direct/mini-attentions";
import { costume, type FilPublic, type MessagePublic } from "@/lib/direct/mini-clikme";
import type { MotLettre } from "@/lib/direct/mini-lettres";
import type { CleFond } from "@/lib/direct/mini-monde";
import { leSon } from "../film";
import type { AJouer } from "./jouer";

// (les dix scènes ne se téléchargent qu'à la première qu'on ouvre)
const Jouer = dynamic(() => import("./jouer"), { ssr: false, loading: () => <div className="pm-dessus" /> });
type UneAttention = Extract<MessagePublic, { quoi: "attention" }>;
/** 💌 Avec un ami sans compte (§ 36) : la même carte, la même réponse. Rien : ce mot n'en est pas une. */
export const ligneDeLettre = (m: MotLettre, prenom: string, carte: (x: UneAttention) => ReactNode): ReactNode => {
  const { id, moi, le } = m;
  return m.attention ? carte({ id, moi, le, quoi: "attention", ...m.attention }) : m.reponse ? <LigneReponse m={{ id, moi, le, quoi: "reponse", ...m.reponse }} prenom={prenom} /> : null;
};
const vignette = (cle: CleAttention) => `/mini/attentions/petites/${cle}.webp`;

const maj = (t: string) => t.slice(0, 1).toUpperCase() + t.slice(1);
/** Où elle en est, sous son nom. */
function suite(m: UneAttention, prenom: string): string {
  const a = attentionDe(m.attention)!;
  if (m.ferme) return m.ferme === "age" ? "Dis ton âge pour l’ouvrir" : "On ne peut pas l’ouvrir ici.";
  if (m.quand) return quandEnMots(m.quand, prenom);
  if (!m.moi) return m.vecue ? "À revivre" : "Touche pour l’ouvrir";
  if (!m.vecue) return "Pas encore ouverte";
  return `${prenom} ${a.invite ? (m.oui ? "a dit oui" : "ne peut pas cette fois") : a.fait}`;
}
function Carte({ m, prenom, ouvrir, annuler }: { m: UneAttention; prenom: string; ouvrir?: () => void; annuler: () => void }) {
  const a = attentionDe(m.attention)!;
  const dedans = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={vignette(m.attention)} alt="" />
      <span>
        <b>{m.moi ? a.moi : `${maj(prenom)} ${a.lui}`}</b>
        <small>{suite(m, prenom)}</small>
      </span>
    </>
  );
  const classe = `pm-att-carte${m.moi ? " moi" : ""}${!m.moi && !m.vecue && !m.ferme ? " neuve" : ""}`;
  const attributs = { "data-carte-attention": m.attention, "data-vecue": m.vecue, "data-quand-carte": m.quand };
  return ouvrir ? (
    <button type="button" className={classe} onClick={ouvrir} {...attributs}>
      {dedans}
    </button>
  ) : (
    <div className={classe} {...attributs}>
      {dedans}
      {m.quand ? (
        <button type="button" className="pm-lien" onClick={annuler} data-annuler-attention>
          Annuler
        </button>
      ) : null}
    </div>
  );
}
/** « Léa a dit oui pour le café · 15 h ? » */
export const LigneReponse = ({ m, prenom }: { m: Extract<MessagePublic, { quoi: "reponse" }>; prenom: string }) => (
  <p className="pm-ligne-ciel" data-reponse={m.oui ? "oui" : "non"}>
    {m.moi ? "" : `${prenom} `}
    {reponseEnMots(m.moi, m.oui, m.attention)}
    {m.mot ? ` · ${m.mot}` : ""}
  </p>
);

/** 🌷 Le choix, dans « Votre ciel » : une envie, puis un moment à préparer. */
export function ChoisirAttention({ envie, permis, preparer }: { envie: Envie; permis: FilPublic["fichiers"]; preparer: (cle: CleAttention) => void }) {
  const la = ATTENTIONS.filter((a) => a.envie === envie);
  if (permis === "non" && !pourTousLesAges(la[0].cle)) return <p className="pm-film-dit">Entre un adulte et un mineur, c’est seulement pour faire plaisir.</p>;
  return (
    <div className="rangee attentions" key={envie}>
      {la.map((a) => (
        <button key={a.cle} type="button" onClick={() => preparer(a.cle)} data-preparer={a.cle}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={vignette(a.cle)} alt="" />
          {a.nom}
        </button>
      ))}
    </div>
  );
}

/** Tout ce qu'il faut à la conversation : la carte d'une attention, et ce qui s'ouvre par-dessus. */
export function useAttentions(o: {
  /** (avec un ami sans compte : seulement ce qu'ils ont le droit de s'envoyer) */
  fil: Pick<FilPublic, "fichiers" | "pluie"> | null;
  prenom: string;
  /** son Mini-moi ici, et celui de l'autre (vide : il n'en a pas, ou n'en montre pas) */
  moi: string;
  lui: string;
  /** là où ils sont assis, en haut de leur conversation */
  ici: CleFond;
  demanderAge?: () => void;
  envoyer: NonNullable<AJouer["envoyer"]>;
  vivre: (message: string, oui: boolean) => Promise<boolean>;
  annuler: (message: string) => void;
}) {
  const [ouverte, setOuverte] = useState<{ cle: CleAttention; m?: UneAttention } | null>(null);
  const fermer = useCallback(() => setOuverte(null), []);
  const ouvrir = (cle: CleAttention, m?: UneAttention) => {
    leSon();
    setOuverte({ cle, m });
  };
  const m = ouverte?.m;
  const [moi, lui] = [o.moi || costume("normal"), o.lui || costume("normal")];
  // (à gauche, celui qui la reçoit : quand il revoit la sienne, il la voit comme l'autre l'a vue)
  const inverse = Boolean(m?.moi);
  const marche = (x: AttentionPublique): AJouer["marche"] => x.marche && [x.marche[1], x.marche[0]];
  return {
    dessus: ouverte ? (
      <Jouer
        key={m?.id ?? ouverte.cle}
        cle={ouverte.cle}
        prenom={o.prenom}
        tete={o.lui}
        ici={o.ici}
        images={inverse ? { g: lui, d: moi } : { g: moi, d: lui }}
        ombre={!o.lui ? (inverse ? "g" : "d") : !o.moi ? (inverse ? "d" : "g") : undefined}
        fermer={fermer}
        {...(m ? { mot: m.mot, trait: m.trait, voix: m.voix, marche: marche(m), vivre: m.moi || m.vecue ? undefined : (oui: boolean) => o.vivre(m.id, oui) } : { envoyer: o.envoyer, pluie: o.fil?.pluie })}
      />
    ) : null,
    carte: (x: UneAttention) => <Carte m={x} prenom={o.prenom} ouvrir={x.quand || x.ferme === "non" ? undefined : x.ferme === "age" ? o.demanderAge : () => ouvrir(x.attention, x)} annuler={() => o.annuler(x.id)} />,
    /** (il faut parfois dire son âge d'abord) */
    preparer: (cle: CleAttention) => (o.fil?.fichiers === "age" && !pourTousLesAges(cle) ? o.demanderAge?.() : ouvrir(cle)),
  };
}

export const STYLES_ATTENTIONS = `
.pm-att{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.pm-att .scene{position:absolute;inset:0;overflow:hidden;isolation:isolate}
.pm-att .scene [hidden]{display:none}
.pm-att .scene img{position:absolute;max-width:none;pointer-events:none}
.pm-att .scene :is([data-a=voile],[data-a=voile2],[data-a=gl],[data-a=fx],[data-a=touche],[data-a=chaud]){position:absolute;inset:0;width:100%;height:100%}
.pm-att [data-a=gl]{z-index:1;pointer-events:none}.pm-att [data-a=gl].devant{z-index:5}
.pm-att [data-a=siege]{z-index:2}.pm-att .mini{z-index:3}
.pm-att [data-a=chaud]{z-index:4;clip-path:circle(0px at 50% 40%);background:#5a2743}
.pm-att [data-a=fx]{z-index:6;pointer-events:none}
.pm-att [data-a=touche]{z-index:7;touch-action:none;cursor:pointer;outline:0}
.pm-att [data-a=touche]:focus-visible{box-shadow:inset 0 0 0 3px #ffc46b}
.pm-att .dit{position:absolute;z-index:8;margin:0;width:max-content;max-width:62%;padding:9px 15px;border-radius:20px;background:#fff;color:#1d1410;font:800 16px/1.25 var(--pm-texte),sans-serif;text-wrap:balance;transform:translate(-50%,8px) scale(.7);opacity:0;transition:.3s cubic-bezier(.2,1.5,.4,1);pointer-events:none}
.pm-att .dit.la{opacity:1;transform:translate(-50%,0)}
.pm-att{animation:pm-att-la .45s ease both}
@keyframes pm-att-la{from{opacity:0}}
.pm-att>.pm-fermer{z-index:9}
.pm-att .qui{position:absolute;z-index:9;inset:0 0 auto;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 72px 34px 14px;background:linear-gradient(#160d1fb0,#160d1f00);color:#fff;font:800 18px var(--pm-texte),sans-serif;pointer-events:none}
.pm-att .commandes{position:absolute;z-index:9;inset:auto 0 0;padding:46px 16px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#000a 45%);pointer-events:none;color:#fff}
.pm-att .commandes>form,.pm-att .actes{pointer-events:auto}
.pm-att .commandes>*{max-width:520px;margin-inline:auto}
.pm-att .aide{margin-block:0;min-height:42px;display:flex;align-items:flex-end;justify-content:center;text-align:center;text-wrap:balance;font:700 16px/1.3 var(--pm-texte),sans-serif;text-shadow:0 1px 6px #000}
.pm-att form{position:relative}
.pm-att .pm-champ{width:100%;margin:10px 0 0;height:48px}
.pm-att .actes{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;min-height:44px}
.pm-att .quand{position:absolute;inset:auto 0 calc(100% - 4px);border-radius:24px;padding:8px;display:grid;background:#22160ef5}
.pm-att .quand button{min-height:48px;padding:0 16px;border:0;border-radius:18px;background:none;color:#fff;text-align:left;cursor:pointer;font:700 16px var(--pm-texte),sans-serif}
.pm-att .quand [aria-pressed=true]{background:#fff;color:#1d1410}
.pm-att-carte{align-self:flex-start;display:flex;align-items:center;gap:12px;width:min(300px,86%);padding:7px 14px 7px 7px;border:0;border-radius:22px;background:#160d1f80;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:#fff;text-align:left;font:700 15px/1.25 var(--pm-texte),sans-serif}
button.pm-att-carte{cursor:pointer}
.pm-att-carte.moi{align-self:flex-end}
.pm-att-carte.neuve{box-shadow:0 0 0 2px #ffffffc0}
.pm-att-carte img{flex:none;width:58px;height:72px;border-radius:16px;object-fit:cover}
.pm-att-carte span{flex:1;min-width:0}
.pm-att-carte b{display:block;font-weight:800;text-wrap:pretty}
.pm-att-carte small{display:block;margin-top:3px;font-size:13px;color:#ffffffc8}
.pm-att-carte .pm-lien{flex:none;margin:0;min-height:44px}
.pm-choisir .envies{display:flex;gap:6px;overflow-x:auto;padding:0 12px;scrollbar-width:none}
.pm-choisir .envies button{flex:none;min-height:44px;padding:0 13px;border:0;border-radius:22px;background:#ffffff1a;color:#fff;cursor:pointer;font:700 14px var(--pm-texte),sans-serif}
.pm-choisir .envies [aria-pressed=true]{background:#fff;color:#1d1410}
.pm-choisir .rangee.attentions{gap:10px}
.pm-choisir .rangee.attentions button{width:92px}
.pm-choisir .rangee.attentions img{width:92px;height:116px;border-radius:18px;object-fit:cover;background:#ffffff1f}
@media (prefers-reduced-motion:reduce){.pm-att{animation:none}.pm-att .dit{transition:none}}
`;
