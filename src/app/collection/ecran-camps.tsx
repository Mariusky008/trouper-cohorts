"use client";

/**
 * ✨ (lot R2, 5 décembre 2026) « ÇA T'A FAIT RIRE ? » : L'ÉCRAN DES CAMPS, REFAIT SUR LE MODÈLE DE LA BIENVENUE.
 *
 * La maquette validée par le propriétaire le 5 décembre 2026 (« Ok c est bon ») : https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT
 * (onglet R2). Quand la vidéo se termine (ou d'un toucher sur le ⚡), la question prend tout l'écran :
 *   · en haut, « Vidéo terminée · ⚡ à 1:14, ça divise » et la question du thème (écrite par nous, `CAMPS`) ;
 *   · LES DEUX AVIS EN GRAND : pour chaque camp, une figurine (`voixDuCamp` : un proche d'abord) avec sa vraie phrase en
 *     bulle de BD — sa pancarte plantée sur cette vidéo — et d'où elle vient ; sans phrase, la figurine seule ;
 *   · LES DEUX TRIBUNES, et ce sont elles qu'on touche : les têtes y tombent une à une (jamais un chiffre), la lumière
 *     penche vers la plus pleine (`tribunePleine`) ; personne : « Personne encore : sois le premier. » ;
 *   · « Encore dans la salle » : ceux qui sont dans la salle et n'ont pas encore choisi ; ma figurine y est tant que je
 *     n'ai pas choisi, puis elle saute dans ma tribune (« ✓ Ta figurine a rejoint sa tribune ») ;
 *   · puis LE DUEL MIS EN AVANT : les têtes de l'autre camp, « ⚔️ Lancer un duel » (la proposition choisit l'adversaire,
 *     `PropositionDuel`) ; les duels déjà en cours sur ce moment, à regarder ; « Plus tard ».
 * Par-dessus tout l'écran (un portail), pour ne dépendre ni de la taille de la carte ni de son glissé.
 */
import { createPortal } from "react-dom";
import { PHRASES_CAMPS as P, tribunePleine, voixDuCamp, type CampsVus, type DansLeCamp, type VoixDuCamp } from "@/lib/direct/camps";
import type { DuelVu } from "@/lib/direct/duel-eclair";
import { PHRASES_DUEL } from "@/lib/direct/duel-eclair";
import type { PresentFil } from "@/lib/direct/fil-videos";
import type { PancarteVue } from "@/lib/direct/pancarte";

function Rond({ src, prenom, taille, classe }: { src: string | null; prenom: string; taille: number; classe?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={`ec-rond${classe ? ` ${classe}` : ""}`} src={src} alt="" draggable={false} style={{ width: taille, height: taille }} />
  ) : (
    <span className={`ec-rond ec-initiale${classe ? ` ${classe}` : ""}`} style={{ width: taille, height: taille, fontSize: Math.round(taille * 0.42) }}>
      {(prenom.trim().charAt(0) || "?").toUpperCase()}
    </span>
  );
}

function Avis({ v, cote, e }: { v: VoixDuCamp | null; cote: 1 | 2; e: string }) {
  // (personne d'autre dans ce camp : son emoji, en attendant)
  if (!v)
    return (
      <div className={`ec-avis c${cote} vide`} aria-hidden="true">
        <span className="ec-avis-e">{e}</span>
      </div>
    );
  return (
    <div className={`ec-avis c${cote}`} data-avis-camp={cote} data-avis-phrase={v.texte ? "1" : undefined}>
      {v.texte && <p className="ec-bulle">{v.texte}</p>}
      <span className="ec-buste">
        {v.figurine ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.figurine} alt="" draggable={false} />
        ) : (
          <span className="ec-rond ec-initiale">{(v.prenom.trim().charAt(0) || "?").toUpperCase()}</span>
        )}
      </span>
      {typeof v.t === "number" && <span className="ec-source">{P.pancarte(v.t)}</span>}
      <span className="ec-nom">{v.prenom}</span>
    </div>
  );
}

