"use client";

/**
 * 🎭 LE THÉÂTRE DE L'ONGLET « MINI-MOI » (`docs/univers/onglet-mini-moi.md` § 3, maquette https://claude.ai/artifact/BoekYdEsPwPA8UGwsZJD2t,
 * validée par le propriétaire le 29 décembre 2026) : on invente le sien sur une scène, il se change derrière le rideau, et le rideau
 * s'ouvre sur lui. L'attente ne montre que ce qui est vrai : jamais de pourcentage.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { ViePublique } from "@/lib/direct/mini-vivant";
import { PRISES_CREATION, type CreePublic } from "@/lib/direct/mini-crees";
import { CarteEnMain } from "./attraper";
import { garderIci, lireIci } from "./ecrans";
import { AvecGeste, Vivant } from "./[jeton]/moi-vivant";

/** Son Mini-moi d'aujourd'hui : c'est lui qui monte sur scène. */
export type SurScene = { image: string; vie?: ViePublique };

const COULEURS: [RegExp, string][] = [
  [/bleu/gi, "#2b7bff"],
  [/rouge/gi, "#ff2a2a"],
  [/orange/gi, "#ff8a1c"],
  [/jaune/gi, "#ffd93b"],
  [/vert(?:e|s|es)?(?![a-zà-ÿ])/gi, "#28e07a"],
  [/violet/gi, "#9a3cff"],
  [/rose/gi, "#ff4fa8"],
  [/doré|(?<![a-zà-ÿ])or(?![a-zà-ÿ])/gi, "#ffc23b"],
  [/blanc/gi, "#ffffff"],
  [/turquoise/gi, "#22e0d5"],
];
/** 💡 Les projecteurs prennent la dernière couleur qu'il a écrite. */
export function lumiereDe(texte: string): string {
  let [ou, couleur] = [-1, "transparent"];
  for (const [motif, c] of COULEURS) for (const m of texte.matchAll(motif)) if (m.index > ou) [ou, couleur] = [m.index, c];
  return couleur;
}

/** `ferme` : le rideau, et lui devant ; `entrouvert` : on le voit derrière ; `ouvert` : il est en scène. `suit` : le projecteur suit le doigt. */
export function Theatre({ rideau = "ferme", lumiere, bulle, suit, haute, dessus, children }: { rideau?: "ferme" | "entrouvert" | "ouvert"; lumiere?: string; bulle?: string; suit?: boolean; haute?: boolean; dessus?: ReactNode; children: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null);
  const eclairer = (e: React.PointerEvent) => {
    const r = scene.current?.getBoundingClientRect();
    if (!suit || !r) return;
    scene.current?.style.setProperty("--x", `${e.clientX - r.left}px`);
    scene.current?.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={scene} className={`pm-th ${rideau}${haute ? " haute" : ""}`} style={{ "--l": lumiere ?? "transparent" } as CSSProperties} onPointerMove={eclairer} onPointerDown={eclairer} data-theatre={rideau}>
      <style>{STYLES}</style>
      <i className="fond" />
      <i className="pan g" />
      <i className="pan d" />
      <i className="bord" />
      <i className="teinte" />
      <div className="qui">{children}</div>
      <i className="noir" />
      {dessus}
      {bulle ? (
        <p className="dit" role="status">
          {bulle}
        </p>
      ) : null}
    </div>
  );
}
export const LuiSurScene = ({ moi, hauteur = 255 }: { moi: SurScene; hauteur?: number }) => (
  <span className="lui" style={{ height: hauteur }}>
    <Vivant image={moi.image} alt="Ton Mini-moi, sur scène" vie={moi.vie} parle hauteur={hauteur} />
  </span>
);

/** 🎬 On le filme : son ombre se change derrière le rideau ; dès que son costume existe, c'est vraiment lui qu'on voit. */
export function EnCoulisses({ x, moi, voir }: { x: CreePublic; moi: SurScene; voir: () => void }) {
  const [tour, setTour] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTour((n) => n + 1), 7000);
    return () => window.clearInterval(t);
  }, []);
  const pret = Boolean(x.image);
  const encore = pret && x.prise > 1;
  const mots = !pret ? ["Ne regarde pas, je me change !", "Attention à la fermeture !", "C’est par où, la manche ?"] : encore ? ["On la refait, elle sera mieux !", "Encore une fois…"] : ["Alors, ça me va ?", "Je répète, chut !", "Encore une fois…"];
  return (
    <div style={{ display: "contents" }} data-mini-tourne={x.id} data-costume={pret ? "pret" : "attend"}>
      <Theatre key={pret ? "costume" : "ombre"} rideau={pret ? "entrouvert" : "ferme"} suit haute bulle={mots[tour % mots.length]}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={pret ? "lui pose" : "ombre"} src={pret ? x.image : moi.image} alt={pret ? x.nom : ""} style={{ height: pret ? 270 : 290 }} />
      </Theatre>
      <div className="pm-th-bas" role="status">
        <h1>{!pret ? "Il enfile son costume" : encore ? `Il recommence son geste, prise ${Math.min(x.prise, PRISES_CREATION)}` : "Son costume est prêt, il répète son geste"}</h1>
        <ol>
          <li className={pret ? "fait" : "ici"}>Son costume</li>
          <li className={pret ? "ici" : ""}>Son geste</li>
          <li>En scène</li>
        </ol>
        <p className="pm-sous">Ça prend quelques minutes. Promène le projecteur avec ton doigt, ou ferme l’appli : on te prévient.</p>
        <button type="button" className="pm-btn b" onClick={voir}>
          Voir ceux des autres
        </button>
      </div>
    </div>
  );
}

