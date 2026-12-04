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
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { DEMO_BIENVENUE, ETAPES_DEMO, FIN_DEMO_MS, PHRASES_DEMO as P, VOIX_DEMO, VOIX_DEMO_PRETES, type DemoBienvenue, type FigurineDemo } from "@/lib/direct/bienvenue-demo";
import { vignetteYouTube } from "@/lib/direct/tele";
import { MOMENTS } from "@/lib/direct/grands-moments";
import { Teinte } from "@/app/univers/visage/figurine-vivante";
import type { ExpressionVisage } from "@/lib/direct/visage-essai";
import { Pancarte } from "./pancarte";

/**
 * Une figurine de la démo, assise. Sans expression : le corps avec sa tête, d'un seul tenant (plus de raccord au visage) ;
 * avec une expression : le corps sans sa tête, et la tête de l'expression posée au même endroit.
 */
function FigDemo({ f, h, e, teinte }: { f: FigurineDemo; h: number; e?: ExpressionVisage | null; teinte?: string }) {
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
        {/* (🎬 v7.5 : le grand moment colore la tête de l'émotion, comme dans l'appli) */}
        {teinte && choisie && <Teinte src={f.expressions[choisie]!} couleur={teinte} />}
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
  /** -1 : le départ (un toucher pour le son) ; 0 à 7 : les huit temps ; 8 : la fin */
  etape: number;
  /** ce qui s'est passé dans le temps en cours (« r.b » : Elodie a ri, etc.) */
  k: string[];
  doigt: string | null;
  /** chaque toucher du doigt (son onde), et ce qu'il touchait */
  tape: number;
  tapeSur: string | null;
};
const DEPART: Etat = { etape: -1, k: [], doigt: null, tape: 0, tapeSur: null };

/** Les figurines de la démo : l'héroïne, celui qui n'est pas d'accord, et trois autres (jamais la figurine du propriétaire, s'il y en a assez). */
function distribution(demo: DemoBienvenue | null) {
  const figs = demo?.figurines ?? [];
  const par = (id?: string) => figs.find((f) => f.id === id);
  const autres = figs.filter((f) => !f.moi);
  const ordre = autres.length >= 3 ? autres : figs;
  const elle = par(demo?.histoire?.heroine) ?? ordre[0];
  const lui = par(demo?.histoire?.pote) ?? ordre.find((f) => f !== elle);
  const reste = ordre.filter((f) => f !== elle && f !== lui);
  const b = reste[0] ?? lui;
  const c = reste[1] ?? b;
  return { elle, lui, b, c, d: reste[2] ?? c };
}

/** (🎬 « En vrai » : d'abord elle et lui, face à face ; puis la bande en selfie de groupe, elle au milieu) */
const DUO_VRAI: Record<string, [number, number]> = { elle: [112, 214], lui: [278, 214] };
const BANDE_VRAI: [number, number][] = [
  [52, 268],
  [122, 230],
  [195, 200],
  [268, 230],
  [338, 268],
];
/** (🎥 sa vidéo : le lieu où elle se filme — un vrai décor de l'appli, sans personne) */
const LIEU_VIDEO = "/direct/double/librairie/decor.jpg";

const E = Object.fromEntries(ETAPES_DEMO.map((x) => [x.cle, x.ms])) as Record<(typeof ETAPES_DEMO)[number]["cle"], number>;

/** Le minutage de la démo (en ms, depuis le toucher du départ) : chaque moment, et ce qu'il fait. */
function plan(): [number, (e: Etat) => Partial<Etat>][] {
  const taper = (s: Etat): Partial<Etat> => ({ tape: s.tape + 1, tapeSur: s.doigt });
  const k = (...x: string[]) => (s: Etat) => ({ k: [...s.k, ...x] });
  const doigt = (d: string | null) => () => ({ doigt: d });
  const tap = (...x: string[]) => (s: Etat) => ({ ...taper(s), k: [...s.k, ...x] });
  const temps = (n: number) => () => ({ etape: n, k: [] });
  return [
    // 1 · sa vraie tête du matin, puis sa figurine
    [E.matin, temps(0)],
    [E.matin + 100, k("a")],
    // (« Voici Elodie. Avec sa figurine… » : le pouf tombe sur « avec sa figurine », à 1,4 s de sa voix)
    [E.matin + 1500, k("b")],
    // 2 · ses passions : elle choisit, le fil défile, sa figurine réagit
    [E.passions, temps(1)],
    ...[400, 800, 1200, 1600].map((t, i): [number, (e: Etat) => Partial<Etat>] => [E.passions + t, k(`t${i + 1}`)]),
    [E.passions + 2200, k("r1")],
    [E.passions + 3600, k("s1")],
    [E.passions + 4600, k("r2")],
    [E.passions + 6000, k("s2")],
    [E.passions + 7000, k("r3")],
    // 2 bis · elle prend place dans le salon : elle touche une vidéo, la carte s'ouvre en grand, la salle apparaît dessous,
    // les fauteuils se remplissent, sa figurine prend sa place
    [E.salon, temps(2)],
    [E.salon + 600, doigt("carteS")],
    [E.salon + 1200, tap("ouvre")],
    [E.salon + 1800, doigt(null)],
    [E.salon + 2000, k("s")],
    [E.salon + 2300, k("f1")],
    [E.salon + 2600, k("f2")],
    [E.salon + 2900, k("f3")],
    [E.salon + 3200, k("f4")],
    [E.salon + 3900, k("assise")],
    [E.salon + 4500, k("prend")],
    // 3 · la vidéo, et la salle qui réagit à sa réaction, en grands moments (v7.5) : elle quitte son fauteuil et prend la
    // scène (« MDR !!! »), puis deux autres au même moment (« PTDR ! »), puis ceux qui ont réagi autrement
    [E.rire, temps(3)],
    [E.rire + 1800, doigt("elle")],
    [E.rire + 2600, tap("b")],
    [E.rire + 3200, doigt(null)],
    [E.rire + 5200, k("p")],
    [E.rire + 5800, k("t")],
    [E.rire + 6300, k("c")],
    [E.rire + 7900, k("a")],
    [E.rire + 9300, k("f")],
    // 4 · « Ça t'a fait rire ? »
    [E.desaccord, temps(4)],
    [E.desaccord + 200, k("a")],
    [E.desaccord + 900, k("b")],
    [E.desaccord + 1500, k("h1")],
    [E.desaccord + 1900, k("h2")],
    [E.desaccord + 2400, k("e")],
    [E.desaccord + 3300, k("h3")],
    [E.desaccord + 5600, k("ex")],
    [E.desaccord + 6000, k("g")],
    [E.desaccord + 6600, doigt("lancer")],
    [E.desaccord + 7300, tap("h")],
    [E.desaccord + 7900, doigt(null)],
    // 5 · « Qui a raison ? »
    [E.defi, temps(5)],
    [E.defi + 100, k("a")],
    [E.defi + 400, k("s1")],
    [E.defi + 600, k("lui")],
    [E.defi + 800, k("s2")],
    [E.defi + 1200, k("s3")],
    [E.defi + 2800, k("c")],
    [E.defi + 3000, doigt("repondre")],
    [E.defi + 3700, tap("elle")],
    [E.defi + 4300, doigt(null)],
    [E.defi + 5200, k("passe")],
    [E.defi + 6800, k("coeur")],
    // 6 · l'épisode, et les amis qui tranchent
    [E.episode, temps(6)],
    [E.episode + 100, k("a")],
    [E.episode + 1100, k("b")],
    [E.episode + 1700, k("m1")],
    [E.episode + 2200, k("m2")],
    [E.episode + 2700, k("m3")],
    [E.episode + 3900, doigt("partager")],
    [E.episode + 4500, tap("f")],
    [E.episode + 5100, doigt(null)],
    [E.episode + 6600, k("amie")],
    // 7 · Mes moments forts
    [E.histoire, temps(7)],
    [E.histoire + 200, k("a")],
    [E.histoire + 800, k("b")],
    [E.histoire + 1300, k("c")],
    [E.histoire + 3400, k("d")],
    // 8 · sa figurine en vidéo
    [E.video, temps(8)],
    [E.video + 300, k("dit")],
    [E.video + 1300, k("e1")],
    [E.video + 2600, k("e2")],
    [E.video + 3700, k("e3")],
    [E.video + 4300, k("r1")],
    [E.video + 5000, k("r2")],
    [E.video + 5700, k("r3")],
    [E.video + 6600, k("f")],
    [E.video + 8000, doigt("poster")],
    [E.video + 8600, tap("c")],
    [E.video + 9300, doigt(null)],
    // 9 · le grand final « En vrai » : le lien qui chauffe (une lueur, jamais un chiffre), le casting, leur passion
    // commune, sa figurine qui propose « En vrai » (entre adultes, lieu public, l'accord de chacun), la table, la photo
    // souvenir (des figurines, jamais de vrais visages), l'épisode fort de la saison
    [E.vrai, temps(9)],
    [E.vrai + 100, k("a")],
    [E.vrai + 1000, k("l1")],
    [E.vrai + 3300, k("l2")],
    [E.vrai + 5200, k("p")],
    [E.vrai + 6600, k("inv")],
    [E.vrai + 7300, k("j1")],
    [E.vrai + 7600, k("j2")],
    [E.vrai + 7900, k("j3")],
    [E.vrai + 8200, k("j4")],
    [E.vrai + 9200, k("rdv")],
    [E.vrai + 10400, k("photo")],
    [E.vrai + 11200, k("ep")],
    [FIN_DEMO_MS, temps(10)],
  ];
}

/** Des mots qui s'allument un à un, au rythme de la voix. */
function Mots({ texte, dit, ms }: { texte: string; dit: boolean; ms: number }) {
  const mots = texte.split(" ");
  return (
    <span className={`bd-mots${dit ? " dit" : ""}`}>
      {mots.map((m, i) => (
        <span key={i} style={{ transitionDelay: `${Math.round((i * ms) / mots.length)}ms` }}>
          {m}{" "}
        </span>
      ))}
    </span>
  );
}

/** Une figurine assise, posée dans la scène (la salle, le fil) : son expression, et ce qu'elle fait ; dans la salle, dans son fauteuil, espacée des autres comme dans l'appli. */
function Assise({ f, h, e, teinte, classe, style, fauteuil, children }: { f: FigurineDemo; h: number; e?: ExpressionVisage | null; teinte?: string; classe?: string; style?: CSSProperties; fauteuil?: boolean; children?: ReactNode }) {
  return (
    <span className={`bd-fs${classe ? ` ${classe}` : ""}`} style={{ width: Math.round(h * f.ratio), height: h, ...style }} data-assise={f.id}>
      {fauteuil && (
        <span className="bd-fauteuil" aria-hidden="true">
          <i className="dos" />
          <i className="assise" />
          <i className="bras g" />
          <i className="bras d" />
        </span>
      )}
      <FigDemo f={f} h={h} e={e} teinte={teinte} />
      {children}
    </span>
  );
}

/** Le haut d'une figurine en grand (une carte, la scène) : la tête de son expression, sinon sa tête habituelle. */
function Buste({ f, e }: { f: FigurineDemo; e?: ExpressionVisage | null }) {
  return (
    <span className="bd-buste">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={(e && f.expressions[e]) || f.tete} alt="" draggable={false} />
    </span>
  );
}

