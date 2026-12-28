/**
 * 🌟 LE JEU DU SUPER MINI-MOI (`docs/univers/super-mini-moi.md`) : il quitte sa place dans la scène, vole derrière les messages, se pose
 * devant celui qu'on a touché, puis le soulève, le casse, ou se moque de celui qui l'a écrit. Tout se dessine sur deux toiles posées sur
 * la conversation le temps du pouvoir, puis retirées ; rien n'est calculé ailleurs que dans le téléphone.
 *
 * Il se compte en « unités » : debout ou assis, il en fait 200 de haut. `S` : où sont ses pieds, en pixels de l'écran.
 */
import { boiteVisible } from "@/lib/direct/detourage-vert";
import { POSES, PRISES_DU_POUVOIR, type ClipsSuper, type Pouvoir, type PriseSuper } from "@/lib/direct/mini-super";
import { dessiner, rouge } from "./gestes";

type Point = [number, number];
type Boite = NonNullable<ReturnType<typeof boiteVisible>>;
type Rect = { x: number; y: number; w: number; h: number };
/** Une vidéo prête : sa dernière image, sans le vert. */
type Prise = { nom: PriseSuper; v: HTMLVideoElement; c: HTMLCanvasElement; im: ImageData | null; b: Boite | null; vu: number };
/** Ce qu'on a mesuré dans une prise, en secondes et en points de la vidéo. */
type Mesures = { touche: number; x: number; y: number };
type Grain = { x: number; y: number; vx: number; vy: number; g: number; f: number; r: number; gr: number; c: string; flou: boolean; coeur?: boolean; o: number; t: number; vie: number };
type Eclat = { im: HTMLCanvasElement; w: number; h: number; ox: number; oy: number; bx: number; by: number; dx: number; dy: number; x: number; y: number; vx: number; vy: number; z: number; vz: number; a: number; va: number; rx: number; vrx: number; ry: number; vry: number; o: number; t: number; mode: "vole" | "retour"; bords: Point[]; aire: number; loin: boolean; sol: number; depuis?: { x: number; y: number; a: number; rx: number; ry: number; attente: number; courbe: number } };

const R = (a: number, b: number) => a + Math.random() * (b - a);
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const doux = (u: number) => u * u * (3 - 2 * u);
const vers = (a: number, b: number, k: number) => a + (b - a) * k;
const dors = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
const TOUR = Math.PI * 2;
const OR = ["#fff3c4", "#ffd76a", "#ffb52e", "#ffffff"];
const JUS = ["#d3271c", "#e8412b", "#a9160f", "#f7c46a"];
const DEMI = 100;
export const calme = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches;

// ─── les sons, fabriqués par le téléphone ; la voix de dessin animé, trois prises ────────────────────────────────────────

let son: AudioContext | null = null;
const leSon = () => {
  // (rien ne sonne avant le premier toucher)
  if (!navigator.userActivation?.hasBeenActive) return null;
  try {
    son ??= new AudioContext();
    if (son.state === "suspended") void son.resume();
    return son;
  } catch {
    return null;
  }
};
function bruit(secondes: number, f0: number, f1: number, force: number) {
  const c = leSon();
  if (!c) return;
  const n = Math.ceil(c.sampleRate * secondes);
  const b = c.createBuffer(1, n, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const [s, q, g] = [c.createBufferSource(), c.createBiquadFilter(), c.createGain()];
  s.buffer = b;
  q.type = "lowpass";
  q.frequency.setValueAtTime(f0, c.currentTime);
  q.frequency.exponentialRampToValueAtTime(f1, c.currentTime + secondes);
  g.gain.value = force * 0.5;
  s.connect(q).connect(g).connect(c.destination);
  s.start();
}
/** Une note de sifflet à coulisse. */
function siffle(f0: number, f1: number, secondes: number) {
  const c = leSon();
  if (!c) return;
  const [t, o, g] = [c.currentTime, c.createOscillator(), c.createGain()];
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + secondes);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.13, t + 0.03);
  g.gain.setValueAtTime(0.13, t + secondes * 0.8);
  g.gain.linearRampToValueAtTime(0, t + secondes);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(t + secondes + 0.02);
}
const voix = new Map<number, Promise<AudioBuffer | null>>();
let tourDeVoix = 0;
const laVoix = () => {
  const k = (tourDeVoix++ % 3) + 1;
  const c = leSon();
  if (!c) return Promise.resolve(null);
  const la = voix.get(k) ?? fetch(`/mini/super/gna-${k}.mp3`).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).catch(() => (voix.delete(k), null));
  voix.set(k, la);
  return la;
};
const secouerLeTelephone = (motif: number[]) => {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(motif);
};

// ─── les vidéos ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** (l'adresse signée change d'une relecture à l'autre : le fichier, non) */
const fichiers = new Map<string, Promise<string>>();
const mesures = new Map<string, Mesures>();
const cleDe = (adresse: string) => adresse.split("?")[0];
/** Sa vidéo, en entier dans le téléphone : elle repart sans attendre. */
function charger(adresse: string): Promise<string> {
  const cle = cleDe(adresse);
  const la =
    fichiers.get(cle) ??
    fetch(adresse).then(async (r) => {
      if (!r.ok) throw new Error(`vidéo ${r.status}`);
      return URL.createObjectURL(await r.blob());
    });
  la.catch(() => fichiers.delete(cle));
  fichiers.set(cle, la);
  return la;
}
/** Le plus loin à gauche, à la hauteur de la poitrine : son poing. */
function poingDe(im: ImageData): { x: number; y: number } | null {
  const { h, bas } = POSES.poing;
  let x0 = im.width;
  let [somme, n] = [0, 0];
  for (let y = Math.round((bas - h * 0.85) / 2); y < (bas - h * 0.38) / 2; y++)
    for (let x = 0; x < x0 + 3 && x < im.width; x++)
      if (im.data[(y * im.width + x) * 4 + 3] > 120) {
        if (x < x0 - 3) [somme, n] = [0, 0];
        x0 = Math.min(x0, x);
        somme += y;
        n++;
        break;
      }
  return n ? { x: x0, y: somme / n } : null;
}
/** La part de rouge dans son visage. */
function rougeAuVisage(im: ImageData): number {
  const { h, bas, x } = POSES.splatch;
  const [x0, x1, y0, y1] = [(x - h * 0.3) / 2, (x + h * 0.3) / 2, (bas - h) / 2, (bas - h * 0.45) / 2].map((v) => Math.max(0, Math.round(v)));
  let n = 0;
  for (let j = y0; j < y1; j += 2) for (let i = x0; i < x1; i += 2) if (rouge(im.data, (j * im.width + i) * 4)) n++;
  return (n * 4) / ((x1 - x0) * (y1 - y0));
}

// ─── les messages ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Les morceaux d'un message cassé, tant qu'on ne l'a pas recollé. */
const casses = new WeakMap<HTMLElement, Eclat[]>();

