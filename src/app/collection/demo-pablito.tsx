"use client";
/* eslint-disable @next/next/no-img-element -- (la démo est faite d’images fixes, servies telles quelles) */

/**
 * 🎬 LES TROIS DÉMOS COURTES DE PABLITO (`lib/direct/demo-pablito.ts`, `docs/univers/demo-pablito.md`) : la photo
 * commentée (à l'arrivée), l'ange et le démon (la première fois sur ＋ Créer › 😇😈), le selfie devient figurine (avant le
 * selfie). Les écrans de la maquette validée le 17 décembre 2026 (https://claude.ai/artifact/X15SAXVfykLCEzt1mEfqAs),
 * au compte d'Élodie, dans les vrais écrans de l'onglet Figurines ; la voix de Pablito (ses fichiers) ; un toucher pour
 * le son (sur iPhone, le son ne part qu'après un toucher). « Créer ma figurine » n'apparaît qu'à la fin (16/12 : « au
 * lieu de voir plutôt un bouton Créer, autrement on est perdu »).
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { DEMOS_PABLITO, PHRASES_DEMO_PABLITO as P, type CleDemoPablito, type SceneDemoPablito } from "@/lib/direct/demo-pablito";

const I = "/collection/demo-pablito/";
const img = (n: string) => `${I}${n}.webp`;

/** la scène est dessinée pour 390 × 700 points (l'en-tête de l'appli, la scène, le menu), puis mise à l'échelle */
const LARGEUR = 390;
const HAUTEUR = 700;

/** (hors du composant : le son se prépare dans le geste, puis chaque temps le relance) */
function ouvrirSon(r: { current: HTMLAudioElement | null }) {
  const a = r.current ?? new Audio();
  a.muted = true;
  void a.play().catch(() => undefined);
  r.current = a;
}
function lancerVoix(a: HTMLAudioElement | null, voix: string) {
  if (!a) return;
  a.pause();
  a.muted = false;
  a.src = `/collection/pablito/${voix}.mp3`;
  void a.play().catch(() => undefined);
}

export function DemoPablito({ demo, onFini, onCreer, onDeja }: { demo: CleDemoPablito; onFini: () => void; onCreer: () => void; onDeja?: () => void }) {
  const D = DEMOS_PABLITO[demo];
  // -1 : le départ (un toucher pour le son)
  const [i, setI] = useState(-1);
  const [tour, setTour] = useState(0);
  const son = useRef<HTMLAudioElement | null>(null);
  const cadre = useRef<HTMLDivElement>(null);
  const [echelle, setEchelle] = useState(1);

  // (chaque temps : sa voix, puis le suivant après sa durée ; « Revoir » repart de 0 — `tour` relance même sur place)
  useEffect(() => {
    const t = i >= 0 ? D.temps[i] : null;
    if (!t) return;
    lancerVoix(son.current, t.voix);
    if (i >= D.temps.length - 1) return;
    const minuteur = window.setTimeout(() => {
      setI(i + 1);
      setTour((x) => x + 1);
    }, t.ms);
    return () => window.clearTimeout(minuteur);
  }, [i, tour, D]);
  useEffect(() => () => son.current?.pause(), []);
  const aller = (n: number) => {
    setI(n);
    setTour((x) => x + 1);
  };
  const regarder = () => {
    // (le toucher ouvre le son sur iPhone : une première lecture, muette, dans le geste même)
    ouvrirSon(son);
    const calme = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    aller(calme ? D.temps.length - 1 : 0);
  };
  const quitter = (f: () => void) => () => {
    son.current?.pause();
    f();
  };

  useLayoutEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const mesurer = () => setEchelle(Math.min(1.25, el.clientWidth / LARGEUR, el.clientHeight / HAUTEUR));
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const t = i >= 0 ? D.temps[i] : null;
  const scene: SceneDemoPablito | -1 = t ? t.scene : -1;
  const fin = i === D.temps.length - 1;

  return (
    <div className="dp" role="dialog" aria-modal="true" aria-label={`Démo de Pablito : ${D.titre}`} data-demo-pablito={demo}>
      <div className="dp-segs">
        {D.temps.map((x, j) => (
          <div key={j} className="dp-seg">
            <div style={{ width: j < i ? "100%" : "0", animation: j === i ? `dp-fill ${x.ms / 1000}s linear both` : "none" }} key={j === i ? `s${tour}` : "s"} />
          </div>
        ))}
      </div>
      <div className="dp-haut">
        <img src={img("pablito")} alt="" className="dp-pablito" />
        <span style={{ flex: 1 }}>{P.entete}</span>
        {!fin && (
          <button type="button" className="dp-passer" onClick={quitter(onFini)} data-passer-demo>
            {P.passer}
          </button>
        )}
      </div>
      <div className="dp-cadre" ref={cadre}>
        <div className="dp-scene" style={{ width: LARGEUR, height: HAUTEUR, transform: `scale(${echelle})` }}>
          {scene === -1 ? (
            <Depart titre={D.titre} onRegarder={regarder} />
          ) : (
            <Ecran key={`${i}-${tour}`} scene={scene} />
          )}
        </div>
      </div>
      <div className="dp-bas">
        <p className="dp-phrase" aria-live="polite">
          {t?.phrase ?? ""}
        </p>
        {fin && (
          <>
            <button type="button" className="dp-creer" onClick={quitter(onCreer)} data-creer-demo>
              {D.bouton}
            </button>
            <div className="dp-liens">
              <button type="button" onClick={() => aller(0)}>
                {P.revoir}
              </button>
              {onDeja && (
                <button type="button" onClick={quitter(onDeja)} data-deja-demo>
                  {P.deja}
                </button>
              )}
              <button type="button" onClick={quitter(onFini)} data-fermer-demo>
                {P.passer}
              </button>
            </div>
          </>
        )}
      </div>
      <style>{STYLES_DEMO_PABLITO}</style>
    </div>
  );
}

