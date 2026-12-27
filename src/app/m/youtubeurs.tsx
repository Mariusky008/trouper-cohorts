"use client";

/**
 * ⭐ SES YOUTUBEURS PRÉFÉRÉS (`docs/univers/album.md` § 30.9, maquette https://claude.ai/artifact/4yZqhjsjcLGx5Nw5EanmVg) : comme pour ses
 * passions, il touche des bulles autour de son Mini-moi ; trois au plus. On fait défiler pour en voir d'autres (le doigt, la molette ou
 * les flèches) ; « Un autre » prend un @nom ou un lien.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { ChaineSuivie } from "@/lib/direct/chaines";
import { YOUTUBEURS, YOUTUBEURS_MAX, youtubeurConnu } from "@/lib/direct/mini-youtubeurs";
import type { ReactionVideo } from "@/lib/direct/mini-videos";
import { Trace } from "./ecrans";
import { CadreVideo, OU, SceneVideo, calme, type Lui } from "./videos";

const PAR_ECRAN = 8;
const ECRANS = Array.from({ length: Math.ceil(YOUTUBEURS.length / PAR_ECRAN) }, (_, k) => YOUTUBEURS.slice(k * PAR_ECRAN, (k + 1) * PAR_ECRAN));
export type DesYoutubeurs = {
  /** ceux qu'on propose, avec leur photo */
  connus: () => Promise<ChaineSuivie[]>;
  trouver: (lien: string) => Promise<ChaineSuivie | string>;
  /** ce qui n'a pas marché, sinon rien */
  garder: (ids: string[]) => Promise<string>;
};

/** Sa photo, ou la première lettre de son nom. */
export const Photo = ({ c }: { c: Pick<ChaineSuivie, "nom" | "image"> }) =>
  c.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={c.image} alt="" referrerPolicy="no-referrer" draggable={false} />
  ) : (
    <i aria-hidden="true">{c.nom.replace(/^@/, "").slice(0, 1).toUpperCase()}</i>
  );