const vuSurScene = (id: string) => `pm-rideau-${id}`;
/** (ouvert sous ses yeux : il reste ouvert jusqu'à ce qu'il quitte la page) */
const enCours = new Set<string>();
/** Son rideau ne s'est pas encore ouvert sur ce téléphone. */
export const jamaisVu = (id: string) => enCours.has(id) || !lireIci(vuSurScene(id));

/** 🎉 Le rideau s'ouvre sur lui, une seule fois : il fait son geste, puis il attend qu'on le touche. */
export function LeverDeRideau({ x }: { x: CreePublic }) {
  const [carte] = useState(() => (x.attrape ? new CarteEnMain() : undefined));
  const [tour, setTour] = useState(0);
  useEffect(() => {
    const t = window.setTimeout(() => {
      enCours.add(x.id);
      garderIci(vuSurScene(x.id), "1");
      setTour(1);
    }, 900);
    return () => {
      window.clearTimeout(t);
      enCours.delete(x.id);
    };
  }, [x.id]);
  return (
    <button type="button" className="pm-th-lever" onClick={() => tour && setTour((n) => n + 1)} aria-label={`${x.nom}. ${x.geste} Revoir`} data-lever={tour ? "ouvert" : "ferme"}>
      <Theatre rideau={tour ? "ouvert" : "entrouvert"} haute dessus={tour ? <span key={tour}>{Array.from({ length: 30 }, (_, k) => <i key={k} className="conf" />)}</span> : null}>
        <span className="lui" style={{ height: 240 }}>
          {tour ? (
            <AvecGeste hauteur={240} geste={{ cle: `${x.id}-${tour}`, clip: x.clip, image: x.image, miroir: false, carte, place: 340, tient: 700, fini: () => undefined }}>
              {null}
            </AvecGeste>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={x.image} alt="" style={{ height: 240 }} />
          )}
        </span>
      </Theatre>
    </button>
  );
}