function Depart({ titre, onRegarder }: { titre: string; onRegarder: () => void }) {
  return (
    <div className="dp-depart">
      <img src={img("plage")} alt="" className="dp-depart-fond" />
      <div className="dp-depart-voile" />
      <img src={img("elodie-assise")} alt="La figurine d’Élodie, assise" className="dp-depart-fig" />
      <div className="dp-depart-texte">
        <strong>{titre}</strong>
        <button type="button" className="dp-creer" onClick={onRegarder} data-regarder-demo autoFocus>
          {P.regarder}
        </button>
      </div>
    </div>
  );
}

const TITRE_CREER: Partial<Record<SceneDemoPablito, string>> = { 1: "Créer une photo", 2: "Qui parle ?", 3: "Ce que tu dis", 9: "Ma figurine" };

function Ecran({ scene }: { scene: SceneDemoPablito }) {
  const creation = scene === 1 || scene === 2 || scene === 3 || scene === 9;
  return (
    <div className="dp-app">
      {creation ? (
        <div className="dp-barre">
          <span style={{ fontSize: 20, color: "#cdb8a4" }}>✕</span>
          <span style={{ flex: 1, fontFamily: POLICE, fontWeight: 800, fontSize: 17 }}>{TITRE_CREER[scene]}</span>
          <Rond src={img("elodie-rond")} taille={32} bord="#ff2e9a" />
        </div>
      ) : (
        <div className="dp-barre">
          <span style={{ flex: 1, fontFamily: POLICE, fontWeight: 900, fontSize: 22, letterSpacing: "-0.02em" }}>Figurines</span>
          <span className="dp-ico">💬</span>
          <span className="dp-ico">🛎️</span>
          <Rond src={img("elodie-rond")} taille={36} bord="#ff2e9a" />
        </div>
      )}
      <div className="dp-zone">
        {scene === 1 && <Photo />}
        {scene === 2 && <QuiParle />}
        {scene === 3 && <Ecrire />}
        {(scene === 4 || scene === 5) && <Fil scene={scene} />}
        {scene === 7 && <Fin />}
        {scene === 8 && <Question />}
        {scene === 9 && <Selfie />}
      </div>
      {!creation && (
        <div className="dp-menu">
          <span>
            <b>🔥</b>Découvrir
          </span>
          <span className="on">
            <b>🎭</b>Figurines
          </span>
          <span>
            <b>👯</b>Mes bandes
          </span>
          <span>
            <b>🏠</b>Ma maison
          </span>
        </div>
      )}
    </div>
  );
}

const POLICE = "Poppins, system-ui, sans-serif";
const a = (animation: string, s: CSSProperties = {}): CSSProperties => ({ ...s, animation });
const RESSORT = "cubic-bezier(.2,.9,.3,1.3)";

function Rond({ src, taille, bord }: { src: string; taille: number; bord?: string }) {
  return (
    <span className="dp-rond" style={{ width: taille, height: taille, border: bord ? `2.5px solid ${bord}` : undefined }}>
      <img src={src} alt="" />
    </span>
  );
}

