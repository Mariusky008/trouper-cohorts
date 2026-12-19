"use client";
/**
 * ⭐ (lot R5) « MES MOMENTS FORTS » : l'étagère de Ma maison (les couvertures debout, « Tout voir › »), la bibliothèque
 * (à la une, les séries, la figurine qui raconte en « Bientôt ») et la page d'une série (ses épisodes numérotés, lus dans
 * la liste). `src/lib/direct/moments-forts.ts` ; maquette validée le 5 décembre 2026,
 * https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r5. À moi seul ; rien tant que je n'ai pas d'épisode.
 */
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { EpisodeDuel } from "./episode-duel";
import { dureeDeLEpisode, plansDeLEpisode, titreDeLEpisode, type DebatTermine, type GroupeEpisodes } from "@/lib/direct/episode-duel";
import { PHRASES_MF as P, aLaUne, categories, couvertures, depuis, laSalle, mentionCourte, numeroDans, quandEpisode, quandLu, verdictCourt } from "@/lib/direct/moments-forts";
import { PHRASES_POTES as PP } from "@/lib/direct/potes-duel";
import { minuteFrise } from "@/lib/direct/frise";

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const titreDe = (d: DebatTermine) => d.titre || d.duel.titre || titreDeLEpisode(d.duel);
const dureeDe = (d: DebatTermine) => minuteFrise(dureeDeLEpisode(plansDeLEpisode(d.duel, d.salle)));
const moiDe = (d: DebatTermine) => (d.duel.a.moi ? d.duel.a : d.duel.b!);
const autreDe = (d: DebatTermine) => (d.duel.a.moi ? d.duel.b! : d.duel.a);

