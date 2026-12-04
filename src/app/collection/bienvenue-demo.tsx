"use client";

/**
 * 👋 LA BIENVENUE EN DÉMO (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo.ts`, `docs/audit-ux.md` section 15). Refaite le
 * 4 décembre 2026 (lot E7 de `docs/univers/suite.md`), puis refaite l'après-midi même : maquette v6 validée,
 * https://claude.ai/artifact/L4SMKMEtkJ99xvfQqMWr6Y ; scénario et phrases, https://claude.ai/artifact/DGADrtHprzyN9eyaCs9Dr9.
 *
 * « La journée d'Elodie », racontée par Pablito (la voix enregistrée du propriétaire, jamais une voix de synthèse ; tant
 * qu'elle n'est pas arrivée, la démo se joue sans elle), une seule phrase courte en haut de l'écran, des écrans qui
 * reprennent ceux de l'appli (le fil, sa pancarte, les camps, la scène « Qui a raison ? », l'épisode, « ⭐ Mes moments
 * forts ») :
 *   0. un toucher pour le son (« ▶ Regarder (avec le son) ») : sur iPhone, le son ne part qu'après un toucher ;
 *   1. sa vraie tête du matin (la photo déposée par l'administrateur, avec son accord), un « pouf », sa figurine entière ;
 *   2. une vidéo la fait rire : elle plante sa réaction à la seconde, et voit qui a ri avec elle ;
 *   3. Fabiano n'a pas ri du tout : chacun dans son camp, avec sa pancarte ;
 *   4. elle le défie : son argument, sa réponse avec sa voix ; les autres soutiennent l'un ou l'autre ;
 *   5. leur échange devient un épisode : le verdict sépare les soutiens et les trois mentions ; « ↗ Partager » ;
 *   6. il se range dans « ⭐ Mes moments forts », puis « Et demain, ta figurine pourra te raconter… » (au futur).
 *   puis « À toi ! ». « Créer ma figurine », « J'ai déjà une figurine » et « Passer » sont là dès la première seconde.
 *
 * Tout ce qui s'y dit est écrit d'avance : la démo ne se fait jamais passer pour une vraie conversation. La vidéo est une
 * vraie vidéo YouTube, lue sans le son. Si la démo ne peut pas se jouer (pas assez de figurines prêtes, pas de vidéo, le
 * serveur muet), l'ancienne bienvenue la remplace (`secours`).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DEMO_BIENVENUE, ETAPES_DEMO, FIN_DEMO_MS, PHRASES_DEMO as P, VOIX_DEMO, VOIX_DEMO_PRETES, minuteDemo, type DemoBienvenue, type FigurineDemo } from "@/lib/direct/bienvenue-demo";
import { vignetteYouTube } from "@/lib/direct/tele";
import type { ExpressionVisage } from "@/lib/direct/visage-essai";
import { Pancarte } from "./pancarte";

/**
 * Une figurine de la démo, assise. Sans expression : le corps avec sa tête, d'un seul tenant (plus de raccord au visage) ;
 * avec une expression : le corps sans sa tête, et la tête de l'expression posée au même endroit.
 */
function FigDemo({ f, h, e }: { f: FigurineDemo; h: number; e?: ExpressionVisage | null }) {
  const [bx, by, bw, bh] = f.boite;
  const choisie = e && f.expressions[e] ? e : null;
  return (
    <span className="bd-fig" style={{ width: Math.round(h * f.ratio), height: h }} data-fig-demo={f.id} data-expression={choisie ?? "neutre"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`bd-corps${choisie ? " vue" : ""}`} src={f.corps} alt="" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`bd-corps bd-entier${choisie ? "" : " vue"}`} src={f.corpsEntier} alt="" draggable={false} />
      <span className="bd-tete" style={{ left: `${bx * 100}%`, top: `${by * 100}%`, width: `${bw * 100}%`, height: `${bh * 100}%` }}>
        {Object.entries(f.expressions).map(([k, src]) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={src} alt="" draggable={false} className={choisie === k ? "vue" : ""} />
        ))}
      </span>
    </span>
  );
}

/** Sa tête dans un rond (comme sur les écrans de l'appli), habituelle ou d'une expression. */
function Rond({ f, t, e, classe }: { f: FigurineDemo; t: number; e?: ExpressionVisage | null; classe?: string }) {
  const src = (e && f.expressions[e]) || f.tete;
  return (
    <span className={`bd-rond${classe ? ` ${classe}` : ""}`} style={{ width: t, height: t }} data-rond-demo={f.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} />
    </span>
  );
}

/** Fait dire une phrase à Pablito (le même lecteur d'un temps à l'autre : sur iPhone, c'est lui que le toucher a ouvert). */
function dire(a: HTMLAudioElement, src: string, parle: (oui: boolean) => void) {
  a.pause();
  a.muted = false;
  a.src = src;
  a.onplaying = () => parle(true);
  a.onended = a.onpause = () => parle(false);
  void a.play().catch(() => parle(false));
  return a;
}

type Etat = {
  /** -1 : le départ (un toucher pour le son) ; 0 à 5 : les six temps ; 6 : la fin */
  etape: number;
  pouf: boolean;
  video: boolean;
  rit: boolean;
  plantee: boolean;
  aussi: boolean;
  /** les têtes arrivées dans les camps (0 à 4 : elle, deux autres, puis lui) */
  camps: number;
  tourLui: boolean;
  tourElle: boolean;
  passe: boolean;
  coeur: boolean;
  partage: boolean;
  demain: boolean;
  doigt: string | null;
  /** chaque toucher du doigt (son onde), et ce qu'il touchait */
  tape: number;
  tapeSur: string | null;
};
const DEPART: Etat = { etape: -1, pouf: false, video: false, rit: false, plantee: false, aussi: false, camps: 0, tourLui: false, tourElle: false, passe: false, coeur: false, partage: false, demain: false, doigt: null, tape: 0, tapeSur: null };

