"use client";
/**
 * 😇😈 (lot AD3 de `docs/univers/ange-demon.md`, maquette validée le 17 décembre 2026 :
 * https://claude.ai/artifact/PRxiy5WNe1P7mCH3QgzeaV) « Mes deux côtés », le 7e onglet de « Mon double du jour » : mon ange
 * et mon démon côte à côte, leurs traits, debout ou assis (leur vrai rush). Touchés, ils ouvrent grand la bouche, sans un
 * mot (ils ne parlent jamais tout seuls). En fabrication : la vraie avancée. Pas encore faits : on le dit.
 */
import { useEffect, useRef, useState } from "react";
import { RushEnBoucle } from "@/app/univers/visage/figurine-vivante";
import { detourer } from "@/lib/direct/detourage-vert";
import type { MonAngeDemon } from "@/lib/direct/fil-videos";

type Cote = "ange" | "demon";
type Vue = { etat: "prets"; debout: Record<Cote, string | null>; rushes: MonAngeDemon } | { etat: "fabrication"; faits: number; total: number; deja: string[] } | { etat: "pas" };

export const PHRASES_DEUX_COTES = {
  titre: "😇😈 Mon Ange et mon Démon",
  sous: "Les deux versions de ton Mini-moi : ta tête, ton âge. Ils réagissent pour toi dans Découvrir et les duels.",
  debout: "🧍 Debout",
  assis: "🪑 Assis",
  ange: "😇 Mon Ange",
  demon: "😈 Mon Démon",
  touche: "👆 Touche-les.",
  fabrication: "✨ Ton Ange et ton Démon se préparent",
  avancee: (n: number, t: number) => `${n} sur ${t} · ils avancent pendant que tu es dans Découvrir`,
  pas: "Ton Ange et ton Démon ne sont pas encore faits.",
  pasSuite: "Ton Mini-moi tient les deux côtés en attendant.",
  panne: "Pas de réponse, réessaie dans un instant.",
} as const;

export const TRAITS: Record<Cote, readonly string[]> = {
  ange: ["raisonnable, bienveillant", "prudent, parfois trop sage", "moralisateur, avec humour"],
  demon: ["provocateur, taquin", "culotté, spontané", "et parfois, il a raison"],
};

/** Une image tournée sur fond vert, détourée une fois dans un canevas. */
function ImageDetouree({ src, alt }: { src: string; alt: string }) {
  const toile = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    let fini = false;
    im.onload = () => {
      const c = toile.current;
      const x = c?.getContext("2d", { willReadFrequently: true });
      if (fini || !c || !x) return;
      const k = Math.min(1, 640 / im.naturalHeight);
      Object.assign(c, { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) });
      x.drawImage(im, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height);
      detourer(d.data);
      x.putImageData(d, 0, 0);
    };
    im.src = src;
    return () => {
      fini = true;
    };
  }, [src]);
  return <canvas ref={toile} role="img" aria-label={alt} className="mdc-image" />;
}

