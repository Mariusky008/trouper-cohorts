"use client";

/**
 * ✊ TOC TOC (lot AM4, `docs/univers/inviter-ajouter-partager.md`, écrans 5 et 6 de la maquette) :
 *   · `BoutonToc` : « ＋ » sur une figurine que je croise (un invité sur la photo d'un proche) ; la feuille où ma figurine
 *     demande « Je lui dis quoi ? », puis frappe à sa porte (« TOC TOC ! ») ;
 *   · `PorteFrappee` : à l'ouverture de l'appli, sa figurine à ma porte ; « ✋ Tope là » nous rend proches, « Pas
 *     maintenant » efface la porte sans le prévenir.
 * La route : `/api/direct/toc-toc` (`lib/direct/toc-toc-serveur.ts`).
 */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MOTS_TOC, PHRASES_TOC as P, type TocVu } from "@/lib/direct/amis";

/** L'image de ma figurine, pour qu'elle aille frapper elle-même (posée par `ma-collection.tsx`). */
export const MaFigurineImage = createContext<string | null>(null);

const ROUTE = "/api/direct/toc-toc";
async function appeler(corps: Record<string, unknown>): Promise<{ ok?: boolean; deja?: boolean; error?: string }> {
  const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) }).catch(() => null);
  if (!r) return { error: "Pas de réseau." };
  return ((await r.json().catch(() => null)) ?? { error: "Pas de réponse." }) as { ok?: boolean; deja?: boolean; error?: string };
}

function useEchap(onFermer: () => void) {
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [onFermer]);
}

/** La porte (dessinée), avec le prénom de qui habite là. */
function Porte({ prenom }: { prenom: string }) {
  return (
    <div className="tt-porte" aria-hidden="true">
      <span>CHEZ {prenom.toUpperCase()}</span>
      <i />
    </div>
  );
}

/** ＋ sur sa figurine : ma figurine va frapper chez lui. */
export function BoutonToc({ cle, prenom, figurine }: { cle: string; prenom: string; figurine?: string }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <button type="button" className="tt-plus" data-toc={cle} aria-label={P.ajouterAria(prenom)} aria-haspopup="dialog" onClick={() => setOuvert(true)}>
        {P.ajouter}
      </button>
      {ouvert && typeof document !== "undefined" && createPortal(<FeuilleToc cle={cle} prenom={prenom} figurine={figurine} onFermer={() => setOuvert(false)} />, document.body)}
    </>
  );
}

function FeuilleToc({ cle, prenom, onFermer }: { cle: string; prenom: string; figurine?: string; onFermer: () => void }) {
  const moi = useContext(MaFigurineImage);
  const [mot, setMot] = useState<string>(MOTS_TOC[0]);
  const [etat, setEtat] = useState<"avant" | "envoi" | "frappe" | "deja">("avant");
  const [erreur, setErreur] = useState("");
  useEchap(onFermer);
  async function frapper() {
    setEtat("envoi");
    setErreur("");
    const r = await appeler({ action: "frapper", cle, mot });
    if (r.error) {
      setErreur(r.error);
      setEtat("avant");
      return;
    }
    setEtat(r.deja ? "deja" : "frappe");
  }
  const frappe = etat === "frappe";
  return (
    <div className="tt" role="dialog" aria-modal="true" aria-label={P.titre(prenom)} data-feuille-toc onClick={onFermer}>
      <div className="tt-feuille" onClick={(e) => e.stopPropagation()}>
        <div className="tt-tete">
          <b>{P.titre(prenom)}</b>
          <button type="button" className="tt-fermer" aria-label="Fermer" onClick={onFermer}>
            ✕
          </button>
        </div>
        <div className="tt-scene">
          <Porte prenom={prenom} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {moi && <img className={`tt-moi${frappe ? " frappe" : ""}`} src={moi} alt="Ton Mini-moi" draggable={false} />}
          {frappe ? <span className="tt-boum">{P.toc}</span> : null}
          <p className="tt-bulle">{frappe ? mot : etat === "deja" ? P.deja(prenom) : P.avant}</p>
        </div>
        {(etat === "avant" || etat === "envoi") && (
          <>
            <div className="tt-mots" role="radiogroup" aria-label="Ce que ton Mini-moi dit en frappant">
              {MOTS_TOC.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={mot === m} className={`tt-mot${mot === m ? " pris" : ""}`} onClick={() => setMot(m)}>
                  {m}
                </button>
              ))}
            </div>
            {erreur && (
              <p className="tt-note" role="alert">
                {erreur}
              </p>
            )}
            <button type="button" className="tt-fort" data-frapper disabled={etat === "envoi"} onClick={() => void frapper()}>
              {etat === "envoi" ? "…" : P.frapper}
            </button>
          </>
        )}
        {frappe && (
          <div className="tt-carte" role="status">
            <b>{P.attend}</b>
            <small>{P.attendDit(prenom)}</small>
          </div>
        )}
      </div>
      <style>{STYLES_TOC}</style>
    </div>
  );
}

