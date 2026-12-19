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

export { STYLES_COMMENTAIRE } from "./fil-videos-styles";