/** Le message, dessiné : pour le casser en vrais morceaux. */
function photographier(b: HTMLElement): { c: HTMLCanvasElement; w: number; h: number } {
  const r = b.getBoundingClientRect();
  const c = document.createElement("canvas");
  Object.assign(c, { width: Math.ceil(r.width * 2), height: Math.ceil(r.height * 2) });
  const g = c.getContext("2d")!;
  const st = getComputedStyle(b);
  g.scale(2, 2);
  g.fillStyle = st.backgroundColor;
  g.beginPath();
  g.roundRect(0, 0, r.width, r.height, [st.borderTopLeftRadius, st.borderTopRightRadius, st.borderBottomRightRadius, st.borderBottomLeftRadius].map((v) => parseFloat(v) || 0));
  g.fill();
  const l = g.createLinearGradient(0, 0, 0, r.height);
  l.addColorStop(0, "#ffffff55");
  l.addColorStop(0.5, "#ffffff00");
  l.addColorStop(1, "#00000014");
  g.fillStyle = l;
  g.fill();
  g.fillStyle = st.color;
  g.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
  const texte = b.firstChild;
  if (texte instanceof Text) {
    const ici = document.createRange();
    for (const m of texte.data.matchAll(/\S+/g)) {
      ici.setStart(texte, m.index);
      ici.setEnd(texte, m.index + m[0].length);
      const k = ici.getClientRects()[0];
      if (k) g.fillText(m[0], k.left - r.left, k.top - r.top + k.height * 0.5 + parseFloat(st.fontSize) * 0.345);
    }
  }
  return { c, w: r.width, h: r.height };
}
/** Des morceaux plus petits près de l'impact : chaque point de l'image va au germe le plus proche. */
function briser(im: { c: HTMLCanvasElement; w: number; h: number }, x: number, y: number, ix: number, iy: number): Eclat[] {
  const { w, h } = im;
  const n = Math.round(borne((w * h) / 300, 30, 60));
  const germes = Array.from({ length: n }, (_, i): Point => {
    if (i >= n * 0.42) return [R(0, w), R(0, h)];
    const [a, d] = [R(0, TOUR), R(4, 40)];
    return [borne(ix + Math.cos(a) * d * 1.3, 1, w - 1), borne(iy + Math.sin(a) * d * 0.8, 1, h - 1)];
  });
  return germes.flatMap((p, i) => {
    let bords: Point[] = [[0, 0], [w, 0], [w, h], [0, h]];
    for (const [j, q] of germes.entries()) {
      if (i === j) continue;
      const [nx, ny] = [q[0] - p[0], q[1] - p[1]];
      const m = (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2;
      const cote = (v: Point) => v[0] * nx + v[1] * ny - m;
      bords = bords.flatMap((a, k) => {
        const b = bords[(k + 1) % bords.length];
        const [sa, sb] = [cote(a), cote(b)];
        const t = sa / (sa - sb);
        return [...(sa <= 0 ? [a] : []), ...(sa * sb < 0 ? [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as Point] : [])];
      });
    }
    if (bords.length < 3) return [];
    const [xs, ys] = [bords.map((b) => b[0]), bords.map((b) => b[1])];
    const [x0, y0, x1, y1] = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1];
    const c = document.createElement("canvas");
    Object.assign(c, { width: Math.ceil((x1 - x0) * 2), height: Math.ceil((y1 - y0) * 2) });
    const g = c.getContext("2d")!;
    g.scale(2, 2);
    g.translate(-x0, -y0);
    g.beginPath();
    bords.forEach((b, k) => (k ? g.lineTo(...b) : g.moveTo(...b)));
    g.closePath();
    g.save();
    g.clip();
    g.drawImage(im.c, 0, 0, w, h);
    g.restore();
    // (la tranche ne se voit que là où il y a de la matière)
    g.globalCompositeOperation = "source-atop";
    g.lineWidth = 1.1;
    const l = g.createLinearGradient(x0, y0, x1, y1);
    l.addColorStop(0, "#ffffffd0");
    l.addColorStop(1, "#00000050");
    g.strokeStyle = l;
    g.stroke();
    const [cx, cy] = [xs.reduce((a, b) => a + b) / xs.length, ys.reduce((a, b) => a + b) / ys.length];
    return [{ im: c, w: x1 - x0, h: y1 - y0, ox: cx - x0, oy: cy - y0, bx: x, by: y, dx: cx, dy: cy, x: x + cx, y: y + cy, vx: 0, vy: 0, z: 0, vz: 0, a: 0, va: 0, rx: 0, vrx: 0, ry: 0, vry: 0, o: 1, t: 0, mode: "vole", bords, aire: (x1 - x0) * (y1 - y0), loin: false, sol: 0 }];
  });
}
/** « T'es en retard » → « gNaGnAgNa t'Es En ReTaRd gNaGnA » */
export function singer(texte: string): string {
  let k = 0;
  const tordre = (x: string) => [...x].map((c) => (/\p{L}/u.test(c) ? (k++ % 2 ? c.toUpperCase() : c.toLowerCase()) : c)).join("");
  let m = texte.replace(/[.\s…]+$/, "");
  if (m.length > 54) m = `${m.slice(0, 54).replace(/\s+\S*$/, "")}…`;
  return [tordre("gnagnagna"), tordre(m), tordre("gnagna")].join(" ");
}

// ─── la scène d'un pouvoir ───────────────────────────────────────────────────────────────────────────────────────────────

class Jeu {
  S = { nom: null as PriseSuper | null, x: 0, y: 0, sc: 1, rot: 0, mir: false, op: 0, et: 0, vet: 0, trace: false };
  /** pixels par unité */
  u = 1;
  private prises = new Map<PriseSuper, Prise>();
  private derriere: HTMLCanvasElement;
  private devant: HTMLCanvasElement;
  /** par-dessus tout : le message porté, la bulle, la tomate */
  haut: HTMLElement;
  private videos: HTMLElement;
  private image = 0;
  private avant = performance.now();
  private trace: { x: number; y: number; t: number }[] = [];
  private grains: Grain[] = [];
  private ondes: { x: number; y: number; r: number; plat: number; t: number }[] = [];
  private eclats: Eclat[] = [];
  private sale = false;
  private vitesse = 0;
  private dernier: Point | null = null;
  /** ses images du départ : il se rassoit avec, à l'envers */
  private depart: { t: number; c: HTMLCanvasElement; x: number; y: number }[] = [];
  private assoit: { image: number; k: number; x0: number; y0: number } | null = null;
  private flou: HTMLCanvasElement;
  fini = false;

  constructor(private ecran: HTMLElement) {
    const creer = <K extends keyof HTMLElementTagNameMap>(quoi: K, classe: string) => {
      const e = document.createElement(quoi);
      e.className = classe;
      e.setAttribute("aria-hidden", "true");
      ecran.append(e);
      return e;
    };
    this.derriere = creer("canvas", "pm-super");
    this.haut = creer("div", "pm-super haut");
    this.devant = creer("canvas", "pm-super eclats");
    this.videos = creer("div", "pm-super videos");
    this.flou = document.createElement("canvas");
    this.flou.width = this.flou.height = 64;
    const g = this.flou.getContext("2d")!;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    ([[0, "#ffffff"], [0.35, "#ffffffd0"], [1, "#ffffff00"]] as const).forEach(([a, c]) => r.addColorStop(a, c));
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    this.tailler();
    window.addEventListener("resize", this.tailler);
    this.image = requestAnimationFrame(this.tourner);
  }
  private tailler = () => {
    const { clientWidth: w, clientHeight: h } = this.ecran;
    for (const [c, d] of [[this.derriere, Math.min(2, devicePixelRatio || 1)], [this.devant, Math.min(1.5, devicePixelRatio || 1)]] as const) Object.assign(c, { width: Math.round(w * d), height: Math.round(h * d) });
  };
  get W() {
    return this.ecran.clientWidth;
  }
  get H() {
    return this.ecran.clientHeight;
  }
  /** Là où l'on écrit. */
  get sol() {
    const bas = this.ecran.querySelector(".pm-bas");
    return bas ? this.ou(bas).y : this.H;
  }
  ou(e: Element): Rect {
    const [r, a] = [e.getBoundingClientRect(), this.ecran.getBoundingClientRect()];
    return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
  }
  /** Devant les messages, ou derrière eux. */
  passer(devant: boolean) {
    this.derriere.classList.toggle("derriere", !devant);
  }
  fermer() {
    if (this.fini) return;
    this.fini = true;
    cancelAnimationFrame(this.image);
    window.removeEventListener("resize", this.tailler);
    for (const p of this.prises.values()) p.v.pause();
    for (const e of [this.derriere, this.devant, this.haut, this.videos]) e.remove();
  }

