"use client";

/**
 * 🎭 LA SCÈNE JOUE CE QUI S'ÉCRIT (`docs/univers/album.md` § 35, maquette https://claude.ai/artifact/VFtUMpyP81wPEYUrXDARjP) : le haut
 * d'une conversation réagit au dernier mot. Tout se passe sur ce téléphone : rien ne s'écrit, rien ne part à la place de quelqu'un, et le
 * ciel choisi à deux ne change pas pour de vrai. Un message grave : la scène ne fait rien. Aucun son : on lit parfois en plein cours.
 */
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as Doigt } from "react";
import type { ClipsDuMot, JeuDuMot } from "@/lib/direct/mini-gestes";
import { comprendre, type Sujet } from "@/lib/direct/mini-mots";
import { cielDuFond, ASTRE_DU_LIEU, ETATS, LIEUX_DE_NUIT, type EtatCiel } from "@/lib/direct/mini-scene-vivante";
import type { CleFond, Monde } from "@/lib/direct/mini-monde";
import { ASSISE_REBORD } from "@/lib/direct/mini-scene";
import { garderIci, lireIci } from "./ecrans";
import { Ciel } from "./scene-ciel";
import { Effets, type Meteo } from "./scene-effets";
import { JEUX, aRejouer, jouerLaBoule, revanche, type Jeu, type Place, type Plateau } from "./scene-jeux";

/** Le geste qu'un des deux est en train de jouer. */
export type ClipJoue = { id: string; src: string; image: string; miroir: boolean; tient: number };
export type SceneVivante = {
  jeu: Jeu | null;
  /** le ciel du moment (`null` : celui qu'ils ont choisi) et le lieu où ils viennent de s'envoler */
  ciel: EtatCiel | null;
  lieu: CleFond | "";
  clips: Partial<Record<Place, ClipJoue>>;
  /** l'autre a son Mini-moi, là */
  deux: boolean;
  images: Record<Place, string>;
  versCiel: (c: EtatCiel | null) => void;
  versLieu: (l: CleFond) => void;
  poser: (k: Place, c: ClipJoue | null) => void;
  toucher: (k: Place) => void;
  lancer: (b: NonNullable<Jeu["boule"]>) => void;
  fini: () => void;
};
/** Un message de la conversation, vu par la scène. */
export type MotDeScene = { id: string; moi: boolean; texte: string };
/** (ces vidéos regardent vers l'autre, assis à droite : à droite soi-même, on les retourne) */
const TOURNES = ["lance", "paf", "boude", "loupe", "fete"];
const VUS = "clikme-scene-jouee";

/**
 * Le dernier mot se joue une fois : le sien dès qu'il part, celui de l'autre dès qu'il arrive (ou en ouvrant, s'il attendait). `mot` : le
 * tout dernier message, si c'en est un ; `libre` : rien d'autre ne se passe là-haut.
 */
