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
 *
 * 🔻 (10 décembre 2026, le propriétaire, sur sa capture : « le design est trop énorme et incompréhensible ; "Tu vas
 * regarder" alors qu'on a déjà regardé ne veut rien dire ; "Pas pour moi" on ne comprend pas ; les pop-corn au-dessus ou
 * le bâillement, ça ne va pas du tout niveau UX ; fais plus simple et plus direct ») : ce n'est plus un écran entier mais
 * une carte en bas, par-dessus la vidéo qu'on continue de voir. Une question, deux grosses réactions qu'on touche (les
 * têtes de ceux qui y sont, petites, dessous ; jamais un chiffre) ; une fois choisi, un seul bouton mis en avant :
 * « ⚔️ Qui a raison ? ». Les deux avis en grand, « Vidéo terminée » et « Encore dans la salle » sont partis.
 */
import { createPortal } from "react-dom";
import { PHRASES_CAMPS as P, tribunePleine, type CampsVus, type DansLeCamp } from "@/lib/direct/camps";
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

export function EcranCamps({
  camps,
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
  /** (👣 les premiers pas : sans lui, pas de « ⚔️ Qui a raison ? » le premier jour) */
  onLancer?: () => void;
  onFermer: () => void;
}) {
  // (il ne s'ouvre qu'après un geste ou la fin d'une vidéo : toujours dans le navigateur)
  const la = typeof document === "undefined" ? null : document.body;
  const mien = camps.mien ?? null;
  const pleine = tribunePleine(camps);
  const enCours = duels.filter((x) => x.etat !== "eteint");
  const premier = enCours.find((x) => x.aMoi) ?? enCours[0];
  const mienEnCours = duels.some((x) => x.a.moi && (x.etat === "attend-b" || x.etat === "attend-a"));
  const tetes = (qui: DansLeCamp[]) =>
    [...qui]
      .sort((a, b) => Number(b.moi) - Number(a.moi) || Number(b.proche) - Number(a.proche))
      .slice(0, 5)
      .map((x) => <Rond key={x.q} src={x.figurine} prenom={x.prenom} taille={22} classe={x.moi ? "toi" : x.proche ? "proche" : undefined} />);
  if (!la) return null;
  const choisi = mien ? camps.cotes[mien - 1] : null;
  return createPortal(
    <div className="ec" role="dialog" aria-label={camps.question} data-camps={mien ?? 0} data-ecran-camps>
      <style>{STYLES_ECRAN_CAMPS}</style>
      <button type="button" className="ec-fermer" data-camps-fermer aria-label={P.plusTard} onClick={onFermer}>
        ✕
      </button>
      <header className="ec-haut">
        <small>{P.tonAvis}</small>
        <b data-camps-question>{camps.question}</b>
      </header>
      <div className="ec-tribunes">
        {camps.cotes.map((cote, i) => {
          const n = (i + 1) as 1 | 2;
          return (
            <button
              key={n}
              type="button"
              className={`ec-tribune c${n}${mien === n ? " mien" : ""}${mien && mien !== n ? " autre" : ""}${pleine === n ? " pleine" : ""}`}
              data-camp={n}
              aria-pressed={mien === n}
              aria-label={P.choisir(cote.texte)}
              disabled={occupe}
              onClick={() => onChoisir(n)}
            >
              <em aria-hidden="true">{cote.e}</em>
              <span className="ec-lab">{cote.texte}</span>
              <span className="ec-tetes" data-camp-tetes>
                {tetes(cote.qui)}
              </span>
            </button>
          );
        })}
      </div>
      {mien && choisi && (
        <div className="ec-suite">
          <p className="ec-rejoint" data-camps-rejoint>
            {P.tonCamp(choisi.e, choisi.texte)}
          </p>
          {!invite && !mienEnCours && onLancer && (
            <button type="button" className="ec-lancer" data-lancer-duel onClick={onLancer}>
              {P.quiARaison}
            </button>
          )}
          {!invite && premier && (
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
        </div>
      )}
    </div>,
    la,
  );
}

const STYLES_ECRAN_CAMPS = `
.ec{position:fixed;left:10px;right:10px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:2147483000;max-width:460px;margin:0 auto;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:12px 12px 14px;border-radius:22px;background:rgba(24,10,20,.97);border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 44px -14px rgba(0,0,0,.85);color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif;animation:ec-monte .18s ease-out both}
@keyframes ec-monte{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
.ec-fermer{position:absolute;right:8px;top:8px;width:32px;height:32px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:inherit;font:inherit;font-size:14px;cursor:pointer}
.ec-haut{display:flex;flex-direction:column;gap:1px;padding-right:38px}
.ec-haut small{font-size:12px;font-weight:800;color:#FFC23D}
.ec-haut b{font-size:19px;line-height:1.15;font-weight:900}
.ec-tribunes{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ec-tribune{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:96px;padding:8px 6px;border-radius:18px;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:inherit;font:inherit;cursor:pointer;transition:transform .12s,opacity .2s,border-color .2s;touch-action:manipulation}
.ec-tribune:active{transform:scale(.95)}
.ec-tribune:disabled{cursor:default}
.ec-tribune em{font-style:normal;font-size:36px;line-height:1.1}
.ec-tribune.c1.mien{border-color:#FF2E9A;background:rgba(255,46,154,.2)}
.ec-tribune.c2.mien{border-color:#7AA2FF;background:rgba(122,162,255,.2)}
.ec-tribune.pleine:not(.mien):not(.autre){border-color:rgba(255,194,61,.45)}
.ec-tribune.autre{opacity:.55}
.ec-tribune:focus-visible{outline:3px solid #FFC23D;outline-offset:2px}
.ec-lab{font-size:15px;font-weight:900;line-height:1.15}
.ec-tetes{display:flex;justify-content:center;min-height:22px;margin-top:2px}
.ec-tetes .ec-rond{margin-left:-6px}.ec-tetes .ec-rond:first-child{margin-left:0}
.ec-rond{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;object-fit:cover;object-position:50% 15%;background:#3A1530;border:2px solid #180A14;flex:none;color:#fff;font-weight:900}
.ec-rond.proche{border-color:#FF2E9A}.ec-rond.toi{border-color:#FFF4E6}
.ec-suite{display:flex;flex-direction:column;gap:8px}
.ec-rejoint{margin:0;font-size:13.5px;font-weight:800;color:#8FE3B0}
.ec-lancer{min-height:50px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:900;font-size:16px;cursor:pointer;box-shadow:0 8px 22px rgba(255,46,154,.45);animation:ec-monte .2s ease-out both}
.ec-en-cours{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:16px;background:rgba(255,255,255,.06)}
.ec-en-cours>span{display:flex;align-items:center;gap:4px;min-width:0}
.ec-en-cours small{font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ec-en-cours button{flex:none;min-height:36px;border:0;border-radius:999px;padding:0 14px;background:#FFF4E6;color:#1B0A17;font:inherit;font-weight:800;font-size:13px;cursor:pointer}
@media (prefers-reduced-motion:reduce){.ec,.ec *{animation:none!important;transition:none!important}}
`;
