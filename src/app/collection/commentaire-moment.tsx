"use client";

/**
 * 📺 UN MOMENT COMMENTÉ, SUR LA VIDÉO (lot R9 — `lib/direct/commentaires.ts`).
 *
 * À sa seconde, la vidéo s'arrête et sa figurine surgit au milieu, avec ce qu'elle dit : sa pancarte levée, son écrit dans
 * une bulle, ou sa voix (avec ses mots dessous quand on les a). Ses gags l'entourent ; leurs bruitages jouent (des notes et
 * du bruit, jamais une voix). Puis tout se range et la vidéo reprend. Le même écran sert d'aperçu à celui qui commente.
 */
import { useEffect, useRef, useState } from "react";
import { PHRASES_COMMENTAIRE as P, pauseDuCommentaire, type CommentaireVu } from "@/lib/direct/commentaires";
import { gagDe } from "@/lib/direct/gags";
import { jouerSon } from "@/app/essai-video/gags-toile";

type Vu = Pick<CommentaireVu, "prenom" | "figurine" | "sorte" | "texte" | "son" | "duree" | "gags" | "t"> & { q?: string; moi?: boolean };

/** (où se pose chaque gag autour d'elle, en % de la scène ; les autres tournent autour) */
const PLACES: Record<string, { x: number; y: number; t?: number }> = {
  lunettes: { x: 50, y: 34, t: 1.1 },
  couronne: { x: 50, y: 14, t: 1.1 },
  casquette: { x: 50, y: 16, t: 1.1 },
  nuage: { x: 50, y: 4, t: 1.4 },
  honte: { x: 50, y: 34, t: 1.3 },
  cachee: { x: 50, y: 34, t: 1.3 },
  flammes: { x: 50, y: 88, t: 1.2 },
};