const STYLES = `
.pm-th{position:relative;flex:1 0 330px;margin:0 -16px;overflow:hidden;background:#200309;touch-action:pan-y}
.pm-th.haute{flex:1 0 430px}
.pm-th>i{position:absolute;inset:0;pointer-events:none}
.pm-th .fond{background:url(/mini/mondes/toit.jpg) center 60%/cover}
.pm-th .pan{inset:0 auto 0 0;width:50.5%;overflow:hidden;transition:transform 1.3s cubic-bezier(.6,0,.2,1)}
.pm-th .pan.d{left:auto;right:0}
.pm-th .pan:before{content:"";position:absolute;bottom:0;left:99%;height:max(108%,440px);aspect-ratio:1;background:url(/mini/matin/theatre.jpg) center/100% 100%;transform:translateX(-50%)}
.pm-th .pan.d:before{left:1%}
.pm-th.entrouvert .g{transform:translateX(-46%)}.pm-th.entrouvert .d{transform:translateX(46%)}
.pm-th.ouvert .g{transform:translateX(-86%)}.pm-th.ouvert .d{transform:translateX(86%)}
.pm-th .bord{top:auto;height:17%;background:linear-gradient(#a8341f,#5b120f 32%,#22060a 34%,#160d1f);box-shadow:0 -3px 0 #e88350}
.pm-th .teinte{background:radial-gradient(circle 210px at var(--x,50%) var(--y,52%),var(--l),transparent);mix-blend-mode:screen;opacity:.55}
.pm-th .noir{background:radial-gradient(circle 190px at var(--x,50%) var(--y,52%),#0000 45%,#08010cb8)}
.pm-th.ouvert .noir{opacity:0}
.pm-th .qui{position:absolute;left:50%;bottom:4%;transform:translateX(-50%)}
.pm-th .lui{position:relative;display:block}
.pm-th .qui img{display:block;max-width:none}
.pm-th .pose{animation:pm-pop .5s cubic-bezier(.3,1.6,.5,1)}
.pm-th .ombre{filter:brightness(0) blur(2px);opacity:.8;margin-bottom:34px;transform-origin:50% 100%;animation:pm-th-ombre 3.6s ease-in-out infinite}
@keyframes pm-th-ombre{25%{transform:translateX(-12%) rotate(-4deg)}50%{transform:scaleY(1.05)}75%{transform:translateX(12%) rotate(4deg)}}
.pm-th .dit{position:absolute;left:50%;top:56px;transform:translateX(-50%);z-index:2;margin:0;width:max-content;max-width:290px;background:#fff;color:#111;border:2px solid #111;border-radius:16px;padding:7px 14px;font:400 21px/1.12 var(--pm-bd),sans-serif;letter-spacing:.4px;text-align:center;text-wrap:balance}
.pm-th .dit:after{content:"";position:absolute;left:50%;bottom:-13px;width:18px;height:13px;margin-left:-9px;background:#fff;clip-path:polygon(0 0,100% 0,50% 100%)}
.pm-th .conf{position:absolute;top:-16px;left:calc(50% - 5px);width:9px;height:15px;background:#ffe27a;opacity:0;animation:pm-th-conf 2.6s linear}
${Array.from({ length: 30 }, (_, k) => `.pm-th .conf:nth-child(${k + 1}){left:${(k * 37) % 100}%;animation-delay:${((k * 7) % 10) / 12}s;background:${["#ffe27a", "#ff2e93", "#4fd0ff", "#fff"][k % 4]}}`).join("")}
@keyframes pm-th-conf{0%{opacity:1}to{opacity:1;transform:translate(24px,620px) rotate(900deg)}}
.pm-th-lever{display:flex;flex-direction:column;flex:1 0 430px;margin:0 -16px;border:0;padding:0;background:none;color:inherit;cursor:pointer}
.pm-th-lever .pm-th{margin:0;width:100%}
.pm-th-bas{flex:none;display:flex;flex-direction:column;gap:12px;padding-top:16px}
.pm-th-bas h1{text-align:left;font-size:27px}
.pm-th-bas .pm-sous{margin:0}
.pm-th-bas textarea.pm-champ{height:122px;margin:0;padding:12px 14px;resize:none;line-height:1.35;border-radius:18px;font-size:17px}
.pm-th-bas ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.pm-th-bas li{border-radius:16px;background:#2c1b3a;padding:10px 6px;min-height:56px;display:grid;place-items:center;text-align:center;font-weight:800;font-size:15px;line-height:1.2;color:#c3aed2}
.pm-th-bas li.fait{background:#ffe27a;color:#1c1026}
.pm-th-bas li.ici{background:#c0146a;color:#fff}
.pm-th-puces{display:flex;flex-wrap:wrap;gap:8px}
.pm-th-puces button{min-height:44px;border-radius:999px;border:2px dashed #8d6aa8;background:none;color:#fff;padding:0 14px;font:800 15px var(--pm-texte),sans-serif;cursor:pointer}
.pm-th-puces .oui{border:2px solid #ffe27a;background:#ffe27a;color:#1c1026}
.pm-th-bas .ecrit{margin:0;background:#2c1b3a;border-radius:18px;padding:12px 14px;font-weight:700;font-size:17px;overflow-wrap:anywhere}
.pm-th-bas .ecrit mark{background:#c4123f;color:#fff;border-radius:6px;padding:1px 6px;text-decoration:line-through}
.pm-th-bas .proposee{margin:0;border:2px solid #ffe27a;border-radius:18px;padding:12px 14px;font-weight:800;font-size:17px;overflow-wrap:anywhere}
.pm-th-bas .proposee small{display:block;margin-top:4px;font-size:15px;font-weight:700}
.pm-th-billet{position:relative;background:#ffe27a;color:#1c1026;border-radius:18px;padding:14px 22px;display:flex;align-items:center;gap:16px}
.pm-th-billet:before,.pm-th-billet:after{content:"";position:absolute;top:50%;width:22px;height:22px;margin-top:-11px;border-radius:50%;background:#160d1f}
.pm-th-billet:before{left:-11px}.pm-th-billet:after{right:-11px}
.pm-th-billet b{flex:1;min-width:0;font:800 22px/1.1 var(--pm-titre),sans-serif;overflow-wrap:anywhere}
.pm-th-billet b small{display:block;margin-top:4px;font:700 15px/1.3 var(--pm-texte),sans-serif}
.pm-th-billet strong{text-align:center;font:800 32px/.9 var(--pm-titre),sans-serif}
.pm-th-billet strong small{display:block;font:800 14px/1.3 var(--pm-texte),sans-serif}
@media (prefers-reduced-motion:reduce){.pm-th .pan{transition:none}.pm-th .ombre,.pm-th .pose,.pm-th .conf{animation:none}}
`;
