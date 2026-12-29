"use client";

/**
 * 😆 RÉAGIR D'UN GESTE (`docs/univers/album.md` § 18, maquette https://claude.ai/artifact/PekoYqG6GWUjcaLb1u38JW) : la bibliothèque qui
 * s'ouvre au-dessus du petit visage (ses Mini-moi, puis ce que chacun sait faire), le geste joué dans le décor de la conversation, et la
 * réaction posée sur le message.
 */
import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { boiteVisible, detourer } from "@/lib/direct/detourage-vert";
import { deQui, roleMini, type FilPublic, type MessagePublic, type RoleMini } from "@/lib/direct/mini-clikme";
import { GESTES, gesteMini, joueSeul, pourTous, saitFaire, seFilme, type DroitCoups, type Effet, type Geste, type MesGestes } from "@/lib/direct/mini-gestes";
import { PHRASE, REPONSE, type MotLettre } from "@/lib/direct/mini-lettres";
import type { CarteEnMain } from "./attraper";
import { Trace } from "./ecrans";
import { Tete } from "./messagerie";

type UnGeste = Extract<MessagePublic, { quoi: "geste" }>;
/** Une image de la vidéo, sans son vert ; rend la place du Mini-moi dedans. */
export function dessiner(c: HTMLCanvasElement, v: HTMLVideoElement) {
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g || !v.videoWidth) return null;
  if (c.width !== v.videoWidth) Object.assign(c, { width: v.videoWidth, height: v.videoHeight });
  g.drawImage(v, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height);
  detourer(im.data);
  g.putImageData(im, 0, 0);
  return im;
}
/** (dans la page, mais invisible : sinon Safari ne la lit pas) */
const Source = ({ video, src }: { video: RefObject<HTMLVideoElement | null>; src: string }) => <video ref={video} src={src} muted playsInline preload="auto" crossOrigin="anonymous" aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none" }} />;

/**
 * 🦸 L'ENVOL : les deux dans la même vidéo, posés pile à leur place. Le Héros vient chercher l'autre et sort par le haut ; ils traversent
 * le ciel, puis redescendent s'asseoir (la même vidéo, à l'envers). Les images passées se gardent découpées au plus juste.
 */
