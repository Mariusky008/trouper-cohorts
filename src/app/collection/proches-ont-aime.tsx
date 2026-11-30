"use client";

/**
 * 👯 « CE QUE MES PROCHES ONT AIMÉ », EN HAUT DE « MES GROUPES » (30 novembre 2026 ; `lib/direct/fil-videos.ts`,
 * `ProcheQuiAAime` ; `docs/univers/mes-groupes.md`).
 *
 * Le propriétaire : « la liste de mes amis, et pour chaque ami les vidéos sur lesquelles il a réagi, pas celles où il n'a
 * rien fait — c'est la clé de cette page. Quand j'ouvre son fil, je vois seulement ces vidéos, en mode fil d'actu comme
 * Découvrir, pour qu'on ait la même expérience. » Une carte par proche (la vignette de sa dernière vidéo, sa figurine,
 * « 4 vidéos ») ; un toucher : son fil, par-dessus tout (`FilVideos` avec `proche`), le retour en haut.
 */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FilVideos } from "./fil-videos";
import { vignetteYouTube } from "@/lib/direct/tele";
import { PHRASES_PROCHES_ONT_AIME as P, type ProcheQuiAAime } from "@/lib/direct/fil-videos";

export function ProchesQuiOntAime() {
  const [l, setL] = useState<ProcheQuiAAime[]>([]);
  const [ouvert, setOuvert] = useState<ProcheQuiAAime | null>(null);
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/fil-videos?proches=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { proches?: ProcheQuiAAime[] } | null) => !fini && setL(Array.isArray(j?.proches) ? j.proches : []))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, []);
  if (!l.length) return null;
  return (
    <>
      <h2 className="mg-rubrique">👯 {P.rangee}</h2>
      <div className="mg-rang" data-proches-ont-aime>
        {l.map((p) => (
          <button key={p.cle} type="button" className="mg-carte proche pa-carte" data-proche-a-aime={p.cle} onClick={() => setOuvert(p)}>
            <span className="mg-pochette pa-pochette" style={{ backgroundImage: `url(${vignetteYouTube(p.derniere.id)})` }}>
              <i aria-hidden="true">▶</i>
              <span className="pa-fig">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.figurine ? <img src={p.figurine} alt="" draggable={false} /> : <b>{p.prenom.slice(0, 1)}</b>}
              </span>
            </span>
            <strong className="mg-t">{p.prenom}</strong>
            <span className="mg-m" data-combien>
              {P.videos(p.n)}
            </span>
            {p.derniere.titre && <span className="mg-m pa-titre">« {p.derniere.titre} »</span>}
          </button>
        ))}
      </div>
      {ouvert && typeof document !== "undefined" && createPortal(<FilVideos proche={{ cle: ouvert.cle, prenom: ouvert.prenom, onFermer: () => setOuvert(null) }} />, document.body)}
      <style>{STYLES_PROCHES_ONT_AIME}</style>
    </>
  );
}

const STYLES_PROCHES_ONT_AIME = `
.pa-carte{font:inherit;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
.pa-carte:active{transform:scale(.97)}
.pa-pochette{height:96px}
.pa-fig{position:absolute;left:6px;bottom:6px;display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;overflow:hidden;background:#3a2430;box-shadow:0 0 0 2px #f5a23a}
.pa-fig img{width:100%;height:100%;object-fit:cover;object-position:50% 14%}
.pa-fig b{color:#FFF4E6;font-size:18px}
.pa-titre{font-weight:500;color:#a8968a}
`;