/** Les figurines de la démo : l'héroïne, celui qui n'est pas d'accord, et deux autres (jamais la figurine du propriétaire, s'il y en a assez). */
function distribution(demo: DemoBienvenue | null) {
  const figs = demo?.figurines ?? [];
  const par = (id?: string) => figs.find((f) => f.id === id);
  const autres = figs.filter((f) => !f.moi);
  const ordre = autres.length >= 3 ? autres : figs;
  const elle = par(demo?.histoire?.heroine) ?? ordre[0];
  const lui = par(demo?.histoire?.pote) ?? ordre.find((f) => f !== elle);
  const reste = ordre.filter((f) => f !== elle && f !== lui);
  return { elle, lui, b: reste[0] ?? lui, c: reste[1] ?? reste[0] ?? lui };
}

const E = Object.fromEntries(ETAPES_DEMO.map((x) => [x.cle, x.ms])) as Record<(typeof ETAPES_DEMO)[number]["cle"], number>;

/** Le minutage de la démo (en ms, depuis le toucher du départ). */
function plan(): [number, (e: Etat) => Partial<Etat>][] {
  const taper = (s: Etat): Partial<Etat> => ({ tape: s.tape + 1, tapeSur: s.doigt });
  return [
    // 1 · sa vraie tête du matin, puis sa figurine
    [E.matin, () => ({ etape: 0 })],
    [E.matin + 5000, () => ({ pouf: true })],
    // 2 · une vidéo la fait rire : sa réaction à la seconde, et ceux qui ont ri avec elle
    [E.rire, () => ({ etape: 1, video: true })],
    [E.rire + 2000, () => ({ doigt: "elle" })],
    [E.rire + 2800, (s) => ({ ...taper(s), rit: true, plantee: true })],
    [E.rire + 4500, () => ({ aussi: true, doigt: null })],
    // 3 · Fabiano n'a pas ri du tout
    [E.desaccord, () => ({ etape: 2, video: false })],
    [E.desaccord + 500, () => ({ camps: 1 })],
    [E.desaccord + 1200, () => ({ camps: 2 })],
    [E.desaccord + 1800, () => ({ camps: 3 })],
    [E.desaccord + 2600, () => ({ camps: 4 })],
    // 4 · elle le défie
    [E.defi, () => ({ etape: 3 })],
    [E.defi + 600, () => ({ tourLui: true })],
    [E.defi + 3000, () => ({ doigt: "voix" })],
    [E.defi + 3700, (s) => ({ ...taper(s), tourElle: true })],
    [E.defi + 4300, () => ({ doigt: null })],
    [E.defi + 5000, () => ({ passe: true })],
    [E.defi + 6700, () => ({ coeur: true })],
    // 5 · leur échange devient un épisode
    [E.episode, () => ({ etape: 4 })],
    [E.episode + 4000, () => ({ doigt: "partager" })],
    [E.episode + 4600, (s) => ({ ...taper(s), partage: true })],
    [E.episode + 5400, () => ({ doigt: null })],
    // 6 · ça devient son histoire
    [E.histoire, () => ({ etape: 5 })],
    [E.histoire + 3400, () => ({ demain: true })],
    [FIN_DEMO_MS, () => ({ etape: 6 })],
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
  const { elle, lui, b, c } = distribution(demo);
  // 🎙 la voix de Pablito : seulement pour l'histoire qu'il raconte (Elodie et Fabiano), et ses fichiers arrivés
  const avecVoix = Boolean(demo?.histoire) && VOIX_DEMO_PRETES.length > 0;
  const son = useRef<HTMLAudioElement | null>(null);
  const [parle, setParle] = useState(false);
  const [bouche, setBouche] = useState(false);

  const jouer = useCallback((depuis: number) => {
    minuteurs.current.forEach((t) => window.clearTimeout(t));
    minuteurs.current = [];
    let e = { ...DEPART };
    const p = plan();
    for (const [t, f] of p) if (t < depuis || (depuis === 0 && t === 0)) e = { ...e, ...f(e) };
    setS(e);
    for (const [t, f] of p) if (t >= depuis && !(depuis === 0 && t === 0)) minuteurs.current.push(window.setTimeout(() => setS((x) => ({ ...x, ...f(x) })), t - depuis));
  }, []);
  useEffect(
    () => () => {
      minuteurs.current.forEach((x) => window.clearTimeout(x));
      son.current?.pause();
    },
    [],
  );
  const regarder = () => {
    // (le toucher ouvre le son sur iPhone : une première lecture, muette, dans le geste même)
    if (avecVoix) {
      const a = new Audio();
      a.muted = true;
      void a.play().catch(() => undefined);
      son.current = a;
    }
    const calme = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    jouer(calme ? FIN_DEMO_MS : 0);
  };

  // 🎙 à chaque temps, sa phrase (si son enregistrement est arrivé) ; sa bouche bouge tant qu'il parle
  useEffect(() => {
    if (!avecVoix || s.etape < 0) return;
    const nom = VOIX_DEMO[s.etape];
    if (!nom || !VOIX_DEMO_PRETES.includes(nom)) return;
    son.current = dire(son.current ?? new Audio(), `/collection/pablito/${nom}.mp3`, setParle);
  }, [s.etape, avecVoix]);
  useEffect(() => {
    if (!parle) return;
    const t = window.setInterval(() => setBouche((x) => !x), 170);
    return () => window.clearInterval(t);
  }, [parle]);

  // (le doigt : posé sur ce qu'il montre ; la cible vient peut-être d'apparaître, un tour plus tard)
  useLayoutEffect(() => {
    const sc = scene.current;
    if (!s.doigt || !sc) return;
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
  const tape = (cle: string) => (s.tape > 0 && s.tapeSur === cle ? " tape" : "");

  const video = demo?.video;
  // (la vidéo part 3 s avant le moment drôle : le temps qu'elle se charge, la figurine réagit dessus)
  const debutLecture = video ? Math.max(0, video.debut + video.gag - 3) : 0;
  const tGag = minuteDemo(video ? video.debut + video.gag : 0);
  const cle = s.etape < 0 ? "depart" : (ETAPES_DEMO[s.etape]?.cle ?? "fin");
  const haut = s.etape < 0 ? "" : s.etape >= ETAPES_DEMO.length ? P.hautFin : P.haut[s.etape];
  const prenoms = elle && lui ? { elle: elle.prenom, lui: lui.prenom } : { elle: "", lui: "" };

  return (
    <div className="bd" role="dialog" aria-modal="true" aria-label="Bienvenue sur Clikme" data-bienvenue-demo data-etape={cle} data-voix-demo={avecVoix ? "1" : "0"}>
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
        <p className="bd-phrase" aria-live="polite" data-phrase-demo>
          {haut}
        </p>

        <div className="bd-scene" data-temps={cle} ref={scene}>
          {!demo || !elle || !lui ? (
            <div className="bd-attente" aria-busy="true" />
          ) : (
            <>
              {/* 0 · le départ : un toucher pour le son */}
              <div className="bd-l l-depart" data-depart-demo>
                <span className="bd-pablito-grand" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/api/direct/guide/neutre-n" alt="" />
                </span>
                <p className="bd-depart-titre">{demo.histoire ? P.depart(elle.prenom) : P.departSans}</p>
                <button type="button" className="bd-regarder" onClick={regarder} data-regarder-demo>
                  {avecVoix ? P.regarderSon : P.regarder}
                </button>
              </div>

              {/* 1 · sa vraie tête du matin, un « pouf », sa figurine */}
              <div className={`bd-l l-matin${s.pouf ? " pouf" : ""}`} aria-hidden="true" data-matin-demo={s.pouf ? "figurine" : demo.matin ? "photo" : "rien"}>
                <div className="bd-matin">
                  {demo.matin && (
                    <span className="bd-photo">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={demo.matin} alt="" draggable={false} />
                      <small>{P.heure}</small>
                    </span>
                  )}
                  <span className="bd-nuage">💨</span>
                  <span className="bd-matin-fig">
                    <FigDemo f={elle} h={250} e={null} />
                  </span>
                </div>
                <b className="bd-nom">{elle.prenom}</b>
              </div>

              {/* 2 · le fil : la vidéo, sa réaction plantée à la seconde, ceux qui ont ri avec elle */}
              <div className="bd-l l-rire bd-ecran" aria-hidden="true" data-rire-demo={s.plantee ? "plantee" : "0"}>
                <div className="ap-haut">
                  <span className="ap-logo">
                    Clik<b>Me</b>
                  </span>
                  <span className="ap-moi">
                    <Rond f={elle} t={24} />
                    {elle.prenom}
                  </span>
                </div>
                <div className="ap-puces">
                  <span className="rose">{P.creerApp}</span>
                  <span className="rose">{P.tout}</span>
                  <span>😂 humour</span>
                </div>
                <div className="ap-tele">
                  {video && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="ap-tele-image" src={vignetteYouTube(video.id)} alt="" referrerPolicy="no-referrer" />
                      {s.video && (
                        <iframe
                          title={video.titre || "La vidéo"}
                          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&mute=1&playsinline=1&controls=0&disablekb=1&fs=0&rel=0&modestbranding=1&iv_load_policy=3&start=${debutLecture}`}
                          allow="autoplay; encrypted-media; picture-in-picture"
                          data-video-demo={video.id}
                        />
                      )}
                    </>
                  )}
                  <span className="ap-grand">{P.plusGrand}</span>
                  <span className={`ap-sa-fig${s.rit ? " rit" : ""}${tape("elle")}`} ref={ref("elle")} data-elle-demo>
                    {s.plantee && <Pancarte texte={P.pancarteElle} taille={12} bas="92%" />}
                    <FigDemo f={elle} h={118} e={s.rit ? "rire" : null} />
                  </span>
                  <span className="ap-barre">
                    <i style={{ width: "46%" }} />
                    {s.plantee && <b className="ap-repere" style={{ left: "46%" }}>🪧</b>}
                  </span>
                  {s.aussi && (
                    <span className="ap-aussi" data-aussi-demo>
                      <Rond f={b} t={22} e="rire" />
                      <Rond f={c} t={22} e="rire" classe="chevauche" />
                      {P.aussi(tGag)}
                    </span>
                  )}
                </div>
                <div className="ap-titre">
                  <span>
                    <b>{video?.titre || "La vidéo du jour"}</b>
                    <small>humour · la vidéo du jour</small>
                  </span>
                  <em>{P.laSalle}</em>
                </div>
                <div className="ap-salle">
                  <Rond f={elle} t={26} />
                  <Rond f={b} t={26} classe="chevauche" />
                  {P.dansLaSalle(["Toi", b.prenom])}
                </div>
                <div className="ap-emojis">{"😂 ❤️ 😱 😠 😢 👏 🤔".split(" ").map((x) => <span key={x}>{x}</span>)}</div>
                <div className="ap-ecrire">{P.ecrire}</div>
                {s.plantee && <small className="ap-plantee">{P.plantee(tGag)}</small>}
              </div>

              {/* 3 · Fabiano n'a pas ri du tout : les camps, chacun avec sa pancarte */}
              <div className="bd-l l-desaccord bd-ecran" aria-hidden="true" data-camps-demo={s.camps}>
                <p className="ap-question">{P.question}</p>
                <div className="ap-camps">
                  <div className="ap-camp oui">
                    <span className="ap-camp-e">😂</span>
                    <b>{P.campOui}</b>
                    <span className="ap-tetes">
                      {s.camps >= 1 && (
                        <span className="ap-tete-pancarte">
                          <Pancarte texte={P.pancarteElle} taille={11} bas="104%" />
                          <Rond f={elle} t={40} e="rire" />
                        </span>
                      )}
                      {s.camps >= 2 && <Rond f={b} t={34} e="rire" classe="arrive" />}
                      {s.camps >= 3 && <Rond f={c} t={34} e="rire" classe="arrive" />}
                    </span>
                  </div>
                  <div className="ap-camp">
                    <span className="ap-camp-e">😐</span>
                    <b>{P.campNon}</b>
                    <span className="ap-tetes">
                      {s.camps >= 4 && (
                        <span className="ap-tete-pancarte arrive" data-lui-demo>
                          <Pancarte texte={P.pancarteLui} taille={11} bas="104%" />
                          <Rond f={lui} t={40} e="bof" />
                        </span>
                      )}
                    </span>
                  </div>
                </div>
                <p className="ap-rejoint">{P.rejoint}</p>
                <div className="bd-duo">
                  <span className={s.camps >= 1 ? "la" : ""}>
                    <FigDemo f={elle} h={120} e={s.camps >= 1 ? "rire" : null} />
                    <small>{elle.prenom}</small>
                  </span>
                  <span className={s.camps >= 4 ? "la" : ""}>
                    <FigDemo f={lui} h={120} e={s.camps >= 4 ? "bof" : null} />
                    <small>{lui.prenom}</small>
                  </span>
                </div>
              </div>

              {/* 4 · elle le défie : « Qui a raison ? » */}
              <div className="bd-l l-defi bd-ecran" aria-hidden="true" data-defi-demo={s.tourElle ? "elle" : s.tourLui ? "lui" : "0"}>
                <p className="ap-question">
                  {P.quiARaison}
                  <small>{P.question}</small>
                </p>
                <div className="ap-face">
                  <span className="ap-joueur">
                    <Rond f={elle} t={66} e={s.tourElle ? "sourire" : null} />
                    <b>{elle.prenom}</b>
                  </span>
                  <b className="ap-vs">⚔️</b>
                  <span className="ap-joueur">
                    <Rond f={lui} t={66} e={s.tourLui && !s.tourElle ? "bof" : s.tourElle ? "surprise" : null} />
                    <b>{lui.prenom}</b>
                  </span>
                </div>
                <div className="ap-tours">
                  <p className={`ap-tour lui${s.tourLui ? " la" : ""}`}>
                    <small>🎙 {lui.prenom} · 0:04</small>
                    {P.tourLui}
                  </p>
                  <p className={`ap-tour elle${s.tourElle ? " la" : ""}`}>
                    <small>🎙 {elle.prenom} · 0:05</small>
                    {P.tourElle}
                  </p>
                </div>
                <div className="ap-armes">
                  <span className={`choisie${tape("voix")}`} ref={ref("voix")}>
                    {P.maVoix}
                  </span>
                  <span>🪧 Une pancarte</span>
                  <span>⏪ Une preuve vidéo</span>
                </div>
                <div className="ap-salle-duel">
                  {s.passe && (
                    <p data-passe-demo>
                      <Rond f={b} t={22} /> {P.passeChez(b.prenom, elle.prenom)}
                    </p>
                  )}
                  {s.coeur && <p>{P.coeur(elle.prenom)}</p>}
                </div>
              </div>

              {/* 5 · leur échange devient un épisode */}
              <div className="bd-l l-episode bd-ecran" aria-hidden="true" data-episode-demo={s.partage ? "partage" : "1"}>
                <div className="ap-story">
                  <span className="ap-traits">
                    {[0, 1, 2, 3, 4].map((k) => (
                      <i key={k} className={k < 4 ? "plein" : ""} />
                    ))}
                  </span>
                  <small className="ap-emission">{P.emission}</small>
                  <small className="ap-sous">
                    {P.question} · {P.vs(prenoms.elle, prenoms.lui)}
                  </small>
                  <i className="ap-coin c1" />
                  <i className="ap-coin c2" />
                  <i className="ap-coin c3" />
                  <i className="ap-coin c4" />
                  <div className="ap-face petite">
                    <Rond f={elle} t={46} e="sourire" />
                    <b className="ap-vs">⚔️</b>
                    <Rond f={lui} t={46} e="rire" />
                  </div>
                  <small className="ap-verdict">{P.verdict}</small>
                  <b className="ap-bascule">{P.bascule(prenoms.elle)}</b>
                  <ul className="ap-mentions">
                    {P.mentions.map(([e, t], k) => (
                      <li key={t}>
                        <span>
                          {e} {t}
                        </span>
                        <b>{k === 0 ? prenoms.lui : k === 1 ? prenoms.elle : P.et(prenoms.elle, prenoms.lui)}</b>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="ap-boutons-ep">
                  <span>{P.revoirEp}</span>
                  <span>{P.scene}</span>
                  <span className={`rose${tape("partager")}`} ref={ref("partager")} data-partager-demo>
                    {P.partager}
                  </span>
                </div>
              </div>

              {/* 6 · ça devient son histoire : « ⭐ Mes moments forts », puis demain */}
              <div className="bd-l l-histoire bd-ecran" aria-hidden="true" data-histoire-demo={s.demain ? "demain" : "1"}>
                <header className="ap-mf">
                  <b>{P.momentsForts}</b>
                  <small>{P.momentsFortsSous}</small>
                </header>
                <div className="ap-paire">
                  <span className="ap-pile">
                    <i className="ap-dessous" />
                    <span className="ap-vignette">
                      <i className="ap-coin c1" />
                      <i className="ap-coin c2" />
                      <i className="ap-coin c3" />
                      <i className="ap-coin c4" />
                      <b>{P.question}</b>
                      <small>{P.vs(prenoms.elle, prenoms.lui)}</small>
                      <em>{P.bascule(prenoms.elle)}</em>
                    </span>
                  </span>
                  <span className="ap-qui">
                    <b>{P.et(prenoms.elle, prenoms.lui)}</b>
                    <small>{P.nEpisodes(1)}</small>
                    <span>{P.vousDeux}</span>
                  </span>
                </div>
                <div className="ap-paire petite">
                  <Rond f={b} t={36} e="rire" />
                  <span className="ap-qui">
                    <b>{P.et(prenoms.elle, b.prenom)}</b>
                    <small>
                      {P.nEpisodes(2)} · {P.vousDeux}
                    </small>
                  </span>
                </div>
                <p className={`ap-demain${s.demain ? " la" : ""}`} data-demain-demo>
                  <Rond f={elle} t={42} e="rire" />
                  <span>{P.demain}</span>
                </p>
              </div>

              {/* la fin : « Ta vie sociale devient une série. » */}
              <div className="bd-l l-fin" aria-hidden="true">
                <FigDemo f={elle} h={200} e="sourire" />
                <p className="bd-serie">{P.fin}</p>
              </div>
            </>
          )}

          {/* 🎙 Pablito, dans le coin : il raconte (sa bouche bouge quand sa voix joue) */}
          {s.etape >= 0 && (
            <span className={`bd-pablito${parle ? " parle" : ""}`} aria-hidden="true" data-pablito-demo={parle ? "parle" : "1"}>
              {avecVoix && <i>🎙</i>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={parle && bouche ? "/api/direct/guide/neutre-p" : "/api/direct/guide/neutre-n"} alt="" />
            </span>
          )}
          {s.doigt && doigtXY && (
            <span className="bd-doigt" style={{ left: doigtXY.x, top: doigtXY.y }} aria-hidden="true" data-doigt-demo={s.doigt ?? ""}>
              👆
              {s.tape > 0 && s.tapeSur === s.doigt && <i key={s.tape} className="bd-onde" />}
            </span>
          )}
        </div>

        <footer className="bd-bas">
          <button type="button" className="bd-creer" onClick={onCreer} data-creer-demo>
            {s.etape < 0 ? P.creerTout : P.creer}
          </button>
          <button type="button" className="bd-deja" onClick={onDeja} data-deja-demo>
            {P.deja}
          </button>
          {s.etape >= ETAPES_DEMO.length && (
            <button type="button" className="bd-revoir" onClick={() => jouer(0)} data-revoir-demo>
              {P.revoir}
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
.bd-haut{display:flex;align-items:center;gap:10px;padding:12px 16px 2px;z-index:6}
.bd-logo{font-weight:900;font-size:19px;letter-spacing:-.03em}
.bd-logo b{color:#FF2E9A}
.bd-points{display:flex;flex:1;justify-content:center;gap:5px}
.bd-points i{width:7px;height:7px;border-radius:9px;background:rgba(255,255,255,.18);transition:width .3s,background .3s}
.bd-points i.la{width:20px;background:#FF2E9A}
.bd-points i.fait{background:#FF8FCB}
.bd-passer{min-height:44px;padding:0 8px;border:0;background:none;color:#CDB8A4;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.bd-phrase{min-height:56px;margin:0;padding:2px 18px 8px;font-size:23px;line-height:1.08;font-weight:900;letter-spacing:-.03em;z-index:6}
.bd-phrase:empty{min-height:0;padding:0}
.bd-scene{position:relative;flex:1;min-height:0;overflow:hidden}
.bd-scene>*{position:absolute}
.bd-attente{inset:0}
.bd-fig{position:relative;display:inline-block;flex:none}
.bd-corps{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5));user-select:none;opacity:0}
.bd-corps.vue{opacity:1}
.bd-tete{position:absolute}
.bd-tete img{position:absolute;inset:0;width:100%;height:100%;max-width:none;opacity:0}
.bd-tete img.vue{opacity:1}
.bd-rond{position:relative;display:inline-block;flex:none;border-radius:50%;overflow:hidden;background:#261b16;border:2px solid #120c09;vertical-align:middle}
.bd-rond img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 18%}
.bd-rond.chevauche{margin-left:-9px}
.bd-rond.arrive,.arrive{animation:bd-pop2 .35s cubic-bezier(.2,1.4,.4,1)}
.bd-l{inset:0 0 6px;display:flex;flex-direction:column;align-items:center;gap:8px;padding:4px 12px 0;opacity:0;transform:translateY(14px);transition:opacity .45s,transform .45s cubic-bezier(.2,.9,.3,1.2);pointer-events:none}
.bd-scene[data-temps="depart"] .l-depart,.bd-scene[data-temps="matin"] .l-matin,.bd-scene[data-temps="rire"] .l-rire,.bd-scene[data-temps="desaccord"] .l-desaccord,.bd-scene[data-temps="defi"] .l-defi,.bd-scene[data-temps="episode"] .l-episode,.bd-scene[data-temps="histoire"] .l-histoire,.bd-scene[data-temps="fin"] .l-fin{opacity:1;transform:none;pointer-events:auto}
.l-depart{justify-content:center;text-align:center;gap:16px}
.bd-pablito-grand{width:118px;height:118px;border-radius:50%;overflow:hidden;border:4px solid #FF2E9A;background:#261b16;box-shadow:0 0 0 8px rgba(255,46,154,.16)}
.bd-pablito-grand img,.bd-pablito img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;max-width:none}
.bd-depart-titre{margin:0;max-width:320px;font-size:26px;line-height:1.1;font-weight:900;letter-spacing:-.03em}
.bd-regarder{min-height:54px;padding:0 26px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:18px;box-shadow:0 10px 28px rgba(255,46,154,.4);cursor:pointer}
.l-matin{justify-content:center;text-align:center}
.bd-matin{position:relative;width:300px;height:290px}
.bd-photo{position:absolute;left:50%;top:50%;width:190px;height:240px;margin:-120px 0 0 -95px;border-radius:22px;overflow:hidden;box-shadow:0 16px 34px rgba(0,0,0,.6);transition:opacity .3s,transform .45s}
.bd-photo img{width:100%;height:100%;object-fit:cover;filter:saturate(.85)}
.bd-photo small{position:absolute;top:8px;left:10px;padding:2px 7px;border-radius:7px;background:rgba(0,0,0,.5);font-size:12px;font-weight:800}
.bd-nuage{position:absolute;left:50%;top:50%;font-size:80px;transform:translate(-50%,-50%) scale(0);opacity:0}
.bd-matin-fig{position:absolute;inset:0;display:grid;place-items:end center;opacity:0;transform:scale(.6);transition:opacity .35s .2s,transform .45s .2s cubic-bezier(.2,1.4,.4,1)}
.l-matin.pouf .bd-photo{opacity:0;transform:scale(.5) rotate(-8deg)}
.l-matin.pouf .bd-nuage{animation:bd-pouf .6s ease-out}
.l-matin.pouf .bd-matin-fig{opacity:1;transform:none}
.bd-nom{font-size:18px;font-weight:800}
.bd-ecran{margin:0 10px;inset:0 0 6px;padding:10px 10px 0;border-radius:24px 24px 0 0;background:#140c0c;border:1px solid rgba(255,196,140,.1);border-bottom:0;align-items:stretch;gap:9px;overflow:hidden}
.ap-haut{display:flex;align-items:center;justify-content:space-between}
.ap-logo{font-weight:900;font-size:17px;letter-spacing:-.03em}
.ap-logo b{color:#FF2E9A}
.ap-moi{display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;background:#241a18;font-size:13px;font-weight:800}
.ap-moi .bd-rond{border-color:#FF2E9A}
.ap-puces{display:flex;gap:6px}
.ap-puces span{padding:6px 12px;border-radius:999px;background:#241a18;border:1px solid rgba(255,196,140,.14);font-size:13px;font-weight:800}
.ap-puces .rose{background:#FF2E9A;border-color:#FF2E9A;color:#fff}
.ap-tele{position:relative;flex:none;margin:0 -10px;aspect-ratio:16/10;background:#000;overflow:visible}
.ap-tele-image,.ap-tele iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover}
.ap-tele iframe{pointer-events:none}
.ap-grand{position:absolute;top:8px;left:8px;padding:4px 9px;border-radius:999px;background:rgba(0,0,0,.6);font-size:11.5px;font-weight:800}
.ap-sa-fig{position:absolute;right:10px;bottom:6px;display:flex;flex-direction:column;align-items:center;z-index:2}
.ap-sa-fig.rit .bd-fig{animation:bd-rit .32s ease-in-out 4 alternate}
.ap-barre{position:absolute;left:10px;right:10px;bottom:4px;height:4px;border-radius:4px;background:rgba(255,244,230,.28)}
.ap-barre i{display:block;height:4px;border-radius:4px;background:#FF2E9A}
.ap-repere{position:absolute;bottom:4px;font-size:15px;transform:translateX(-50%);animation:bd-pop2 .35s}
.ap-aussi{position:absolute;left:10px;bottom:14px;display:flex;align-items:center;gap:4px;padding:3px 9px 3px 3px;border-radius:999px;background:rgba(18,12,9,.86);font-size:11.5px;font-weight:800;animation:bd-pop2 .35s}
.ap-titre{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ap-titre span{display:grid;min-width:0}
.ap-titre b{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ap-titre small{font-size:12px;color:#CDB8A4}
.ap-titre em{flex:none;font-style:normal;padding:7px 11px;border-radius:14px;border:2px solid #FF2E9A;font-size:13px;font-weight:800}
.ap-salle{display:flex;align-items:center;gap:6px;font-size:13px}
.ap-salle .bd-rond:first-child{border-color:#FF2E9A}
.ap-emojis{display:flex;justify-content:space-between;font-size:20px}
.ap-ecrire{padding:10px 14px;border-radius:999px;background:#241a18;color:#a08f84;font-size:14px}
.ap-plantee{color:#F6B54B;font-size:12.5px;font-weight:700}
.ap-question{margin:2px 0 0;font-size:20px;font-weight:900;text-align:center;letter-spacing:-.02em;display:grid;gap:2px}
.ap-question small{font-size:12.5px;font-weight:600;color:#CDB8A4}
.ap-camps{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ap-camp{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:150px;padding:10px 6px 8px;border-radius:16px;border:2px solid rgba(255,196,140,.16);background:#1c1411}
.ap-camp.oui{border-color:#FF2E9A;background:#2a1420}
.ap-camp-e{font-size:26px}
.ap-camp b{font-size:14px;font-weight:800}
.ap-tetes{display:flex;align-items:flex-end;justify-content:center;gap:3px;margin-top:auto;min-height:44px;padding-top:30px}
.ap-tete-pancarte{position:relative;display:inline-flex}
.ap-rejoint{margin:0;text-align:center;font-size:13px;font-weight:800}
.bd-duo{display:flex;justify-content:space-around;align-items:flex-end;margin-top:auto;padding-bottom:6px}
.bd-duo>span{display:flex;flex-direction:column;align-items:center;gap:2px;opacity:.35;transition:opacity .4s}
.bd-duo>span.la{opacity:1}
.bd-duo small{font-size:13px;font-weight:800}
.ap-face{display:flex;align-items:flex-start;justify-content:space-around}
.ap-face.petite{justify-content:center;gap:12px;align-items:center}
.ap-joueur{display:flex;flex-direction:column;align-items:center;gap:4px}
.ap-joueur b{font-size:14px;font-weight:800}
.ap-joueur .bd-rond{border-color:#F5A23A}
.ap-vs{font-size:22px;align-self:center}
.ap-tours{display:grid;gap:6px}
.ap-tour{margin:0;padding:8px 11px;border-radius:14px;background:#FFF4E6;color:#2a1a10;font-size:13.5px;font-weight:700;line-height:1.3;opacity:0;transform:translateY(6px);transition:opacity .35s,transform .35s}
.ap-tour small{display:block;font-size:11px;font-weight:800;color:#9a5a3a}
.ap-tour.lui{margin-left:28px;border-radius:14px 14px 4px 14px}
.ap-tour.elle{margin-right:28px;border-radius:14px 14px 14px 4px}
.ap-tour.la{opacity:1;transform:none}
.ap-armes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.ap-armes span{display:flex;align-items:center;justify-content:center;min-height:46px;padding:4px;border-radius:12px;background:#241a18;font-size:12px;font-weight:800;text-align:center}
.ap-armes .choisie{background:#FFF4E6;color:#2a1a10}
.ap-armes .tape{box-shadow:0 0 0 3px #FF2E9A}
.ap-salle-duel{display:grid;gap:4px;min-height:52px}
.ap-salle-duel p{margin:0;display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:700;animation:bd-pop2 .35s}
.ap-story{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 16px;border-radius:18px;background:linear-gradient(180deg,#24130f,#160c0c);text-align:center}
.ap-traits{display:flex;gap:4px;width:100%}
.ap-traits i{flex:1;height:3px;border-radius:3px;background:rgba(255,244,230,.25)}
.ap-traits i.plein{background:#FFF4E6}
.ap-emission{align-self:flex-start;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase}
.ap-sous{font-size:12px;color:#CDB8A4}
.ap-coin{position:absolute;width:14px;height:14px;border:0 solid #FF2E9A}
.ap-story .c1{top:56px;left:12px;border-top-width:3px;border-left-width:3px}
.ap-story .c2{top:56px;right:12px;border-top-width:3px;border-right-width:3px}
.ap-story .c3{bottom:12px;left:12px;border-bottom-width:3px;border-left-width:3px}
.ap-story .c4{bottom:12px;right:12px;border-bottom-width:3px;border-right-width:3px}
.ap-verdict{margin-top:6px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#F6B54B}
.ap-bascule{font-size:25px;line-height:1.02;font-weight:900;text-transform:uppercase;letter-spacing:-.02em}
.ap-mentions{list-style:none;margin:4px 0 0;padding:0;width:100%;display:grid;gap:6px}
.ap-mentions li{display:flex;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;background:rgba(255,244,230,.06);font-size:13px;font-weight:700}
.ap-mentions b{font-weight:800;color:#F6B54B}
.ap-boutons-ep{display:flex;gap:6px;padding-bottom:6px}
.ap-boutons-ep span{flex:1;display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 6px;border-radius:999px;border:1px solid rgba(255,196,140,.2);font-size:12.5px;font-weight:800;text-align:center}
.ap-boutons-ep .rose{background:#FF2E9A;border-color:#FF2E9A;color:#fff}
.ap-boutons-ep .tape{transform:scale(.96)}
.ap-mf{display:grid;gap:2px}
.ap-mf b{font-size:18px;font-weight:800}
.ap-mf small{font-size:12.5px;color:#CDB8A4}
.ap-paire{display:grid;grid-template-columns:116px minmax(0,1fr);gap:14px;align-items:center}
.ap-paire.petite{display:flex;gap:10px;padding:8px 10px;border-radius:14px;border:1px solid rgba(255,196,140,.14)}
.ap-pile{position:relative;width:96px;height:178px}
.ap-dessous{position:absolute;inset:4px -6px 0 6px;border-radius:14px;background:#1c1411;border:1px solid rgba(255,196,140,.18);transform:rotate(3deg)}
.ap-vignette{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:96px;height:170px;margin-top:8px;padding:8px;box-sizing:border-box;border:1px solid rgba(255,196,140,.18);border-radius:14px;background:#120c09;text-align:center;box-shadow:0 10px 24px rgba(0,0,0,.4)}
.ap-vignette .ap-coin{width:9px;height:9px}
.ap-vignette .c1{top:6px;left:6px;border-top-width:2px;border-left-width:2px}
.ap-vignette .c2{top:6px;right:6px;border-top-width:2px;border-right-width:2px}
.ap-vignette .c3{bottom:6px;left:6px;border-bottom-width:2px;border-left-width:2px}
.ap-vignette .c4{bottom:6px;right:6px;border-bottom-width:2px;border-right-width:2px}
.ap-vignette b{font-size:15px;line-height:1;font-weight:900;text-transform:uppercase}
.ap-vignette small{font-size:10px;font-weight:700}
.ap-vignette em{font-style:normal;font-size:10.5px;line-height:1.05;font-weight:900;text-transform:uppercase;color:#F6B54B}
.ap-qui{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0}
.ap-qui b{font-size:15px;font-weight:800}
.ap-qui small{font-size:12.5px;color:#CDB8A4}
.ap-qui>span{padding:5px 10px;border-radius:999px;background:#261b16;font-size:12px;font-weight:700}
.ap-demain{display:flex;align-items:center;gap:10px;margin:4px 0 0;padding:12px;border-radius:18px;border:1px solid rgba(255,46,154,.4);background:linear-gradient(135deg,#2a1420,#1c1411);font-size:15px;line-height:1.3;font-weight:800;opacity:0;transform:translateY(10px);transition:opacity .5s,transform .5s}
.ap-demain.la{opacity:1;transform:none}
.ap-demain .bd-rond{border-color:#FF2E9A}
.l-fin{justify-content:center;text-align:center;gap:14px}
.bd-serie{margin:0;max-width:320px;font-size:28px;line-height:1.08;font-weight:900;letter-spacing:-.03em}
.bd-pablito{right:14px;bottom:12px;z-index:11;width:54px;height:54px;border-radius:50%;overflow:visible;border:3px solid #FF2E9A;background:#261b16;box-shadow:0 0 0 6px rgba(255,46,154,.16),0 10px 24px -8px rgba(0,0,0,.7)}
.bd-pablito img{border-radius:50%}
.bd-pablito i{position:absolute;left:-30px;top:14px;padding:2px 6px;border-radius:999px;background:#FFF4E6;font-size:13px;font-style:normal;opacity:.5}
.bd-pablito.parle i{opacity:1}
.bd-doigt{z-index:12;width:34px;height:34px;margin:-6px 0 0 -10px;font-size:30px;line-height:1;pointer-events:none;transition:left .7s cubic-bezier(.4,.1,.3,1),top .7s cubic-bezier(.4,.1,.3,1);filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}
.bd-onde{position:absolute;left:4px;top:-2px;width:26px;height:26px;border-radius:50%;border:3px solid #fff;opacity:0;animation:bd-tape .5s ease-out}
.bd-bas{display:grid;gap:4px;padding:8px 16px 12px;z-index:6}
.bd-creer{min-height:50px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:17px;box-shadow:0 10px 28px rgba(255,46,154,.38);cursor:pointer}
.bd-scene[data-temps="depart"]~.bd-bas .bd-creer{background:#1c1411;border:1px solid rgba(255,196,140,.2);box-shadow:none;font-size:15px;min-height:46px}
.bd-scene[data-temps="fin"]~.bd-bas .bd-creer{animation:bd-appel 1s ease-in-out infinite alternate}
.bd-deja,.bd-revoir{min-height:38px;border:0;background:none;color:#FFF4E6;font:inherit;font-weight:700;font-size:14px;text-decoration:underline;text-underline-offset:3px;opacity:.88;cursor:pointer}
.bd-revoir{text-decoration:none;color:#CDB8A4;font-size:13px}
.bd-passer:focus-visible,.bd-creer:focus-visible,.bd-deja:focus-visible,.bd-revoir:focus-visible,.bd-regarder:focus-visible{outline:2px solid #FFF4E6;outline-offset:3px}
@keyframes bd-rit{to{transform:translateY(-5px) rotate(-4deg)}}
@keyframes bd-pop2{from{transform:scale(0)}}
@keyframes bd-pouf{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
@keyframes bd-tape{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(1.6)}}
@keyframes bd-appel{to{transform:scale(1.03);box-shadow:0 10px 30px rgba(255,46,154,.6)}}
@media (max-height:700px){.bd-phrase{font-size:19px;min-height:44px}.ap-camp{min-height:120px}.bd-duo .bd-fig{transform:scale(.8);transform-origin:bottom}.ap-pile{height:150px}.ap-vignette{height:142px}}
@media (prefers-reduced-motion:reduce){.bd *{animation:none!important;transition:none!important}}
`;