function Bulle({ children, cote, style, demon, prive }: { children: ReactNode; cote: "g" | "d"; style: CSSProperties; demon?: boolean; prive?: boolean }) {
  return (
    <div
      className={`dp-bu${prive ? " prive" : ""}`}
      style={{
        borderRadius: cote === "g" ? "16px 16px 16px 5px" : "16px 16px 5px 16px",
        transformOrigin: cote === "g" ? "0 100%" : "100% 100%",
        ...(demon ? { borderColor: "#c4122f" } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

const Doigt = ({ style }: { style: CSSProperties }) => <div className="dp-tap" style={style} />;

/** 1 · l'appareil photo : la plage, le déclencheur, « ✓ Garder » */
function Photo() {
  return (
    <div className="dp-plein" style={{ borderRadius: 18, overflow: "hidden", background: "#000" }}>
      <img src={img("plage")} alt="Ce que voit l’appareil photo d’Élodie : la plage au coucher du soleil" className="dp-couvre" style={{ animation: "dp-zoom 3.6s ease-out both" }} />
      <div className="dp-plein" style={a("dp-out .2s 3.7s forwards", { background: "linear-gradient(transparent 33%, rgba(255,255,255,.25) 33.2%, transparent 33.5%, transparent 66%, rgba(255,255,255,.25) 66.2%, transparent 66.5%)" })} />
      <div style={a("dp-out .2s 3.9s forwards", { position: "absolute", left: 0, right: 0, bottom: 18, display: "flex", justifyContent: "center" })}>
        <span className="dp-declencheur">
          <span />
        </span>
      </div>
      <Doigt style={{ left: 178, bottom: 36, animation: "dp-tap .9s 3s both" }} />
      <div className="dp-plein" style={a("dp-flash .6s 3.6s both", { background: "#fff" })} />
      <div style={a("dp-up .4s 4.3s both", { position: "absolute", left: 12, right: 12, bottom: 14, display: "flex", gap: 8 })}>
        <span className="dp-pill" style={{ flex: 1, height: 46, background: "rgba(18,12,9,.8)" }}>
          ↺ Reprendre
        </span>
        <span className="dp-pill" style={{ flex: 1, height: 46, background: "#ff2e9a", fontWeight: 800 }}>
          ✓ Garder
        </span>
      </div>
      <Doigt style={{ right: 70, bottom: 20, animation: "dp-tap .9s 5.5s both" }} />
    </div>
  );
}

const FIGURES = [
  { n: "elodie-assise-muette", nom: "Assise" },
  { n: "elodie-rit", nom: "Morte de rire" },
  { n: "elodie-choc", nom: "Choquée" },
  { n: "elodie-accuse", nom: "Qui accuse" },
  { n: "elodie-ange", nom: "😇 Son ange" },
  { n: "elodie-demon", nom: "😈 Son démon" },
];
const CASE: CSSProperties = { position: "absolute", width: "calc((100% - 16px) / 3)", height: 108, borderRadius: 14, border: "2.5px solid #ff2e9a", boxSizing: "border-box" };

/** 2 · « Qui parle sur ta photo ? » : morte de rire, son ange… puis elle, assise */
function QuiParle() {
  return (
    <div className="dp-plein dp-col">
      <div style={{ position: "relative", height: 210, marginBottom: 42, flex: "none" }}>
        <img src={img("plage")} alt="Sa photo" className="dp-photo" style={{ borderRadius: 16 }} />
        <img src={img("elodie-rit")} alt="Élodie morte de rire, en aperçu" style={a("dp-inn .1s 1.8s both, dp-out .1s 3s forwards", { position: "absolute", left: 10, bottom: -40, height: 190 })} />
        <img src={img("elodie-ange")} alt="L’ange d’Élodie, en aperçu" style={a("dp-inn .1s 3.1s both, dp-out .1s 4.4s forwards", { position: "absolute", left: -16, bottom: -44, height: 166 })} />
        <img src={img("elodie-assise-muette")} alt="Élodie assise au bord, en aperçu" style={a("dp-up .4s 4.5s both", { position: "absolute", left: 6, bottom: -44, height: 165 })} />
      </div>
      <strong style={{ fontFamily: POLICE, fontSize: 15 }}>Qui parle sur ta photo ?</strong>
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
        {FIGURES.map((f) => (
          <div key={f.n} className="dp-fig">
            <img src={img(f.n)} alt="" />
            {f.nom}
          </div>
        ))}
        <div style={a("dp-inn .1s 1.7s both, dp-out .1s 3s forwards", { ...CASE, left: "calc((100% - 16px) / 3 + 8px)", top: 0 })} />
        <div style={a("dp-inn .1s 3s both, dp-out .1s 4.3s forwards", { ...CASE, left: "calc((100% - 16px) / 3 + 8px)", top: 116 })} />
        <div style={a("dp-inn .1s 4.3s both", { ...CASE, left: 0, top: 0 })} />
        <Doigt style={{ left: 160, top: 40, animation: "dp-tap .8s 1.1s both" }} />
        <Doigt style={{ left: 160, top: 156, animation: "dp-tap .8s 2.4s both" }} />
        <Doigt style={{ left: 40, top: 40, animation: "dp-tap .8s 3.7s both" }} />
      </div>
    </div>
  );
}

const DIT = "Je pourrais rester ici toute ma vie.";

/** 3 · elle écrit (sa figurine reste muette tant que rien n'est écrit), les cinq tons de l'IA, Publier */
function Ecrire() {
  return (
    <div className="dp-plein dp-col">
      <div style={{ position: "relative", height: 230, marginBottom: 42, flex: "none" }}>
        <img src={img("plage")} alt="Sa photo" className="dp-photo" style={{ borderRadius: 16 }} />
        <img src={img("elodie-assise-muette")} alt="Élodie assise au bord, muette tant qu’elle n’a rien écrit" style={a("dp-out .01s 3.3s forwards", { position: "absolute", left: 6, bottom: -44, height: 165 })} />
        <img src={img("elodie-assise")} alt="Élodie assise au bord, qui dit sa phrase" style={a("dp-inn .01s 3.3s both", { position: "absolute", left: 6, bottom: -44, height: 165 })} />
        <Bulle cote="g" style={{ left: 6, top: 18, maxWidth: 150, animation: `dp-pop .35s 3.3s ${RESSORT} both` }}>
          {DIT}
        </Bulle>
      </div>
      <div className="dp-champ">
        <span style={{ display: "block", overflow: "hidden", whiteSpace: "nowrap", animation: "dp-type 2.2s .6s steps(36) both" }}>{DIT}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, fontSize: 12, alignItems: "center" }}>
        <span style={{ color: "#cdb8a4" }}>✨ ou l’IA propose :</span>
        {["😏 Piquant", "😂 Complice", "🤔 Curieux", "💪 Convaincant", "🤗 Soutien"].map((x) => (
          <span key={x} className="dp-ton">
            {x}
          </span>
        ))}
      </div>
      <div style={a("dp-up .4s 4.2s both", { position: "relative", display: "flex", gap: 8 })}>
        <span className="dp-pill" style={{ height: 44, padding: "0 12px", background: "#261b16", border: "1.5px solid #f5a23a", fontFamily: "inherit", fontWeight: 600, fontSize: 13 }}>
          👯 Mes proches
        </span>
        <span className="dp-pill" style={{ height: 44, padding: "0 12px", background: "#261b16", fontFamily: "inherit", fontWeight: 400, fontSize: 13 }}>
          🌍 Tous
        </span>
        <span className="dp-pill" style={{ flex: 1, height: 44, background: "#ff2e9a", fontWeight: 800, fontSize: 15 }}>
          Publier
        </span>
        <Doigt style={{ right: 40, top: 5, animation: "dp-tap .9s 5.6s both" }} />
      </div>
    </div>
  );
}

const RONDS = [
  { n: "kilian-rond", nom: "Kilian" },
  { n: "aurelia-rond", nom: "Aurélia" },
  { n: "fabiano-rond", nom: "Fabiano" },
];

function Reactions({ children }: { children?: ReactNode }) {
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 6 }}>
      {["😂", "❤️", "😮", "🔥"].map((e) => (
        <span key={e} className="dp-reac">
          {e}
        </span>
      ))}
      <span style={{ flex: 1 }} />
      <span className="dp-pill" style={{ height: 34, padding: "0 11px", background: "#261b16", fontWeight: 700, fontSize: 12.5 }}>
        ≡ Tout lire
      </span>
      {children}
    </div>
  );
}

