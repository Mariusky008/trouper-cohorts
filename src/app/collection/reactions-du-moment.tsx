"use client";

/**
 * ☀️ « QUOI DE NEUF ? » : LES RÉACTIONS DU MOMENT, EN HAUT DE DÉCOUVRIR (30 novembre 2026 ; `lib/direct/fil-videos.ts`,
 * `ReactionDuMoment` ; `docs/univers/fil-videos.md`, section 16).
 *
 * Le propriétaire : « en haut de Quoi de neuf, les extraits des réactions plutôt que les humeurs […] Il faut que l'on
 * comprenne à quelle vidéo la personne a réagi : c'est ce lien entre la vidéo, l'émotion et la personne qui rend ClikMe
 * intéressant ». Une carte : la vignette de la vidéo, sa figurine qui fait la tête de l'émotion, l'émoji, son prénom et la
 * seconde, le titre. Un toucher : la feuille rejoue le moment (la vidéo quatre secondes avant, sa figurine qui prend la
 * scène à sa seconde, quatre secondes après) ; « 🛋️ Réagis toi aussi » emmène à la vidéo, dans le fil. Ses proches
 * d'abord (un liseré doré). Les humeurs du jour sont dans « Ma maison ». (30 novembre 2026) Personne d'autre n'a réagi
 * aujourd'hui : ma dernière réaction reste là (sept jours), pour qu'il y ait quand même quelque chose.
 */
import { useState } from "react";
import { createPortal } from "react-dom";
import { FigurineVivanteVue } from "@/app/univers/visage/figurine-vivante";
import { RejouerLeMoment } from "@/app/moment/[id]/rejouer";
import { useSuspendreApercus } from "./apercu-video";
import { momentDeReaction, motDuMoment, type Moment } from "@/lib/direct/grands-moments";
import { minuteVideo } from "@/lib/direct/salons-ouverts";
import { vignetteYouTube } from "@/lib/direct/tele";
import { PHRASES_REACTIONS_DU_MOMENT as P, type ReactionDuMoment } from "@/lib/direct/fil-videos";

/** Sa figurine : vivante, avec la tête de l'émotion (`assise` : sa tête de tous les jours, en attendant sa seconde) ; sinon son image. */
function SaFigurine({ r, m, h, assise = false }: { r: ReactionDuMoment; m: Moment; h: number; assise?: boolean }) {
  if (r.vivante) return assise ? <FigurineVivanteVue v={r.vivante} hauteur={h} e={null} /> : <FigurineVivanteVue v={r.vivante} hauteur={h} e={m.tete} teinte={m.teinte} moment={m.cle} />;
  // eslint-disable-next-line @next/next/no-img-element
  if (r.figurine) return <img src={r.figurine} alt="" draggable={false} style={{ height: h, width: "auto" }} />;
  return <span style={{ fontSize: Math.round(h * 0.45) }}>{m.e}</span>;
}

/**
 * (`auFil` : la vidéo est-elle dans le fil d'aujourd'hui — ma dernière réaction peut dater d'un jour d'avant : « La revoir
 * dans le fil » seulement si elle y est)
 */
export function ReactionsDuMoment({ l, onReagir, auFil = () => true }: { l: ReactionDuMoment[]; onReagir: (video: string) => void; auFil?: (video: string) => boolean }) {
  const [ouverte, setOuverte] = useState<ReactionDuMoment | null>(null);
  if (!l.length) return null;
  // (30 novembre 2026 : personne d'autre n'a réagi aujourd'hui — ma dernière réaction reste là)
  const seulementMoi = l.every((r) => r.moi);
  return (
    <section className="rdm" data-reactions-du-moment aria-label={P.titre}>
      <div className="rdm-tete">
        <h2>{P.titre}</h2>
        <small>{seulementMoi ? P.sousMoi : P.sous}</small>
      </div>
      <div className="rdm-rang">
        {l.map((r) => {
          const m = momentDeReaction(r.cle);
          if (!m) return null;
          return (
            <button key={r.id} type="button" className={`rdm-carte${r.proche ? " proche" : ""}${r.moi ? " moi" : ""}`} data-reaction-du-moment={r.id} data-proche={r.proche ? "1" : undefined} data-la-mienne={r.moi ? "" : undefined} onClick={() => setOuverte(r)}>
              <span className="rdm-vignette">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={vignetteYouTube(r.video.id)} alt="" loading="lazy" draggable={false} />
                <span className="rdm-voile" style={{ ["--c" as string]: m.couleur } as React.CSSProperties} aria-hidden="true" />
                <span className="rdm-fig" data-tete-emotion={m.tete}>
                  <SaFigurine r={r} m={m} h={96} />
                </span>
                <b className="rdm-emoji" aria-hidden="true">
                  {m.e}
                </b>
              </span>
              <span className="rdm-qui">
                <b>{r.prenom}</b> {P.aMinute(minuteVideo(r.t))}
              </span>
              <small className="rdm-titre">{r.video.titre}</small>
            </button>
          );
        })}
      </div>
      {ouverte && (
        <FeuilleReaction
          r={ouverte}
          onFermer={() => setOuverte(null)}
          onReagir={
            ouverte.moi && !auFil(ouverte.video.id)
              ? undefined
              : () => {
                  const id = ouverte.video.id;
                  setOuverte(null);
                  onReagir(id);
                }
          }
        />
      )}
      <style>{STYLES_REACTIONS_DU_MOMENT}</style>
    </section>
  );
}

