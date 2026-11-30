"use client";

/**
 * 👋 LA BIENVENUE EN DÉMO (l'audit UX, lot 2 ; `lib/direct/bienvenue-demo.ts`, `docs/audit-ux.md` section 15 ; la maquette
 * validée le 29 novembre 2026 : https://claude.ai/artifact/R67u7nGnvyLxxAi42EuXmB).
 *
 * Le propriétaire : « cette petite présentation doit être entièrement tournée vers une démo de l'application », muette,
 * avec sa figurine dans son fauteuil et celles de ses amis. Elle se joue toute seule (environ 37 s), un doigt montre chaque
 * toucher, une phrase de Pablito par étape : le fil (deux vidéos passent, la troisième, « Entrer »), la vidéo à huit, les
 * figurines entre elles, la fiche d'une figurine, l'envoi d'un moment sur WhatsApp — puis « À toi ! ». « Créer ma figurine »,
 * « J'ai déjà une figurine » et « Passer » sont là dès la première seconde.
 *
 * Tout ce qui s'y dit est écrit d'avance. La vidéo est une vraie vidéo YouTube, lue sans le son. Si la démo ne peut pas se
 * jouer (pas assez de figurines prêtes, pas de vidéo, le serveur muet), l'ancienne bienvenue la remplace (`secours`).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DEMO_BIENVENUE, ETAPES_DEMO, FIN_DEMO_MS, PHRASES_DEMO as P, minuteDemo, type DemoBienvenue, type FigurineDemo } from "@/lib/direct/bienvenue-demo";
import { themeDe } from "@/lib/direct/decouvrir";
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

type Reaction = { e?: ExpressionVisage; emo?: string };
type Vol = { k: number; e: string; de: string; a: string };
type Etat = {
  etape: number;
  phrase: string;
  fil: boolean;
  glisse: number;
  salon: boolean;
  chrono: number;
  reactions: Record<string, Reaction>;
  dits: Record<string, string>;
  tourne: Record<string, "g" | "d">;
  vise: string | null;
  fiche: boolean;
  gesteTape: boolean;
  vedette: boolean;
  pastille: boolean;
  envoi: boolean;
  waTape: boolean;
  message: boolean;
  reponse: boolean;
  fin: boolean;
  doigt: string | null;
  /** chaque toucher du doigt (son onde), et ce qu'il touchait */
  tape: number;
  tapeSur: string | null;
  vols: Vol[];
};
const DEPART: Etat = {
  etape: 0,
  phrase: P.fauteuil,
  fil: false,
  glisse: 0,
  salon: false,
  chrono: 0,
  reactions: {},
  dits: {},
  tourne: {},
  vise: null,
  fiche: false,
  gesteTape: false,
  vedette: false,
  pastille: false,
  envoi: false,
  waTape: false,
  message: false,
  reponse: false,
  fin: false,
  doigt: null,
  tape: 0,
  tapeSur: null,
  vols: [],
};

