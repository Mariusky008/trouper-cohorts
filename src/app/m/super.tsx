"use client";

/**
 * 🌟 LE SUPER MINI-MOI, DANS LA CONVERSATION (`docs/univers/super-mini-moi.md`) : toucher un message propose ses pouvoirs, à côté de
 * « Garder ». Ici : quand le jeu se lance (`super-jeu.ts`, chargé seulement ce jour-là), et ses styles.
 */
import { useEffect, useRef, useState } from "react";
import { POUVOIRS, pouvoirDe, pouvoirsSur, seTouche, type Pouvoir, type PouvoirsPublics } from "@/lib/direct/mini-super";
import type { useGestes } from "./gestes";

/** Un pouvoir du Super, ou ✋ un Mini-moi inventé qui l'attrape (`attrape:<id>`). */
export type Acte = Pouvoir | `attrape:${string}`;

/** Ce que `Gardable` montre sous un message. `recoller` : il était cassé, il se recolle. */
export type SurUnMessage = { actes: { cle: Acte; nom: string }[]; /** pas encore */ mot?: string; /** quelqu'un l'a soulevé */ or: boolean; recoller: (message: HTMLElement) => boolean };

const recoller = (message: HTMLElement) => {
  const ecran = message.closest<HTMLElement>(".pm-c");
  if (!message.classList.contains("brise") || !ecran) return false;
  void import("./super-jeu").then((j) => j.recollerMessage(ecran, message));
  return true;
};
/** `pouvoirs` : ceux de son Super Mini-moi, s'il est sur la scène. `attrapeurs` : ses Mini-moi dont le geste attrape un message. */
export function surUnMessage(m: { moi: boolean; texte: string }, or: boolean, pouvoirs: PouvoirsPublics | null, attrapeurs: { id: string; nom: string }[] = []): SurUnMessage {
  const la = pouvoirs ? pouvoirsSur(m.moi, m.texte) : [];
  const prets = la.filter((p) => pouvoirs?.prets.includes(p));
  return {
    actes: [...prets.map((cle) => ({ cle, nom: POUVOIRS.find((p) => p.cle === cle)!.nom })), ...(seTouche(m.texte) ? attrapeurs.slice(0, 2) : []).map((x) => ({ cle: `attrape:${x.id}` as const, nom: attrapeurs.length > 1 ? x.nom : "L’attraper" }))],
    mot: pouvoirs?.entraine && prets.length < la.length ? (prets.length ? "Il en apprend d’autres…" : "Ses pouvoirs arrivent…") : undefined,
    or,
    recoller,
  };
}

/** Le pouvoir à jouer, s'il y en a un, se joue par-dessus la conversation ; `fini` : au suivant. Rend `charge` le temps qu'il arrive. */
export function usePouvoir({ joue, tour, fini }: Pick<ReturnType<typeof useGestes>, "joue" | "tour" | "fini">) {
  const pouvoir = joue?.pouvoir ? pouvoirDe(joue.geste) : null;
  const cle = pouvoir && joue ? `${joue.id}-${tour}` : "";
  const [parti, setParti] = useState("");
  const suite = useRef({ joue, fini });
  useEffect(() => {
    suite.current = { joue, fini };
  });
  useEffect(() => {
    if (!cle || !pouvoir) return;
    const arret = new AbortController();
    const jouer = async () => {
      const { jouerPouvoir } = await import("./super-jeu");
      const { joue } = suite.current;
      const ecran = document.querySelector<HTMLElement>("[data-conversation]")?.closest<HTMLElement>(".pm-c");
      const message = ecran?.querySelector<HTMLElement>(`[data-message-garde="${CSS.escape(joue?.sur ?? "")}"]`);
      const [lui, voisin] = [ecran?.querySelector<HTMLElement>(".pm-duo .lui [data-corps]"), ecran?.querySelector<HTMLElement>('.pm-voisin[data-voisin="la"]')];
      const corps = joue?.moi ? lui : voisin;
      const image = corps?.querySelector("img");
      if (arret.signal.aborted || !joue?.pouvoir || !ecran || !message || !corps || !image) return;
      await image.decode().catch(() => undefined);
      await jouerPouvoir(pouvoir, { ecran, message, corps, image, autre: (joue.moi ? voisin : lui) ?? null, clips: joue.pouvoir, arret: arret.signal, part: () => setParti(cle) });
    };
    // (au tour d'après : ses deux Mini-moi sont dessinés, à leur place)
    const t = window.setTimeout(() => void jouer().catch((e) => console.warn("[super]", String(e))).then(() => !arret.signal.aborted && suite.current.fini()), 60);
    return () => {
      window.clearTimeout(t);
      arret.abort();
    };
  }, [cle, pouvoir]);
  return { joue: pouvoir ? joue : null, charge: Boolean(cle) && parti !== cle };
}