export function Envol({ src: adresse, hauteur, miroir, pret, fini }: { src: string; hauteur: number; miroir: boolean; pret: () => void; fini: () => void }) {
  const [src] = useState(adresse);
  const toile = useRef<HTMLCanvasElement>(null);
  const ciel = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const suite = useRef({ pret, fini });
  useEffect(() => {
    suite.current = { pret, fini };
  });
  useEffect(() => {
    const [c, h, v] = [toile.current, ciel.current, video.current];
    if (!c || !h || !v) return;
    type Image = { t: number; x: number; y: number; de: HTMLCanvasElement };
    const images: Image[] = [];
    let image = 0;
    let depuis = 0;
    let quoi: "monte" | "traverse" | "descend" = "monte";
    const fin = () => suite.current.fini();
    /** ceux où il le porte déjà, en entier dans l'image */
    const enVol = () => images.filter((i) => i.t > 1.35 && i.y > 4 && i.y + i.de.height < c.height - 4 && i.y < c.height * 0.3);
    const passer = (x: typeof quoi) => {
      quoi = x;
      depuis = performance.now();
    };
    const monter = () => {
      if (v.readyState < 2) return;
      if (images.at(-1)?.t === v.currentTime) return;
      const im = dessiner(c, v);
      const b = im && boiteVisible(im.data, c.width, c.height);
      if (!im) return;
      if (b && !images.length) {
        const k = hauteur / (b.bas - b.haut);
        const milieu = ((b.g + b.d) / 2) * k;
        Object.assign(c.style, { width: `${c.width * k}px`, height: `${c.height * k}px`, left: `calc(50% - ${milieu}px)`, top: `calc(100% - ${b.bas * k}px)`, transformOrigin: `${milieu}px 50%`, transform: miroir ? "scaleX(-1)" : "", opacity: "1" });
        suite.current.pret();
      }
      if (!b) return void (v.currentTime > 1.5 && passer("traverse"));
      const de = document.createElement("canvas");
      Object.assign(de, { width: b.d - b.g + 2, height: b.bas - b.haut + 2 });
      de.getContext("2d")!.drawImage(c, -b.g, -b.haut);
      images.push({ t: v.currentTime, x: b.g, y: b.haut, de });
    };
    const traverser = () => {
      const la = enVol();
      const p = (performance.now() - depuis) / 1500;
      if (!la.length || p >= 1) {
        h.style.opacity = "0";
        return passer("descend");
      }
      c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
      // (ils vont et viennent dans ces images-là : la cape claque, on ne voit pas de boucle)
      const n = Math.floor((performance.now() - depuis) / 55) % (2 * la.length);
      const { de } = la[n < la.length ? n : 2 * la.length - 1 - n];
      const cote = Math.ceil(Math.hypot(...la.reduce<[number, number]>((m, i) => [Math.max(m[0], i.de.width), Math.max(m[1], i.de.height)], [0, 0])));
      if (h.width !== cote) Object.assign(h, { width: cote, height: cote });
      const g = h.getContext("2d")!;
      g.clearRect(0, 0, cote, cote);
      g.save();
      g.translate(cote / 2, cote / 2);
      g.rotate(1 + Math.sin(p * 9) * 0.07);
      g.drawImage(de, -de.width / 2, -de.height / 2);
      g.restore();
      const taille = hauteur * 1.05;
      const sens = miroir ? -1 : 1;
      const x = (p - 0.5) * 620;
      const y = -hauteur * 1.02 - Math.sin(p * Math.PI) * 34 + Math.sin(p * 11) * 5;
      Object.assign(h.style, { opacity: "1", width: `${taille}px`, height: `${taille}px`, transform: `translate(${sens * x - taille / 2}px,${y}px) scaleX(${sens})` });
    };
    const descendre = () => {
      const t = (images.at(-1)?.t ?? 0) - ((performance.now() - depuis) / 1000) * 1.25;
      const i = images.findLast((x) => x.t <= t);
      if (!i) return fin();
      const g = c.getContext("2d")!;
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(i.de, i.x, i.y);
    };
    const tourner = () => {
      image = requestAnimationFrame(tourner);
      if (quoi === "monte") monter();
      else if (quoi === "traverse") traverser();
      else descendre();
    };
    const finie = () => quoi === "monte" && passer(images.length ? "traverse" : "descend");
    v.addEventListener("ended", finie);
    v.addEventListener("error", fin);
    const garde = window.setTimeout(() => !images.length && fin(), 12_000);
    const garde2 = window.setTimeout(fin, 24_000);
    v.play().catch(() => undefined);
    tourner();
    return () => {
      cancelAnimationFrame(image);
      window.clearTimeout(garde);
      window.clearTimeout(garde2);
      v.removeEventListener("ended", finie);
      v.removeEventListener("error", fin);
    };
  }, [hauteur, miroir]);
  return (
    <>
      <canvas ref={toile} style={{ position: "absolute", maxWidth: "none", opacity: 0, pointerEvents: "none", zIndex: 3 }} data-rush-geste="envol" />
      <canvas ref={ciel} style={{ position: "absolute", left: "50%", top: 0, maxWidth: "none", opacity: 0, pointerEvents: "none", zIndex: 3 }} data-dans-le-ciel />
      <Source video={video} src={src} />
    </>
  );
}

