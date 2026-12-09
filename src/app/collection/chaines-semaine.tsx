"use client";

/**
 * ⭐ LES CHAÎNES DE LA SEMAINE, À L'ÉCRAN (`lib/direct/chaines-semaine.ts` ; `docs/univers/suite.md`, section 4.4 ;
 * maquette https://claude.ai/artifact/1Fei6WgHb3HMeocNfv47M5, validée le 9 décembre 2026).
 *
 * - une pastille dorée « ⭐ Chaînes de la semaine » juste après « Tout » dans la rangée des thèmes (pas d'onglet en bas) ;
 * - l'écran : le podium des chaînes que la maison a le plus aimées, puis la suite, sans aucun chiffre (les têtes de ceux
 *   qui les ont aimées, « et d'autres ») ;
 * - une chaîne touchée : sa meilleure vidéo de la semaine, qui l'a aimée, « ✓ Ta ❤️ l'a fait monter », « ⭐ Suivre la
 *   chaîne » (elle rejoint « Mes chaînes ») ;
 * - une carte dans le fil, une fois par jour, après la 8e vidéo ; une ligne de 3 s après un ❤️ ou un 👏.
 *
 * Moins de trois chaînes : rien de tout ça (le serveur rend une liste vide).
 */
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { vignetteYouTube } from "@/lib/direct/tele";
import { CHAINES_SEMAINE, PHRASES_CHAINES_SEMAINE as P, type ChaineDeLaSemaine, type TeteDeLaSemaine } from "@/lib/direct/chaines-semaine";

export type ChainesSemaineVues = { chaines: ChaineDeLaSemaine[]; jeunes: boolean };

/** Le classement, lu quand l'onglet est visible (le serveur le garde une heure : la lecture ne coûte presque rien). */
export function useChainesSemaine(actif: boolean): [ChainesSemaineVues, (cle: string) => void] {
  const [vues, setVues] = useState<ChainesSemaineVues>({ chaines: [], jeunes: false });
  useEffect(() => {
    if (!actif) return;
    let fini = false;
    void fetch("/api/direct/chaines-semaine", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { chaines?: ChaineDeLaSemaine[]; jeunes?: boolean } | null) => {
        if (!fini && j && Array.isArray(j.chaines)) setVues({ chaines: j.chaines, jeunes: j.jeunes === true });
      })
      .catch(() => undefined);
    return () => {
      fini = true;
    };
  }, [actif]);
  const suivie = useCallback((cle: string) => setVues((v) => ({ ...v, chaines: v.chaines.map((c) => (c.cle === cle ? { ...c, suivie: true } : c)) })), []);
  return [vues, suivie];
}

/** Les têtes de ceux qui ont aimé, puis « et d'autres ». */
function Tetes({ tetes, autres, petit }: { tetes: TeteDeLaSemaine[]; autres: boolean; petit?: boolean }) {
  if (!tetes.length) return null;
  return (
    <span className={`cs-tetes${petit ? " petit" : ""}`} data-tetes>
      <span className="cs-tetes-l">
        {tetes.map((t, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={t.src} alt={t.prenom} title={t.prenom} draggable={false} />
        ))}
      </span>
      {autres && <span className="cs-autres">{P.etDAutres}</span>}
    </span>
  );
}

/** La pastille dorée, juste après « Tout ». */
export function PastilleChainesSemaine({ onOuvrir }: { onOuvrir: () => void }) {
  return (
    <button type="button" className="cs-pastille" data-chaines-semaine-pastille onClick={onOuvrir}>
      {P.pastille}
      <style>{STYLES_PASTILLE}</style>
    </button>
  );
}