function Entete({ rond, nom, quoi }: { rond: string; nom: string; quoi: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <Rond src={img(rond)} taille={30} />
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15, flex: 1 }}>
        <strong style={{ fontFamily: POLICE, fontSize: 13.5 }}>{nom}</strong>
        <span style={{ fontSize: 11, color: "#cdb8a4" }}>{quoi}</span>
      </div>
    </div>
  );
}

/** 4 et 5 · dans le fil : publiée, Kilian s'assoit en ange (ping-pong) ; « Suivant » : Jean-Philippe en démon, puis Fabiano */
function Fil({ scene }: { scene: 4 | 5 }) {
  const msgs = scene === 4 ? [{ q: "Fabiano", t: "Magnifique 😍", d: "4s" }] : [
    { q: "Fabiano", t: "Magnifique 😍", d: "0s" },
    { q: "Kilian", t: "Envoie la position !", d: "3.5s" },
  ];
  return (
    <div className="dp-plein dp-col">
      <div style={{ display: "flex", gap: 12, padding: "2px 2px 0" }}>
        <div className="dp-rond-nom">
          <span className="dp-plus">＋</span>
          <span style={{ color: "#ff2e9a", fontWeight: 800 }}>Créer</span>
        </div>
        <div className="dp-rond-nom" style={{ fontWeight: 700 }}>
          <Rond src={img("elodie-rond")} taille={50} bord="#ff2e9a" />
          Toi
        </div>
        {RONDS.map((r) => (
          <div key={r.n} className="dp-rond-nom">
            <Rond src={img(r.n)} taille={50} bord="rgba(255,196,140,.3)" />
            {r.nom}
          </div>
        ))}
      </div>
      <div className="dp-post">
        <Entete rond="elodie-rond" nom="Élodie" quoi="sa photo · à l’instant · 👯 ses proches" />
        <div style={{ position: "relative", height: 230, marginBottom: 44 }}>
          <img src={img("plage")} alt="La photo d’Élodie" className="dp-photo" />
          <img src={img("elodie-assise")} alt="Élodie assise au bord" style={{ position: "absolute", left: 4, bottom: -44, height: 160 }} />
          <div className="dp-suivant">{scene === 4 ? "Suivant › 1/4" : "Suivant › 3/4"}</div>
          {scene === 4 ? (
            <>
              <div style={a("dp-pop .3s .2s both, dp-out .3s 2s forwards", { position: "absolute", left: 0, right: 0, top: -2, display: "flex", justifyContent: "center" })}>
                <span className="dp-pill" style={{ padding: "7px 14px", background: "#2a8a4a", fontWeight: 800, fontSize: 13 }}>
                  ✓ Publié · tes proches le voient
                </span>
              </div>
              <Bulle cote="g" style={{ left: 6, top: 38, maxWidth: 140, animation: "dp-out .2s 2.4s forwards" }}>
                {DIT}
              </Bulle>
              <img src={img("kilian-ange")} alt="Kilian arrive en ange et s’assoit à côté" style={a("dp-inR .7s 2.2s cubic-bezier(.2,.9,.3,1.15) both", { position: "absolute", right: -8, bottom: -44, height: 207 })} />
              <span className="dp-chip" style={a("dp-pop .3s 2.9s both", { right: 6, bottom: -40 })}>
                😇 Kilian, en ange
              </span>
              <Bulle cote="d" style={{ right: 6, top: 40, maxWidth: 150, animation: `dp-pop .35s 3.2s ${RESSORT} both, dp-out .2s 5.6s forwards` }}>
                Profite. Tu l’as bien mérité.
              </Bulle>
              <Bulle cote="g" style={{ left: 6, top: 38, maxWidth: 150, animation: `dp-pop .35s 5.8s ${RESSORT} both` }}>
                <small>↩︎ à Kilian</small>Merci mon ange.
              </Bulle>
            </>
          ) : (
            <>
              <img src={img("kilian-ange")} alt="L’ange de Kilian laisse sa place" style={a("dp-outR .5s .9s ease-in forwards", { position: "absolute", right: -8, bottom: -44, height: 207 })} />
              <Doigt style={{ right: 30, top: 5, animation: "dp-tap .9s .3s both" }} />
              <img src={img("jp-demon")} alt="Jean-Philippe arrive en démon" style={a("dp-inR .6s 1.3s cubic-bezier(.2,.9,.3,1.15) both, dp-outR .5s 5.2s ease-in forwards", { position: "absolute", right: 0, bottom: -44, height: 163 })} />
              <span className="dp-chip" style={a("dp-pop .3s 1.9s both, dp-out .2s 5.1s forwards", { right: 6, bottom: -40 })}>
                😈 Jean-Philippe, en démon
              </span>
              <Bulle cote="d" demon style={{ right: 6, top: 40, maxWidth: 150, animation: `dp-pop .35s 2.2s ${RESSORT} both, dp-out .2s 4.9s forwards` }}>
                Et lundi, le boulot se fait tout seul ?
              </Bulle>
              <Doigt style={{ right: 30, top: 5, animation: "dp-tap .9s 4.7s both" }} />
              <img src={img("fabiano-rit")} alt="Fabiano arrive, mort de rire" style={a("dp-inR .6s 5.6s cubic-bezier(.2,.9,.3,1.15) both", { position: "absolute", right: 0, bottom: -40, height: 200 })} />
              <span className="dp-chip" style={a("dp-pop .3s 6.2s both", { right: 6, bottom: -40 })}>
                😂 Fabiano, mort de rire
              </span>
              <Bulle cote="d" style={{ right: 6, top: 30, maxWidth: 140, animation: `dp-pop .35s 6.5s ${RESSORT} both` }}>
                Toi ? Trois jours sans Wi-Fi ?!
              </Bulle>
            </>
          )}
        </div>
        <Reactions />
        <div style={{ display: "flex", gap: 6 }}>
          <span className="dp-pill" style={{ flex: 1, height: 38, background: "#261b16", border: "1.5px solid #f5a23a", fontWeight: 800, fontSize: 13 }}>
            ↩︎ Répondre
          </span>
          <span className="dp-pill" style={{ height: 38, padding: "0 12px", background: "#261b16", fontFamily: "inherit", fontWeight: 400, fontSize: 12.5 }}>
            📲 WhatsApp
          </span>
        </div>
        {msgs.map((m) => (
          <p key={m.q} className="dp-msg" style={{ animation: `dp-up .4s ${m.d} both` }}>
            <strong>{m.q}</strong> {m.t}
          </p>
        ))}
      </div>
    </div>
  );
}