/** Le minutage de la démo (en ms), sur les figurines reçues : `moi` (Pablito), et ses amis a, b, c, d (les suivants). */
function plan(figs: FigurineDemo[]): [number, (e: Etat) => Partial<Etat>][] {
  const moi = figs.find((f) => f.moi) ?? figs[0];
  const amis = figs.filter((f) => f !== moi);
  const [a, b, c, d] = [amis[0], amis[1] ?? amis[0], amis[2] ?? amis[0], amis[3] ?? amis[1] ?? amis[0]];
  const exprs: ExpressionVisage[] = ["rire", "surprise", "rire", "rire", "surprise", "rire", "rire", "rire"];
  const emos = ["🤣", "😱", "😂", "😆", "😮", "😂", "🤣", "😂"];
  let vol = 0;
  const voler = (e: string, de: string, aa: string) => (s: Etat): Partial<Etat> => ({ vols: [...s.vols.slice(-3), { k: ++vol, e, de, a: aa }] });
  const reac = (x: Record<string, Reaction>) => (s: Etat): Partial<Etat> => ({ reactions: { ...s.reactions, ...x } });
  const sans = (cle: string) => (s: Etat): Partial<Etat> => ({ dits: Object.fromEntries(Object.entries(s.dits).filter(([k]) => k !== cle)) });
  const taper = (s: Etat): Partial<Etat> => ({ tape: s.tape + 1, tapeSur: s.doigt });
  return [
    // (le fil : deux vidéos passent, la troisième, « Entrer »)
    [2600, () => ({ etape: 1, phrase: P.fil, fil: true })],
    [3500, () => ({ doigt: "glisse", glisse: 1 })],
    [4700, () => ({ glisse: 2 })],
    [6000, () => ({ doigt: "entrer" })],
    [6800, taper],
    // (le salon : la vidéo, à huit ; au moment drôle, tout le gradin réagit)
    [7300, () => ({ etape: 2, phrase: P.video, fil: false, salon: true, doigt: null })],
    ...[1, 2, 3, 4].map((k): [number, (e: Etat) => Partial<Etat>] => [7300 + k * 1100, () => ({ chrono: k })]),
    [11700, () => ({ reactions: Object.fromEntries(figs.map((f, k) => [f.id, { e: exprs[k % exprs.length], emo: emos[k % emos.length] }])) })],
    [12100, (s) => ({ dits: { ...s.dits, [a.id]: P.mots[0] } })],
    [12600, (s) => ({ dits: { ...s.dits, [b.id]: P.mots[1] } })],
    [13900, () => ({ reactions: {}, dits: {} })],
    // (entre figurines)
    [14300, () => ({ etape: 3, phrase: P.entre, tourne: { [a.id]: "d" } })],
    [14800, voler("👏", a.id, b.id)],
    [16000, (s) => ({ tourne: { ...s.tourne, [b.id]: "g" }, dits: { ...s.dits, [b.id]: P.mots[2] }, reactions: { ...s.reactions, [b.id]: { e: "rire" } } })],
    [17300, (s) => ({ tourne: {}, ...voler("❤️", c.id, d.id)(s) })],
    [18600, (s) => ({ dits: { ...s.dits, [d.id]: P.mots[3] }, ...reac({ [d.id]: { e: "rire", emo: "😆" } })(s) })],
    [19700, () => ({ dits: {}, reactions: {}, tourne: {} })],
    // (toucher une figurine : sa fiche, un coucou)
    [20300, () => ({ etape: 4, phrase: P.fiche })],
    [20700, () => ({ doigt: `siege-${a.id}` })],
    [21600, (s) => ({ ...taper(s), vise: a.id })],
    [22000, () => ({ fiche: true })],
    [24100, () => ({ doigt: "geste" })],
    [24900, (s) => ({ ...taper(s), gesteTape: true })],
    [25500, () => ({ fiche: false, gesteTape: false, doigt: null })],
    [25800, voler("👋", moi.id, a.id)],
    [26700, (s) => ({ reactions: { ...s.reactions, [a.id]: { e: "sourire", emo: "👋" } }, dits: { ...s.dits, [a.id]: P.mots[4] }, tourne: { [a.id]: "g" } })],
    [27900, (s) => ({ reactions: {}, tourne: {}, vise: null, ...sans(a.id)(s) })],
    // (envoyer à un ami)
    [28300, () => ({ etape: 5, phrase: P.envoi, vedette: true })],
    [30700, () => ({ vedette: false, pastille: true })],
    [31200, () => ({ doigt: "pastille" })],
    [32000, taper],
    [32300, () => ({ pastille: false, envoi: true, doigt: null })],
    [33200, () => ({ doigt: "wa" })],
    [33900, (s) => ({ ...taper(s), waTape: true })],
    [34300, () => ({ envoi: false, waTape: false, doigt: null, message: true })],
    [35600, () => ({ reponse: true })],
    [FIN_DEMO_MS, () => ({ etape: 6, phrase: P.fin, message: false, fin: true })],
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
  const [volsXY, setVolsXY] = useState<Record<number, { de: { x: number; y: number }; a: { x: number; y: number }; parti: boolean }>>({});
  const figs = demo?.figurines ?? [];
  const moi = figs.find((f) => f.moi) ?? figs[0];
  const amis = figs.filter((f) => f !== moi);
  const a = amis[0];

  const jouer = useCallback(
    (depuis: number) => {
      minuteurs.current.forEach((t) => window.clearTimeout(t));
      minuteurs.current = [];
      let e = { ...DEPART };
      const p = plan(figs);
      for (const [t, f] of p) if (t < depuis) e = { ...e, ...f(e) };
      setS({ ...e, vols: [] });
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

  // (le doigt : posé sur ce qu'il montre ; « glisse » : du bas vers le haut du fil)
  const centre = (el: HTMLElement | null | undefined) => {
    const sc = scene.current;
    if (!el || !sc) return null;
    const r = el.getBoundingClientRect();
    const c = sc.getBoundingClientRect();
    return { x: r.left - c.left + r.width / 2, y: r.top - c.top + r.height / 2 };
  };
  useLayoutEffect(() => {
    const sc = scene.current;
    if (!s.doigt || !sc) return void setDoigtXY(null);
    if (s.doigt === "glisse") {
      setDoigtXY({ x: sc.clientWidth * 0.62, y: sc.clientHeight * 0.7 });
      const t = window.setTimeout(() => setDoigtXY({ x: sc.clientWidth * 0.62, y: sc.clientHeight * 0.28 }), 60);
      return () => window.clearTimeout(t);
    }
    // (la cible vient peut-être d'apparaître : un tour plus tard)
    const t = window.setTimeout(() => setDoigtXY(centre(cibles.current[s.doigt ?? ""])), 30);
    return () => window.clearTimeout(t);
  }, [s.doigt, s.glisse]);
  // (un geste qui s'envole d'un fauteuil à l'autre)
  // (`s.vols` ne change qu'à un nouveau geste : il part de son fauteuil, et s'envole un instant plus tard)
  useLayoutEffect(() => {
    const v = s.vols[s.vols.length - 1];
    if (!v) return;
    const de = centre(cibles.current[`siege-${v.de}`]);
    const aa = centre(cibles.current[`siege-${v.a}`]);
    if (!de || !aa) return;
    setVolsXY((x) => ({ ...x, [v.k]: { de, a: aa, parti: false } }));
    const t = window.setTimeout(() => setVolsXY((x) => (x[v.k] ? { ...x, [v.k]: { ...x[v.k], parti: true } } : x)), 40);
    return () => window.clearTimeout(t);
  }, [s.vols]);

  const ref = (cle: string) => (el: HTMLElement | null) => {
    cibles.current[cle] = el;
  };
  const video = demo?.video;
  // (la vidéo part 3 s avant le moment drôle : le temps qu'elle se charge, le gradin réagit dessus)
  const gag = video ? Math.max(0, video.debut + video.gag - 3) : 0;
  const cartes = demo?.cartes ?? [];
  const tChrono = minuteDemo(gag + s.chrono);

  return (
    <div className="bd" role="dialog" aria-modal="true" aria-label="Bienvenue sur ClikMe" data-bienvenue-demo data-etape={ETAPES_DEMO[s.etape]?.cle ?? "fin"}>
      <div className="bd-app">
        <header className="bd-haut">
          <span className="bd-logo" aria-hidden="true">
            Clik<b>Me</b>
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

        <div className={`bd-scene${s.salon ? " salon" : ""}${s.fil ? " fil-la" : ""}${s.fin ? " fin" : ""}`} ref={scene}>
          {!demo ? (
            <div className="bd-attente" aria-busy="true" />
          ) : (
            <>
              {/* 1 · Pablito dans son fauteuil */}
              {moi && (
                <div className="bd-fauteuil" aria-hidden="true">
                  <span className="bd-dossier" />
                  <FigDemo f={moi} h={210} e={s.etape === 0 ? "sourire" : null} />
                  <span className="bd-main">👋</span>
                </div>
              )}

              {/* 2 · le fil : trois vidéos du jour */}
              <div className="bd-fil" aria-hidden="true">
                <div className="bd-bande" style={{ transform: `translateY(${-s.glisse * 100}%)` }}>
                  {cartes.map((c, k) => {
                    const t = themeDe(c.theme);
                    const derniere = k === cartes.length - 1;
                    return (
                      <div key={c.id} className="bd-carte" style={{ top: `calc(${k * 100}% + 6px)` }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={vignetteYouTube(c.id)} alt="" referrerPolicy="no-referrer" />
                        <div className="bd-carte-infos">
                          <b>
                            {t ? `${t.e} ` : ""}
                            {c.titre}
                          </b>
                          <small>{P.regardent(derniere ? figs.length : [12, 5][k] ?? 7)}</small>
                          <span className="bd-entrer" ref={derniere ? ref("entrer") : undefined}>
                            {P.entrer}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3 · le salon : la vraie vidéo, sans le son ; le gradin */}
              <div className="bd-salle" aria-hidden="true">
                <div className="bd-tele">
                  {video && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="bd-tele-image" src={vignetteYouTube(video.id)} alt="" referrerPolicy="no-referrer" />
                      {s.salon && (
                        <iframe
                          title={video.titre || "La vidéo"}
                          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&mute=1&playsinline=1&controls=0&disablekb=1&fs=0&rel=0&modestbranding=1&iv_load_policy=3&start=${gag}`}
                          allow="autoplay; encrypted-media; picture-in-picture"
                          data-video-demo={video.id}
                        />
                      )}
                    </>
                  )}
                  <span className={`bd-pastille${s.pastille ? " la" : ""}`} ref={ref("pastille")}>
                    <i>📤</i>
                    {P.envoyerTa(tChrono)}
                  </span>
                  <span className="bd-chrono">{tChrono}</span>
                </div>
                <div className="bd-gradin">
                  {figs.slice(0, DEMO_BIENVENUE.fauteuils).map((f, k) => {
                    const r = s.reactions[f.id];
                    return (
                      <div key={f.id} className={`bd-siege${k >= 4 ? " rang2" : ""}${s.vise === f.id ? " vise" : ""}${s.vedette && f === moi ? " en-scene" : ""}`} ref={ref(`siege-${f.id}`)} data-siege-demo={f.id}>
                        <span className={`bd-assise${s.tourne[f.id] ? ` tourne-${s.tourne[f.id]}` : ""}${r?.e === "rire" ? " rit" : ""}${r?.e === "surprise" ? " choc" : ""}`}>
                          {r?.emo && <span className="bd-emo">{r.emo}</span>}
                          {s.dits[f.id] && <span className={`bd-dit${k % 4 >= 2 ? " droite" : ""}`}>{s.dits[f.id]}</span>}
                          <FigDemo f={f} h={84} e={r?.e ?? null} />
                        </span>
                        <small>{f.prenom}</small>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 6 · Pablito prend la scène */}
              {moi && (
                <div className={`bd-vedette${s.vedette ? " la" : ""}`} aria-hidden="true">
                  <FigDemo f={moi} h={230} e={s.vedette ? "rire" : null} />
                  <span className="bd-grand-emo">😂</span>
                </div>
              )}

              {/* 5 · la fiche d'une figurine */}
              {a && (
                <div className={`bd-feuille${s.fiche ? " la" : ""}`} aria-hidden="true" data-fiche-demo>
                  <div className="bd-fiche-tete">
                    <FigDemo f={a} h={92} e={null} />
                    <div>
                      <b>{a.prenom}</b>
                      <span>{P.ficheLa}</span>
                    </div>
                  </div>
                  <p className="bd-passions">
                    <b>{P.passions}</b>
                    <span>🐾 animaux</span>
                    <span>🎵 musique</span>
                    <span>😂 humour</span>
                  </p>
                  <div className="bd-gestes">
                    {P.gestes.map((g, k) => (
                      <span key={g} ref={k === 0 ? ref("geste") : undefined} className={k === 0 && s.gesteTape ? "tape" : ""}>
                        {g}
                      </span>
                    ))}
                  </div>
                  <div className="bd-actions">
                    <span className="plein">{P.defi}</span>
                    <span>{P.proche}</span>
                    <span>{P.maison}</span>
                  </div>
                  <p className="bd-discret">
                    <span>{P.nePlusVoir}</span>
                    <span>{P.signaler}</span>
                  </p>
                </div>
              )}

              {/* 6 · la feuille d'envoi */}
              <div className={`bd-feuille${s.envoi ? " la" : ""}`} aria-hidden="true">
                <div className="bd-moment">
                  <span className="bd-moment-carte">{moi && <FigDemo f={moi} h={70} e="rire" />}</span>
                  <div>
                    <b>{P.taReaction(tChrono)}</b>
                    <span>{P.quatreSecondes}</span>
                  </div>
                </div>
                <div className="bd-canaux">
                  {P.canaux.map((c, k) => (
                    <span key={c} className={`c${k}${k === 0 && s.waTape ? " tape" : ""}`} ref={k === 0 ? ref("wa") : undefined}>
                      <i>{["✆", "◎", "♪", "⋯"][k]}</i>
                      {c}
                    </span>
                  ))}
                </div>
                <div className="bd-liens">
                  <span>{P.enregistrer}</span>
                  <span>{P.copier}</span>
                </div>
              </div>

              {/* le message qui part chez un ami (écrit d'avance) */}
              <div className={`bd-message${s.message ? " la" : ""}`} aria-hidden="true">
                <header>
                  <b>{P.ami}</b>
                  <small>WhatsApp</small>
                </header>
                <div className="bd-conv">
                  <div className="bd-bul moi">
                    <div className="bd-apercu">
                      <span className="bd-moment-carte">{moi && <FigDemo f={moi} h={52} e="rire" />}</span>
                      <div>
                        <b>{P.taReaction(tChrono)}</b>
                        <span>clikme.fr</span>
                      </div>
                    </div>
                    {P.messageAmi}
                  </div>
                  <div className={`bd-bul lui${s.reponse ? " la" : ""}`}>{P.reponseAmi}</div>
                </div>
              </div>

              {/* les gestes qui s'envolent */}
              {s.vols.map((v) => {
                const xy = volsXY[v.k];
                if (!xy) return null;
                const p = xy.parti ? xy.a : xy.de;
                return (
                  <span key={v.k} className={`bd-vol${xy.parti ? " parti" : ""}`} style={{ left: p.x - 12, top: p.y - 40 }} aria-hidden="true">
                    {v.e}
                  </span>
                );
              })}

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
.bd{position:fixed;inset:0;z-index:1100;display:flex;overscroll-behavior:contain;touch-action:manipulation;justify-content:center;background:radial-gradient(120% 70% at 50% 100%,rgba(255,46,154,.16),transparent 60%),#12040E;color:#FFF4E6;font-family:var(--font-clikme),Poppins,system-ui,sans-serif}
.bd-app{position:relative;display:flex;flex-direction:column;width:100%;max-width:480px;height:100%;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
.bd-haut{display:flex;align-items:center;gap:10px;padding:12px 16px 6px;z-index:6}
.bd-logo{font-weight:900;font-size:19px;letter-spacing:-.02em}
.bd-logo b{color:#FF2E9A}
.bd-points{display:flex;flex:1;justify-content:center;gap:5px}
.bd-points i{width:7px;height:7px;border-radius:9px;background:rgba(255,255,255,.18);transition:width .3s,background .3s}
.bd-points i.la{width:20px;background:#FF2E9A}
.bd-points i.fait{background:#FF8FCB}
.bd-passer{min-height:44px;padding:0 8px;border:0;background:none;color:#CDB4C0;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
.bd-scene{position:relative;flex:1;min-height:0;overflow:hidden}
.bd-scene>*{position:absolute}
.bd-attente{inset:0}
.bd-fig{position:relative;display:inline-block;flex:none}
.bd-corps{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.5));user-select:none}
.bd-tete{position:absolute}
.bd-tete img{position:absolute;inset:0;width:100%;height:100%;max-width:none;opacity:0}
.bd-tete img.vue{opacity:1}
.bd-fauteuil{inset:0;display:flex;align-items:center;justify-content:center;transition:opacity .5s,transform .7s cubic-bezier(.3,.9,.3,1)}
.bd-dossier{position:absolute;left:50%;top:50%;width:250px;height:250px;margin:-110px 0 0 -125px;border-radius:120px 120px 30px 30px;background:linear-gradient(180deg,#93286A,#6E1C4E);box-shadow:inset 0 -18px 0 rgba(0,0,0,.2),0 30px 40px rgba(0,0,0,.4)}
.bd-fauteuil .bd-fig{z-index:1;margin-top:40px}
.bd-main{position:absolute;left:calc(50% + 70px);top:calc(50% - 120px);z-index:2;font-size:36px;transform-origin:70% 85%;animation:bd-salut .5s ease-in-out infinite alternate}
.bd-scene.fil-la .bd-fauteuil,.bd-scene.salon .bd-fauteuil{opacity:0;transform:scale(.55) translateY(40%);pointer-events:none}
.bd-fil{inset:0;opacity:0;transition:opacity .4s;overflow:hidden}
.bd-scene.fil-la .bd-fil{opacity:1}
.bd-bande{position:absolute;inset:0;transition:transform .6s cubic-bezier(.3,.9,.3,1)}
.bd-carte{position:absolute;left:12px;right:12px;height:calc(100% - 78px);display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:#2C0C25;box-shadow:0 12px 30px rgba(0,0,0,.45)}
.bd-carte img{flex:1;min-height:0;width:100%;object-fit:cover;max-width:none}
.bd-carte-infos{display:grid;grid-template-columns:1fr auto;column-gap:10px;align-items:center;padding:10px 12px}
.bd-carte-infos b{font-size:14px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bd-carte-infos small{grid-row:2;font-size:11.5px;color:#B79AAE;font-weight:600}
.bd-entrer{grid-row:1/3;grid-column:2;padding:8px 16px;border-radius:999px;background:#FF2E9A;color:#fff;font-size:13px;font-weight:800}
.bd-salle{inset:0;display:flex;flex-direction:column;align-items:center;gap:8px;padding:4px 0 70px;opacity:0;transition:opacity .5s}
.bd-scene.salon .bd-salle{opacity:1}
.bd-scene.fin .bd-salle{opacity:.28}
.bd-tele{position:relative;flex:none;width:94%;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#000;box-shadow:0 0 0 3px #1b0816,0 14px 30px rgba(0,0,0,.55)}
.bd-tele-image,.bd-tele iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover;max-width:none;pointer-events:none}
.bd-chrono{position:absolute;right:6px;bottom:4px;padding:0 5px;border-radius:4px;background:rgba(0,0,0,.55);color:#fff;font-size:10px;font-weight:700;font-variant-numeric:tabular-nums}
.bd-pastille{position:absolute;left:50%;bottom:10px;z-index:2;display:flex;align-items:center;gap:6px;padding:4px 12px 4px 4px;border:1px solid #FF8FCB;border-radius:999px;background:rgba(43,20,36,.95);font-size:12px;font-weight:800;white-space:nowrap;transform:translate(-50%,40px);opacity:0;transition:transform .35s,opacity .35s}
.bd-pastille i{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#FF2E9A;font-style:normal;font-size:12px}
.bd-pastille.la{transform:translate(-50%,0);opacity:1}
.bd-gradin{flex:1;min-height:0;width:96%;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:auto auto;align-content:center;gap:12px 2px}
.bd-siege{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.bd-siege::before{content:"";position:absolute;left:10%;right:10%;bottom:16px;height:54%;border-radius:16px 16px 6px 6px;background:linear-gradient(180deg,#7B1F55,#5A1240);box-shadow:inset 0 -6px 0 rgba(0,0,0,.25)}
.bd-siege.rang2::before{background:linear-gradient(180deg,#6A1A49,#4C0F37)}
.bd-siege small{position:relative;z-index:1;margin-top:1px;padding:0 6px;border-radius:999px;background:rgba(0,0,0,.45);font-size:10px;font-weight:800;line-height:15px;max-width:96%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bd-assise{position:relative;z-index:1;display:block;transition:transform .45s}
.bd-assise.rit{animation:bd-rit .4s ease-in-out 3 alternate}
.bd-assise.choc{animation:bd-choc .5s ease-out}
.bd-assise.tourne-d{transform:rotate(8deg) translateX(3px)}
.bd-assise.tourne-g{transform:rotate(-8deg) translateX(-3px)}
.bd-siege.vise .bd-assise{filter:drop-shadow(0 0 8px #FF2E9A)}
.bd-siege.en-scene .bd-assise{opacity:0}
.bd-emo{position:absolute;left:50%;top:-16px;z-index:3;font-size:21px;transform:translateX(-50%);animation:bd-pop .35s cubic-bezier(.2,1.6,.4,1)}
.bd-dit{position:absolute;bottom:100%;left:2px;z-index:4;margin-bottom:6px;padding:3px 8px;border-radius:11px;background:#FFF4E6;color:#22091B;font-size:10.5px;font-weight:700;white-space:nowrap;animation:bd-pop .3s ease-out}
.bd-dit.droite{left:auto;right:2px}
.bd-vedette{left:50%;top:46%;z-index:7;transform:translate(-50%,-30%) scale(.3);opacity:0;transition:transform .5s cubic-bezier(.2,1.3,.4,1),opacity .3s;filter:drop-shadow(0 0 18px rgba(255,46,154,.6))}
.bd-vedette.la{transform:translate(-50%,-30%) scale(1);opacity:1}
.bd-vedette.la .bd-fig{animation:bd-rit .35s ease-in-out 6 alternate}
.bd-grand-emo{position:absolute;right:-12%;top:-4%;font-size:44px}
.bd-feuille{left:8px;right:8px;bottom:8px;z-index:8;padding:12px;border-radius:20px;background:#FFF4E6;color:#22091B;box-shadow:0 -10px 30px rgba(0,0,0,.5);transform:translateY(130%);transition:transform .4s cubic-bezier(.2,1,.3,1)}
.bd-feuille.la{transform:none}
.bd-fiche-tete{display:flex;align-items:flex-end;gap:10px;margin-bottom:8px}
.bd-fiche-tete b{display:block;font-size:16px}
.bd-fiche-tete span{font-size:11.5px;color:#7a4a66;font-weight:600}
.bd-passions{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 8px;font-size:11px}
.bd-passions span{padding:2px 8px;border-radius:999px;background:#F3E1D6;font-weight:700}
.bd-gestes{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:6px}
.bd-gestes span,.bd-actions span{padding:8px 4px;border-radius:12px;background:#F3E1D6;font-size:12px;font-weight:800;text-align:center}
.bd-gestes span.tape{background:#ffd0e8;box-shadow:0 0 0 2px #FF2E9A}
.bd-actions{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.bd-actions .plein{grid-column:1/-1;background:#FF2E9A;color:#fff}
.bd-discret{display:flex;justify-content:center;gap:14px;margin:8px 0 0;font-size:10.5px;color:#7a4a66;text-decoration:underline}
.bd-moment{display:flex;gap:10px;align-items:center;margin-bottom:10px}
.bd-moment-carte{flex:none;display:grid;place-items:end center;width:56px;height:80px;border-radius:10px;overflow:hidden;background:linear-gradient(170deg,#2C0C25,#12040E)}
.bd-moment b{display:block;font-size:13px}
.bd-moment span{font-size:11px;color:#7a4a66;font-weight:600}
.bd-canaux{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;font-size:10.5px;font-weight:700}
.bd-canaux i{display:grid;place-items:center;width:42px;height:42px;margin:0 auto 3px;border-radius:50%;font-style:normal;font-size:18px;color:#fff}
.bd-canaux .c0 i{background:#25A35A}
.bd-canaux .c1 i{background:linear-gradient(135deg,#F9A14B,#E1306C,#8A3AB9)}
.bd-canaux .c2 i{background:#111}
.bd-canaux .c3 i{background:#9a7a8c}
.bd-canaux .c0.tape i{box-shadow:0 0 0 3px #fff,0 0 0 5px #25A35A}
.bd-liens{display:flex;gap:6px;margin-top:9px}
.bd-liens span{flex:1;padding:7px;border-radius:10px;background:#F3E1D6;font-size:11px;font-weight:700;text-align:center}
.bd-message{inset:0;z-index:9;display:flex;flex-direction:column;background:#ECE3D9;color:#1b1b1b;transform:translateX(100%);transition:transform .45s cubic-bezier(.2,1,.3,1)}
.bd-message.la{transform:none}
.bd-message header{display:flex;flex-direction:column;padding:10px 14px;background:#25A35A;color:#fff}
.bd-message header b{font-size:14px}
.bd-message header small{font-size:11px;opacity:.85}
.bd-conv{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:8px;padding:12px 12px 80px}
.bd-bul{max-width:82%;padding:7px 9px;border-radius:10px;font-size:12.5px;font-weight:500;line-height:1.35;box-shadow:0 1px 1px rgba(0,0,0,.12)}
.bd-bul.moi{align-self:flex-end;background:#D7F8C6;border-top-right-radius:2px}
.bd-bul.lui{align-self:flex-start;background:#fff;border-top-left-radius:2px;opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s}
.bd-bul.lui.la{opacity:1;transform:none}
.bd-apercu{display:flex;gap:8px;align-items:center;margin-bottom:5px;padding:6px;border-radius:8px;background:rgba(0,0,0,.06)}
.bd-apercu .bd-moment-carte{width:42px;height:60px}
.bd-apercu b{display:block;font-size:11.5px}
.bd-apercu span{font-size:10.5px;color:#555}
.bd-vol{z-index:5;font-size:22px;pointer-events:none;transition:left .9s cubic-bezier(.4,.1,.3,1),top .9s cubic-bezier(.4,.1,.3,1),opacity .4s .7s}
.bd-vol.parti{opacity:0}
.bd-recap{left:12px;right:12px;bottom:66px;z-index:6;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:10px;border-radius:18px;background:rgba(18,4,14,.9);box-shadow:0 0 24px 12px rgba(18,4,14,.9);opacity:0;transform:translateY(10px);transition:opacity .5s,transform .5s;pointer-events:none}
.bd-recap span{padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,143,203,.3);font-size:12px;font-weight:700}
.bd-scene.fin .bd-recap{opacity:1;transform:none}
.bd-legende{left:10px;right:10px;bottom:10px;z-index:11;display:flex;align-items:center;gap:8px}
.bd-legende[hidden]{display:none}
.bd-avatar{flex:none;width:38px;height:38px;border-radius:50%;overflow:hidden;border:2px solid #FF2E9A;background:#2C0C25}
.bd-avatar img{width:100%;height:100%;object-fit:cover;max-width:none}
.bd-legende p{margin:0;padding:8px 12px;border-radius:16px 16px 16px 5px;background:#FFF4E6;color:#22091B;font-weight:700;font-size:14px;line-height:1.3}
.bd-doigt{z-index:12;width:34px;height:34px;margin:-6px 0 0 -10px;font-size:30px;line-height:1;pointer-events:none;transition:left .7s cubic-bezier(.4,.1,.3,1),top .7s cubic-bezier(.4,.1,.3,1);filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}
.bd-onde{position:absolute;left:4px;top:-2px;width:26px;height:26px;border-radius:50%;border:3px solid #fff;opacity:0;animation:bd-tape .5s ease-out}
.bd-bas{display:grid;gap:6px;padding:10px 16px 14px;z-index:6}
.bd-creer{min-height:50px;border:0;border-radius:999px;background:linear-gradient(135deg,#ff5fb2,#FF2E9A);color:#fff;font:inherit;font-weight:800;font-size:16.5px;box-shadow:0 8px 22px rgba(255,46,154,.35);cursor:pointer}
.bd-scene.fin~.bd-bas .bd-creer{animation:bd-appel 1s ease-in-out infinite alternate}
.bd-deja,.bd-revoir{min-height:40px;border:0;background:none;color:#FFF4E6;font:inherit;font-weight:700;font-size:14px;text-decoration:underline;text-underline-offset:3px;opacity:.88;cursor:pointer}
.bd-revoir{text-decoration:none;color:#CDB4C0;font-size:13px}
.bd-passer:focus-visible,.bd-creer:focus-visible,.bd-deja:focus-visible,.bd-revoir:focus-visible{outline:2px solid #FFF4E6;outline-offset:3px}
@keyframes bd-salut{to{transform:rotate(18deg)}}
@keyframes bd-rit{to{transform:translateY(-5px) rotate(-4deg)}}
@keyframes bd-choc{30%{transform:translateY(3px) scale(1.06,.94)}}
@keyframes bd-pop{from{transform:translateX(-50%) scale(0)}}
@keyframes bd-tape{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(1.6)}}
@keyframes bd-appel{to{transform:scale(1.03);box-shadow:0 10px 30px rgba(255,46,154,.6)}}
@media (prefers-reduced-motion:reduce){.bd *{animation:none!important;transition:none!important}}
`;