export function useSceneVivante({ pret, mot, libre, fond, clips, duMot, images, deux, bisous = true }: { pret: boolean; mot: MotDeScene | null; libre: boolean; fond: Monde["fond"]; clips: Record<Place, ClipsDuMot>; duMot?: JeuDuMot | null; images: Record<Place, string>; deux: boolean; bisous?: boolean }): SceneVivante {
  const [jeu, setJeu] = useState<Jeu | null>(null);
  const [vu, setVu] = useState<string | null>(null);
  const [decor, setDecor] = useState<{ sur: string; ciel: EtatCiel | null; lieu: CleFond | "" }>({ sur: fond, ciel: null, lieu: "" });
  const [joues, setJoues] = useState<Partial<Record<Place, ClipJoue>>>({});
  const [coups, setCoups] = useState(0);
  // (ils viennent de changer leur ciel pour de vrai : c'est lui qu'on voit)
  if (decor.sur !== fond) setDecor({ sur: fond, ciel: null, lieu: "" });
  const lu = mot ? comprendre(mot.texte) : null;
  const sujet: Sujet | null = lu === "grave" || (lu === "bisou" && !bisous) ? null : lu;
  const tous: Record<Place, ClipsDuMot> = duMot && duMot.mot === mot?.id ? { 0: { ...clips[0], ...duMot.mien }, 1: { ...clips[1], ...duMot.lui } } : clips;
  const cle = mot ? `${mot.id}${aRejouer(sujet, tous[mot.moi ? 0 : 1]) ? " filmé" : ""}` : "";
  // (en ouvrant : son mot à lui, s'il n'a pas encore été joué sur ce téléphone)
  if (pret && vu === null) setVu(mot && !mot.moi && !lireIci(VUS).split(" ").includes(mot.id) ? "" : cle);
  if (pret && vu !== null && vu !== cle && cle && !jeu && libre && lu !== "grave") setJeu({ id: cle, quoi: sujet ?? "libre", qui: mot!.moi ? 0 : 1, texte: mot!.texte, clips: tous });
  const jouer = (quoi: Jeu["quoi"], qui: Place, boule?: Jeu["boule"]) => {
    if (jeu || !libre) return;
    setCoups((n) => n + 1);
    setJeu({ id: `${quoi}-${coups}`, quoi, qui, texte: "", clips: tous, boule });
  };
  return {
    jeu,
    ciel: decor.ciel,
    lieu: decor.lieu,
    clips: joues,
    deux,
    images,
    versCiel: (ciel) => setDecor((d) => ({ ...d, ciel })),
    versLieu: (lieu) => setDecor((d) => ({ ...d, lieu })),
    poser: (k, c) => setJoues((x) => ({ ...x, [k]: c ?? undefined })),
    // (à force de l'embêter, il se venge)
    toucher: (k) => jouer(k && coups % 3 === 2 ? "revanche" : "touche", k),
    lancer: (b) => jouer("boule", 0, b),
    fini: () => {
      if (jeu && mot && jeu.id.startsWith(mot.id)) {
        setVu(jeu.id);
        garderIci(VUS, [...lireIci(VUS).split(" "), mot.id].slice(-60).join(" "));
      } else if (jeu && !/^(touche|boule|revanche)-/.test(jeu.id)) setVu(jeu.id);
      setJeu(null);
      setJoues({});
    },
  };
}

// ─── le décor ────────────────────────────────────────────────────────────────────────────────────────────────────────────