  // ── ses prises
  async prete(nom: PriseSuper, adresse: string): Promise<Prise> {
    const la = this.prises.get(nom);
    if (la) return la;
    const src = await charger(adresse);
    const v = document.createElement("video");
    Object.assign(v, { muted: true, playsInline: true, preload: "auto", src });
    v.setAttribute("playsinline", "");
    this.videos.append(v);
    const p: Prise = { nom, v, c: document.createElement("canvas"), im: null, b: null, vu: -1 };
    await new Promise<void>((ok, non) => {
      const garde = setTimeout(() => non(new Error(`vidéo ${nom} trop lente`)), 8_000);
      v.onloadeddata = () => (clearTimeout(garde), ok());
      v.onerror = () => (clearTimeout(garde), non(new Error(`vidéo ${nom} illisible`)));
      v.load();
    });
    this.prises.set(nom, p);
    return p;
  }
  private lire(p: Prise): boolean {
    if (p.v.readyState < 2 || p.v.seeking || p.v.currentTime === p.vu) return false;
    p.vu = p.v.currentTime;
    p.im = dessiner(p.c, p.v);
    p.b = p.im && boiteVisible(p.im.data, p.c.width, p.c.height);
    return Boolean(p.im);
  }
  /** Elle attend à cet instant, sa première image déjà dessinée : la suivante s'enchaîne sans clignoter. */
  async armer(nom: PriseSuper, t: number) {
    const p = this.prises.get(nom)!;
    p.v.pause();
    p.v.currentTime = t;
    for (let k = 0; k < 90 && (p.v.seeking || p.v.readyState < 2); k++) await dors(12);
    p.vu = -1;
    this.lire(p);
  }
  /** Lue une fois, cachée et en vitesse, pour savoir quand et où ça arrive. */
  async mesurer(nom: PriseSuper, adresse: string, defaut: Mesures, trouver: (vu: { t: number; b: Boite | null; x: { x: number; y: number } | null; r: number }[]) => Mesures | null): Promise<Mesures> {
    const deja = mesures.get(cleDe(adresse));
    if (deja) return deja;
    const p = this.prises.get(nom)!;
    const vu: { t: number; b: Boite | null; x: { x: number; y: number } | null; r: number }[] = [];
    p.v.currentTime = 0;
    p.v.playbackRate = 2;
    await p.v.play().catch(() => undefined);
    const t0 = performance.now();
    while (!p.v.ended && !this.fini && performance.now() - t0 < 4_000) {
      if (this.lire(p)) vu.push({ t: p.v.currentTime, b: p.b, x: nom === "poing" ? poingDe(p.im!) : null, r: nom === "splatch" ? rougeAuVisage(p.im!) : 0 });
      await new Promise((ok) => requestAnimationFrame(ok));
    }
    p.v.pause();
    p.v.playbackRate = 1;
    const m = (vu.length > 12 && trouver(vu)) || defaut;
    mesures.set(cleDe(adresse), m);
    return m;
  }
  prendre(nom: PriseSuper, vite = 1) {
    const p = this.prises.get(nom)!;
    this.S.nom = nom;
    p.v.playbackRate = vite;
    void p.v.play().catch(() => undefined);
    return p;
  }
  /** Joue la prise armée jusqu'à `a` (en secondes) ; `cb` : à chaque image. */
  async jouer(nom: PriseSuper, a: number, cb?: (t: number, une: (cle: string, f: () => void) => void, p: Prise) => void, vite = 1): Promise<void> {
    const p = this.prendre(nom, vite);
    const faits = new Set<string>();
    const une = (cle: string, f: () => void) => {
      if (faits.has(cle)) return;
      faits.add(cle);
      f();
    };
    const t0 = performance.now();
    while (!this.fini) {
      const t = p.v.currentTime;
      cb?.(t, une, p);
      if (t >= a || p.v.ended || performance.now() - t0 > 9_000) return;
      await new Promise((ok) => requestAnimationFrame(ok));
    }
  }
  /** Le temps d'un choc, l'image s'arrête. */
  arret(p: Prise, ms: number) {
    p.v.pause();
    setTimeout(() => !this.fini && void p.v.play().catch(() => undefined), ms);
  }
  async tire(ms: number, f: (u: number) => void) {
    const t0 = performance.now();
    for (;;) {
      if (this.fini) return;
      const u = borne((performance.now() - t0) / ms, 0, 1);
      f(u);
      if (u >= 1) return;
      await new Promise((ok) => requestAnimationFrame(ok));
    }
  }