/** 🍅 À deux : l'un agit, l'autre subit. Chacun a sa vidéo ; `relais` les accorde (voir `RushDuGeste`). */
export type Coup = { effet: Effet; part: "agit" | "subit"; relais: EventTarget };
export const rouge = (d: Uint8ClampedArray, k: number) => d[k + 3] > 100 && d[k] > 120 && d[k + 1] < d[k] * 0.45 && d[k + 2] < d[k] * 0.45;
/** Combien de points comptent entre deux colonnes (de 0 à 1) : rouges (la tomate), ou lui. */
function compter({ data, width, height }: ImageData, de: number, a: number, quoi: "rouge" | "lui"): number {
  let n = 0;
  for (let y = 0; y < height; y += 2) for (let x = Math.floor(de * width); x < a * width; x += 2) if (quoi === "lui" ? data[(y * width + x) * 4 + 3] > 100 : rouge(data, (y * width + x) * 4)) n++;
  return (n * 4) / (width * height);
}
/** La tomate est passée chez l'autre : on ne la montre pas deux fois. */
function sansTomate(c: HTMLCanvasElement, im: ImageData) {
  const { data, width, height } = im;
  for (let y = 0; y < height; y++) for (let x = Math.floor(0.7 * width); x < width; x++) if (rouge(data, (y * width + x) * 4)) data[(y * width + x) * 4 + 3] = 0;
  c.getContext("2d")!.putImageData(im, 0, 0);
}

/**
 * 🎬 Il fait son geste, une fois, pile à la place de son image assise (`hauteur`) ; elle revient quand il a fini. `miroir` : tout est
 * tourné avec l'autre à droite, on retourne la vidéo quand il est à gauche.
 *
 * À deux, aucune vidéo ne tombe pile au même moment : celui qui subit avance, caché, jusqu'à l'instant où ça lui arrive (la tomate entre
 * dans son image) et attend là ; l'autre commence, et dès que sa tomate s'en va, ou que ses bras se tendent, il lui passe la main.
 *
 * `carte` : il attrape un message (`attraper.ts`).
 * `place` : la hauteur libre au-dessus de ses pieds. Un bras qui s'étire plus haut n'est pas coupé : on recule le temps qu'il redescende.
 */