const calme = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
type Regie = { eclair: (f: number) => void; disco: (oui: boolean) => void; zoom: (z: number) => void };
/** Au-dessus des nuages : tout le ciel est peint. S'il ne se peint pas, celui d'avant reste dessous. */
function CielPeint({ etat, regieRef }: { etat: EtatCiel; regieRef: { current: Regie | null } }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const la = useRef<Ciel | null>(null);
  const [depart] = useState(etat);
  const [rate, setRate] = useState(false);
  useEffect(() => {
    const [c, v] = [toile.current, video.current];
    if (!c || !v || rate) return;
    let ciel: Ciel;
    try {
      ciel = new Ciel(c, v, depart, calme(), () => setRate(true));
    } catch {
      const t = window.setTimeout(() => setRate(true));
      return () => window.clearTimeout(t);
    }
    la.current = ciel;
    regieRef.current = { eclair: (f) => (ciel.eclair = Math.max(ciel.eclair, f)), disco: (o) => (ciel.disco = o ? 1 : 0), zoom: (z) => (ciel.zoom = z) };
    // (le soleil se lève derrière eux, même quand la liste des conversations prend la gauche)
    const bord = c.closest(".pm-bord");
    const placer = () => {
      const [a, b] = [c.getBoundingClientRect(), bord?.getBoundingClientRect()];
      if (b && a.width) ciel.milieu = (b.left + b.width / 2 - a.left) / a.width;
    };
    placer();
    window.addEventListener("resize", placer);
    return () => {
      window.removeEventListener("resize", placer);
      ciel.arreter();
      la.current = null;
      regieRef.current = null;
    };
  }, [depart, rate, regieRef]);
  useEffect(() => la.current?.aller(etat), [etat]);
  if (rate) return <div className={`pm-decor ciel monde ${ETATS[etat].fond}`} data-ciel-vivant={etat} data-peint="non"><i className="voile" /></div>;
  return (
    <div className="pm-decor ciel vivant" data-ciel-vivant={etat}>
      <canvas ref={toile} aria-hidden="true" />
      <video ref={video} src="/mini/decors/ange.mp4" autoPlay muted loop playsInline aria-hidden="true" />
    </div>
  );
}
/** Dans un vrai lieu : la lumière change, et la lune ou le soleil se montrent là où l'on voit le ciel. */
function LieuPeint({ etat, lieu, regieRef }: { etat: EtatCiel | null; lieu: string; regieRef: { current: Regie | null } }) {
  const flash = useRef<HTMLElement>(null);
  const [disco, setDisco] = useState(false);
  useEffect(() => {
    regieRef.current = { eclair: (f) => void flash.current?.animate([{ opacity: Math.min(0.85, f * 0.4) }, { opacity: 0 }], { duration: 420, easing: "ease-out" }), disco: setDisco, zoom: () => undefined };
    return () => void (regieRef.current = null);
  }, [regieRef]);
  const ou = ASTRE_DU_LIEU[lieu as CleFond];
  // (une ville photographiée la nuit : pas de soleil dans un ciel noir, c'est l'aube qui rougit derrière les toits)
  const deNuit = LIEUX_DE_NUIT.includes(lieu);
  const doux = etat === "aube" || etat === "chaud";
  const astre = !ou ? "" : etat === "nuit" ? "lune" : doux && !deNuit ? "soleil" : "";
  return (
    <div className="pm-decor vivant lieu" data-ciel-vivant={etat ?? ""} style={ou && ({ "--x": `${ou.x}%`, "--y": `${ou.y}%` } as CSSProperties)}>
      {(["aube", "nuit", "pluie", "orage", "neige", "chaud", "rouge"] as const).map((e) => (
        <i key={e} className="teinte" style={{ background: ETATS[e].lieu, opacity: e === etat ? 1 : 0 }} />
      ))}
      {deNuit ? <i className={`aurore${doux ? " la" : ""}`} data-astre={doux ? "aurore" : undefined} /> : null}
      {ou ? <i className={`etoiles${etat === "nuit" ? " la" : ""}`} /> : null}
      {ou ? (["lune", "soleil"] as const).map((a) => <i key={a} className={`astre ${a}${a === astre ? " la" : ""}`} data-astre={a === astre ? a : undefined} />) : null}
      {disco ? <i className="disco" /> : null}
      <i ref={flash} className="flash" />
    </div>
  );
}

