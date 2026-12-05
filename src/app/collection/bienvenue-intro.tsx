"use client";

/**
 * 👋 LA BIENVENUE EN 40 SECONDES (`lib/direct/bienvenue-intro.ts` ; décidée par le propriétaire le 4 décembre 2026 au soir,
 * `docs/univers/suite.md` 4.6 ; maquette validée, version 5 : https://claude.ai/artifact/WfWh2GezWhg1b8guKenfZM).
 *
 * Une seule histoire dans les vrais écrans de l'appli, enchaînée par un doigt, racontée par Pablito (un petit rond en
 * haut, qui pulse quand il parle ; plus de bulle de texte, « on n'a pas le temps de la lire ») :
 *   1. le fil d'actualité (les vraies vidéos du jour) : quatre vidéos, on s'arrête, qui est dans la salle, « Entrer » ;
 *   2. le salon : ta réaction et celle de Fabiano en grands moments (le `GrandMoment` des salons), son duel, la salle vote ;
 *   3. pas de montage : l'extrait où vos figurines débattent, les trois meilleurs moments, l'épisode, le partage, les votes ;
 *   4. le baromètre ClikMe, dans « Mes groupes » : les jets d'émojis, les rayons qui chauffent, « 🔥 Ta bande » ;
 *   5. la bande : la proposition, sa messagerie (la vidéo d'une figurine, un geste, un mème), son générique de série ;
 *   6. au café, en vrai, dans un vrai décor ; « Crée ta figurine ».
 * Tout est écrit d'avance : la démo ne se fait jamais passer pour une vraie conversation.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { DECOR_CAFE_INTRO, DECOR_VIDEO_INTRO, ETAPES_INTRO, FIN_INTRO_MS, PHRASES_INTRO as P, VOIX_INTRO } from "@/lib/direct/bienvenue-intro";
import type { DemoBienvenue, FigurineDemo } from "@/lib/direct/bienvenue-demo";
import { MOMENTS } from "@/lib/direct/grands-moments";
import { vignetteYouTube } from "@/lib/direct/tele";
import type { ExpressionVisage } from "@/lib/direct/visage-essai";
import { GrandMoment, POLICE_BULLE } from "@/app/univers/salons/grand-moment";
import { FigDemo, Rond, STYLES_BASE_DEMO, dire, distribution } from "./demo-commun";

type Etat = {
  etape: number;
  k: string[];
  doigt: string | null;
  tape: number;
  tapeSur: string | null;
};
const DEPART: Etat = { etape: -1, k: [], doigt: null, tape: 0, tapeSur: null };
const E = Object.fromEntries(ETAPES_INTRO.map((x) => [x.cle, x.ms])) as Record<(typeof ETAPES_INTRO)[number]["cle"], number>;

/** Le minutage (ms depuis le toucher du départ) : chaque moment, et ce qu'il fait. */
function plan(): [number, (e: Etat) => Partial<Etat>][] {
  const k =
    (...x: string[]) =>
    (s: Etat) => ({ k: [...s.k, ...x] });
  const doigt = (d: string | null) => () => ({ doigt: d });
  const tap =
    (...x: string[]) =>
    (s: Etat) => ({ tape: s.tape + 1, tapeSur: s.doigt, k: [...s.k, ...x] });
  const temps = (n: number) => () => ({ etape: n, k: [], doigt: null });
  const suite = (t0: number, l: [number, string][]) => l.map(([t, c]): [number, (e: Etat) => Partial<Etat>] => [t0 + t, k(c)]);
  return [
    // 1 · le fil : quatre vidéos d'un coup de doigt, on s'arrête, on voit qui est dans la salle, « Entrer »
    [E.fil, temps(0)],
    ...suite(E.fil, [
      [700, "s1"],
      [1500, "s2"],
      [2300, "s3"],
      [2800, "stop"],
      [3300, "rx1"],
      [3700, "rx2"],
      [4000, "pulse"],
    ]),
    [E.fil + 4800, doigt("entrer")],
    [E.fil + 5400, tap("tap")],
    [E.fil + 5800, doigt(null)],
    // 2 · le salon : les fauteuils, ta réaction en grand, la sienne, son duel, la salle vote
    [E.salon, temps(1)],
    ...suite(E.salon, [
      [300, "p1"],
      [400, "p2"],
      [500, "p3"],
      [600, "p4"],
      [700, "p5"],
    ]),
    [E.salon + 500, doigt("coeur")],
    [E.salon + 900, tap("tapR")],
    [E.salon + 1000, k("gmE")],
    [E.salon + 1200, doigt(null)],
    ...suite(E.salon, [
      [1900, "d1"],
      [2600, "d2"],
      [3000, "gmF"],
      [4500, "defi"],
    ]),
    [E.salon + 4800, doigt("accepter")],
    [E.salon + 5200, tap("acc")],
    [E.salon + 5500, k("duel")],
    [E.salon + 5500, doigt(null)],
    ...suite(E.salon, [
      [5800, "df"],
      [6800, "de"],
      [7500, "v1"],
      [8000, "v2"],
      [8500, "v3"],
      [9000, "penche"],
    ]),
    // 3 · pas de montage : l'extrait, les trois moments découpés, l'épisode, le partage, les votes
    [E.episode, temps(2)],
    ...suite(E.episode, [
      [100, "pdm"],
      [1400, "mt"],
      [1600, "k1"],
      [2500, "k2"],
      [3400, "k3"],
      [4300, "ep"],
    ]),
    [E.episode + 4700, doigt("partager")],
    [E.episode + 5100, tap("tapP")],
    [E.episode + 5350, k("sheet")],
    [E.episode + 5650, doigt("whatsapp")],
    [E.episode + 6000, tap("tapW")],
    [E.episode + 6300, k("envoi")],
    [E.episode + 6300, doigt(null)],
    ...suite(E.episode, [
      [6600, "vt"],
      [6900, "vt2"],
      [7200, "vt3"],
      [7500, "vt4"],
      [7800, "vt5"],
      [8100, "vt6"],
    ]),
    // 4 · le baromètre, dans « Mes groupes »
    [E.barometre, temps(3)],
    [E.barometre + 50, doigt("onglet")],
    [E.barometre + 300, tap("tab")],
    [E.barometre + 550, k("page")],
    [E.barometre + 650, doigt(null)],
    ...suite(E.barometre, [
      [1000, "e1"],
      [2100, "e2"],
      [3200, "e3"],
      [4200, "e4"],
      [5300, "chaud2"],
      [6600, "chaud3"],
      [8000, "bande"],
      [8600, "bandeok"],
    ]),
    // 5 · la bande : la proposition, sa messagerie, son générique
    [E.bande, temps(4)],
    [E.bande + 150, k("push")],
    [E.bande + 650, doigt("push")],
    [E.bande + 900, tap("tapN")],
    [E.bande + 1000, k("chat")],
    [E.bande + 1100, doigt(null)],
    ...suite(E.bande, [
      [1200, "c1"],
      [1850, "c2"],
      [2500, "c3"],
      [3700, "gen"],
      [3700, "g1"],
      [4100, "g2"],
      [4500, "g3"],
      [4900, "g4"],
      [5300, "g5"],
      [5700, "titre"],
    ]),
    // 6 · au café, en vrai ; « Crée ta figurine »
    [E.cafe, temps(5)],
    ...suite(E.cafe, [
      [400, "a1"],
      [1000, "a1b"],
      [1100, "a2"],
      [1800, "a3"],
      [2400, "k4"],
      [3000, "selfie"],
      [3700, "fin"],
    ]),
    [E.cafe + 5100, doigt("cta")],
    [E.cafe + 5700, tap("tapC")],
    [E.cafe + 6100, doigt(null)],
    // la fin : la bande reste au café, les boutons arrivent
    [FIN_INTRO_MS, () => ({ etape: ETAPES_INTRO.length, doigt: null })],
  ];
}

/** L'expression d'une figurine selon ce qui s'est passé : « sourire,k2:rire » (la dernière clé atteinte l'emporte). */
function xp(spec: string, a: (c: string) => boolean): ExpressionVisage | null {
  let e: string | null = null;
  for (const p of spec.split(",")) {
    const [c, v] = p.includes(":") ? p.split(":") : [null, p];
    if (!c || a(c)) e = v === "neutre" ? null : v;
  }
  return e as ExpressionVisage | null;
}

/** (le fil : où chaque carte se pose, d'un coup de doigt à l'autre) */
const CARTE_H = 392;
/** (la salle : où sont les fauteuils ; le bas des fauteuils, dans la scène) */
const SIEGES = [42, 116, 195, 274, 348];
const SIEGE_BAS = 464;
const SIEGE_H = 140;
/** (le baromètre : les quatre autres, loin, plus près, dans l'anneau ; le centre) */
const BARO: [number, number][][] = [
  [
    [52, 140],
    [96, 205],
    [72, 205],
  ],
  [
    [314, 144],
    [270, 205],
    [294, 205],
  ],
  [
    [58, 404],
    [100, 340],
    [80, 340],
  ],
  [
    [310, 406],
    [268, 340],
    [288, 340],
  ],
];
const CENTRE: [number, number] = [183, 270];
const CONFETTIS = ["#FF2E9A", "#FFC23D", "#4FD1FF", "#7CFF6B", "#FFFFFF", "#A78BFF"];
/**
 * (🎬 5 décembre 2026, le propriétaire : on doit comprendre qu'il y a des centaines d'autres figurines, et que quatre
 * sortent du lot petit à petit) huit figurines lointaines, à la place de huit pastilles : floues, petites, elles
 * grossissent un peu et rétrécissent, sans jamais grossir assez pour qu'on les voie vraiment. Les quatre de la bande
 * partent de la même taille, du même flou, puis grossissent bien plus qu'elles. (x, y, durée, retard, ampleur : chacune palpite à son moment, deux grossissent plus avant de retomber)
 */
const LOINS: [number, number, number, number, number][] = [
  [130, 100, 3.1, -0.4, 1.5],
  [238, 98, 4.6, -3.7, 1.8],
  [30, 262, 2.4, -0.9, 1.4],
  [334, 276, 3.7, -2.2, 1.55],
  [128, 428, 5.2, -1.1, 1.8],
  [240, 430, 2.8, -2.6, 1.45],
  [183, 112, 4.2, -0.1, 1.35],
  [183, 440, 3.3, -1.8, 1.6],
];
/** (la foule du baromètre : les autres figurines croisées, des pastilles qui flottent ; tirées une fois pour toutes) */
const FOULE = (() => {
  let g = 11;
  const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const out: {
    x: number;
    y: number;
    t: number;
    c: string;
    d: string;
    x2: string;
    y2: string;
    dl: string;
    rx: string | null;
  }[] = [];
  for (let i = 0; i < 56; i++) {
    const a = r() * Math.PI * 2,
      d = 70 + r() * 120,
      x = CENTRE[0] + Math.cos(a) * d * 1.05,
      y = CENTRE[1] + Math.sin(a) * d * 1.1,
      t = 14 + r() * 12;
    const c = `hsl(${Math.round(r() * 360)} 30% 32%)`,
      du = `${(2 + r() * 2).toFixed(2)}s`,
      x2 = `${Math.round((r() - 0.5) * 16)}px`,
      y2 = `${Math.round((r() - 0.5) * 16)}px`,
      dl = `${(-r() * 2).toFixed(2)}s`;
    if (x < 8 || x > 358 || y < 60 || y > 458) continue;
    // (là où se tient une figurine lointaine, plus de pastille)
    if (LOINS.some(([lx, ly]) => Math.hypot(lx - x, ly - y) < 26)) continue;
    out.push({
      x: x - t / 2,
      y: y - t / 2,
      t,
      c,
      d: du,
      x2,
      y2,
      dl,
      rx: i % 3 === 0 ? ["😂", "❤️", "⚔️", "😱", "👏"][i % 5] : null,
    });
  }
  return out;
})();

