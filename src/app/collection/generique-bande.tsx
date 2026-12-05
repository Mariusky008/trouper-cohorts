"use client";

/**
 * 🎬 LE GÉNÉRIQUE DE LA BANDE, À L'ÉCRAN (lot L6 ; `src/lib/direct/generique-bande.ts` ; maquette validée par le
 * propriétaire le 5 décembre 2026, https://claude.ai/artifact/8rKNkCj6y3HuLZPBF3Prob ; les styles du générique de la
 * bienvenue).
 *
 * En plein écran, par-dessus le salon : chacun surgit sur son fond, l'étiquette au-dessus, le prénom en grand (« TOI » en
 * dernier) ; puis « LA BANDE », les têtes qui sautent, la passion commune. Sans musique ; « Passer » à tout moment.
 * Et la feuille « 🏷️ Ton étiquette pour le générique » (la liste du lot L5).
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { POLICE_BULLE } from "@/app/univers/salons/grand-moment";
import { ETIQUETTES_BANDE } from "@/lib/direct/bande";
import { GENERIQUE, PHRASES_GENERIQUE as PG, vusValides, type PanGenerique, type PlanGenerique } from "@/lib/direct/generique-bande";

const cle = (bande: string) => `clikme-generique:${bande}`;

/**
 * Ce que j'ai déjà vu du générique de cette bande, sur ce téléphone : `null` jamais ; `undefined` si le téléphone ne
 * retient rien (navigation privée…) — alors il ne se joue pas tout seul, pour ne pas revenir à chaque entrée.
 */
export function vusSurCeTelephone(bande: string): string[] | null | undefined {
  try {
    const x = localStorage.getItem(cle(bande));
    return x === null ? null : (vusValides(JSON.parse(x)) ?? null);
  } catch {
    return undefined;
  }
}
export function retenirVus(bande: string, vus: readonly string[]) {
  try {
    localStorage.setItem(cle(bande), JSON.stringify(vus));
  } catch {
    // (rien de retenu : il ne se rejouera pas tout seul pour autant)
  }
}

function Pan({ p }: { p: PanGenerique }) {
  // (le prénom tient toujours dans l'écran : plus il est long, plus il est petit)
  const taille = `min(64px, ${Math.floor(170 / Math.max(5, p.nom.length))}vw)`;
  return (
    <div className="gbd-pan" style={{ ["--fond" as string]: p.fond } as CSSProperties} data-pan-generique={p.moi ? "moi" : p.q}>
      {p.nouveau && <span className="gbd-nouv">{PG.nouveau}</span>}
      {p.etiquette && <span className="gbd-etiquette">{p.etiquette}</span>}
      <span className="gbd-fig">
        {p.figurine ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.figurine} alt="" />
        ) : (
          <i />
        )}
      </span>
      <span className="gbd-nom" style={{ fontFamily: POLICE_BULLE, fontSize: taille }}>
        {p.nom}
      </span>
    </div>
  );
}

export function GeneriqueBande({ plan, passion, onFin }: { plan: PlanGenerique; passion: string | null; onFin: () => void }) {
  const [i, setI] = useState(0);
  const n = plan.pans.length;
  // (le salon se relit toutes les 4 s : la fin ne doit pas relancer le compte)
  const fin = useRef(onFin);
  useEffect(() => {
    fin.current = onFin;
  });
  useEffect(() => {
    const t = window.setTimeout(() => (i < n ? setI(i + 1) : fin.current()), i < n ? GENERIQUE.panMs : GENERIQUE.titreMs);
    return () => window.clearTimeout(t);
  }, [i, n]);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fin.current();
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, []);
  return (
    <div className="gbd" role="dialog" aria-modal="true" aria-label={PG.titre} data-generique-bande={plan.sorte} data-etape={i < n ? `pan-${i}` : "bande"}>
      {i < n ? (
        <Pan key={i} p={plan.pans[i]} />
      ) : (
        <div className="gbd-bande" data-generique-titre>
          <b style={{ fontFamily: POLICE_BULLE }}>{PG.laBande}</b>
          <span className="gbd-rang">
            {plan.bande.map((m, k) => (
              <span key={m.q} style={{ animationDelay: `${k * 0.13}s` }}>
                {m.figurine ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.figurine} alt="" />
                ) : (
                  <i />
                )}
              </span>
            ))}
          </span>
          {passion && <span className="gbd-passion">{passion}</span>}
        </div>
      )}
      <button type="button" className="gbd-passer" onClick={() => fin.current()} data-passer-generique>
        {PG.passer}
      </button>
    </div>
  );
}

