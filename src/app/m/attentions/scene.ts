/**
 * 🎬 LA SCÈNE D'UNE ATTENTION (`docs/univers/album.md` § 36) : le décor, les deux Mini-moi, le son, le doigt. Chaque attention est un
 * `Moment` (`plaisir.ts`, `voir.ts`, `la.ts`) dessiné image par image par-dessus. Rien ne vient d'un serveur, sauf les Mini-moi.
 */
import type { CleAttention, Trait } from "@/lib/direct/mini-attentions";
import { fondDuMonde, type CleFond } from "@/lib/direct/mini-monde";
import { ASSISE, ASSISE_REBORD } from "@/lib/direct/mini-scene";
import { leSon } from "../film";
import { ecouterSouffle } from "./micro";
import { creerLumiere, type Lumiere } from "./lumiere";

export type Point = { x: number; y: number };
type Dessin = CanvasRenderingContext2D;
export type Cote = "g" | "d";
/** `x`, `t`, `dt` : la toile, l'heure et le temps passé, en secondes. */
export type Moment = {
  /** `ici` : là où ils sont assis dans leur conversation, sans changer de lieu */
  decor: CleDecor | "ici";
  commence: () => void | Promise<void>;
  image: (x: Dessin, t: number, dt: number) => void;
  bas?: (p: Point) => void;
  bouge?: (p: Point) => void;
  leve?: () => void;
  efface?: () => void;
  /** le mot a changé */
  change?: () => void;
  /** « Pas cette fois » */
  refuse?: () => void;
  quitte?: () => void;
};
export type Reglages = {
  cle: CleAttention;
  /** il la prépare (sinon, il la reçoit) */
  prepare: boolean;
  prenom: string;
  /** leur monde à deux */
  ici: CleFond;
  mot: string;
  trait: Trait;
  /** 🎙️ la voix reçue, ou celle qu'il vient d'enregistrer */
  voix: string;
  /** 🚶 à gauche, à droite */
  marche: [string, string];
  images: { g: string; d: string };
  /** celui qu'on ne peut pas montrer : son ombre */
  ombre?: Cote;
  /** ce qu'on lui dit de faire */
  aide: (t: string) => void;
  /** il a tracé quelque chose, ou tout effacé */
  trace: (t: Trait) => void;
  /** c'est vécu ; à une invitation, ce qu'il répond */
  vecue: (oui: boolean) => void;
};

// ─── les décors ──────────────────────────────────────────────────────────────────────────────────────────────────────────