// ─── le plateau ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const METEO: Partial<Record<EtatCiel, Meteo>> = { pluie: "pluie", orage: "orage", neige: "neige" };
/** (la conversation s'est fermée, ou il a changé d'écran : la scène s'arrête net) */
class Coupez extends Error {}
/** Par-dessus eux : ce qui vole, ce qui claque ; et celui qui mène la scène. */
function Plateforme({ v, etat, surNuage, regieRef }: { v: SceneVivante; etat: EtatCiel | null; surNuage: boolean; regieRef: { current: Regie | null } }) {
  const racine = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const fx = useRef<Effets | null>(null);
  const suite = useRef({ v, etat, surNuage });
  /** les vidéos en cours : ce qu'il faut leur dire quand elles finissent */
  const finies = useRef(new Map<string, () => void>());
  const garde = useRef<(() => void) | null>(null);
  const [mots, setMots] = useState<{ id: number; mot: string; x: number; y: number; z?: boolean }[]>([]);
  const [gare, setGare] = useState(false);
  useEffect(() => {
    suite.current = { v, etat, surNuage };
  });
  useEffect(() => {
    const c = toile.current;
    if (!c) return;
    const e = new Effets(c, calme(), (f) => regieRef.current?.eclair(f));
    fx.current = e;
    return () => {
      e.arreter();
      fx.current = null;
    };
  }, [regieRef]);
  const meteo = (etat && METEO[etat]) || "";
  const id = v.jeu?.id ?? "";
  useEffect(() => {
    const [e, c] = [fx.current, toile.current];
    const lui = c?.closest(".pm-bord")?.querySelector(".pm-duo .lui .pm-vivant");
    if (!e || !c) return;
    const [r, b] = [c.getBoundingClientRect(), lui?.getBoundingClientRect()];
    if (b?.height) {
      e.u = b.height / 172;
      e.sol = (b.top + b.height * ASSISE_REBORD - r.top) / e.u;
    }
    e.temps(calme() ? "" : meteo);
  }, [meteo, id]);
  // (une vidéo vient de finir : elle n'est plus là)
  useEffect(() => {
    const [a, b] = [v.clips[0]?.id, v.clips[1]?.id];
    for (const [cle, fin] of finies.current) if (cle !== a && cle !== b) {
      finies.current.delete(cle);
      fin();
    }
  }, [v.clips]);
  useEffect(() => {
    const bord = racine.current?.closest<HTMLElement>(".pm-bord");
    const e = fx.current;
    const j = suite.current.v.jeu;
    if (!id || !j || !bord || !e || !toile.current) return;
    let coupe = false;
    const [minuteurs, animations] = [new Set<number>(), new Set<Animation>()];
    const vivant = () => {
      if (coupe) throw new Coupez();
    };
    const attends = (ms: number) =>
      new Promise<void>((ok) => {
        const t = window.setTimeout(() => {
          minuteurs.delete(t);
          ok();
        }, ms);
        minuteurs.add(t);
      }).then(vivant);
    const corps = (k: Place) => bord.querySelector<HTMLElement>(k ? ".pm-duo>.pm-voisin" : ".pm-duo>.lui");
    const place = () => toile.current!.getBoundingClientRect();
    const reste = calme();
    const cadrer = (k: Place | null, z = 1) => {
      if (reste) return;
      const b = bord.getBoundingClientRect();
      const lui = k === null ? null : corps(k)?.getBoundingClientRect();
      const milieu = b.left + b.width / 2;
      const px = lui ? lui.left + lui.width / 2 + (lui.left + lui.width / 2 - milieu) * 0.9 : milieu;
      const py = lui ? lui.top + lui.height * ASSISE_REBORD : 0;
      regieRef.current?.zoom(k === null ? 1 : z);
      bord.querySelectorAll<HTMLElement>(".pm-muret,.pm-pose,.pm-decor:not(.ciel):not(.vivant)>img,.pm-decor:not(.ciel):not(.vivant)>video").forEach((x) => {
        if (k !== null) {
          // (chacun a son repère, et le grossissement de la page peut le changer)
          const r = x.classList.contains("pm-pose") ? x.getBoundingClientRect() : null;
          const p = x.offsetParent?.getBoundingClientRect() ?? b;
          const zoom = r ? r.width / (x.offsetWidth * (Number(getComputedStyle(x).scale) || 1)) || 1 : 1;
          x.style.transformOrigin = r ? `${(px - r.left) / zoom}px ${(py - r.top) / zoom}px` : `${px - p.left - x.offsetLeft}px ${py - p.top - x.offsetTop}px`;
        }
        x.style.transition = "scale .75s cubic-bezier(.3,1.25,.45,1),filter 1.4s";
        x.style.scale = String(k === null ? 1 : z);
      });
    };
    const clip = (k: Place, src: string, miroir: boolean, tient: number) =>
      new Promise<void>((ok) => {
        const cle = `${id}-${k}-${src.length}-${finies.current.size}-${Math.round(performance.now())}`;
        finies.current.set(cle, ok);
        suite.current.v.poser(k, { id: cle, src, image: suite.current.v.images[k], miroir, tient });
        // (une vidéo qui ne vient pas n'arrête pas la scène)
        minuteurs.add(window.setTimeout(() => finies.current.delete(cle) && (suite.current.v.poser(k, null), ok()), 13_000));
      }).then(vivant);
    let nb = 0;
    const affiche = (m: { mot: string; x: number; y: number; z?: boolean }, ms: number) => {
      const x = { ...m, id: performance.now() + nb++, x: m.x * e.u, y: m.y * e.u };
      setMots((l) => [...l, x]);
      minuteurs.add(window.setTimeout(() => setMots((l) => l.filter((y) => y.id !== x.id)), ms));
    };
    const p: Plateau = {
      fx: e,
      deux: suite.current.v.deux,
      calme: reste,
      lieu: !suite.current.surNuage,
      ciel: () => suite.current.v.ciel ?? (suite.current.surNuage ? suite.current.etat : null),
      versCiel: (c) => suite.current.v.versCiel(c),
      versLieu: (l) => suite.current.v.versLieu(l),
      disco: (oui) => regieRef.current?.disco(oui),
      eclair: (f) => regieRef.current?.eclair(f),
      ou: (k) => {
        const [r, o] = [(corps(k)?.querySelector("[data-corps]") ?? corps(k))!.getBoundingClientRect(), place()];
        const h = r.height / e.u;
        const haut = (r.top - o.top) / e.u;
        return { x: (r.left + r.width / 2 - o.left) / e.u, haut, tete: haut + h * 0.3, sol: haut + h * ASSISE_REBORD };
      },
      dela: (x, y) => [(x - place().left) / e.u, (y - place().top) / e.u],
      attends,
      cadre: cadrer,
      secoue: (f = 1) => {
        if (reste) return;
        const d = f * 6;
        const a = bord.animate(Array.from({ length: 9 }, (_, i) => ({ translate: `${(i % 2 ? d : -d) * (1 - i / 8)}px ${(i % 3 ? -d : d) * 0.5 * (1 - i / 8)}px`, scale: i % 8 ? "1.03" : "1" })), { duration: 340 });
        animations.add(a);
      },
      bouge: async (k, images, ms, o = {}) => {
        const x = corps(k);
        if (!x) return;
        if (reste && !o.reste) return attends(Math.min(ms, 300));
        const a = x.animate(images, { duration: reste ? 1 : ms, easing: o.facile ?? "linear", fill: o.reste ? "forwards" : "none" });
        animations.add(a);
        await a.finished.catch(() => undefined);
        if (!o.reste) animations.delete(a);
        vivant();
      },
      remets: (k) => corps(k)?.getAnimations().forEach((a) => a.cancel()),
      filme: async (k, r, tient = 0) => {
        const { clips } = j;
        const src = clips[k][r] ?? clips[k].numero;
        if (!src || !suite.current.v.images[k]) return false;
        await clip(k, src, k === 1 && TOURNES.includes(r), tient);
        return true;
      },
      instant: async (k, seconde) => {
        for (;;) {
          await attends(40);
          const film = corps(k)?.querySelector<HTMLVideoElement>("[data-rush-geste]+video");
          if (film && film.currentTime >= seconde) return;
        }
      },
      boum: (mot, x, y) => affiche({ mot, x, y: Math.max(y, 74 / e.u) }, 1000),
      zzz: (k) => {
        const o = p.ou(k);
        affiche({ mot: "z", x: o.x + (k ? -14 : 14), y: o.haut + 6, z: true }, 2500);
      },
      gare: async (vol) => {
        let oui = false;
        setGare(true);
        garde.current = () => {
          if (oui) return;
          oui = true;
          void p.bouge(0, [{ scale: "1 1", rotate: "0deg" }, { scale: ".96 .72", rotate: "-6deg" }], 130, { reste: true, facile: "ease-out" }).catch(() => undefined);
        };
        await vol;
        garde.current = null;
        setGare(false);
        vivant();
        return oui;
      },
    };
    const jouer = async () => {
      if (j.quoi === "boule") await jouerLaBoule(p, j);
      else if (j.quoi === "revanche") await revanche(p);
      else await JEUX[j.quoi](p, j.qui, j);
    };
    const ranger = () => {
      cadrer(null);
      regieRef.current?.disco(false);
      animations.forEach((a) => a.cancel());
    };
    // (rien ne dure : au pire, la scène rend la main)
    const tropLong = window.setTimeout(() => {
      if (coupe) return;
      coupe = true;
      ranger();
      suite.current.v.fini();
    }, 24_000);
    jouer()
      .catch((x) => {
        if (!(x instanceof Coupez)) console.warn("[scène]", x);
      })
      .finally(() => {
        if (coupe) return;
        window.clearTimeout(tropLong);
        ranger();
        suite.current.v.fini();
      });
    const enCours = finies.current;
    return () => {
      if (!coupe) ranger();
      coupe = true;
      window.clearTimeout(tropLong);
      minuteurs.forEach((t) => window.clearTimeout(t));
      enCours.clear();
      garde.current = null;
      setMots([]);
      setGare(false);
    };
  }, [id, regieRef]);
  return (
    <div ref={racine} className="pm-plateau" data-scene-joue={v.jeu?.quoi ?? ""}>
      <canvas ref={toile} aria-hidden="true" />
      {mots.map((m) => (
        <b key={m.id} className={m.z ? "zzz" : "boum"} style={{ left: m.x, top: m.y }} aria-hidden="true" data-boum={m.mot}>
          {m.mot}
        </b>
      ))}
      {gare ? (
        <button type="button" className="gare" onPointerDown={() => garde.current?.()} onClick={() => garde.current?.()} data-se-cacher>
          <span className="pm-verre">Touche pour te cacher</span>
        </button>
      ) : null}
    </div>
  );
}