export function CommentaireSurLaVideo({ c: donne, onFin, onSignaler, onEffacer }: { c: Vu; onFin: () => void; onSignaler?: () => void; onEffacer?: () => void }) {
  // (figé à l'arrivée : le parent le remonte, avec une `key`, pour un autre commentaire)
  const [c] = useState(donne);
  const fin = useRef(onFin);
  useEffect(() => {
    fin.current = onFin;
  }, [onFin]);
  useEffect(() => {
    const t = window.setTimeout(() => fin.current(), pauseDuCommentaire(c));
    return () => window.clearTimeout(t);
  }, [c]);
  // (🔊 les bruitages de ses gags : une fois, en arrivant)
  useEffect(() => {
    const sons = c.gags.filter((g) => gagDe(g)?.rayon === "sons" || g === "boum");
    if (!sons.length) return;
    let ac: AudioContext | null = null;
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      ac = Ctx ? new Ctx() : null;
    } catch {
      ac = null;
    }
    if (!ac) return;
    const a = ac;
    void a.resume().catch(() => undefined);
    sons.forEach((g, i) => window.setTimeout(() => jouerSon(a, a.destination, g), 300 + i * 700));
    return () => {
      window.setTimeout(() => void a.close().catch(() => undefined), 4000);
    };
  }, [c]);
  const autour = c.gags.filter((g) => !PLACES[g] && gagDe(g)?.rayon !== "sons");
  const sons = c.gags.filter((g) => gagDe(g)?.rayon === "sons");
  return (
    <div className="cm" role="status" data-commentaire={c.q ?? "apercu"} data-commentaire-sorte={c.sorte}>
      <div className="cm-scene">
        {c.gags.includes("confettis") && (
          <span className="cm-confettis" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.09}s`, background: ["#FF2E9A", "#FFC23D", "#7AA2FF", "#5be3a0", "#fff"][i % 5] }} />
            ))}
          </span>
        )}
        <span className={`cm-figurine${c.gags.includes("danse") ? " danse" : ""}${c.gags.includes("saute") ? " saute" : ""}${c.gags.includes("fond") ? " fond" : ""}`}>
          {c.figurine ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.figurine} alt="" />
          ) : (
            <b aria-hidden="true">🎭</b>
          )}
          {c.gags
            .filter((g) => PLACES[g])
            .map((g) => (
              <i key={g} className={`cm-gag cm-gag-${g}`} style={{ left: `${PLACES[g].x}%`, top: `${PLACES[g].y}%`, fontSize: `${(PLACES[g].t ?? 1) * 3.2}em` }} aria-hidden="true">
                {gagDe(g)?.e}
              </i>
            ))}
        </span>
        {autour.map((g, i) => (
          <i key={g} className="cm-autour" style={{ left: `${i % 2 ? 30 : 0}%`, top: `${12 + Math.floor(i / 2) * 30}%`, animationDelay: `${0.15 * i}s` }} aria-hidden="true">
            {gagDe(g)?.e}
          </i>
        ))}
        {c.sorte === "pancarte" && (
          <p className="cm-pancarte" data-commentaire-texte>
            {c.texte}
          </p>
        )}
        {c.sorte === "ecrit" && (
          <p className="cm-bulle" data-commentaire-texte>
            {c.texte}
          </p>
        )}
        {c.sorte === "voix" && (
          <p className="cm-bulle cm-voix" data-commentaire-texte>
            <span className="cm-onde" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            {c.texte || "🎤"}
          </p>
        )}
        {c.sorte === "voix" && c.son && <audio src={c.son} autoPlay playsInline />}
        {sons.length > 0 && <span className="cm-sons">{sons.map((g) => `${gagDe(g)?.e} ${gagDe(g)?.nom}`).join(" · ")}</span>}
      </div>
      <span className="cm-qui">
        {P.qui(c.prenom, c.t)}
        {onEffacer && (
          <button type="button" onClick={onEffacer} data-commentaire-effacer>
            {P.effacer}
          </button>
        )}
        {onSignaler && (
          <button type="button" onClick={onSignaler} data-commentaire-signaler>
            {P.signaler}
          </button>
        )}
      </span>
    </div>
  );
}

export const STYLES_COMMENTAIRE = `
.cm{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(10,6,4,.55);animation:cm-entre .3s ease-out both;pointer-events:auto}
.cm-scene{position:relative;width:min(94%,560px);height:80%;display:flex;align-items:flex-end;justify-content:flex-start}
.cm-figurine{position:relative;margin-left:8%;height:96%;aspect-ratio:3/5;display:flex;align-items:flex-end;justify-content:center;animation:cm-surgit .45s cubic-bezier(.3,1.6,.5,1) both}
.cm-figurine img{height:100%;width:100%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}
.cm-figurine b{font-size:96px}
.cm-figurine.danse img{animation:cm-danse .3s ease-in-out infinite alternate}
.cm-figurine.saute img{animation:cm-saute .5s ease-in-out infinite}
.cm-figurine.fond img{animation:cm-fond 2s ease-in-out both}
.cm-gag{position:absolute;transform:translate(-50%,-50%);font-style:normal;line-height:1;animation:cm-tombe .5s cubic-bezier(.3,1.5,.5,1) both}
.cm-autour{position:absolute;font-style:normal;font-size:44px;line-height:1;animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) both,cm-flotte 1.4s ease-in-out .4s infinite alternate}
.cm-pancarte{position:absolute;right:1%;top:6%;transform:rotate(-3deg);width:56%;box-sizing:border-box;margin:0;padding:10px 12px;border-radius:10px;background:#fff8ec;color:#1b0a17;border:4px solid #6a4430;font:900 clamp(15px,4.4vw,26px)/1.1 "Arial Black",Impact,system-ui,sans-serif;text-align:center;animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) .15s both}
.cm-bulle{position:absolute;right:1%;top:6%;width:56%;box-sizing:border-box;margin:0;padding:12px 14px;border-radius:18px 18px 18px 4px;background:#FFF4E6;color:#120c09;font-size:clamp(13px,3.8vw,19px);font-weight:800;line-height:1.3;box-shadow:0 10px 26px rgba(0,0,0,.45);animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) .15s both}
.cm-voix{display:flex;gap:10px;align-items:center}
.cm-onde{display:inline-flex;gap:3px;align-items:center;flex:none}
.cm-onde i{width:4px;height:16px;border-radius:2px;background:#FF2E9A;animation:cm-onde .5s ease-in-out infinite alternate}
.cm-onde i:nth-child(2){animation-delay:.12s}.cm-onde i:nth-child(3){animation-delay:.24s}.cm-onde i:nth-child(4){animation-delay:.36s}
.cm-sons{position:absolute;right:1%;bottom:4px;white-space:nowrap;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:12px;font-weight:800}
.cm-qui{display:flex;gap:8px;align-items:center;margin-top:10px;padding:4px 12px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:12.5px;font-weight:800}
.cm-qui button{border:0;background:none;color:#FFC23D;font:inherit;font-size:12px;cursor:pointer;padding:4px}
.cm-confettis{position:absolute;inset:-10% 0 0;overflow:hidden;pointer-events:none}
.cm-confettis i{position:absolute;top:-20px;width:8px;height:14px;border-radius:2px;animation:cm-confetti 1.8s ease-in forwards}
@keyframes cm-entre{from{opacity:0}to{opacity:1}}
@keyframes cm-surgit{from{transform:scale(.3) translateY(30%);opacity:0}to{transform:none;opacity:1}}
@keyframes cm-pop{from{scale:.3;opacity:0}to{scale:1;opacity:1}}
@keyframes cm-tombe{from{transform:translate(-50%,-400%)}to{transform:translate(-50%,-50%)}}
@keyframes cm-flotte{to{translate:0 -10px}}
@keyframes cm-danse{from{transform:rotate(-8deg) translateX(-6px)}to{transform:rotate(8deg) translate(6px,-10px)}}
@keyframes cm-saute{50%{transform:translateY(-22%)}}
@keyframes cm-fond{50%{transform:scaleY(.6) scaleX(1.2);transform-origin:bottom}}
@keyframes cm-onde{from{height:6px}to{height:20px}}
@keyframes cm-confetti{to{transform:translateY(120vh) rotate(540deg)}}
@media (prefers-reduced-motion:reduce){.cm,.cm *{animation:none!important}}
`;