/** 🏷️ Mon étiquette pour le générique : un toucher en change (elle compte au prochain générique). */
export function FeuilleEtiquette({ actuelle, occupe, onChoisir }: { actuelle?: string; occupe: boolean; onChoisir: (e: string) => void }) {
  return (
    <div className="gbd-feuille" data-feuille-etiquette>
      <b>{PG.etiquetteTitre}</b>
      <small>{PG.etiquetteSous}</small>
      <div>
        {ETIQUETTES_BANDE.map((e) => (
          <button key={e} type="button" className={actuelle === e ? "la" : ""} aria-pressed={actuelle === e} disabled={occupe} onClick={() => onChoisir(e)}>
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

export const STYLES_GENERIQUE = `
.gbd{position:absolute;inset:0;z-index:20;overflow:hidden;background:#120c09;color:#fff}
.gbd-pan{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;background:var(--fond);overflow:hidden;animation:gbd-entre .45s cubic-bezier(.3,1.3,.5,1)}
.gbd-pan::before{content:"";position:absolute;inset:0;background:repeating-conic-gradient(from 0deg at 50% 70%,rgba(255,255,255,.07) 0 6deg,transparent 6deg 18deg)}
.gbd-fig{position:absolute;bottom:96px;left:50%;translate:-50% 0;animation:gbd-surgit .45s cubic-bezier(.3,1.7,.5,1) both}
.gbd-fig img{display:block;height:min(56vh,440px);width:auto;max-width:92vw;object-fit:contain;filter:drop-shadow(0 14px 22px rgba(0,0,0,.45))}
.gbd-fig i{display:block;width:min(52vw,220px);aspect-ratio:1;border-radius:50%;background:rgba(255,255,255,.18);border:4px solid #fff}
.gbd-nom{position:absolute;left:0;right:0;bottom:30px;text-align:center;line-height:1;letter-spacing:.04em;color:#fff;white-space:nowrap;text-shadow:3px 4px 0 #1b0a17;transform:rotate(-4deg);animation:gbd-nom .4s cubic-bezier(.3,1.8,.5,1) .12s both}
.gbd-etiquette{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 64px);z-index:1;max-width:84vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:5px 14px;border-radius:999px;background:#1b0a17;font-size:15px;font-weight:800;transform:translateX(-50%) rotate(2deg);animation:gbd-nom2 .4s cubic-bezier(.3,1.8,.5,1) .25s both}
.gbd-nouv{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 22px);z-index:1;padding:4px 12px;border-radius:999px;background:#FF2E9A;font-size:12.5px;font-weight:900;white-space:nowrap;transform:translateX(-50%)}
.gbd-bande{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:radial-gradient(60% 50% at 50% 45%,rgba(255,194,61,.45),transparent 70%),linear-gradient(160deg,#FF2E9A,#FF6A3D);animation:gbd-entre .5s cubic-bezier(.3,1.3,.5,1)}
.gbd-bande b{font-weight:400;font-size:min(80px,21vw);line-height:.9;letter-spacing:.05em;color:#fff;text-shadow:4px 5px 0 #1b0a17;transform:rotate(-4deg)}
.gbd-rang{display:flex;gap:4px}
.gbd-rang>span{display:inline-block;animation:gbd-saut .8s ease-in-out infinite}
.gbd-rang img,.gbd-rang i{display:block;width:56px;height:56px;border:3px solid #fff;border-radius:50%;object-fit:cover;object-position:50% 14%;background:#3a2430}
.gbd-passion{padding:6px 14px;border-radius:999px;background:#1b0a17;font-size:13.5px;font-weight:800}
.gbd-passer{position:absolute;right:14px;top:calc(env(safe-area-inset-top) + 14px);z-index:2;min-height:36px;padding:0 14px;border:0;border-radius:999px;background:rgba(0,0,0,.45);color:#fff;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
@keyframes gbd-entre{from{transform:scale(1.18)}to{transform:none}}
@keyframes gbd-surgit{from{transform:translateY(60px) scale(.7)}to{transform:none}}
@keyframes gbd-nom{from{transform:rotate(-4deg) scale(2);opacity:0}to{transform:rotate(-4deg);opacity:1}}
@keyframes gbd-nom2{from{transform:translateX(-50%) rotate(2deg) scale(1.6);opacity:0}to{transform:translateX(-50%) rotate(2deg);opacity:1}}
@keyframes gbd-saut{50%{translate:0 -10px}}
@media (prefers-reduced-motion:reduce){.gbd *,.gbd *::before{animation:none!important}}
.sbd-gen{flex:none;display:flex;gap:8px;padding:8px 12px;background:rgba(20,10,14,.96)}
.sbd-gen button{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border:1.5px solid rgba(255,255,255,.14);border-radius:999px;background:#24141a;color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer}
.sbd-gen button[aria-expanded="true"]{border-color:#FF2E9A}
.gbd-feuille{margin:0 10px 8px;padding:14px;border:1px solid rgba(255,255,255,.12);border-radius:18px;background:#211814}
.gbd-feuille b{display:block;font-size:15px}
.gbd-feuille small{display:block;margin:2px 0 10px;color:rgba(255,255,255,.62);font-size:12px}
.gbd-feuille div{display:flex;flex-wrap:wrap;gap:8px}
.gbd-feuille button{min-height:40px;padding:0 13px;border:1.5px solid rgba(255,255,255,.14);border-radius:999px;background:#2a1d18;color:#fff;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.gbd-feuille button.la{border-color:#FF2E9A;background:rgba(255,46,154,.22)}
.gbd-toast{position:absolute;left:50%;top:150px;z-index:15;box-sizing:border-box;width:max-content;max-width:calc(100% - 32px);padding:9px 16px;border:1.5px solid #ffc23d;border-radius:20px;background:rgba(31,23,20,.97);color:#fff;font-size:12.5px;font-weight:800;line-height:1.35;text-align:center;text-wrap:balance;transform:translateX(-50%);animation:gbd-toast .35s ease-out;box-shadow:0 10px 24px rgba(0,0,0,.45)}
@keyframes gbd-toast{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translateX(-50%)}}
.sbd-arrivee{align-self:center;margin:4px auto;max-width:90%;padding:6px 12px;border:1px dashed rgba(255,46,154,.6);border-radius:14px;color:#ffd0e8;font-size:12px;font-weight:700;text-align:center}
`;