/** La carte du fil (une fois par jour, après la 8e vidéo de « Tout ») : le podium en petit. */
export function CarteChainesSemaine({ chaines, jour, onOuvrir }: { chaines: ChaineDeLaSemaine[]; jour: string; onOuvrir: () => void }) {
  const podium = chaines.slice(0, 3);
  // (une fois par jour : vue aujourd'hui, elle ne reviendra que demain)
  useEffect(() => {
    try {
      window.localStorage.setItem(CHAINES_SEMAINE.cleCarte, jour);
    } catch {
      /* (navigation privée : elle reviendra) */
    }
  }, [jour]);
  if (podium.length < 3) return null;
  return (
    <section className="cs-carte" data-chaines-semaine-carte>
      <strong className="cs-carte-t">{P.carteTitre}</strong>
      <span className="cs-carte-s">{P.carteTexte}</span>
      <ol className="cs-carte-l">
        {podium.map((c, i) => (
          <li key={c.cle}>
            <span className="cs-medaille" aria-hidden="true">
              {P.rang(i)}
            </span>
            <span className="cs-carte-v" style={{ backgroundImage: `url(${vignetteYouTube(c.meilleure.id)})` }} />
            <span className="cs-carte-n">{c.nom}</span>
          </li>
        ))}
      </ol>
      <button type="button" className="cs-bouton" onClick={onOuvrir}>
        {P.carteVoir}
      </button>
      <style>{STYLES_ECRAN}</style>
    </section>
  );
}

/** La ligne de 3 s après un ❤️ ou un 👏 : « ⭐ Ta ❤️ compte pour … cette semaine ». */
export function LigneChaineCompte({ texte }: { texte: string }) {
  return (
    <div className="cs-ligne" role="status" data-chaines-semaine-ligne>
      {texte}
      <style>{STYLES_PASTILLE}</style>
    </div>
  );
}

/**
 * L'écran, par-dessus tout : le podium, la suite ; une chaîne touchée, sa meilleure vidéo. `dansLeFil` : la vidéo est au
 * fil aujourd'hui (« ▶ La voir dans le fil ») ; sinon, sa vignette seulement.
 */