export function MesDeuxCotes() {
  const [vue, setVue] = useState<Vue | null>(null);
  const [panne, setPanne] = useState(false);
  const [pose, setPose] = useState<"debout" | "assis">("debout");
  const [parle, setParle] = useState<Cote | null>(null);
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/mon-ange-demon", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: Vue | null) => {
        if (fini) return;
        if (j && "etat" in j) setVue(j);
        else setPanne(true);
      })
      .catch(() => !fini && setPanne(true));
    return () => {
      fini = true;
    };
  }, []);
  useEffect(() => {
    if (!parle) return;
    const t = window.setTimeout(() => setParle(null), 1600);
    return () => window.clearTimeout(t);
  }, [parle]);

  return (
    <section data-panneau="cotes" data-deux-cotes={vue?.etat ?? (panne ? "panne" : "attente")}>
      <h2>{PHRASES_DEUX_COTES.titre}</h2>
      {panne && <p className="md-attente">{PHRASES_DEUX_COTES.panne}</p>}
      {vue?.etat === "prets" && (
        <>
          <p className="mdc-sous">{PHRASES_DEUX_COTES.sous}</p>
          <div className="md-puces mdc-poses">
            {(["debout", "assis"] as const).map((p) => (
              <button key={p} type="button" className={`md-puce${pose === p ? " on" : ""}`} aria-pressed={pose === p} data-pose-cotes={p} onClick={() => setPose(p)}>
                {PHRASES_DEUX_COTES[p]}
              </button>
            ))}
          </div>
          <div className="mdc-cotes">
            {(["ange", "demon"] as const).map((c) => {
              const r = vue.rushes[c];
              const debout = vue.debout[c];
              // (debout : l'image ; assis, ou touché : son vrai rush, bouche ouverte quand il « parle »)
              const rush = parle === c ? r.bouche ?? r.calme : r.calme;
              const montrerRush = pose === "assis" || parle === c || !debout;
              return (
                <button key={c} type="button" className={`mdc-cote ${c}${parle === c ? " parle" : ""}`} data-cote={c} onClick={() => setParle(c)}>
                  <span className="mdc-fig">{montrerRush ? <RushEnBoucle r={rush} fond="transparent" style={{ width: "100%", height: "100%" }} /> : <ImageDetouree src={debout} alt={PHRASES_DEUX_COTES[c]} />}</span>
                  <b>{PHRASES_DEUX_COTES[c]}</b>
                  <ul>
                    {TRAITS[c].map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
          <p className="mdc-sous">{PHRASES_DEUX_COTES.touche}</p>
        </>
      )}
      {vue?.etat === "fabrication" && (
        <div className="mdc-boite" data-fabrication-cotes>
          <b>{PHRASES_DEUX_COTES.fabrication}</b>
          <span className="mdc-barre" aria-hidden="true">
            <i style={{ width: `${Math.round((100 * vue.faits) / Math.max(1, vue.total))}%` }} />
          </span>
          <small>{PHRASES_DEUX_COTES.avancee(vue.faits, vue.total)}</small>
          {vue.deja.length > 0 && (
            <span className="mdc-vignettes">
              {vue.deja.map((src) => (
                <span key={src}>
                  <ImageDetouree src={src} alt="" />
                </span>
              ))}
            </span>
          )}
        </div>
      )}
      {vue?.etat === "pas" && (
        <div className="mdc-boite mdc-vide">
          <span className="mdc-duo" aria-hidden="true">
            😇 😈
          </span>
          <p>
            {PHRASES_DEUX_COTES.pas}
            <br />
            {PHRASES_DEUX_COTES.pasSuite}
          </p>
        </div>
      )}
      <style>{CSS_DEUX_COTES}</style>
    </section>
  );
}

const CSS_DEUX_COTES = `
.mdc-sous{margin:0 0 10px;font-size:13px;opacity:.75;line-height:1.4}
.mdc-poses{margin-bottom:10px}
.mdc-cotes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
.mdc-cote{position:relative;display:block;text-align:left;border:0;border-radius:20px;padding:8px 8px 10px;cursor:pointer;color:inherit;font-family:inherit}
.mdc-cote.ange{background:linear-gradient(#3b3220,#221a10);box-shadow:inset 0 0 0 1px rgba(245,197,66,.35)}
.mdc-cote.demon{background:linear-gradient(#3a1416,#1f0b0c);box-shadow:inset 0 0 0 1px rgba(229,37,58,.4)}
.mdc-fig{display:block;height:190px;transition:transform .3s}
.mdc-cote.parle .mdc-fig{transform:scale(1.06)}
.mdc-image{display:block;width:100%;height:100%;object-fit:contain;object-position:50% 100%}
.mdc-cote b{display:block;margin-top:6px;font-size:15px}
.mdc-cote ul{margin:4px 0 0;padding-left:16px;font-size:11.5px;line-height:1.35;opacity:.85}
.mdc-boite{display:flex;flex-direction:column;gap:6px;border-radius:20px;padding:14px;background:#1c1411;box-shadow:inset 0 0 0 1px rgba(255,196,140,.14)}
.mdc-barre{display:block;height:10px;border-radius:6px;background:#2c211b;overflow:hidden}
.mdc-barre i{display:block;height:100%;background:linear-gradient(90deg,#f5c542,#e5253a);border-radius:6px}
.mdc-boite small{opacity:.75}
.mdc-vignettes{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:4px}
.mdc-vignettes>span{aspect-ratio:3/4;border-radius:10px;background:#2c211b;overflow:hidden}
.mdc-vide{align-items:center;text-align:center}
.mdc-duo{font-size:44px;opacity:.8}
.mdc-vide p{margin:0;font-size:13px;line-height:1.45;opacity:.8}
`;
