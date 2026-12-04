"use client";

/**
 * 👋 LA BIENVENUE EN DÉMO (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo.ts`, `docs/audit-ux.md` section 15). Refaite le
 * 4 décembre 2026 (lot E7 de `docs/univers/suite.md` ; maquette validée le jour même :
 * https://claude.ai/artifact/L4SMKMEtkJ99xvfQqMWr6Y).
 *
 * Le propriétaire : « ta vie sociale devient une série ». Pour tout le monde, mais ce sont les jeunes qui partagent
 * d'abord : un ton court et léger, autour des potes. Une démo muette d'environ 36 s, jouée toute seule, un doigt qui
 * montre chaque toucher, une phrase de Pablito par temps :
 *   0. « Pas coiffé ? Pas grave. » : la tête du matin (un dessin, jamais une photo) devient sa figurine ;
 *   1. sa figurine en vidéo : « ＋ Créer », la rue filmée, la figurine qui parle au milieu (le fil « 🎭 Figurines ») ;
 *   2. une vraie vidéo drôle, sans le son : un toucher, sa figurine éclate de rire ; les autres rient à la même seconde ;
 *   3. il l'envoie à un pote ;
 *   4. la figurine du pote répond (ses sous-titres) et ça clashe : « Qui a raison ? » ; les autres potes choisissent leur côté ;
 *   5. le soir, ça devient un épisode, qui part en story : « Ta vie sociale devient une série. » ;
 *   puis « À toi ! ». « Créer ma figurine », « J'ai déjà une figurine » et « Passer » sont là dès la première seconde.
 *
 * Tout ce qui s'y dit est écrit d'avance : la démo ne se fait jamais passer pour une vraie conversation. La vidéo est une
 * vraie vidéo YouTube, lue sans le son. Si la démo ne peut pas se jouer (pas assez de figurines prêtes, pas de vidéo, le
 * serveur muet), l'ancienne bienvenue la remplace (`secours`).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DEMO_BIENVENUE, ETAPES_DEMO, FIN_DEMO_MS, PHRASES_DEMO as P, minuteDemo, type DemoBienvenue, type FigurineDemo } from "@/lib/direct/bienvenue-demo";
import { PHRASES_EPISODE } from "@/lib/direct/episode-duel";
import { vignetteYouTube } from "@/lib/direct/tele";
import type { ExpressionVisage } from "@/lib/direct/visage-essai";

/** Une figurine de la démo : son corps sans sa tête, puis sa tête (l'habituelle, ou une expression, chargées d'avance). */
function FigDemo({ f, h, e }: { f: FigurineDemo; h: number; e?: ExpressionVisage | null }) {
  const [bx, by, bw, bh] = f.boite;
  const choisie = e && f.expressions[e] ? e : null;
  return (
    <span className="bd-fig" style={{ width: Math.round(h * f.ratio), height: h }} data-fig-demo={f.id} data-expression={choisie ?? "neutre"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="bd-corps" src={f.corps} alt="" draggable={false} />
      <span className="bd-tete" style={{ left: `${bx * 100}%`, top: `${by * 100}%`, width: `${bw * 100}%`, height: `${bh * 100}%` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={f.tete} alt="" draggable={false} className={choisie ? "" : "vue"} />
        {Object.entries(f.expressions).map(([k, src]) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={src} alt="" draggable={false} className={choisie === k ? "vue" : ""} />
        ))}
      </span>
    </span>
  );
}

type Etat = {
  etape: number;
  phrase: string;
  /** la tête du matin devient la figurine ; la vidéo de la figurine est filmée */
  pouf: boolean;
  filme: boolean;
  /** la vidéo, et sa seconde (depuis le début choisi) */
  video: boolean;
  chrono: number;
  /** sa figurine rit ; les autres aussi, à la même seconde */
  rit: boolean;
  rientAussi: boolean;
  envoi: boolean;
  envoye: boolean;
  /** la réplique du pote ; combien de potes ont choisi leur côté (0 à 3) */
  replique: boolean;
  cotes: number;
  story: boolean;
  fin: boolean;
  doigt: string | null;
  /** chaque toucher du doigt (son onde), et ce qu'il touchait */
  tape: number;
  tapeSur: string | null;
};
const DEPART: Etat = { etape: 0, phrase: P.matin, pouf: false, filme: false, video: false, chrono: 0, rit: false, rientAussi: false, envoi: false, envoye: false, replique: false, cotes: 0, story: false, fin: false, doigt: null, tape: 0, tapeSur: null };

/** Les figurines de la démo : `moi` (Pablito, celui qui raconte), son pote, et trois autres. */
function distribution(figs: FigurineDemo[]) {
  const moi = figs.find((f) => f.moi) ?? figs[0];
  const autres = figs.filter((f) => f !== moi);
  const pote = autres[0];
  const [b, c, d] = [autres[1] ?? pote, autres[2] ?? autres[1] ?? pote, autres[3] ?? autres[1] ?? pote];
  return { moi, pote, b, c, d };
}

/** Le minutage de la démo (en ms). */
function plan(figs: FigurineDemo[]): [number, (e: Etat) => Partial<Etat>][] {
  const pote = distribution(figs).pote?.prenom ?? "";
  const taper = (s: Etat): Partial<Etat> => ({ tape: s.tape + 1, tapeSur: s.doigt });
  return [
    // 0 · la tête du matin devient la figurine
    [2000, () => ({ pouf: true })],
    // 1 · la figurine en vidéo
    [5000, () => ({ etape: 1, phrase: P.video })],
    [5700, () => ({ doigt: "creer" })],
    [6500, taper],
    [6900, () => ({ filme: true, doigt: null })],
    // 2 · la vidéo drôle : un toucher, ma figurine réagit
    [11000, () => ({ etape: 2, phrase: P.reaction, video: true })],
    ...[1, 2, 3].map((k): [number, (e: Etat) => Partial<Etat>] => [11000 + k * 1000, () => ({ chrono: k })]),
    [13200, () => ({ doigt: "moi" })],
    [14000, (s) => ({ ...taper(s), rit: true })],
    [14500, () => ({ rientAussi: true, doigt: null })],
    [16600, () => ({ rit: false, rientAussi: false })],
    // 3 · je l'envoie à un pote
    [17000, () => ({ etape: 3, phrase: P.envoi(pote), envoi: true, video: false })],
    [17700, () => ({ doigt: "pote" })],
    [18400, taper],
    [18800, () => ({ envoye: true, doigt: null })],
    // 4 · sa figurine répond, et ça clashe
    [21000, () => ({ etape: 4, phrase: P.clash(pote), envoi: false, envoye: false })],
    [22000, () => ({ replique: true })],
    [24000, () => ({ cotes: 1 })],
    [25000, () => ({ cotes: 2 })],
    [26000, () => ({ cotes: 3 })],
    // 5 · le soir, l'épisode, en story : « Ta vie sociale devient une série. »
    [29000, () => ({ etape: 5, phrase: P.episode, replique: false })],
    [31000, () => ({ doigt: "story" })],
    [31800, (s) => ({ ...taper(s), story: true })],
    [32600, () => ({ doigt: null })],
    [FIN_DEMO_MS, () => ({ etape: 6, phrase: P.fin, fin: true })],
  ];
}

export function BienvenueDemo({ onFini, onCreer, onDeja, secours }: { onFini: () => void; onCreer: () => void; onDeja: () => void; secours: (reessayer: () => void) => ReactNode }) {
  const [demo, setDemo] = useState<DemoBienvenue | null | false>(null);
  const [essai, setEssai] = useState(0);
  useEffect(() => {
    let fini = false;
    // (🔁 30 novembre 2026, le soir, le propriétaire : « La démo de la bienvenue » l'envoyait sur Découvrir — le serveur
    // ne répondait pas à temps, et sans démo il ne restait rien. Une réponse ratée se redemande une fois)
    const lire = () =>
      fetch("/api/direct/bienvenue-demo", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { demo?: DemoBienvenue } | null) => {
          const d = j?.demo;
          return d && d.video && d.figurines.length >= DEMO_BIENVENUE.figurinesMin ? d : null;
        })
        .catch(() => null);
    void lire()
      .then((d) => d ?? new Promise<DemoBienvenue | null>((ok) => window.setTimeout(() => void lire().then(ok), 1500)))
      .then((d) => !fini && setDemo(d ?? false));
    return () => {
      fini = true;
    };
  }, [essai]);
  if (demo === false)
    return (
      <>
        {secours(() => {
          setDemo(null);
          setEssai((n) => n + 1);
        })}
      </>
    );
  return <Demo demo={demo} onFini={onFini} onCreer={onCreer} onDeja={onDeja} />;
}

/** (revoir la démo, quand elle ne se charge pas : le dire, plutôt qu'un écran vide derrière lequel l'appli continue) */
export function DemoPasChargee({ reessayer, fermer }: { reessayer: () => void; fermer: () => void }) {
  return (
    <div className="bd" role="dialog" aria-modal="true" data-demo-pas-chargee style={{ alignItems: "center", flexDirection: "column", gap: 14, padding: 24, textAlign: "center" }}>
      <p style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{P.pasChargee}</p>
      <div style={{ display: "flex", gap: 10 }}>
        <button type="button" onClick={reessayer} data-reessayer-demo style={{ border: 0, borderRadius: 999, padding: "11px 18px", background: "#FF2E9A", color: "#fff", fontWeight: 800, font: "inherit" }}>
          {P.reessayer}
        </button>
        <button type="button" onClick={fermer} data-fermer-demo style={{ border: 0, borderRadius: 999, padding: "11px 18px", background: "rgba(255,255,255,.12)", color: "#FFF4E6", fontWeight: 700, font: "inherit" }}>
          {P.fermer}
        </button>
      </div>
    </div>
  );
}

function Demo({ demo, onFini, onCreer, onDeja }: { demo: DemoBienvenue | null; onFini: () => void; onCreer: () => void; onDeja: () => void }) {
  const [s, setS] = useState<Etat>(DEPART);
  const minuteurs = useRef<number[]>([]);
  const scene = useRef<HTMLDivElement>(null);
  const cibles = useRef<Record<string, HTMLElement | null>>({});
  const [doigtXY, setDoigtXY] = useState<{ x: number; y: number } | null>(null);
  const figs = demo?.figurines ?? [];
  const { moi, pote, b, c, d } = distribution(figs);

  const jouer = useCallback(
    (depuis: number) => {
      minuteurs.current.forEach((t) => window.clearTimeout(t));
      minuteurs.current = [];
      let e = { ...DEPART };
      const p = plan(figs);
      for (const [t, f] of p) if (t < depuis) e = { ...e, ...f(e) };
      setS(e);
      for (const [t, f] of p) if (t >= depuis) minuteurs.current.push(window.setTimeout(() => setS((x) => ({ ...x, ...f(x) })), t - depuis));
    },
    // (les figurines ne changent pas pendant la démo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [figs.length],
  );
  useEffect(() => {
    if (!demo) return;
    const calme = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => jouer(calme ? FIN_DEMO_MS : 0), 0);
    return () => {
      window.clearTimeout(t);
      minuteurs.current.forEach((x) => window.clearTimeout(x));
    };
  }, [demo, jouer]);

  // (le doigt : posé sur ce qu'il montre ; la cible vient peut-être d'apparaître, un tour plus tard)
  useLayoutEffect(() => {
    const sc = scene.current;
    if (!s.doigt || !sc) return void setDoigtXY(null);
    const t = window.setTimeout(() => {
      const el = cibles.current[s.doigt ?? ""];
      if (!el) return setDoigtXY(null);
      const r = el.getBoundingClientRect();
      const cc = sc.getBoundingClientRect();
      setDoigtXY({ x: r.left - cc.left + r.width / 2, y: r.top - cc.top + r.height / 2 });
    }, 30);
    return () => window.clearTimeout(t);
  }, [s.doigt]);

  const ref = (cle: string) => (el: HTMLElement | null) => {
    cibles.current[cle] = el;
  };
  const video = demo?.video;
  // (la vidéo part 3 s avant le moment drôle : le temps qu'elle se charge, la figurine réagit dessus)
  const gag = video ? Math.max(0, video.debut + video.gag - 3) : 0;
  const tChrono = minuteDemo(gag + s.chrono);
  const cle = ETAPES_DEMO[s.etape]?.cle ?? "fin";

  return (
    <div className="bd" role="dialog" aria-modal="true" aria-label="Bienvenue sur Clikme" data-bienvenue-demo data-etape={cle}>
      <div className="bd-app">
        <header className="bd-haut">
          <span className="bd-logo" aria-hidden="true">
            clik<b>me</b>
          </span>
          <span className="bd-points" aria-hidden="true">
            {ETAPES_DEMO.map((x, k) => (
              <i key={x.cle} className={k < s.etape ? "fait" : k === s.etape ? "la" : ""} />
            ))}
          </span>
          <button type="button" className="bd-passer" onClick={onFini} data-passer-demo>
            {P.passer}
          </button>
        </header>

        <div className="bd-scene" data-temps={cle} ref={scene}>
          {!demo || !moi || !pote ? (
            <div className="bd-attente" aria-busy="true" />
          ) : (
            <>
              {/* 0 · pas coiffé ? pas grave : la tête du matin (un dessin) devient la figurine */}
              <div className={`bd-l l-matin${s.pouf ? " pouf" : ""}`} aria-hidden="true" data-matin-demo={s.pouf ? "figurine" : "tete"}>
                <div className="bd-matin">
                  <span className="bd-tete-matin">
                    <i className="mt-cheveux" />
                    <i className="mt-meche m1" />
                    <i className="mt-meche m2" />
                    <i className="mt-yeux" />
                    <i className="mt-bouche" />
                  </span>
                  <span className="bd-nuage">💨</span>
                  <span className="bd-matin-fig">
                    <FigDemo f={moi} h={190} e={s.pouf ? "sourire" : null} />
                  </span>
                </div>
                <p className="bd-titre-matin">
                  {P.pasCoiffe} <b>{P.pasGrave}</b>
                </p>
                <small className="bd-sous-matin">{P.parlePourToi}</small>
              </div>

              {/* 1 · la figurine en vidéo (le fil « 🎭 Figurines », « ＋ Créer ») */}
              <div className="bd-l l-video" aria-hidden="true" data-video-figurine={s.filme ? "1" : "0"}>
                <div className="bd-onglets">
                  <span className="la">{P.figurines}</span>
                  <span className={`bd-creer-video${s.tape > 0 && s.tapeSur === "creer" ? " tape" : ""}`} ref={ref("creer")}>
                    {P.creerVideo}
                  </span>
                </div>
                <div className={`bd-rue${s.filme ? " filme" : ""}`}>
                  <small>
                    <i />
                    {P.filme}
                  </small>
                  <span className="bd-rue-fig">
                    <FigDemo f={moi} h={170} e={s.filme ? "sourire" : null} />
                  </span>
                  <p className="bd-sous">{P.ditVideo}</p>
                  <span className="bd-rue-boutons">
                    <span>{P.reagir}</span>
                    <span>{P.repondre}</span>
                  </span>
                </div>
              </div>

              {/* 2 · la vidéo drôle, et ma figurine qui réagit */}
              <div className="bd-l l-reaction" aria-hidden="true">
                <div className="bd-tele">
                  {video && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="bd-tele-image" src={vignetteYouTube(video.id)} alt="" referrerPolicy="no-referrer" />
                      {s.video && (
                        <iframe
                          title={video.titre || "La vidéo"}
                          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&mute=1&playsinline=1&controls=0&disablekb=1&fs=0&rel=0&modestbranding=1&iv_load_policy=3&start=${gag}`}
                          allow="autoplay; encrypted-media; picture-in-picture"
                          data-video-demo={video.id}
                        />
                      )}
                    </>
                  )}
                  <span className="bd-chrono">{tChrono}</span>
                </div>
                <div className={`bd-moi${s.rit ? " rit" : ""}`} ref={ref("moi")} data-moi-demo>
                  {s.rit && <span className="bd-grand-emo">😂</span>}
                  <FigDemo f={moi} h={180} e={s.rit ? "rire" : null} />
                </div>
                <div className="bd-rang">
                  {[b, c, d].map((f, k) => (
                    <span key={`${f.id}-${k}`} className={s.rientAussi ? "rit" : ""}>
                      {s.rientAussi && <i>{["🤣", "😂", "😆"][k]}</i>}
                      <FigDemo f={f} h={64} e={s.rientAussi ? "rire" : null} />
                    </span>
                  ))}
                  {s.rientAussi && <small>{P.aLaSeconde}</small>}
                </div>
              </div>

              {/* 3 · je l'envoie à un pote */}
              <div className="bd-l l-envoi" aria-hidden="true">
                <div className="bd-moment">
                  <span className="bd-moment-carte">
                    <FigDemo f={moi} h={84} e="rire" />
                  </span>
                  <b>😂 {tChrono}</b>
                </div>
                <div className={`bd-feuille${s.envoi ? " la" : ""}`} data-envoi-demo>
                  <b className="bd-feuille-titre">{P.envoyerA}</b>
                  <div className="bd-amis">
                    {[pote, b, c].map((f, k) => (
                      <span key={`${f.id}-${k}`} className={k === 0 && s.tape > 0 && s.tapeSur === "pote" ? "choisi" : ""} ref={k === 0 ? ref("pote") : undefined}>
                        <span className="bd-rond">
                          <FigDemo f={f} h={58} e={null} />
                        </span>
                        <small>{f.prenom}</small>
                      </span>
                    ))}
                  </div>
                  <p className={`bd-envoye${s.envoye ? " la" : ""}`} data-envoye-demo={s.envoye ? "1" : "0"}>
                    {P.envoye(pote.prenom)}
                  </p>
                </div>
              </div>

              {/* 4 · ça clashe : qui a raison ? */}
              <div className="bd-l l-clash" aria-hidden="true" data-clash-demo>
                <p className="bd-question">{P.quiARaison}</p>
                <div className="bd-face">
                  <span>
                    <FigDemo f={moi} h={140} e="rire" />
                    <small>{P.campMoi}</small>
                  </span>
                  <b className="bd-vs">⚔️</b>
                  <span>
                    <FigDemo f={pote} h={140} e={s.replique ? "surprise" : null} />
                    <small>{P.campAmi}</small>
                  </span>
                </div>
                <p className={`bd-replique${s.replique ? " la" : ""}`}>
                  <b>🎙 {pote.prenom}</b> {P.repliqueAmi}
                </p>
                <div className="bd-tribunes">
                  <div data-cote-demo="moi">
                    <span className="bd-tetes">
                      {[b, c].slice(0, Math.min(2, s.cotes)).map((f, k) => (
                        <span key={`${f.id}-${k}`} className="bd-rond petit">
                          <FigDemo f={f} h={44} e="rire" />
                        </span>
                      ))}
                    </span>
                    <small>{s.cotes >= 1 ? P.avec([b, c].slice(0, Math.min(2, s.cotes)).map((f) => f.prenom), P.avecMoi) : " "}</small>
                  </div>
                  <div data-cote-demo="pote">
                    <span className="bd-tetes">
                      {s.cotes >= 3 && (
                        <span className="bd-rond petit">
                          <FigDemo f={d} h={44} e={null} />
                        </span>
                      )}
                    </span>
                    <small>{s.cotes >= 3 ? P.avec([d.prenom], pote.prenom) : " "}</small>
                  </div>
                </div>
              </div>

              {/* 5 · l'épisode, en story */}
              <div className="bd-l l-episode" aria-hidden="true" data-episode-demo>
                <div className="bd-story">
                  <small>{PHRASES_EPISODE.emission}</small>
                  <div className="bd-story-face">
                    <FigDemo f={moi} h={96} e="rire" />
                    <b>⚔️</b>
                    <FigDemo f={pote} h={96} e={null} />
                  </div>
                  <p>{PHRASES_EPISODE.carteGagne}</p>
                  <span>{PHRASES_EPISODE.tribune}</span>
                </div>
                <p className="bd-serie">{P.serie}</p>
                <div className="bd-partage">
                  <span className={s.story ? "tape" : ""} ref={ref("story")} data-story-demo={s.story ? "1" : "0"}>
                    {P.story}
                  </span>
                  <span>{P.lien}</span>
                </div>
              </div>

              <div className="bd-recap" aria-hidden="true">
                {P.recap.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
            </>
          )}

          <div className="bd-legende" aria-live="polite" hidden={!demo}>
            {moi && (
              <span className="bd-avatar" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={moi.tete} alt="" />
              </span>
            )}
            <p data-phrase-demo>{s.phrase}</p>
          </div>
          {doigtXY && (
            <span className="bd-doigt" style={{ left: doigtXY.x, top: doigtXY.y }} aria-hidden="true" data-doigt-demo={s.doigt ?? ""}>
              👆
              {s.tape > 0 && s.tapeSur === s.doigt && <i key={s.tape} className="bd-onde" />}
            </span>
          )}
        </div>

        <footer className="bd-bas">
          <button type="button" className="bd-creer" onClick={onCreer} data-creer-demo>
            {P.creer}
          </button>
          <button type="button" className="bd-deja" onClick={onDeja} data-deja-demo>
            {P.deja}
          </button>
          {s.fin && (
            <button type="button" className="bd-revoir" onClick={() => jouer(0)} data-revoir-demo>
              ↻ {P.revoir}
            </button>
          )}
        </footer>
      </div>
      <style>{STYLES_DEMO}</style>
    </div>
  );
}

const STYLES_DEMO = `
.bd{position:fixed;inset:0;z-index:1100;display:flex;overscroll-behavior:contain;touch-action:manipulation;justify-content:center;background:radial-gradient(120% 50% at 0% 0%,rgba(245,162,58,.2),transparent 60%),radial-gradient(120% 50% at 100% 0%,rgba(255,46,154,.16),transparent 60%),#120c09;color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif}
.bd-app{position:relative;display:flex;flex-direction:column;width:100%;max-width:480px;height:100%;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
.bd-haut{display:flex;align-items:center;gap:10px;padding:12px 16px 6px;z-index:6}
.bd-logo{font-weight:900;font-size:19px;letter-spacing:-.03em}
.bd-logo b{color:#FF2E9A}
.bd-points{display:flex;flex:1;justify-content:center;gap:5px}
.bd-points i{width:7px;height:7px;border-radius:9px;background:rgba(255,255,255,.18);transition:width .3s,background .3s}
.bd-points i.la{width:20px;background:#FF2E9A}
.bd-points i.fait{background:#FF8FCB}
.bd-passer{min-height:44px;padding:0 8px;border:0;background:none;color:#CDB8A4;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.bd-scene{position:relative;flex:1;min-height:0;overflow:hidden}
.bd-scene>*{position:absolute}
.bd-attente{inset:0}
.bd-fig{position:relative;display:inline-block;flex:none}
.bd-corps{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5));user-select:none}
.bd-tete{position:absolute}
.bd-tete img{position:absolute;inset:0;width:100%;height:100%;max-width:none;opacity:0}
.bd-tete img.vue{opacity:1}
.bd-l{inset:0 0 64px;display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 12px 0;opacity:0;transform:translateY(14px);transition:opacity .45s,transform .45s cubic-bezier(.2,.9,.3,1.2);pointer-events:none}
.bd-scene[data-temps="matin"] .l-matin,.bd-scene[data-temps="video"] .l-video,.bd-scene[data-temps="reaction"] .l-reaction,.bd-scene[data-temps="envoi"] .l-envoi,.bd-scene[data-temps="clash"] .l-clash,.bd-scene[data-temps="episode"] .l-episode{opacity:1;transform:none}
.bd-scene[data-temps="fin"] .l-episode{opacity:.25;transform:none}
.l-matin{justify-content:center;text-align:center}
.bd-matin{position:relative;width:200px;height:210px;display:grid;place-items:center}
.bd-tete-matin{position:absolute;left:50%;top:50%;width:120px;height:140px;margin:-60px 0 0 -60px;border-radius:56px 56px 50px 50px;background:#e8c4a0;transition:opacity .25s,transform .35s}
.bd-tete-matin i{position:absolute;display:block}
.mt-cheveux{left:6px;right:6px;top:-16px;height:42px;border-radius:36px 36px 10px 10px;background:#5a3a24;transform:rotate(-6deg)}
.mt-meche{width:16px;height:30px;border-radius:9px;background:#5a3a24;top:-28px}
.mt-meche.m1{left:36px;transform:rotate(-30deg)}
.mt-meche.m2{right:28px;transform:rotate(35deg)}
.mt-yeux{left:30px;right:30px;top:66px;height:5px;border-left:20px solid #2a1a10;border-right:20px solid #2a1a10;border-radius:4px}
.mt-bouche{left:50%;top:96px;width:26px;height:7px;margin-left:-13px;border-radius:6px;background:#8a4a3a}
.bd-tete-matin{animation:bd-baille 1.2s ease-in-out infinite alternate}
.bd-nuage{position:absolute;left:50%;top:50%;font-size:70px;transform:translate(-50%,-50%) scale(0);opacity:0}
.bd-matin-fig{position:absolute;inset:0;display:grid;place-items:end center;opacity:0;transform:scale(.6);transition:opacity .35s .2s,transform .45s .2s cubic-bezier(.2,1.4,.4,1)}
.l-matin.pouf .bd-tete-matin{opacity:0;transform:scale(.4)}
.l-matin.pouf .bd-nuage{animation:bd-pouf .6s ease-out}
.l-matin.pouf .bd-matin-fig{opacity:1;transform:none}
.bd-titre-matin{margin:6px 0 0;font-size:29px;line-height:1.05;font-weight:900;letter-spacing:-.035em}
.bd-titre-matin b{color:#FF2E9A}
.bd-sous-matin{max-width:300px;font-size:14px;line-height:1.45;color:#CDB8A4;font-weight:500}
.bd-onglets{display:flex;justify-content:space-between;width:100%}
.bd-onglets span{padding:7px 12px;border-radius:999px;background:#1c1411;border:1px solid rgba(255,196,140,.14);font-size:13px;font-weight:800}
.bd-onglets .la{border-color:#F5A23A}
.bd-creer-video{color:#FF2E9A;border-color:#FF2E9A!important}
.bd-creer-video.tape{background:#FF2E9A!important;color:#fff}
.bd-rue{position:relative;flex:1;min-height:0;width:100%;border-radius:18px;overflow:hidden;background:linear-gradient(180deg,#5b6b7a 0%,#7d6a58 55%,#3a2a1e 56%,#1c1411 100%);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;padding-bottom:12px;opacity:.35;transition:opacity .4s}
.bd-rue.filme{opacity:1}
.bd-rue small{position:absolute;top:10px;left:12px;display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700}
.bd-rue small i{width:9px;height:9px;border-radius:50%;background:#FF2E9A;animation:bd-rec 1s steps(2) infinite}
.bd-rue.filme .bd-rue-fig .bd-fig{animation:bd-parle .25s ease-in-out infinite alternate}
.bd-sous{margin:0 12px;padding:7px 10px;border-radius:10px;background:rgba(0,0,0,.55);font-size:13.5px;font-weight:600;line-height:1.35;text-align:center;opacity:0;transition:opacity .3s .4s}
.bd-rue.filme .bd-sous{opacity:1}
.bd-rue-boutons{display:flex;gap:6px}
.bd-rue-boutons span{padding:6px 11px;border-radius:999px;background:rgba(28,20,17,.9);border:1px solid rgba(255,196,140,.14);font-size:12px;font-weight:800}
.bd-serie{margin:0;font-size:21px;line-height:1.1;font-weight:900;letter-spacing:-.03em;text-align:center;max-width:320px}
.bd-tele{position:relative;flex:none;width:100%;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000;box-shadow:0 14px 30px rgba(0,0,0,.55)}
.bd-tele-image,.bd-tele iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover;max-width:none;pointer-events:none}
.bd-chrono{position:absolute;right:6px;bottom:4px;padding:0 5px;border-radius:4px;background:rgba(0,0,0,.55);color:#fff;font-size:10px;font-weight:700;font-variant-numeric:tabular-nums}
.bd-moi{position:relative;display:flex;justify-content:center;margin-top:4px}
.bd-moi.rit .bd-fig{animation:bd-rit .35s ease-in-out 6 alternate}
.bd-grand-emo{position:absolute;right:-34px;top:-6px;z-index:2;font-size:40px;animation:bd-pop .35s cubic-bezier(.2,1.6,.4,1)}
.bd-rang{display:flex;align-items:flex-end;gap:10px}
.bd-rang>span{position:relative}
.bd-rang>span.rit .bd-fig{animation:bd-rit .4s ease-in-out 3 alternate}
.bd-rang i{position:absolute;left:50%;top:-14px;z-index:2;font-style:normal;font-size:18px;transform:translateX(-50%);animation:bd-pop .35s cubic-bezier(.2,1.6,.4,1)}
.bd-rang small{align-self:center;font-size:12px;font-weight:700;color:#CDB8A4}
.l-envoi{gap:14px}
.bd-moment{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:18px;background:#1c1411;border:1px solid rgba(255,196,140,.14)}
.bd-moment b{font-size:17px;font-variant-numeric:tabular-nums}
.bd-moment-carte{display:grid;place-items:end center;width:64px;height:92px;border-radius:12px;overflow:hidden;background:#261b16}
.bd-feuille{width:100%;box-sizing:border-box;padding:14px;border-radius:22px;background:#FFF4E6;color:#2a1a10;box-shadow:0 -10px 30px rgba(0,0,0,.5);transform:translateY(40px);opacity:0;transition:transform .4s cubic-bezier(.2,1,.3,1),opacity .3s}
.bd-feuille.la{transform:none;opacity:1}
.bd-feuille-titre{display:block;font-size:17px;font-weight:800;margin-bottom:10px}
.bd-amis{display:flex;gap:14px}
.bd-amis>span{display:flex;flex-direction:column;align-items:center;gap:4px}
.bd-amis small{font-size:12px;font-weight:700}
.bd-rond{display:grid;place-items:end center;width:58px;height:58px;border-radius:50%;overflow:hidden;background:#261b16;border:3px solid #F5A23A}
.bd-rond.petit{width:40px;height:40px;border-width:2px}
.bd-amis .choisi .bd-rond{border-color:#FF2E9A;box-shadow:0 0 0 3px rgba(255,46,154,.3)}
.bd-envoye{margin:12px 0 0;font-size:14px;font-weight:800;color:#0b7a52;opacity:0;transition:opacity .3s}
.bd-envoye.la{opacity:1}
.bd-question{margin:4px 0 0;font-size:28px;font-weight:900;letter-spacing:-.03em}
.bd-face{display:flex;align-items:flex-end;justify-content:center;gap:8px}
.bd-face>span{display:flex;flex-direction:column;align-items:center;gap:4px}
.bd-face small{padding:3px 10px;border-radius:999px;background:#1c1411;border:1px solid rgba(255,196,140,.14);font-size:12px;font-weight:800}
.bd-vs{padding-bottom:46px;font-size:26px;color:#FF2E9A}
.bd-replique{margin:0;max-width:320px;padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.5);font-size:13.5px;font-weight:600;line-height:1.35;text-align:center;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s}
.bd-replique.la{opacity:1;transform:none}
.bd-replique b{color:#F5A23A}
.bd-tribunes{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}
.bd-tribunes>div{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:74px;padding:8px;border-radius:16px;border:1px solid rgba(255,196,140,.14);background:#1c1411}
.bd-tribunes small{font-size:11.5px;font-weight:700;color:#CDB8A4;text-align:center}
.bd-tetes{display:flex;gap:4px;min-height:40px}
.bd-tetes>span{animation:bd-pop2 .35s cubic-bezier(.2,1.6,.4,1)}
.l-episode{justify-content:center;gap:10px}
.bd-story{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:190px;aspect-ratio:9/16;max-height:100%;box-sizing:border-box;padding:14px;border-radius:22px;background:#1c1411;border:2px solid #FF2E9A;text-align:center;box-shadow:0 20px 36px -16px rgba(255,46,154,.85)}
.bd-story small{font-size:11px;font-weight:700;color:#CDB8A4}
.bd-story-face{display:flex;align-items:flex-end;gap:2px}
.bd-story-face b{padding-bottom:30px;color:#FF2E9A}
.bd-story p{margin:0;font-size:19px;line-height:1.1;font-weight:900;letter-spacing:-.03em}
.bd-story>span{font-size:12px;color:#CDB8A4}
.bd-partage{display:flex;gap:8px}
.bd-partage span{padding:10px 16px;border-radius:999px;background:#1c1411;border:1px solid rgba(255,196,140,.14);font-size:14px;font-weight:800}
.bd-partage span.tape{background:#FF2E9A;border-color:#FF2E9A;color:#fff}
.bd-recap{left:12px;right:12px;bottom:66px;z-index:6;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:10px;border-radius:18px;background:rgba(18,12,9,.92);box-shadow:0 0 24px 12px rgba(18,12,9,.9);opacity:0;transform:translateY(10px);transition:opacity .5s,transform .5s;pointer-events:none}
.bd-recap span{padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,196,140,.3);font-size:12px;font-weight:700}
.bd-scene[data-temps="fin"] .bd-recap{opacity:1;transform:none}
.bd-legende{left:10px;right:10px;bottom:10px;z-index:11;display:flex;align-items:center;gap:8px}
.bd-legende[hidden]{display:none}
.bd-avatar{flex:none;width:38px;height:38px;border-radius:50%;overflow:hidden;border:2px solid #FF2E9A;background:#261b16}
.bd-avatar img{width:100%;height:100%;object-fit:cover;max-width:none}
.bd-legende p{margin:0;padding:8px 12px;border-radius:16px 16px 16px 5px;background:#FFF4E6;color:#2a1a10;font-weight:800;font-size:14px;line-height:1.3}
.bd-doigt{z-index:12;width:34px;height:34px;margin:-6px 0 0 -10px;font-size:30px;line-height:1;pointer-events:none;transition:left .7s cubic-bezier(.4,.1,.3,1),top .7s cubic-bezier(.4,.1,.3,1);filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}
.bd-onde{position:absolute;left:4px;top:-2px;width:26px;height:26px;border-radius:50%;border:3px solid #fff;opacity:0;animation:bd-tape .5s ease-out}
.bd-bas{display:grid;gap:6px;padding:10px 16px 14px;z-index:6}
.bd-creer{min-height:52px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:18px;box-shadow:0 10px 28px rgba(255,46,154,.38);cursor:pointer}
.bd-scene[data-temps="fin"]~.bd-bas .bd-creer{animation:bd-appel 1s ease-in-out infinite alternate}
.bd-deja,.bd-revoir{min-height:40px;border:0;background:none;color:#FFF4E6;font:inherit;font-weight:700;font-size:14px;text-decoration:underline;text-underline-offset:3px;opacity:.88;cursor:pointer}
.bd-revoir{text-decoration:none;color:#CDB8A4;font-size:13px}
.bd-passer:focus-visible,.bd-creer:focus-visible,.bd-deja:focus-visible,.bd-revoir:focus-visible{outline:2px solid #FFF4E6;outline-offset:3px}
@keyframes bd-rit{to{transform:translateY(-5px) rotate(-4deg)}}
@keyframes bd-pop{from{transform:translateX(-50%) scale(0)}}
@keyframes bd-pop2{from{transform:scale(0)}}
@keyframes bd-pouf{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
@keyframes bd-baille{to{transform:rotate(-4deg) translateY(3px)}}
@keyframes bd-rec{to{opacity:.2}}
@keyframes bd-parle{to{transform:translateY(-2px)}}
@keyframes bd-tape{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(1.6)}}
@keyframes bd-appel{to{transform:scale(1.03);box-shadow:0 10px 30px rgba(255,46,154,.6)}}
@media (prefers-reduced-motion:reduce){.bd *{animation:none!important;transition:none!important}}
`;