/** Le ciel, ou la lumière du lieu ; et ce qui se joue par-dessus. */
export function DecorVivant({ v, etat, surNuage, lieu }: { v: SceneVivante; /** celui qu'on voit */ etat: EtatCiel | null; surNuage: boolean; lieu: string }) {
  const regieRef = useRef<Regie | null>(null);
  return (
    <>
      {surNuage ? <CielPeint etat={etat ?? "jour"} regieRef={regieRef} /> : <LieuPeint etat={etat} lieu={lieu} regieRef={regieRef} />}
      <Plateforme v={v} etat={etat} surNuage={surNuage} regieRef={regieRef} />
    </>
  );
}
/** Ce qu'on voit au-dessus d'eux ; sur un nuage, toujours un ciel. */
export const cielVu = (v: SceneVivante, surNuage: boolean, fond: Monde["fond"]): EtatCiel | null => v.ciel ?? (surNuage ? (cielDuFond(fond) ?? "jour") : null);

/** 👆 Le toucher : il rit, ou il se venge. */
export const Toucher = ({ v, k, nom }: { v: SceneVivante; k: Place; nom: string }) => (v.jeu ? null : <button type="button" className="pm-toucher-mini" aria-label={nom} onClick={() => v.toucher(k)} data-toucher={k} />);