/** 8 · la question de Kilian : son ange et son démon assis aux deux bouts se la disputent, la team */
function Question() {
  return (
    <div className="dp-plein dp-col">
      <div className="dp-post" style={{ animation: "dp-up .5s both" }}>
        <Entete rond="kilian-rond" nom="Kilian" quoi="sa question · à l’instant · 😇😈 ange et démon" />
        <div style={{ position: "relative", height: 290, marginBottom: 44 }}>
          <img src={img("kilian-selfie")} alt="Le selfie de Kilian" className="dp-photo" style={{ objectPosition: "center 25%" }} />
          <div className="dp-question" style={{ animation: `dp-pop .4s .4s ${RESSORT} both` }}>
            Je vais la voir ou pas ?
          </div>
          <img src={img("kilian-ange")} alt="L’ange de Kilian, au bout gauche" style={a("dp-up .6s .9s cubic-bezier(.2,.9,.3,1.2) both", { position: "absolute", left: -18, bottom: -44, height: 194 })} />
          <img src={img("kilian-demon")} alt="Le démon de Kilian, au bout droit" style={a("dp-up .6s 1.2s cubic-bezier(.2,.9,.3,1.2) both", { position: "absolute", right: -30, bottom: -48, height: 198 })} />
          <Bulle cote="g" style={{ left: 6, top: 70, maxWidth: 160, animation: "dp-pop .3s 1.8s both, dp-out .2s 3.6s forwards" }}>
            Écris-lui d’abord. Doucement.
          </Bulle>
          <Bulle cote="d" demon style={{ right: 6, top: 110, maxWidth: 160, animation: "dp-pop .3s 3.7s both, dp-out .2s 5.5s forwards" }}>
            Doucement ?! T’attends quoi, qu’elle se marie ?
          </Bulle>
          <Bulle cote="g" style={{ left: 6, top: 70, maxWidth: 160, animation: "dp-pop .3s 5.6s both, dp-out .2s 7.2s forwards" }}>
            Il a peur, laisse-le respirer…
          </Bulle>
          <Bulle cote="d" demon style={{ right: 6, top: 110, maxWidth: 160, animation: "dp-pop .3s 7.3s both" }}>
            Il respirera dans le métro. COURS !
          </Bulle>
        </div>
        <div style={a("dp-up .4s 7.8s both", { position: "relative", display: "flex", gap: 6 })}>
          <span className="dp-pill" style={{ flex: 1, height: 40, background: "#261b16", border: "1px solid rgba(255,196,140,.3)", fontWeight: 800, fontSize: 13 }}>
            😇 Team ange
          </span>
          <span className="dp-pill" style={{ flex: 1, height: 40, background: "#261b16", border: "1.5px solid #c4122f", fontWeight: 800, fontSize: 13 }}>
            😈 Team démon
          </span>
          <Doigt style={{ right: 70, top: 3, animation: "dp-tap .8s 8.6s both" }} />
        </div>
        <p className="dp-msg" style={{ animation: "dp-up .4s 9.1s both" }}>
          <strong>Aurélia</strong> Team démon. Et je veux les détails demain.
        </p>
      </div>
    </div>
  );
}