export function RushDuGeste({ src: adresse, hauteur, place, carte, miroir, coup, pret, fini }: { src: string; hauteur: number; carte?: CarteEnMain; place?: number; miroir?: boolean; coup?: Coup; pret: () => void; fini: () => void }) {
  // (l'adresse signée peut changer d'une relecture à l'autre : il ne recommence pas)
  const [src] = useState(adresse);
  const toile = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const suite = useRef({ pret, fini, coup });
  useEffect(() => {
    suite.current = { pret, fini, coup };
  });
  useEffect(() => {
    const [c, v, duo] = [toile.current, video.current, suite.current.coup];
    if (!c || !v) return;
    const { effet, part, relais } = duo ?? {};
    const avecTomate = effet === "recoit" || effet === "attrape";
    let image = 0;
    let vu = false;
    let montre = false;
    /** celui qui subit est en place ; le coup est parti (`parti` : à quelle heure) */
    let arme = false;
    let parti = 0;
    let base = 0;
    let bord = 1;
    /** où sont ses pieds, combien de points à l'écran pour un de la vidéo, et de combien on a reculé */
    let pieds = 0;
    let echelle = 1;
    let recul = 1;
    const fin = () => suite.current.fini();
    const jouer = () => void v.play().catch(() => undefined);
    const montrer = () => {
      if (montre) return;
      montre = true;
      c.style.opacity = "1";
      suite.current.pret();
    };
    const dire = (x: "arme" | "parti") => relais?.dispatchEvent(new Event(x));
    const enPlace = () => {
      if (arme) return;
      arme = true;
      if (part === "agit") jouer();
    };
    const part2 = () => {
      if (parti) return;
      parti = performance.now();
      if (part !== "subit") return;
      montrer();
      jouer();
    };
    const peindre = () => {
      image = requestAnimationFrame(peindre);
      if (v.readyState < 2) return;
      const im = dessiner(c, v);
      if (!im) return;
      if (!vu) {
        // (sa première image, c'est son image assise : elle donne sa taille et sa place)
        const b = boiteVisible(im.data, c.width, c.height);
        if (!b) return;
        vu = true;
        const k = hauteur / (b.bas - b.haut);
        const milieu = ((b.g + b.d) / 2) * k;
        Object.assign(c.style, { width: `${c.width * k}px`, height: `${c.height * k}px`, left: `calc(50% - ${milieu}px)`, top: `${-b.haut * k}px`, transformOrigin: `${milieu}px 50%`, transform: miroir ? "scaleX(-1)" : "" });
        [pieds, echelle] = [b.bas, k];
        bord = Math.min(0.96, b.d / c.width + 0.07);
        base = effet === "tombe" ? compter(im, bord, 1, "lui") : part === "agit" ? compter(im, 0.8, 1, "rouge") : compter(im, 0, 0.12, "rouge");
        if (part !== "subit") montrer();
      }
      if (place) {
        const haut = boiteVisible(im.data, c.width, c.height)?.haut ?? 0;
        recul += (Math.min(1, place / Math.max(1, (pieds - haut) * echelle)) - recul) * 0.4;
        Object.assign(c.style, { transformOrigin: c.style.transformOrigin.replace(/ .*/, ` ${pieds * echelle}px`), transform: `scale(${miroir ? -recul : recul}, ${recul})` });
      }
      carte?.peindre(c, im);
      if (part === "subit" && !arme) {
        if (effet === "salue" ? false : effet === "tombe" ? v.currentTime < 0.45 : v.currentTime < 1.2 && compter(im, 0, 0.12, "rouge") < base + 0.001) return;
        arme = true;
        v.pause();
        // (la tomate n'est jamais venue : au moins, il est touché vite)
        if (avecTomate && v.currentTime >= 1.2) v.currentTime = 0.4;
        dire("arme");
      } else if (part === "agit") {
        const lance = effet === "salue" ? v.currentTime > 1 : effet === "tombe" ? v.currentTime > 0.5 && compter(im, bord, 1, "lui") > base + 0.0015 : v.currentTime > 0.7 && compter(im, 0.8, 1, "rouge") > base + 0.0015;
        if (!parti && arme && (lance || v.currentTime > (effet === "tombe" ? 1.4 : 2))) dire("parti");
        if (parti && avecTomate && performance.now() - parti < 600) sansTomate(c, im);
      }
    };
    v.addEventListener("ended", fin);
    v.addEventListener("error", fin);
    relais?.addEventListener("arme", enPlace);
    relais?.addEventListener("parti", part2);
    // (un réseau trop lent, un téléphone qui refuse de lire : on n'attend pas pour toujours)
    const garde = window.setTimeout(() => (vu ? part === "agit" && enPlace() : fin()), 12_000);
    const garde2 = window.setTimeout(fin, 24_000);
    if (part !== "agit") jouer();
    peindre();
    return () => {
      cancelAnimationFrame(image);
      window.clearTimeout(garde);
      window.clearTimeout(garde2);
      v.removeEventListener("ended", fin);
      v.removeEventListener("error", fin);
      relais?.removeEventListener("arme", enPlace);
      relais?.removeEventListener("parti", part2);
    };
  }, [hauteur, place, carte, miroir]);
  return (
    <>
      <canvas ref={toile} className={coup?.effet === "tombe" && coup.part === "subit" ? "tombe" : coup?.effet === "salue" && coup.part === "agit" ? "fete" : undefined} style={{ position: "absolute", maxWidth: "none", opacity: 0, pointerEvents: "none" }} data-rush-geste={coup?.part ?? "seul"} />
      <Source video={video} src={src} />
    </>
  );
}

