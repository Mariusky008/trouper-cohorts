"use client";

/**
 * 🤝 (lot PC8, maquette écran 9) LA RENCONTRE DU JOUR, ASSISE SUR LE FOND.
 *
 * La même rencontre (une par jour, entre adultes, une vidéo du jour de votre passion commune, leurs VRAIS mots du jour :
 * `lib/direct/rencontre-serveur.ts`), au format de la photo commentée : le décor de la passion fait la photo, l'autre est
 * assis à gauche sur le bord bas avec sa réplique, ta figurine s'assoit à droite (ou sa place attend : « Et toi ? »).
 * Puis « On continue ? » : oui des deux côtés, la scène reste ouverte dans « Mes scènes » et vous continuez à vous
 * répondre. Personne ne sait jamais que l'autre a dit non.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { imageDecorVide } from "@/lib/direct/scene-du-jour";
import { PHRASES_RENCONTRE as R, PHRASES_SUITE as S, type QuiRencontre, type RencontreVue, type RencontresVues } from "@/lib/direct/rencontre";
import { Ecouter, FigurineAuBord } from "./fil-photos";
import { Repondre } from "../rencontre";

const ROUTE = "/api/direct/rencontre-du-jour";
async function poster(corps: Record<string, unknown>): Promise<{ rencontre?: RencontreVue; error?: string }> {
  try {
    const r = await fetch(ROUTE, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corps) });
    const j = (await r.json().catch(() => ({}))) as { rencontre?: RencontreVue; error?: string };
    return r.ok ? j : { error: j.error || "Ce n’est pas parti. Réessaie." };
  } catch {
    return { error: "Pas de réseau. Réessaie." };
  }
}

const acteur = (q: QuiRencontre) => ({ assis: q.rushes.assis ?? null, debout: q.rushes.assis ? null : (q.rushes.parle ?? q.rushes.repos ?? null), figurine: q.image });

/** Une rencontre assise. `continuee` : vue depuis « Mes scènes » (on la retrouve par la clé de l'autre et le jour). */
export function RencontreAssise({ r, continuee, onChange }: { r: RencontreVue; continuee?: boolean; onChange: (r: RencontreVue) => void }) {
  const [repondre, setRepondre] = useState(false);
  const [lire, setLire] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const ou = continuee || r.recue ? { de: r.lui.cle, jour: r.jour } : {};
  const agir = async (corps: Record<string, unknown>) => {
    if (occupe) return false;
    setOccupe(true);
    setErreur("");
    const j = await poster({ ...corps, ...ou });
    setOccupe(false);
    if (j.error || !j.rencontre) {
      setErreur(j.error || "Ce n’est pas parti. Réessaie.");
      return false;
    }
    onChange(j.rencontre);
    return true;
  };
  // (ping-pong : la dernière phrase de chacun prend la place de sa réplique du jour)
  // (🎤 sa vraie voix, si elle a été dite : sur sa dernière réplique, sinon sur sa réplique du jour)
  const derLui = r.reponses.filter((x) => x.de === "lui").at(-1);
  const derMoi = r.reponses.filter((x) => x.de === "moi").at(-1);
  const sienne = derLui?.phrase ?? r.lui.replique.texte;
  const mienne = derMoi?.phrase ?? r.moi.replique?.texte ?? "";
  const voixLui = derLui ? derLui.voix : r.lui.replique.voix;
  const voixMoi = derMoi ? derMoi.voix : r.moi.replique?.voix;
  const suite = r.suite ?? { oui: null, ensemble: false };
  const [c1, c2] = r.video.camps;
  return (
    <article className="pcm-carte rca" data-rencontre-assise>
      <header className="rca-tete">
        <strong>{continuee ? `🤝 ${r.lui.prenom}` : r.recue ? R.titreRecue(r.lui.prenom) : R.titre}</strong>
        <small>{R.passion(r.video.e, r.video.passion)}</small>
      </header>
      <div className="pcm-photo avec-invite">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pcm-img" src={imageDecorVide(r.decor)} alt="" />
        <div className="rca-carton">
          <small>{R.sujet}</small>
          <b>{r.video.titre}</b>
          {r.video.question && <span>{r.video.question}</span>}
        </div>
        <p className="pcm-bulle pcm-bulle-auteur">
          {voixLui && <Ecouter key={voixLui.src} voix={{ url: voixLui.src, duree: voixLui.duree }} />}
          {sienne}
          {!r.reponses.some((x) => x.de === "lui") && <small className="rca-source">{R.source[r.lui.replique.source]}</small>}
        </p>
        <FigurineAuBord f={acteur(r.lui)} cote="gauche" largeur="30%" />
        {mienne ? (
          <span className="pcm-invite">
            <p className="pcm-bulle pcm-bulle-invite">
              {voixMoi && <Ecouter key={voixMoi.src} voix={{ url: voixMoi.src, duree: voixMoi.duree }} />}
              {mienne}
            </p>
            <FigurineAuBord f={acteur(r.moi)} cote="droite" largeur="30%" />
          </span>
        ) : (
          <span className="rca-place" aria-label={S.taPlace}>
            <small>{S.taPlace}</small>
          </span>
        )}
        {r.rireEnsemble ? (
          <span className="rca-ensemble rca-rire" data-rire-ensemble={r.rireEnsemble.t}>
            {R.rireEnsemble(r.rireEnsemble.t)}
          </span>
        ) : (
          r.ensemble && <span className="rca-ensemble">{r.ensemble === "meme-camp" ? R.memeCamp : R.deuxCamps}</span>
        )}
      </div>
      {!mienne && (
        <div className="rca-et-toi">
          <b>{R.etToi}</b>
          <div>
            <button type="button" onClick={() => void agir({ action: "camp", camp: 1 })} disabled={occupe}>
              {c1}
            </button>
            <button type="button" onClick={() => void agir({ action: "camp", camp: 2 })} disabled={occupe}>
              {c2}
            </button>
          </div>
        </div>
      )}
      <div className="pcm-actions">
        {mienne && (
          <button type="button" className="pcm-asseoir" onClick={() => setRepondre((x) => !x)}>
            {R.repondre}
          </button>
        )}
        {r.reponses.length > 0 && (
          <button type="button" className="pcm-asseoir pcm-discret" onClick={() => setLire((x) => !x)}>
            ≡ Tout lire
          </button>
        )}
      </div>
      {lire && (
        <ul className="pcm-tout">
          <li className="pcm-ligne">
            <b>{r.lui.prenom}</b>
            <span>{r.lui.replique.texte}</span>
          </li>
          {r.moi.replique && (
            <li className="pcm-ligne">
              <b>Toi</b>
              <span>{r.moi.replique.texte}</span>
            </li>
          )}
          {r.reponses.map((x, i) => (
            <li key={i} className="pcm-ligne">
              <b>{x.de === "moi" ? "Toi" : r.lui.prenom}</b>
              <span>{x.phrase}</span>
            </li>
          ))}
        </ul>
      )}
      {repondre && (
        <Repondre
          r={r}
          ou={ou}
          onFermer={() => setRepondre(false)}
          onFini={(x) => {
            setRepondre(false);
            onChange(x);
          }}
        />
      )}
      {mienne && !continuee && (
        <div className="rca-suite">
          {suite.ensemble ? (
            <p className="pcm-juste">{S.ensemble(r.lui.prenom)}</p>
          ) : suite.oui === null ? (
            <>
              <strong>{S.question(r.lui.prenom)}</strong>
              <div className="rca-suite-boutons">
                <button type="button" className="oui" onClick={() => void agir({ action: "continuer", oui: true })} disabled={occupe}>
                  {S.oui}
                </button>
                <button type="button" onClick={() => void agir({ action: "continuer", oui: false })} disabled={occupe}>
                  {S.non}
                </button>
              </div>
              <small>{S.aide}</small>
            </>
          ) : (
            <>
              <strong>{suite.oui ? S.ditOui : S.ditNon}</strong>
              <small>{suite.oui ? S.ditOuiAide(r.lui.prenom) : S.ditNonAide(r.lui.prenom)}</small>
            </>
          )}
        </div>
      )}
      {erreur && <p className="pcm-erreur" role="alert">{erreur}</p>}
      {!continuee && <small className="rca-pied">{S.pied}</small>}
    </article>
  );
}