export function BienvenueDemo({ onFini, onCreer, secours }: { onFini: () => void; onCreer: () => void; onDeja?: () => void; secours: (reessayer: () => void) => ReactNode }) {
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
  return <Demo demo={demo} onFini={onFini} onCreer={onCreer} />;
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

function Demo({ demo, onFini, onCreer }: { demo: DemoBienvenue | null; onFini: () => void; onCreer: () => void }) {
  const [s, setS] = useState<Etat>(DEPART);
  const minuteurs = useRef<number[]>([]);
  const scene = useRef<HTMLDivElement>(null);
  const cibles = useRef<Record<string, HTMLElement | null>>({});
  const [doigtXY, setDoigtXY] = useState<{ x: number; y: number } | null>(null);
  const [echelle, setEchelle] = useState(1);
  const { elle, lui, b, c, d } = distribution(demo);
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

  // 🎙 à chaque temps, sa phrase ; sa bouche bouge tant qu'il parle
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

  // (la scène est dessinée pour 390 × 572 points, et se met à l'échelle de l'écran)
  useLayoutEffect(() => {
    const sc = scene.current;
    if (!sc) return;
    const ajuste = () => setEchelle(Math.min(1.25, sc.clientWidth / 390, sc.clientHeight / 572) || 1);
    ajuste();
    const ro = new ResizeObserver(ajuste);
    ro.observe(sc);
    return () => ro.disconnect();
  }, []);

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

  const video = demo?.video;
  const debutLecture = video ? Math.max(0, video.debut + video.gag - 3) : 0;
  const cle = s.etape < 0 ? "depart" : (ETAPES_DEMO[s.etape]?.cle ?? "fin");
  const haut = s.etape < 0 ? "" : s.etape >= ETAPES_DEMO.length ? P.hautFin : P.haut[s.etape];
  const a = (x: string) => s.k.includes(x);
  /** les classes d'un temps : « on » s'il est à l'écran, et ce qui s'y est passé */
  const t = (n: number, nom: string) => `bd-t ${nom}${s.etape === n ? ` on ${s.k.join(" ")}` : ""}`;
  // (les passions : l'expression de sa figurine suit ce qu'elle regarde)
  const exprP: ExpressionVisage | null = a("r3") ? "rire" : a("s2") ? "surprise" : a("r2") ? "rire" : a("s1") ? "sourire" : a("r1") ? "surprise" : null;
  const cartes = demo?.cartes?.length ? demo.cartes.slice(-3) : [];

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
        <p className="bd-phrase" aria-live="polite" data-phrase-demo key={cle}>
          {haut}
        </p>

        <div className="bd-scene" data-temps={cle} ref={scene}>
          {!demo || !elle || !lui ? (
            <div className="bd-attente" aria-busy="true" />
          ) : s.etape < 0 ? (
            <div className="bd-depart" data-depart-demo>
              <span className="bd-pablito-grand" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/api/direct/guide/neutre-n" alt="" />
              </span>
              <p className="bd-depart-titre">{demo.histoire ? P.depart(elle.prenom) : P.departSans}</p>
              <button type="button" className="bd-regarder" onClick={regarder} data-regarder-demo>
                {avecVoix ? P.regarderSon : P.regarder}
              </button>
            </div>
          ) : (
            <div className="bd-stage" style={{ transform: `translateX(-50%) scale(${echelle})` }} aria-hidden="true">
              {/* 1 · sa vraie tête du matin, un « pouf », sa figurine */}
              <div className={t(0, "s1")} data-matin-demo={a("b") ? "figurine" : demo.matin ? "photo" : "rien"}>
                <div className="halo" />
                {demo.matin && (
                  <div className="photo">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={demo.matin} alt="" draggable={false} />
                    <small>{P.heure}</small>
                  </div>
                )}
                <div className="pouf" />
                <div className="fig">
                  <FigDemo f={elle} h={330} e={null} />
                </div>
                <span className="pill nom">{elle.prenom}</span>
                {demo.matin && <span className="avant">{P.avant}</span>}
                <p className="libre">
                  {P.libre[0]}
                  <br />
                  <b>{P.libre[1]}</b>
                </p>
              </div>

              {/* 2 · ses passions, et le fil où sa figurine réagit */}
              <div className={t(1, "sP")} data-passions-demo>
                <div className="themes">
                  <small>{P.passions}</small>
                  {P.themes.map((x, i) => (
                    <span key={x} className={`pill th${[0, 1, 3, 4].indexOf(i) >= 0 && a(`t${[0, 1, 3, 4].indexOf(i) + 1}`) ? " pris" : ""}`}>
                      {x}
                    </span>
                  ))}
                </div>
                <div className="fil">
                  <div className="rail" style={{ transform: `translateY(${a("s2") ? -628 : a("s1") ? -314 : 0}px)` }}>
                    {cartes.map((x, i) => (
                      <div key={x.id} className="vcarte">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={vignetteYouTube(x.id)} alt="" referrerPolicy="no-referrer" />
                        <b>{x.titre}</b>
                        <span className="lec">▶</span>
                        <span className={`rx2${a(`r${i + 1}`) ? " vu" : ""}`}>{["😮", "👏", "😂"][i]}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <Assise f={elle} h={190} e={exprP} classe={`moi${/r\d/.test(s.k[s.k.length - 1] ?? "") ? " vit" : ""}`} style={{ right: 6, bottom: 30 }} />
              </div>

              {/* 2 bis · elle prend place dans le salon : la carte du fil s'ouvre en grand, la salle apparaît dessous, les
                  fauteuils se remplissent, sa figurine prend sa place */}
              <div className={t(2, "sS")} data-salon-demo={a("assise") ? "assise" : a("ouvre") ? "ouvre" : "0"}>
                <div className="carteS" ref={ref("carteS")}>
                  {video && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={vignetteYouTube(video.id)} alt="" referrerPolicy="no-referrer" />
                  )}
                  <b>{video?.titre || P.sujetCourt}</b>
                  <span className="lec">▶</span>
                </div>
                <div className="titre">
                  <span>
                    <b>{video?.titre || P.sujetCourt}</b>
                    <small>humour · la vidéo du jour</small>
                  </span>
                  <span className="pill">{P.salle}</span>
                </div>
                <div className="salon">
                  <small>{P.laSalle}</small>
                  {[c, b, null, lui, d].map((f, i) => {
                    const qui = f ?? elle;
                    const vu = f ? a(`f${[1, 2, 0, 3, 4][i]}`) : a("assise");
                    return (
                      <Assise key={i} f={qui} h={104} fauteuil classe={`place${vu ? " vu" : ""}${f ? "" : " moi"}`} style={{ left: [39, 111, 183, 255, 327][i], marginLeft: -Math.round((104 * qui.ratio) / 2) }}>
                        <span className={`nomf${f ? "" : " moi"}`}>{qui.prenom}</span>
                      </Assise>
                    );
                  })}
                  <span className="pill prend" data-prend-place-demo>
                    {P.prendPlace(elle.prenom)}
                  </span>
                </div>
              </div>

              {/* 3 · la vidéo, et la salle qui réagit à sa réaction, en grands moments (v7.5) : elle quitte son fauteuil et
                  prend la scène, deux autres rient au même moment, puis ceux qui ont réagi autrement */}
              <div className={t(3, "s2")} data-rire-demo={a("p") ? "plantee" : a("b") ? "moment" : "0"}>
                <div className="tele">
                  {video && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={vignetteYouTube(video.id)} alt="" referrerPolicy="no-referrer" />
                      {s.etape === 3 && (
                        <iframe
                          title={video.titre || "La vidéo"}
                          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?autoplay=1&mute=1&playsinline=1&controls=0&disablekb=1&fs=0&rel=0&modestbranding=1&iv_load_policy=3&start=${debutLecture}`}
                          allow="autoplay; encrypted-media; picture-in-picture"
                          data-video-demo={video.id}
                        />
                      )}
                    </>
                  )}
                  <div className="barre">
                    <i />
                  </div>
                  <span className="repere">🪧</span>
                </div>
                <div className="titre">
                  <span>
                    <b>{video?.titre || P.sujetCourt}</b>
                    <small>humour · la vidéo du jour</small>
                  </span>
                  <span className="pill">{P.salle}</span>
                </div>
                <div className={`salon${a("b") && !a("p") ? " gm" : ""}${a("a") ? " tremble" : ""}`}>
                  <small>{P.laSalle}</small>
                  <Assise f={c} h={104} fauteuil e={a("t") ? "rire" : null} classe={`gauche${a("t") ? " gr2 vit" : ""}`} style={{ left: 39, marginLeft: -Math.round((104 * c.ratio) / 2) }}>
                    <span className={`gmb${a("t") ? " vu" : ""}`} style={{ borderColor: MOMENTS.rire.couleur }}>
                      {P.gmAussi}
                    </span>
                    <span className="nomf">{c.prenom}</span>
                  </Assise>
                  <Assise f={b} h={104} fauteuil e={a("t") ? "rire" : null} classe={`gauche${a("t") ? " gr2 vit" : ""}`} style={{ left: 111, marginLeft: -Math.round((104 * b.ratio) / 2) }}>
                    <span className={`gmb${a("t") ? " vu" : ""}`} style={{ borderColor: MOMENTS.rire.couleur }}>
                      {P.gmAussi}
                    </span>
                    <span className="nomf">{b.prenom}</span>
                  </Assise>
                  <Assise f={d} h={104} fauteuil e={a("a") ? "surprise" : null} teinte={a("a") ? MOMENTS.choc.teinte : undefined} classe={`droite${a("a") ? " choc" : ""}`} style={{ left: 327, marginLeft: -Math.round((104 * d.ratio) / 2) }}>
                    <span className="rayons" />
                    <span className={`gmb${a("a") ? " vu" : ""}`} style={{ borderColor: MOMENTS.choc.couleur }} data-choc-demo>
                      {P.gmChoc}
                    </span>
                    <span className="nomf">{d.prenom}</span>
                  </Assise>
                  <Assise f={lui} h={104} fauteuil e={a("f") ? "grimace" : "bof"} teinte={a("f") ? MOMENTS.colere.teinte : undefined} classe={`droite${a("f") ? " colere" : ""}`} style={{ left: 255, marginLeft: -Math.round((104 * lui.ratio) / 2) }}>
                    <span className={`gmb${a("f") ? " vu" : ""}`} style={{ borderColor: MOMENTS.colere.couleur }} data-non-demo>
                      {P.gmNon}
                    </span>
                    <span className="nomf">{lui.prenom}</span>
                  </Assise>
                  <span ref={ref("elle")} className="cible-elle" />
                  <Assise
                    f={elle}
                    h={104}
                    fauteuil
                    e={a("b") ? "rire" : null}
                    teinte={a("b") && !a("p") ? MOMENTS.rire.teinte : undefined}
                    classe={`moi${a("b") && !a("p") ? " scene" : a("p") ? " gr" : ""}`}
                    style={{ left: 183, marginLeft: -Math.round((104 * elle.ratio) / 2) }}
                  >
                    <span className="aura" />
                    {MOMENTS.rire.parts.map((x, i) => (
                      <span key={i} className="jail" style={{ ["--x" as string]: `${(i - 1.5) * 26}px`, animationDelay: `${i * 0.12}s` } as CSSProperties}>
                        {x}
                      </span>
                    ))}
                    <span className={`gmb grand${a("b") && !a("p") ? " vu" : ""}`} style={{ borderColor: MOMENTS.rire.couleur }} data-mdr-demo>
                      {P.gmElle}
                    </span>
                    <span className="pancarte-d">
                      <Pancarte texte={P.pancarteElle} taille={11} bas="100%" />
                    </span>
                    <span className="nomf moi">{elle.prenom}</span>
                  </Assise>
                  <span className="pill aussi" data-aussi-demo>
                    {P.memeMoment}
                  </span>
                </div>
                <div className="emo">
                  {"😂 ❤️ 😱 😠 😢 👏".split(" ").map((x, i) => (
                    <span key={x} className={i === 0 && a("b") ? "pris" : ""}>
                      {x}
                    </span>
                  ))}
                </div>
              </div>

              {/* 4 · « Ça t'a fait rire ? » : les deux avis en grand, la salle tombe dans les camps */}
              <div className={t(4, "s3")} data-camps-demo={a("h3") ? "3" : a("h2") ? "2" : a("h1") ? "1" : "0"}>
                <div className="q">
                  {P.question}
                  <i />
                </div>
                <div className="carte ce">
                  <div className="bul">{P.bulleElle}</div>
                  <Buste f={elle} e={a("ex") ? "surprise" : "rire"} />
                  <span className="pill nm rose">{elle.prenom}</span>
                </div>
                <div className="carte cf">
                  <div className="bul droite">{P.bulleLui}</div>
                  <Buste f={lui} e="bof" />
                  <span className="pill nm bleu">{lui.prenom}</span>
                </div>
                <div className="camp g">
                  <b>{P.campOui}</b>
                  <div className="tetes">
                    <span className={`rondp${a("h1") ? " vu" : ""}`} style={{ left: 0 }}>
                      <Rond f={b} t={40} e="rire" />
                    </span>
                    <span className={`rondp${a("h2") ? " vu" : ""}`} style={{ left: 32 }}>
                      <Rond f={c} t={40} e="rire" />
                    </span>
                  </div>
                </div>
                <div className="camp d">
                  <b>{P.campNon}</b>
                  <div className="tetes">
                    <span className={`rondp${a("h3") ? " vu" : ""}`} style={{ left: 0 }} data-lui-demo>
                      <Rond f={d} t={40} e="bof" />
                    </span>
                  </div>
                </div>
                <span className="pill defier" ref={ref("lancer")}>
                  {P.lancer}
                </span>
              </div>

              {/* 5 · « Qui a raison ? » : face à face, la salle écoute */}
              <div className={t(5, "s4")} data-defi-demo={a("elle") ? "elle" : a("lui") ? "lui" : "0"}>
                <div className="sujet">
                  <b>{P.quiARaison}</b>
                  <span>{P.sujet}</span>
                </div>
                <div className="scene">
                  <div className="sep" />
                  <div className={`cote g ${a("elle") ? "parle" : "ecoute"}`}>
                    <Buste f={elle} e={a("elle") ? "rire" : "bof"} />
                    <span className="pill nm">
                      <i className="rose" />
                      {elle.prenom}
                    </span>
                    <span className="voix rose">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                  <div className={`cote d ${a("lui") && !a("elle") ? "parle" : "ecoute"}`}>
                    <Buste f={lui} e={a("elle") ? "surprise" : "bof"} />
                    <span className="pill nm">
                      <i className="bleu" />
                      {lui.prenom}
                    </span>
                    <span className="voix bleu">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                </div>
                <div className={`tour f${a("lui") && !a("elle") ? " vu" : ""}`}>
                  <small>{P.tour(lui.prenom, "0:04")}</small>
                  <p>
                    <Mots texte={P.tourLui} dit={a("lui")} ms={2200} />
                  </p>
                </div>
                <div className={`tour e${a("elle") ? " vu" : ""}`}>
                  <small>{P.tour(elle.prenom, "0:05")}</small>
                  <p>
                    <Mots texte={P.tourElle} dit={a("elle")} ms={2200} />
                  </p>
                </div>
                <span className="pill repondre" ref={ref("repondre")}>
                  {P.repondre}
                </span>
                <span className={`pill toast${a("passe") || a("coeur") ? " vu" : ""}`} key={a("coeur") ? "c" : "p"} data-passe-demo={a("passe") ? "1" : "0"}>
                  {a("coeur") ? P.coeur(b.prenom, elle.prenom) : P.passeChez(d.prenom, elle.prenom)}
                </span>
                <div className="salle">
                  <small>{P.ecoute}</small>
                  <span className={`rondp${a("s1") ? " vu" : ""}${a("coeur") ? " coeur" : ""}`} style={{ left: 0 }}>
                    <Rond f={b} t={40} e="rire" />
                  </span>
                  <span className={`rondp${a("s2") ? " vu" : ""}`} style={{ left: 34 }}>
                    <Rond f={c} t={40} />
                  </span>
                  <span className={`rondp${a("s3") ? " vu" : ""}`} style={{ left: a("passe") ? 68 : 318 }}>
                    <Rond f={d} t={40} />
                  </span>
                </div>
                <span className={`coeurv${a("coeur") ? " part" : ""}`}>❤️</span>
                <div className="choix">
                  <span className="pill rose">{P.avec(elle.prenom)}</span>
                  <span className="pill bleu">{P.avecLui(lui.prenom)}</span>
                  <span className="pill">{P.parole}</span>
                </div>
              </div>

              {/* 6 · l'épisode, et les amis qui tranchent sans compte */}
              <div className={t(6, "s5")} data-episode-demo={a("f") ? "partage" : "1"}>
                <div className="couv">
                  <div className="balaye" />
                  <span className="pill bad">{P.episode}</span>
                  <span className="play">▶</span>
                  <span className="re">
                    <Rond f={elle} t={118} e="rire" />
                  </span>
                  <span className="vs">⚔️</span>
                  <span className="rf">
                    <Rond f={lui} t={118} e="rire" />
                  </span>
                  <h3>
                    {P.quiARaison.replace("⚔️ ", "")}
                    <small>
                      {P.sujetCourt} · {P.et(elle.prenom, lui.prenom)}
                    </small>
                  </h3>
                </div>
                <div className="bascule">
                  <b>{P.bascule(elle.prenom)}</b>
                  <span className="pile">
                    <Rond f={b} t={34} e="rire" />
                    <Rond f={c} t={34} e="rire" classe="chevauche" />
                    <Rond f={d} t={34} classe="chevauche" />
                  </span>
                </div>
                {P.mentions.map(([e, lb], i) => (
                  <div key={lb} className={`ment${a(`m${i + 1}`) ? " vu" : ""}`} style={{ top: 284 + i * 54 }}>
                    <span>{e}</span>
                    <span className="lb">{lb}</span>
                    <span className="qui">
                      {i < 2 && <Rond f={i === 0 ? lui : elle} t={30} e="rire" />}
                      {i === 0 ? lui.prenom : i === 1 ? elle.prenom : P.et(elle.prenom, lui.prenom)}
                    </span>
                  </div>
                ))}
                <div className="btns5">
                  <span className="pill">{P.revoirEp}</span>
                  <span className="pill">{P.scene}</span>
                  <span className="pill plein" ref={ref("partager")} data-partager-demo>
                    {P.partager}
                  </span>
                </div>
                <div className={`feuille${a("f") ? " vu" : ""}`}>
                  <h4>{P.amisTitre}</h4>
                  <div className="msg">
                    {P.amisMessage(elle.prenom, lui.prenom)}
                    <small>{P.amisSous}</small>
                  </div>
                  <div className="grille">
                    {P.reseaux.map((x) => (
                      <span key={x} className="pill">
                        {x}
                      </span>
                    ))}
                  </div>
                  <div className={`amie${a("amie") ? " vu" : ""}`} data-amie-demo>
                    <span className="silh" />
                    <span>
                      <b>{P.amie}</b>
                      <small>{P.amieSous(elle.prenom)}</small>
                    </span>
                  </div>
                </div>
              </div>

              {/* 7 · Mes moments forts : sa bibliothèque, et la figurine qui racontera */}
              <div className={t(7, "s6")} data-histoire-demo={a("d") ? "demain" : "1"}>
                <div className="tete6">
                  <b>{P.momentsForts}</b>
                  <small>{P.momentsFortsSous}</small>
                </div>
                <div className="vedette">
                  <div className="mini">
                    <Rond f={elle} t={72} e="rire" />
                    <Rond f={lui} t={72} e="rire" classe="chevauche" />
                    <span className="play">▶</span>
                  </div>
                  <div className="tx">
                    <b>
                      {P.quiARaison.replace("⚔️ ", "")}
                      <br />
                      {P.sujetCourt}
                    </b>
                    <small>
                      {P.nEpisodes(1)} · {P.avecQui(lui.prenom)}
                    </small>
                    <span className="pill">{P.vousDeux}</span>
                    <span className="pill rose">{P.revoirLEp}</span>
                  </div>
                </div>
                <div className="cats">
                  {P.categories.map((x, i) => (
                    <span key={x} className={`pill${i === 0 ? " rose" : ""}`}>
                      {x}
                    </span>
                  ))}
                </div>
                {[
                  [b, 2],
                  [c, 1],
                ].map(([f, n], i) => (
                  <div key={i} className={`serie x${i + 1}`} style={{ top: 280 + i * 72 }}>
                    <span className="duo">
                      <Rond f={elle} t={44} e={i ? "rire" : null} />
                      <Rond f={f as FigurineDemo} t={44} e="rire" classe="chevauche" />
                    </span>
                    <span>
                      <b>{P.et(elle.prenom, (f as FigurineDemo).prenom)}</b>
                      <small>
                        {P.nEpisodes(n as number)} · {P.vousDeux}
                      </small>
                    </span>
                    <span className="fl">›</span>
                  </div>
                ))}
                <div className="narre" data-demain-demo>
                  <span className="nfig">
                    <FigDemo f={elle} h={106} e={null} />
                  </span>
                  <div>
                    <p>
                      <Mots texte={P.demain} dit={a("d")} ms={2600} />
                    </p>
                  </div>
                </div>
              </div>

              {/* 8 · sa figurine en vidéo : elle se filme là où elle est (la caméra de derrière, comme « ＋ Créer »), c'est sa
                  figurine qui parle, par-dessus, avec ses expressions ; ses amis réagissent comme dans l'appli (4 décembre au
                  soir, le propriétaire : « le background devrait être l'endroit qu'elle filme ») */}
              <div className={t(8, "s7")} data-video-figurine-demo={a("c") ? "postee" : a("f") ? "prete" : "0"}>
                <div className="cam">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="lieu" src={LIEU_VIDEO} alt="" draggable={false} data-lieu-demo />
                  <span className="voile" />
                  <span className="pill rec">
                    <i />
                    {P.rec}
                  </span>
                  <span className="pill ma">{P.maFigurine}</span>
                  <div className="cfig" style={{ marginLeft: -Math.round((330 * elle.ratio) / 2) }}>
                    <FigDemo f={elle} h={330} e={a("e3") ? "rire" : a("e2") ? "surprise" : a("e1") ? "rire" : "sourire"} />
                  </div>
                  <div className="rxs">
                    {(
                      [
                        [lui, "😂", "r1"],
                        [b, "❤️", "r2"],
                        [d, "👏", "r3"],
                      ] as const
                    ).map(([f, e, cle]) => (
                      <span key={cle} className={`rxl${a(cle) ? " vu" : ""}`} data-reaction-video-demo={a(cle) ? f.id : undefined}>
                        <Rond f={f} t={30} e="rire" />
                        <b>{P.reagit(f.prenom)}</b>
                        <i>{e}</i>
                      </span>
                    ))}
                  </div>
                  {a("r1") &&
                    ["❤️", "😂", "👏", "❤️", "😂", "🔥", "❤️"].map((x, i) => (
                      <span key={i} className="flotte" style={{ right: 14 + (i % 3) * 18, animationDelay: `${i * 0.34}s` }}>
                        {x}
                      </span>
                    ))}
                  <span className="voix va">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <p className="st">
                    <Mots texte={P.ditFigurine} dit={a("dit")} ms={2400} />
                  </p>
                </div>
                <div className={`feuille${a("f") ? " vu" : ""}`}>
                  <h4>{P.prete}</h4>
                  <p>{P.preteSous}</p>
                  <div className="envoi">
                    {[lui, b, c].map((f) => (
                      <span key={f.id}>
                        <Rond f={f} t={46} />
                        {f.prenom}
                      </span>
                    ))}
                  </div>
                  <span className="poster" ref={ref("poster")} data-poster-demo>
                    {a("c") ? P.postee : P.poster}
                  </span>
                  <div className="grille">
                    {P.ailleurs.map((x) => (
                      <span key={x} className="pill">
                        {x}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* 9 · le grand final « En vrai », façon story (refait le 4 décembre au soir, le propriétaire : « plus fun et plus
                  moderne ») : ce qu'ils ont partagé vole de l'un à l'autre, leur cœur grandit (une lueur, jamais un chiffre) ;
                  la bande se forme, en selfie de groupe ; le néon de leur passion s'allume ; sa figurine les invite, comme
                  une notification (entre adultes, lieu public, l'accord de chacun) ; chacun tamponne « J'en suis » ; au café,
                  ils trinquent ; la photo souvenir, en figurines (jamais de vrais visages) ; le tampon de l'épisode fort */}
              <div className={t(9, "sV")} data-vrai-demo={a("ep") ? "episode" : a("photo") ? "photo" : a("rdv") ? "table" : a("inv") ? "proposition" : a("p") ? "passion" : a("l1") ? "lien" : "0"}>
                <div className="groupe">
                  <span className="neon" data-neon-demo>
                    <b>{P.passion}</b>
                    <small>{P.passionSous}</small>
                  </span>
                  <span className={`coeur${a("l1") ? " chaud" : ""}`}>💗</span>
                  {P.partages.map((x, i) => (
                    <span key={x} className={`vole${i % 2 ? " retour" : ""}`} style={{ animationDelay: `${0.2 + i * 0.75}s` }}>
                      {x}
                    </span>
                  ))}
                  <span className="pill casting">{P.casting}</span>
                  {[c, lui, elle, b, d].map((f, i) => {
                    const duo = f === elle ? DUO_VRAI.elle : f === lui ? DUO_VRAI.lui : null;
                    const [x, y] = a("l2") || !duo ? BANDE_VRAI[i] : duo;
                    const n = [1, 2, 0, 3, 4][i];
                    return (
                      <span
                        key={f.id}
                        className={`membre${f === elle ? " moi" : f === lui ? " lui" : ""}${duo || a("l2") ? " vu" : ""}`}
                        style={{ left: x, top: y, transitionDelay: duo ? "0s" : `${n * 0.12}s` }}
                        data-membre-demo={f.id}
                      >
                        <Rond f={f} t={f === elle ? 112 : f === lui ? 92 : 70} e={a("p") ? "rire" : f === elle || f === lui ? "sourire" : null} />
                        <small>{f.prenom}</small>
                        {n > 0 && <span className={`tampon${a(`j${n}`) ? " vu" : ""}`}>✓</span>}
                      </span>
                    );
                  })}
                  {a("j4") &&
                    ["🎉", "✨", "🎊", "✨", "🎉", "💫", "🎊", "✨"].map((x, i) => (
                      <span key={i} className="confetti" style={{ ["--a" as string]: `${i * 45}deg` } as CSSProperties}>
                        {x}
                      </span>
                    ))}
                  <div className="push" data-invitation-demo>
                    <Rond f={elle} t={40} e="sourire" />
                    <span className="txt">
                      <small>
                        <b>{P.clikme}</b> · {P.maintenant}
                      </small>
                      <b>{P.enVrai}</b>
                      <span>{P.propose}</span>
                      <em>{P.conditions}</em>
                      <span className={`pill jensuis${a("j1") ? " plein" : ""}`}>{P.jEnSuis}</span>
                    </span>
                  </div>
                </div>
                <div className="cafe">
                  <span className="pill lieu">{P.cafe}</span>
                  {[lui, b, elle, c, d].map((f, i) => (
                    <Assise key={f.id} f={f} h={124} e={a("rdv") ? (i % 2 ? "sourire" : "rire") : null} classe={`attable${f === elle ? " moi" : ""}`} style={{ left: [44, 118, 195, 272, 346][i], marginLeft: -Math.round((124 * f.ratio) / 2) }} />
                  ))}
                  <span className="plateau">
                    <i>☕</i>
                    <i>🥤</i>
                    <i>☕</i>
                    <i>🍰</i>
                  </span>
                  <span className="trinque">🥂</span>
                </div>
                <span className="flash" />
                <div className="polaroid" data-photo-demo>
                  <div className="cadre">
                    {[lui, b, elle, c, d].map((f) => (
                      <Rond key={f.id} f={f} t={52} e="rire" />
                    ))}
                  </div>
                  <small>{P.photo}</small>
                </div>
                <div className="fort" data-episode-fort-demo>
                  <span className="duo">
                    <Rond f={elle} t={40} e="rire" />
                    <Rond f={lui} t={40} e="rire" classe="chevauche" />
                    <Rond f={b} t={40} e="rire" classe="chevauche" />
                  </span>
                  <span>
                    <b>{P.episodeFort}</b>
                    <small>{P.episodeFortSous(`${lui.prenom}, ${b.prenom}, ${c.prenom} et ${d.prenom}`)}</small>
                  </span>
                </div>
              </div>

              {/* la fin : « Ta vie sociale devient une série. » */}
              <div className={t(10, "s8")}>
                <div className="halo" />
                <div className="ffig">
                  <FigDemo f={elle} h={385} e="sourire" />
                </div>
                <h3 className="bd-serie">{P.fin}</h3>
              </div>
            </div>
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

        {/* (4 décembre 2026, le propriétaire : pas de « Créer ma figurine » ni « J'ai déjà une figurine » pendant la démo,
            « Passer » y mène ; seulement à la fin, « À toi ! ») */}
        {s.etape >= ETAPES_DEMO.length && (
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
.bd-pablito-grand{width:118px;height:118px;border-radius:50%;overflow:hidden;border:4px solid #FF2E9A;background:#261b16;box-shadow:0 0 0 8px rgba(255,46,154,.16)}
.bd-pablito-grand img,.bd-pablito img{width:100%;height:100%;object-fit:cover;object-position:50% 12%;max-width:none}
.bd-depart-titre{margin:0;max-width:320px;font-size:26px;line-height:1.1;font-weight:900;letter-spacing:-.03em}
.bd-regarder{min-height:54px;padding:0 26px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:18px;box-shadow:0 10px 28px rgba(255,46,154,.4);cursor:pointer}
.bd-pablito{right:10px;bottom:10px;z-index:11;width:48px;height:48px;border-radius:50%;overflow:visible;border:3px solid #FF2E9A;background:#261b16;box-shadow:0 0 0 6px rgba(255,46,154,.16),0 10px 24px -8px rgba(0,0,0,.7)}
.bd-pablito img{border-radius:50%}
.bd-pablito i{position:absolute;left:-30px;top:14px;padding:2px 6px;border-radius:999px;background:#FFF4E6;font-size:13px;font-style:normal;opacity:.5}
.bd-pablito.parle i{opacity:1}
.bd-doigt{z-index:12;width:34px;height:34px;margin:-6px 0 0 -10px;font-size:30px;line-height:1;pointer-events:none;transition:left .7s cubic-bezier(.4,.1,.3,1),top .7s cubic-bezier(.4,.1,.3,1);filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}
.bd-onde{position:absolute;left:4px;top:-2px;width:26px;height:26px;border-radius:50%;border:3px solid #fff;opacity:0;animation:bd-tape .5s ease-out}
.bd-bas{display:grid;gap:4px;padding:8px 16px 12px;z-index:6}
.bd-creer{min-height:50px;border:0;border-radius:999px;background:#FF2E9A;color:#fff;font:inherit;font-weight:800;font-size:17px;box-shadow:0 10px 28px rgba(255,46,154,.38);cursor:pointer}
.bd-scene[data-temps="fin"]~.bd-bas .bd-creer{animation:bd-appel 1s ease-in-out infinite alternate}
.bd-deja,.bd-revoir{min-height:38px;border:0;background:none;color:#FFF4E6;font:inherit;font-weight:700;font-size:14px;text-decoration:underline;text-underline-offset:3px;opacity:.88;cursor:pointer}
.bd-revoir{text-decoration:none;color:#CDB8A4;font-size:13px}
.bd-passer:focus-visible,.bd-creer:focus-visible,.bd-deja:focus-visible,.bd-revoir:focus-visible,.bd-regarder:focus-visible{outline:2px solid #FFF4E6;outline-offset:3px}
@keyframes bd-rit{to{transform:translateY(-5px) rotate(-4deg)}}
@keyframes bd-pop2{from{transform:scale(0)}}
@keyframes bd-pouf{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.6)}}
@keyframes bd-tape{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(1.6)}}
@keyframes bd-appel{to{transform:scale(1.03);box-shadow:0 10px 30px rgba(255,46,154,.6)}}
@media (prefers-reduced-motion:reduce){.bd *{animation:none!important;transition:none!important}}
.bd-phrase{animation:bd-entre .45s ease-out}
@keyframes bd-entre{from{opacity:0;transform:translateY(8px)}}
.bd-depart{inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:0 20px;text-align:center}
.bd-stage{left:50%;top:0;width:390px;height:572px;transform-origin:50% 0}
.bd-stage *{box-sizing:border-box}
.bd-stage .pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:6px 11px;font-size:12px;font-weight:700;background:#1f1714;border:1px solid rgba(255,196,140,.16);color:#FFF4E6;white-space:nowrap}
.bd-stage .pill.rose{border-color:#FF2E9A}.bd-stage .pill.bleu{border-color:#7AA2FF}.bd-stage .pill.plein{background:#FF2E9A;border-color:#FF2E9A;color:#fff}
.bd-t{position:absolute;inset:0;opacity:0;pointer-events:none;transform:scale(1.04);transition:opacity .28s,transform .4s cubic-bezier(.3,1.2,.5,1)}
.bd-t.on{opacity:1;transform:none}
.bd-t>*{position:absolute}
.bd-mots span{opacity:.18;transition:opacity .25s}.bd-mots.dit span{opacity:1}
.bd-fs{position:absolute;bottom:22px;transform-origin:50% 100%;transition:transform .5s cubic-bezier(.3,1.5,.5,1)}
.bd-fs .bd-fig{position:absolute;left:0;bottom:0}
.bd-buste{position:absolute;inset:0}
.bd-buste img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 18%}
.bd-stage .voix{display:flex;gap:3px;align-items:center;height:22px}.bd-stage .voix i{width:3px;border-radius:2px;background:currentColor;height:30%}
.bd-stage .voix.rose{color:#FF2E9A}.bd-stage .voix.bleu{color:#7AA2FF}
.parle .voix i,.bd-stage .voix.va i{animation:bd-onde-v .9s ease-in-out infinite}
.bd-stage .voix i:nth-child(2){animation-delay:-.2s}.bd-stage .voix i:nth-child(3){animation-delay:-.5s}.bd-stage .voix i:nth-child(4){animation-delay:-.1s}.bd-stage .voix i:nth-child(5){animation-delay:-.7s}.bd-stage .voix i:nth-child(6){animation-delay:-.35s}.bd-stage .voix i:nth-child(7){animation-delay:-.6s}
@keyframes bd-onde-v{0%,100%{height:25%}50%{height:100%}}
@keyframes bd-halo{0%{box-shadow:0 0 0 0 rgba(255,46,154,.45)}100%{box-shadow:0 0 0 14px rgba(255,46,154,0)}}
@keyframes bd-respire{50%{transform:scale(1.04)}}
@keyframes bd-sautille{50%{transform:translateY(-6px)}}
@keyframes bd-non{25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}
@keyframes bd-flotte{50%{transform:translateY(-5px)}}
.bd-stage .feuille{left:0;right:0;bottom:-10px;height:300px;border-radius:24px 24px 0 0;background:#211814;border-top:1px solid rgba(255,196,140,.16);padding:16px;transform:translateY(110%);transition:transform .55s cubic-bezier(.3,1.1,.4,1),opacity .25s;z-index:8;box-shadow:0 -20px 40px -10px rgba(0,0,0,.8)}
.bd-stage .feuille{opacity:0}
.bd-stage .feuille.vu{transform:none;opacity:1}
.bd-stage .feuille h4{margin:0 0 6px;font-size:16px}.bd-stage .feuille p{margin:0 0 10px;font-size:12px;color:#CDB8A4}
.bd-stage .grille{display:flex;flex-wrap:wrap;gap:6px}
/* 1 · le matin */
.s1 .photo{left:85px;top:26px;width:220px;padding:10px 10px 34px;background:#FFF4E6;border-radius:6px;box-shadow:0 20px 40px -14px rgba(0,0,0,.9);transform:rotate(-4deg) scale(.92);opacity:0;transition:all .9s cubic-bezier(.5,0,.2,1)}
.s1 .photo img{display:block;width:100%;height:250px;object-fit:cover;border-radius:3px;filter:saturate(.85)}
.s1 .photo small{position:absolute;left:12px;bottom:9px;font-size:13px;font-weight:700;color:#5a4636}
.s1.a .photo{opacity:1;transform:rotate(-4deg) scale(1)}
.s1.b .photo{transform:translate(-119px,209px) rotate(-6deg) scale(.56);opacity:.95}
.s1 .halo{left:63%;top:306px;width:300px;height:80px;margin-left:-150px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,46,154,.45),transparent);opacity:0;transition:opacity .8s .2s}
.s1 .fig{left:63%;top:6px;transform:translate(-50%,40px) scale(.85);opacity:0;transition:all .8s cubic-bezier(.3,1.4,.5,1) .15s}
.s1.b .fig{opacity:1;transform:translateX(-50%)}.s1.b .halo{opacity:1}
.s1 .pouf{left:63%;top:160px;width:20px;height:20px;margin-left:-10px;border-radius:50%;border:2px solid rgba(255,244,230,.7);opacity:0}
.s1.b .pouf{animation:bd-pouf2 .8s ease-out}
@keyframes bd-pouf2{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(16)}}
.s1 .nom{left:63%;top:352px;transform:translateX(-50%);border-color:#FF2E9A;opacity:0;transition:opacity .5s .7s}
.s1.b .nom{opacity:1}
.s1 .avant{left:12px;top:478px;width:130px;text-align:center;font-size:11.5px;font-weight:700;color:#CDB8A4;opacity:0;transition:opacity .4s .9s}
.s1.b .avant{opacity:1}
.s1 .libre{left:160px;right:14px;top:402px;margin:0;font-size:15px;line-height:1.3;color:#CDB8A4;text-align:right;opacity:0;transform:translateY(8px);transition:all .5s 1.2s}
.s1.b .libre{opacity:1;transform:none}.s1 .libre b{color:#FFF4E6}
/* 2 · les passions */
.sP .themes{left:14px;right:14px;top:0;display:flex;flex-wrap:wrap;gap:7px}
.sP .themes small{flex-basis:100%;font-size:11px;font-weight:700;color:#CDB8A4}
.sP .th{font-size:13px;padding:8px 12px;transition:all .35s cubic-bezier(.3,1.5,.5,1)}
.sP .th.pris{background:#FF2E9A;border-color:#FF2E9A;color:#fff;transform:scale(1.06)}
.sP .fil{left:14px;right:14px;top:110px;height:440px;overflow:hidden;border-radius:22px}
.sP .rail{position:absolute;left:0;right:0;top:0;transition:transform .8s cubic-bezier(.5,0,.2,1)}
.sP .vcarte{position:relative;height:300px;margin-bottom:14px;border-radius:22px;overflow:hidden;border:1px solid rgba(255,196,140,.16);background:#000}
.sP .vcarte img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;opacity:.85}
.sP .vcarte b{position:absolute;left:14px;right:110px;bottom:16px;font-size:18px;line-height:1.15;font-weight:900;text-shadow:0 2px 10px rgba(0,0,0,.8)}
.sP .vcarte .lec{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font-size:18px}
.sP .rx2{position:absolute;right:120px;top:20px;font-size:18px;background:#FFF4E6;border-radius:999px;padding:3px 9px;transform:scale(0);transition:transform .4s cubic-bezier(.3,1.6,.5,1)}
.sP .rx2.vu{transform:scale(1)}
.sP .bd-fs{z-index:5}.sP .bd-fs.vit{animation:bd-sautille .5s ease-in-out 2}
/* 3 · la vidéo et la salle */
.s2 .tele{left:16px;right:16px;top:0;height:202px;border-radius:16px;overflow:hidden;background:#000}
.s2 .tele img,.s2 .tele iframe{position:absolute;inset:0;width:100%;height:100%;max-width:none;border:0;object-fit:cover}
.s2.on .tele img{animation:bd-ken 9s linear forwards}
@keyframes bd-ken{to{transform:scale(1.1)}}
.s2 .barre{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.22)}
.s2 .barre i{position:absolute;left:0;top:0;bottom:0;width:0;background:#FF2E9A}
.s2.on .barre i{animation:bd-lit 8s linear forwards}
@keyframes bd-lit{to{width:78%}}
.s2 .repere{position:absolute;left:46%;bottom:6px;font-size:16px;transform:translate(-50%,6px) scale(0);transition:transform .4s cubic-bezier(.3,1.6,.5,1)}
.s2.b .repere{transform:translate(-50%,0) scale(1)}
.s2 .titre,.sS .titre{left:18px;right:18px;top:212px;display:flex;justify-content:space-between;align-items:center}
.s2 .titre b,.sS .titre b{font-size:14px}.s2 .titre small,.sS .titre small{display:block;font-size:11.5px;color:#CDB8A4;font-weight:600}
.s2 .salon,.sS .salon{left:12px;right:12px;top:256px;height:226px;border-radius:22px;background:radial-gradient(80% 60% at 50% 100%,rgba(255,46,154,.12),transparent 70%),linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,0));border:1px solid rgba(255,196,140,.16)}
.s2 .salon>small,.sS .salon>small{position:absolute;left:14px;top:10px;font-size:11px;font-weight:700;color:#CDB8A4}
.s2 .salon .bd-fs,.sS .salon .bd-fs{bottom:26px}
.bd-fauteuil{position:absolute;left:-14%;right:-14%;bottom:-6px;height:62%;z-index:-1;pointer-events:none}
.bd-fauteuil i{position:absolute;display:block}
.bd-fauteuil .dos{left:12%;right:12%;top:0;height:64%;border-radius:16px 16px 8px 8px;background:linear-gradient(180deg,#7d3654,#5a2239)}
.bd-fauteuil .assise{left:6%;right:6%;bottom:0;height:44%;border-radius:10px;background:linear-gradient(180deg,#8e4062,#612641)}
.bd-fauteuil .bras{bottom:0;width:20%;height:62%;border-radius:10px;background:linear-gradient(180deg,#6a2a45,#4a1b30)}
.bd-fauteuil .bras.g{left:0}.bd-fauteuil .bras.d{right:0}
.s2 .bd-fs,.sS .bd-fs{z-index:1}.s2 .bd-fs.moi,.sS .bd-fs.moi{z-index:2}
.s2 .bd-fs.gr{transform:scale(1.28);z-index:4}
.s2 .bd-fs.gr2{transform:scale(1.1) translateY(-4px)}
.s2 .bd-fs.vit{animation:bd-sautille .5s ease-in-out 3}
.s2 .nomf,.sS .nomf{position:absolute;left:50%;bottom:-18px;transform:translateX(-50%);font-size:11px;font-weight:700;color:#CDB8A4;white-space:nowrap}
.s2 .nomf.moi,.sS .nomf.moi{color:#FFF4E6}
.s2 .pancarte-d{position:absolute;left:0;right:0;top:-4px;height:0;opacity:0;transform:scale(.4);transform-origin:50% 100%;transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .25s}
.s2 .gr .pancarte-d{opacity:1;transform:scale(.85)}
.s2 .cible-elle{position:absolute;left:150px;bottom:70px;width:50px;height:50px}
.s2 .emo{left:16px;right:16px;top:494px;display:flex;justify-content:space-between}
.s2 .emo span{width:44px;height:40px;border-radius:12px;background:#1f1714;border:1px solid rgba(255,196,140,.16);display:flex;align-items:center;justify-content:center;font-size:18px;transition:all .3s}
.s2 .emo span.pris{border-color:#FF2E9A;background:rgba(255,46,154,.16)}
/* 3 · les grands moments (v7.5) : elle quitte son fauteuil et prend la scène, les autres s'assombrissent et se penchent */
.s2 .salon{transition:transform .2s}
.s2 .salon.tremble{animation:bd-secoue .5s ease-in-out 2}
@keyframes bd-secoue{20%{transform:translate(-4px,1px)}40%{transform:translate(4px,-1px)}60%{transform:translate(-3px,0)}80%{transform:translate(3px,1px)}}
.s2 .bd-fs .bd-fig{transform-origin:50% 100%;transition:transform .6s cubic-bezier(.3,1.4,.5,1),filter .4s}
.s2 .bd-fs.scene{z-index:6}
.s2 .bd-fs.scene .bd-fig{transform:translateY(-46px) scale(1.7);animation:bd-sautille2 .55s ease-in-out .6s 4}
@keyframes bd-sautille2{50%{translate:0 -7px}}
.s2 .salon.gm .bd-fs:not(.scene) .bd-fig{filter:brightness(.45) saturate(.7)}
.s2 .salon.gm .bd-fs.gauche:not(.scene) .bd-fig{transform:rotate(7deg)}
.s2 .salon.gm .bd-fs.droite:not(.scene) .bd-fig{transform:rotate(-7deg)}
.s2 .aura{position:absolute;left:50%;top:-150px;width:230px;height:230px;margin-left:-115px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,194,61,.55),rgba(255,96,64,.18) 60%,transparent);opacity:0;transform:scale(.4);transition:opacity .4s,transform .6s cubic-bezier(.3,1.4,.5,1);z-index:-2;pointer-events:none}
.s2 .scene .aura{opacity:1;transform:none;animation:bd-respire 1.6s ease-in-out infinite}
.s2 .jail{position:absolute;left:50%;top:-40px;font-size:22px;opacity:0;pointer-events:none}
.s2 .scene .jail{animation:bd-jaillit 1.5s ease-out infinite}
@keyframes bd-jaillit{0%{opacity:0;transform:translate(-50%,0) scale(.5)}15%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--x) * 3),-120px) scale(1.25) rotate(14deg)}}
.s2 .gmb{position:absolute;left:50%;top:-50px;z-index:7;white-space:nowrap;font-size:12px;font-weight:900;letter-spacing:.01em;color:#2a1a10;background:#FFF4E6;border:3px solid;border-radius:14px;padding:3px 8px;transform:translate(-50%,8px) scale(0);transform-origin:50% 100%;transition:transform .4s cubic-bezier(.3,1.7,.5,1)}
.s2 .gmb.vu{transform:translate(-50%,0) scale(1)}
.s2 .gmb.grand{top:-172px;font-size:24px;padding:5px 14px;border-radius:18px;transform:translate(-50%,8px) scale(0) rotate(-4deg)}
.s2 .gmb.grand.vu{transform:translate(-50%,0) scale(1) rotate(-4deg)}
.s2 .gmb::after{content:"";position:absolute;left:50%;bottom:-8px;margin-left:-6px;border:6px solid transparent;border-top-color:inherit;border-bottom:0}
.s2 .bd-fs.gr2{transform:none}
.s2 .bd-fs.gr2 .bd-fig{transform:scale(1.12) translateY(-4px)}
.s2 .bd-fs.choc .bd-fig{transform:scale(1.12) translateY(-8px);animation:bd-bondit .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes bd-bondit{0%{translate:0 0}40%{translate:0 -16px}100%{translate:0 0}}
.s2 .rayons{position:absolute;left:50%;top:-30px;width:150px;height:150px;margin-left:-75px;border-radius:50%;background:repeating-conic-gradient(rgba(167,139,255,.55) 0 8deg,transparent 8deg 24deg);-webkit-mask-image:radial-gradient(closest-side,transparent 30%,#000 45%,transparent 100%);mask-image:radial-gradient(closest-side,transparent 30%,#000 45%,transparent 100%);opacity:0;transform:scale(.3);transition:opacity .3s,transform .5s cubic-bezier(.3,1.4,.5,1);z-index:-2;pointer-events:none}
.s2 .choc .rayons{opacity:1;transform:scale(1);animation:bd-tourne 6s linear infinite}
@keyframes bd-tourne{to{rotate:360deg}}
.s2 .bd-fs.colere .bd-fig{transform:scale(1.08);animation:bd-tremble .12s linear 14}
@keyframes bd-tremble{25%{translate:-2px 0}75%{translate:2px 0}}
.s2 .bd-fs.gr .bd-fig{transform:scale(1.2)}
.s2 .bd-fs.gr{transform:none;z-index:4}
.s2 .gr .pancarte-d{opacity:1;transform:scale(.85)}
.s2 .pancarte-d{top:-22px}
.s2 .aussi{position:absolute;left:10px;top:6px;transform:translateY(6px);opacity:0;transition:all .4s;z-index:5;font-size:11px;padding:5px 9px;border-color:#FFC23D}
.s2.c .aussi{opacity:1;transform:none}
.s2.c .salon>small{opacity:0}
.s2 .salon>small{transition:opacity .3s}
.s2 .choc .gmb{top:-84px}
.s2 .colere .gmb{margin-left:26px;font-size:11px}
.s2 .emo span{width:52px}
/* 2 bis · elle prend place : la carte du fil s'ouvre en grand, la salle apparaît, les fauteuils se remplissent */
.sS .carteS{left:34px;right:34px;top:34px;height:300px;border-radius:22px;overflow:hidden;background:#000;border:1px solid rgba(255,196,140,.16);z-index:3;transition:all .8s cubic-bezier(.5,0,.2,1)}
.sS .carteS img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;opacity:.85}
.sS .carteS b{position:absolute;left:14px;right:14px;bottom:16px;font-size:18px;line-height:1.15;font-weight:900;text-shadow:0 2px 10px rgba(0,0,0,.8);transition:opacity .3s}
.sS .carteS .lec{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px;border-radius:50%;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;font-size:18px;transition:opacity .3s}
.sS.ouvre .carteS{left:16px;right:16px;top:0;height:202px;border-radius:16px}
.sS.ouvre .carteS b,.sS.ouvre .carteS .lec{opacity:0}
.sS .titre{opacity:0;transition:opacity .4s .5s}
.sS.ouvre .titre{opacity:1}
.sS .salon{opacity:0;transform:translateY(40px);transition:opacity .5s,transform .6s cubic-bezier(.3,1.2,.5,1)}
.sS.s .salon{opacity:1;transform:none}
.sS .place .bd-fig,.sS .place .nomf{opacity:0;transition:opacity .3s,transform .5s cubic-bezier(.3,1.6,.5,1)}
.sS .place .bd-fig{transform:translateY(-34px) scale(.7);transform-origin:50% 100%}
.sS .place.vu .bd-fig,.sS .place.vu .nomf{opacity:1}
.sS .place.vu .bd-fig{transform:none}
.sS .place.moi .bd-fig{transform:translateY(-120px) scale(1.1)}
.sS .place.moi.vu .bd-fig{transform:none;transition:opacity .2s,transform .7s cubic-bezier(.3,1.8,.5,1)}
.sS .place.moi::before{content:"";position:absolute;left:50%;bottom:-12px;width:120px;height:40px;margin-left:-60px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,46,154,.5),transparent);opacity:0;transition:opacity .5s .4s;z-index:-2}
.sS .place.moi.vu::before{opacity:1}
.sS .prend{position:absolute;left:50%;top:6px;transform:translate(-50%,8px);opacity:0;transition:all .4s;border-color:#FF2E9A;z-index:5}
.sS.prend .prend{opacity:1;transform:translate(-50%,0)}
.sS .salon>small{transition:opacity .3s}
.sS.prend .salon>small{opacity:0}
/* 9 · le grand final « En vrai », façon story */
.sV .groupe{left:0;right:0;top:0;height:480px;transition:opacity .35s,transform .45s,filter .45s}
.sV.rdv .groupe{opacity:0;transform:scale(1.25);filter:blur(8px)}
.sV .neon{position:absolute;left:50%;top:22px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;opacity:.08;transition:opacity .2s}
.sV .neon b{font-size:40px;font-weight:900;letter-spacing:.02em;text-transform:uppercase;color:#FFE9A8;white-space:nowrap}
.sV .neon small{margin-top:2px;font-size:12px;font-weight:700;color:#FFD3EA}
.sV.p .neon{opacity:1;animation:bd-neon 1.1s steps(1) 1}
.sV.p .neon b{text-shadow:0 0 6px #FFC23D,0 0 18px #FF8A3D,0 0 34px #FF2E9A,0 0 60px rgba(255,46,154,.6)}
@keyframes bd-neon{0%{opacity:.1}12%{opacity:1}22%{opacity:.25}32%{opacity:1}46%{opacity:.4}56%,100%{opacity:1}}
.sV .coeur{position:absolute;left:195px;top:214px;font-size:30px;transform:translate(-50%,-50%) scale(0);transition:transform .5s cubic-bezier(.3,1.7,.5,1),opacity .3s;filter:drop-shadow(0 0 14px rgba(255,79,163,.9))}
.sV.a .coeur{transform:translate(-50%,-50%) scale(.8)}
.sV .coeur.chaud{transform:translate(-50%,-50%) scale(1.6);animation:bd-bat 1s ease-in-out infinite}
@keyframes bd-bat{50%{scale:1.15}}
.sV.l2 .coeur{opacity:0}
.sV .vole{position:absolute;left:112px;top:150px;font-size:12px;font-weight:800;padding:5px 10px;border-radius:999px;background:#FFF4E6;color:#2a1a10;white-space:nowrap;opacity:0;transform:translate(-50%,0)}
.sV.a .vole{animation:bd-vole-a 1.4s cubic-bezier(.4,.1,.3,1) both}
.sV.a .vole.retour{animation-name:bd-vole-r}
@keyframes bd-vole-a{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}15%{opacity:1}50%{transform:translate(32px,-46px) scale(1.05) rotate(-4deg)}85%{opacity:1}100%{opacity:0;transform:translate(118px,6px) scale(.7)}}
@keyframes bd-vole-r{0%{opacity:0;transform:translate(118px,10px) scale(.6)}15%{opacity:1}50%{transform:translate(32px,-46px) scale(1.05) rotate(4deg)}85%{opacity:1}100%{opacity:0;transform:translate(-50%,6px) scale(.7)}}
.sV.l2 .vole{display:none}
.sV .casting{position:absolute;left:50%;top:330px;transform:translate(-50%,10px) rotate(-3deg) scale(.6);opacity:0;transition:all .45s cubic-bezier(.3,1.7,.5,1);border-color:#FF2E9A;font-size:13px}
.sV.l2 .casting{opacity:1;transform:translate(-50%,0) rotate(-3deg)}
.sV.inv .casting{opacity:0}
.sV .membre{position:absolute;display:flex;flex-direction:column;align-items:center;gap:3px;transform:translate(-50%,-50%) scale(0);transition:left .6s cubic-bezier(.5,0,.2,1),top .6s cubic-bezier(.5,0,.2,1),transform .5s cubic-bezier(.3,1.6,.5,1)}
.sV.a .membre.vu{transform:translate(-50%,-50%)}
.sV.l2 .membre.lui{transform:translate(-50%,-50%) scale(.82)}
.sV.p .membre .bd-rond{animation:bd-sautille .7s ease-in-out infinite}
.sV.p .membre:nth-child(odd) .bd-rond{animation-delay:-.35s}
.sV .membre .bd-rond{border:3px solid #FF6FA8;box-shadow:0 0 22px -4px rgba(255,111,168,.8)}
.sV .membre.moi .bd-rond{border:4px solid #FF2E9A;box-shadow:0 0 0 6px rgba(255,46,154,.16),0 0 34px -4px rgba(255,46,154,.85)}
.sV .membre small{font-size:11.5px;font-weight:800;color:#FFF4E6;text-shadow:0 1px 6px rgba(0,0,0,.8)}
.sV .tampon{position:absolute;right:-6px;top:-6px;width:26px;height:26px;border-radius:50%;background:#2e7d4f;border:2px solid #120c09;color:#fff;font-size:13px;font-weight:900;display:flex;align-items:center;justify-content:center;transform:scale(0) rotate(-40deg);transition:transform .35s cubic-bezier(.3,1.9,.5,1)}
.sV .tampon.vu{transform:none}
.sV .confetti{position:absolute;left:195px;top:214px;font-size:22px;pointer-events:none;animation:bd-confetti 1.3s ease-out forwards}
@keyframes bd-confetti{0%{opacity:1;transform:translate(-50%,-50%) rotate(var(--a)) translateY(0) scale(.5)}100%{opacity:0;transform:translate(-50%,-50%) rotate(var(--a)) translateY(-150px) scale(1.2)}}
.sV .push{position:absolute;left:12px;right:12px;top:352px;display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:22px;background:rgba(38,27,22,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,196,140,.22);box-shadow:0 22px 44px -16px rgba(0,0,0,.9),0 0 30px -10px rgba(255,46,154,.6);opacity:0;transform:translateY(-40px) scale(.92);transition:all .5s cubic-bezier(.3,1.4,.5,1)}
.sV.inv .push{opacity:1;transform:none}
.sV .push .txt{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}
.sV .push small{font-size:11px;color:#CDB8A4}.sV .push small b{color:#FFF4E6;font-weight:900}
.sV .push .txt>b{font-size:15px;line-height:1.15;font-weight:900}
.sV .push .txt>span{font-size:12px;font-weight:600}
.sV .push em{font-style:normal;font-size:11px;line-height:1.25;color:#FFF4E6;opacity:.8}
.sV .jensuis{align-self:flex-start;margin-top:6px;border-color:#2e7d4f;font-size:12px;padding:6px 10px}
.sV .jensuis.plein{background:#2e7d4f;color:#fff}
.sV .cafe{left:0;right:0;top:40px;height:330px;opacity:0;transform:scale(.82);filter:blur(8px);transition:opacity .4s,transform .55s cubic-bezier(.3,1.2,.5,1),filter .45s}
.sV.rdv .cafe{opacity:1;transform:none;filter:none}
.sV.photo .cafe{filter:brightness(.55)}
.sV .cafe::before{content:"";position:absolute;left:10px;right:10px;top:0;bottom:0;border-radius:24px;background:radial-gradient(60% 50% at 30% 20%,rgba(245,162,58,.3),transparent 70%),radial-gradient(50% 40% at 80% 25%,rgba(255,46,154,.2),transparent 70%),linear-gradient(180deg,#2a1d18,#160f0c);border:1px solid rgba(255,196,140,.16)}
.sV .lieu{position:absolute;z-index:4;left:50%;top:14px;transform:translateX(-50%);border-color:#F5A23A}
.sV .attable{bottom:80px;opacity:0;transform:translateY(16px)}
.sV.rdv .attable{opacity:1;transform:none;transition:transform .5s cubic-bezier(.3,1.5,.5,1) .15s,opacity .3s .15s}
.sV.rdv .attable .bd-fig{animation:bd-sautille 1.1s ease-in-out infinite}
.sV .attable.moi{z-index:2}
.sV .plateau{position:absolute;left:24px;right:24px;bottom:46px;height:62px;border-radius:14px 14px 24px 24px;background:linear-gradient(180deg,#8a5a3c,#5a3826);box-shadow:0 14px 24px -10px rgba(0,0,0,.8);display:flex;justify-content:space-around;align-items:flex-start;padding-top:2px;z-index:3}
.sV .plateau i{font-style:normal;font-size:20px;transform:translateY(-12px)}
.sV .trinque{position:absolute;left:50%;top:96px;z-index:5;font-size:44px;transform:translateX(-50%) scale(0);filter:drop-shadow(0 0 16px rgba(255,194,61,.9))}
.sV.rdv .trinque{animation:bd-trinque 1.2s cubic-bezier(.3,1.6,.5,1) .5s both}
@keyframes bd-trinque{0%{transform:translateX(-50%) scale(0) rotate(-20deg)}45%{transform:translateX(-50%) scale(1.25) rotate(10deg)}65%{transform:translateX(-50%) scale(1) rotate(-6deg)}100%{transform:translateX(-50%) scale(1) rotate(0)}}
.sV .flash{inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9}
.sV.photo .flash{animation:bd-flash .6s ease-out}
@keyframes bd-flash{0%{opacity:.95}100%{opacity:0}}
.sV .polaroid{left:50%;top:58px;width:300px;margin-left:-150px;padding:12px 12px 40px;border-radius:6px;background:#FFF4E6;box-shadow:0 24px 44px -14px rgba(0,0,0,.95);opacity:0;transform:translateY(-120%) rotate(-24deg);transition:transform .7s cubic-bezier(.3,1.35,.5,1),opacity .2s;z-index:8}
.sV.photo .polaroid{opacity:1;transform:rotate(-4deg)}
.sV.ep .polaroid{transform:translateY(-26px) rotate(-4deg) scale(.84)}
.sV .polaroid .cadre{height:170px;border-radius:3px;display:flex;align-items:center;justify-content:center;gap:2px;background:radial-gradient(60% 60% at 50% 40%,rgba(255,194,61,.45),transparent 70%),linear-gradient(160deg,#5a2a3a,#2a1d18)}
.sV .polaroid small{position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:15px;font-weight:800;color:#5a4636}
.sV .fort{left:18px;right:18px;top:300px;height:84px;border-radius:18px;display:flex;align-items:center;gap:12px;padding:0 14px;background:#1a1310;border:3px dashed #FFC23D;box-shadow:0 0 0 4px #1a1310,0 0 36px -4px rgba(255,194,61,.7);opacity:0;transform:scale(2.3) rotate(-14deg);transition:transform .45s cubic-bezier(.5,1.6,.5,1),opacity .2s;z-index:9}
.sV.ep .fort{opacity:1;transform:rotate(-5deg)}
.sV .fort .duo{display:flex;flex:none}
.sV .fort b{display:block;font-size:15px;line-height:1.15;color:#FFE9A8}
.sV .fort small{display:block;margin-top:3px;font-size:11.5px;color:#CDB8A4;font-weight:600;line-height:1.25}
/* 4 · « Ça t'a fait rire ? » */
.s3 .q{left:50%;top:0;transform:translateX(-50%);font-size:22px;font-weight:900;letter-spacing:-.02em;padding:8px 20px 12px;border-radius:999px;background:#1f1714;border:1px solid rgba(255,196,140,.16);white-space:nowrap}
.s3 .q i{position:absolute;left:22px;right:22px;bottom:8px;height:3px;border-radius:2px;background:#FF2E9A;transform:scaleX(0);transform-origin:0 50%;transition:transform .6s .3s}
.s3.a .q i{transform:scaleX(1)}
.s3 .carte{top:66px;width:172px;height:290px;border-radius:22px;overflow:hidden;background:linear-gradient(180deg,#2a1d18,#160f0c);transition:transform .7s cubic-bezier(.3,1.2,.5,1),opacity .5s,box-shadow .5s;opacity:0}
.s3 .carte .nm{position:absolute;left:10px;bottom:10px;z-index:2}
.s3 .ce{left:14px;border:2px solid #FF2E9A;transform:translateX(-120px) rotate(-4deg)}
.s3 .cf{right:14px;border:2px solid #7AA2FF;transform:translateX(120px) rotate(4deg)}
.s3.a .ce,.s3.a .cf{transform:none;opacity:1}
.s3.a .ce{animation:bd-flotte 4s ease-in-out .8s infinite;box-shadow:0 0 30px -6px rgba(255,46,154,.55)}
.s3.a .cf{animation:bd-flotte 4s ease-in-out 2.4s infinite}
.s3 .bul{position:absolute;z-index:3;top:12px;left:10px;right:10px;background:#FFF4E6;color:#2a1a10;border-radius:14px 14px 14px 4px;padding:8px 10px;font-size:13px;font-weight:800;line-height:1.15;transform:scale(.3);transform-origin:10% 100%;opacity:0;transition:transform .45s cubic-bezier(.3,1.6,.5,1),opacity .25s}
.s3 .bul.droite{border-radius:14px 14px 4px 14px}
.s3.b .ce .bul,.s3.e .cf .bul{transform:none;opacity:1}
.s3 .camp{top:366px;width:172px;height:84px;border-radius:16px;background:#1a1310;border:1px solid rgba(255,196,140,.16);padding:8px 10px}
.s3 .camp.g{left:14px}.s3 .camp.d{right:14px}
.s3 .camp b{font-size:12px;display:block}
.s3 .tetes{position:relative;height:44px;margin-top:6px}
.bd-stage .rondp{position:absolute;top:0;transform:translateY(-60px) scale(.5);opacity:0;transition:left .9s cubic-bezier(.5,0,.2,1),transform .55s cubic-bezier(.3,1.5,.5,1),opacity .3s}
.bd-stage .rondp.vu{transform:none;opacity:1}
.bd-stage .rondp .bd-rond{display:block}
.s3 .defier{left:50%;top:470px;transform:translate(-50%,10px);opacity:0;transition:all .45s;border-color:#FF2E9A;font-size:14px;padding:10px 18px}
.s3.g .defier{opacity:1;transform:translate(-50%,0)}
.s3.h .defier{background:#FF2E9A;color:#fff}
/* 5 · « Qui a raison ? » */
.s4 .sujet{left:18px;right:18px;top:0;text-align:center}
.s4 .sujet b{display:block;font-size:13px;color:#FF2E9A;font-weight:800}
.s4 .sujet span{font-size:15px;font-weight:800}
.s4 .scene{left:0;right:0;top:52px;height:262px;overflow:hidden;background:radial-gradient(60% 90% at 25% 100%,rgba(255,46,154,.18),transparent 70%),radial-gradient(60% 90% at 75% 100%,rgba(122,162,255,.16),transparent 70%)}
.s4 .sep{position:absolute;left:50%;top:30px;bottom:0;width:2px;margin-left:-1px;background:linear-gradient(180deg,transparent,rgba(255,244,230,.5),transparent)}
.s4 .cote{position:absolute;bottom:0;width:195px;height:262px;opacity:0;transition:transform .7s cubic-bezier(.3,1.2,.5,1),opacity .5s,filter .5s}
.s4 .cote.g{left:0;transform:translateX(-60px)}.s4 .cote.d{right:0;transform:translateX(60px)}
.s4.a .cote{opacity:1;transform:none}
.s4 .cote .bd-buste{left:12px;right:12px;top:14px;-webkit-mask-image:linear-gradient(180deg,#000 80%,transparent);mask-image:linear-gradient(180deg,#000 80%,transparent)}
.s4 .cote .nm{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:2}
.s4 .cote .nm i{width:8px;height:8px;border-radius:50%;background:#FF2E9A}.s4 .cote .nm i.bleu{background:#7AA2FF}
.s4 .cote .voix{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);opacity:0;transition:opacity .3s}
.s4.a .cote.ecoute{filter:brightness(.62) saturate(.8);transform:scale(.97)}
.s4.a .cote.parle{transform:scale(1.04)}.s4 .cote.parle .voix{opacity:1}
.s4 .tour{left:16px;right:16px;top:324px;height:96px;border-radius:16px;padding:10px 12px;background:#1a1310;border:1px solid rgba(255,196,140,.16);opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s}
.s4 .tour.vu{opacity:1;transform:none}
.s4 .tour small{display:block;font-size:11.5px;font-weight:700;color:#CDB8A4}
.s4 .tour p{margin:4px 0 0;font-size:15px;font-weight:700;line-height:1.3}
.s4 .tour.f{border-left:3px solid #7AA2FF}.s4 .tour.e{border-left:3px solid #FF2E9A}
.s4 .repondre{right:16px;top:430px;border-color:#FF2E9A;opacity:0;transition:opacity .3s;z-index:3}
.s4.c .repondre{opacity:1}.s4.elle .repondre{opacity:0}
.s4 .salle{left:16px;right:16px;top:432px;height:72px}
.s4 .salle small{position:absolute;left:0;top:0;font-size:11px;font-weight:700;color:#CDB8A4}
.s4 .salle .rondp{top:24px}
.s4 .rondp.coeur .bd-rond{box-shadow:0 0 0 3px #FF2E9A}
.s4 .toast{left:50%;top:392px;transform:translate(-50%,6px);opacity:0;transition:all .35s;z-index:5}
.s4 .toast.vu{opacity:1;transform:translate(-50%,0)}
.s4 .coeurv{left:20px;top:452px;font-size:18px;z-index:6;opacity:0}
.s4 .coeurv.part{animation:bd-vole 1.3s cubic-bezier(.4,.1,.3,1) forwards}
@keyframes bd-vole{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translate(-10px,-330px) scale(1.2)}}
.s4 .choix{left:16px;right:16px;top:518px;display:flex;gap:6px;justify-content:space-between}
.s4 .choix .pill{font-size:11.5px;padding:7px 9px}
/* 6 · l'épisode */
.s5 .couv{left:14px;right:14px;top:0;height:226px;border-radius:22px;overflow:hidden;background:radial-gradient(50% 60% at 50% 0%,rgba(255,244,230,.14),transparent 70%),linear-gradient(160deg,#2b1220,#120c09 55%,#121a2b);border:1px solid rgba(255,196,140,.16)}
.s5 .couv>*{position:absolute}
.s5 .re,.s5 .rf{top:46px;opacity:0;transition:transform .8s cubic-bezier(.3,1.2,.5,1),opacity .5s}
.s5 .re{left:28px;transform:translateX(-80px)}.s5 .rf{right:28px;transform:translateX(80px)}
.s5 .re .bd-rond{border:3px solid #FF2E9A}.s5 .rf .bd-rond{border:3px solid #7AA2FF}
.s5.a .re,.s5.a .rf{transform:none;opacity:1}
.s5 .vs{left:50%;top:88px;transform:translateX(-50%);font-size:22px;opacity:0;transition:opacity .4s .5s}.s5.a .vs{opacity:1}
.s5 .bad{left:12px;top:12px;font-size:11.5px}
.s5 .couv h3{left:0;right:0;bottom:14px;margin:0;text-align:center;font-size:20px;font-weight:900;letter-spacing:-.02em}
.s5 .couv h3 small{display:block;font-size:12px;font-weight:600;color:#CDB8A4;letter-spacing:0}
.s5 .balaye{top:0;bottom:0;width:80px;left:-120px;background:linear-gradient(90deg,transparent,rgba(255,244,230,.16),transparent);transform:skewX(-18deg)}
.s5.a .balaye{animation:bd-balaye 1.4s .3s ease-in-out}
@keyframes bd-balaye{to{left:420px}}
.s5 .play{right:14px;top:12px;width:38px;height:38px;border-radius:50%;background:#FF2E9A;display:flex;align-items:center;justify-content:center;font-size:14px;animation:bd-halo 1.6s ease-out infinite}
.s5 .bascule{left:16px;right:16px;top:238px;display:flex;align-items:center;justify-content:space-between;opacity:0;transform:translateY(8px);transition:all .45s}
.s5.b .bascule{opacity:1;transform:none}
.s5 .bascule b{font-size:14px}
.s5 .pile{display:flex}
.s5 .ment{left:14px;right:14px;height:48px;border-radius:14px;background:#1a1310;border:1px solid rgba(255,196,140,.16);display:flex;align-items:center;gap:10px;padding:0 12px;opacity:0;transform:translateX(30px);transition:all .5s cubic-bezier(.3,1.2,.5,1)}
.s5 .ment.vu{opacity:1;transform:none}
.s5 .ment .lb{flex:1;font-size:13.5px;font-weight:700}
.s5 .ment .qui{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800}
.s5 .btns5{left:14px;right:14px;top:452px;display:flex;gap:6px;justify-content:space-between}
.s5 .btns5 .pill{font-size:12px}
.s5 .msg{background:#2d211c;border-radius:14px 14px 14px 4px;padding:10px 12px;font-size:14px;font-weight:700;margin-bottom:12px;line-height:1.3}
.s5 .msg small{display:block;margin-top:4px;font-size:11.5px;font-weight:600;color:#CDB8A4}
.s5 .amie{display:flex;align-items:center;gap:10px;margin-top:14px;opacity:0;transform:translateY(8px);transition:all .4s}
.s5 .amie.vu{opacity:1;transform:none}
.s5 .silh{width:36px;height:36px;border-radius:50%;flex:none;background:radial-gradient(circle at 50% 38%,#8a7466 0 28%,transparent 29%),radial-gradient(ellipse at 50% 100%,#8a7466 0 45%,transparent 46%),#3a2c25;border:2px solid #FF2E9A}
.s5 .amie b{display:block;font-size:13px}.s5 .amie small{font-size:12px;color:#CDB8A4}
/* 7 · Mes moments forts */
.s6 .tete6{left:18px;right:18px;top:0}
.s6 .tete6 b{font-size:18px}.s6 .tete6 small{display:block;font-size:12px;color:#CDB8A4;font-weight:600}
.s6 .vedette{left:14px;right:14px;top:58px;height:164px;border-radius:20px;background:#1a1310;border:2px solid #FF2E9A;box-shadow:0 0 30px -8px rgba(255,46,154,.5);display:flex;gap:12px;padding:10px;opacity:0;transform:translateY(14px);transition:all .6s cubic-bezier(.3,1.2,.5,1)}
.s6 .mini{position:relative;width:140px;flex:none;border-radius:14px;overflow:hidden;background:linear-gradient(160deg,#2b1220,#121a2b);display:flex;align-items:center;justify-content:center}
.s6 .mini .play{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;background:rgba(255,46,154,.92);display:flex;align-items:center;justify-content:center;font-size:12px}
.s6 .tx{display:flex;flex-direction:column;gap:6px;justify-content:center;align-items:flex-start}
.s6 .tx b{font-size:16px;line-height:1.1}.s6 .tx small{font-size:12px;color:#CDB8A4;font-weight:600}
.s6 .cats{left:14px;right:14px;top:234px;display:flex;gap:6px;opacity:0;transition:opacity .4s}
.s6 .serie{left:14px;right:14px;height:64px;border-radius:16px;background:#1a1310;border:1px solid rgba(255,196,140,.16);display:flex;align-items:center;gap:12px;padding:0 12px;opacity:0;transform:translateY(12px);transition:all .55s cubic-bezier(.3,1.2,.5,1)}
.s6 .duo{display:flex;flex:none}
.s6 .serie b{font-size:14px;display:block}.s6 .serie small{font-size:12px;color:#CDB8A4;font-weight:600}
.s6 .fl{margin-left:auto;color:#CDB8A4;font-size:18px}
.s6.a .vedette,.s6.b .serie.x1,.s6.c .serie.x2{opacity:1;transform:none}.s6.b .cats{opacity:1}
.s6 .narre{left:14px;right:14px;top:420px;height:126px;border-radius:20px;background:linear-gradient(120deg,rgba(245,162,58,.16),rgba(255,46,154,.12));border:1px solid rgba(245,162,58,.4);display:flex;gap:10px;padding:10px 12px;opacity:0;transform:translateY(16px);transition:all .6s cubic-bezier(.3,1.2,.5,1)}
.s6.d .narre{opacity:1;transform:none}
.s6 .nfig{position:relative;width:64px;height:106px;flex:none;animation:bd-respire 3s ease-in-out infinite}
.s6 .narre p{margin:0;font-size:14px;font-weight:700;line-height:1.3}
/* 8 · sa figurine en vidéo */
.s7 .cam{left:14px;right:14px;top:0;height:560px;border-radius:24px;overflow:hidden;background:#1b1418}
.s7 .lieu{inset:-16px;width:calc(100% + 32px);height:calc(100% + 32px);max-width:none;object-fit:cover;object-position:40% 50%}
.s7.on .lieu{animation:bd-main 2.6s ease-in-out infinite alternate,bd-ken3 11s linear forwards}
@keyframes bd-main{0%{translate:0 0;rotate:0deg}30%{translate:3px -2px;rotate:.35deg}65%{translate:-3px 2px;rotate:-.3deg}100%{translate:1px 2px;rotate:.15deg}}
@keyframes bd-ken3{to{scale:1.07}}
.s7 .voile{inset:0;background:linear-gradient(180deg,rgba(0,0,0,.42),transparent 22%,transparent 62%,rgba(0,0,0,.72))}
.s7 .rxs{left:12px;top:56px;display:flex;flex-direction:column;gap:6px;align-items:flex-start;z-index:3}
.s7 .rxl{display:flex;align-items:center;gap:6px;padding:3px 10px 3px 3px;border-radius:999px;background:rgba(0,0,0,.5);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-size:12px;opacity:0;transform:translateX(-26px);transition:all .4s cubic-bezier(.3,1.4,.5,1)}
.s7 .rxl.vu{opacity:1;transform:none}
.s7 .rxl b{font-weight:700}.s7 .rxl i{font-style:normal;font-size:16px}
.s7 .flotte{bottom:150px;font-size:24px;opacity:0;z-index:3;animation:bd-monte 2.4s ease-out infinite}
@keyframes bd-monte{0%{opacity:0;transform:translateY(0) scale(.6)}15%{opacity:1}100%{opacity:0;transform:translateY(-230px) scale(1.25) rotate(12deg)}}
.s7 .cam>*{position:absolute}
.s7 .rec{z-index:3;left:14px;top:14px;background:rgba(0,0,0,.45);border-color:transparent}
.s7 .rec i{width:9px;height:9px;border-radius:50%;background:#ff3b30;animation:bd-clic 1s steps(2) infinite}
@keyframes bd-clic{50%{opacity:0}}
.s7 .ma{z-index:3;right:14px;top:14px;background:rgba(0,0,0,.45);border-color:transparent}
.s7 .cfig{left:50%;top:92px;z-index:2;transform-origin:50% 100%;animation:bd-parler 1.4s ease-in-out infinite;filter:drop-shadow(0 18px 22px rgba(0,0,0,.55))}
@keyframes bd-parler{25%{transform:rotate(-1.5deg) translateY(-2px)}75%{transform:rotate(1.5deg)}}
.s7 .voix{left:50%;top:430px;z-index:3;transform:translateX(-50%);color:#FFF4E6}
.s7 .st{z-index:3;left:20px;right:20px;top:456px;margin:0;text-align:center;font-size:17px;font-weight:800;line-height:1.25;text-shadow:0 2px 10px rgba(0,0,0,.8)}
.s7 .envoi{display:flex;gap:14px;margin:6px 0 12px}
.s7 .envoi>span{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#CDB8A4}
.s7 .poster{display:block;text-align:center;border-radius:999px;padding:11px;font-weight:800;font-size:14px;background:#FF2E9A;color:#fff;margin-bottom:12px;transition:background .3s}
.s7.c .poster{background:#2e7d4f}
/* la fin */
.s8 .ffig{left:50%;top:10px;transform:translateX(-50%);animation:bd-respire2 3s ease-in-out infinite}
@keyframes bd-respire2{50%{transform:translateX(-50%) scale(1.03)}}
.s8 .halo{left:50%;top:330px;width:300px;height:80px;margin-left:-150px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,46,154,.45),transparent)}
.s8 .bd-serie{left:20px;right:20px;top:410px;text-align:center;max-width:none}
`;