function Rond({ src, prenom, taille }: { src: string | null; prenom: string; taille: number }) {
  return (
    <span className="mf-rond" style={{ width: taille, height: taille }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" draggable={false} /> : <b>{(prenom.trim()[0] ?? "?").toUpperCase()}</b>}
    </span>
  );
}

/** Une couverture d'épisode : le titre de la vidéo, les deux têtes, VS. */
function Couverture({ d, hauteur, titre = true, classe = "" }: { d: DebatTermine; hauteur: number; titre?: boolean; classe?: string }) {
  const t = Math.round(hauteur * 0.26);
  return (
    <span className={`mf-cv ${classe}`} style={{ height: hauteur }}>
      {titre && (
        <span className="mf-cv-titre" style={{ fontSize: Math.max(11, Math.round(hauteur / 8)) }}>
          {titreDe(d)}
        </span>
      )}
      <span className="mf-cv-g">
        <Rond src={moiDe(d).figurine} prenom={moiDe(d).prenom} taille={t} />
      </span>
      {hauteur >= 80 && (
        <span className="mf-cv-vs" style={{ bottom: 8 + t / 2 - 9 }}>
          VS
        </span>
      )}
      <span className="mf-cv-d">
        <Rond src={autreDe(d).figurine} prenom={autreDe(d).prenom} taille={t} />
      </span>
    </span>
  );
}

type Ouvert = { d: DebatTermine; numero: number };

/** La page d'une série : ses épisodes, du plus récent au premier. */
function PageSerie({ g, onLire, onRetour }: { g: GroupeEpisodes; onLire: (o: Ouvert) => void; onRetour: () => void }) {
  const [menu, setMenu] = useState(false);
  const [maintenant] = useState(() => Date.now());
  const d0 = g.episodes[0];
  return (
    <div className="mf-serie" data-serie={g.avec.q}>
      <div className="mf-hero">
        <Rond src={d0 ? moiDe(d0).figurine : null} prenom={g.moi} taille={92} />
        <Rond src={g.avec.figurine} prenom={g.avec.prenom} taille={92} />
        <b>{`${g.moi} et ${g.avec.prenom}`}</b>
        <small>{`${P.nEpisodes(g.episodes.length)} · ${depuis(g)}`}</small>
      </div>
      <div className="mf-serie-barre">
        <button type="button" className="mf-pill" data-retour-bibliotheque onClick={onRetour}>
          {P.retour}
        </button>
        <button type="button" className="mf-pill" data-cadre-serie aria-expanded={menu} onClick={() => setMenu((x) => !x)}>
          {P.cadre}
        </button>
      </div>
      {menu && (
        <div className="mf-menu" role="menu" data-menu-cadre>
          <span className="la" role="menuitemradio" aria-checked="true">
            {P.cadreVousDeux}
            <small>{P.parDefaut}</small>
          </span>
          <span role="menuitemradio" aria-checked="false" aria-disabled="true">
            {P.cadreProches}
            <small>{P.accord(g.avec.prenom)}</small>
          </span>
          <span role="menuitemradio" aria-checked="false" aria-disabled="true">
            {P.cadreTous}
            <small>{P.accord(g.avec.prenom)}</small>
          </span>
        </div>
      )}
      <ol className="mf-liste">
        {g.episodes.map((d) => {
          const n = numeroDans(g, d.duel.id);
          return (
            <li key={d.duel.id}>
              <button type="button" className="mf-ep" data-episode-serie={n} onClick={() => onLire({ d, numero: n })}>
                <Couverture d={d} hauteur={66} />
                <span>
                  <b>{P.episode(n, titreDe(d))}</b>
                  <small>{P.ligne(cap(quandLu(quandEpisode(d), maintenant)), dureeDe(d), verdictCourt(d), mentionCourte(d))}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** La bibliothèque : à la une, les séries, « Bientôt ». */
function Bibliotheque({ groupes, onLire, onFermer }: { groupes: GroupeEpisodes[]; onLire: (o: Ouvert) => void; onFermer: () => void }) {
  const [serie, setSerie] = useState<string | null>(null);
  const [maintenant] = useState(() => Date.now());
  const une = aLaUne(groupes);
  const cats = categories(groupes);
  const g = serie ? groupes.find((x) => x.avec.q === serie) : null;
  return createPortal(
    <div className="mf-fond" role="dialog" aria-label={P.titre} data-bibliotheque>
      <style>{STYLES_MF}</style>
      <button type="button" className="mf-fermer" aria-label={P.fermer} data-fermer-bibliotheque onClick={onFermer}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      {g ? (
        <PageSerie g={g} onLire={onLire} onRetour={() => setSerie(null)} />
      ) : (
        <div className="mf-biblio">
          <header>
            <b>{P.titre}</b>
            <small>{P.sous}</small>
          </header>
          {/* (une seule catégorie ne trie rien : les puces viennent à partir de deux) */}
          {cats.length > 1 && (
            <div className="mf-puces">
              <span className="mf-pill la">{P.tout}</span>
              {cats.map((c) => (
                <span key={c} className="mf-pill">
                  {P[c]}
                </span>
              ))}
            </div>
          )}
          {une && (
            <section className="mf-une" data-a-la-une={une.d.duel.id}>
              <button type="button" className="mf-une-cv" data-lire-une onClick={() => onLire(une)}>
                <Couverture d={une.d} hauteur={200} />
                <span className="mf-une-ep">{P.aLaUne(une.numero, une.g.moi, une.g.avec.prenom)}</span>
                {verdictCourt(une.d) && <span className="mf-une-verdict">{verdictCourt(une.d)}</span>}
                <span className="mf-lire">{P.lire(dureeDe(une.d))}</span>
              </button>
              <p className="mf-meta">
                <Rond src={moiDe(une.d).figurine} prenom={une.g.moi} taille={22} />
                <Rond src={une.g.avec.figurine} prenom={une.g.avec.prenom} taille={22} />
                <span>{P.meta(une.g.avec.prenom, quandLu(quandEpisode(une.d), maintenant), laSalle(une.d))}</span>
                <span className="mf-pill prive" data-prive>
                  {P.vousDeux}
                </span>
              </p>
              {/* (🗳️ lot L3 : « Et tes potes ? » du dernier épisode — aux deux joueurs seulement) */}
              {typeof une.d.salle.potes?.total === "number" && (
                <small className="mf-potes" data-potes-etagere={une.d.salle.potes.ouvert ? "ouvert" : "ferme"}>
                  {PP.compteur(une.d.salle.potes.total)}
                </small>
              )}
            </section>
          )}
          <section className="mf-section">
            <b>{P.series}</b>
            <small>{P.seriesSous}</small>
            <div className="mf-rang">
              {groupes.map((x) => (
                <button key={x.avec.q} type="button" className="mf-pile-serie" data-ouvrir-serie={x.avec.q} onClick={() => setSerie(x.avec.q)}>
                  <span className="mf-pile">
                    {x.episodes.length > 2 && <Couverture d={x.episodes[2]} hauteur={110} titre={false} classe="d2" />}
                    {x.episodes.length > 1 && <Couverture d={x.episodes[1]} hauteur={110} titre={false} classe="d1" />}
                    <Couverture d={x.episodes[0]} hauteur={110} />
                  </span>
                  <b data-nom-paire>{`${x.moi} et ${x.avec.prenom}`}</b>
                  <small>{`${P.nEpisodes(x.episodes.length)} · ${P.vousDeux}`}</small>
                </button>
              ))}
            </div>
          </section>
          <div className="mf-bientot" data-bientot-raconte>
            {une && <Rond src={moiDe(une.d).figurine} prenom={une.g.moi} taille={46} />}
            <span>
              <b>{P.bientotTitre}</b>
              <small>{P.bientotSous}</small>
            </span>
            <em>{P.bientot}</em>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}

/** ⭐ L'étagère de Ma maison : les couvertures debout, « Tout voir › ». */
/** (`vide` : ce qu'on montre quand il n'y en a aucun, une fois la liste lue — la feuille de Ma maison ; sans lui, rien) */
export function MesMomentsForts({ vide }: { vide?: ReactNode } = {}) {
  const [groupes, setGroupes] = useState<GroupeEpisodes[] | null>(null);
  const [ouvert, setOuvert] = useState<Ouvert | null>(null);
  const [biblio, setBiblio] = useState(false);
  useEffect(() => {
    let fini = false;
    void fetch("/api/direct/fil-videos?episodes=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { groupes?: GroupeEpisodes[] } | null) => !fini && setGroupes(Array.isArray(j?.groupes) ? j.groupes : []))
      .catch(() => !fini && setGroupes([]));
    return () => {
      fini = true;
    };
  }, []);
  if (!groupes) return null;
  if (!groupes.length) return vide ? <>{vide}</> : null;
  return (
    <section className="mf-etagere" data-moments-forts aria-label={P.titre}>
      <style>{STYLES_MF}</style>
      <header>
        <b>{P.titre}</b>
        <button type="button" className="mf-tout-voir" data-tout-voir onClick={() => setBiblio(true)}>
          {P.toutVoir}
        </button>
      </header>
      <div className="mf-debout">
        {couvertures(groupes).map((x) => (
          <button key={x.d.duel.id} type="button" className="mf-debout-cv" data-episode-etagere={x.d.duel.id} aria-label={`${P.episode(x.numero, titreDe(x.d))}`} onClick={() => setOuvert(x)}>
            <Couverture d={x.d} hauteur={124} />
          </button>
        ))}
      </div>
      <i className="mf-planche" aria-hidden="true" />
      {biblio && <Bibliotheque groupes={groupes} onLire={setOuvert} onFermer={() => setBiblio(false)} />}
      {ouvert && <EpisodeDuel duel={ouvert.d.duel} salle={ouvert.d.salle} numero={ouvert.numero} onFermer={() => setOuvert(null)} />}
    </section>
  );
}

const STYLES_MF = `
.mf-etagere{position:relative;display:flex;flex-direction:column;gap:10px;width:100%;max-width:440px;margin:14px auto 0;padding:0 4px 14px;box-sizing:border-box;text-align:left;color:#fff4e6}
.mf-etagere header{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.mf-etagere header b{font-size:18px;font-weight:800}
.mf-tout-voir{min-height:44px;padding:0 6px;border:0;background:transparent;color:#f5a23a;font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.mf-debout{display:flex;align-items:flex-end;gap:10px;overflow-x:auto;padding:4px 4px 0;scrollbar-width:none}
.mf-debout-cv{flex:none;width:96px;padding:0;border:0;background:transparent;cursor:pointer;transform-origin:50% 100%;transition:transform .2s}
.mf-debout-cv:nth-child(2n){transform:rotate(-2deg)}
.mf-debout-cv:active{transform:translateY(-4px)}
.mf-planche{display:block;height:10px;margin:-6px 0 0;border-radius:4px;background:linear-gradient(#6b4630,#3d2619);box-shadow:0 6px 12px rgba(0,0,0,.45)}
.mf-cv{position:relative;display:block;width:100%;box-sizing:border-box;border-radius:12px;overflow:hidden;background:radial-gradient(circle at 25% 75%,rgba(255,46,154,.35),transparent 60%),radial-gradient(circle at 80% 75%,rgba(122,162,255,.3),transparent 60%),#120c09;border:1px solid rgba(255,196,140,.2);box-shadow:0 8px 18px rgba(0,0,0,.45)}
.mf-cv-titre{position:absolute;left:8px;right:8px;top:8px;font-weight:900;line-height:1;text-transform:uppercase;color:#fff4e6;overflow-wrap:anywhere;text-align:left}
.mf-cv-g,.mf-cv-d{position:absolute;bottom:8px}
.mf-cv-g{left:8px}.mf-cv-d{right:8px}
.mf-cv-vs{position:absolute;left:50%;transform:translateX(-50%) rotate(-6deg);padding:2px 4px;border-radius:6px;background:#ff2e9a;color:#fff;font-size:10px;line-height:14px;font-weight:900}
.mf-rond{display:inline-grid;place-items:center;flex:none;border-radius:50%;overflow:hidden;background:#3a2433;color:#fff4e6;box-shadow:0 0 0 2px rgba(18,12,9,.9)}
.mf-rond img{width:100%;height:100%;object-fit:cover;object-position:50% 12%}
.mf-rond b{font-size:45%}
.mf-fond{position:fixed;inset:0;z-index:60;overflow-y:auto;background:#0f0a08;color:#fff4e6;padding:calc(14px + env(safe-area-inset-top,0px)) 16px calc(24px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
.mf-fermer{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:10px;z-index:2;width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:50%;background:rgba(28,20,17,.9);color:#fff4e6;cursor:pointer}
.mf-biblio,.mf-serie{display:flex;flex-direction:column;gap:14px;max-width:440px;margin:0 auto}
.mf-biblio header{display:flex;flex-direction:column;gap:2px;padding-right:50px}
.mf-biblio header b{font-size:22px;font-weight:900}
.mf-biblio header small,.mf-section>small{font-size:12.5px;color:#cdb8a4}
.mf-puces{display:flex;gap:8px;overflow-x:auto}
.mf-pill{display:inline-flex;align-items:center;min-height:32px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,196,140,.16);background:#1c1411;color:#fff4e6;font:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}
.mf-pill.la{background:#fff4e6;color:#120c09}
.mf-pill.prive{min-height:24px;font-size:11.5px;cursor:default}
.mf-une{display:flex;flex-direction:column;gap:8px}
.mf-une-cv{position:relative;display:block;width:100%;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.mf-une-cv .mf-cv-titre{font-size:clamp(28px,9vw,40px)!important;top:40px}
.mf-une-ep{position:absolute;left:12px;top:12px;font-size:11px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:#f6b54b}
.mf-une-verdict{position:absolute;left:12px;bottom:-14px;padding:5px 10px;border-radius:999px;background:#261b16;border:1px solid rgba(246,181,75,.5);font-size:12px;font-weight:800}
.mf-lire{position:absolute;right:12px;bottom:-16px;padding:9px 14px;border-radius:999px;background:#ff2e9a;color:#fff;font-weight:900;font-size:14px;box-shadow:0 8px 20px rgba(255,46,154,.4)}
.mf-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:18px 0 0;font-size:12.5px;color:#f3d3c0}
.mf-potes{color:#f5a23a;font-weight:800}
.mf-section{display:flex;flex-direction:column;gap:2px}
.mf-section>b{font-size:17px;font-weight:900}
.mf-rang{display:flex;gap:14px;overflow-x:auto;padding:10px 2px 6px}
.mf-pile-serie{flex:none;display:flex;flex-direction:column;gap:3px;width:108px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.mf-pile-serie b{font-size:13.5px;font-weight:800;overflow-wrap:anywhere}
.mf-pile-serie small{font-size:11.5px;color:#cdb8a4}
.mf-pile{position:relative;display:block;width:96px;height:120px;margin-bottom:4px}
.mf-pile .mf-cv{position:absolute;inset:0 auto auto 0;width:96px}
.mf-pile .mf-cv.d1{transform:translate(6px,4px) rotate(4deg);opacity:.75}
.mf-pile .mf-cv.d2{transform:translate(11px,7px) rotate(8deg);opacity:.5}
.mf-bientot{display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;border:1px dashed rgba(255,196,140,.3);background:#140e0b;opacity:.85}
.mf-bientot>span:not(.mf-rond){display:flex;flex-direction:column;gap:2px;flex:1}
.mf-bientot b{font-size:14px}
.mf-bientot small{font-size:12px;color:#cdb8a4}
.mf-bientot em{font-style:normal;padding:4px 10px;border-radius:999px;background:#2a1f19;font-size:11.5px;font-weight:800;color:#f5a23a}
.mf-hero{position:relative;display:grid;grid-template-columns:auto auto;justify-content:center;gap:4px 12px;padding:22px 12px 16px;border-radius:22px;background:radial-gradient(circle at 30% 40%,rgba(255,46,154,.3),transparent 60%),radial-gradient(circle at 70% 40%,rgba(122,162,255,.28),transparent 60%),#140c10;text-align:center}
.mf-hero b{grid-column:1/-1;font-size:22px;font-weight:900;margin-top:8px}
.mf-hero small{grid-column:1/-1;font-size:12.5px;color:#cdb8a4}
.mf-serie-barre{display:flex;justify-content:space-between;gap:8px}
.mf-menu{display:flex;flex-direction:column;gap:2px;padding:6px;border-radius:16px;background:#1c1411;border:1px solid rgba(255,196,140,.16)}
.mf-menu span{display:flex;flex-direction:column;padding:8px 10px;border-radius:12px;font-size:14px;font-weight:800}
.mf-menu span[aria-disabled]{opacity:.55}
.mf-menu span.la{background:#2a1f19}
.mf-menu small{font-size:11.5px;font-weight:600;color:#cdb8a4}
.mf-liste{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
.mf-ep{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:center;width:100%;padding:8px;border:1px solid rgba(255,196,140,.12);border-radius:16px;background:#160f0c;color:inherit;font:inherit;text-align:left;cursor:pointer}
.mf-ep .mf-cv .mf-cv-titre{display:none}
.mf-ep b{display:block;font-size:14px;font-weight:800;overflow-wrap:anywhere}
.mf-ep small{display:block;font-size:12px;color:#cdb8a4;margin-top:2px}
@media (prefers-reduced-motion:reduce){.mf-debout-cv{transition:none}}
`;