/** En haut du fil : sa rencontre du jour, et celles où l'autre lui a répondu (aujourd'hui et hier). */
export function RencontresAssises({ visible }: { visible: boolean }) {
  const [etat, setEtat] = useState<RencontresVues | null>(null);
  const lu = useRef(0);
  const lire = useCallback(async () => {
    lu.current = Date.now();
    const j = (await fetch(ROUTE, { cache: "no-store" })
      .then((x) => (x.ok ? x.json() : null))
      .catch(() => null)) as RencontresVues | null;
    if (j) setEtat(j);
  }, []);
  useEffect(() => {
    if (!visible || Date.now() - lu.current < 30_000) return;
    const t = window.setTimeout(() => void lire(), 0);
    return () => window.clearTimeout(t);
  }, [visible, lire]);
  if (!etat || etat.non) return null;
  const toutes = [...(etat.rencontre ? [etat.rencontre] : []), ...etat.recues];
  const remplacer = (x: RencontreVue) =>
    setEtat((e) => (!e ? e : x.recue ? { ...e, recues: e.recues.map((y) => (y.id === x.id && y.jour === x.jour ? x : y)) } : { ...e, rencontre: x }));
  return (
    <>
      {toutes.map((r) => (
        <RencontreAssise key={`${r.jour}-${r.id}`} r={r} onChange={remplacer} />
      ))}
    </>
  );
}