/** 9 · le selfie d'Élodie, un éclair, sa figurine */
function Selfie() {
  return (
    <div className="dp-plein">
      <img src={img("elodie-selfie")} alt="Le selfie d’Élodie" style={a("dp-shrink .8s 2.4s cubic-bezier(.5,0,.2,1) forwards", { position: "absolute", left: 55, top: 10, width: 260, height: 340, objectFit: "cover", borderRadius: 24 })} />
      <div style={a("dp-out .3s 2.2s forwards", { position: "absolute", left: 0, right: 0, top: 362, textAlign: "center", fontFamily: POLICE, fontWeight: 800, fontSize: 15, color: "#cdb8a4" })}>📷 Son selfie</div>
      <div style={a("dp-flash .8s 2.1s both", { position: "absolute", inset: -20, background: "#fff4e6" })} />
      <img src={img("elodie-figurine")} alt="La figurine d’Élodie" style={a("dp-up .8s 2.7s cubic-bezier(.2,.9,.3,1.2) both", { position: "absolute", left: 0, right: 0, margin: "0 auto", bottom: 70, height: 360, filter: "drop-shadow(0 12px 18px rgba(0,0,0,.6))" })} />
      <div style={a(`dp-pop .4s 3.6s ${RESSORT} both`, { position: "absolute", left: 0, right: 0, bottom: 18, display: "flex", justifyContent: "center" })}>
        <span className="dp-pill" style={{ padding: "9px 16px", background: "#ff2e9a", fontWeight: 800, fontSize: 15 }}>
          ✨ Sa figurine. Elle parle pour elle.
        </span>
      </div>
    </div>
  );
}