  // ── ce qui vole
  etincelles(x: number, y: number, n: number, v = 260) {
    for (let i = 0; i < n; i++) {
      const [a, s] = [R(0, TOUR), R(0.15, 1) * v];
      this.grain({ x: x + R(-4, 4), y: y + R(-4, 4), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, g: 520, r: R(0.8, 2.6), c: OR[i % 4], vie: R(0.35, 1) });
    }
  }
  grain(g: Partial<Grain> & Pick<Grain, "x" | "y">) {
    this.grains.push({ vx: 0, vy: 0, g: 0, f: 0.6, r: 2, gr: 0, c: "#fff", flou: false, o: 1, t: 0, vie: 0.6, ...g });
  }
  poussiere(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      this.grain({ x: x + s * R(0, 26), y: y + R(-4, 4), vx: s * R(40, 330), vy: R(-90, -4), g: 60, f: 3.2, r: R(7, 22), gr: 1.6, flou: true, o: 0.34, vie: R(0.45, 1) });
    }
  }
  /** Un nuage de poussière : on ne voit pas comment il se change. */
  nuage(x: number, y: number, large: number, haut: number) {
    for (let i = 0; i < 34; i++) {
      const [a, v] = [R(0, TOUR), R(20, 190)];
      this.grain({ x: x + R(-large, large), y: y + R(-haut, haut), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -20, f: 3.4, r: R(24, 44), gr: 1.1, flou: true, o: 0.92, vie: R(0.4, 0.8) });
    }
    bruit(0.25, 300, 2200, 0.7);
  }
  coeurs(x: number, y: number) {
    for (let i = 0; i < 12; i++) this.grain({ x: x + R(-60, 60), y: y + R(-20, 30), vx: R(-20, 20), vy: R(-130, -50), g: -30, r: R(6, 12), c: i % 3 ? "#ff5f93" : "#ffd35a", coeur: true, vie: R(1, 1.9) });
  }
  onde(x: number, y: number, r: number, plat = 0.32) {
    this.ondes.push({ x, y, r, plat, t: 0 });
  }
  secoue(force: number) {
    this.ecran.animate([0, 1, -0.8, 0.5, -0.3, 0.12, 0].map((k, i) => ({ transform: `translate(${k * (i % 2 ? -7 : 5) * force}px,${k * 10 * force}px)` })), { duration: 380 });
  }
  /** Les messages encaissent, du plus proche au plus loin. */
  tousBougent(x: number, y: number, force = 1) {
    for (const b of this.ecran.querySelectorAll("[data-message-garde],.pm-carte")) {
      const r = this.ou(b);
      const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2];
      const d = Math.hypot(cx - x, (cy - y) * 1.2);
      const f = force * Math.exp(-d / 260);
      if (f < 0.05) continue;
      const s = cx < x ? -1 : 1;
      b.animate([{ transform: "none" }, { transform: `translate(${s * 7 * f}px,${-24 * f}px) rotate(${s * 3.4 * f}deg)`, offset: 0.28, easing: "ease-in" }, { transform: `translateY(${5 * f}px)`, offset: 0.6 }, { transform: `translateY(${-3 * f}px)`, offset: 0.8 }, { transform: "none" }], { duration: 620, delay: d * 0.55, easing: "ease-out" });
    }
  }

  // ── à chaque image
  centre(): Point {
    return [this.S.x, this.S.y - DEMI * this.u * this.S.sc];
  }
  private tourner = (t: number) => {
    if (this.fini) return;
    this.image = requestAnimationFrame(this.tourner);
    const d = Math.min(0.04, Math.max(0, (t - this.avant) / 1000));
    this.avant = t;
    const { S } = this;
    const c = this.derriere;
    const g = c.getContext("2d")!;
    const k = c.width / Math.max(1, this.W);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    const [cx, cy] = this.centre();
    // (il s'étire quand il file, il s'écrase quand il se pose)
    const v = this.dernier ? Math.hypot(cx - this.dernier[0], cy - this.dernier[1]) / Math.max(d, 0.008) : 0;
    this.dernier = [cx, cy];
    this.vitesse = this.vitesse * 0.6 + v * 0.4;
    const but = S.nom === "vole" ? Math.min(0.24, this.vitesse / 9500) : 0;
    for (let i = 0; i < 3; i++) {
      S.vet += (((but - S.et) * 520 - S.vet * 20) * d) / 3;
      S.et = borne(S.et + (S.vet * d) / 3, -0.3, 0.32);
    }
    if (S.nom === "vole" && S.trace && S.op) this.trace.push({ x: cx, y: cy, t });
    this.trace = this.trace.filter((p) => t - p.t < 520);
    this.laTrainee(g, t);
    if (this.assoit) this.sAssoit(g);
    else if (S.nom && S.op > 0.01) {
      const p = this.prises.get(S.nom)!;
      this.lire(p);
      const pose = POSES[S.nom];
      const z = (DEMI * 2 * this.u * S.sc) / (pose.h / 2);
      const pieds = S.nom === "vole" ? 0 : DEMI * this.u * S.sc * S.et;
      g.save();
      g.globalAlpha = S.op;
      g.translate(S.x, S.y - DEMI * this.u * S.sc);
      g.rotate(S.rot);
      g.scale((S.mir ? -1 : 1) * (1 - S.et * 0.55), 1 + S.et);
      g.translate(0, DEMI * this.u * S.sc - pieds);
      g.imageSmoothingQuality = "high";
      if (p.c.width) g.drawImage(p.c, (-pose.x / 2) * z, (-pose.bas / 2) * z, p.c.width * z, p.c.height * z);
      g.restore();
    }
    this.lesEclats(d);
  };
  /** Un ruban d'or qui s'amincit. */
  private laTrainee(g: CanvasRenderingContext2D, t: number) {
    if (this.trace.length < 3) return;
    g.save();
    g.globalCompositeOperation = "lighter";
    g.lineCap = "round";
    for (const [l, c, a] of [[64, "#ff9a1e", 0.05], [34, "#ffb93e", 0.12], [13, "#ffe08a", 0.3], [4, "#fffbe6", 0.6]] as const) {
      g.strokeStyle = c;
      for (let i = 1; i < this.trace.length; i++) {
        const [p, q] = [this.trace[i - 1], this.trace[i]];
        const reste = 1 - (t - q.t) / 520;
        if (reste <= 0 || Math.hypot(p.x - q.x, p.y - q.y) > 260) continue;
        g.globalAlpha = a * reste;
        g.lineWidth = l * reste * this.S.sc;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(q.x, q.y);
        g.stroke();
      }
    }
    g.restore();
    if (Math.random() < 0.8) {
      const p = this.trace.at(-1)!;
      this.grain({ x: p.x + R(-16, 16), y: p.y + R(-16, 16), vx: R(-30, 30), vy: R(-20, 40), g: 120, r: R(0.8, 2.2), c: OR[Math.floor(Math.random() * 4)], vie: R(0.4, 0.9) });
    }
  }
  private lesEclats(d: number) {
    const c = this.devant;
    const g = c.getContext("2d")!;
    const k = c.width / Math.max(1, this.W);
    if (this.sale) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      this.sale = false;
    }
    if (!(this.eclats.length || this.grains.length || this.ondes.length)) return;
    this.sale = true;
    g.setTransform(k, 0, 0, k, 0, 0);
    this.ondes = this.ondes.filter((o) => {
      o.t += d;
      const u = o.t / 0.5;
      if (u >= 1) return false;
      const e = 1 - (1 - u) ** 3;
      g.globalAlpha = (1 - u) * 0.8;
      g.strokeStyle = "#ffe6a0";
      g.lineWidth = 7 * (1 - u) + 0.5;
      g.beginPath();
      g.ellipse(o.x, o.y, o.r * e, o.r * e * o.plat, 0, 0, TOUR);
      g.stroke();
      return true;
    });
    for (const e of this.eclats) this.bouger(e, d);
    for (const e of this.eclats) if (!e.loin) this.peindre(g, e, k);
    g.setTransform(k, 0, 0, k, 0, 0);
    this.grains = this.grains.filter((p) => {
      p.t += d;
      const o = 1 - p.t / p.vie;
      if (o <= 0) return false;
      p.vy += p.g * d;
      const f = 1 - p.f * d;
      p.vx *= f;
      p.vy *= f;
      p.x += p.vx * d;
      p.y += p.vy * d;
      g.globalAlpha = Math.min(1, o * 1.5) * p.o;
      if (p.flou) {
        const r = p.r * (1 + p.gr * p.t);
        g.drawImage(this.flou, p.x - r, p.y - r, 2 * r, 2 * r);
      } else if (p.coeur) {
        const r = p.r;
        g.fillStyle = p.c;
        g.beginPath();
        g.moveTo(p.x, p.y + r);
        g.bezierCurveTo(p.x - 2 * r, p.y - r * 0.3, p.x - r * 0.8, p.y - 1.6 * r, p.x, p.y - r * 0.5);
        g.bezierCurveTo(p.x + r * 0.8, p.y - 1.6 * r, p.x + 2 * r, p.y - r * 0.3, p.x, p.y + r);
        g.fill();
      } else {
        g.fillStyle = p.c;
        g.beginPath();
        g.arc(p.x, p.y, p.r * Math.min(1, o * 2), 0, TOUR);
        g.fill();
      }
      return true;
    });
    for (const e of this.eclats) if (e.loin) this.peindre(g, e, k);
    g.globalAlpha = 1;
  }
  private bouger(e: Eclat, d: number) {
    e.t += d;
    if (e.mode === "retour") {
      const p = e.depuis!;
      const u = doux(borne((e.t - p.attente) / 0.62, 0, 1));
      e.o = Math.min(1, e.o + d * 5);
      e.x = vers(p.x, e.bx + e.dx, u) + Math.sin(u * Math.PI) * p.courbe;
      e.y = vers(p.y, e.by + e.dy, u) - Math.sin(u * Math.PI) * 70;
      [e.a, e.rx, e.ry, e.z] = [p.a * (1 - u), p.rx * (1 - u), p.ry * (1 - u), 0];
      return;
    }
    e.vy += 1700 * d;
    e.x += e.vx * d;
    e.y += e.vy * d;
    e.z = Math.max(-0.3, e.z + e.vz * d);
    e.a += e.va * d;
    e.rx += e.vrx * d;
    e.ry += e.vry * d;
    if ((e.x < 4 && e.vx < 0) || (e.x > this.W - 4 && e.vx > 0)) e.vx *= -0.5;
    if (!e.loin && e.y > e.sol && e.vy > 0) {
      e.y = e.sol;
      if (e.vy > 150) [e.vy, e.vx, e.va, e.vrx, e.vry] = [e.vy * -0.34, e.vx * 0.6, e.va * 0.5, e.vrx * 0.4, e.vry * 0.4];
      else [e.vy, e.vx, e.va, e.vrx, e.vry, e.rx, e.ry] = [0, e.vx * 0.8, 0, 0, 0, vers(e.rx, Math.round(e.rx / TOUR) * TOUR + 1.05, 0.2), vers(e.ry, Math.round(e.ry / TOUR) * TOUR, 0.2)];
    }
    if (e.t > 1.6) e.o = Math.max(0, e.o - d * 1.8);
  }
  private peindre(g: CanvasRenderingContext2D, e: Eclat, k: number) {
    if (e.o <= 0.01) return;
    const z = 1 + Math.max(-0.4, e.z);
    const [c, s, kx, ky] = [Math.cos(e.a), Math.sin(e.a), Math.cos(e.ry), Math.cos(e.rx)];
    g.globalAlpha = e.o * (e.loin ? borne(3.4 - e.z * 1.1, 0, 1) : 1);
    g.setTransform(k * c * kx * z, k * s * kx * z, -k * s * ky * z, k * c * ky * z, k * e.x, k * e.y);
    g.drawImage(e.im, -e.ox, -e.oy, e.w, e.h);
  }
  lancer(l: Eclat[], ix: number, iy: number, dir: number) {
    for (const e of l) {
      const [dx, dy] = [e.x - ix, e.y - iy];
      const d = Math.hypot(dx, dy) + 6;
      const f = R(0.7, 1.3) * (520 / (1 + d * 0.012));
      Object.assign(e, { vx: (dx / d) * f * 0.75 + dir * R(140, 560), vy: (dy / d) * f * 0.6 - R(120, 560), va: R(-9, 9), vrx: R(-11, 11), vry: R(-11, 11), vz: Math.random() < 0.16 && e.aire > 90 ? R(1.6, 3) : R(-0.2, 0.5), sol: this.sol - R(2, 10), t: 0 });
      e.loin = e.vz > 1.5;
    }
    this.eclats = l;
  }
  /** Chaque morceau rentre à sa place. */
  async recoller(l: Eclat[], r: Rect) {
    for (const e of l) {
      const tour = (a: number) => ((((a + Math.PI) % TOUR) + TOUR) % TOUR) - Math.PI;
      Object.assign(e, { bx: r.x, by: r.y, mode: "retour", loin: false, t: 0, o: 0, depuis: { x: borne(e.x, 6, this.W - 6), y: Math.min(e.y, this.sol), a: tour(e.a), rx: tour(e.rx), ry: tour(e.ry), attente: R(0, 0.3), courbe: R(-30, 30) } });
    }
    this.eclats = l;
    bruit(0.7, 300, 3000, 0.3);
    await dors(960);
    this.eclats = [];
  }

  // ── aller et venir
  private courbe(pts: Point[]) {
    const P = [pts[0], ...pts, pts.at(-1)!];
    const n = pts.length - 1;
    return (q: number): Point => {
      const s = Math.min(n - 1e-4, q * n);
      const i = Math.floor(s);
      const t = s - i;
      const un = (k: 0 | 1) => {
        const [a, b, c, d] = [0, 1, 2, 3].map((j) => P[i + j][k]);
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      };
      return [un(0), un(1)];
    };
  }
  /** Suit une courbe qui passe par tous les points (son milieu), tourné vers où il va. */
  async voler(pts: Point[], ms: number, o: { ease?: (u: number) => number; sc?: Point; fin?: number; cb?: (q: number, une: (cle: string, f: () => void) => void) => void } = {}) {
    const { S } = this;
    const { ease = doux, sc, fin = 0, cb } = o;
    if (S.nom !== "vole") this.prendre("vole", 1.3);
    const en = this.courbe(pts);
    const faits = new Set<string>();
    const une = (cle: string, f: () => void) => !faits.has(cle) && (faits.add(cle), f());
    let rot = S.rot;
    await this.tire(ms, (q) => {
      const e = ease(q);
      if (sc) S.sc = vers(sc[0], sc[1], e);
      const [[x, y], [x2, y2]] = [en(e), en(Math.min(1, e + 0.012))];
      S.x = x;
      S.y = y + DEMI * this.u * S.sc;
      const [dx, dy] = [x2 - x, y2 - y];
      if (Math.hypot(dx, dy) > 0.3) {
        let b = Math.atan2(dx, -dy);
        while (b - rot > Math.PI) b -= TOUR;
        while (b - rot < -Math.PI) b += TOUR;
        rot += (b - rot) * 0.3;
      }
      const f = fin ? borne((q - fin) / (1 - fin), 0, 1) : 0;
      S.rot = f ? vers(rot, Math.round(rot / TOUR) * TOUR, doux(f)) : rot;
      cb?.(q, une);
    });
  }
  /** Il se lève de sa place, dans la scène, et sort par le haut. `corps` : son image là-haut. */
  async quitter(corps: HTMLElement, image: HTMLElement) {
    const p = this.prises.get("envolee")!;
    await this.armer("envolee", 0);
    const r = this.ou(image);
    const b = p.b!;
    const k = r.h / (b.bas - b.haut);
    const [x0, y0] = [r.x - b.g * k, r.y - b.haut * k];
    this.passer(true);
    this.assoit = { image: 0, k, x0, y0 };
    const garder = () => {
      if (!p.b) return;
      const c = document.createElement("canvas");
      Object.assign(c, { width: p.b.d - p.b.g + 2, height: p.b.bas - p.b.haut + 2 });
      c.getContext("2d")!.drawImage(p.c, -p.b.g, -p.b.haut);
      this.depart.push({ t: p.vu, c, x: p.b.g, y: p.b.haut });
      this.assoit!.image = this.depart.length - 1;
    };
    garder();
    // (sa première image est à l'écran avant que l'autre s'efface)
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    corps.style.visibility = "hidden";
    void p.v.play().catch(() => undefined);
    let la: Point = [r.x + r.w / 2, r.y + r.h / 2];
    let avant = la;
    let pousse = false;
    const t0 = performance.now();
    while (!this.fini && performance.now() - t0 < 4_000) {
      if (this.lire(p)) {
        garder();
        // (sa tête sort de l'image : la suite se joue en vol)
        if (!p.b || (p.b.haut < 4 && p.v.currentTime > 0.6)) break;
        avant = la;
        la = [x0 + ((p.b.g + p.b.d) / 2) * k, y0 + ((p.b.haut + p.b.bas) / 2) * k];
        if (!pousse && p.v.currentTime > 0.6 && p.b.bas < b.bas - 12) {
          pousse = true;
          bruit(0.9, 400, 3800, 0.55);
          this.secoue(0.7);
          this.poussiere(r.x + r.w / 2, r.y + r.h * 0.7, 14);
        }
      }
      if (p.v.ended) break;
      await new Promise((ok) => requestAnimationFrame(ok));
    }
    p.v.pause();
    const { S } = this;
    Object.assign(S, { x: la[0], y: la[1] + Math.min(0, la[1] - avant[1]) + DEMI * this.u, sc: 1, rot: 0, mir: false, op: 1, trace: true });
    this.prendre("vole", 1.3);
    this.assoit = null;
  }
  private sAssoit(g: CanvasRenderingContext2D) {
    const { image, k, x0, y0 } = this.assoit!;
    const i = this.depart[image];
    if (i) g.drawImage(i.c, x0 + i.x * k, y0 + i.y * k, i.c.width * k, i.c.height * k);
  }
  /** Il revient par le haut, et se rassoit : ses images du départ, à l'envers. */
  async rentrer(corps: HTMLElement, image: HTMLElement) {
    const { S } = this;
    this.passer(true);
    S.trace = true;
    const r = this.ou(image);
    const [x, c] = [r.x + r.w / 2, this.centre()];
    await this.armer("vole", 0.7);
    bruit(0.7, 600, 3600, 0.4);
    await this.voler([c, [c[0] + (x - c[0]) * 0.5, c[1] - 120], [x, -170 * this.u]], 620, { ease: (u) => u * u, sc: [S.sc, 1] });
    S.op = 0;
    S.trace = false;
    const premier = this.depart[0];
    const k = r.h / premier.c.height;
    const [x0, y0] = [r.x - premier.x * k, r.y - premier.y * k];
    const fin = this.depart.findLastIndex((i) => i.y > 2);
    const t1 = this.depart[Math.max(0, fin)].t;
    this.assoit = { image: Math.max(0, fin), k, x0, y0 };
    let pose = false;
    await this.tire((t1 / 1.25) * 1000, (u) => {
      const t = t1 * (1 - u);
      const i = this.depart.findLastIndex((y) => y.t <= t + 0.001);
      this.assoit!.image = Math.max(0, i);
      if (!pose && this.depart[Math.max(0, i)].y + this.depart[Math.max(0, i)].c.height > premier.y + premier.c.height - 6) {
        pose = true;
        bruit(0.3, 300, 60, 0.6);
        corps.animate([{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }], { duration: 260 });
      }
    });
    corps.style.visibility = "";
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    this.assoit = null;
  }
  /** Il plonge, passe derrière les messages, ressort devant, et reste suspendu juste au-dessus. */
  async plonger(x: number, y: number, sc: number) {
    const { S, W, H, u } = this;
    const c = this.centre();
    const g = x < W / 2 ? -1 : 1;
    const hy = Math.max(110 * u, y - DEMI * u * sc - 150 * u);
    const pres = sc * 1.32;
    bruit(0.9, 2600, 500, 0.3);
    await this.voler([c, [c[0] - g * 20, c[1] - 90], [W * 0.5 - g * W * 0.2, -190]], 430, { ease: (q) => q * q * (1.6 - 0.6 * q) });
    this.passer(false);
    // (il prend de la vitesse en tombant, et la perd en remontant)
    await this.voler([[W * 0.5 - g * W * 0.42, -190], [W * 0.5 - g * W * 0.36, H * 0.3], [W * 0.5 - g * W * 0.1, H * 0.7], [W * 0.5 + g * W * 0.3, H * 0.62], [x + g * 22, hy + 60], [x, hy]], 900, {
      ease: (q) => (q < 0.5 ? 0.62 * Math.pow(q * 2, 1.45) : 0.62 + 0.38 * (1 - Math.pow(1 - (q - 0.5) * 2, 2.1))),
      sc: [S.sc * 0.8, pres],
      fin: 0.74,
      cb: (q, une) => {
        if (q > 0.66) une("devant", () => this.passer(true));
        if (q > 0.3)
          une("vent", () => {
            bruit(0.45, 500, 3400, 0.5);
            [...this.ecran.querySelectorAll("[data-message-garde]")].slice(-8).forEach((b, i) => b.animate([{ transform: "none" }, { transform: `translateX(${g * 13}px) rotate(${g * 2.2}deg)` }, { transform: `translateX(${-g * 4}px)` }, { transform: "none" }], { duration: 520, delay: i * 40, easing: "ease-out" }));
          });
      },
    });
    S.rot = 0;
    const y1 = S.y;
    await this.tire(210, (q) => {
      S.y = y1 - 14 * Math.sin(q * Math.PI * 0.5);
      S.rot = -0.1 * g * Math.sin(q * Math.PI);
    });
    S.trace = false;
    const [y2, s0] = [S.y, S.sc];
    bruit(0.2, 3000, 400, 0.5);
    await this.tire(150, (q) => {
      const k = q * q * q * 0.6 + q * 0.4;
      S.rot = 0;
      S.y = vers(y2, y, k);
      S.sc = vers(s0, sc, k);
    });
    S.vet = -9;
  }
  /** Genou à terre, tout l'écran encaisse. */
  async poser(x: number, y: number, a: number, vite = 1.5) {
    const { S } = this;
    Object.assign(S, { x, y, rot: 0 });
    this.secoue(1);
    this.onde(x, y - 3, 170 * S.sc * this.u + 40);
    this.poussiere(x, y - 4, 22);
    this.etincelles(x, y - 6, 26, 300);
    this.tousBougent(x, y);
    bruit(0.5, 420, 45, 1);
    secouerLeTelephone([40, 30, 20]);
    await this.jouer("atterrit", a, undefined, vite);
  }
}

