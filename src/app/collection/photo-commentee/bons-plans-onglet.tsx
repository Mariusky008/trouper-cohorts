"use client";

/**
 * 📍 L'ONGLET « BONS PLANS » DE FIGURINES (lots BP2 et BP4, `docs/univers/bons-plans.md` § 8, 20 décembre 2026) : les lieux
 * où mes proches et moi avons posé une photo, puis la fiche d'un lieu. L'Ange et le Démon y citent ce que les proches en
 * ont vraiment dit (jamais un avis inventé, jamais une note).
 */
import { useEffect, useState } from "react";
import { Feuille } from "../ma-figurine";
import { NOMS_AVIS, PHRASES_BONS_PLANS, PHRASES_ONGLET_BONS_PLANS as B, TYPES_LIEU, ditLAnge, ditLeDemon, type LieuVu } from "@/lib/direct/bons-plans";

const quand = (iso: string) => {
  const j = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  return j < 1 ? "aujourd’hui" : j < 2 ? "hier" : `il y a ${j} jours`;
};
const prenomsDe = (l: LieuVu) => [...new Set(l.passages.map((p) => (p.moi ? "toi" : p.prenom)))];

export function BonsPlans({ version, onCreer }: { version: number; onCreer: () => void }) {
  const [lieux, setLieux] = useState<LieuVu[] | null>(null);
  const [panne, setPanne] = useState(false);
  const [ouvert, setOuvert] = useState<LieuVu | null>(null);
  useEffect(() => {
    let fini = false;
    fetch("/api/direct/photo-commentee?bonsplans=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { ok?: boolean; lieux?: LieuVu[] }) => {
        if (fini) return;
        if (!j.ok) throw new Error();
        setLieux(j.lieux ?? []);
        setPanne(false);
      })
      .catch(() => !fini && setPanne(true));
    return () => {
      fini = true;
    };
  }, [version]);

  if (panne && !lieux) return <p className="pcm-aide pcm-vide">{B.panne}</p>;
  if (!lieux) return <p className="pcm-aide pcm-vide" aria-busy>…</p>;
  return (
    <div className="bpo" data-bons-plans>
      {lieux.length ? (
        lieux.map((l) => {
          const t = TYPES_LIEU[l.lieu.type] ?? TYPES_LIEU.autre;
          return (
            <button key={l.lieu.id} type="button" className="bpo-lieu" onClick={() => setOuvert(l)} aria-label={B.ouvrir(l.lieu.nom)} data-lieu={l.lieu.id}>
              <span className="bpo-vignettes" aria-hidden>
                {l.passages.slice(0, 3).map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={p.photo} src={p.image} alt="" loading="lazy" />
                ))}
              </span>
              <span className="bpo-texte">
                <b>
                  {t.e} {l.lieu.nom}
                </b>
                <small>
                  {B.avec(prenomsDe(l))} · {B.passages(l.passages.length)}
                </small>
                {(l.avis.oui > 0 || l.avis.bof > 0 || l.avis.non > 0) && (
                  <small className="bpo-avis">
                    {l.avis.oui > 0 && <span>👍 {l.avis.oui}</span>}
                    {l.avis.bof > 0 && <span>🤷 {l.avis.bof}</span>}
                    {l.avis.non > 0 && <span>👎 {l.avis.non}</span>}
                  </small>
                )}
              </span>
              <span className="bpo-fleche" aria-hidden>›</span>
            </button>
          );
        })
      ) : (
        <div className="bpo-vide">
          <p className="pcm-aide">{B.vide}</p>
          <button type="button" className="bpo-creer" onClick={onCreer} data-bons-plans-creer>
            {B.creer}
          </button>
        </div>
      )}
      {lieux.length > 0 && <p className="pcm-aide bpo-pied">{B.pied}</p>}
      <Feuille ouverte={Boolean(ouvert)} onFermer={() => setOuvert(null)} titre={ouvert ? ouvert.lieu.nom : ""} className="bpo-feuille">
        {ouvert && <FicheDuLieu l={ouvert} />}
      </Feuille>
    </div>
  );
}