export const StylesDuSuper = () => (
  <style href="pm-super" precedence="default">
    {STYLES}
  </style>
);
const STYLES = `
.pm-super{position:absolute;left:0;top:0;width:100%;height:100%;z-index:16;pointer-events:none;overflow:hidden}
.pm-super.derriere{z-index:3}
.pm-super.haut{z-index:17;color:#1c1026}
.pm-super.eclats{z-index:18}
.pm-super.videos{width:1px;height:1px;opacity:0}
.pm-super.videos video{position:absolute;width:1px;height:1px}
[data-message-garde]{position:relative;scroll-margin:36px 0}
.pm-regarde .pm-defile>*{transition:filter .3s}
.pm-regarde .pm-defile :is([data-message-garde]:not(.vise),.pm-jour,.pm-carte,.pm-sous,.pm-reaction,.pm-piece){filter:brightness(.55)}
.pm-regarde .pm-bas{opacity:.35;transition:opacity .3s}
p.pm-mot.brise,p.pm-mot.parti{background:#0000;color:#0000;box-shadow:inset 0 0 0 1.500px #ffffff59}
.pm-mot.brise:after{content:"Recoller";position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:15px;text-shadow:0 1px 5px #1d1229}
.pm-mot.or{box-shadow:0 0 0 2px #ffcf56,0 0 22px #ffb52e8c}
.pm-mot.porte{position:absolute;left:0;top:0;max-width:none;transform-origin:50% 100%;filter:drop-shadow(0 8px 14px #0007)}
.pm-mot.attrape{position:absolute;left:0;top:0;max-width:none;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;filter:drop-shadow(0 6px 10px #0006)}
.pm-mot.attrape~canvas{position:absolute;left:0;top:0;max-width:none;opacity:0;transform-origin:0 0}
.pm-fissure{position:absolute;overflow:hidden}
.pm-fissure path{fill:none;stroke:#1c1026;stroke-width:1.100}
.pm-tomate{position:absolute;left:0;top:0;width:48px;height:48px;max-width:none;filter:drop-shadow(0 6px 8px #0006)}
.pm-splatch-super{position:absolute;transform:translate(-50%,-100%) rotate(-6deg);font:400 44px/1 var(--pm-bd),sans-serif;color:#fff;-webkit-text-stroke:6px #b3121f;paint-order:stroke;white-space:nowrap;animation:pm-splatch-super .9s ease-out both}
@keyframes pm-splatch-super{0%{scale:.3;opacity:0}14%{scale:1.200;opacity:1}24%,70%{scale:1;opacity:1}to{scale:1;opacity:0}}
.pm-mime{position:absolute;width:max-content;max-width:min(320px,calc(100% - 20px));background:#ffe27a;color:#111;border:2.500px solid #111;border-radius:20px;padding:9px 16px 8px;font:900 23px/1.150 var(--pm-texte),sans-serif;text-align:center;animation:pm-verre .25s cubic-bezier(.3,1.600,.5,1)}
.pm-mime:after{content:"";position:absolute;left:var(--pointe,50%);top:calc(100% - 6px);width:14px;height:14px;margin-left:-8px;background:#ffe27a;border:solid #111;border-width:0 2.500px 2.500px 0;transform:rotate(45deg)}
.pm-mime p{margin:0;text-wrap:balance}
.pm-mime span{display:inline-block;white-space:nowrap}
.pm-mime i{display:inline-block;font-style:normal;opacity:0}
.pm-mime i.la{opacity:1;animation:pm-gna .36s infinite alternate ease-in-out}
@keyframes pm-gna{from{transform:rotate(-9deg) translateY(-2px)}to{transform:rotate(9deg) translateY(2px)}}
.pm-pouvoirs{align-self:flex-start;display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;margin-top:-2px}
.pm-pouvoirs.moi{align-self:flex-end;justify-content:flex-end}
.pm-avec>.pm-pouvoirs{margin-top:18px;width:max-content;max-width:calc(100vw - 32px)}
.pm-pouvoirs .pm-le-garder{margin:0;align-self:auto}
.pm-le-garder.or{border:1.500px solid #ffcf56;background:linear-gradient(180deg,#33260f,#140e06);color:#ffe9b0}
.pm-pouvoirs small{color:#fff;font:700 14px var(--pm-texte),sans-serif;padding:0 8px;text-shadow:0 1px 6px #1d1229,0 0 3px #1d1229}
`;
