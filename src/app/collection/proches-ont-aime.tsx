"use client";

/**
 * 👯 « CE QUE MES PROCHES ONT AIMÉ », EN HAUT DE « MES GROUPES » (30 novembre 2026 ; `lib/direct/fil-videos.ts`,
 * `ProcheQuiAAime` ; `docs/univers/mes-groupes.md`).
 *
 * Le propriétaire : « la liste de mes amis, et pour chaque ami les vidéos sur lesquelles il a réagi, pas celles où il n'a
 * rien fait — c'est la clé de cette page. Quand j'ouvre son fil, je vois seulement ces vidéos, en mode fil d'actu comme
 * Découvrir, pour qu'on ait la même expérience. » Une carte par proche (la vignette de sa dernière vidéo, sa figurine,
 * « 4 vidéos ») ; un toucher : son fil, par-dessus tout (`FilVideos` avec `proche`), le retour en haut.
 *
 * (Le soir même, le propriétaire : « la liste de mes amis n'apparaît nulle part ») Tous ses proches y sont, toujours :
 * ceux qui ont réagi cette semaine d'abord, puis les autres, « Pas de réaction cette semaine » (leur carte ne s'ouvre pas).
 * Relue chaque fois qu'on revient sur « Mes groupes ».
 */
import { useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FilVideos } from "./fil-videos-paresseux";
import { OngletVisible } from "./guide";
import { vignetteYouTube } from "@/lib/direct/tele";
import { PHRASES_PROCHES_ONT_AIME as P, type ProcheQuiAAime } from "@/lib/direct/fil-videos";

export function ProchesQuiOntAime() {
  const [l, setL] = useState<ProcheQuiAAime[]>([]);
  const [ouvert, setOuvert] = useState<ProcheQuiAAime | null>(null);
  // (relue chaque fois qu'on revient sur l'onglet : un proche vient peut-être de réagir)
  const visible = useContext(OngletVisible);
  useEffect(() => {
    if (!visible) return;
    let fini = false;
    void fetch("/api/direct/fil-videos?proches=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { proches?: ProcheQuiAAime[] } | null) => !fini && j && setL(Array.isArray(j.proches) ? j.proches : []))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [visible]);
  if (!l.length) return null;
  const tete = (p: ProcheQuiAAime) => (
    <span className="pa-fig">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.figurine ? <img src={p.figurine} alt="" draggable={false} /> : <b>{p.prenom.slice(0, 1)}</b>}
    </span>
  );
  return (
    <>
      <h2 className="mg-rubrique">
        👯 {P.rangee} <small className="pa-sous">{P.sousRangee}</small>
      </h2>
      <div className="mg-rang" data-proches-ont-aime>
        {l.map((p) =>
          p.derniere && p.n > 0 ? (
            <button key={p.cle} type="button" className="mg-carte proche pa-carte" data-proche-a-aime={p.cle} onClick={() => setOuvert(p)}>
              <span className="mg-pochette pa-pochette" style={{ backgroundImage: `url(${vignetteYouTube(p.derniere.id)})` }}>
                <i aria-hidden="true">▶</i>
                {tete(p)}
              </span>
              <strong className="mg-t">{p.prenom}</strong>
              <span className="mg-m" data-combien>
                {P.videos(p.n)}
              </span>
              {p.derniere.titre && <span className="mg-m pa-titre">« {p.derniere.titre} »</span>}
            </button>
          ) : (
            <div key={p.cle} className="mg-carte pa-carte pa-rien" data-proche-a-aime={p.cle} data-rien>
              <span className="mg-pochette pa-pochette">{tete(p)}</span>
              <strong className="mg-t">{p.prenom}</strong>
              <span className="mg-m" data-combien>
                {P.aucune}
              </span>
            </div>
          ),
        )}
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
.pa-sous{display:block;margin-top:2px;font-size:12px;font-weight:600;letter-spacing:0;text-transform:none;color:#a8968a}
.pa-rien{cursor:default;opacity:.8}
.pa-rien:active{transform:none}
.pa-rien .pa-pochette{display:flex;align-items:center;justify-content:center;background:linear-gradient(160deg,#3a2430,#24151d)}
.pa-rien .pa-fig{position:static;width:64px;height:64px;box-shadow:0 0 0 2px rgba(255,255,255,.18)}
`;