const NUIT = "brightness(.5) saturate(.6) hue-rotate(190deg)";
/** `muret` vide : ils sont sur le nuage ; `voile`, `nuage` : la lumière du ciel ; `large` : une image plus haute que les autres. */
type Voile = readonly (readonly [number, string])[];
type Decor = { image: string; muret?: string; sol: string; lumiere: string; voile?: Voile; nuage?: string; large?: [number, number] };
const role = (r: string) => ({ image: `/mini/decors/${r}.jpg`, muret: `/mini/decors/${r}-muret.webp` });
const monde = (m: string) => ({ image: `/mini/mondes/${m}.jpg`, muret: `/mini/mondes/${m}-muret.webp` });
const CIEL = "/mini/decors/ange.jpg";
export const DECORS = {
  rue: { ...role("detective"), sol: "#21170f", lumiere: "brightness(.92) sepia(.1)" },
  plage: { ...monde("plage"), sol: "#15141b", lumiere: "brightness(.95)" },
  pont: { ...role("normal"), sol: "#4a3038", lumiere: "sepia(.15)" },
  toit: { ...monde("toit"), sol: "#16202e", lumiere: "brightness(.95)" },
  ville: { ...role("heros"), sol: "#101528", lumiere: "sepia(.12)" },
  soiree: { image: "/mini/creer/rooftop.webp", large: [720, 1290], muret: "/mini/decors/showman-muret.webp", sol: "#1c0a08", lumiere: "brightness(1)" },
  pluie: { image: CIEL, sol: "#1b2440", voile: [[0, "#18213cf2"], [1, "#3a4665e0"]], nuage: "brightness(.5) saturate(.4)", lumiere: "brightness(.72) saturate(.6)" },
  aube: { image: CIEL, sol: "#5a2743", voile: [[0, "#3d2a7899"], [0.45, "#e0637f8c"], [1, "#ffb05a66"]], nuage: "sepia(.35) saturate(1.6) hue-rotate(-18deg)", lumiere: "sepia(.15) saturate(1.2) brightness(1.05)" },
  nuit: { image: CIEL, sol: "#0d1038", voile: [[0, "#04061af7"], [0.55, "#0b1038ee"], [1, "#2a2f78cc"]], nuage: NUIT, lumiere: "brightness(.8) saturate(.85)" },
} as const satisfies Record<string, Decor>;
export type CleDecor = keyof typeof DECORS;
/** La lumière des ciels de « votre monde » (celle de `monde.tsx`, qui bouge ; ici, il faut aussi pouvoir la peindre). */
const VOILES: Partial<Record<CleFond, Voile>> = {
  soleil: [[0, "#ffe39a38"], [0.6, "#ffe39a00"]],
  couchant: [[0, "#6a2a7ab0"], [0.45, "#ff6d4a90"], [1, "#ffae5a70"]],
  etoiles: [[0, "#070c36f5"], [0.55, "#1b1a5ae0"], [1, "#3a2f86b8"]],
  neige: [[0, "#5f7390c0"], [1, "#b9c8dcb0"]],
  pluie: [[0, "#141d36e8"], [0.6, "#2d3a5cc0"], [1, "#3a4668b0"]],
  orage: [[0, "#070b1cf5"], [0.6, "#1a2444d8"], [1, "#26315ad0"]],
};
const PLUVIEUX: readonly CleFond[] = ["pluie", "orage", "rue"];
const CLAIRS: readonly CleFond[] = ["soleil", "arc", "neige", "couchant", "pont"];
const NUAGE = "/mini/decors/nuage.webp";
const OMBRE = "drop-shadow(0 4px 4px #0006)";
type Boite = [x: number, y: number, l: number, h: number];

export const borne = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const hasard = (a: number, b: number) => a + Math.random() * (b - a);
export const toile = (l: number, h: number) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(l)), height: Math.max(1, Math.round(h)) });
export const pinceau = (c: HTMLCanvasElement, relu = false) => c.getContext("2d", { willReadFrequently: relu })!;
/** Une tache de lumière toute faite, qu'on repose cent fois par image. */
export function lueur(r: number, couleurs: [number, string][]) {
  const c = toile(r * 2, r * 2);
  const x = pinceau(c);
  const g = x.createRadialGradient(r, r, 0, r, r, r);
  for (const [a, b] of couleurs) g.addColorStop(a, b);
  x.fillStyle = g;
  x.fillRect(0, 0, r * 2, r * 2);
  return c;
}
export function poser(x: Dessin, img: CanvasImageSource, X: number, Y: number, r: number, a: number) {
  x.globalAlpha = a;
  x.drawImage(img, X - r, Y - r, r * 2, r * 2);
}