/** 7 · la fin : sa photo, elle, l'ange de Kilian et le démon de Jean-Philippe assis au bord ; la promesse */
function Fin() {
  return (
    <div className="dp-plein" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, paddingTop: 6 }}>
      <div style={{ position: "relative", width: 350, height: 220, marginBottom: 44, animation: "dp-pop .5s both" }}>
        <img src={img("plage")} alt="" className="dp-photo" style={{ borderRadius: 18 }} />
        <img src={img("elodie-assise")} alt="Élodie assise" style={a("dp-up .6s .4s both", { position: "absolute", left: 0, bottom: -44, height: 150 })} />
        <img src={img("kilian-ange")} alt="L’ange de Kilian" style={a("dp-up .6s .7s both", { position: "absolute", left: "50%", marginLeft: -100, bottom: -44, height: 194 })} />
        <img src={img("jp-demon")} alt="Le démon de Jean-Philippe" style={a("dp-up .6s 1s both", { position: "absolute", right: -2, bottom: -44, height: 153 })} />
      </div>
      <h2 className="dp-promesse" style={{ animation: "dp-up .5s 1.4s both" }}>
        {P.fin[0]}
        <span>{P.fin[1]}</span>
        <br />
        {P.fin[2]}
        <span>{P.fin[3]}</span>
      </h2>
    </div>
  );
}