// ─── les trois pouvoirs ──────────────────────────────────────────────────────────────────────────────────────────────────

export type Acteurs = {
  /** la conversation (`.pm-c`), et le message touché */
  ecran: HTMLElement;
  message: HTMLElement;
  /** lui, dans la scène (et son image) ; celui à qui il parle, s'il est là */
  corps: HTMLElement;
  image: HTMLElement;
  autre: HTMLElement | null;
  clips: ClipsSuper;
  /** il s'en va de l'écran : tout s'arrête */
  arret: AbortSignal;
  /** il part (tout est chargé) */
  part: () => void;
};
/** Genou à terre à 0,25 s, debout à 2 s : c'est écrit dans la consigne. */
const ATTERRI = 0.25;
const DEBOUT = 2;

async function casser(j: Jeu, o: Acteurs, m: Mesures) {
  const { S } = j;
  const b = o.message;
  const sc = 0.98;
  const r0 = j.ou(b);
  // (il vient du côté du milieu de l'écran ; son poing part vers la gauche, on le retourne quand le message est à droite)
  const droite = r0.x + r0.w / 2 > j.W / 2;
  const dir = droite ? 1 : -1;
  const z = (DEMI * 2 * j.u * sc) / (POSES.poing.h / 2);
  const portee = (POSES.poing.x / 2 - m.x) * z;
  const hauteur = (POSES.poing.bas / 2 - m.y) * z;
  const enDedans = Math.min(30, r0.w * 0.3);
  const x = borne((droite ? r0.x + enDedans : r0.x + r0.w - enDedans) - dir * portee, 46, j.W - 46);
  const y = borne(r0.y + r0.h / 2 + hauteur, 180 * j.u * sc, j.H - 8);
  await j.quitter(o.corps, o.image);
  await j.plonger(x, y, sc);
  await j.poser(x, y, DEBOUT);
  const r = j.ou(b);
  const [ix, iy] = [borne(x + dir * portee - r.x, 4, r.w - 4), borne(y - hauteur - r.y, 4, r.h - 4)];
  const l = briser(photographier(b), r.x, r.y, ix, iy);
  S.mir = droite;
  await j.jouer(
    "poing",
    Math.min(2.7, m.touche + 1),
    (t, une, p) => {
      if (t > m.touche - 0.6) une("arme", () => {
        bruit(0.7, 120, 900, 0.35);
        b.animate([{ transform: "none" }, { transform: `translateX(${dir * 3}px)` }, { transform: `translateX(${-dir * 2}px)` }, { transform: `translateX(${dir * 4}px)` }], { duration: 160, iterations: 2 });
      });
      if (t < m.touche) return;
      une("touche", () => {
        const [X, Y] = [r.x + ix, r.y + iy];
        const f = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        f.setAttribute("viewBox", `0 0 ${r.w} ${r.h}`);
        f.setAttribute("class", "pm-fissure");
        for (const e of l) {
          const trait = document.createElementNS("http://www.w3.org/2000/svg", "path");
          trait.setAttribute("d", `M${e.bords.map((v) => v.map((n) => n.toFixed(1)).join(" ")).join("L")}Z`);
          f.append(trait);
        }
        Object.assign(f.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
        j.haut.append(f);
        j.arret(p, 130);
        bruit(0.08, 5200, 2400, 1);
        j.etincelles(X, Y, 14, 420);
        setTimeout(() => {
          f.remove();
          if (j.fini) return;
          b.classList.add("brise");
          casses.set(b, l);
          j.lancer(l, X, Y, dir);
          j.etincelles(X, Y, 70, 720);
          j.onde(X, Y, 230, 1);
          j.poussiere(X, Y, 12);
          j.secoue(2);
          j.tousBougent(X, Y, 1.3);
          bruit(0.9, 5200, 260, 1);
          bruit(0.35, 260, 40, 1);
          secouerLeTelephone([60]);
          sursaute(o.autre);
        }, 130);
      });
    },
    1.2,
  );
  await j.rentrer(o.corps, o.image);
}
const sursaute = (e: HTMLElement | null) => void e?.animate([{ transform: "none" }, { transform: "translateY(-14px)", easing: "ease-in" }, { transform: "none" }], { duration: 340, easing: "ease-out" });

async function soulever(j: Jeu, o: Acteurs, m: Mesures) {
  const { S } = j;
  const b = o.message;
  const sc = 1.02;
  const r0 = j.ou(b);
  const z = (DEMI * 2 * j.u * sc) / (POSES.porte.h / 2);
  const genou = -0.2 * DEMI * 2 * j.u * sc;
  const x = borne(r0.x + r0.w / 2, 86, j.W - 86);
  const y = Math.min(r0.y + r0.h - genou - 4, j.H - 8);
  await j.quitter(o.corps, o.image);
  await j.plonger(x, y, sc);
  await j.poser(x, y, DEBOUT);
  // (une copie du message suit ses mains ; le vrai garde sa place)
  const r = j.ou(b);
  const copie = b.cloneNode(true) as HTMLElement;
  copie.className = `${b.className.replace(/\b(vise|or)\b/g, "")} porte`;
  copie.removeAttribute("data-message-garde");
  copie.style.width = `${r.w}px`;
  j.haut.append(copie);
  b.classList.add("parti");
  const M = { x: r.x + r.w / 2, y: r.y + r.h, a: 0, s: 1 };
  const mettre = () => (copie.style.transform = `translate(${M.x - r.w / 2}px,${M.y - r.h}px) rotate(${M.a}rad) scale(${M.s})`);
  mettre();
  const [dx, dy] = [M.x - x, M.y - (y + genou)];
  // (ses mains passent au-dessus de sa tête à `touche` : il l'a pris 0,6 s avant)
  const [prend, leve, haut] = [m.touche - 0.6, m.touche - 0.26, m.touche + 0.14];
  const tete = -DEMI * 2 * j.u * sc;
  /** le haut de ce qu'on voit de lui : ses mains, une fois levées */
  const mains = (p: Prise) => (p.b ? (p.b.haut - POSES.porte.bas / 2) * z : tete);
  let [va, h] = [0, tete];
  await j.jouer(
    "porte",
    2.85,
    (t, une, p) => {
      const k = borne((t - prend) / 0.5, 0, 1);
      if (t > m.touche) h = vers(h, Math.min(tete, mains(p)), 0.5);
      const main = t < leve ? genou : t < m.touche ? vers(genou, tete, ((t - leve) / 0.26) ** 1.4) : h;
      if (t > prend) {
        M.x = x + dx * (1 - k);
        M.y = y + main + dy * (1 - k);
      }
      if (t > prend && t < leve) M.a = Math.sin(performance.now() * 0.045) * 0.018;
      if (t >= leve) {
        une("leve", () => {
          bruit(0.5, 200, 1900, 0.6);
          j.secoue(0.6);
          j.poussiere(x, y, 14);
          j.tousBougent(x, y, 0.7);
        });
        va += (-M.a * 130 - va * 6) * 0.016 + (t < haut ? 0.05 : 0);
        M.a += va * 0.016;
        M.s = 1 + 0.12 * borne((t - leve) / 0.5, 0, 1);
      }
      if (t > haut)
        une("haut", () => {
          j.etincelles(M.x, M.y - r.h / 2, 34, 300);
          j.onde(M.x, M.y, 130, 0.4);
          copie.classList.add("or");
          bruit(0.6, 1200, 3200, 0.2);
        });
      mettre();
    },
    1.15,
  );
  // il s'envole avec, jusqu'à son ami
  const la = o.autre ? j.ou(o.autre) : { x: j.W * 0.62, y: j.ou(o.image).y, w: 90, h: 150 * j.u };
  const chez = j.ou(o.image);
  const [ax, ay, sc0] = [S.x, S.y, S.sc];
  // (à côté de lui, entre les deux, ou au milieu de l'écran s'il est seul)
  const bx = borne(vers(la.x + la.w / 2, chez.x + chez.w / 2, 0.66), 80, j.W - 80);
  const by = la.y + la.h * 0.98;
  const porter = () => {
    M.x = S.x;
    M.y = S.y + h * (S.sc / sc);
    mettre();
  };
  bruit(1, 300, 2600, 0.45);
  await j.tire(1500, (u) => {
    const k = Math.pow(doux(u), 1.15);
    S.x = vers(ax, bx, k) + Math.sin(u * 9) * 7 * (1 - u);
    S.y = vers(ay, by, k);
    S.sc = vers(sc0, 0.8, k);
    S.rot = Math.sin(u * Math.PI) * (bx - ax) * -0.0009;
    M.a = Math.sin(u * 8) * 0.05 * (1 - u);
    if (Math.random() < 0.7) j.grain({ x: S.x + R(-14, 14), y: S.y + R(-6, 6), vx: R(-30, 30), vy: R(40, 160), g: 60, r: R(1, 2.8), c: OR[Math.floor(Math.random() * 4)], vie: R(0.4, 0.9) });
    porter();
  });
  // il le lui offre
  S.rot = M.a = 0;
  bruit(0.8, 900, 2600, 0.18);
  j.coeurs(la.x + la.w / 2, la.y + la.h * 0.3);
  sursaute(o.autre);
  await j.tire(1700, (u) => {
    S.y = by + Math.sin(u * 5) * 4;
    M.s = 1.16 + 0.03 * Math.sin(u * 12);
    porter();
  });
  // le message redescend à sa place, avec son liseré d'or
  const c0 = { ...M };
  const f = j.ou(b);
  const revient = j
    .tire(620, (u) => {
      const k = doux(u);
      M.x = vers(c0.x, f.x + f.w / 2, k);
      M.y = vers(c0.y, f.y + f.h, k) - Math.sin(u * Math.PI) * 30;
      M.s = vers(c0.s, 1, k);
      M.a = Math.sin(u * TOUR) * 0.12;
      mettre();
    })
    .then(() => {
      copie.remove();
      b.classList.remove("parti", "vise");
      b.classList.add("or");
      j.etincelles(f.x + f.w / 2, f.y + f.h / 2, 24, 260);
      j.tousBougent(f.x + f.w / 2, f.y + f.h, 0.45);
      bruit(0.15, 900, 200, 0.5);
    });
  await j.rentrer(o.corps, o.image);
  await revient;
}

async function gnagnagna(j: Jeu, o: Acteurs, m: Mesures) {
  const { S } = j;
  const b = o.message;
  const sc = borne((j.sol - 190) / (330 * j.u), 0.86, 1.35);
  const h = DEMI * 2 * j.u * sc;
  // (sa chute part vers la droite : il lui faut de la place)
  const x = Math.min(j.W * 0.62, j.W - 0.76 * h);
  const y = j.sol - 4;
  const lavoix = laVoix();
  await j.quitter(o.corps, o.image);
  await j.plonger(x, y, sc);
  await j.poser(x, y, DEBOUT - 0.35, 1.8);
  // un nuage de poussière, et le voilà déguisé
  j.nuage(x, y - h * 0.5, 26, h * 0.4);
  await dors(90);
  const gna = j.prendre("gna", 1.1);
  await dors(620);
  // la bulle : les mots de l'ami, tordus, une syllabe à la fois
  const bulle = document.createElement("div");
  bulle.className = "pm-mime";
  const p = document.createElement("p");
  const lettres: HTMLElement[] = [];
  for (const mot of singer(b.firstChild?.textContent ?? "").split(" ")) {
    const s = document.createElement("span");
    for (const c of mot) {
      const l = document.createElement("i");
      l.textContent = c;
      l.style.animationDelay = `${-R(0, 0.5)}s`;
      s.append(l);
      lettres.push(l);
    }
    p.append(s, " ");
  }
  bulle.append(p);
  j.haut.append(bulle);
  const gauche = borne(x - bulle.offsetWidth / 2, 10, Math.max(10, j.W - 10 - bulle.offsetWidth));
  Object.assign(bulle.style, { left: `${gauche}px`, top: `${Math.max(62, y - h * 1.04 - 16 - bulle.offsetHeight)}px` });
  bulle.style.setProperty("--pointe", `${borne(x - gauche, 24, bulle.offsetWidth - 24)}px`);
  // (il grimace en boucle tant qu'il parle)
  let grille = false;
  const boucler = () => {
    if (grille || j.fini) return;
    if (gna.v.currentTime > 1.9) gna.v.currentTime = 0.6;
    requestAnimationFrame(boucler);
  };
  boucler();
  const dit = await lavoix;
  const c = dit && leSon();
  if (dit && c) {
    const [s, g] = [c.createBufferSource(), c.createGain()];
    s.buffer = dit;
    g.gain.value = 0.9;
    s.connect(g).connect(c.destination);
    s.start();
  }
  const duree = (dit?.duration ?? 2.8) * 1000;
  const pas = (duree * 0.8) / Math.ceil(lettres.length / 3);
  const t0 = performance.now();
  for (let i = 0; i * 3 < lettres.length; i++) {
    for (const l of lettres.slice(i * 3, i * 3 + 3)) l.className = "la";
    b.animate([{ transform: "none" }, { transform: `rotate(${i % 2 ? 1.6 : -1.6}deg) translateY(-3px)` }, { transform: "none" }], { duration: pas * 0.9 });
    await dors(Math.max(0, t0 + (i + 1) * pas - performance.now()));
  }
  await dors(Math.max(0, t0 + duree - performance.now()));
  // grillé : silence, grand sourire coupable
  grille = true;
  gna.v.playbackRate = 1;
  gna.v.currentTime = 2.1;
  bulle.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.7)" }], { duration: 160, fill: "forwards" }).finished.then(() => bulle.remove(), () => undefined);
  o.ecran.classList.remove("pm-regarde");
  b.classList.remove("vise");
  await dors(750);
  gna.v.pause();
  // la vengeance : UNE tomate, de l'ami jusqu'à son visage
  const autre = o.autre ? j.ou(o.autre) : null;
  o.autre?.animate([{ transform: "none" }, { transform: "rotate(-7deg) translateY(2px)", offset: 0.45 }, { transform: "rotate(9deg) translateY(-8px)", offset: 0.6 }, { transform: "none" }], { duration: 620, easing: "ease-in-out" });
  if (autre) await dors(330);
  const tomate = document.createElement("img");
  tomate.src = "/mini/super/tomate.webp";
  tomate.className = "pm-tomate";
  j.haut.append(tomate);
  const a: Point = autre ? [autre.x + autre.w / 2, autre.y + autre.h * 0.42] : [j.W + 40, j.H * 0.2];
  const vise: Point = [x, y - h * 0.72];
  const milieu: Point = [a[0] + (vise[0] - a[0]) * 0.62, a[1] + (vise[1] - a[1]) * 0.2];
  bruit(0.3, 900, 3200, 0.3);
  await j.tire(470, (q) => {
    const u = q * (0.72 + 0.28 * q);
    const n = 1 - u;
    const [X, Y] = ([0, 1] as const).map((k) => n * n * a[k] + 2 * n * u * milieu[k] + u * u * vise[k]);
    tomate.style.transform = `translate(${X - 24}px,${Y - 24}px) rotate(${u * 540}deg) scale(${0.6 + 0.85 * u})`;
  });
  // le choc, l'équilibre perdu et la chute : un vrai geste filmé
  const sol = m.x;
  await j.jouer("splatch", 2.9, (t, une, prise) => {
    une("choc", () => {
      tomate.remove();
      const cri = document.createElement("b");
      cri.className = "pm-splatch-super";
      cri.textContent = "Splatch !";
      Object.assign(cri.style, { left: `${borne(vise[0] - 20, 110, j.W - 110)}px`, top: `${vise[1] - 90 * j.u * sc}px` });
      j.haut.append(cri);
      j.secoue(1.7);
      j.tousBougent(vise[0], vise[1], 0.8);
      bruit(0.4, 2600, 160, 1);
      bruit(0.14, 380, 60, 1);
      secouerLeTelephone([50]);
      S.vet = -3;
      for (let k = 0; k < 46; k++) {
        const [g, f] = [R(0, TOUR), R(60, 560)];
        j.grain({ x: vise[0], y: vise[1], vx: Math.cos(g) * f, vy: Math.sin(g) * f - 90, g: 900, r: R(1.5, 5), c: JUS[k & 3], vie: R(0.5, 1.1) });
      }
      j.arret(prise, 110);
    });
    if (t > m.touche + 0.4) une("vacille", () => siffle(520, 760, 0.5));
    if (t > sol - 0.62) une("tombe", () => siffle(1250, 210, 0.6));
    if (t >= sol)
      une("sol", () => {
        const X = x + 0.3 * h;
        j.secoue(1.5);
        bruit(0.45, 260, 38, 1);
        j.onde(X, y - 3, 0.75 * h);
        j.poussiere(X, y - 4, 20);
        j.tousBougent(X, y);
        S.vet = -3.5;
        secouerLeTelephone([60]);
      });
  });
  await dors(500);
  // un nuage de poussière, et il file comme si de rien n'était
  await j.armer("vole", 0.7);
  const [nx, ny] = [x + 0.3 * h, y - 0.23 * h];
  j.nuage(nx, ny, 40, 24);
  await dors(110);
  Object.assign(S, { x: nx, y: ny + DEMI * j.u * sc, rot: 0, et: 0, vet: 0 });
  j.prendre("vole", 1.3);
  await j.rentrer(o.corps, o.image);
}