export type Scene = ReturnType<typeof creerScene>["s"];
export function creerScene(boite: HTMLElement, reglages: Reglages, moments: Record<CleAttention, (s: Scene) => Moment>) {
  const q = <T extends Element>(cle: string) => boite.querySelector<T>(`[data-a="${cle}"]`)!;
  const fx = q<HTMLCanvasElement>("fx");
  const x = pinceau(fx);
  const r = Math.min(window.devicePixelRatio || 1, 2);
  const minuteurs = new Set<number>();
  const adresses: string[] = [];
  const abandon = new AbortController();
  let parti = false;
  let boucle = 0;
  let dernier = 0;
  let debut = 0;
  let fait = false;
  let decor: Moment["decor"] = "ici";
  const decorDe = (cle: Moment["decor"]): Decor => {
    if (cle !== "ici") return DECORS[cle];
    const f = fondDuMonde(reglages.ici)!;
    return { image: f.image, muret: f.muret, sol: f.sol, lumiere: f.lumiere.replace(/drop-shadow\([^)]*\)/g, ""), nuage: f.nuage, voile: VOILES[reglages.ici] };
  };

  // ─── les images : passées par `fetch`, pour qu'une toile ait le droit de les relire ───
  const lues = new Map<string, Promise<HTMLImageElement>>();
  const image = (src: string) => {
    const deja = lues.get(src);
    if (deja) return deja;
    const la = (async () => {
      const im = new Image();
      if (!src) return im;
      try {
        const adresse = URL.createObjectURL(await (await fetch(src, { signal: abandon.signal })).blob());
        adresses.push(adresse);
        im.src = adresse;
      } catch {
        im.crossOrigin = "anonymous";
        im.src = src;
      }
      await im.decode().catch(() => undefined);
      return im;
    })();
    lues.set(src, la);
    return la;
  };
  /** Un des deux, ou son ombre. */
  const ombres = new Map<Cote, Promise<HTMLImageElement>>();
  const mini = (k: Cote) => {
    if (reglages.ombre !== k) return image(reglages.images[k]);
    const la =
      ombres.get(k) ??
      image(reglages.images[k]).then(async (im) => {
        const c = toile(im.naturalWidth, im.naturalHeight);
        const g = pinceau(c);
        if (im.naturalWidth) g.drawImage(im, 0, 0);
        g.globalCompositeOperation = "source-in";
        g.fillStyle = "#1c1430";
        g.fillRect(0, 0, c.width, c.height);
        const noire = new Image();
        noire.src = c.toDataURL();
        await noire.decode().catch(() => undefined);
        return noire;
      });
    ombres.set(k, la);
    return la;
  };
  /** (une image cassée ne casse pas la scène : elle manque) */
  const peindre = (g: Dessin, im: CanvasImageSource, ...b: Boite) => {
    if (!(im instanceof HTMLImageElement) || im.naturalWidth) g.drawImage(im, ...b);
  };

  const s = {
    ...reglages,
    W: boite.clientWidth,
    H: boite.clientHeight,
    r,
    calme: window.matchMedia("(prefers-reduced-motion:reduce)").matches,
    /** là où ils sont : il pleut ; il y fait jour */
    pleut: PLUVIEUX.includes(reglages.ici),
    clair: CLAIRS.includes(reglages.ici),
    parti: () => parti,
    image,
    peindre,
    police: `${getComputedStyle(document.body).getPropertyValue("--font-main-levee").trim() || "Caveat"},cursive`,
    places: { g: { x: 0, haut: 0 }, d: { x: 0, haut: 0 } } as Record<Cote, { x: number; haut: number }>,
    /** ce qui recouvre la scène entière : une vitre, une tasse */
    devant: (oui: boolean) => q("gl").classList.toggle("devant", oui),
    opacite: (o: number) => (q<HTMLElement>("gl").style.opacity = String(o)),
    /** Plus tard, si on est encore là. */
    apres(ms: number, faire: () => void) {
      const t = window.setTimeout(() => {
        minuteurs.delete(t);
        faire();
      }, ms);
      minuteurs.add(t);
    },
    /** Il parle : sa bulle, au-dessus de sa tête (ou ailleurs, quand la scène le dessine elle-même). */
    dit(k: Cote, texte: string, ou?: { x: number; y: number }) {
      const b = q<HTMLElement>(`b${k}`);
      const p = ou ?? { x: s.places[k].x, y: s.places[k].haut - 6 };
      b.textContent = texte;
      const l = b.offsetWidth / 2 + 10;
      b.style.left = `${borne(p.x, l, Math.max(l, s.W - l))}px`;
      b.style.bottom = `${s.H - p.y}px`;
      b.classList.add("la");
      son.note(740, 0.04, 0.12, "triangle");
    },
    taire: () => (["bg", "bd"] as const).forEach((b) => q(b).classList.remove("la")),
    /** C'est vécu. `texte` : ce que dit son Mini-moi. */
    fini(texte: string, oui = true, ou?: { x: number; y: number }) {
      if (fait || s.prepare) return;
      fait = true;
      s.dit("g", texte, ou);
      s.vecue(oui);
    },
    /** Le même endroit dans une autre lumière, posé par-dessus : il se découvre en cercle. */
    autreLumiere: (cle: CleDecor) => habiller("2", cle),
    cercle: (X: number, Y: number, rayon: number) => (q<HTMLElement>("chaud").style.clipPath = `circle(${Math.max(0, rayon)}px at ${X}px ${Y}px)`),
    /** La scène en une seule image : ce que la vitre déforme et floute. */
    async photo() {
      const c = toile(s.W, s.H);
      const g = pinceau(c);
      const p = placer(decor);
      const la = decorDe(decor);
      const l = await Promise.all([image(la.image), image(la.muret ?? NUAGE), mini("d"), mini("g")]);
      g.fillStyle = la.sol;
      g.fillRect(0, 0, s.W, s.H);
      [p.ciel, p.siege, ...(await assis())].forEach((b, i) => {
        if (b) peindre(g, l[i], ...b);
        if (i || !la.voile) return;
        const v = g.createLinearGradient(0, 0, 0, s.H);
        for (const [ou, c] of la.voile) v.addColorStop(ou, c);
        g.fillStyle = v;
        g.fillRect(0, 0, s.W, s.H);
      });
      const bas = g.createLinearGradient(0, s.H * 0.8, 0, s.H);
      bas.addColorStop(0, "#0000");
      bas.addColorStop(1, "#0009");
      g.fillStyle = bas;
      g.fillRect(0, 0, s.W, s.H);
      return c;
    },
    /** Des points bien écartés le long d'un texte manuscrit : des lucioles ou des graines viennent l'écrire. */
    pointsDuTexte(texte: string, n: number, cy: number, taille: number): [number, number][] {
      const { W, H } = s;
      const c = toile(W, H);
      const g = pinceau(c, true);
      const lignes = [""];
      let t = W * taille;
      const police = () => (g.font = `600 ${t}px ${s.police}`);
      police();
      for (const mot of texte.trim().split(/\s+/)) {
        const e = `${lignes[lignes.length - 1]} ${mot}`.trim();
        if (lignes[lignes.length - 1] && g.measureText(e).width > W * 0.84) lignes.push(mot);
        else lignes[lignes.length - 1] = e;
      }
      t *= Math.min(1, (W * 0.86) / Math.max(1, ...lignes.map((l) => g.measureText(l).width)), (H * 0.42) / (lignes.length * t * 0.82));
      police();
      g.textAlign = "center";
      g.textBaseline = "middle";
      lignes.forEach((l, i) => g.fillText(l, W / 2, cy + (i - (lignes.length - 1) / 2) * t * 0.82));
      const { data } = g.getImageData(0, 0, c.width, c.height);
      const pts: [number, number][] = [];
      for (let b = 0; b < c.height; b += 2) for (let a = 0; a < c.width; a += 2) if (data[(b * c.width + a) * 4 + 3] > 128) pts.push([a, b]);
      const pris: [number, number][] = [];
      for (let i = 0; i < n && pts.length; i++) {
        let [mieux, loin] = [pts[0], -1];
        for (let k = 0; k < 9; k++) {
          const p = pts[Math.floor(Math.random() * pts.length)];
          const pres = pris.reduce((m, o) => Math.min(m, (o[0] - p[0]) ** 2 + (o[1] - p[1]) ** 2), 1e9);
          if (pres > loin) [mieux, loin] = [p, pres];
        }
        pris.push(mieux);
      }
      return pris;
    },
    /** 🌬️ il souffle pour de vrai, de 0 à 1 (`micro` : ouvert) */
    micro: { ouvert: false, force: () => 0 },
    lumiere: null as Lumiere | null,
    son: null as unknown as Son,
  };

  function placer(cle: Moment["decor"]): { y0: number; petit: number; ciel: Boite; siege: Boite } {
    const { W, H } = s;
    const d = decorDe(cle);
    const y0 = H * 0.715;
    const petit = Math.min(W, H * 0.62);
    if (d.large) {
      const k = Math.max(W / d.large[0], y0 / d.large[1]);
      const m = W / 780 > y0 / 720 ? W / 780 : y0 / 720;
      return { y0, petit, ciel: [(W - d.large[0] * k) / 2, 0, d.large[0] * k, d.large[1] * k], siege: [(W - 780 * m) / 2, y0 - 1, 780 * m, 230 * m] };
    }
    const k = Math.max(W / 780, (d.muret ? y0 : H) / 720);
    const large = Math.min(W * 1.04, H * 0.66);
    return { y0, petit, ciel: [(W - 780 * k) / 2, (d.muret ? y0 : H) - 720 * k, 780 * k, 720 * k], siege: d.muret ? [(W - 780 * k) / 2, y0 - 1, 780 * k, 230 * k] : [(W - large) / 2, y0 - large * 0.1, large, large * 0.439] };
  }
  /** Où sont les deux, assis (à droite d'abord : le sien passe devant). */
  async function assis(): Promise<[Boite | null, Boite | null]> {
    const { y0, petit } = placer(decor);
    const surNuage = !decorDe(decor).muret;
    const h = petit * 0.47;
    const un = async (k: Cote): Promise<Boite | null> => {
      const im = await mini(k);
      const haut = y0 - h * (surNuage ? ASSISE : ASSISE_REBORD);
      const milieu = s.W / 2 + (k === "g" ? -1 : 1) * petit * 0.225;
      s.places[k] = { x: milieu, haut };
      if (!im.naturalWidth) return null;
      const l = (h * im.naturalWidth) / im.naturalHeight;
      return [milieu - l / 2, haut, l, h];
    };
    return [await un("d"), await un("g")];
  }
  const mettre = (el: HTMLElement, b: Boite | null) => {
    el.hidden = !b;
    if (b) Object.assign(el.style, { left: `${b[0]}px`, top: `${b[1]}px`, width: `${b[2]}px`, height: `${b[3]}px` });
  };
  /** `n` vide : la scène ; « 2 » : son double, dans une autre lumière. */
  async function habiller(n: "" | "2", cle: Moment["decor"]) {
    if (!n) decor = cle;
    const d = decorDe(cle);
    const p = placer(cle);
    const el = (k: string) => q<HTMLImageElement>(`${k}${n}`);
    if (!n) boite.style.background = d.sol;
    mettre(el("ciel"), p.ciel);
    mettre(el("siege"), p.siege);
    el("siege").style.filter = d.nuage ?? "none";
    q<HTMLElement>(`voile${n}`).style.background = d.voile ? `linear-gradient(${d.voile.map(([ou, c]) => `${c} ${ou * 100}%`).join()})` : "none";
    const [ciel, siege, lui, moi, b] = await Promise.all([image(d.image), image(d.muret ?? NUAGE), mini("d"), mini("g"), assis()]);
    if (parti) return;
    el("ciel").src = ciel.src;
    el("siege").src = siege.src;
    ([["d", lui, b[0]], ["g", moi, b[1]]] as const).forEach(([k, im, ou]) => {
      if (im.src) el(k).src = im.src;
      mettre(el(k), ou);
      el(k).style.filter = `${d.lumiere} ${OMBRE}`;
    });
  }

  const son = (s.son = creerSon());
  // (une toile neuve à chaque fois : une lumière éteinte ne se rallume pas)
  const vieille = q<HTMLCanvasElement>("gl");
  vieille.replaceWith(vieille.cloneNode());
  s.lumiere = creerLumiere(q<HTMLCanvasElement>("gl"), s.W, s.H, Math.min(r, 1.6));
  fx.width = Math.round(s.W * r);
  fx.height = Math.round(s.H * r);
  const moment = moments[reglages.cle](s);

  const tourner = (ms: number) => {
    boucle = requestAnimationFrame(tourner);
    debut ||= ms;
    const t = (ms - debut) / 1000;
    const dt = Math.min(0.05, Math.max(0, t - dernier));
    dernier = t;
    x.setTransform(r, 0, 0, r, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = "source-over";
    x.clearRect(0, 0, s.W, s.H);
    moment.image(x, t, dt);
  };
  void (async () => {
    // (les places des deux d'abord : leurs bulles, leur lumière en dépendent)
    await Promise.all([habiller("", moment.decor), document.fonts?.load(`600 80px ${s.police.split(",")[0]}`).catch(() => undefined)]);
    if (parti) return;
    await moment.commence();
    if (!parti) boucle = requestAnimationFrame(tourner);
  })();

  // ─── le doigt ───
  const touche = q<HTMLElement>("touche");
  const ou = (e: PointerEvent): Point => {
    const b = touche.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const bas = (e: PointerEvent) => {
    son.reveiller();
    try {
      touche.setPointerCapture(e.pointerId);
    } catch {
      /* (déjà relevé) */
    }
    moment.bas?.(ou(e));
  };
  const bouge = (e: PointerEvent) => {
    const tous = e.getCoalescedEvents?.() ?? [];
    for (const v of tous.length ? tous : [e]) moment.bouge?.(ou(v));
  };
  const leve = () => moment.leve?.();
  /** (au clavier : la barre d'espace est un doigt posé au milieu, les flèches le promènent) */
  let doigt: Point | null = null;
  const clavier = (e: KeyboardEvent) => {
    const pas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key !== " " && !pas) return;
    e.preventDefault();
    if (e.type === "keyup") {
      if (e.key === " ") {
        doigt = null;
        leve();
      }
      return;
    }
    if (!doigt) {
      son.reveiller();
      doigt = { x: s.W / 2, y: s.H * (reglages.cle === "cafe" ? 0.45 : 0.36) };
      moment.bas?.(doigt);
    } else if (pas) {
      doigt = { x: borne(doigt.x + pas[0] * 18, 0, s.W), y: borne(doigt.y + pas[1] * 18, 0, s.H) };
      moment.bouge?.(doigt);
    }
  };
  const menu = (e: Event) => e.preventDefault();
  touche.addEventListener("pointerdown", bas);
  touche.addEventListener("pointermove", bouge);
  touche.addEventListener("pointerup", leve);
  touche.addEventListener("pointercancel", leve);
  touche.addEventListener("keydown", clavier);
  touche.addEventListener("keyup", clavier);
  touche.addEventListener("contextmenu", menu);

  let couperMicro: (() => void) | null = null;
  return {
    s,
    moment,
    /** 🌬️ (pendant un toucher) `false` : il ne veut pas, ou ce téléphone ne sait pas */
    async souffler(): Promise<boolean> {
      son.reveiller();
      const m = await ecouterSouffle();
      if (!m) return false;
      if (parti) {
        m.couper();
        return false;
      }
      couperMicro = m.couper;
      s.micro = { ouvert: true, force: m.force };
      return true;
    },
    quitter() {
      if (parti) return;
      parti = true;
      cancelAnimationFrame(boucle);
      for (const t of minuteurs) window.clearTimeout(t);
      abandon.abort();
      moment.quitte?.();
      couperMicro?.();
      son.eteindre();
      s.lumiere?.eteindre();
      for (const a of adresses) URL.revokeObjectURL(a);
      touche.removeEventListener("pointerdown", bas);
      touche.removeEventListener("pointermove", bouge);
      touche.removeEventListener("pointerup", leve);
      touche.removeEventListener("pointercancel", leve);
      touche.removeEventListener("keydown", clavier);
      touche.removeEventListener("keyup", clavier);
      touche.removeEventListener("contextmenu", menu);
    },
  };
}