/** 📍 (BP2) La fiche d'un lieu : l'Ange et le Démon qui citent les proches, puis chaque passage. */
function FicheDuLieu({ l }: { l: LieuVu }) {
  const t = TYPES_LIEU[l.lieu.type] ?? TYPES_LIEU.autre;
  return (
    <div className="bpo-fiche" data-fiche-lieu={l.lieu.id}>
      <h3>
        {t.e} {l.lieu.nom}
      </h3>
      <p className="bpo-sous">
        {t.nom} · {B.passages(l.passages.length)}
      </p>
      <div className="bpo-duo">
        <p className="bpo-bulle ange" data-ange>
          <small>{B.ange}</small>
          {ditLAnge(l)}
        </p>
        <p className="bpo-bulle demon" data-demon>
          <small>{B.demon}</small>
          {ditLeDemon(l)}
        </p>
      </div>
      <p className="pcm-aide">{B.dapres}</p>
      <ul className="bpo-passages">
        {l.passages.map((p) => (
          <li key={p.photo} data-passage={p.photo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="bpo-photo" src={p.image} alt={`La photo de ${p.moi ? "toi" : p.prenom}`} loading="lazy" />
            <div>
              <span className="bpo-qui">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.figurine && <img src={p.figurine} alt="" />}
                <b>{p.moi ? "Toi" : p.prenom}</b> <small>· {quand(p.cree)}</small>
              </span>
              <p>« {p.texte} »</p>
              {p.avis && <span className="bpo-pastille">{NOMS_AVIS[p.avis].pastille}</span>}
            </div>
          </li>
        ))}
      </ul>
      {!l.lieu.id.startsWith("x-") && <p className="pcm-aide bpo-osm">{PHRASES_BONS_PLANS.osm}</p>}
    </div>
  );
}

export const CSS_ONGLET_BONS_PLANS = `
.bpo{display:flex;flex-direction:column;gap:10px;margin-top:6px}
.bpo-lieu{display:flex;align-items:center;gap:12px;width:100%;padding:10px;border:0;border-radius:18px;background:rgba(255,255,255,.06);color:#fff4e6;font:inherit;text-align:left;cursor:pointer}
.bpo-vignettes{display:flex;flex:0 0 auto}
.bpo-vignettes img{width:52px;height:52px;object-fit:cover;border-radius:12px;border:2px solid #1d1013}
.bpo-vignettes img+img{margin-left:-26px}
.bpo-texte{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}
.bpo-texte b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bpo-texte small{color:#cdb8a4;font-size:12.5px}
.bpo-avis{display:flex;gap:10px}
.bpo-fleche{font-size:24px;color:#cdb8a4}
.bpo-vide{display:flex;flex-direction:column;align-items:center;gap:12px;padding:20px 8px;text-align:center}
.bpo-creer{min-height:48px;padding:0 22px;border:0;border-radius:999px;background:#ff2e9a;color:#140d0b;font:inherit;font-weight:800;cursor:pointer}
.bpo-pied{margin-top:4px}
.bpo-fiche h3{margin:0;font-size:21px}
.bpo-sous{margin:4px 0 12px;color:#cdb8a4;font-size:13px}
.bpo-duo{display:flex;flex-direction:column;gap:8px}
.bpo-bulle{margin:0;padding:10px 12px;border-radius:16px;font-size:14px;line-height:1.35}
.bpo-bulle small{display:block;font-size:11.5px;font-weight:800;margin-bottom:3px}
.bpo-bulle.ange{background:#fff7e3;color:#3b2a10}
.bpo-bulle.demon{background:#3a0f16;color:#ffe3e3;align-self:flex-end}
.bpo-passages{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-direction:column;gap:14px}
.bpo-passages li{display:flex;gap:12px;align-items:flex-start}
.bpo-photo{width:96px;height:120px;object-fit:cover;border-radius:14px;flex:0 0 auto}
.bpo-qui{display:flex;align-items:center;gap:6px;font-size:14px}
.bpo-qui img{width:26px;height:26px;border-radius:50%;object-fit:cover;background:#2a1a1d}
.bpo-qui small{color:#cdb8a4}
.bpo-passages p{margin:6px 0;font-size:14px;line-height:1.35}
.bpo-pastille{display:inline-block;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.1);font-size:12px;font-weight:700}
.bpo-osm{margin-top:14px;font-size:11px}
`;