/** ❄️ Posée entre eux : on la touche, ou on la lance du doigt. */
export function Boule({ v, bas }: { v: SceneVivante; bas: number }) {
  const [ou, setOu] = useState<{ x: number; y: number } | null>(null);
  const suivi = useRef<{ x: number; y: number; t: number }[]>([]);
  if (!v.deux || v.jeu) return null;
  const bouge = (e: Doigt<HTMLButtonElement>) => {
    if (!suivi.current.length) return;
    suivi.current = [...suivi.current.slice(0, 1), ...suivi.current.slice(1).slice(-5), { x: e.clientX, y: e.clientY, t: e.timeStamp }];
    const zoom = e.currentTarget.getBoundingClientRect().width / 48 || 1;
    const de = suivi.current[0];
    setOu({ x: (e.clientX - de.x) / zoom, y: (e.clientY - de.y) / zoom });
  };
  const lache = (e: Doigt<HTMLButtonElement>) => {
    const l = suivi.current;
    suivi.current = [];
    setOu(null);
    if (!l.length) return;
    const de = l[1] ?? l[0];
    const s = Math.max(16, e.timeStamp - de.t) / 1000;
    const peu = Math.hypot(e.clientX - l[0].x, e.clientY - l[0].y) < 8;
    v.lancer({ x: e.clientX, y: e.clientY, vx: peu ? 500 : (e.clientX - de.x) / s, vy: peu ? -200 : (e.clientY - de.y) / s });
  };
  return (
    <button
      type="button"
      className="pm-boule"
      style={{ bottom: bas, translate: ou ? `${ou.x}px ${ou.y}px` : undefined }}
      aria-label="Lancer une boule de neige"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        suivi.current = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
      }}
      onPointerMove={bouge}
      onPointerUp={lache}
      onPointerCancel={() => {
        suivi.current = [];
        setOu(null);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        const r = e.currentTarget.getBoundingClientRect();
        v.lancer({ x: r.left + r.width / 2, y: r.top + r.height / 2, vx: 500, vy: -200 });
      }}
      data-boule
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mini/scene/boule.webp" alt="" draggable={false} />
    </button>
  );
}

