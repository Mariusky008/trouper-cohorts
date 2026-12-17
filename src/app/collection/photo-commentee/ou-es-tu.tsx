"use client";

/**
 * 📍 « Où es-tu ? » et « Tu y retournerais ? » dans la feuille « Publier une photo » (les bons plans des figurines, lot BP1 ;
 * `src/lib/direct/bons-plans.ts`, `docs/univers/bons-plans.md`, maquette écran 2).
 *
 * La position n'est demandée qu'au toucher de « 📍 Où es-tu ? » ; elle sert à lire la tuile des lieux (un fichier statique
 * de `public/lieux/`) puis elle est oubliée : elle ne part jamais au serveur. Sans position, sans lieu connu tout près ou
 * sans tuile, on écrit le nom à la main.
 */
import { useState } from "react";
import { AVIS, NOMS_AVIS, NOM_LIEU_MAX, PHRASES_BONS_PLANS as B, TYPES_LIEU, distanceLue, idLieuEcrit, lieuxProches, nomLieuRecu, tuilesAutour, type Avis, type Lieu } from "@/lib/direct/bons-plans";

type Proche = Lieu & { m: number };

function position(): Promise<{ lat: number; lon: number } | null> {
  return new Promise((ok) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition(
      (p) => ok({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => ok(null),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    );
  });
}

export function OuEsTu({ lieu, avis, onLieu, onAvis, occupe }: { lieu: Lieu | null; avis: Avis | null; onLieu: (l: Lieu | null) => void; onAvis: (a: Avis | null) => void; occupe?: boolean }) {
  const [etat, setEtat] = useState<"rien" | "cherche" | "liste">("rien");
  const [proches, setProches] = useState<Proche[]>([]);
  const [aide, setAide] = useState("");
  const [ecrire, setEcrire] = useState(false);
  const [nom, setNom] = useState("");

  const chercher = async () => {
    setEtat("cherche");
    setAide("");
    const p = await position();
    if (!p) {
      setEtat("liste");
      setProches([]);
      setAide(B.refuse);
      setEcrire(true);
      return;
    }
    const tuiles = await Promise.all(
      tuilesAutour(p.lat, p.lon).map((t) =>
        fetch(`/lieux/${t}.json`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ),
    );
    const l = lieuxProches(tuiles, p.lat, p.lon);
    setProches(l);
    setEtat("liste");
    if (!l.length) {
      setAide(B.aucun);
      setEcrire(true);
    }
  };

  const choisir = (l: Lieu | null) => {
    onLieu(l);
    if (!l) onAvis(null);
  };
  const valider = () => {
    const n = nomLieuRecu(nom);
    if (!n || idLieuEcrit(n) === "x-") return;
    choisir({ id: idLieuEcrit(n), nom: n, type: "autre" });
    setEcrire(false);
    setEtat("rien");
  };

  if (lieu && etat !== "liste") {
    return (
      <div className="bp-lieu">
        <p className="pcm-etiquette">{B.ouEsTu}</p>
        <div className="bp-choisi">
          <span>
            {TYPES_LIEU[lieu.type].e} {lieu.nom}
          </span>
          <button type="button" className="pcm-lien" onClick={() => setEtat("liste")} disabled={occupe}>
            {B.changer}
          </button>
        </div>
        <ChoixAvis avis={avis} onAvis={onAvis} occupe={occupe} />
      </div>
    );
  }

  return (
    <div className="bp-lieu">
      {etat === "rien" ? (
        <button type="button" className="bp-ouvrir" onClick={() => void chercher()} disabled={occupe}>
          <strong>{B.ouEsTu}</strong>
          <small>{B.ouEsTuAide}</small>
        </button>
      ) : (
        <>
          <p className="pcm-etiquette">
            {B.ouEsTu} <small>{B.ouEsTuAide}</small>
          </p>
          {etat === "cherche" && <p className="pcm-aide">{B.cherche}</p>}
          {etat === "liste" && (
            <>
              <div className="bp-liste" role="radiogroup" aria-label={B.ouEsTu}>
                {proches.map((l) => (
                  <button key={l.id} type="button" role="radio" aria-checked={lieu?.id === l.id} className={lieu?.id === l.id ? "on" : ""} onClick={() => (choisir({ id: l.id, nom: l.nom, type: l.type }), setEtat("rien"))} disabled={occupe}>
                    <span aria-hidden="true">{TYPES_LIEU[l.type].e}</span>
                    <span className="bp-nom">
                      <strong>{l.nom}</strong>
                      <small>{TYPES_LIEU[l.type].nom}</small>
                    </span>
                    <small>{distanceLue(l.m)}</small>
                  </button>
                ))}
              </div>
              {aide && <p className="pcm-aide">{aide}</p>}
              {ecrire ? (
                <div className="bp-ecrire">
                  <input className="pcm-texte" value={nom} maxLength={NOM_LIEU_MAX} placeholder={B.nomDuLieu} aria-label={B.nomDuLieu} onChange={(e) => setNom(e.target.value)} onKeyDown={(e) => e.key === "Enter" && valider()} />
                  <button type="button" onClick={valider} disabled={occupe || !nom.trim()}>
                    {B.ok}
                  </button>
                </div>
              ) : null}
              <div className="bp-deux">
                {!ecrire && (
                  <button type="button" onClick={() => setEcrire(true)} disabled={occupe}>
                    {B.pasDansLaListe}
                  </button>
                )}
                <button type="button" className={!lieu ? "on" : ""} onClick={() => (choisir(null), setEtat("rien"), setEcrire(false))} disabled={occupe}>
                  {B.pasDeLieu}
                </button>
              </div>
              {proches.length > 0 && <p className="bp-osm">{B.osm}</p>}
            </>
          )}
          <p className="pcm-aide">{B.viePrivee}</p>
        </>
      )}
    </div>
  );
}

function ChoixAvis({ avis, onAvis, occupe }: { avis: Avis | null; onAvis: (a: Avis | null) => void; occupe?: boolean }) {
  return (
    <>
      <p className="pcm-etiquette">{B.retournerais}</p>
      <div className="bp-avis" role="radiogroup" aria-label={B.retournerais}>
        {AVIS.map((a) => (
          <button key={a} type="button" role="radio" aria-checked={avis === a} className={avis === a ? "on" : ""} onClick={() => onAvis(avis === a ? null : a)} disabled={occupe}>
            {NOMS_AVIS[a].choix}
          </button>
        ))}
      </div>
      <p className="pcm-aide">{B.retournerAide}</p>
    </>
  );
}

/** La pastille du lieu, en haut à gauche de la photo dans le fil (et l'avis de l'auteur, s'il l'a donné). */
export function PastilleLieu({ lieu, avis }: { lieu: Lieu; avis?: Avis | null }) {
  return (
    <span className="bp-pastille">
      <span>📍 {lieu.nom}</span>
      {avis && <small>{NOMS_AVIS[avis].pastille}</small>}
    </span>
  );
}

export const CSS_BONS_PLANS = `
.bp-lieu{display:flex;flex-direction:column;gap:6px;margin:6px 0}
.bp-lieu .pcm-etiquette small{font-weight:500;opacity:.7;margin-left:6px}
.bp-ouvrir{display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 14px;border-radius:14px;border:1px dashed rgba(255,244,230,.35);background:rgba(255,255,255,.04);color:inherit;font:inherit;text-align:left;cursor:pointer}
.bp-ouvrir small{opacity:.7}
.bp-liste{display:flex;flex-direction:column;gap:6px}
.bp-liste button{display:flex;align-items:center;gap:10px;min-height:46px;padding:4px 12px;border-radius:14px;border:2px solid rgba(255,196,140,.14);background:rgba(255,255,255,.04);color:inherit;font:inherit;text-align:left;cursor:pointer}
.bp-liste button.on{border-color:#ff5fa8;background:rgba(255,95,168,.14)}
.bp-nom{flex:1;display:flex;flex-direction:column;line-height:1.2;min-width:0}
.bp-nom strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bp-nom small,.bp-liste button>small{opacity:.7}
.bp-deux,.bp-ecrire,.bp-avis{display:flex;gap:6px}
.bp-deux button,.bp-ecrire button,.bp-avis button{flex:1;min-height:44px;border-radius:999px;border:2px solid rgba(255,196,140,.14);background:rgba(255,255,255,.04);color:inherit;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.bp-ecrire input{flex:3;margin:0}
.bp-deux button.on,.bp-avis button.on{border-color:#ff5fa8;background:rgba(255,95,168,.14)}
.bp-choisi{display:flex;align-items:center;gap:10px;font-weight:700}
.bp-osm{margin:0;font-size:11px;opacity:.6}
.bp-pastille{position:absolute;left:10px;top:10px;z-index:3;display:flex;flex-direction:column;align-items:flex-start;gap:4px;max-width:70%;pointer-events:none}
.bp-pastille>span{padding:6px 12px;border-radius:999px;background:rgba(18,12,9,.82);border:1px solid rgba(255,244,230,.35);color:#fff4e6;font-size:13px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.bp-pastille small{padding:3px 9px;border-radius:999px;background:rgba(18,12,9,.72);color:#fff4e6;font-size:11.5px;font-weight:700}
`;