/** Joue ce pouvoir, une fois ; finit toujours, et remet tout en place. Rend `false` s'il n'a pas pu se jouer. */
export async function jouerPouvoir(pouvoir: Pouvoir, o: Acteurs): Promise<boolean> {
  if (o.arret.aborted) return false;
  if (calme()) {
    // (moins d'animations : seulement ce que ça change)
    if (pouvoir === "casser") o.message.classList.add("brise");
    return true;
  }
  const j = new Jeu(o.ecran);
  const { clips } = o;
  o.arret.addEventListener("abort", () => j.fermer(), { once: true });
  const liste = o.ecran.querySelector<HTMLElement>("[data-defile]");
  const garde = setTimeout(() => j.fermer(), 30_000);
  let bien = false;
  try {
    // (tout est là, et mesuré, avant qu'il parte : jamais de pause au milieu)
    await Promise.all(PRISES_DU_POUVOIR[pouvoir].map((p) => j.prete(p, clips[p]!)));
    const quoi: PriseSuper = pouvoir === "casser" ? "poing" : pouvoir === "soulever" ? "porte" : "splatch";
    const m = await mesurerLePouvoir(j, quoi, clips[quoi]!);
    await Promise.all([j.armer("vole", 0.7), j.armer("atterrit", ATTERRI), j.armer(quoi, quoi === "splatch" ? m.touche : quoi === "poing" ? Math.max(0, Math.min(0.2, m.touche - 0.9)) : 0), ...(pouvoir === "gnagnagna" ? [j.armer("gna", 0)] : [])]);
    if (j.fini) return false;
    o.message.scrollIntoView({ block: "nearest" });
    o.ecran.classList.add("pm-regarde");
    o.message.classList.add("vise");
    if (liste) liste.style.overflowY = "hidden";
    o.part();
    j.u = j.ou(o.image).h / (DEMI * 2);
    await { casser, soulever, gnagnagna }[pouvoir](j, o, m);
    bien = !j.fini;
  } catch (e) {
    console.warn("[super]", e instanceof Error ? e.message : String(e));
  } finally {
    clearTimeout(garde);
    if (liste) liste.style.overflowY = "";
    o.ecran.classList.remove("pm-regarde");
    o.message.classList.remove("vise", "parti");
    o.corps.style.visibility = "";
    // (les derniers éclats finissent de tomber)
    if (bien) await dors(250);
    j.fermer();
  }
  return bien;
}
function mesurerLePouvoir(j: Jeu, quoi: PriseSuper, adresse: string): Promise<Mesures> {
  const { h, bas, x } = POSES[quoi];
  if (quoi === "poing")
    return j.mesurer(quoi, adresse, { touche: 1.37, x: x / 2 - h * 0.24, y: (bas - h * 0.64) / 2 }, (vu) => {
      const la = vu.filter((v) => v.x && v.t > 0.6 && v.t < 2.4);
      const loin = Math.min(...la.map((v) => v.x!.x));
      const t = la.find((v) => v.x!.x <= loin + h * 0.015);
      return t && x / 2 - loin > h * 0.12 ? { touche: t.t, x: loin, y: t.x!.y } : null;
    });
  if (quoi === "porte")
    return j.mesurer(quoi, adresse, { touche: 1.4, x: 0, y: 0 }, (vu) => {
      const tete = (bas - h) / 2;
      const k = vu.findIndex((v, i) => v.t > 0.8 && [0, 1, 2].every((d) => (vu[i + d]?.b?.haut ?? 999) < tete - h * 0.02));
      return k < 0 ? null : { touche: borne(vu[k].t, 0.9, 2.2), x: 0, y: 0 };
    });
  // (la tomate : quand elle touche son visage ; puis, dans `x`, quand il touche le sol)
  return j.mesurer(quoi, adresse, { touche: 0.55, x: 2.05, y: 0 }, (vu) => {
    const avant = vu[0].r;
    const choc = vu.find((v) => v.t > 0.1 && v.r > avant + 0.06)?.t ?? 0.55;
    const sol = vu.find((v) => v.t > choc + 0.5 && v.b && v.b.haut > (bas - h * 0.55) / 2)?.t;
    return { touche: choc, x: sol ?? Math.max(choc + 1, 2.05), y: 0 };
  });
}

/** Il touche le message cassé : chaque morceau rentre à sa place. */
export async function recollerMessage(ecran: HTMLElement, message: HTMLElement): Promise<void> {
  const l = casses.get(message);
  casses.delete(message);
  if (!l || calme()) return void message.classList.remove("brise");
  const j = new Jeu(ecran);
  const r = j.ou(message);
  await j.recoller(l, r);
  message.classList.remove("brise");
  message.animate([{ filter: "brightness(1.9)", transform: "scale(1.07)" }, { filter: "none", transform: "none" }], { duration: 380, easing: "ease-out" });
  j.etincelles(r.x + r.w / 2, r.y + r.h / 2, 22, 240);
  bruit(0.2, 2400, 3600, 0.25);
  await dors(900);
  j.fermer();
}