const ETOILES = "radial-gradient(1.5px 1.5px at 20% 30%,#fff,#0000),radial-gradient(2px 2px at 70% 18%,#fff,#0000),radial-gradient(1px 1px at 45% 55%,#fff,#0000),radial-gradient(1.5px 1.5px at 85% 65%,#fff,#0000),radial-gradient(1px 1px at 10% 70%,#fff,#0000)";
export const STYLES_SCENE = `
.pm-decor.vivant{pointer-events:none}
.pm-decor.vivant canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .6s}
.pm-decor.ciel.vivant:after{height:96px}
.pm-decor.ciel.vivant video{width:1px!important;height:1px!important;min-height:0;opacity:0}
.pm-decor.lieu i{position:absolute;inset:0}
.pm-decor.lieu .teinte{mix-blend-mode:multiply;transition:opacity 1.6s}
.pm-decor.lieu .aurore{mix-blend-mode:screen;background:radial-gradient(75% 55% at 50% 66%,#ffb978,#ff7d55b0 38%,#a8407a60 66%,#0000);opacity:0;translate:0 18%;transition:opacity 2.2s,translate 2.6s cubic-bezier(.2,.7,.3,1)}
.pm-decor.lieu .aurore.la{opacity:.85;translate:none}
.pm-decor.lieu .etoiles{background:${ETOILES};background-size:170px 150px,210px 190px,130px 150px,190px 170px,150px 130px;-webkit-mask-image:linear-gradient(#000 12%,#0000 38%);mask-image:linear-gradient(#000 12%,#0000 38%);opacity:0;transition:opacity 1.8s}
.pm-decor.lieu .etoiles.la{opacity:.85}
.pm-decor.lieu .astre{inset:auto;left:var(--x);top:var(--y);width:50px;height:50px;margin:-25px;border-radius:50%;opacity:0;translate:0 60px;transition:opacity 1.3s,translate 2s cubic-bezier(.2,.7,.3,1)}
.pm-decor.lieu .astre.la{opacity:1;translate:none}
.pm-decor.lieu .lune{background:center/112% url(/mini/scene/lune-astre.webp);box-shadow:0 0 36px 12px #bccaff66}
.pm-decor.lieu .soleil{background:radial-gradient(circle,#fffbe4 45%,#ffdc96 72%,#ffb65c);box-shadow:0 0 50px 24px #ffc27a90}
.pm-decor.lieu .disco{mix-blend-mode:soft-light;background:linear-gradient(110deg,#ff3d8f,#5b5bff,#20d0ff,#ff3d8f);background-size:300% 100%;animation:pm-disco 1.7s linear infinite}
@keyframes pm-disco{to{background-position:-300% 0}}
.pm-decor.lieu .flash{background:#e8eeff;opacity:0}
.pm-duo>.lui,.pm-duo>.pm-voisin{transform-origin:50% 74%}
.pm-lumiere{display:block;transition:filter 1.4s}
.pm-c.fil .pm-vivant,.pm-c.fil .pm-nuage{transition:filter 1.4s}
.pm-plateau{position:absolute;inset:0 0 -46px;z-index:4;pointer-events:none}
.pm-plateau canvas{position:absolute;inset:0;width:100%;height:100%;-webkit-mask-image:linear-gradient(#000 calc(100% - 46px),#0000);mask-image:linear-gradient(#000 calc(100% - 46px),#0000)}
.pm-plateau>b{position:absolute;z-index:2;white-space:nowrap;font:400 40px/1 var(--pm-bd),sans-serif}
.pm-plateau .boum{color:#ffe27a;-webkit-text-stroke:7px #111;paint-order:stroke fill;translate:-50% -50%;animation:pm-boum 1s both}
@keyframes pm-boum{0%{transform:scale(.2) rotate(-12deg)}16%{transform:scale(1.2) rotate(-6deg)}70%{transform:scale(1) rotate(-6deg);opacity:1}to{transform:scale(1.05) rotate(-6deg);opacity:0}}
.pm-plateau .zzz{font-size:28px;color:#e4ebff;text-shadow:0 2px 8px #0a1030;opacity:0;animation:pm-zzz 2.4s linear both}
@keyframes pm-zzz{0%{transform:scale(.3);opacity:0}20%{opacity:1}to{transform:translate(38px,-62px) scale(1.2) rotate(14deg);opacity:0}}
.pm-plateau .gare{position:absolute;inset:0;border:0;background:none;color:#fff;cursor:pointer;pointer-events:auto;display:flex;align-items:flex-end;justify-content:center;padding:0 0 4px;font:800 15px var(--pm-texte),sans-serif}
.pm-plateau .gare span{border-radius:999px;padding:9px 16px;background:#1d1229a6}
.pm-toucher-mini{position:absolute;z-index:3;inset:0 12% 18%;border:0;border-radius:40px;padding:0;background:none;cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent}
.pm-boule{position:absolute;z-index:4;left:50%;width:48px;height:48px;margin-left:-31px;border:0;padding:0;background:none;cursor:grab;pointer-events:auto;touch-action:none;display:grid;place-items:center;-webkit-tap-highlight-color:transparent;animation:pm-dit .5s}
.pm-boule img{width:27px;filter:drop-shadow(0 3px 3px #0b142a80);transition:scale .2s;-webkit-user-select:none;user-select:none}
@media (hover:hover){.pm-boule:hover img{scale:1.12}}
.pm-boule:active img{scale:1.25}
@media (min-width:900px){.pm-c.tchat .pm-plateau{left:50%;right:auto;width:min(calc(100vw - var(--col)),1000px);transform:translateX(-50%);-webkit-mask-image:linear-gradient(90deg,#0000,#000 9%,#000 91%,#0000);mask-image:linear-gradient(90deg,#0000,#000 9%,#000 91%,#0000)}}
@media (prefers-reduced-motion:reduce){.pm-plateau>b{animation-duration:.01s;animation-delay:.9s}.pm-decor.lieu .disco{animation:none}}
`;