export function Youtubeurs({ siens, moi, connus, trouver, garder, fini, retour }: DesYoutubeurs & { siens: ChaineSuivie[]; moi: Lui; fini: () => void; retour: () => void }) {
  const [pris, setPris] = useState<(ChaineSuivie | null)[]>(() => Array.from({ length: YOUTUBEURS_MAX }, (_, k) => siens[k] ?? null));
  const [vole, setVole] = useState<string[]>([]);
  const [photos, setPhotos] = useState<Record<string, string | undefined>>({});
  const [dit, setDit] = useState(siens.length ? "On change qui ?" : "Un, deux ou trois !");
  const [coup, setCoup] = useState<{ n: number; reaction: ReactionVideo }>({ n: 0, reaction: "rire" });
  const [fond, setFond] = useState("");
  const [ecran, setEcran] = useState(0);
  const [cherche, setCherche] = useState(false);
  const [attend, setAttend] = useState(false);
  const zone = useRef<HTMLDivElement | null>(null);
  const defile = useRef<HTMLDivElement | null>(null);
  const demander = useRef(connus);
  useEffect(() => {
    let parti = false;
    void demander.current().then((l) => !parti && setPhotos(Object.fromEntries(l.map((c) => [c.id, c.image]))));
    return () => {
      parti = true;
    };
  }, []);
  const tourner = (n: number) => {
    const d = defile.current;
    d?.scrollTo({ left: Math.max(0, Math.min(ECRANS.length - 1, Math.round(d.scrollLeft / d.clientWidth) + n)) * d.clientWidth, behavior: calme() ? "auto" : "smooth" });
  };
  useEffect(() => {
    const d = defile.current;
    if (!d) return;
    let avant = 0;
    // (la molette d'une souris va de haut en bas : un cran, un écran)
    const molette = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      if (Math.abs(e.deltaY) < 8 || e.timeStamp - avant < 650) return;
      avant = e.timeStamp;
      tourner(Math.sign(e.deltaY));
    };
    d.addEventListener("wheel", molette, { passive: false });
    return () => d.removeEventListener("wheel", molette);
  }, []);
  const reagir = (reaction: ReactionVideo, mot: string) => {
    setDit(mot);
    setCoup((x) => ({ n: x.n + 1, reaction }));
  };
  const prendre = (c: ChaineSuivie, bulle?: HTMLElement) => {
    if (attend || pris.some((x) => x?.id === c.id)) return;
    const libre = pris.indexOf(null);
    if (libre < 0) return reagir("quoi", "Trois, pas plus !");
    setPris(pris.map((x, k) => (k === libre ? c : x)));
    if (c.image) setFond(c.image);
    const connu = youtubeurConnu(c.id);
    reagir(connu?.reaction ?? "quoi", connu?.dit ?? "Je ne connais pas, montre !");
    const place = zone.current?.querySelector<HTMLElement>(`[data-place="${libre}"]`);
    if (!bulle || !place || calme()) return;
    const [a, z] = [bulle.getBoundingClientRect(), place.getBoundingClientRect()];
    const [x, y] = [z.left + z.width / 2 - a.left - a.width / 2, z.top + z.height / 2 - a.top - a.height / 2];
    setVole((l) => [...l, c.id]);
    bulle.animate([{ transform: "none" }, { transform: `translate(${x * 0.12}px,-22px) scale(1.22)`, offset: 0.28 }, { transform: `translate(${x}px,${y}px) scale(${z.width / a.width})` }], { duration: 620, easing: "cubic-bezier(.45,0,.3,1)" }).onfinish = () => setVole((l) => l.filter((i) => i !== c.id));
  };
  const siensMaintenant = pris.filter((x) => x !== null);
  const valider = async () => {
    setAttend(true);
    setDit("Je vais les chercher…");
    const mal = await garder(siensMaintenant.map((c) => c.id));
    if (!mal) return fini();
    setAttend(false);
    setDit(mal);
  };
  return (
    <CadreVideo nom="Tes youtubeurs" soir haut={<h1>Tes youtubeurs préférés</h1>} retour={retour}>
      <StylesDesYoutubeurs />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {fond ? <img key={fond} className="plonge" src={fond} alt="" referrerPolicy="no-referrer" /> : null}
      <div className="passions eux9" ref={zone} data-youtubeurs={siensMaintenant.length} data-ecran={ecran}>
        <div className="milieu">
          <SceneVideo lui={moi} dit={dit} coup={coup} />
        </div>
        <div className="defile" ref={defile} onScroll={(e) => setEcran(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {ECRANS.map((l, n) => (
            <div key={n} inert={n !== ecran}>
              {l.map((y, k) => {
                const c = { id: y.id, nom: y.nom, ...(photos[y.id] ? { image: photos[y.id] } : {}) };
                const parti = pris.some((x) => x?.id === y.id) && !vole.includes(y.id);
                return (
                  <button key={y.id} type="button" className={parti ? "orbe part" : "orbe"} style={place(k)} disabled={parti} onClick={(e) => prendre(c, e.currentTarget)} data-youtubeur={y.id}>
                    <span style={{ animationDelay: `${k * 80}ms, ${k * 80 + 600}ms`, animationDuration: `.6s, ${3 + (k % 4) * 0.55}s` }}>
                      <Photo c={c} />
                      <b>{y.nom}</b>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {ecran ? (
          <button type="button" className="tourne g pm-verre" onClick={() => tourner(-1)} aria-label="Les précédents" data-tourne="-1">
            <Trace t="retour" />
          </button>
        ) : null}
        {ecran < ECRANS.length - 1 ? (
          <button type="button" className="tourne d pm-verre" onClick={() => tourner(1)} aria-label="D’autres youtubeurs" data-tourne="1">
            <Trace t="retour" />
          </button>
        ) : null}
        <button type="button" className="orbe autre" style={place(PAR_ECRAN)} onClick={() => (pris.includes(null) ? setCherche(true) : reagir("quoi", "Trois, pas plus !"))} data-un-autre>
          <span>
            <Trace t="plus" taille={34} />
            <b>Un autre</b>
          </span>
        </button>
        <div className="places">
          {pris.map((c, k) => {
            const plein = c && !vole.includes(c.id);
            return (
              <button
                key={k}
                type="button"
                className={plein ? "plein" : ""}
                disabled={!plein || attend}
                onClick={() => {
                  setPris(pris.map((x, i) => (i === k ? null : x)));
                  reagir("honte", "OK, on oublie");
                }}
                aria-label={c ? `Enlever ${c.nom}` : "Place libre"}
                data-place={k}
              >
                {plein ? (
                  <>
                    <Photo c={c} />
                    <b>{c.nom}</b>
                  </>
                ) : null}
              </button>
            );
          })}
        </div>
        {siensMaintenant.length || siens.length ? (
          <button type="button" className="pm-pilule fini" disabled={attend} onClick={() => void valider()} data-cest-bon>
            {attend ? "Un instant…" : "C’est bon"}
          </button>
        ) : null}
        {cherche ? (
          <UnAutre
            trouver={trouver}
            deja={(c) => pris.some((x) => x?.id === c.id)}
            fermer={() => setCherche(false)}
            prendre={(c) => {
              setCherche(false);
              prendre(c);
            }}
          />
        ) : null}
      </div>
    </CadreVideo>
  );
}
const place = (k: number): CSSProperties => ({ left: `${OU[k][0]}%`, top: `${OU[k][1]}%` });

/** Son @nom, ou le lien de sa chaîne. */
function UnAutre({ trouver, deja, prendre, fermer }: { trouver: DesYoutubeurs["trouver"]; deja: (c: ChaineSuivie) => boolean; prendre: (c: ChaineSuivie) => void; fermer: () => void }) {
  const [lien, setLien] = useState("");
  const [mot, setMot] = useState("");
  const [attend, setAttend] = useState(false);
  const champ = useRef<HTMLInputElement | null>(null);
  useEffect(() => champ.current?.focus(), []);
  return (
    <div className="unautre" data-feuille-youtubeur>
      <h2>Un autre youtubeur</h2>
      <form
        className="pm-verre"
        onSubmit={(e) => {
          e.preventDefault();
          if (!lien.trim() || attend) return;
          setAttend(true);
          setMot("Je le cherche…");
          void trouver(lien.trim()).then((c) => {
            setAttend(false);
            if (typeof c === "string") return setMot(c);
            if (deja(c)) return setMot("Déjà dans tes trois.");
            prendre(c);
          });
        }}
      >
        <input ref={champ} value={lien} onChange={(e) => setLien(e.target.value)} maxLength={300} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="@sonnom, ou son lien" aria-label="Son @nom, ou le lien de sa chaîne" data-lien-youtubeur />
        <button type="submit" disabled={!lien.trim() || attend} aria-label="Le trouver">
          <Trace t="retour" />
        </button>
      </form>
      <p role="status">{mot}</p>
      <button type="button" className="pm-lien" onClick={fermer}>
        Fermer
      </button>
    </div>
  );
}

const STYLES = `
.pm-vj .eux9 .defile{position:absolute;inset:0;z-index:2;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior:contain}.pm-vj .eux9 .defile::-webkit-scrollbar{display:none}
.pm-vj .eux9 .defile>div{position:relative;flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always}
.pm-vj .eux9 .orbe img{animation:none}.pm-vj .eux9 .orbe b{padding:0 7px;bottom:10%;font-size:clamp(11px,calc(var(--o)*.145),17px);text-wrap:balance}
.pm-vj .eux9 i,.pm-vj .eux i{position:absolute;inset:0;display:grid;place-items:center;border-radius:50%;background:linear-gradient(150deg,#ff4a9f,#7a2a9e);font:400 calc(var(--o,46px)*.5)/1 var(--pm-bd),sans-serif;color:#fff}
.pm-vj .orbe.autre span{background:linear-gradient(150deg,#ff4a9f,#7a2a9e);display:grid;place-items:center}.pm-vj .orbe.autre svg{position:relative;z-index:1;margin-top:-16%}
.pm-vj .tourne{position:absolute;z-index:3;top:35.5%;width:46px;height:46px;margin-top:-23px;border-radius:50%;padding:0;display:grid;place-items:center;color:#fff;cursor:pointer}.pm-vj .tourne.g{left:8px}.pm-vj .tourne.d{right:8px}.pm-vj .tourne.d svg,.pm-vj .unautre form svg{transform:scaleX(-1)}
.pm-vj .eux9 .places{bottom:calc(2.5% + 62px)}.pm-vj .eux9 .places button{overflow:visible}.pm-vj .eux9 .places img{animation:none}
.pm-vj .eux9 .places b{position:absolute;z-index:1;left:50%;bottom:-9px;transform:translateX(-50%);width:max-content;max-width:calc(100% + 18px);padding:2px 8px;border-radius:99px;background:#ffe27a;color:#1c1026;font:800 12.5px/1.3 var(--pm-texte),sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-vj .eux9 .milieu{top:37%;bottom:calc(15% + 50px)}
.pm-vj .pm-pilule.fini{position:absolute;z-index:4;left:50%;bottom:10px;transform:translateX(-50%);min-width:190px;margin:0}
.pm-vj .unautre{position:absolute;z-index:6;left:0;right:0;bottom:0;padding:18px 16px 10px;border-radius:28px 28px 0 0;background:#1d1229f5;text-align:center;animation:pm-vj-monte .22s}.pm-vj .unautre h2{font:800 20px/1.1 var(--pm-texte),sans-serif;margin:0 0 12px}
.pm-vj .unautre form{display:flex;align-items:center;border-radius:99px;padding:5px 5px 5px 20px}.pm-vj .unautre input{flex:1;min-width:0;height:46px;border:0;background:none;color:#fff;outline:0;font:700 17px var(--pm-texte),sans-serif}.pm-vj .unautre input::placeholder{color:#ffffffc4;opacity:1}
.pm-vj .unautre input:focus-visible{outline:0!important}.pm-vj .unautre form:focus-within{border-color:#ffe27a}.pm-vj .unautre form button{width:46px;height:46px;flex:none;border:0;border-radius:50%;background:linear-gradient(180deg,#e8278a,#c41468);color:#fff;cursor:pointer;display:grid;place-items:center;padding:0}.pm-vj .unautre form button:disabled{opacity:.45}
.pm-vj .unautre p{min-height:22px;margin:9px 0 0;font-size:15px;color:#ffe27a}
@media (max-height:700px){.pm-vj .eux9 .milieu{top:44%}.pm-vj .eux9 .defile,.pm-vj .eux9 .orbe.autre{margin-top:10px}.pm-vj .eux9 .orbe.autre{margin-top:calc(var(--o)/-2 + 10px)}}
`;
const StylesDesYoutubeurs = () => (
  <style href="pm-youtubeurs" precedence="default">
    {STYLES}
  </style>
);

/** ⭐ Sous ses trois vidéos : les siens, et ce qu'ils ont sorti. */
export function LigneYoutubeurs({ siens, neuf, ouvrir }: { siens: ChaineSuivie[]; neuf: boolean; ouvrir: () => void }) {
  return (
    <button type="button" className="eux pm-verre" onClick={ouvrir} data-mes-youtubeurs={siens.length}>
      <StylesDesYoutubeurs />
      <span className="ronds">
        {Array.from({ length: YOUTUBEURS_MAX }, (_, k) => (
          <span key={k} className={siens[k] ? "la1" : ""}>
            {siens[k] ? <Photo c={siens[k]} /> : "+"}
          </span>
        ))}
      </span>
      <span className="mots">
        <b>Tes youtubeurs</b>
        <small>{!siens.length ? "Leurs vidéos en premier" : neuf ? siens.map((c) => c.nom).join(", ") : "Rien de neuf aujourd’hui"}</small>
      </span>
    </button>
  );
}
