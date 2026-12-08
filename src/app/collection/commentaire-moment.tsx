"use client";

/**
 * 📺 UN MOMENT COMMENTÉ, SUR LA VIDÉO (lot R9 — `lib/direct/commentaires.ts`).
 *
 * À sa seconde, la vidéo s'arrête et sa figurine surgit au milieu, avec ce qu'elle dit : sa pancarte levée, son écrit dans
 * une bulle, ou sa voix (avec ses mots dessous quand on les a). Ses gags l'entourent ; leurs bruitages jouent (des notes et
 * du bruit, jamais une voix). Puis tout se range et la vidéo reprend. Le même écran sert d'aperçu à celui qui commente.
 *
 * (8 décembre 2026, le propriétaire : « la pancarte cache toute la vidéo, je préférerais des bulles de pensée » ; « au lieu
 * d'avoir ma réaction que j'ai déjà dans mes salons, on m'a plaqué un emoticon sur le visage ») : la pancarte est une
 * bulle de pensée, plus petite, dans le coin ; sa figurine vivante fait sa vraie tête (sa réaction, sinon celle de son
 * geste), son aura s'allume derrière elle et ce qui jaillit l'entoure — comme les grands moments des salons. Le voile sur
 * la vidéo est plus léger.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { PHRASES_COMMENTAIRE as P, pauseDuCommentaire, type CommentaireVu } from "@/lib/direct/commentaires";
import { gagDe, gesteEnTete, teteDesGags } from "@/lib/direct/gags";
import { MOMENTS } from "@/lib/direct/grands-moments";
import { jouerSon } from "@/app/essai-video/gags-toile";
import { FigurineVivanteVue } from "@/app/univers/visage/figurine-vivante";

type Vu = Pick<CommentaireVu, "prenom" | "figurine" | "sorte" | "texte" | "son" | "duree" | "gags" | "t" | "vivante" | "reaction"> & { q?: string; moi?: boolean };

/** (où se pose chaque gag autour d'elle, en % de la scène ; les autres tournent autour) */
const PLACES: Record<string, { x: number; y: number; t?: number }> = {
  lunettes: { x: 50, y: 34, t: 1.1 },
  couronne: { x: 50, y: 14, t: 1.1 },
  casquette: { x: 50, y: 16, t: 1.1 },
  nuage: { x: 50, y: 4, t: 1.4 },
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
  // (😂 sa vraie tête : sa réaction, sinon son premier geste ; sa couleur et ce qui jaillit autour)
  const moment = c.reaction ? MOMENTS[c.reaction] : null;
  const tete = moment?.tete ?? teteDesGags(c.gags);
  const geste = c.gags.map((g) => gesteEnTete(g)).find(Boolean) ?? null;
  const couleur = moment?.couleur ?? geste?.couleur ?? null;
  const eclats = moment?.parts ?? geste?.parts ?? [];
  const [hauteur, setHauteur] = useState(0);
  // (sa hauteur à l'écran, mesurée une fois posée : la figurine vivante se dessine en pixels)
  const boite = useCallback((el: HTMLSpanElement | null) => {
    if (el?.clientHeight) setHauteur(el.clientHeight);
  }, []);
  const autour = c.gags.filter((g) => !PLACES[g] && gagDe(g)?.rayon !== "sons" && !gesteEnTete(g));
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
        <span ref={boite} className={`cm-figurine${c.gags.includes("danse") ? " danse" : ""}${c.gags.includes("saute") ? " saute" : ""}${c.gags.includes("fond") ? " fond" : ""}`}>
          {couleur && <span className="cm-aura" style={{ background: `radial-gradient(closest-side, ${couleur}cc, ${couleur}44 60%, ${couleur}00)` }} aria-hidden="true" />}
          {eclats.length > 0 && (
            <span className="cm-eclats" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <i key={i} style={{ left: `${50 + Math.cos((i / 10) * Math.PI * 2) * 52}%`, top: `${38 + Math.sin((i / 10) * Math.PI * 2) * 34}%`, animationDelay: `${(i % 5) * 0.12}s` }}>
                  {eclats[i % eclats.length]}
                </i>
              ))}
            </span>
          )}
          {c.vivante && hauteur > 0 ? (
            <span className="cm-vivante">
              <FigurineVivanteVue v={c.vivante} hauteur={hauteur} e={tete} teinte={moment?.teinte} />
            </span>
          ) : c.figurine ? (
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
          <p className="cm-pensee" data-commentaire-texte>
            <span>{c.texte}</span>
            <i className="cm-rond r1" aria-hidden="true" />
            <i className="cm-rond r2" aria-hidden="true" />
            <i className="cm-rond r3" aria-hidden="true" />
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
.cm{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(10,6,4,.22);animation:cm-entre .3s ease-out both;pointer-events:auto}
.cm-scene{position:relative;width:min(94%,560px);height:80%;display:flex;align-items:flex-end;justify-content:flex-start}
.cm-figurine{position:relative;margin-left:8%;height:96%;aspect-ratio:3/5;display:flex;align-items:flex-end;justify-content:center;animation:cm-surgit .45s cubic-bezier(.3,1.6,.5,1) both}
.cm-figurine>img{height:100%;width:100%;object-fit:contain;object-position:bottom;filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}
.cm-figurine b{font-size:96px}
.cm-figurine.danse>img,.cm-figurine.danse .cm-vivante{animation:cm-danse .3s ease-in-out infinite alternate}
.cm-figurine.saute>img,.cm-figurine.saute .cm-vivante{animation:cm-saute .5s ease-in-out infinite}
.cm-figurine.fond>img,.cm-figurine.fond .cm-vivante{animation:cm-fond 2s ease-in-out both}
.cm-gag{position:absolute;transform:translate(-50%,-50%);font-style:normal;line-height:1;animation:cm-tombe .5s cubic-bezier(.3,1.5,.5,1) both}
.cm-autour{position:absolute;font-style:normal;font-size:44px;line-height:1;animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) both,cm-flotte 1.4s ease-in-out .4s infinite alternate}
.cm-pensee{position:absolute;left:40%;top:2%;max-width:52%;box-sizing:border-box;margin:0;padding:12px 18px;border-radius:50%/46%;background:#fffdf7;color:#1b0a17;border:3px solid #1b0a17;box-shadow:0 8px 20px rgba(0,0,0,.4);font:800 clamp(13px,3.6vw,21px)/1.2 "Chalkboard SE","Comic Sans MS","Marker Felt",system-ui,sans-serif;text-align:center;animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) .15s both}
.cm-pensee span{display:block;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.cm-rond{position:absolute;border-radius:50%;background:#fffdf7;border:3px solid #1b0a17;box-shadow:0 4px 10px rgba(0,0,0,.35)}
.cm-rond.r1{width:18px;height:18px;left:4%;bottom:-16px}
.cm-rond.r2{width:12px;height:12px;left:-6%;bottom:-32px}
.cm-rond.r3{width:8px;height:8px;left:-14%;bottom:-44px}
.cm-aura{position:absolute;left:-40%;right:-40%;top:-10%;bottom:-6%;animation:cm-aura 1.2s ease-in-out infinite alternate;pointer-events:none}
.cm-vivante{position:relative;display:flex;justify-content:center;align-items:flex-end;height:100%;filter:drop-shadow(0 10px 16px rgba(0,0,0,.6))}
.cm-eclats{position:absolute;inset:0;pointer-events:none}
.cm-eclats i{position:absolute;transform:translate(-50%,-50%);font-style:normal;font-size:clamp(18px,5vw,30px);line-height:1;animation:cm-pop .4s cubic-bezier(.3,1.7,.5,1) both,cm-flotte 1.2s ease-in-out .4s infinite alternate}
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
@keyframes cm-aura{from{opacity:.65;scale:.96}to{opacity:1;scale:1.04}}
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