// ─── le son : fabriqué par le téléphone ──────────────────────────────────────────────────────────────────────────────────

type Son = ReturnType<typeof creerSon>;
/** Rien ne sonne avant le premier toucher. */
function creerSon() {
  let c: AudioContext | null = null;
  let sortie: GainNode | null = null;
  const continus = new Map<string, { f: BiquadFilterNode; g: GainNode; s: AudioBufferSourceNode }>();
  const voulus = new Map<string, [number, number, number]>();
  const bruit = (secondes: number, forme: (i: number, n: number) => number) => {
    const b = c!.createBuffer(1, Math.ceil(c!.sampleRate * secondes), c!.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * forme(i, d.length);
    return b;
  };
  const son = {
    reveiller() {
      const la = leSon();
      if (c) return;
      c = la;
      sortie = c.createGain();
      sortie.connect(c.destination);
      for (const [nom, v] of voulus) son.souffle(nom, ...v);
    },
    contexte: () => c,
    sortie: () => sortie,
    /** Un bruit qui dure (la pluie, le vent, un doigt sur la vitre), dont on règle la force. */
    souffle(nom: string, freq: number, force: number, largeur = 0.5) {
      voulus.set(nom, [freq, force, largeur]);
      if (!c || !sortie) return;
      let v = continus.get(nom);
      if (!v) {
        if (!force) return;
        const [src, f, g] = [c.createBufferSource(), c.createBiquadFilter(), c.createGain()];
        src.buffer = bruit(3, () => (nom === "pluie" && Math.random() > 0.004 ? 0.32 : 1));
        src.loop = true;
        f.type = "bandpass";
        g.gain.value = 0;
        src.connect(f).connect(g).connect(sortie);
        src.start();
        v = { f, g, s: src };
        continus.set(nom, v);
      }
      v.f.Q.value = largeur;
      v.f.frequency.setTargetAtTime(freq, c.currentTime, 0.08);
      v.g.gain.setTargetAtTime(force, c.currentTime, 0.1);
    },
    note(freq: number, force = 0.05, dure = 1.4, type: OscillatorType = "sine", retard = 0) {
      if (!c || !sortie) return;
      const [o, g, t] = [c.createOscillator(), c.createGain(), c.currentTime + retard];
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(force, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dure);
      o.connect(g).connect(sortie);
      o.start(t);
      o.stop(t + dure);
    },
    /** Quelques notes, l'une après l'autre : c'est arrivé. */
    accord: (notes: number[], pas = 160, force = 0.045) => notes.forEach((f, i) => son.note(f, force, 2.4, "sine", (i * pas) / 1000)),
    /** Un coup sourd qui descend : un cœur, un feu d'artifice. */
    coup(de: number, a: number, force: number, dure: number, retard = 0) {
      if (!c || !sortie) return;
      const [o, g, t] = [c.createOscillator(), c.createGain(), c.currentTime + retard];
      o.frequency.setValueAtTime(de, t);
      o.frequency.exponentialRampToValueAtTime(a, t + dure * 0.5);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(force, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dure);
      o.connect(g).connect(sortie);
      o.start(t);
      o.stop(t + dure);
    },
    /** Un pied sur le sol. */
    pas() {
      if (!c || !sortie) return;
      const [src, f, g] = [c.createBufferSource(), c.createBiquadFilter(), c.createGain()];
      src.buffer = bruit(0.09, (i, n) => Math.exp((-i / n) * 6));
      f.type = "lowpass";
      f.frequency.value = hasard(500, 800);
      g.gain.value = 0.3;
      src.connect(f).connect(g).connect(sortie);
      src.start();
    },
    /** Un enregistrement (une voix, une musique), qu'on arrête quand on veut ; `null` : il ne se lit pas. */
    async jouer(src: string, o: { force?: number; depuis?: number; vers?: AudioNode } = {}): Promise<{ duree: number; arreter: () => void; finie: () => boolean } | null> {
      if (!c || !sortie || !src) return null;
      const tampon = await fetch(src)
        .then((x) => x.arrayBuffer())
        .then((b) => c!.decodeAudioData(b))
        .catch(() => null);
      if (!tampon || !c || !sortie) return null;
      const [s, g] = [c.createBufferSource(), c.createGain()];
      s.buffer = tampon;
      g.gain.value = o.force ?? 1;
      s.connect(g).connect(o.vers ?? sortie);
      let finie = false;
      s.onended = () => (finie = true);
      s.start(0, Math.min(o.depuis ?? 0, Math.max(0, tampon.duration - 0.2)));
      const la = c;
      return {
        duree: tampon.duration,
        finie: () => finie,
        arreter: () => {
          if (finie) return;
          g.gain.setTargetAtTime(0, la.currentTime, 0.12);
          s.stop(la.currentTime + 0.6);
        },
      };
    },
    eteindre() {
      if (c && sortie) sortie.gain.setTargetAtTime(0, c.currentTime, 0.08);
      const [avant, tous] = [sortie, [...continus.values()]];
      window.setTimeout(() => {
        for (const v of tous) v.s.stop();
        avant?.disconnect();
      }, 500);
      c = sortie = null;
      continus.clear();
    },
  };
  return son;
}
