/**
 * ❄️ CE QUI VOLE DANS LA SCÈNE (`docs/univers/album.md` § 35) : pluie, neige, éclairs, bouffées taillées dans le vrai nuage, cœurs, feux
 * d'artifice, boule de neige. Un seul dessin par-dessus tout ; il s'arrête dès que plus rien ne bouge.
 *
 * Tout se compte en « unités » : un Mini-moi assis en fait 172 de haut, quel que soit l'écran.
 */
export type Meteo = "pluie" | "orage" | "neige" | "";
type Grain = { x: number; y: number; vx: number; vy: number; g: number; f: number; r: number; t: number; vie: number; o?: number; image?: CanvasImageSource; grossit?: number; a?: number; w?: number; trait?: string };
/** Un effet qui se dessine lui-même ; `false` : il a fini. */
type Dessin = { t: number; fait: (t: number, s: number) => boolean | void };
type Point = readonly [number, number];
const R = (a: number, b: number) => a + Math.random() * (b - a);
const TOUR = Math.PI * 2;
const COULEURS = ["#ff5f93", "#5fc4ff", "#ffd35a", "#9d7bff", "#66e3a0"];

const rond = (n: number, f: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  f(c.getContext("2d")!);
  return c;
};
const fondu = (g: CanvasRenderingContext2D, n: number, points: [number, string][]) => {
  const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  points.forEach(([a, c]) => r.addColorStop(a, c));
  g.fillStyle = r;
  g.fillRect(0, 0, n, n);
};