export function EcranCamps({
  camps,
  fort,
  pancartes,
  dansLaSalle,
  maCle,
  moi,
  occupe,
  invite,
  duels,
  onChoisir,
  onRegarder,
  onLancer,
  onFermer,
}: {
  camps: CampsVus;
  /** la seconde du moment qui divise (la frise), s'il y en a un */
  fort: number | null;
  pancartes: PancarteVue[];
  /** ceux qui sont dans la salle (s'il y est), et ma clé dedans */
  dansLaSalle: PresentFil[];
  maCle: string | null;
  /** ma figurine */
  moi: string | null;
  occupe: boolean;
  invite: boolean;
  duels: DuelVu[];
  onChoisir: (camp: 1 | 2) => void;
  onRegarder: (id: string) => void;
  /** (👣 les premiers pas : sans lui, pas de « ⚔️ Défier » le premier jour) */
  onLancer?: () => void;
  onFermer: () => void;
}) {
  // (il ne s'ouvre qu'après un geste ou la fin d'une vidéo : toujours dans le navigateur)
  const la = typeof document === "undefined" ? null : document.body;
  const mien = camps.mien ?? null;
  const dansUnCamp = new Set(camps.cotes.flatMap((c) => c.qui.map((x) => x.q)));
  const encore = dansLaSalle.filter((x) => x.cle !== maCle && !dansUnCamp.has(x.cle)).slice(0, 5);
  const pleine = tribunePleine(camps);
  const voix = camps.cotes.map((c) => voixDuCamp(c.qui, pancartes)) as [VoixDuCamp | null, VoixDuCamp | null];
  const autres = mien ? camps.cotes[mien === 1 ? 1 : 0].qui.filter((x) => !x.moi) : [];
  const autresTetes = [...autres].sort((a, b) => Number(b.proche) - Number(a.proche)).slice(0, 3);
  const enCours = duels.filter((x) => x.etat !== "eteint");
  const premier = enCours.find((x) => x.aMoi) ?? enCours[0];
  const mienEnCours = duels.some((x) => x.a.moi && (x.etat === "attend-b" || x.etat === "attend-a"));
  const tetes = (qui: DansLeCamp[]) =>
    qui.map((x, i) => (
      <span key={x.q} className={`ec-tete${x.proche ? " proche" : ""}${x.moi ? " toi" : ""}`} style={{ animationDelay: `${x.moi ? 0 : 350 + i * 260}ms` }} title={x.prenom}>
        <Rond src={x.figurine} prenom={x.prenom} taille={x.moi ? 50 : 40} />
        <small>{x.moi ? P.toi : x.prenom}</small>
      </span>
    ));
  if (!la) return null;
  return createPortal(
    <div className="ec" role="dialog" aria-modal="true" aria-label={camps.question} data-camps={mien ?? 0} data-ecran-camps>
      <style>{STYLES_ECRAN_CAMPS}</style>
      <header className="ec-haut">
        <small>
          {P.terminee}
          {typeof fort === "number" ? ` · ${P.divise(fort)}` : ""}
        </small>
        <b data-camps-question>{camps.question}</b>
      </header>
      <div className="ec-avis-rangee">
        <Avis v={voix[0]} cote={1} e={camps.cotes[0].e} />
        <Avis v={voix[1]} cote={2} e={camps.cotes[1].e} />
      </div>
      <div className="ec-tribunes">
        {camps.cotes.map((cote, i) => {
          const n = (i + 1) as 1 | 2;
          return (
            <button
              key={n}
              type="button"
              className={`ec-tribune c${n}${mien === n ? " mien" : ""}${pleine === n ? " pleine" : ""}`}
              data-camp={n}
              aria-pressed={mien === n}
              aria-label={P.choisir(cote.texte)}
              disabled={occupe}
              onClick={() => onChoisir(n)}
            >
              <span className="ec-lab">
                <em>{cote.e}</em>
                {cote.texte}
              </span>
              <span className="ec-tetes" data-camp-tetes>
                {tetes(cote.qui)}
              </span>
              {cote.qui.length === 0 && <span className="ec-vide">{P.personne}</span>}
            </button>
          );
        })}
      </div>
      {mien ? (
        <div className="ec-suite">
          <p className="ec-rejoint" data-camps-rejoint>
            {P.rejoint}
          </p>
          {!invite && (
            <>
              {!mienEnCours && onLancer && (
                <div className="ec-duel">
                  <span className="ec-duel-tetes">
                    {autresTetes.map((x) => (
                      <Rond key={x.q} src={x.figurine} prenom={x.prenom} taille={40} />
                    ))}
                  </span>
                  <span className="ec-duel-txt">
                    <b>{autresTetes.length ? P.autreCamp(autresTetes.map((x) => x.prenom)) : P.autreCampVide}</b>
                    <small>{P.autreCampDit}</small>
                  </span>
                  <button type="button" className="ec-lancer" data-lancer-duel onClick={onLancer}>
                    {P.lancer}
                  </button>
                </div>
              )}
              {premier && (
                <div className="ec-en-cours">
                  <span>
                    <Rond src={premier.a.figurine} prenom={premier.a.prenom} taille={24} />
                    {premier.b && <Rond src={premier.b.figurine} prenom={premier.b.prenom} taille={24} />}
                    <small>{premier.b ? `${premier.a.prenom} ⚔️ ${premier.b.prenom}` : premier.a.prenom}</small>
                  </span>
                  <button type="button" data-regarder-duel={premier.id} onClick={() => onRegarder(premier.id)}>
                    {premier.aMoi ? (premier.b ? PHRASES_DUEL.relever : PHRASES_DUEL.repondsOuvert) : PHRASES_DUEL.regarder}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        (encore.length > 0 || maCle) && (
          <div className="ec-encore" data-encore-salle>
            <small>{P.encore}</small>
            {maCle && (
              <span className="ec-m toi">
                <Rond src={moi} prenom={P.toi} taille={34} />
                {P.toi}
              </span>
            )}
            {encore.map((x) => (
              <span key={x.cle} className="ec-m">
                <Rond src={x.figurine} prenom={x.prenom} taille={34} />
                {x.prenom}
              </span>
            ))}
          </div>
        )
      )}
      <button type="button" className="ec-fermer" data-camps-fermer onClick={onFermer}>
        {P.plusTard}
      </button>
    </div>,
    la,
  );
}

const STYLES_ECRAN_CAMPS = `
.ec{position:fixed;inset:0;z-index:2147483000;overflow-y:auto;display:flex;flex-direction:column;gap:12px;padding:calc(14px + env(safe-area-inset-top)) 12px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;background:radial-gradient(70% 40% at 50% 30%,rgba(255,46,154,.16),transparent 70%),#120C09;color:#FFF4E6;font-family:Poppins,system-ui,sans-serif;animation:ec-retourne .45s ease-out}
@keyframes ec-retourne{from{opacity:0;transform:perspective(700px) rotateY(-50deg)}to{opacity:1;transform:none}}
.ec-haut{text-align:center}
.ec-haut small{display:inline-flex;font-size:12px;font-weight:800;color:#FFC23D;padding:3px 10px;border-radius:999px;background:rgba(255,194,61,.12);border:1px solid rgba(255,194,61,.4)}
.ec-haut b{display:block;margin-top:4px;font-size:clamp(24px,7.5vw,32px);line-height:1.1;font-weight:900;letter-spacing:-.02em}
.ec-avis-rangee{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ec-avis{position:relative;height:210px;border-radius:20px;overflow:hidden;animation:ec-avis .5s cubic-bezier(.3,1.4,.5,1) both}
.ec-avis.c1{background:radial-gradient(80% 70% at 50% 100%,rgba(255,46,154,.42),transparent 70%),#1C1215;border:1.5px solid rgba(255,46,154,.55)}
.ec-avis.c2{background:radial-gradient(80% 70% at 50% 100%,rgba(122,162,255,.4),transparent 70%),#12141C;border:1.5px solid rgba(122,162,255,.55);animation-delay:.15s}
.ec-avis.vide{border-style:dashed;opacity:.45;animation:none;display:grid;place-items:center}
.ec-avis-e{font-size:56px;filter:grayscale(.3);opacity:.7}
@keyframes ec-avis{from{opacity:0;transform:translateY(20px) scale(.92)}to{opacity:1;transform:none}}
.ec-buste{position:absolute;left:0;right:0;bottom:0;height:150px;display:flex;justify-content:center;overflow:hidden}
.ec-buste img{height:300px;width:auto;max-width:none;object-fit:contain;object-position:50% 0;filter:drop-shadow(0 8px 10px rgba(0,0,0,.5))}
.ec-buste .ec-rond{margin-top:20px}
.ec-bulle{position:absolute;left:8px;right:8px;top:8px;margin:0;padding:6px 9px 5px;border-radius:14px;background:#FFF4E6;color:#1B0A17;font-family:Bangers,Poppins,sans-serif;font-size:19px;line-height:1.05;letter-spacing:.02em;text-align:center;box-shadow:3px 4px 0 #1B0A17;border:2.5px solid #1B0A17;transform:rotate(-2deg);z-index:2;animation:ec-bulle .35s cubic-bezier(.3,1.7,.5,1) .35s both;overflow-wrap:anywhere}
.ec-avis.c2 .ec-bulle{transform:rotate(2deg)}
.ec-bulle::after{content:"";position:absolute;left:46%;bottom:-13px;border:7px solid transparent;border-top:11px solid #1B0A17}
@keyframes ec-bulle{from{opacity:0;scale:.3}to{opacity:1;scale:1}}
.ec-source{position:absolute;left:50%;bottom:30px;transform:translateX(-50%);font-size:10.5px;font-weight:800;padding:1px 8px;border-radius:999px;background:rgba(0,0,0,.65);white-space:nowrap;z-index:2}
.ec-nom{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);font-size:12px;font-weight:800;padding:1px 10px;border-radius:999px;z-index:2;white-space:nowrap}
.ec-avis.c1 .ec-nom{background:#FF2E9A}.ec-avis.c2 .ec-nom{background:#7AA2FF;color:#0D1430}
.ec-tribunes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ec-tribune{position:relative;min-height:190px;border-radius:20px;padding:10px 8px;font:inherit;color:inherit;text-align:center;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;transition:box-shadow .6s,background .6s,transform .15s}
.ec-tribune:active{transform:scale(.97)}
.ec-tribune:disabled{cursor:default}
.ec-tribune.c1{background:linear-gradient(180deg,rgba(255,46,154,.16),rgba(255,46,154,.04));border:2px solid rgba(255,46,154,.45)}
.ec-tribune.c2{background:linear-gradient(180deg,rgba(122,162,255,.16),rgba(122,162,255,.04));border:2px solid rgba(122,162,255,.45)}
.ec-tribune.pleine.c1{box-shadow:0 0 34px -4px rgba(255,46,154,.75);background:linear-gradient(180deg,rgba(255,46,154,.32),rgba(255,46,154,.08))}
.ec-tribune.pleine.c2{box-shadow:0 0 34px -4px rgba(122,162,255,.75);background:linear-gradient(180deg,rgba(122,162,255,.32),rgba(122,162,255,.08))}
.ec-tribune.mien{outline:3px solid #FFF4E6;outline-offset:2px}
.ec-tribune:focus-visible{outline:3px solid #FFC23D;outline-offset:2px}
.ec-lab{font-size:15px;font-weight:900;line-height:1.15}
.ec-lab em{display:block;font-style:normal;font-size:24px;line-height:1.1}
.ec-tetes{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 8px}
.ec-tete{display:flex;flex-direction:column;align-items:center;gap:1px;animation:ec-tombe .6s cubic-bezier(.3,1.35,.5,1) both}
.ec-tete small{font-size:10.5px;font-weight:800;color:#CDB8A4;max-width:56px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-tete.toi small{color:#fff;background:#FF2E9A;border-radius:999px;padding:0 7px}
.ec-tete.toi{animation:ec-saute .75s cubic-bezier(.3,1.25,.5,1) both}
.ec-tete.proche .ec-rond{border-color:#FF2E9A}
@keyframes ec-tombe{from{opacity:0;transform:translateY(-60px) scale(.4)}to{opacity:1;transform:none}}
@keyframes ec-saute{0%{opacity:0;transform:translateY(160px) scale(.5) rotate(20deg)}60%{opacity:1;transform:translateY(-14px) scale(1.1)}to{transform:none}}
.ec-vide{font-size:12px;color:#CDB8A4;margin-top:auto;margin-bottom:auto}
.ec-rond{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;object-fit:cover;object-position:50% 15%;background:#3A1530;border:2px solid #120C09;flex:none;color:#fff;font-weight:900}
.ec-encore{display:flex;align-items:center;gap:8px;padding:10px;border-radius:18px;background:#1F1714;border:1px solid rgba(255,196,140,.16);overflow-x:auto}
.ec-encore>small{font-size:11px;font-weight:800;color:#CDB8A4;line-height:1.15;flex:none;width:64px}
.ec-m{display:flex;flex-direction:column;align-items:center;gap:1px;font-size:10px;font-weight:700;color:#CDB8A4;flex:none}
.ec-m.toi{color:#fff}.ec-m.toi .ec-rond{border-color:#FF2E9A}
.ec-suite{display:flex;flex-direction:column;gap:10px}
.ec-rejoint{margin:0;align-self:center;font-size:13px;font-weight:800;padding:6px 12px;border-radius:999px;border:1px solid #FF2E9A;background:#2A1620;animation:ec-avis .4s ease-out both}
.ec-duel{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 10px;align-items:center;padding:12px;border-radius:20px;background:linear-gradient(90deg,rgba(255,194,61,.16),rgba(255,46,154,.18));border:1.5px solid rgba(255,194,61,.6);animation:ec-avis .5s cubic-bezier(.3,1.4,.5,1) .5s both}
.ec-duel-tetes{display:flex}.ec-duel-tetes .ec-rond{margin-left:-10px}.ec-duel-tetes .ec-rond:first-child{margin-left:0}
.ec-duel-tetes:empty{display:none}
.ec-duel-txt b{display:block;font-size:14px;line-height:1.2}
.ec-duel-txt small{display:block;font-size:11.5px;color:#CDB8A4}
.ec-lancer{grid-column:1/-1;min-height:46px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:16px;cursor:pointer;box-shadow:0 8px 22px rgba(255,46,154,.45)}
.ec-en-cours{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:16px;background:#1F1714;border:1px solid rgba(255,196,140,.16)}
.ec-en-cours>span{display:flex;align-items:center;gap:4px;min-width:0}
.ec-en-cours small{font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-en-cours button{flex:none;min-height:36px;border:0;border-radius:999px;padding:0 14px;background:#FFF4E6;color:#1B0A17;font:inherit;font-weight:800;font-size:13px;cursor:pointer}
.ec-fermer{align-self:center;min-height:44px;padding:0 18px;border:0;background:none;color:#CDB8A4;font:inherit;font-weight:800;font-size:14px;cursor:pointer;margin-top:auto}
@media (prefers-reduced-motion:reduce){.ec,.ec *{animation:none!important;transition:none!important}}
`;