/** Son visage au plus fort du geste ; pas encore filmé, son visage de tous les jours. */
function Vignette({ clip, image, children }: { clip: string; image: string; children?: ReactNode }) {
  const [src] = useState(clip);
  const [la, setLa] = useState(false);
  const toile = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const [c, v] = [toile.current, video.current];
    if (!c || !v) return;
    const placer = () => (v.currentTime = Math.min(1.3, (v.duration || 3) / 2));
    const montrer = () => {
      const tout = document.createElement("canvas");
      const im = dessiner(tout, v);
      const b = im && boiteVisible(im.data, tout.width, tout.height);
      if (!b) return;
      const cote = (b.bas - b.haut) * 0.56;
      const tete = boiteVisible(im.data.slice(0, Math.ceil(b.haut + (b.bas - b.haut) * 0.25) * tout.width * 4), tout.width, Math.ceil(b.haut + (b.bas - b.haut) * 0.25)) ?? b;
      Object.assign(c, { width: 120, height: 120 });
      c.getContext("2d")!.drawImage(tout, (tete.g + tete.d) / 2 - cote / 2, b.haut - cote * 0.06, cote, cote, 0, 0, 120, 120);
      setLa(true);
    };
    if (v.readyState >= 1) placer();
    v.addEventListener("loadedmetadata", placer);
    v.addEventListener("seeked", montrer);
    return () => {
      v.removeEventListener("loadedmetadata", placer);
      v.removeEventListener("seeked", montrer);
    };
  }, []);
  return (
    <span className="pm-vignette" data-vignette={la ? "filmee" : "visage"}>
      {la ? null : <Tete image={image} taille={52} />}
      {src ? (
        <>
          <canvas ref={toile} hidden={!la} />
          <Source video={video} src={src} />
        </>
      ) : null}
      {children ? <i>{children}</i> : null}
    </span>
  );
}