export class Effets {
  private g: CanvasRenderingContext2D;
  private grains: Grain[] = [];
  private dessins: Dessin[] = [];
  private flou = rond(64, (g) => fondu(g, 64, [[0, "#fff"], [0.35, "#ffffffd0"], [1, "#ffffff00"]]));
  private bouffees: HTMLCanvasElement[] = [];
  private boule = new Image();
  private gouttes = Array.from({ length: 130 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() }));
  private flocons = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() ** 1.6, a: R(0, 6) }));
  private image = 0;
  private avant = 0;
  private forces = { pluie: 0, neige: 0 };
  private eclairA = 0;
  private meteo: Meteo = "";
  /** pixels par unité */
  u = 1;
  /** où ils sont assis (en unités) */
  sol = 200;

  constructor(private toile: HTMLCanvasElement, private calme: boolean, /** le ciel s'illumine */ private flash: (f: number) => void) {
    this.g = toile.getContext("2d")!;
    this.boule.src = "/mini/scene/boule.webp";
    const nuage = new Image();
    nuage.src = "/mini/scene/bouffee.webp";
    void nuage.decode().then(
      () => {
        this.bouffees = [[130, 90], [280, 60], [410, 190], [540, 165], [645, 150]].map(([x, y]) =>
          rond(110, (g) => {
            g.drawImage(nuage, x, y, 150, 150, 0, 0, 110, 110);
            g.globalCompositeOperation = "destination-in";
            fondu(g, 110, [[0, "#000"], [0.25, "#000"], [1, "#0000"]]);
          }),
        );
      },
      () => undefined,
    );
  }
  get largeur() {
    return this.toile.clientWidth / this.u;
  }
  get hauteur() {
    return this.toile.clientHeight / this.u;
  }
  temps(m: Meteo) {
    this.meteo = m;
    this.partir();
  }
  private partir() {
    if (this.image) return;
    this.avant = performance.now();
    this.image = requestAnimationFrame(this.tourner);
  }
  private horloge = 0;
  private tourner = (t: number) => {
    const s = Math.min(0.05, (t - this.avant) / 1000);
    this.avant = t;
    this.horloge += s;
    const { forces: f } = this;
    const k = 1 - Math.exp(-s * 2.4);
    f.pluie += ((this.meteo === "pluie" ? 1 : this.meteo === "orage" ? 1.4 : 0) - f.pluie) * k;
    f.neige += ((this.meteo === "neige" ? 1 : 0) - f.neige) * k;
    this.peindre(t, s);
    const reste = this.grains.length || this.dessins.length || this.meteo || f.pluie > 0.02 || f.neige > 0.02;
    this.image = reste ? requestAnimationFrame(this.tourner) : 0;
    if (!reste) this.g.clearRect(0, 0, this.toile.width, this.toile.height);
  };
  private peindre(t: number, s: number) {
    const { g, toile: c, forces } = this;
    const px = Math.min(1.5, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(c.clientWidth * px), Math.round(c.clientHeight * px)];
    if (c.width !== w || c.height !== h) Object.assign(c, { width: w, height: h });
    const e = px * this.u;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    if (forces.pluie > 0.02) {
      g.lineCap = "round";
      g.strokeStyle = "#dbe6ff";
      for (const o of this.gouttes) {
        o.y += (0.9 + o.p * 1.3) * 1.4 * s;
        if (o.y > 1.1) {
          Object.assign(o, { y: -0.1, x: Math.random() });
          if (o.p > 0.35 && !this.calme) this.eclabousse();
        }
        const [x, y, l] = [((o.x - o.y * 0.05 + 1) % 1) * w, o.y * h, (12 + o.p * 24) * e];
        g.globalAlpha = Math.min(1, forces.pluie) * (0.16 + o.p * 0.4);
        g.lineWidth = (0.7 + o.p * 1.1) * e;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + l * 0.09, y - l);
        g.stroke();
      }
    }
    if (forces.neige > 0.02)
      for (const o of this.flocons) {
        o.y += (0.07 + o.p * 0.2) * s;
        if (o.y > 1.06) Object.assign(o, { y: -0.06, x: Math.random() });
        const f = (1.4 + o.p * o.p * 9) * e * (o.p > 0.9 ? 2 : 1);
        g.globalAlpha = forces.neige * (o.p > 0.9 ? 0.2 : 0.55 + 0.4 * (1 - o.p));
        g.drawImage(this.flou, ((o.x + Math.sin(t / 1700 + o.a) * 0.02 * (1 + o.p) + 1) % 1) * w - f, o.y * h - f, f * 2, f * 2);
      }
    if (this.meteo === "orage" && t > this.eclairA) {
      if (this.eclairA) this.foudre();
      this.eclairA = t + R(3600, 6500);
    }
    g.globalAlpha = 1;
    g.setTransform(e, 0, 0, e, 0, 0);
    // (ce qui naît pendant qu'on dessine attend l'image suivante)
    const [grains, dessins] = [this.grains, this.dessins];
    this.grains = [];
    this.dessins = [];
    const restent = grains.filter((p) => this.un(p, s));
    const encore = dessins.filter((d) => {
      d.t += s;
      const oui = d.t < 0 || d.fait(d.t, s) !== false;
      Object.assign(g, { globalAlpha: 1, globalCompositeOperation: "source-over" });
      return oui;
    });
    this.grains = [...restent, ...this.grains];
    this.dessins = [...encore, ...this.dessins];
  }
  private un(p: Grain, s: number): boolean {
    const { g } = this;
    p.t += s;
    if (p.t < 0) return true;
    p.vy += p.g * s;
    p.vx *= 1 - p.f * s;
    p.vy *= 1 - p.f * s;
    p.x += p.vx * s;
    p.y += p.vy * s;
    const o = 1 - p.t / p.vie;
    if (o <= 0) return false;
    g.globalAlpha = Math.min(1, o * 1.6) * (p.o ?? 1);
    if (p.trait) {
      g.globalCompositeOperation = "lighter";
      Object.assign(g, { strokeStyle: p.trait, lineWidth: p.r, lineCap: "round" });
      g.beginPath();
      g.moveTo(p.x - p.vx * 0.1, p.y - p.vy * 0.1);
      g.lineTo(p.x, p.y);
      g.stroke();
      g.globalCompositeOperation = "source-over";
    } else if (p.image) {
      const f = p.r * (1 + (p.grossit ?? 0) * p.t);
      g.save();
      g.translate(p.x, p.y);
      g.rotate((p.a ?? 0) + (p.w ?? 0) * p.t);
      g.drawImage(p.image, -f, -f, 2 * f, 2 * f);
      g.restore();
    } else g.drawImage(this.flou, p.x - p.r * 1.5, p.y - p.r * 1.5, p.r * 3, p.r * 3);
    return true;
  }
  private ajoute(...l: Grain[]) {
    this.grains.push(...l);
    this.partir();
  }
  private dessine(fait: Dessin["fait"], retard = 0) {
    this.dessins.push({ t: -retard, fait });
    this.partir();
  }
  private bouffee1 = (k: number) => this.bouffees[k % this.bouffees.length] ?? this.flou;

  private eclabousse() {
    const [x, y] = [R(0, this.largeur), this.sol + R(-20, 40)];
    this.ajoute(...Array.from({ length: 3 }, () => ({ x, y, vx: R(-40, 40), vy: R(-80, -30), g: 420, f: 1, r: R(0.5, 1.1), t: 0, vie: 0.28, o: 0.6 })));
  }
  /** ⚡ */
  foudre() {
    this.flash(1.2);
    window.setTimeout(() => this.flash(0.9), 120);
    const pts: Point[] = [[R(0.15, 0.85) * this.largeur, -20]];
    while (pts.at(-1)![1] < this.sol - 110) pts.push([pts.at(-1)![0] + R(-24, 24), pts.at(-1)![1] + R(14, 30)]);
    this.dessine((t) => {
      if (t > 0.3) return false;
      const { g } = this;
      Object.assign(g, { globalCompositeOperation: "lighter", strokeStyle: "#cfdcff", lineJoin: "round" });
      for (const [l, a] of [[11, 0.16], [5, 0.35], [1.8, 1]]) {
        g.globalAlpha = a * (1 - t / 0.3);
        g.lineWidth = l;
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      }
    });
  }
  /** ☁️ Un petit nuage qui éclate. */
  bouffee(x: number, y: number, f = 1, n = 13) {
    this.ajoute(
      ...Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TOUR + R(-0.2, 0.2);
        const v = R(40, 120) * f;
        return { image: this.bouffee1(i), x: x + Math.cos(a) * 18 * f, y: y + Math.sin(a) * 34 * f, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.9 - 14, g: -20, f: 3.2, r: R(24, 38) * f, grossit: 0.9, a: R(0, 6), w: R(-1, 1), t: -R(0, 0.05), vie: R(0.5, 0.85), o: 0.95 };
      }),
    );
  }
  /** Il se pose : ça se soulève des deux côtés. */
  atterrit(x: number, y: number) {
    this.ajoute(
      ...Array.from({ length: 16 }, (_, i) => {
        const c = i % 2 ? 1 : -1;
        return { image: this.bouffee1(i), x: x + c * R(5, 30), y: y + R(2, 14), vx: c * R(60, 190), vy: R(-46, -6), g: 0, f: 3, r: R(12, 24), grossit: 1.4, a: R(0, 6), w: R(-1, 1), t: 0, vie: R(0.5, 1), o: 0.8 };
      }),
    );
  }
  /** ❄️ La boule éclate. */
  eclate(x: number, y: number, vx = 0) {
    this.ajoute(
      ...Array.from({ length: 70 }, () => {
        const [a, v] = [R(0, TOUR), R(20, 210)];
        return { x: x + R(-8, 8), y: y + R(-8, 8), vx: Math.cos(a) * v + vx, vy: Math.sin(a) * v - 60, g: 420, f: 1.2, r: R(0.8, 3.6), t: 0, vie: R(0.5, 1.3) };
      }),
      ...Array.from({ length: 5 }, (_, i) => ({ image: this.bouffee1(i), x: x + R(-12, 12), y: y + R(-12, 12), vx: R(-50, 50) + vx * 0.4, vy: R(-50, 10), g: 30, f: 3, r: R(12, 22), grossit: 1.4, a: R(0, 6), w: 1, t: 0, vie: 0.6, o: 0.8 })),
    );
  }
  /** 🤧 */
  postillonne(x: number, y: number, sens: number) {
    this.ajoute(
      ...Array.from({ length: 60 }, () => ({ x, y, vx: sens * R(120, 420), vy: R(-90, 70), g: 90, f: 1.6, r: R(0.6, 2), t: -R(0, 0.1), vie: R(0.4, 0.9), o: 0.8 })),
      ...Array.from({ length: 9 }, (_, i) => ({ image: this.bouffee1(i), x, y: y + R(-10, 10), vx: sens * R(140, 330), vy: R(-30, 30), g: 0, f: 2.4, r: R(12, 24), grossit: 1.6, a: R(0, 6), w: 1, t: -R(0, 0.08), vie: 0.8, o: 0.55 })),
    );
  }
  /** 🎆 Une fusée, puis sa gerbe. */
  private feu(x: number, y: number, c: string, retard: number) {
    let la = this.sol;
    this.dessine((t, s) => {
      const { g } = this;
      la -= (s * (this.sol - y)) / 0.7;
      Object.assign(g, { globalCompositeOperation: "lighter", fillStyle: "#ffe9b0" });
      g.beginPath();
      g.arc(x, la, 1.8, 0, TOUR);
      g.fill();
      if (t < 0.7) return;
      this.flash(0.16);
      this.ajoute(
        ...Array.from({ length: 84 }, (_, i) => {
          const [a, v] = [(i / 84) * TOUR, (i % 3 ? 190 : 105) * R(0.72, 1.12)];
          return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 55, f: 1.9, r: i % 2 ? 1.6 : 1, trait: i % 2 ? c : "#fff3cf", t: 0, vie: R(1.1, 1.9) };
        }),
      );
      return false;
    }, retard);
  }
  feux(n: number) {
    const haut = Math.max(20, this.sol - 190);
    for (let i = 0; i < n; i++) this.feu([0.18, 0.82, 0.5, 0.34, 0.68, 0.1, 0.9][i % 7] * this.largeur, haut + [18, 34, 4, 46, 10, 58, 0][i % 7], COULEURS[i % 5], i * 0.4);
  }
  /** 💕 Un cœur, de l'un à l'autre. */
  coeur([x0, y0]: Point, [x1, y1]: Point, retard = 0) {
    const [r0, dy] = [R(6, 11), R(20, 70)];
    this.dessine((t) => {
      const u = t / 1.05;
      if (u >= 1) return false;
      const { g } = this;
      const r = r0 * (0.6 + 0.5 * u);
      g.save();
      g.translate(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - dy * 2.4 * u * (1 - u));
      g.rotate(Math.sin(t * 6) * 0.25);
      g.globalAlpha = Math.min(1, (1 - u) * 4, u * 8);
      const q = g.createRadialGradient(-r * 0.4, -r * 0.5, 0.5, 0, 0, r * 1.5);
      q.addColorStop(0, "#ffd3e2");
      q.addColorStop(0.4, "#ff4f8d");
      q.addColorStop(1, "#a80d4a");
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(0, r);
      g.bezierCurveTo(-r * 1.7, -r * 0.1, -r * 0.9, -r * 1.3, 0, -r * 0.45);
      g.bezierCurveTo(r * 0.9, -r * 1.3, r * 1.7, -r * 0.1, 0, r);
      g.fill();
      g.restore();
    }, retard);
  }
  /** 🌠 */
  filante() {
    const l = this.largeur;
    this.dessine((t) => {
      const u = t / 0.8;
      if (u >= 1) return false;
      const { g } = this;
      const [x, y] = [l * (0.86 - 0.68 * u), Math.max(0, this.sol - 215) + 80 * u];
      const q = g.createLinearGradient(x, y, x + 80, y - 27);
      q.addColorStop(0, "#fff");
      q.addColorStop(1, "#ffffff00");
      Object.assign(g, { globalAlpha: Math.sin(u * Math.PI), strokeStyle: q, lineWidth: 2, lineCap: "round" });
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 80, y - 27);
      g.stroke();
    });
  }
  /** ❄️ La boule part de `a` et arrive en `b`. */
  lance([x0, y0]: Point, [x1, y1]: Point, duree: number, haut: number): Promise<void> {
    return new Promise((ok) =>
      this.dessine((t) => {
        const u = Math.min(1, t / duree);
        const [x, y, r] = [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - haut * 4 * u * (1 - u), 14];
        const { g } = this;
        g.save();
        g.translate(x, y);
        g.rotate(t * 9);
        if (this.boule.naturalWidth) g.drawImage(this.boule, -r, -r, r * 2, r * 2);
        g.restore();
        if (Math.random() < 0.5) this.ajoute({ x, y, vx: R(-12, 12), vy: R(-8, 12), g: 160, f: 1, r: R(0.5, 1.6), t: 0, vie: 0.5 });
        if (u < 1) return;
        ok();
        return false;
      }),
    );
  }
  /** ☁️ On traverse un nuage : tout l'écran, une seconde. Rend la main quand il cache tout. */
  async traverse() {
    this.ajoute(...Array.from({ length: 46 }, () => ({ image: this.flou, x: R(-60, this.largeur + 60), y: R(-60, this.hauteur), vx: R(-160, -20), vy: R(-20, 20), g: 0, f: 0.6, r: R(90, 180), grossit: 0.5, a: 0, w: 0, t: -R(0, 0.25), vie: R(0.9, 1.35), o: 0.9 })));
    // (à son horloge à lui : un téléphone lent peint moins vite)
    const [plein, depart] = [this.horloge + 0.45, performance.now()];
    while (this.horloge < plein && performance.now() - depart < 3000) await new Promise((ok) => window.setTimeout(ok, 30));
  }
  arreter() {
    cancelAnimationFrame(this.image);
    this.image = -1;
  }
}