/**
 * La feuille : le moment rejoué, puis « Réagis toi aussi » (la mienne : « La revoir dans le fil », si elle y est). La vidéo
 * du fil se tait le temps de la feuille.
 */
function FeuilleReaction({ r, onFermer, onReagir }: { r: ReactionDuMoment; onFermer: () => void; onReagir?: () => void }) {
  useSuspendreApercus(true);
  const m = momentDeReaction(r.cle);
  if (!m || typeof document === "undefined") return null;
  const titre = r.moi ? P.taReaction(minuteVideo(r.t)) : P.aReagi(r.prenom, minuteVideo(r.t));
  return createPortal(
    <div className="rdm-voile-feuille" role="dialog" aria-modal="true" aria-label={titre} onClick={(e) => e.target === e.currentTarget && onFermer()} data-feuille-reaction={r.id}>
      <div className="rdm-feuille" style={{ ["--c" as string]: m.couleur } as React.CSSProperties}>
        <button type="button" className="rdm-fermer" onClick={onFermer} aria-label={P.fermer}>
          ✕
        </button>
        <h3>
          {m.e} {titre}
        </h3>
        <RejouerLeMoment
          id={r.id}
          video={r.video}
          t={r.t}
          e={m.cle}
          mot={motDuMoment(m, r.id)}
          prenom={r.prenom}
          miniature={vignetteYouTube(r.video.id)}
          assise={(h) => <SaFigurine r={r} m={m} h={h} assise />}
          figure={(h) => <SaFigurine r={r} m={m} h={h} />}
          auto
        />
        {onReagir && (
          <button type="button" className="rdm-reagir" data-reagis-aussi onClick={onReagir}>
            {r.moi ? P.revoirDansLeFil : P.reagisAussi}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}

export const STYLES_REACTIONS_DU_MOMENT = `
.rdm{padding:6px 0 14px;scroll-snap-align:none}
.rdm-tete{display:flex;align-items:baseline;gap:10px;padding:0 16px 10px;min-width:0}
.rdm-tete h2{margin:0;font-size:20px;font-weight:900;white-space:nowrap}
.rdm-tete small{min-width:0;font-size:13px;font-weight:700;color:#FFB3D9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rdm-rang{display:flex;gap:10px;overflow-x:auto;padding:0 16px 4px;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.rdm-rang::-webkit-scrollbar{display:none}
.rdm-carte{flex:none;display:flex;flex-direction:column;gap:3px;width:176px;padding:0 0 8px;border:1px solid rgba(255,255,255,.1);border-radius:16px;background:#1A0C16;color:#FBF3EA;font:inherit;text-align:left;cursor:pointer;overflow:hidden;scroll-snap-align:start;-webkit-tap-highlight-color:transparent}
.rdm-carte.proche{border-color:#F2C46B}
.rdm-carte:active{transform:scale(.97)}
.rdm-vignette{position:relative;display:block;width:100%;aspect-ratio:4/3;background:#000;overflow:hidden}
.rdm-vignette>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.rdm-voile{position:absolute;inset:0;background:linear-gradient(180deg,transparent 35%,color-mix(in srgb,var(--c) 45%,rgba(11,4,9,.85)))}
.rdm-fig{position:absolute;left:8px;bottom:0;display:block;filter:drop-shadow(0 6px 8px rgba(0,0,0,.55))}
.rdm-emoji{position:absolute;right:8px;top:8px;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(11,4,9,.7);font-size:20px;font-style:normal}
.rdm-qui{padding:6px 10px 0;font-size:13px;color:#E6CFDC;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rdm-qui b{color:#FBF3EA;font-weight:900}
.rdm-carte.proche .rdm-qui b{color:#F2C46B}
.rdm-carte.moi{border-color:rgba(255,46,154,.6)}
.rdm-titre{padding:0 10px;font-size:11.5px;color:#a88f9f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rdm-voile-feuille{position:fixed;inset:0;z-index:85;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.65)}
.rdm-feuille{position:relative;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;max-width:520px;max-height:92dvh;overflow:auto;padding:20px 16px calc(18px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;background:radial-gradient(90% 50% at 50% 30%,color-mix(in srgb,var(--c) 18%,transparent),transparent 70%),#1B0A17;color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif;text-align:center}
.rdm-feuille h3{margin:0 36px;font-size:18px;font-weight:900;line-height:1.25}
.rdm-fermer{position:absolute;right:10px;top:10px;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#FFF4E6;font:inherit;font-size:16px;cursor:pointer}
.rdm-reagir{width:100%;max-width:360px;min-height:48px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-size:16px;font-weight:900;cursor:pointer}
@media (min-width:760px){.rdm-voile-feuille{align-items:center}.rdm-feuille{border-radius:22px}}
`;