/** 📚 Au-dessus du petit visage : ses Mini-moi, puis les gestes de celui qui joue. */
export function Bibliotheque({ seul, roles, role, gestes, coups, lu, changer, faire }: { /** 🪑 l'autre n'a pas de Mini-moi : ce qui se joue à deux est fermé, et dit pourquoi */ seul?: () => void; coups: DroitCoups; /** on lui a écrit, et pas de réponse */ lu: boolean; roles: { cle: RoleMini; image: string }[]; role: RoleMini; gestes: NonNullable<MesGestes>; changer: (r: RoleMini) => void; faire: (g: Geste) => void }) {
  const image = roles.find((r) => r.cle === role)?.image ?? "";
  return (
    <div className="pm-tiroir pm-gestes" role="group" aria-label="Réagir" data-bibliotheque>
      {roles.length > 1 ? (
        <div className="qui" role="group" aria-label="Changer de Mini-moi">
          {roles.map((r) => (
            <button key={r.cle} type="button" aria-pressed={r.cle === role} aria-label={roleMini(r.cle).nom} onClick={() => r.cle !== role && changer(r.cle)} data-changer={r.cle}>
              <Tete image={r.image} taille={34} />
            </button>
          ))}
        </div>
      ) : null}
      <div className="quoi">
        {/* (🌟 ses pouvoirs, eux, se jouent sur un message : `super.tsx`) */}
        {GESTES.filter((g) => seFilme(g.cle) && saitFaire(role, g.cle) && (pourTous(g.cle) || coups !== "non") && (g.cle !== "vu" || lu)).map((g) => {
          const clip = gestes.find((x) => x.role === role && x.geste === g.cle)?.clip ?? "";
          const aDeux = seul && !joueSeul(g.cle);
          return (
            <button key={g.cle} type="button" className={aDeux ? "a-deux" : undefined} aria-label={aDeux ? `${g.nom} : à deux seulement` : undefined} onClick={() => (aDeux ? seul() : faire(g.cle))} data-geste={g.cle}>
              <Vignette key={`${role} ${clip ? "clip" : ""}`} clip={clip} image={image}>
                {aDeux ? <Trace t="cadenas" taille={17} /> : pourTous(g.cle) ? null : <Trace t={g.cle === "vu" ? "louche" : g.cle} taille={19} />}
              </Vignette>
              {g.nom}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Les gestes d'une conversation : ceux qu'on n'a pas encore vus se jouent l'un après l'autre, dès qu'ils sont filmés ; toucher une
 * réaction la rejoue. `vite` : l'un d'eux se filme, on relit plus souvent.
 */
export function useGestes(fil: Pick<FilPublic, "messages"> | null, nom: string) {
  const gestes = (fil?.messages ?? []).filter((m): m is UnGeste => m.quoi === "geste");
  /** ceux d'avant (vus déjà), et ceux qui viennent de se jouer */
  const [vus, setVus] = useState<ReadonlySet<string> | null>(null);
  const [revoir, setRevoir] = useState("");
  /** (chaque lecture est la sienne : le même geste se rejoue depuis le début) */
  const [tour, setTour] = useState(0);
  // (à la première lecture : seuls ceux qui sont arrivés depuis se jouent)
  if (fil && !vus) setVus(new Set(gestes.filter((m) => !m.neuf).map((m) => m.id)));
  const aVenir = gestes.filter((m) => vus && !vus.has(m.id) && (m.clip || m.attend));
  const joue = gestes.find((m) => m.id === revoir && m.clip) ?? aVenir.find((m) => m.clip) ?? null;
  const attend = aVenir.find((m) => !m.clip && m.moi);
  const fini = () => {
    setRevoir("");
    setTour((x) => x + 1);
    if (joue) setVus((x) => new Set([...(x ?? []), joue.id]));
  };
  const pastille = (m: UnGeste, seul = false) => {
    const g = gesteMini(m.geste);
    return (
      <button key={m.id} type="button" className={`pm-reaction${m.moi ? " moi" : ""}${seul ? " seul" : ""}`} onClick={() => setRevoir(m.id)} aria-label={`${m.moi ? "Ta réaction" : `La réaction ${deQui(nom)}`} : ${g?.nom ?? ""}, revoir`} data-reaction={m.geste} data-clip={m.clip ? "pret" : m.attend ? "attend" : "rate"}>
        <Tete image={m.image} taille={30} />
      </button>
    );
  };
  return {
    joue,
    tour,
    fini,
    /** 🌟 les messages que quelqu'un a soulevés (déjà vus) : ils gardent leur liseré d'or */
    souleves: new Set(gestes.filter((m) => m.geste === "soulever" && vus?.has(m.id)).map((m) => m.sur)),
    vite: gestes.some((m) => m.attend),
    /** ce qu'il dit pendant qu'on le filme */
    dit: attend ? (gesteMini(attend.geste)?.attente ?? "") : "",
    /** les réactions posées sur ce message */
    sur: (message: string) => gestes.filter((m) => m.sur === message).map((m) => pastille(m)),
    /** sans message à qui se tenir (il a été retiré, ou rien n'était encore dit) */
    seul: (m: UnGeste) => (fil?.messages.some((x) => x.id === m.sur) ? null : pastille(m, true)),
  };
}

/** 💌 Les gestes d'une conversation par lien (§ 29) : un seul des deux a un Mini-moi, toujours assis à gauche ; il les joue seul. */
export function useGestesDeLaLettre(mots: MotLettre[] | null, nom: string) {
  const messages = mots && [PHRASE, REPONSE].map((id): MessagePublic => ({ id, moi: false, le: "", quoi: "mot", texte: "" })).concat(mots.map(({ id, moi, le, texte, geste }) => (geste ? { id, moi, le, quoi: "geste", ...geste } : { id, moi, le, quoi: "mot", texte })));
  const g = useGestes(messages && { messages }, nom);
  const { joue } = g;
  return {
    ...g,
    /** à jouer dans la scène */
    scene: joue ? { id: `${joue.id}-${g.tour}`, clip: joue.clip, image: joue.image, parleur: 0 as const, dit: gesteMini(joue.geste)?.dit, vers: !pourTous(joue.geste), fini: g.fini } : undefined,
    /** ce message, et la réaction posée dessus */
    avec: (id: string, moi: boolean, ligne: ReactNode, ciel = false) => {
      const la = g.sur(id);
      return la.length ? (
        <div key={id} className={`pm-avec${ciel ? " ciel" : moi ? " moi" : ""}`}>
          {ligne}
          {la}
        </div>
      ) : (
        <Fragment key={id}>{ligne}</Fragment>
      );
    },
    seulement: (id: string) => {
      const m = messages?.find((x) => x.id === id);
      return m?.quoi === "geste" ? g.seul(m) : null;
    },
  };
}