/** À l'ouverture : les figurines qui ont frappé à ma porte, une à la fois. `onParler` : ouvrir notre conversation. */
export function PorteFrappee({ onParler }: { onParler?: (cle: string) => void }) {
  const [portes, setPortes] = useState<TocVu[]>([]);
  const [tope, setTope] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const moi = useContext(MaFigurineImage);
  useEffect(() => {
    let vivant = true;
    fetch(ROUTE, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { portes?: TocVu[] } | null) => vivant && Array.isArray(j?.portes) && setPortes(j.portes))
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, []);
  const p = portes[0];
  const suivante = useCallback(() => {
    setTope(false);
    setPortes((l) => l.slice(1));
  }, []);
  useEchap(() => p && !occupe && suivante());
  if (!p || typeof document === "undefined") return null;
  async function repondre(oui: boolean) {
    setOccupe(true);
    const r = await appeler({ action: "repondre", cle: p.cle, oui });
    setOccupe(false);
    if (oui && !r.error) setTope(true);
    else suivante();
  }
  return createPortal(
    <div className="tt tt-plein" role="dialog" aria-modal="true" aria-label={P.frappe(p.prenom)} data-porte-frappee>
      <div className="tt-ecran">
        <h2 className="tt-titre">{tope ? P.proches(p.prenom) : P.frappe(p.prenom)}</h2>
        <div className="tt-scene grande">
          {!tope && <div className="tt-cadre" aria-hidden="true" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={`tt-lui${tope ? "" : " frappe"}`} src={p.figurine} alt={`Le Mini-moi de ${p.prenom}`} draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {tope && moi && <img className="tt-moi-tope" src={moi} alt="Ton Mini-moi" draggable={false} />}
          {tope ? <span className="tt-boum tt-tope">{P.topeLa}</span> : <p className="tt-bulle">{p.mot}</p>}
        </div>
        {tope ? (
          <>
            <p className="tt-note">{P.prochesDit}</p>
            {onParler && (
              <button
                type="button"
                className="tt-fort"
                onClick={() => {
                  onParler(p.cle);
                  suivante();
                }}
              >
                {P.parler}
              </button>
            )}
            <button type="button" className="tt-doux" onClick={suivante}>
              {P.fermer}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="tt-fort" data-tope disabled={occupe} onClick={() => void repondre(true)}>
              {P.tope}
            </button>
            <button type="button" className="tt-doux" data-plus-tard disabled={occupe} onClick={() => void repondre(false)}>
              {P.plusTard}
            </button>
            <p className="tt-note">{P.plusTardDit(p.prenom)}</p>
          </>
        )}
      </div>
      <style>{STYLES_TOC}</style>
    </div>,
    document.body,
  );
}

export const STYLES_TOC = `
.tt-plus{flex:none;display:inline-grid;place-items:center;min-width:32px;height:32px;padding:0 8px;border:1px solid rgba(255,196,140,.35);border-radius:999px;background:rgba(255,255,255,.06);color:#fff4e6;font:inherit;font-size:15px;font-weight:900;cursor:pointer}
.tt{position:fixed;inset:0;z-index:73;display:flex;align-items:flex-end;justify-content:center;background:rgba(10,5,4,.6)}
.tt-feuille{width:100%;max-width:520px;max-height:92svh;overflow-y:auto;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:14px 16px calc(18px + env(safe-area-inset-bottom));border-radius:24px 24px 0 0;background:#1c1411;color:#fff4e6}
.tt-tete{display:flex;align-items:center;justify-content:space-between;min-height:44px}
.tt-tete b{font-size:18px}
.tt-fermer{width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff4e6;cursor:pointer}
.tt-scene{position:relative;height:260px;border-radius:20px;overflow:hidden;background:linear-gradient(#2a1d17,#1a120e)}
.tt-scene::after{content:"";position:absolute;left:0;right:0;bottom:0;height:44px;background:#3a2318;border-top:3px solid #1a0f0a}
.tt-scene.grande{height:min(52svh,400px);background:radial-gradient(90% 60% at 50% 30%,#5a3221,#1f120c)}
.tt-porte{position:absolute;right:22px;bottom:44px;width:104px;height:176px;box-sizing:border-box;border-radius:10px 10px 0 0;background:#7a4527;border:4px solid #1a0f0a;z-index:1}
.tt-porte span{position:absolute;left:8px;right:8px;top:10px;padding:3px 0;border-radius:6px;background:#fff4e6;color:#1a0f0a;text-align:center;font-family:Bangers,Poppins,system-ui,sans-serif;font-size:12px;letter-spacing:.4px;overflow:hidden;white-space:nowrap}
.tt-porte i{position:absolute;left:10px;top:92px;width:11px;height:11px;border-radius:50%;background:#F2C46B;border:2px solid #1a0f0a}
.tt-cadre{position:absolute;left:0;top:0;bottom:44px;width:84px;background:#7a4527;border-right:4px solid #1a0f0a;z-index:1}
.tt-moi,.tt-lui,.tt-moi-tope{position:absolute;bottom:10px;height:78%;width:auto;z-index:2;filter:drop-shadow(0 6px 6px rgba(0,0,0,.5))}
.tt-moi{left:12px}
.tt-lui{left:50%;transform:translateX(-50%)}
.tt-moi-tope{left:2%}
.tt-scene.grande .tt-lui:not(.frappe){left:auto;right:2%;transform:none}
.frappe{animation:tt-toc 1.1s infinite;transform-origin:50% 100%}
.tt-lui.frappe{animation-name:tt-toc-centre}
@keyframes tt-toc{0%,100%{transform:rotate(0)}20%{transform:rotate(-7deg)}40%{transform:rotate(5deg)}60%{transform:rotate(-3deg)}}
@keyframes tt-toc-centre{0%,100%{transform:translateX(-50%) rotate(0)}20%{transform:translateX(-50%) rotate(-7deg)}40%{transform:translateX(-50%) rotate(5deg)}60%{transform:translateX(-50%) rotate(-3deg)}}
.tt-boum{position:absolute;left:44%;top:28%;z-index:3;padding:4px 10px;background:#FF2E9A;color:#fff;border:3px solid #1a0f0a;border-radius:10px;font-family:Bangers,Poppins,system-ui,sans-serif;font-size:26px;letter-spacing:1px;transform:rotate(-6deg);animation:tt-pop .45s cubic-bezier(.2,.9,.3,1.2) both}
.tt-tope{left:50%;top:8%;transform:translateX(-50%) rotate(-4deg);white-space:nowrap}
@keyframes tt-pop{0%{opacity:0;scale:.3}70%{scale:1.08}100%{opacity:1;scale:1}}
.tt-bulle{position:absolute;left:10px;right:10px;top:10px;z-index:3;margin:0;padding:8px 11px;background:#fff4e6;color:#1a0f0a;border:3px solid #1a0f0a;border-radius:16px 16px 16px 5px;font-family:Bangers,Poppins,system-ui,sans-serif;font-size:19px;line-height:1.08;letter-spacing:.3px}
.tt-scene.grande .tt-bulle{right:auto;max-width:70%;left:auto;right:10px;border-radius:16px 16px 5px 16px}
.tt-mots{display:flex;flex-wrap:wrap;gap:6px}
.tt-mot{min-height:42px;padding:0 12px;border-radius:999px;border:2px solid rgba(255,196,140,.16);background:#261b16;color:#fff4e6;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.tt-mot.pris{border-color:#FF2E9A;background:rgba(255,46,154,.16)}
.tt-fort{min-height:56px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-size:17px;font-weight:800;cursor:pointer;box-shadow:0 8px 22px rgba(255,46,154,.35)}
.tt-fort:disabled,.tt-doux:disabled{opacity:.55;cursor:default}
.tt-doux{min-height:46px;border:1px solid rgba(255,196,140,.2);border-radius:999px;background:#261b16;color:#fff4e6;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.tt-carte{display:flex;flex-direction:column;gap:4px;padding:12px;border-radius:16px;background:#261b16;border:1px solid rgba(255,196,140,.14)}
.tt-carte small,.tt-note{margin:0;font-size:13px;line-height:1.4;color:#cdb8a4}
.tt-note{text-align:center}
.tt-plein{align-items:stretch;background:#120c09}
.tt-ecran{width:100%;max-width:520px;margin:0 auto;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;padding:calc(18px + env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom));color:#fff4e6;overflow-y:auto}
.tt-titre{margin:0;font-size:25px;font-weight:900;letter-spacing:-.03em}
@media (prefers-reduced-motion:reduce){.frappe,.tt-boum{animation:none}}
`;