/** Pour « Mes scènes » : ses rencontres continuées (oui des deux côtés). */
export function useRencontresContinuees(actif: boolean): [RencontreVue[], (r: RencontreVue) => void] {
  const [l, setL] = useState<RencontreVue[]>([]);
  useEffect(() => {
    if (!actif) return;
    let fini = false;
    fetch(`${ROUTE}?suites=1`, { cache: "no-store" })
      .then((x) => (x.ok ? x.json() : null))
      .then((j: { suites?: RencontreVue[] } | null) => !fini && j?.suites && setL(j.suites))
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [actif]);
  return [l, (r) => setL((x) => x.map((y) => (y.id === r.id && y.jour === r.jour ? r : y)))];
}

export { STYLES_RENCONTRE } from "../rencontre";
export const STYLES_RENCONTRE_ASSISE = `
.rca-tete{display:flex;flex-direction:column;gap:1px}
.rca-tete strong{font-size:16px}
.rca-tete small{font-size:12.5px;color:#cdb8a4}
.rca-carton{position:absolute;left:3%;right:3%;top:3%;z-index:3;display:flex;flex-direction:column;gap:2px;padding:9px 12px;border-radius:14px;background:rgba(18,12,9,.84);color:#fff4e6}
.rca-carton small{font-size:11.5px;font-weight:800;color:#f5a23a}
.rca-carton b{font-size:14.5px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rca-carton span{font-size:12.5px;color:#ffb3d6;font-weight:700}
.rca-source{display:block;margin-top:3px;font-size:11px;font-weight:700;color:#7a5b4d}
.rca-place{position:absolute;right:4%;bottom:-6px;width:26%;aspect-ratio:2 / 3;border:2px dashed #fff4e6;border-radius:40px 40px 12px 12px;background:rgba(18,12,9,.45);display:flex;align-items:flex-end;justify-content:center;padding-bottom:10px;box-sizing:border-box;z-index:2}
.rca-place small{font-size:12px;font-weight:800}
.rca-ensemble{position:absolute;left:50%;bottom:30%;transform:translateX(-50%);z-index:3;padding:6px 14px;border-radius:999px;background:#120c09;color:#fff4e6;font-size:14px;font-weight:800;white-space:nowrap}
.rca-rire{background:#ff2e7e;white-space:normal;text-align:center;max-width:86%}
.rca-et-toi{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:18px;background:#1c1411;text-align:center}
.rca-et-toi div{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.rca-et-toi button{min-height:44px;padding:9px 15px;border-radius:999px;border:0;background:#ff2e9a;color:#fff;font:inherit;font-weight:800;cursor:pointer}
.rca-et-toi button + button{background:#3d6bff}
.rca-suite{display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:20px;background:#1c1411;border:1px solid rgba(255,196,140,.14)}
.rca-suite strong{font-size:16px}
.rca-suite small{font-size:12.5px;color:#cdb8a4;line-height:1.4}
.rca-suite-boutons{display:flex;gap:8px}
.rca-suite-boutons button{flex:1;min-height:50px;border-radius:999px;border:1px solid rgba(255,196,140,.14);background:#261b16;color:#fff4e6;font:inherit;font-size:15px;font-weight:800;cursor:pointer}
.rca-suite-boutons button.oui{border:0;background:#ff2e9a;color:#fff}
.rca-pied{font-size:11.5px;color:#cdb8a4;text-align:center;line-height:1.4}
`;