const STYLES_DEMO_PABLITO = `
.dp{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;background:radial-gradient(120% 30% at 0% 0%,rgba(245,162,58,.14),transparent 60%),#120c09;color:#fff4e6;font-family:Geist,system-ui,sans-serif;padding-top:env(safe-area-inset-top)}
.dp *{box-sizing:border-box}
.dp button{font:inherit;cursor:pointer}
.dp-segs{display:flex;gap:4px;padding:12px 16px 0}
.dp-seg{flex:1;height:4px;border-radius:2px;background:rgba(255,244,230,.2);overflow:hidden}
.dp-seg>div{height:100%;background:#ff2e9a}
.dp-haut{display:flex;align-items:center;gap:8px;padding:8px 16px 6px;font-size:12.5px;color:#cdb8a4}
.dp-pablito{width:24px;height:24px;border-radius:50%;border:2px solid #ff2e9a;object-fit:cover}
.dp-passer{height:32px;padding:0 14px;border-radius:999px;border:1.5px solid rgba(255,196,140,.35);background:transparent;color:#fff4e6;font-family:${POLICE};font-weight:700;font-size:12.5px}
.dp-cadre{position:relative;flex:1;min-height:0;display:flex;justify-content:center;align-items:flex-start;overflow:hidden;border-top:1px solid rgba(255,196,140,.12)}
.dp-scene{flex:none;transform-origin:50% 0;position:relative}
.dp-app{position:absolute;inset:0;display:flex;flex-direction:column}
.dp-barre{display:flex;align-items:center;gap:8px;padding:10px 14px 8px}
.dp-ico{width:34px;height:34px;border-radius:50%;background:#261b16;display:flex;align-items:center;justify-content:center;font-size:15px}
.dp-rond{flex:none;display:inline-block;border-radius:50%;overflow:hidden;background:#261b16}
.dp-rond img{width:100%;height:240%;object-fit:cover;object-position:50% 0;display:block}
.dp-zone{position:relative;flex:1;overflow:hidden;margin:0 10px}
.dp-menu{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:6px 6px 4px;border-top:1px solid rgba(255,196,140,.12);font-size:11px;text-align:center;color:#cdb8a4}
.dp-menu span{display:flex;flex-direction:column;gap:1px}
.dp-menu b{font-size:18px;font-weight:400}
.dp-menu .on{color:#ff2e9a;font-weight:700}
.dp-plein{position:absolute;inset:0}
.dp-col{display:flex;flex-direction:column;gap:10px}
.dp-couvre{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.dp-photo{width:100%;height:100%;object-fit:cover;border-radius:14px;display:block}
.dp-declencheur{width:70px;height:70px;border-radius:50%;border:5px solid #fff;display:flex;align-items:center;justify-content:center}
.dp-declencheur span{width:52px;height:52px;border-radius:50%;background:#fff}
.dp-pill{border-radius:999px;font-family:${POLICE};font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;white-space:nowrap;color:#fff4e6}
.dp-fig{height:108px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;padding:4px 2px 6px;border-radius:14px;background:#1c1411;border:2px solid rgba(255,196,140,.14);font-size:11.5px;text-align:center;line-height:1.2;overflow:hidden}
.dp-fig img{height:74px;max-width:100%;object-fit:contain}
.dp-champ{height:44px;border-radius:14px;background:#261b16;border:1.5px solid #ff2e9a;padding:0 12px;display:flex;align-items:center;font-size:15px}
.dp-ton{padding:5px 9px;border-radius:999px;background:#261b16}
.dp-rond-nom{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px}
.dp-plus{width:50px;height:50px;border-radius:50%;background:#ff2e9a;color:#fff;display:flex;align-items:center;justify-content:center;font-size:26px}
.dp-post{background:#1c1411;border:1px solid rgba(255,196,140,.14);border-radius:20px;padding:10px;display:flex;flex-direction:column;gap:8px}
.dp-suivant{position:absolute;right:8px;top:8px;height:28px;padding:0 11px;border-radius:999px;background:rgba(18,12,9,.8);border:1.5px solid #ff2e9a;font-family:${POLICE};font-weight:800;font-size:12px;display:flex;align-items:center}
.dp-reac{width:34px;height:34px;border-radius:50%;background:#261b16;display:flex;align-items:center;justify-content:center;font-size:16px}
.dp-msg{margin:0;font-size:13px;line-height:1.35}
.dp-msg strong{font-family:${POLICE}}
.dp-question{position:absolute;left:0;right:0;top:0;padding:12px 10px 28px;border-radius:14px 14px 0 0;background:linear-gradient(rgba(0,0,0,.6),transparent);text-align:center;font-family:${POLICE};font-weight:900;font-size:22px;text-shadow:0 2px 10px rgba(0,0,0,.7)}
.dp-promesse{margin:0;text-align:center;font-family:${POLICE};font-weight:900;font-size:26px;line-height:1.12;letter-spacing:-.025em}
.dp-promesse span{color:#ff2e9a}
.dp-bu{position:absolute;background:#fff4e6;color:#1a0f0a;border:3px solid #1a0f0a;font-family:Bangers,${POLICE};line-height:1.05;letter-spacing:.4px;font-size:18px;padding:7px 10px}
.dp-bu small{display:block;font-family:Geist,system-ui,sans-serif;font-size:11px;letter-spacing:0;color:#6b5547}
.dp-bu.prive{background:#ece2ff;border-color:#7c5cd6}
.dp-tap{position:absolute;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid #fff;pointer-events:none;z-index:9}
.dp-chip{position:absolute;padding:4px 9px;border-radius:999px;background:rgba(18,12,9,.82);font-family:${POLICE};font-weight:700;font-size:11.5px;white-space:nowrap}
.dp-bas{padding:10px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;background:#0e0907;border-top:1px solid rgba(255,196,140,.12)}
.dp-phrase{margin:0;min-height:54px;font-size:14px;line-height:1.35;text-align:center}
.dp-creer{height:52px;border:0;border-radius:999px;background:#ff2e9a;color:#fff;font-family:${POLICE};font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;padding:0 24px;box-shadow:0 10px 28px rgba(255,46,154,.38);animation:dp-pulse 1.4s .6s ease-in-out infinite}
.dp-liens{display:flex;justify-content:center;gap:18px;flex-wrap:wrap}
.dp-liens button{border:0;background:none;color:#cdb8a4;font-size:14px;text-decoration:underline;padding:4px}
.dp-depart{position:absolute;inset:0;border-radius:0;overflow:hidden}
.dp-depart-fond{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.dp-depart-voile{position:absolute;inset:0;background:linear-gradient(rgba(18,12,9,.1),rgba(18,12,9,.85) 75%)}
.dp-depart-fig{position:absolute;left:50%;transform:translateX(-50%);bottom:250px;height:220px}
.dp-depart-texte{position:absolute;left:20px;right:20px;bottom:60px;display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center}
.dp-depart-texte strong{font-family:${POLICE};font-weight:900;font-size:28px;letter-spacing:-.02em}
@keyframes dp-up{from{opacity:0;transform:translateY(50px)}to{opacity:1;transform:none}}
@keyframes dp-pop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:none}}
@keyframes dp-inR{from{opacity:0;transform:translateX(180px)}to{opacity:1;transform:none}}
@keyframes dp-outR{to{opacity:0;transform:translateX(180px)}}
@keyframes dp-out{to{opacity:0;visibility:hidden}}
@keyframes dp-inn{from{opacity:0}to{opacity:1}}
@keyframes dp-flash{0%,100%{opacity:0}40%{opacity:1}}
@keyframes dp-zoom{from{transform:scale(1.12)}to{transform:scale(1)}}
@keyframes dp-type{from{width:0}to{width:100%}}
@keyframes dp-tap{0%{opacity:0;transform:scale(1.7)}35%{opacity:1;transform:scale(1)}60%{transform:scale(.8)}100%{opacity:0;transform:scale(1)}}
@keyframes dp-shrink{to{transform:translate(-112px,-40px) scale(.22);border-radius:50%}}
@keyframes dp-fill{from{width:0}to{width:100%}}
@keyframes dp-pulse{50%{transform:scale(1.04);box-shadow:0 10px 36px rgba(255,46,154,.6)}}
@media (prefers-reduced-motion:reduce){.dp *{animation-duration:.01s !important;animation-delay:0s !important}}
`;