export function Intro({ demo, onFini, onCreer }: { demo: DemoBienvenue | null; onFini: () => void; onCreer: () => void }) {
  const [s, setS] = useState<Etat>(DEPART);
  const minuteurs = useRef<number[]>([]);
  const scene = useRef<HTMLDivElement>(null);
  const cibles = useRef<Record<string, HTMLElement | null>>({});
  const [doigtXY, setDoigtXY] = useState<{ x: number; y: number } | null>(null);
  const [echelle, setEchelle] = useState(1);
  const { elle, lui, b, c, d } = distribution(demo);
  const pret = Boolean(demo && elle && lui && b && c && d);
  const son = useRef<HTMLAudioElement | null>(null);
  const [parle, setParle] = useState(false);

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
    const a = new Audio();
    a.muted = true;
    void a.play().catch(() => undefined);
    son.current = a;
    jouer(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? FIN_INTRO_MS : 0);
  };
  // 🎙 à chaque temps, sa phrase
  useEffect(() => {
    if (s.etape < 0 || s.etape >= VOIX_INTRO.length) return;
    son.current = dire(son.current ?? new Audio(), `/collection/pablito/${VOIX_INTRO[s.etape]}.mp3`, setParle);
  }, [s.etape]);
  // (la scène est dessinée pour 390 × 710 points, l'écran d'un téléphone, et se met à l'échelle)
  useLayoutEffect(() => {
    const sc = scene.current;
    if (!sc) return;
    const ajuste = () => setEchelle(Math.min(1.2, sc.clientWidth / 390, sc.clientHeight / 710) || 1);
    ajuste();
    const ro = new ResizeObserver(ajuste);
    ro.observe(sc);
    return () => ro.disconnect();
  }, [pret]);
  // (le doigt : posé sur ce qu'il montre ; la cible vient peut-être d'apparaître, un tour plus tard)
  useLayoutEffect(() => {
    const sc = scene.current;
    if (!s.doigt || !sc) return;
    const t = window.setTimeout(() => {
      const el = cibles.current[s.doigt ?? ""];
      if (!el) return setDoigtXY(null);
      const r = el.getBoundingClientRect();
      const cc = sc.getBoundingClientRect();
      setDoigtXY({
        x: r.left - cc.left + r.width / 2,
        y: r.top - cc.top + r.height / 2,
      });
    }, 30);
    return () => window.clearTimeout(t);
  }, [s.doigt]);
  const ref = (cle: string) => (el: HTMLElement | null) => {
    cibles.current[cle] = el;
  };

  const fin = s.etape >= ETAPES_INTRO.length;
  const cle = s.etape < 0 ? "depart" : fin ? "fin" : ETAPES_INTRO[s.etape].cle;
  const a = (x: string) => s.k.includes(x);
  const vu = (x: string, cache?: string) => (a(x) && !(cache && a(cache)) ? " vu" : "");
  /** les classes d'un temps : « on » s'il est à l'écran (le café le reste à la fin), et ce qui s'y est passé */
  const t = (n: number, nom: string) => `bi-t ${nom}${s.etape === n || (fin && n === 5) ? ` on ${s.k.join(" ")}` : ""}`;
  const cartes = demo?.cartes?.length ? demo.cartes.slice(-4) : [];
  const vu4 = Math.max(0, cartes.length - 1);
  const nScroll = Math.min(vu4, ["s1", "s2", "s3"].filter(a).length);
  const video = demo?.video;
  const haut = (
    <header className="bi-haut">
      <span className={`bd-rond bi-pab${parle || (s.etape >= 0 && !fin && s.k.length > 0 && s.k.length < 4) ? " parle" : ""}`} aria-hidden="true" data-pablito-demo={parle ? "parle" : "1"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/api/direct/guide/neutre-n" alt="" />
      </span>
      <span className="bi-barres" aria-hidden="true">
        {ETAPES_INTRO.map((x, i) => (
          <i key={x.cle}>
            <b
              style={{
                transform: `scaleX(${i < s.etape || fin ? 1 : i === s.etape ? 1 : 0})`,
                transitionDuration: i === s.etape ? `${(ETAPES_INTRO[i + 1]?.ms ?? FIN_INTRO_MS) - x.ms}ms` : "0ms",
              }}
            />
          </i>
        ))}
      </span>
      <button type="button" className="bd-passer" onClick={onFini} data-passer-demo>
        {P.passer}
      </button>
    </header>
  );
  const depart = (
    <div className="bd-depart" data-depart-demo>
      <span className="bd-pablito-grand" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/api/direct/guide/neutre-n" alt="" />
      </span>
      <p className="bd-depart-titre">{P.depart}</p>
      <button type="button" className="bd-regarder" onClick={regarder} disabled={!pret} aria-busy={!pret} data-regarder-demo>
        {P.regarderSon}
      </button>
    </div>
  );
  if (!demo || !elle || !lui || !b || !c || !d)
    return (
      <div className="bd" role="dialog" aria-modal="true" aria-label="Bienvenue sur Clikme" data-bienvenue-demo data-intro-demo data-etape="attente">
        <div className="bd-app">
          {haut}
          <div className="bd-scene" data-temps="attente" ref={scene}>
            {depart}
          </div>
        </div>
        <style>{STYLES_BASE_DEMO + STYLES_INTRO}</style>
      </div>
    );
  const bande = [c, lui, elle, b, d];
  const evts = P.evenements(lui.prenom, b.prenom, c.prenom, d.prenom);
  const amis = [lui, b, c, d];
  // (les lointaines : d'abord les figurines qui ne sont pas de la bande ; s'il en manque, on reprend toutes, floues on ne les reconnaît pas)
  const horsBande = demo.figurines.filter((f) => ![elle, lui, b, c, d].includes(f));
  const loins = LOINS.map((_, i) => (horsBande.length ? horsBande : demo.figurines)[i % (horsBande.length || demo.figurines.length)]);
  const pos = (i: number) => BARO[i][a("bande") ? 2 : a("chaud2") ? 1 : 0];
  const chaleur = (i: number) => (a("chaud3") ? " c3" : a("chaud2") ? " c2" : a(`e${i + 1}`) ? " c1" : "");
  const votes = 12 + 7 * ["vt2", "vt3", "vt4", "vt5", "vt6"].filter(a).length;
  const vignette = (i: number) => (cartes[i] ? vignetteYouTube(cartes[i].id) : "");
  const fond = video ? vignetteYouTube(video.id) : vignette(vu4);
  const nomDe = (f: FigurineDemo) => (f === elle ? P.moi : f.prenom);

  return (
    <div className="bd" role="dialog" aria-modal="true" aria-label="Bienvenue sur Clikme" data-bienvenue-demo data-intro-demo data-etape={cle}>
      <div className="bd-app">
        {haut}
        {/* (pour qui écoute sans voir : ce que dit Pablito) */}
        <p className="bi-lu" aria-live="polite" data-phrase-demo>
          {s.etape >= 0 && !fin ? P.pablito[s.etape] : ""}
        </p>

        <div className="bd-scene" data-temps={cle} ref={scene}>
          {s.etape < 0 ? (
            depart
          ) : (
            <div className="bi-stage" style={{ transform: `translateX(-50%) scale(${echelle})` }} aria-hidden="true">
              {/* 1 · le fil d'actualité */}
              <div className={t(0, "fA")} data-fil-demo={a("tap") ? "entre" : a("stop") ? "arrete" : "defile"}>
                <div className="entete">
                  <span className="logo">
                    Clik<b>Me</b>
                  </span>
                  <span className="pill">
                    <Rond f={elle} t={22} e="sourire" /> {elle.prenom}
                  </span>
                </div>
                <div className="puces">
                  {P.themes.map((x, i) => (
                    <span key={x} className={`pill${i === 0 ? " la" : ""}`}>
                      {x}
                    </span>
                  ))}
                </div>
                <div className="fil">
                  <div className="rail" style={{ transform: `translateY(${-CARTE_H * nScroll}px)` }}>
                    {cartes.map((x, i) => {
                      const derniere = i === vu4;
                      const dans = derniere ? [lui, b, c, d] : [[c, d], [b], [d]][i % 3];
                      return (
                        <div key={x.id} className={`carte${derniere ? " p4" : ""}`} data-carte-demo={x.id}>
                          <div className="ecr">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img className="vign" src={vignetteYouTube(x.id)} alt="" referrerPolicy="no-referrer" />
                            <span className="pill grand">{P.plusGrand}</span>
                            <span className="son">🔊</span>
                            {derniere && (
                              <>
                                <span className="rxv a">
                                  <Rond f={lui} t={26} e="grimace" />
                                  <span>
                                    <b>{lui.prenom}</b> {P.rxLui}
                                  </span>
                                </span>
                                <span className="rxv b">
                                  <Rond f={b} t={26} e="rire" />
                                  <span>
                                    <b>{b.prenom}</b> 😂
                                  </span>
                                </span>
                              </>
                            )}
                          </div>
                          <div className="info">
                            <div className="l1">
                              <span>
                                <b>{x.titre}</b>
                              </span>
                              <span className="entrer" ref={derniere ? ref("entrer") : undefined}>
                                {P.entrer}
                                <small>{P.dedans(derniere ? 6 : i + 2)}</small>
                              </span>
                            </div>
                            <div className="dans">
                              <span className="tetes">
                                {dans.map((f) => (
                                  <Rond key={f.id} f={f} t={24} e="sourire" />
                                ))}
                              </span>
                              {P.dansLaSalle(
                                dans.slice(0, 2).map((f) => f.prenom),
                                derniere ? 4 : 0,
                              )}
                            </div>
                            <div className="emo">
                              {"😂 ❤️ 😱 😠 😢 👏 🤔 💬".split(" ").map((e) => (
                                <span key={e}>{e}</span>
                              ))}
                            </div>
                            <div className="mot">{P.disUnMot}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {a("s1") && !a("stop") && (
                  <span key={nScroll} className="glisse" aria-hidden="true">
                    👆
                  </span>
                )}
                <Nav la={0} />
              </div>

              {/* 2 · le salon : les fauteuils, les grands moments, le duel, le vote */}
              <div className={t(1, "fB")} data-salon-demo={a("penche") ? "vote" : a("duel") ? "duel" : a("gmF") ? "lui" : a("gmE") ? "moi" : "0"}>
                <div className="tele">
                  {fond && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="vign" src={fond} alt="" referrerPolicy="no-referrer" />
                  )}
                  <span className="pill son2">{P.toucheSon}</span>
                </div>
                <div className="barre">
                  <span className="salonb">
                    <span>{video?.titre || cartes[vu4]?.titre}</span>
                    <span className="pill">{P.ici}</span>
                  </span>
                  <span className="duelb">
                    <span>{P.debat}</span>
                    <span style={{ color: "#FFC23D" }}>{P.chrono}</span>
                  </span>
                </div>
                <div className="salle">
                  {[c, b, elle, lui, d].map((f, i) => {
                    const cache = (f === elle && a("gmE") && !a("gmF")) || (f === lui && a("gmF") && !a("defi"));
                    return (
                      <span
                        key={f.id}
                        className={`place${f === elle ? " moi" : ""}${vu(`p${i + 1}`)}`}
                        style={{
                          left: SIEGES[i] - 10 - Math.round((SIEGE_H * f.ratio) / 2),
                          opacity: cache ? 0 : undefined,
                        }}
                        data-place-demo={f.id}
                      >
                        <span className="fauteuil">
                          <i className="dos" />
                          <i className="ass" />
                          <i className="acg" />
                          <i className="acd" />
                        </span>
                        <FigDemo f={f} h={SIEGE_H} e={f === b && a("gmE") ? "rire" : f === d && a("gmF") ? "surprise" : f === lui ? "bof" : null} />
                        <small>{nomDe(f)}</small>
                      </span>
                    );
                  })}
                </div>
                <div className="gm-zone">
                  {a("gmE") && !a("gmF") && (
                    <GrandMoment
                      id="intro-moi"
                      m={MOMENTS.coeur}
                      L={390}
                      H={490}
                      vedettes={[
                        {
                          cle: elle.id,
                          mot: P.gmMoi,
                          de: { x: SIEGES[2], y: SIEGE_BAS, h: SIEGE_H },
                          figure: (h) => <FigDemo f={elle} h={h} e="rire" teinte={MOMENTS.coeur.teinte} />,
                        },
                      ]}
                    />
                  )}
                  {a("gmF") && !a("defi") && (
                    <GrandMoment
                      id="intro-lui"
                      m={MOMENTS.colere}
                      L={390}
                      H={490}
                      vedettes={[
                        {
                          cle: lui.id,
                          mot: P.gmLui,
                          de: { x: SIEGES[3], y: SIEGE_BAS, h: SIEGE_H },
                          figure: (h) => <FigDemo f={lui} h={h} e="grimace" teinte={MOMENTS.colere.teinte} />,
                        },
                      ]}
                    />
                  )}
                </div>
                <div className="defi" data-defi-demo>
                  <Rond f={lui} t={44} e="grimace" />
                  <span>
                    <b>{P.defi(lui.prenom)}</b>
                    <small>{P.defiDit}</small>
                  </span>
                  <span className="ok" ref={ref("accepter")}>
                    {P.accepter}
                  </span>
                </div>
                <div className="face">
                  <span className="spot" style={{ left: 110 }} />
                  <span className="spot" style={{ left: 280 }} />
                  <span className="duelliste" style={{ left: 110 - Math.round((210 * elle.ratio) / 2) }}>
                    <FigDemo f={elle} h={210} e={a("de") ? "rire" : "sourire"} />
                  </span>
                  <span className="duelliste" style={{ left: 280 - Math.round((210 * lui.ratio) / 2) }}>
                    <FigDemo f={lui} h={210} e={a("de") ? "surprise" : "grimace"} />
                  </span>
                  <span className="nuage e">{P.repliqueMoi}</span>
                  <span className="nuage f">{P.repliqueLui}</span>
                </div>
                <span className="pill verdict" data-verdict-demo>
                  {P.penche(lui.prenom)}
                </span>
                <div className="jauge">
                  <span
                    className="cur"
                    style={{
                      left: `calc(${50 + (a("v1") ? 14 : 0) - (a("v2") ? 10 : 0) + (a("v3") ? 16 : 0)}% - 3px)`,
                    }}
                  />
                  <span className="vs">{P.vs}</span>
                  <small style={{ left: 0, color: "#ff8fcb" }}>{P.moi}</small>
                  <small style={{ right: 0, color: "#7AA2FF" }}>{lui.prenom}</small>
                </div>
                <div className="vote">
                  <span>{P.salleVote}</span>
                  {(
                    [
                      [c, "v2", "❤️"],
                      [b, "v1", "🔥"],
                      [d, "v3", "🔥"],
                    ] as const
                  ).map(([f, v, e]) => (
                    <span key={f.id} className="mini">
                      <Rond f={f} t={34} e="sourire" />
                      <small>{f.prenom}</small>
                      <em className={vu(v).trim()}>{e}</em>
                    </span>
                  ))}
                </div>
                <div className="reagis">
                  {P.reagis}
                  {["😂", "❤️", "😱", "😠", "👏", "🔥"].map((e, i) => (
                    <i key={e} className={i === 1 ? "coeur" : ""} ref={i === 1 ? ref("coeur") : undefined}>
                      {e}
                    </i>
                  ))}
                </div>
                <div className="dits">
                  <span className={vu("d1").trim()}>
                    <Rond f={b} t={24} e="rire" />
                    <span>
                      <b>{b.prenom}</b> {P.ditB}
                    </span>
                  </span>
                  <span className={vu("d2").trim()}>
                    <Rond f={d} t={24} e="surprise" />
                    <span>
                      <b>{d.prenom}</b> {P.ditC}
                    </span>
                  </span>
                </div>
                <div className="ecris">
                  <span>{P.ecrisSalon}</span>
                  <b>{P.envoyer}</b>
                </div>
              </div>

              {/* 3 · pas de montage : l'extrait, les trois moments, l'épisode, le partage, les votes */}
              <div className={t(2, "fC")} data-episode-demo={a("envoi") ? "envoye" : a("ep") ? "episode" : a("mt") ? "moments" : "0"}>
                <div className="fond">
                  {fond && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="vign" src={fond} alt="" referrerPolicy="no-referrer" />
                  )}
                </div>
                <div className="nomont">
                  <span className="ic">🎬✂️</span>
                  <b style={{ fontFamily: POLICE_BULLE }}>{P.pasDeMontage}</b>
                </div>
                <span className="pill mt-t">{P.meilleurs}</span>
                <div className="clip">
                  <div className="plan">
                    <span className="spotc" style={{ left: 96 }} />
                    <span className="spotc" style={{ left: 258 }} />
                    <span className="pers e" style={{ left: 96 - Math.round((190 * elle.ratio) / 2) }}>
                      <FigDemo f={elle} h={190} e={a("k2") ? "rire" : "sourire"} />
                    </span>
                    <span className="pers f" style={{ left: 258 - Math.round((190 * lui.ratio) / 2) }}>
                      <FigDemo f={lui} h={190} e={a("k3") ? "surprise" : "grimace"} />
                    </span>
                    <span className="pill bascule">{P.bascule(lui.prenom)}</span>
                  </div>
                  <span className="bu e">{P.repliqueMoi}</span>
                  <span className="bu f">{P.repliqueLui}</span>
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={`pill mtag${vu(`k${n}`, n < 3 ? `k${n + 1}` : undefined)}`}>
                      {P.moment(n)}
                    </span>
                  ))}
                  <span className="pill lec">{P.leDebat}</span>
                  <span className="prog">
                    <i />
                  </span>
                </div>
                <div className="ligne">
                  <small>{P.debatEntier}</small>
                  <div className="barre-d">
                    {[
                      [16, 12],
                      [46, 10],
                      [76, 13],
                    ].map(([l, w], n) => (
                      <span key={n} className={`seg${vu(`k${n + 1}`)}`} style={{ left: `${l}%`, width: `${w}%` }} />
                    ))}
                    <span
                      className="ciseaux"
                      style={{
                        left: a("k3") ? "80%" : a("k2") ? "49%" : a("k1") ? "20%" : "0%",
                      }}
                    >
                      ✂️
                    </span>
                  </div>
                </div>
                <div className="tray">
                  <b>
                    {P.episodeSeFait}
                    <small>{P.toutSeul}</small>
                  </b>
                  {(
                    [
                      [lui, "grimace"],
                      [elle, "rire"],
                      [b, "rire"],
                    ] as const
                  ).map(([f, e], n) => (
                    <span key={n} className={`slot${vu(`k${n + 1}`)}`}>
                      <i style={{ fontFamily: POLICE_BULLE }}>{n + 1}</i>
                      <Rond f={f} t={40} e={e} />
                    </span>
                  ))}
                </div>
                <div className="ep">
                  <span className="pill ruban">{P.ruban}</span>
                  <h2>{P.episode}</h2>
                  <span className="pill tit">
                    {P.episodeN}
                    <b>&nbsp;{P.titreEpisode}</b> 💥
                  </span>
                  <div className="duo">
                    <span className="pers" style={{ left: 86 - Math.round((200 * elle.ratio) / 2) }}>
                      <FigDemo f={elle} h={200} e="rire" />
                    </span>
                    <span className="pers" style={{ left: 240 - Math.round((200 * lui.ratio) / 2) }}>
                      <FigDemo f={lui} h={200} e="grimace" />
                    </span>
                    <span className="nu e">{P.courtMoi}</span>
                    <span className="nu f">{P.courtLui}</span>
                    <span className="pill lec2">{P.lecture}</span>
                  </div>
                  <div className="rxs">
                    {P.reactionsSalon}
                    <div>
                      {P.compteurs.map((x) => (
                        <span key={x}>{x}</span>
                      ))}
                    </div>
                  </div>
                  <div className="part" ref={ref("partager")}>
                    {P.partager}
                    <small>{P.partagerSous}</small>
                  </div>
                </div>
                <div className="feuille">
                  <h4>{P.partagerTitre}</h4>
                  <p>{P.partagerDit}</p>
                  <div className="apps">
                    {P.reseaux.map((x, i) => (
                      <span key={x} className={i === 0 ? "wa" : ""}>
                        <b
                          style={{
                            background: ["#25d366", "linear-gradient(135deg,#f9ce34,#ee2a7b,#6228d7)", "#111", "#fffc00", "#3a2c25"][i],
                          }}
                          ref={i === 0 ? ref("whatsapp") : undefined}
                        >
                          {["💬", "📷", "🎵", "👻", "🔗"][i]}
                        </b>
                        {x}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="reseaux">
                  {["#25d366", "linear-gradient(135deg,#f9ce34,#ee2a7b,#6228d7)", "#111", "#fffc00"].map((bg, i) => (
                    <b key={i} style={{ background: bg }}>
                      {["💬", "📷", "🎵", "👻"][i]}
                    </b>
                  ))}
                </div>
                {[-87, -29, 29, 87].map((tx, n) => (
                  <span
                    key={n}
                    className="vol"
                    style={
                      {
                        ["--tx" as string]: `${tx}px`,
                        ["--ty" as string]: "-300px",
                        animationDelay: `${n * 90}ms`,
                      } as CSSProperties
                    }
                  />
                ))}
                <span className="pill votes" data-votes-demo={votes}>
                  🗳️ <b>{votes}</b> {P.votes}
                </span>
                {(
                  [
                    ["#25d366", 108, 0],
                    ["#ee2a7b", 166, 0.45],
                    ["#444", 224, 0.9],
                    ["#c9b800", 282, 0.25],
                  ] as const
                ).map(([bg, x, dl]) => (
                  <span
                    key={x}
                    className="plus"
                    style={{
                      left: x,
                      background: bg,
                      animationDelay: `${dl}s`,
                    }}
                  >
                    +1
                  </span>
                ))}
                <span className="flash" />
              </div>

              {/* 4 · le baromètre ClikMe, dans « Mes groupes » */}
              <div className={t(3, "fD")} data-barometre-demo={a("bandeok") ? "bande" : a("chaud3") ? "brulant" : a("page") ? "chauffe" : "0"}>
                <div className="titre">{P.mesGroupes}</div>
                <div className="baro">
                  <span className="froid" />
                  <span className="chaud" />
                  <span className="bt">
                    {P.barometre}
                    <small>{P.barometreSous}</small>
                  </span>
                  <span className={`pill temp${vu("page", "e2")}`}>{P.temperatures[0]}</span>
                  <span className={`pill temp t2${vu("e2", "chaud3")}`}>{P.temperatures[1]}</span>
                  <span className={`pill temp t3${vu("chaud3")}`}>{P.temperatures[2]}</span>
                  {FOULE.map((x, i) => (
                    <span
                      key={i}
                      className={`dot${x.rx ? " rxd" : ""}`}
                      data-r={x.rx ?? undefined}
                      style={
                        {
                          left: x.x,
                          top: x.y,
                          width: x.t,
                          height: x.t,
                          ["--c" as string]: x.c,
                          ["--d" as string]: x.d,
                          ["--x2" as string]: x.x2,
                          ["--y2" as string]: x.y2,
                          animationDelay: x.dl,
                        } as CSSProperties
                      }
                    />
                  ))}
                  {amis.map((f, i) => {
                    const [px, py] = pos(i);
                    const dx = px - CENTRE[0],
                      dy = py - CENTRE[1];
                    return (
                      <span
                        key={f.id}
                        className={`beam${a("page") ? " on" : ""}${chaleur(i)}`}
                        style={{
                          width: Math.hypot(dx, dy),
                          transform: `rotate(${Math.atan2(dy, dx)}rad)`,
                        }}
                      >
                        <i />
                        <i />
                      </span>
                    );
                  })}
                  <span className="anneau" />
                  {evts.map((x, i) => (
                    <span key={x} className={`pill evt${vu(`e${i + 1}`, i < 3 ? `e${i + 2}` : "chaud2")}`}>
                      {x}
                    </span>
                  ))}
                  {amis.map((f, i) =>
                    [0, 1, 2, 3, 4, 5].map((j) => (
                      <i
                        key={`${f.id}-${j}`}
                        className={`jet${vu(`e${i + 1}`, "chaud2")}`}
                        style={
                          {
                            ["--tx" as string]: `${BARO[i][0][0] - CENTRE[0] + (j - 2.5) * 6}px`,
                            ["--ty" as string]: `${BARO[i][0][1] - 74}px`,
                            animationDelay: `${j * 70}ms`,
                          } as CSSProperties
                        }
                      >
                        {["⚔️", "😂", "🎬", "❤️"][i]}
                      </i>
                    )),
                  )}
                  {LOINS.map(([x, y, du, dl, amp], i) => (
                    <span
                      key={`loin-${i}`}
                      className="bi-loin"
                      data-loin-demo
                      style={
                        {
                          left: x,
                          top: y,
                          ["--du" as string]: `${du}s`,
                          ["--dl" as string]: `${dl}s`,
                          ["--amp" as string]: amp,
                        } as CSSProperties
                      }
                    >
                      <Rond f={loins[i]} t={54} e="sourire" />
                    </span>
                  ))}
                  <span className="moi4">
                    <Rond f={elle} t={78} e={a("chaud3") ? "rire" : "sourire"} />
                  </span>
                  {amis.map((f, i) => {
                    const [px, py] = pos(i);
                    return (
                      <span key={f.id} className={`ami${chaleur(i)}${i < 2 ? " hesite" : ""}`}
                        style={
                          {
                            left: px,
                            top: py,
                            ["--dec" as string]: `${[0, 420, 160, 620][i]}ms`,
                            ["--du" as string]: `${[3.4, 2.7, 4.1, 3.0][i]}s`,
                            ["--dl" as string]: `${[-0.6, -2.1, -1.3, -0.2][i]}s`,
                          } as CSSProperties
                        } data-ami-demo={f.id}>
                        <span className="boum" />
                        <span className="flammes">
                          {[-14, 4, 18].map((x, j) => (
                            <span
                              key={j}
                              style={{
                                left: 27 + x,
                                animationDelay: `${j * 0.35}s`,
                              }}
                            >
                              🔥
                            </span>
                          ))}
                        </span>
                        <Rond f={f} t={54} e={a("chaud3") ? "rire" : "sourire"} />
                        <small>{f.prenom}</small>
                      </span>
                    );
                  })}
                  <span className="onde" />
                  {a("bande") &&
                    Array.from({ length: 26 }, (_, j) => {
                      const an = (j / 26) * Math.PI * 2,
                        r = 110 + (j % 5) * 22;
                      return (
                        <span
                          key={j}
                          className="confe"
                          style={
                            {
                              background: CONFETTIS[j % 6],
                              ["--px" as string]: `${Math.round(Math.cos(an) * r)}px`,
                              ["--py" as string]: `${Math.round(Math.sin(an) * r * 0.85)}px`,
                              ["--tour" as string]: `${(j * 137) % 720}deg`,
                              animationDelay: `${(j % 4) * 40}ms`,
                            } as CSSProperties
                          }
                        />
                      );
                    })}
                </div>
                <div className="groupe" data-groupe-demo>
                  <span className="tetes">
                    {[elle, lui, b, c, d].map((f) => (
                      <Rond key={f.id} f={f} t={34} e="rire" />
                    ))}
                  </span>
                  <span>
                    <b>{P.taBande}</b>
                    <small>{[lui, b, c, d].map((f) => f.prenom).join(", ")}</small>
                  </span>
                  <span className="pill neuf">{P.nouveau}</span>
                </div>
                <Nav la={a("tab") ? 1 : 0} onglet={ref("onglet")} />
              </div>

              {/* 5 · la bande : la proposition, sa messagerie, son générique */}
              <div className={t(4, "fE")} data-bande-demo={a("titre") ? "generique" : a("chat") ? "salon" : "0"}>
                <div className="push" ref={ref("push")}>
                  <Rond f={elle} t={42} e="sourire" />
                  <span>
                    <small>
                      <b>{P.clikme}</b> · {P.maintenant}
                    </small>
                    <b className="t5">{P.bandeDeCinq}</b>
                    <span className="x">{P.proposition}</span>
                  </span>
                </div>
                <div className="chat5" data-messagerie-demo>
                  <header>
                    <span className="tetes">
                      {[elle, lui, b, c, d].map((f) => (
                        <Rond key={f.id} f={f} t={32} e="sourire" />
                      ))}
                    </span>
                    <span>
                      {P.salonBande}
                      <small>{P.salonBandeSous}</small>
                    </span>
                  </header>
                  <div className="piece">
                    <span className="vitre" />
                    <span className="tapis" />
                    {(
                      [
                        [lui, 50, "bof,c3:grimace"],
                        [b, 120, "sourire,c3:rire"],
                        [elle, 195, "sourire,c2:rire"],
                        [c, 268, "sourire,c1:rire"],
                        [d, 338, "sourire,c2:rire"],
                      ] as const
                    ).map(([f, x, e]) => (
                      <span key={f.id} className="assis" style={{ left: x - Math.round((100 * f.ratio) / 2) }}>
                        {f === d && <span className={`dit5${vu("c2")}`}>{P.grave}</span>}
                        <FigDemo f={f} h={100} e={xp(e, a)} />
                        <small>{nomDe(f)}</small>
                      </span>
                    ))}
                    <div className="vbulle" data-video-figurine-demo={c.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="decor" src={DECOR_VIDEO_INTRO} alt="" />
                      <span className="pill tag">{P.videoDe(c.prenom)}</span>
                      <span className="fvid">
                        <FigDemo f={c} h={230} e="rire" />
                      </span>
                      <span className="ond">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="sous">
                        {P.cafeSamedi}
                        <br />
                        <small>{P.saVoix}</small>
                      </span>
                    </div>
                    <div className="meme" data-meme-demo>
                      <div className="img">
                        <b className="h" style={{ fontFamily: POLICE_BULLE }}>
                          {P.memeHaut}
                        </b>
                        <Rond f={lui} t={92} e="grimace" />
                        <b className="b" style={{ fontFamily: POLICE_BULLE }}>
                          {P.memeBas}
                        </b>
                      </div>
                    </div>
                    {a("c2") && (
                      <>
                        <span className="geste">🙌</span>
                        <span className="geste g2">❤️</span>
                        <span className="geste g3">🙌</span>
                      </>
                    )}
                  </div>
                  <div className="fil5" data-historique-demo>
                    {P.avant(b.prenom, lui.prenom).map(([qui, quand, quoi]) => (
                      <div key={quand} className="ligne5">
                        <Rond f={qui === b.prenom ? b : lui} t={22} e="sourire" />
                        <span>
                          <b>{qui}</b> {quoi} <small>{quand}</small>
                        </span>
                      </div>
                    ))}
                    <div className="depuis5">{P.nouveauDepuis}</div>
                    {(
                      [
                        [c, "c1", P.filVideo],
                        [d, "c2", P.grave],
                        [elle, "c3", P.filMeme],
                      ] as const
                    ).map(([f, k, quoi]) => (
                      <div key={k} className={`ligne5 neuve${vu(k)}`}>
                        <Rond f={f} t={22} e="rire" />
                        <span>
                          <b>{nomDe(f)}</b> {quoi} <small>{P.maintenantCourt}</small>
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="outils">
                    {P.outils.map(([e, n], i) => (
                      <span key={n} className={i === 1 ? vu("c1", "c2").trim() : i === 2 ? vu("c2", "c3").trim() : i === 3 ? vu("c3").trim() : ""}>
                        <b>{e}</b>
                        {n}
                      </span>
                    ))}
                  </div>
                  <div className="ecris5">{P.ecrisBande}</div>
                </div>
                <div className="gen">
                  {bande.map((f, n) => (
                    <div
                      key={f.id}
                      className={`pan${vu(`g${n + 1}`, n < 4 ? `g${n + 2}` : "titre")}`}
                      style={
                        {
                          ["--bgp" as string]: [
                            "linear-gradient(160deg,#2f6bff,#132a6b)",
                            "linear-gradient(160deg,#ff8a1f,#6b2f0b)",
                            "linear-gradient(160deg,#FF2E9A,#6b0b3a)",
                            "linear-gradient(160deg,#16b37a,#0b4a33)",
                            "linear-gradient(160deg,#a142ff,#3b136b)",
                          ][n],
                        } as CSSProperties
                      }
                      data-generique-demo={f.id}
                    >
                      <span className="pill sous">{P.generique[[0, 3, 4, 2, 1][n]]}</span>
                      <span className="gfig">
                        <FigDemo f={f} h={420} e={(["rire", "grimace", "rire", "rire", "surprise"] as const)[n]} />
                      </span>
                      <span className="nom" style={{ fontFamily: POLICE_BULLE }}>
                        {f === elle ? P.toiGenerique : f.prenom.toUpperCase()}
                      </span>
                    </div>
                  ))}
                  <div className={`titreB${vu("titre")}`}>
                    <b style={{ fontFamily: POLICE_BULLE }}>{P.laBande}</b>
                    <span className="rang">
                      {bande.map((f, n) => (
                        <span key={f.id} style={{ animationDelay: `${n * 0.13}s` }}>
                          <Rond f={f} t={56} e="rire" />
                        </span>
                      ))}
                    </span>
                  </div>
                </div>
              </div>

              {/* 6 · au café, en vrai ; « Crée ta figurine » */}
              <div className={t(5, "fF")} data-cafe-demo={a("fin") ? "fin" : "1"}>
                <div className="decor" style={{ backgroundImage: `url(${DECOR_CAFE_INTRO})` }} />
                <div className="chaleur" />
                <span className="pill vrai">{P.enVraiSamedi}</span>
                {(
                  [
                    [lui, 50, "bof,a1:grimace,a1b:rire", "bi-hoche", "1.3s", "0s", "a1", "a2", 0],
                    [b, 120, "rire,a3:surprise,k4:rire", "bi-rit", ".9s", ".2s", "a3", "k4", 1],
                    [elle, 195, "sourire,a2:rire", "bi-penche2", "1.6s", ".5s", "selfie", "fin", 2],
                    [c, 270, "rire,a2:sourire,k4:rire", "bi-rit", "1.1s", ".1s", "k4", "selfie", 3],
                    [d, 340, "sourire,a2:surprise,a3:rire", "bi-penche", "1.4s", ".35s", "a2", "a3", 4],
                  ] as const
                ).map(([f, x, e, an, du, dl, va, vh, n]) => (
                  <span key={f.id} className="attable" style={{ left: x - Math.round((150 * f.ratio) / 2) }}>
                    <span className={`dit${x < 100 ? " g" : x > 300 ? " d" : ""}${vu(va, vh)}`}>{P.repliquesCafe[n]}</span>
                    <span
                      className="bouge"
                      style={
                        {
                          ["--an" as string]: an,
                          ["--du" as string]: du,
                          ["--dl" as string]: dl,
                        } as CSSProperties
                      }
                    >
                      <FigDemo f={f} h={150} e={xp(e, a)} />
                    </span>
                  </span>
                ))}
                <div className="comptoir" style={{ backgroundImage: `url(${DECOR_CAFE_INTRO})` }} />
                <Objets />
                <span className="flashF" />
                <div className="fini">
                  <span className="logo">
                    Clik<b>Me</b>
                  </span>
                  <br />
                  {/* (à la fin, le vrai bouton « Créer ma figurine » prend sa place, en bas) */}
                  {!fin && (
                    <span className="cta" ref={ref("cta")}>
                      {P.creeTaFigurine}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
          {s.doigt && doigtXY && (
            <span className="bd-doigt" style={{ left: doigtXY.x, top: doigtXY.y }} aria-hidden="true" data-doigt-demo={s.doigt ?? ""}>
              👆
              {s.tape > 0 && s.tapeSur === s.doigt && <i key={s.tape} className="bd-onde" />}
            </span>
          )}
        </div>

        {fin && (
          <footer className="bd-bas">
            <button type="button" className="bd-creer" onClick={onCreer} data-creer-demo>
              {P.creer}
            </button>
            <button type="button" className="bd-revoir" onClick={() => jouer(0)} data-revoir-demo>
              {P.revoir}
            </button>
          </footer>
        )}
      </div>
      <style>{STYLES_BASE_DEMO + STYLES_INTRO}</style>
    </div>
  );
}

/** Le menu du bas de l'appli (Découvrir · Mes groupes · Messages · Ma maison), l'onglet actif en gros bouton. */
function Nav({ la, onglet }: { la: number; onglet?: (el: HTMLElement | null) => void }) {
  return (
    <div className="nav">
      {P.onglets.map((n, i) => (
        <span key={n} className={i === la ? "la" : ""} ref={i === 1 ? onglet : undefined}>
          <b>{["🔥", "👥", "💬", "🏠"][i]}</b>
          {n}
        </span>
      ))}
    </div>
  );
}

/** Sur le comptoir du café : des tasses qui fument, deux lattes, une part de gâteau — dessinées, avec leur ombre. */
function Objets() {
  const tasse = (x: number, d1: number, d2: number) => (
    <g transform={`translate(${x},0)`} key={`t${x}`}>
      <ellipse cx="0" cy="66" rx="30" ry="7" fill="rgba(0,0,0,.35)" />
      <ellipse cx="0" cy="61" rx="27" ry="7.5" fill="url(#bi-porc)" />
      <ellipse cx="0" cy="60" rx="20" ry="5" fill="#cfc6ba" />
      <path d="M-16,30 L16,30 L13,56 Q0,62 -13,56 Z" fill="url(#bi-porc)" />
      <path d="M15,36 q12,1 4,14" fill="none" stroke="url(#bi-porc)" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="0" cy="30" rx="16" ry="4.4" fill="url(#bi-cafe)" />
      <ellipse cx="-3" cy="29.4" rx="7" ry="1.8" fill="rgba(214,160,110,.65)" />
      <path d="M-11,34 L-9,54" stroke="rgba(255,255,255,.7)" strokeWidth="2" strokeLinecap="round" />
      <g className="vapeur">
        <path d="M-5,24 q-5,-7 0,-13 q5,-6 0,-12" style={{ animationDelay: `${d1}s` }} />
        <path d="M5,24 q5,-7 0,-13 q-5,-6 0,-12" style={{ animationDelay: `${d2}s` }} />
      </g>
    </g>
  );
  const latte = (x: number) => (
    <g transform={`translate(${x},0)`} key={`l${x}`}>
      <ellipse cx="0" cy="67" rx="20" ry="5" fill="rgba(0,0,0,.35)" />
      <path d="M-13,6 L13,6 L11,64 Q0,67 -11,64 Z" fill="url(#bi-latte)" />
      <ellipse cx="0" cy="6" rx="13" ry="3.4" fill="#f4e6d2" />
      <path d="M-9,10 L-7.5,60" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeLinecap="round" />
      <path d="M6,-14 L2,9" stroke="#e9e2d6" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
  return (
    <svg className="objets" viewBox="0 0 390 110" aria-hidden="true">
      <defs>
        <linearGradient id="bi-porc" x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".7" stopColor="#ece6dc" />
          <stop offset="1" stopColor="#c9c0b2" />
        </linearGradient>
        <radialGradient id="bi-cafe" cx=".45" cy=".4" r=".7">
          <stop offset="0" stopColor="#8a4e24" />
          <stop offset="1" stopColor="#2a1406" />
        </radialGradient>
        <linearGradient id="bi-latte" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4e6d2" />
          <stop offset=".22" stopColor="#e9d2b0" />
          <stop offset=".5" stopColor="#9a5a2c" />
          <stop offset=".78" stopColor="#c58b55" />
          <stop offset="1" stopColor="#e8cfa8" />
        </linearGradient>
      </defs>
      {tasse(52, 0, 0.8)}
      {latte(122)}
      {tasse(170, 0.4, 1.2)}
      <g transform="translate(222,0)">
        <ellipse cx="0" cy="66" rx="30" ry="7" fill="rgba(0,0,0,.35)" />
        <ellipse cx="0" cy="61" rx="28" ry="7.5" fill="url(#bi-porc)" />
        <path d="M-17,57 L17,57 L17,36 L-17,36 Z" fill="#e8c48b" />
        <path d="M-17,49 L17,49 L17,45 L-17,45 Z" fill="#fff3e2" />
        <path d="M-17,42 L17,42 L17,38 L-17,38 Z" fill="#7a3b1e" />
        <path d="M-17,36 L17,36 L8,29 L-24,29 Z" fill="#fff6ea" />
        <path d="M-17,57 L-24,50 L-24,29 L-17,36 Z" fill="#d9ad6f" />
        <circle cx="-4" cy="27" r="5" fill="#e0263a" />
        <path d="M-6,23 l2,-3 l2,3" fill="#3a9a3a" />
        <path d="M14,54 L22,62" stroke="#c9c2b6" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      {tasse(284, 0.2, 1.0)}
      {latte(342)}
    </svg>
  );
}

const STYLES_INTRO = `
.bi-haut{display:flex;align-items:center;gap:10px;padding:10px 14px 4px;z-index:6}
.bi-pab{width:34px;height:34px;border:2px solid #FF2E9A!important}
.bi-pab img{width:100%;height:100%;object-fit:cover;object-position:50% 12%}
.bi-pab.parle{animation:bi-parle .9s ease-out infinite}
@keyframes bi-parle{0%{box-shadow:0 0 0 0 rgba(255,46,154,.75)}100%{box-shadow:0 0 0 10px rgba(255,46,154,0)}}
.bi-barres{display:flex;flex:1;gap:5px}
.bi-barres i{flex:1;height:3px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden;position:relative}
.bi-barres b{position:absolute;inset:0;background:#FFF4E6;transform-origin:0 50%;transition-property:transform;transition-timing-function:linear}
.bd-regarder:disabled{opacity:.55;cursor:wait}
.bi-lu{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);margin:0}
.bi-stage{position:absolute;left:50%;top:0;width:390px;height:710px;transform-origin:50% 0;overflow:hidden}
.bi-stage *{box-sizing:border-box}
.bi-t{position:absolute;inset:0;opacity:0;transition:opacity .3s;pointer-events:none;background:#120c09}
.bi-t.on{opacity:1}
.bi-t>*{position:absolute}
.bi-stage .pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:6px 11px;font-size:12px;font-weight:700;background:#1f1714;border:1px solid rgba(255,196,140,.16);color:#FFF4E6;white-space:nowrap}
.bi-stage .tetes{display:flex;flex:none}.bi-stage .tetes .bd-rond{margin-left:-7px}.bi-stage .tetes .bd-rond:first-child{margin-left:0}
.bi-stage .vign{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
.bi-stage .nav{left:0;right:0;bottom:0;height:58px;display:flex;justify-content:space-around;align-items:flex-end;padding-bottom:6px;background:linear-gradient(180deg,transparent,#120c09 30%);z-index:6}
.bi-stage .nav span{display:flex;flex-direction:column;align-items:center;gap:1px;font-size:10px;font-weight:700;color:#CDB8A4;width:80px}
.bi-stage .nav b{font-size:18px;height:28px;display:flex;align-items:center;justify-content:center}
.bi-stage .nav span.la{color:#FFF4E6}
.bi-stage .nav span.la b{width:46px;height:46px;border-radius:50%;background:#FF2E9A;margin-top:-18px;box-shadow:0 6px 18px rgba(255,46,154,.5);font-size:20px}
.bi-stage .bd-fig .bd-corps{filter:drop-shadow(0 6px 8px rgba(0,0,0,.5))}
/* 1 · le fil */
.fA .entete{left:14px;right:14px;top:4px;height:36px;display:flex;justify-content:space-between;align-items:center}
.fA .logo,.fF .logo{font-weight:900;font-size:20px;letter-spacing:-.03em}.fA .logo b,.fF .logo b{color:#FF2E9A}
.fA .puces{left:14px;right:0;top:44px;display:flex;gap:7px;overflow:hidden}
.fA .puces .pill{font-size:12.5px;padding:6px 12px}.fA .puces .pill.la{background:#FF2E9A;border-color:#FF2E9A}
.fA .fil{left:0;right:0;top:84px;height:570px;overflow:hidden}
.fA .rail{position:absolute;left:0;right:0;top:0;transition:transform .55s cubic-bezier(.2,.8,.25,1)}
.fA .carte{position:relative;height:392px}
.fA .ecr{position:absolute;left:0;right:0;top:0;height:206px;overflow:hidden;background:#000}
.fA .grand{position:absolute;left:10px;top:10px;font-size:11px;padding:4px 9px;background:rgba(0,0,0,.5);border-color:transparent;z-index:2}
.fA .son{position:absolute;right:10px;top:10px;width:30px;height:30px;border-radius:50%;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;font-size:14px;z-index:2}
.fA .info{position:absolute;left:14px;right:14px;top:214px}
.fA .l1{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
.fA .l1 b{display:block;font-size:15px;line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fA .entrer{flex:none;display:flex;flex-direction:column;align-items:center;background:#FF2E9A;border-radius:16px;padding:6px 12px;font-size:13px;font-weight:800;line-height:1.1;box-shadow:0 6px 16px rgba(255,46,154,.35)}
.fA .entrer small{font-size:10px;font-weight:700;color:#ffe0f0}
.fA .dans{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:#CDB8A4}
.fA .emo{display:flex;justify-content:space-between;margin-top:9px;font-size:20px}
.fA .mot{margin-top:8px;height:34px;border-radius:999px;border:1px solid rgba(255,196,140,.16);background:#1a1310;font-size:12.5px;color:#8c7766;display:flex;align-items:center;padding:0 14px}
.fA .rxv{position:absolute;bottom:10px;display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;background:rgba(0,0,0,.6);font-size:12px;opacity:0;transform:translateY(10px) scale(.8);transition:all .4s cubic-bezier(.3,1.5,.5,1);z-index:2}
.fA .rxv.a{left:10px}.fA .rxv.b{right:10px}
.fA .rxv b{color:#FFC23D}
.fA.rx1 .rxv.a,.fA.rx2 .rxv.b{opacity:1;transform:none}
.fA.pulse .p4 .entrer{animation:bi-pouls 1s ease-in-out infinite}
@keyframes bi-pouls{50%{transform:scale(1.07);box-shadow:0 0 0 8px rgba(255,46,154,.2)}}
.fA.tap .p4 .entrer{transform:scale(.93)}
.fA .glisse{left:288px;top:440px;font-size:34px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.6));animation:bi-glisse .7s cubic-bezier(.4,.1,.3,1) both;z-index:8}
@keyframes bi-glisse{0%{opacity:0;transform:none}15%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translateY(-240px)}}
/* 2 · le salon */
.fB .tele{left:0;right:0;top:0;height:186px;overflow:hidden;background:#000;transition:height .5s cubic-bezier(.5,0,.2,1)}
.fB.duel .tele{height:148px}
.fB .son2{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);font-size:11.5px;background:rgba(0,0,0,.55);border-color:transparent}
.fB .barre{left:12px;right:12px;top:192px;height:30px;display:flex;align-items:center;font-size:13px;font-weight:800;transition:top .5s cubic-bezier(.5,0,.2,1)}
.fB.duel .barre{top:154px}
.fB .salonb{display:flex;justify-content:space-between;flex:1;align-items:center;gap:8px}
.fB .salonb>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fB .duelb{display:none}
.fB.duel .salonb{display:none}
.fB.duel .duelb{display:flex;flex:1;justify-content:space-between;align-items:center;padding:6px 12px;border-radius:14px;background:linear-gradient(90deg,rgba(255,194,61,.25),rgba(255,46,154,.25));border:1px solid rgba(255,194,61,.5)}
.fB .salle{left:10px;right:10px;top:228px;height:262px;border-radius:20px;background:radial-gradient(80% 60% at 50% 100%,rgba(255,46,154,.14),transparent 70%),linear-gradient(180deg,rgba(255,255,255,.035),transparent);border:1px solid rgba(255,196,140,.16);transition:opacity .4s,transform .5s}
.fB.duel .salle{opacity:0;transform:translateY(40px) scale(.9)}
.fB .place{position:absolute;bottom:26px;transform-origin:50% 100%}
.fB .place .bd-fig{opacity:0;transform:translateY(-26px) scale(.7);transform-origin:50% 100%;transition:opacity .25s,transform .45s cubic-bezier(.3,1.6,.5,1)}
.fB .place.vu .bd-fig{opacity:1;transform:none}
.fB .place small{position:absolute;left:50%;bottom:-19px;transform:translateX(-50%);font-size:11px;font-weight:700;color:#CDB8A4;white-space:nowrap}
.fB .place.moi small{color:#fff;background:#FF2E9A;border-radius:999px;padding:0 7px}
.fB .fauteuil{position:absolute;left:-14%;right:-14%;bottom:-6px;height:60%;z-index:-1}
.fB .fauteuil i{position:absolute;display:block}
.fB .fauteuil .dos{left:12%;right:12%;top:0;height:64%;border-radius:16px 16px 8px 8px;background:linear-gradient(180deg,#7d3654,#5a2239)}
.fB .fauteuil .ass{left:6%;right:6%;bottom:0;height:44%;border-radius:10px;background:linear-gradient(180deg,#8e4062,#612641)}
.fB .fauteuil .acg,.fB .fauteuil .acd{bottom:0;width:20%;height:62%;border-radius:10px;background:linear-gradient(180deg,#6a2a45,#4a1b30)}
.fB .fauteuil .acg{left:0}.fB .fauteuil .acd{right:0}
.fB .gm-zone{left:0;top:0;width:390px;height:490px;z-index:12;pointer-events:none}
.fB .reagis{left:14px;right:14px;top:502px;display:flex;align-items:center;gap:7px;font-size:13px;font-weight:800;transition:top .5s}
.fB .reagis i{font-style:normal;width:38px;height:38px;border-radius:50%;background:#1f1714;border:1px solid rgba(255,196,140,.16);display:flex;align-items:center;justify-content:center;font-size:18px;transition:all .2s}
.fB.tapR .reagis i.coeur{background:rgba(255,46,154,.3);border-color:#FF2E9A;transform:scale(1.15)}
.fB.duel .reagis{top:604px}
.fB .dits{left:14px;right:14px;top:554px;display:flex;flex-direction:column;align-items:flex-start;gap:6px;transition:opacity .3s}
.fB.duel .dits{opacity:0}
.fB .dits>span{display:flex;align-items:center;gap:7px;font-size:12.5px;background:#1f1714;border:1px solid rgba(255,196,140,.16);border-radius:14px;padding:4px 10px 4px 4px;opacity:0;transform:translateY(8px);transition:all .3s cubic-bezier(.3,1.5,.5,1)}
.fB .dits>span.vu{opacity:1;transform:none}
.fB .dits b{color:#FFC23D}
.fB .ecris{left:14px;right:14px;top:648px;display:flex;gap:8px;transition:opacity .3s}
.fB .ecris span{flex:1;height:36px;border-radius:999px;background:#1a1310;border:1px solid rgba(255,196,140,.16);font-size:12.5px;color:#8c7766;display:flex;align-items:center;padding:0 14px}
.fB .ecris b{height:36px;border-radius:999px;background:rgba(255,46,154,.35);padding:0 14px;display:flex;align-items:center;font-size:13px;color:#f4b6d6}
.fB.duel .ecris{opacity:0}
.fB .defi{left:14px;right:14px;top:234px;display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:18px;background:rgba(38,27,22,.95);border:2px solid #FF2E9A;box-shadow:0 18px 40px -12px #000,0 0 30px -8px rgba(255,46,154,.7);transform:translateY(-30px) scale(.9);opacity:0;transition:all .45s cubic-bezier(.3,1.5,.5,1);z-index:13}
.fB.defi .defi{opacity:1;transform:none}
.fB.duel .defi{opacity:0;transform:scale(.9)}
.fB .defi b{display:block;font-size:14px}.fB .defi small{display:block;font-size:12px;color:#CDB8A4;line-height:1.25}
.fB .defi .ok{flex:none;background:#FF2E9A;border-radius:999px;padding:8px 14px;font-weight:800;font-size:13px}
.fB.acc .defi .ok{transform:scale(.92)}
.fB .face{left:0;right:0;top:186px;height:310px;opacity:0;transition:opacity .4s .2s}
.fB.duel .face{opacity:1}
.fB .spot{position:absolute;bottom:4px;width:150px;height:30px;margin-left:-75px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,150,.45),transparent)}
.fB .duelliste{position:absolute;bottom:14px;transform:translateY(30px) scale(.6);opacity:0;transform-origin:50% 100%;transition:all .55s cubic-bezier(.3,1.4,.5,1) .15s}
.fB.duel .duelliste{transform:none;opacity:1}
.fB .nuage{position:absolute;top:0;width:176px;padding:8px 10px;border-radius:20px;background:#FFF4E6;color:#2a1a10;font-size:12.5px;font-weight:800;line-height:1.2;text-align:center;opacity:0;transform:scale(.4);transition:all .4s cubic-bezier(.3,1.6,.5,1);z-index:3}
.fB .nuage::after{content:"";position:absolute;bottom:-8px;width:16px;height:16px;border-radius:50%;background:#FFF4E6}
.fB .nuage.e{left:8px;transform-origin:30% 100%}.fB .nuage.e::after{left:40px}
.fB .nuage.f{right:8px;transform-origin:70% 100%}.fB .nuage.f::after{right:40px}
.fB.df .nuage.f,.fB.de .nuage.e{opacity:1;transform:none}
.fB .jauge{left:40px;right:40px;top:508px;height:22px;border-radius:999px;background:linear-gradient(90deg,#FF2E9A,#ff8fcb 45%,#a9c1ff 55%,#7AA2FF);border:2px solid #3a2c25;opacity:0;transition:opacity .3s .3s}
.fB.duel .jauge{opacity:1}
.fB .jauge .vs{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:34px;height:34px;border-radius:50%;background:#1a1310;border:2px solid #3a2c25;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center}
.fB .jauge .cur{position:absolute;top:-6px;width:6px;height:30px;border-radius:4px;background:#fff;box-shadow:0 0 10px #fff;transition:left .6s cubic-bezier(.3,1.4,.5,1)}
.fB .jauge small{position:absolute;top:24px;font-size:10.5px;font-weight:800}
.fB .vote{left:14px;right:14px;top:548px;display:flex;align-items:center;gap:10px;font-size:12px;font-weight:800;color:#CDB8A4;opacity:0;transition:opacity .3s}
.fB.duel .vote{opacity:1}
.fB .mini{display:flex;flex-direction:column;align-items:center;gap:1px;position:relative}
.fB .mini small{font-size:9.5px;color:#CDB8A4}
.fB .mini em{position:absolute;right:-6px;top:-6px;font-style:normal;font-size:13px;padding:0 5px;border-radius:999px;background:#FFF4E6;color:#2a1a10;transform:scale(0);transition:transform .3s cubic-bezier(.3,1.8,.5,1)}
.fB .mini em.vu{transform:none}
.fB .verdict{left:50%;top:110px;transform:translate(-50%,-10px);opacity:0;transition:all .4s;border-color:#7AA2FF;z-index:5}
.fB.penche .verdict{opacity:1;transform:translate(-50%,0)}
/* 3 · pas de montage */
.fC .fond{inset:0;filter:brightness(.3) blur(2px);overflow:hidden}
.fC .fond .vign{height:150px;bottom:auto}
.fC .flash{inset:0;background:#fff;opacity:0;z-index:20}
.fC.on .flash{animation:bi-flash .5s ease-out}
@keyframes bi-flash{0%{opacity:.95}100%{opacity:0}}
.fC .nomont{left:50%;top:260px;transform:translate(-50%,0) scale(.6);opacity:0;display:flex;flex-direction:column;align-items:center;gap:8px;transition:all .4s cubic-bezier(.3,1.6,.5,1)}
.fC.pdm .nomont{opacity:1;transform:translate(-50%,0)}
.fC.mt .nomont{opacity:0;transform:translate(-50%,-40px) scale(.7)}
.fC .nomont .ic{position:relative;display:flex;gap:6px;font-size:54px}
.fC .nomont .ic::after{content:"";position:absolute;left:-12%;right:-12%;top:48%;height:8px;border-radius:4px;background:#FF3B2F;box-shadow:0 0 12px #FF3B2F;transform:rotate(-18deg) scaleX(0);transition:transform .3s .35s}
.fC.pdm .nomont .ic::after{transform:rotate(-18deg) scaleX(1)}
.fC .nomont b{font-weight:400;font-size:38px;letter-spacing:.03em;white-space:nowrap}
.fC .mt-t{left:50%;top:20px;transform:translate(-50%,-10px);opacity:0;transition:all .35s;border-color:#FFC23D;font-size:13px;z-index:3}
.fC.mt .mt-t{opacity:1;transform:translate(-50%,0)}
.fC.ep .mt-t{opacity:0}
.fC .clip{left:16px;right:16px;top:62px;height:250px;border-radius:18px;overflow:hidden;background:radial-gradient(50% 70% at 28% 100%,rgba(255,46,154,.35),transparent 70%),radial-gradient(50% 70% at 72% 100%,rgba(122,162,255,.3),transparent 70%),linear-gradient(180deg,#2b1630,#120c09);border:2px solid #3a2c25;box-shadow:0 20px 40px -18px #000;opacity:0;transform:scale(.92);transition:opacity .35s,transform .45s}
.fC.mt .clip{opacity:1;transform:none}
.fC.ep .clip{opacity:0;transform:scale(1.15)}
.fC .plan{position:absolute;inset:0;transform-origin:0 0;transition:transform .5s cubic-bezier(.5,0,.2,1)}
.fC.k1 .plan{transform:translate(-238px,-70px) scale(1.6)}
.fC.k2 .plan{transform:translate(8px,-70px) scale(1.6)}
.fC.k3 .plan{transform:none}
.fC .spotc{position:absolute;bottom:4px;width:130px;height:24px;margin-left:-65px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,150,.45),transparent)}
.fC .pers{position:absolute;bottom:8px}
.fC.k1:not(.k2) .plan .pers.f .bd-fig,.fC.k2:not(.k3) .plan .pers.e .bd-fig{animation:bi-cause .35s ease-in-out infinite alternate}
@keyframes bi-cause{to{translate:0 -3px;rotate:1.5deg}}
.fC .bu{position:absolute;top:46px;max-width:170px;padding:6px 9px;border-radius:14px;background:#FFF4E6;color:#2a1a10;font-size:11.5px;font-weight:800;line-height:1.15;opacity:0;transform:scale(.4);transition:all .3s cubic-bezier(.3,1.6,.5,1);z-index:3}
.fC.k1 .bu.f,.fC.k2 .bu.e{opacity:1;transform:none}
.fC.k2 .bu.f,.fC.k3 .bu.e{opacity:0;transform:scale(.6)}
.fC .bu.f{right:12px;transform-origin:70% 100%}.fC .bu.e{left:12px;transform-origin:30% 100%}
.fC .bascule{position:absolute;left:50%;bottom:14px;transform:translate(-50%,10px);opacity:0;transition:all .35s;border-color:#7AA2FF;font-size:12px;z-index:2}
.fC.k3 .bascule{opacity:1;transform:translate(-50%,0)}
.fC .mtag{position:absolute;left:10px;top:10px;font-size:11.5px;background:#FFC23D;color:#2a1a10;border-color:#FFC23D;opacity:0;transform:scale(.6);transition:all .3s cubic-bezier(.3,1.7,.5,1);z-index:3}
.fC .mtag.vu{opacity:1;transform:none}
.fC .lec{position:absolute;right:10px;top:10px;font-size:11px;background:rgba(0,0,0,.55);border-color:transparent;z-index:3}
.fC .prog{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(255,255,255,.15);z-index:3}
.fC .prog i{position:absolute;left:0;top:0;bottom:0;width:0;background:#FFC23D}
.fC.mt .prog i{animation:bi-avance 2.8s linear forwards}
@keyframes bi-avance{to{width:100%}}
.fC .ligne{left:16px;right:16px;top:336px;opacity:0;transition:opacity .3s}
.fC.mt .ligne{opacity:1}.fC.ep .ligne{opacity:0}
.fC .ligne small{font-size:11.5px;font-weight:700;color:#CDB8A4}
.fC .barre-d{position:relative;height:22px;border-radius:6px;background:repeating-linear-gradient(90deg,#3a2c25 0 6px,#2d211c 6px 12px);margin-top:6px}
.fC .seg{position:absolute;top:-3px;height:28px;border-radius:5px;background:#FFC23D;opacity:.3;transition:all .35s}
.fC .seg.vu{opacity:1;box-shadow:0 0 16px #FFC23D}
.fC .ciseaux{position:absolute;top:-28px;font-size:20px;transition:left .45s cubic-bezier(.5,0,.2,1)}
.fC .tray{left:16px;right:16px;top:420px;height:110px;border-radius:18px;border:2px dashed rgba(255,194,61,.55);display:flex;align-items:center;gap:10px;padding:0 12px;opacity:0;transition:opacity .3s}
.fC.mt .tray{opacity:1}.fC.ep .tray{opacity:0}
.fC .tray b{font-size:13px;line-height:1.2;width:84px}
.fC .tray b small{display:block;font-size:11px;color:#CDB8A4;font-weight:600}
.fC .slot{position:relative;flex:1;height:72px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,196,140,.16);display:flex;align-items:center;justify-content:center;transform:translateY(-70px) scale(.5);opacity:0;transition:all .5s cubic-bezier(.3,1.5,.5,1)}
.fC .slot.vu{transform:none;opacity:1;background:linear-gradient(160deg,#2b1630,#3a1a12);border-color:#FFC23D;box-shadow:0 0 14px -2px #FFC23D}
.fC .slot i{position:absolute;left:6px;top:4px;font-style:normal;font-size:18px;color:#FFC23D}
.fC .ep{left:18px;right:18px;top:70px;height:540px;border-radius:24px;padding:16px;background:linear-gradient(180deg,#2b1630,#1a1012);border:2px solid #ff8a3d;box-shadow:0 0 0 2px rgba(255,46,154,.6),0 0 50px -6px rgba(255,46,154,.7);transform:scale(.4) rotate(-8deg);opacity:0;transition:all .5s cubic-bezier(.3,1.5,.5,1);text-align:center}
.fC.ep .ep{transform:none;opacity:1}
.fC.sheet .ep{filter:brightness(.5)}
.fC.envoi .ep{transform:scale(.88)}
.fC .ruban{position:absolute;left:50%;top:-13px;transform:translateX(-50%) rotate(-2deg);font-size:11.5px;background:#FFC23D!important;color:#2a1a10!important;border-color:#FFC23D!important}
.fC .ep h2{margin:6px 0 0;font-size:42px;line-height:1;font-weight:900;letter-spacing:.02em;background:linear-gradient(90deg,#fff 30%,#FFB24A 55%,#FF6A3D);-webkit-background-clip:text;background-clip:text;color:transparent}
.fC .tit{display:inline-flex;margin-top:8px;font-size:13px}
.fC .tit b{color:#FFB24A}
.fC .duo{position:relative;height:250px;margin-top:8px;border-radius:16px;overflow:hidden;background:radial-gradient(50% 70% at 28% 100%,rgba(255,46,154,.3),transparent 70%),radial-gradient(50% 70% at 72% 100%,rgba(122,162,255,.25),transparent 70%),#160c10}
.fC .duo .pers{bottom:6px}
.fC .duo .nu{position:absolute;top:10px;max-width:150px;padding:5px 9px;border-radius:14px;background:#FFF4E6;color:#2a1a10;font-size:12px;font-weight:800;line-height:1.15;opacity:0}
.fC .duo .nu.e{left:10px}.fC .duo .nu.f{right:10px}
.fC.ep .duo .nu.f{animation:bi-alterne 2.4s infinite}
.fC.ep .duo .nu.e{animation:bi-alterne 2.4s 1.2s infinite}
@keyframes bi-alterne{0%{opacity:0;transform:scale(.5)}8%,45%{opacity:1;transform:none}52%,100%{opacity:0;transform:scale(.9)}}
.fC .lec2{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);font-size:11px;background:rgba(0,0,0,.55)!important;border-color:transparent!important}
.fC .rxs{margin:10px auto 0;width:230px;padding:6px 10px;border-radius:14px;background:rgba(0,0,0,.35);font-size:12px;font-weight:800}
.fC .rxs div{display:flex;justify-content:space-around;margin-top:4px}
.fC .rxs span{background:rgba(255,255,255,.08);border-radius:999px;padding:1px 8px}
.fC .part{margin-top:14px;border-radius:999px;padding:11px;background:linear-gradient(90deg,#FF2E9A,#FF6A3D);font-weight:900;font-size:17px;line-height:1.1;box-shadow:0 8px 24px rgba(255,46,154,.45)}
.fC .part small{display:block;font-size:11.5px;font-weight:700}
.fC.tapP .part{transform:scale(.95)}
.fC .feuille{left:0;right:0;bottom:0;height:200px;border-radius:24px 24px 0 0;background:#211814;border-top:1px solid rgba(255,196,140,.16);padding:16px;transform:translateY(110%);transition:transform .45s cubic-bezier(.3,1.1,.4,1);z-index:6}
.fC.sheet .feuille{transform:none}
.fC.envoi .feuille{transform:translateY(110%)}
.fC .feuille h4{margin:0 0 4px;font-size:15px}.fC .feuille p{margin:0 0 12px;font-size:12px;color:#CDB8A4}
.fC .apps{display:flex;justify-content:space-between}
.fC .apps span{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:#CDB8A4}
.fC .apps b{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:22px}
.fC.tapW .apps .wa b{transform:scale(.9);box-shadow:0 0 0 3px #fff}
.fC .reseaux{left:0;right:0;top:14px;display:flex;justify-content:center;gap:16px;opacity:0;transform:translateY(-20px);transition:all .4s cubic-bezier(.3,1.5,.5,1);z-index:8}
.fC.envoi .reseaux{opacity:1;transform:none}
.fC .reseaux b{width:42px;height:42px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 6px 16px rgba(0,0,0,.5)}
.fC .vol{left:195px;top:330px;width:64px;height:44px;border-radius:9px;background:linear-gradient(160deg,#2b1630,#3a1a12);border:2px solid #FFC23D;display:none;z-index:9}
.fC.envoi .vol{display:block;animation:bi-vole .7s cubic-bezier(.5,0,.3,1) both}
@keyframes bi-vole{0%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(calc(-50% + var(--tx)),calc(-50% + var(--ty))) scale(.35)}}
.fC .votes{left:50%;bottom:22px;transform:translate(-50%,24px) scale(.8);opacity:0;transition:all .4s cubic-bezier(.3,1.6,.5,1);z-index:9;font-size:16px!important;padding:9px 18px!important;background:#FF2E9A!important;border-color:#FF2E9A!important;box-shadow:0 10px 26px rgba(255,46,154,.5)}
.fC.vt .votes{opacity:1;transform:translate(-50%,0)}
.fC .votes b{font-size:20px;font-variant-numeric:tabular-nums}
.fC .plus{z-index:9;top:64px;font-size:14px;font-weight:900;padding:2px 8px;border-radius:999px;color:#fff;opacity:0}
.fC.vt .plus{animation:bi-plus 1.4s ease-in infinite}
@keyframes bi-plus{0%{opacity:0;transform:translateY(0) scale(.6)}20%{opacity:1;transform:translateY(20px)}100%{opacity:0;transform:translateY(560px)}}
/* 4 · le baromètre */
.fD .titre{left:16px;top:6px;font-size:22px;font-weight:900;letter-spacing:-.02em;opacity:0;transition:opacity .3s}
.fD.page .titre{opacity:1}
.fD .baro{left:12px;right:12px;top:44px;height:470px;border-radius:22px;background:#160e0c;border:1px solid rgba(255,196,140,.16);overflow:hidden;opacity:0;transform:translateY(16px);transition:all .45s cubic-bezier(.3,1.3,.5,1)}
.fD.page .baro{opacity:1;transform:none}
.fD .baro>*{position:absolute}
.fD .froid,.fD .chaud{inset:0;transition:opacity 1.2s}
.fD .froid{background:radial-gradient(70% 60% at 50% 58%,rgba(122,162,255,.25),transparent 72%)}
.fD .chaud{opacity:0;background:radial-gradient(70% 60% at 50% 58%,rgba(255,90,40,.45),rgba(255,46,90,.2) 50%,transparent 76%);animation:bi-respire 1.4s ease-in-out infinite alternate}
@keyframes bi-respire{to{transform:scale(1.06)}}
.fD.e2 .chaud{opacity:.35}.fD.chaud2 .chaud{opacity:.75}.fD.chaud3 .chaud{opacity:1}
.fD.chaud2 .froid{opacity:0}
.fD .bt{left:14px;top:10px;font-size:14px;font-weight:900;z-index:5}
.fD .bt small{display:block;font-size:11.5px;font-weight:600;color:#CDB8A4}
.fD .temp{right:12px;top:12px;font-size:11.5px;opacity:0;transform:scale(.6);transition:all .35s cubic-bezier(.3,1.7,.5,1);z-index:5}
.fD .temp.vu{opacity:1;transform:none}
.fD .temp.t2{border-color:#FF6A3D;background:rgba(255,106,61,.2)}.fD .temp.t3{border-color:#FF2E5A;background:#FF2E5A}
.fD .dot{border-radius:50%;opacity:.5;background:radial-gradient(circle at 50% 36%,rgba(255,244,230,.5) 0 24%,transparent 25%),radial-gradient(ellipse at 50% 100%,rgba(255,244,230,.4) 0 44%,transparent 45%),var(--c);transition:opacity .6s,transform .6s;animation:bi-derive var(--d) ease-in-out infinite alternate}
@keyframes bi-derive{to{translate:var(--x2) var(--y2)}}
.fD .dot.rxd::after{content:attr(data-r);position:absolute;left:50%;top:-16px;transform:translateX(-50%);font-size:13px;animation:bi-clin 2.2s ease-in-out infinite;animation-delay:inherit}
@keyframes bi-clin{0%,60%,100%{opacity:0}70%,90%{opacity:1}}
.fD.bande .dot{opacity:0;transform:scale(.3)}
.fD .beam{left:183px;top:270px;width:10px;height:4px;margin-top:-2px;transform-origin:0 50%;border-radius:4px;--bc:#7AA2FF;background:linear-gradient(90deg,rgba(255,46,154,.9),var(--bc));opacity:0;transition:width 1.1s cubic-bezier(.5,0,.2,1),transform 1.1s cubic-bezier(.5,0,.2,1),opacity .5s,height .6s,box-shadow .6s;z-index:2}
.fD .beam.on{opacity:.14}
/* (le propriétaire, le 5 décembre : au début, ce ne sont que des présomptions ; les quatre traits n'apparaissent qu'une fois la bande formée) */
.fD:not(.bande) .beam.on,.fD:not(.bande) .beam.c1,.fD:not(.bande) .beam.c2,.fD:not(.bande) .beam.c3{opacity:0}
.fD .beam.c1{--bc:#FFB24A;opacity:.85;height:5px;box-shadow:0 0 10px #FFB24A}
.fD .beam.c2{--bc:#FF6A3D;opacity:.95;height:6px;box-shadow:0 0 14px #FF6A3D}
.fD .beam.c3{--bc:#FF2E5A;opacity:1;height:8px;box-shadow:0 0 22px #FF2E5A}
.fD .beam i{position:absolute;top:50%;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:#fff;box-shadow:0 0 8px #fff,0 0 18px var(--bc);opacity:0;animation:bi-etincelle 1.1s linear infinite}
.fD .beam.c1 i,.fD .beam.c2 i,.fD .beam.c3 i{opacity:1}
.fD .beam.c3 i{animation-duration:.6s}
.fD .beam i:nth-child(2){animation-delay:-.55s}
@keyframes bi-etincelle{from{left:100%}to{left:0}}
.fD .evt{left:50%;top:58px;transform:translate(-50%,8px) scale(.8);opacity:0;transition:all .35s cubic-bezier(.3,1.6,.5,1);font-size:12.5px;border-color:#FFC23D;background:#2a1d18;z-index:6}
.fD .evt.vu{opacity:1;transform:translate(-50%,0)}
.fD .jet{left:183px;top:74px;font-size:18px;font-style:normal;display:none;z-index:6}
.fD .jet.vu{display:block;animation:bi-jet .8s cubic-bezier(.5,0,.3,1) both}
@keyframes bi-jet{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}15%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--tx)),calc(-50% + var(--ty))) scale(1.3)}}
.fD .moi4{left:183px;top:270px;transform:translate(-50%,-50%);z-index:4}
.fD .moi4 .bd-rond{border:4px solid #FF2E9A;box-shadow:0 0 0 7px rgba(255,46,154,.16),0 0 34px -4px rgba(255,46,154,.9)}
.fD.chaud3 .moi4 .bd-rond{animation:bi-bat .8s ease-in-out infinite;box-shadow:0 0 0 10px rgba(255,46,90,.25),0 0 50px 0 rgba(255,46,90,.95)}
.bi-loin{position:absolute;transform:translate(-50%,-50%);scale:.3;opacity:.55;filter:blur(1.8px) saturate(.6);transition:opacity .9s,filter .9s,scale .9s;z-index:2}
.bi-loin .bd-rond{border:4px solid rgba(122,162,255,.55);animation:bi-palpite var(--du) ease-in-out var(--dl) infinite}
@keyframes bi-palpite{0%,18%{scale:1}46%{scale:var(--amp)}74%,100%{scale:1}}
.fD.chaud3 .bi-loin{opacity:.32;scale:.26;filter:blur(2.6px) saturate(.4)}
.fD.bande .bi-loin{opacity:0;scale:.15}
.fD .ami{transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;scale:.34;opacity:.6;filter:blur(1.6px) saturate(.65);transition:left 1.1s cubic-bezier(.5,0,.2,1),top 1.1s cubic-bezier(.5,0,.2,1),scale 1s cubic-bezier(.4,1.5,.5,1),opacity .8s,filter .8s;transition-delay:0s,0s,var(--dec),var(--dec),var(--dec);z-index:3}
.fD .ami:not(.c1):not(.c2):not(.c3) .bd-rond{animation:bi-palpite var(--du) ease-in-out var(--dl) infinite;--amp:1.45}
.fD .ami.c1{scale:.62;opacity:.92;filter:blur(.3px)}
.fD .ami.c2{scale:.82;opacity:1;filter:none}
.fD .ami.c3{scale:1;opacity:1;filter:none}
.fD .ami.hesite.c1:not(.c2){animation:bi-hesite 2.2s ease-in-out .7s}
@keyframes bi-hesite{0%{scale:.62}35%{scale:.4}70%{scale:.66}100%{scale:.62}}
.fD .ami small{opacity:0;transition:opacity .6s}
.fD .ami.c1 small,.fD .ami.c2 small,.fD .ami.c3 small{opacity:1}
.fD .ami .bd-rond{border:4px solid #7AA2FF;box-shadow:0 0 12px -4px rgba(122,162,255,.8);transition:border-color .8s,box-shadow .8s}
.fD .ami.c1 .bd-rond{border-color:#FFB24A;box-shadow:0 0 22px -2px rgba(255,178,74,.85);animation:bi-sursaute .5s cubic-bezier(.3,1.8,.5,1)}
.fD .ami.c2 .bd-rond{border-color:#FF6A3D;box-shadow:0 0 30px 0 rgba(255,106,61,.9)}
.fD .ami.c3 .bd-rond{border-color:#FF2E5A;box-shadow:0 0 40px 4px rgba(255,46,90,.95);animation:bi-bat 1s ease-in-out infinite}
@keyframes bi-sursaute{0%{scale:1}40%{scale:1.3}100%{scale:1}}
@keyframes bi-bat{50%{scale:1.08}}
.fD .ami small{font-size:11px;font-weight:800;text-shadow:0 1px 6px #000}
.fD .boum{position:absolute;left:50%;top:27px;width:54px;height:54px;margin:-27px;border-radius:50%;border:3px solid #FFB24A;opacity:0}
.fD .ami.c1 .boum{animation:bi-boum .8s ease-out}
@keyframes bi-boum{0%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:scale(2.2)}}
.fD .flammes span{position:absolute;bottom:40px;font-size:15px;opacity:0}
.fD .ami.c3 .flammes span{animation:bi-flamme 1.1s ease-out infinite}
@keyframes bi-flamme{0%{opacity:0;transform:translateY(8px) scale(.6)}25%{opacity:1}100%{opacity:0;transform:translateY(-34px) scale(1.1)}}
.fD .anneau{left:183px;top:270px;width:260px;height:260px;margin:-130px;border-radius:50%;border:3px solid transparent;transition:all .8s;z-index:1}
.fD.bande .anneau{border-color:rgba(255,46,90,.8);box-shadow:0 0 40px -6px rgba(255,46,90,.9),inset 0 0 40px -10px rgba(255,46,90,.6)}
.fD .onde{left:183px;top:270px;width:40px;height:40px;margin:-20px;border-radius:50%;border:5px solid #FF2E5A;opacity:0;z-index:5}
.fD.bande .onde{animation:bi-onde 1s ease-out forwards}
@keyframes bi-onde{0%{opacity:1;transform:scale(.5)}100%{opacity:0;transform:scale(9)}}
.fD .confe{left:183px;top:270px;width:7px;height:12px;border-radius:2px;z-index:6;animation:bi-confe 1.6s cubic-bezier(.2,.6,.4,1) forwards}
@keyframes bi-confe{0%{opacity:1;transform:translate(-50%,-50%) rotate(0)}100%{opacity:0;transform:translate(calc(-50% + var(--px)),calc(-50% + var(--py))) rotate(var(--tour))}}
.fD .groupe{left:12px;right:12px;top:524px;height:78px;border-radius:20px;display:flex;align-items:center;gap:10px;padding:0 12px;background:linear-gradient(90deg,rgba(255,46,90,.25),rgba(255,46,154,.12));border:2px solid #FF2E5A;opacity:0;transform:translateY(20px) scale(.95);transition:all .5s cubic-bezier(.3,1.5,.5,1)}
.fD.bandeok .groupe{opacity:1;transform:none}
.fD .groupe .tetes .bd-rond{margin-left:-9px}
.fD .groupe b{display:block;font-size:14px}.fD .groupe small{font-size:11.5px;color:#CDB8A4}
.fD .groupe .neuf{margin-left:auto;font-size:11px;background:#FF2E5A;border-color:#FF2E5A}
/* 5 · la bande */
.fE .push{left:12px;right:12px;top:8px;display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:22px;background:rgba(38,27,22,.95);border:1px solid rgba(255,196,140,.16);box-shadow:0 22px 44px -16px #000,0 0 30px -10px rgba(255,46,154,.6);transform:translateY(-150px);transition:transform .5s cubic-bezier(.3,1.4,.5,1);z-index:6}
.fE.push .push{transform:none}
.fE.chat .push{transform:translateY(-150px)}
.fE .push small{display:block;font-size:11px;color:#CDB8A4}.fE .push small b{color:#FFF4E6}
.fE .push b.t5{display:block;font-size:15px;line-height:1.15}
.fE .push span.x{font-size:12.5px;font-weight:600}
.fE .chat5{inset:0;background:#120c09;padding:12px;transform:translateY(100%);transition:transform .45s cubic-bezier(.3,1.1,.4,1);z-index:5}
.fE.chat .chat5{transform:none}
.fE .chat5 header{display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;padding-bottom:10px;border-bottom:1px solid rgba(255,196,140,.16)}
.fE .chat5 header small{display:block;font-size:11px;color:#CDB8A4;font-weight:600}
.fE .piece{position:absolute;left:10px;right:10px;top:66px;height:268px;border-radius:22px;overflow:hidden;background:radial-gradient(70% 45% at 50% 100%,rgba(255,170,90,.28),transparent 70%),radial-gradient(40% 30% at 86% 14%,rgba(255,214,150,.25),transparent 70%),linear-gradient(180deg,#3a2430,#24161a 62%,#1a1012);border:1px solid rgba(255,196,140,.16)}
.fE .vitre{position:absolute;left:18px;top:20px;width:92px;height:72px;border-radius:6px;border:4px solid #5a3a2a;background:radial-gradient(circle at 74% 30%,#fff6d8 0 7px,transparent 8px),linear-gradient(180deg,#1b2a4a,#3a2a5a)}
.fE .vitre::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:4px;margin-left:-2px;background:#5a3a2a}
.fE .tapis{position:absolute;left:8%;right:8%;bottom:10px;height:46px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,46,154,.28),transparent)}
.fE .assis{position:absolute;bottom:22px;transform-origin:50% 100%}
.fE .assis small{position:absolute;left:50%;bottom:-18px;transform:translateX(-50%);font-size:10.5px;font-weight:800;color:#CDB8A4;white-space:nowrap}
.fE .vbulle{position:absolute;right:8px;top:8px;scale:.64;transform-origin:100% 0;width:176px;height:240px;border-radius:18px;overflow:hidden;border:3px solid #fff;box-shadow:0 18px 40px -12px #000;background:#000;transform:translateY(90px) scale(.3);transform-origin:75% 100%;opacity:0;transition:all .45s cubic-bezier(.3,1.5,.5,1);z-index:5}
.fE.c1 .vbulle{transform:none;opacity:1}
.fE .vbulle .decor{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}
.fE .vbulle .fvid{position:absolute;left:50%;bottom:-36px;translate:-50% 0;transform-origin:50% 100%;animation:bi-cause .32s ease-in-out infinite alternate}
.fE .vbulle .tag{position:absolute;left:8px;top:8px;font-size:10.5px;padding:3px 8px;background:rgba(0,0,0,.6);border-color:transparent}
.fE .vbulle .ond{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);display:flex;gap:3px;height:18px;align-items:center}
.fE .vbulle .ond i{width:3px;height:30%;border-radius:2px;background:#fff;animation:bi-ond .7s ease-in-out infinite}
.fE .vbulle .ond i:nth-child(2n){animation-delay:-.25s}.fE .vbulle .ond i:nth-child(3n){animation-delay:-.45s}
@keyframes bi-ond{50%{height:100%}}
.fE .vbulle .sous{position:absolute;left:6px;right:6px;bottom:8px;text-align:center;font-size:14px;font-weight:900;line-height:1.15;text-shadow:0 2px 8px #000}
.fE .vbulle .sous small{font-size:10.5px;font-weight:700}
.fE .geste{position:absolute;left:300px;top:200px;font-size:32px;z-index:7;animation:bi-geste .9s cubic-bezier(.4,.1,.3,1) both}
.fE .geste.g2{animation-delay:.15s}.fE .geste.g3{animation-delay:.3s}
@keyframes bi-geste{0%{opacity:0;transform:translate(0,0) scale(.5)}15%{opacity:1}100%{opacity:0;transform:translate(-90px,-210px) scale(1.4) rotate(-15deg)}}
.fE .dit5{position:absolute;right:14px;bottom:calc(100% + 4px);white-space:nowrap;padding:5px 10px;border-radius:14px 14px 4px 14px;background:#FFF4E6;color:#2a1a10;font-size:12.5px;font-weight:800;opacity:0;transform:scale(.3);transform-origin:100% 100%;transition:all .3s cubic-bezier(.3,1.7,.5,1);z-index:6}
.fE .dit5.vu{opacity:1;transform:none}
.fE .meme{position:absolute;left:10px;top:8px;scale:.72;transform-origin:0 0;width:134px;border-radius:12px;overflow:hidden;background:#000;border:3px solid #fff;box-shadow:0 14px 30px -10px #000;transform:scale(.3) rotate(-12deg);transform-origin:20% 100%;opacity:0;transition:all .45s cubic-bezier(.3,1.6,.5,1);z-index:5}
.fE.c3 .meme{transform:rotate(-4deg);opacity:1}
.fE .meme .img{position:relative;height:128px;display:flex;align-items:center;justify-content:center;background:radial-gradient(60% 60% at 50% 45%,#ffb24a,#6b2f0b)}
.fE .meme b{position:absolute;left:0;right:0;text-align:center;font-weight:400;font-size:21px;line-height:1;color:#fff;text-shadow:2px 2px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;z-index:2}
.fE .meme b.h{top:5px}.fE .meme b.b{bottom:5px}
.fE .fil5{position:absolute;left:12px;right:12px;top:342px;height:206px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;overflow:hidden;font-size:12px;line-height:1.25;-webkit-mask-image:linear-gradient(180deg,transparent,#000 22px);mask-image:linear-gradient(180deg,transparent,#000 22px)}
.fE .ligne5{display:flex;align-items:center;gap:8px;flex:none}
.fE .ligne5>span{padding:4px 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:4px 14px 14px 14px;background:#1f1714;border:1px solid rgba(255,196,140,.12);color:#FFF4E6;font-weight:600}
.fE .ligne5 b{font-weight:800}.fE .ligne5 small{font-size:10px;color:#8c7766;font-weight:600}
.fE .ligne5.neuve{display:none}
.fE .ligne5.neuve.vu{display:flex;animation:bi-ligne .35s cubic-bezier(.3,1.4,.5,1)}
.fE .ligne5.neuve>span{border-color:rgba(255,46,154,.45)}
@keyframes bi-ligne{from{opacity:0;transform:translateY(12px)}}
.fE .depuis5{flex:none;display:flex;align-items:center;gap:8px;font-size:10.5px;font-weight:800;color:#FF2E9A;text-transform:uppercase;letter-spacing:.04em}
.fE .depuis5::before,.fE .depuis5::after{content:"";flex:1;height:1px;background:rgba(255,46,154,.5)}
.fE .outils{position:absolute;left:12px;right:12px;top:560px;display:flex;gap:6px}
.fE .outils span{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:14px;background:#1f1714;border:1px solid rgba(255,196,140,.16);font-size:10.5px;font-weight:800;color:#CDB8A4;transition:all .25s}
.fE .outils b{font-size:20px}
.fE .outils span.vu{border-color:#FF2E9A;color:#FFF4E6;background:rgba(255,46,154,.2);transform:translateY(-3px)}
.fE .ecris5{position:absolute;left:12px;right:12px;top:638px;height:40px;border-radius:999px;background:#1a1310;border:1px solid rgba(255,196,140,.16);font-size:12.5px;color:#8c7766;display:flex;align-items:center;padding:0 14px}
.fE .gen{inset:0;z-index:7;display:none;background:#120c09}
.fE.gen .gen{display:block}
.fE .pan{position:absolute;inset:0;display:none;align-items:flex-end;justify-content:center;background:var(--bgp);overflow:hidden}
.fE .pan.vu{display:flex;animation:bi-panin .45s cubic-bezier(.3,1.3,.5,1)}
@keyframes bi-panin{from{transform:scale(1.18)}to{transform:none}}
.fE .pan::before{content:"";position:absolute;inset:0;background:repeating-conic-gradient(from 0deg at 50% 70%,rgba(255,255,255,.07) 0 6deg,transparent 6deg 18deg)}
.fE .pan .gfig{position:absolute;bottom:72px;left:50%;translate:-50% 0;animation:bi-surgit .45s cubic-bezier(.3,1.7,.5,1) both}
@keyframes bi-surgit{from{transform:translateY(60px) scale(.7)}to{transform:none}}
.fE .pan .nom{position:absolute;left:0;right:0;bottom:22px;text-align:center;font-size:58px;line-height:1;letter-spacing:.04em;color:#fff;text-shadow:3px 4px 0 #1b0a17;transform:rotate(-4deg);animation:bi-nomin .4s cubic-bezier(.3,1.8,.5,1) .12s both}
@keyframes bi-nomin{from{transform:rotate(-4deg) scale(2);opacity:0}to{transform:rotate(-4deg);opacity:1}}
.fE .pan .sous{position:absolute;left:50%;top:22px;transform:translateX(-50%) rotate(2deg);font-size:13px;background:#1b0a17!important}
.fE .titreB{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:radial-gradient(60% 50% at 50% 45%,rgba(255,194,61,.45),transparent 70%),linear-gradient(160deg,#FF2E9A,#FF6A3D)}
.fE .titreB.vu{display:flex;animation:bi-panin .5s cubic-bezier(.3,1.3,.5,1)}
.fE .titreB b{font-weight:400;font-size:76px;line-height:.9;letter-spacing:.05em;color:#fff;text-shadow:4px 5px 0 #1b0a17;transform:rotate(-4deg)}
.fE .rang{display:flex;gap:4px}
.fE .rang>span{display:inline-block;animation:bi-saut2 .8s ease-in-out infinite}
.fE .rang .bd-rond{border:3px solid #fff}
@keyframes bi-saut2{50%{translate:0 -10px}}
/* 6 · au café */
.fF .decor,.fF .comptoir{background-position:center bottom;background-size:auto 710px;background-repeat:no-repeat}
.fF .decor{inset:0;transition:filter .5s}
.fF .chaleur{inset:0;background:radial-gradient(70% 40% at 50% 40%,rgba(255,190,110,.16),transparent 70%),linear-gradient(180deg,rgba(18,12,9,.25),transparent 30%)}
.fF .comptoir{left:0;right:0;top:450px;bottom:0;z-index:3;box-shadow:0 -10px 14px -10px rgba(0,0,0,.7);transition:filter .5s}
.fF.fin .decor,.fF.fin .comptoir,.fF.fin .attable,.fF.fin .objets{filter:brightness(.42)}
.fF .vrai{left:50%;top:22px;transform:translateX(-50%);border-color:#F5A23A;z-index:6;background:rgba(31,23,20,.85)}
.fF .attable{bottom:197px;transform-origin:50% 100%;z-index:2;transition:filter .5s}
.fF .bouge{display:block;transform-origin:50% 100%;animation:var(--an) var(--du) ease-in-out var(--dl) infinite}
@keyframes bi-rit{0%,100%{translate:0 0;rotate:0deg}30%{translate:0 -8px;rotate:-3deg}60%{translate:0 -2px;rotate:2deg}}
@keyframes bi-penche{0%,100%{rotate:0deg}50%{rotate:-6deg}}
@keyframes bi-penche2{0%,100%{rotate:0deg}50%{rotate:5deg}}
@keyframes bi-hoche{0%,100%{rotate:0deg}25%{rotate:4deg}75%{rotate:-4deg}}
.fF .dit{position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%) scale(.3);transform-origin:50% 100%;opacity:0;white-space:nowrap;padding:5px 10px;border-radius:14px 14px 14px 4px;background:#FFF4E6;color:#2a1a10;font-size:12.5px;font-weight:800;transition:all .3s cubic-bezier(.3,1.7,.5,1);z-index:6}
.fF .dit.vu{opacity:1;transform:translateX(-50%) scale(1)}
.fF .dit.g{left:0;transform:scale(.3);transform-origin:0 100%}.fF .dit.g.vu{transform:none}
.fF .dit.d{left:auto;right:0;transform:scale(.3);transform-origin:100% 100%;border-radius:14px 14px 4px 14px}.fF .dit.d.vu{transform:none}
.fF .objets{left:0;top:436px;width:390px;height:110px;z-index:4;transition:filter .5s}
.fF .vapeur path{fill:none;stroke:rgba(255,255,255,.55);stroke-width:2.2;stroke-linecap:round;opacity:0;animation:bi-vapeur 2.4s ease-out infinite}
@keyframes bi-vapeur{0%{opacity:0;transform:translateY(6px)}30%{opacity:.8}100%{opacity:0;transform:translateY(-16px)}}
.fF .flashF{inset:0;background:#fff;opacity:0;z-index:8}
.fF.selfie .flashF{animation:bi-flash .5s ease-out}
.fF .fini{left:0;right:0;bottom:44px;text-align:center;opacity:0;transform:translateY(20px);transition:all .5s cubic-bezier(.3,1.3,.5,1);z-index:9}
.fF.fin .fini{opacity:1;transform:none}
.fF .fini .logo{font-size:44px;text-shadow:0 4px 18px rgba(0,0,0,.7)}
.fF .cta{display:inline-block;margin-top:8px;background:#FF2E9A;border-radius:999px;padding:13px 26px;font-weight:900;font-size:18px;box-shadow:0 10px 28px rgba(255,46,154,.5);animation:bi-pouls 1s ease-in-out infinite}
.fF.tapC .cta{transform:scale(.94)}
`;