export function EcranChainesSemaine({ vues, dansLeFil, onVoir, onSuivie, onFermer }: { vues: ChainesSemaineVues; dansLeFil: (id: string) => boolean; onVoir: (id: string) => void; onSuivie: (cle: string) => void; onFermer: () => void }) {
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [suivre, setSuivre] = useState<{ cle: string; etat: "envoi" | "fait" | "erreur"; texte?: string } | null>(null);
  useEffect(() => {
    const echap = (e: KeyboardEvent) => e.key === "Escape" && (ouverte ? setOuverte(null) : onFermer());
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [ouverte, onFermer]);
  const c = vues.chaines.find((x) => x.cle === ouverte) ?? null;
  const suivreLaChaine = async (x: ChaineDeLaSemaine) => {
    setSuivre({ cle: x.cle, etat: "envoi" });
    const r = await fetch("/api/direct/chaines", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "suivre", video: x.meilleure.id }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (r?.ok && j?.ok) {
      setSuivre({ cle: x.cle, etat: "fait" });
      onSuivie(x.cle);
    } else setSuivre({ cle: x.cle, etat: "erreur", texte: j?.error || "Ça n’a pas marché. Réessaie dans un instant." });
  };
  const podium = vues.chaines.slice(0, 3);
  const suite = vues.chaines.slice(3);
  // (le podium : la deuxième à gauche, la première au centre, la troisième à droite)
  const ordrePodium = [1, 0, 2].filter((i) => podium[i]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="cs-ecran" role="dialog" aria-modal="true" aria-label={P.titre} data-chaines-semaine>
      <div className="cs-haut">
        {c ? (
          <button type="button" className="cs-retour" onClick={() => setOuverte(null)}>
            {P.retour}
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="cs-fermer" aria-label={P.fermer} onClick={onFermer}>
          ✕
        </button>
      </div>
      {!c ? (
        <div className="cs-corps" data-podium>
          <h2 className="cs-titre">{P.titre}</h2>
          <p className="cs-sous">{vues.jeunes ? P.sousTitreJeunes : P.sousTitre}</p>
          <div className="cs-podium">
            {ordrePodium.map((i) => {
              const x = podium[i];
              return (
                <button key={x.cle} type="button" className={`cs-marche m${i + 1}`} data-chaine={x.cle} onClick={() => setOuverte(x.cle)}>
                  <span className="cs-v" style={{ backgroundImage: `url(${vignetteYouTube(x.meilleure.id)})` }}>
                    <span className="cs-medaille">{P.rang(i)}</span>
                  </span>
                  <strong className="cs-nom">{x.nom}</strong>
                  <Tetes tetes={x.tetes.slice(0, 3)} autres={x.autres || x.tetes.length > 3} petit />
                  {x.moi && <span className="cs-moi">❤️</span>}
                  <span className="cs-socle" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          {suite.length > 0 && (
            <>
              <h3 className="cs-rubrique">{P.laSuite}</h3>
              <ul className="cs-suite">
                {suite.map((x) => (
                  <li key={x.cle}>
                    <button type="button" className="cs-ligne-chaine" data-chaine={x.cle} onClick={() => setOuverte(x.cle)}>
                      <span className="cs-v petite" style={{ backgroundImage: `url(${vignetteYouTube(x.meilleure.id)})` }} />
                      <span className="cs-ligne-t">
                        <strong>{x.nom}</strong>
                        <Tetes tetes={x.tetes} autres={x.autres} petit />
                      </span>
                      {x.moi && <span className="cs-moi">❤️</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ) : (
        <div className="cs-corps" data-chaine-ouverte={c.cle}>
          <h2 className="cs-titre">{c.nom}</h2>
          <p className="cs-sous">{P.meilleure}</p>
          <div className="cs-grande" style={{ backgroundImage: `url(${vignetteYouTube(c.meilleure.id)})` }} />
          {c.meilleure.titre && <p className="cs-titre-video">« {c.meilleure.titre} »</p>}
          {dansLeFil(c.meilleure.id) && (
            <button type="button" className="cs-bouton" data-voir onClick={() => onVoir(c.meilleure.id)}>
              {P.laRevoir}
            </button>
          )}
          {c.meilleure.tetes.length > 0 && (
            <div className="cs-aimee">
              <span>{P.aimeePar}</span>
              <Tetes tetes={c.meilleure.tetes} autres={c.meilleure.autres} />
            </div>
          )}
          {c.moi && (
            <p className="cs-ta" data-ta-reaction>
              {P.taReaction}
            </p>
          )}
          {c.suivie ? (
            <p className="cs-suivie" data-suivie>
              {suivre?.cle === c.cle && suivre.etat === "fait" ? P.suivieJuste : P.suivie}
            </p>
          ) : (
            <button type="button" className="cs-bouton or" data-suivre disabled={suivre?.cle === c.cle && suivre.etat === "envoi"} onClick={() => void suivreLaChaine(c)}>
              {suivre?.cle === c.cle && suivre.etat === "envoi" ? P.suivreEnCours : P.suivre}
            </button>
          )}
          {suivre?.cle === c.cle && suivre.etat === "erreur" && <p className="cs-erreur">{suivre.texte}</p>}
        </div>
      )}
      <style>{STYLES_ECRAN}</style>
    </div>,
    document.body,
  );
}

const STYLES_PASTILLE = `
.cs-pastille{flex:none;border:1px solid rgba(255,206,84,.75)!important;background:linear-gradient(135deg,#ffe08a,#f2b630)!important;color:#3b2700!important;font-weight:800;box-shadow:0 0 0 0 rgba(255,206,84,.5);animation:cs-luit 3.2s ease-in-out infinite}
@keyframes cs-luit{0%,100%{box-shadow:0 0 0 0 rgba(255,206,84,0)}50%{box-shadow:0 0 14px 2px rgba(255,206,84,.45)}}
@media (prefers-reduced-motion:reduce){.cs-pastille{animation:none}}
.cs-ligne{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:60;max-width:min(92vw,420px);padding:10px 16px;border-radius:999px;background:rgba(28,20,4,.92);color:#ffe08a;font:700 14px/1.3 system-ui,sans-serif;text-align:center;border:1px solid rgba(255,206,84,.5);box-shadow:0 8px 24px rgba(0,0,0,.35);animation:cs-ligne 3s ease both;pointer-events:none}
@keyframes cs-ligne{0%{opacity:0;transform:translate(-50%,10px)}12%,85%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-6px)}}
`;

const STYLES_ECRAN = `
.cs-ecran{position:fixed;inset:0;z-index:80;overflow-y:auto;background:radial-gradient(120% 60% at 50% 0%,#3a2a06 0%,#15110a 55%,#0d0b08 100%);color:#fff7e0;font-family:system-ui,sans-serif;padding:calc(10px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom));animation:cs-entre .28s ease both}
@keyframes cs-entre{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.cs-ecran{animation:none}}
.cs-haut{display:flex;justify-content:space-between;align-items:center;max-width:560px;margin:0 auto}
.cs-fermer,.cs-retour{background:rgba(255,255,255,.1);border:0;color:inherit;border-radius:999px;padding:8px 14px;font:600 15px system-ui,sans-serif;cursor:pointer}
.cs-corps{max-width:560px;margin:0 auto}
.cs-titre{margin:10px 0 4px;font-size:24px;font-weight:900;color:#ffd96a;text-align:center}
.cs-sous{margin:0 0 18px;text-align:center;font-size:14px;opacity:.8}
.cs-podium{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-items:end}
.cs-marche{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:0;color:inherit;cursor:pointer;padding:0;animation:cs-monte .5s cubic-bezier(.2,1.3,.5,1) both}
.cs-marche.m1{animation-delay:.25s}.cs-marche.m2{animation-delay:.1s}.cs-marche.m3{animation-delay:.4s}
@keyframes cs-monte{from{opacity:0;transform:translateY(30px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.cs-marche{animation:none}}
.cs-v{position:relative;display:block;width:100%;aspect-ratio:16/9;border-radius:12px;background:#222 center/cover;box-shadow:0 6px 18px rgba(0,0,0,.45)}
.cs-marche.m1 .cs-v{border:2px solid #ffd24a;box-shadow:0 0 22px rgba(255,210,74,.45)}
.cs-v.petite{width:88px;flex:none}
.cs-medaille{position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-size:26px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}
.cs-nom{font-size:13px;line-height:1.2;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cs-socle{display:block;width:100%;border-radius:10px 10px 4px 4px;background:linear-gradient(#ffdf7e,#c98f12)}
.cs-marche.m1 .cs-socle{height:58px}.cs-marche.m2 .cs-socle{height:38px;background:linear-gradient(#eef1f5,#9aa3ad)}.cs-marche.m3 .cs-socle{height:26px;background:linear-gradient(#f3c39a,#a8652e)}
.cs-moi{font-size:14px}
.cs-tetes{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center}
.cs-tetes-l{display:inline-flex}
.cs-tetes-l img{width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:top;background:#3a3123;border:2px solid #15110a;margin-left:-8px}
.cs-tetes-l img:first-child{margin-left:0}
.cs-tetes.petit .cs-tetes-l img{width:26px;height:26px}
.cs-autres{font-size:12px;opacity:.75}
.cs-rubrique{margin:22px 0 8px;font-size:15px;opacity:.85}
.cs-suite{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.cs-ligne-chaine{width:100%;display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:8px;color:inherit;text-align:left;cursor:pointer}
.cs-ligne-t{flex:1;display:flex;flex-direction:column;gap:4px;align-items:flex-start;min-width:0}
.cs-ligne-t strong{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.cs-ligne-t .cs-tetes{justify-content:flex-start}
.cs-grande{width:100%;aspect-ratio:16/9;border-radius:16px;background:#222 center/cover;box-shadow:0 10px 28px rgba(0,0,0,.5)}
.cs-titre-video{margin:10px 0;font-size:15px;line-height:1.35}
.cs-aimee{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:14px 0}
.cs-aimee>span:first-child{font-size:14px;opacity:.8}
.cs-ta{margin:8px 0;color:#ffd96a;font-weight:800}
.cs-suivie{margin:14px 0;color:#bdf5c8;font-weight:700}
.cs-erreur{margin:8px 0;color:#ffb4a8;font-size:14px}
.cs-bouton{display:block;width:100%;margin:12px 0 0;padding:13px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:inherit;font:800 15px system-ui,sans-serif;cursor:pointer}
.cs-bouton.or{background:linear-gradient(135deg,#ffe08a,#f2b630);color:#3b2700;border-color:transparent}
.cs-bouton:disabled{opacity:.6}
.cs-carte{margin:10px 0;padding:14px;border-radius:18px;background:linear-gradient(160deg,#3a2a06,#16110a);color:#fff7e0;border:1px solid rgba(255,206,84,.35);font-family:system-ui,sans-serif}
.cs-carte-t{display:block;font-size:17px;color:#ffd96a}
.cs-carte-s{display:block;font-size:13px;opacity:.8;margin:2px 0 10px}
.cs-carte-l{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.cs-carte-l li{position:relative;display:flex;flex-direction:column;gap:4px}
.cs-carte-l .cs-medaille{top:-8px;font-size:20px;z-index:1}
.cs-carte-v{display:block;width:100%;aspect-ratio:16/9;border-radius:10px;background:#222 center/cover}
.cs-carte-n{font-size:12px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
