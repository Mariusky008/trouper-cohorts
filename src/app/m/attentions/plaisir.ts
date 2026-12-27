/** 🌷 FAIRE PLAISIR (`docs/univers/album.md` § 36) : des fleurs, les bougies, le souffle. */
import { borne, hasard, lueur, pinceau, poser, toile, type Moment, type Point, type Scene } from "./scene";

const LA = "/mini/attentions";
const NOTES = [523, 587, 659, 784, 880, 1047];
const auHasard = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)];

// ─── des fleurs ──────────────────────────────────────────────────────────────────────────────────────────────────────────

type Fleur = { a: number; b: number; sorte: number; penche: number; taille: number; ouverte: number; va: boolean; retard: number; s: number };
type Petale = { x: number; y: number; sorte: number; a: number; s: number; v: number };
const PETALES = [
  ["#ffc4d0", "#e0557c"],
  ["#ffc078", "#e0601a"],
  ["#f8f0ff", "#b98ae6"],
];
/** Sans chemin tracé : une arche, et une bordure au bord du muret. */
const ARCHE: [number, number][] = [
  ...Array.from({ length: 23 }, (_, i): [number, number] => {
    const a = Math.PI * (1.06 - (1.12 * i) / 22);
    return [0.5 + 0.43 * Math.cos(a), 0.52 - 0.27 * Math.sin(a) + (i % 2 ? 0.022 : -0.012)];
  }),
  ...Array.from({ length: 9 }, (_, i): [number, number] => [0.06 + i * 0.11, 0.745 + (i % 2) * 0.014]),
];
const FLEURS_MAX = 60;

/** Il trace un chemin, elles y poussent ; l'autre passe la main, elles s'ouvrent. */
export function fleurs(s: Scene): Moment {
  const { W, H } = s;
  const ombre = lueur(64, [[0, "#000c"], [0.5, "#0006"], [1, "#0000"]]);
  let im: HTMLImageElement | null = null;
  let la: Fleur[] = [];
  let petales: Petale[] = [];
  let trait: number[] = s.trait[0] ?? [];
  let doigt: Point | null = null;
  let avant: Point | null = null;
  let siennes = trait.length > 0;
  let tout = false;
  let jour = 0;
  const planter = (a: number, b: number, n: number, retard: number) => {
    // (la même fleur au même endroit chez les deux)
    const h = (k: number) => {
      const v = Math.sin((n + 1) * 91.7 * k) * 4375.5;
      return v - Math.floor(v);
    };
    la.push({ a, b, sorte: [0, 1, 2, 0, 2][Math.floor(h(1) * 5)], penche: (h(2) - 0.5) * 1.1, taille: (b > 0.7 ? 0.16 : 0.2) + 0.1 * h(3), ouverte: 0, va: false, retard, s: h(4) * 6 });
    la.sort((p, q) => p.b - q.b);
  };
  const petale = (x: number, y: number, sorte: number): Petale => ({ x, y, sorte, a: hasard(0, 6), s: hasard(0.7, 1.25), v: hasard(16, 34) });
  const ouvrir = (f: Fleur) => {
    f.va = true;
    s.son.note(auHasard(NOTES), 0.026, 1.3);
    if (petales.length < 60) petales.push(petale(f.a * W, f.b * H, f.sorte));
  };
  const passer = (p: Point) => {
    if (!s.prepare) return la.filter((f) => !f.va && Math.hypot(f.a * W - p.x, f.b * H - p.y) < W * 0.17).forEach(ouvrir);
    if (la.length >= FLEURS_MAX || (avant && Math.hypot(p.x - avant.x, p.y - avant.y) < W * 0.105)) return;
    avant = p;
    const [a, b] = [borne(p.x / W), borne(p.y / H)];
    planter(a, b, trait.length / 2, 0);
    trait.push(Math.round(a * 1000), Math.round(b * 1000));
    s.son.note(NOTES[la.length % 5], 0.03, 1);
  };
  const effacer = () => {
    trait = [];
    la = [];
    siennes = true;
    s.trace([]);
  };
  return {
    decor: "ici",
    async commence() {
      im = await s.image(`${LA}/fleurs.webp`);
      if (trait.length) for (let i = 0; i < trait.length; i += 2) planter(trait[i] / 1000, trait[i + 1] / 1000, i / 2, 0);
      else ARCHE.forEach(([a, b], i) => planter(a, b, i, s.prepare ? i * 0.05 : 0));
    },
    bas(p) {
      doigt = p;
      avant = null;
      if (s.prepare && !siennes) effacer();
      passer(p);
    },
    bouge: (p) => void (doigt && passer(p)),
    leve() {
      doigt = null;
      if (s.prepare && trait.length) s.trace([trait]);
    },
    efface: effacer,
    image(x, t, dt) {
      if (!im?.naturalWidth) return;
      let ouvertes = 0;
      for (const f of la) {
        f.retard -= dt;
        if (s.prepare && f.retard <= 0) f.va = true;
        if (f.va) {
          f.ouverte = Math.min(1, f.ouverte + dt / 1.5);
          ouvertes++;
        }
      }
      if (!s.prepare && !tout && la.length && ouvertes >= la.length * 0.7) {
        tout = true;
        la.filter((f) => !f.va).forEach((f, i) => s.apres(i * 90, () => (f.va = true)));
        s.son.accord([523, 659, 784, 1047]);
        s.apres(1300, () => s.fini("Elles sont pour moi\u00a0?"));
      }
      jour += ((s.prepare ? 1 : ouvertes / Math.max(1, la.length)) - jour) * dt * 2;
      if (jour < 0.99) {
        x.fillStyle = `rgba(8,10,26,${0.5 * (1 - jour)})`;
        x.fillRect(0, 0, W, H);
      }
      for (const f of la) {
        const e = 1 - (1 - f.ouverte) ** 2;
        const g = f.taille * W * (1.05 + 0.22 * e + 0.06 * Math.sin(Math.min(1, f.ouverte * 1.1) * Math.PI));
        x.save();
        x.translate(f.a * W, f.b * H);
        x.rotate(f.penche + Math.sin(t * 0.9 + f.s) * 0.05);
        x.globalAlpha = 0.34;
        x.drawImage(ombre, -g * 0.45, -g * 0.36, g * 0.95, g * 0.95);
        x.globalAlpha = 1;
        x.drawImage(im, Math.min(11, Math.floor(e * 11.99)) * 256, f.sorte * 256, 256, 256, -g / 2, -g / 2, g, g);
        x.restore();
      }
      if (tout && petales.length < 26 && Math.random() < dt * 5) petales.push(petale(hasard(0, W), -10, Math.floor(Math.random() * 3)));
      petales = petales.filter((p) => p.y < H * 0.9);
      for (const p of petales) {
        p.y += p.v * dt;
        p.x += Math.sin(t * 1.4 + p.a) * 26 * dt;
        const k = W * 0.021 * p.s;
        x.save();
        x.translate(p.x, p.y);
        x.rotate(p.a + t * 0.7);
        x.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + p.a)));
        const g = x.createLinearGradient(0, -k, 0, k);
        g.addColorStop(0, PETALES[p.sorte][0]);
        g.addColorStop(1, PETALES[p.sorte][1]);
        x.fillStyle = g;
        x.beginPath();
        x.moveTo(0, k);
        x.bezierCurveTo(-k * 1.3, k * 0.2, -k, -k, 0, -k * 0.8);
        x.bezierCurveTo(k, -k, k * 1.3, k * 0.2, 0, k);
        x.fill();
        x.restore();
      }
    },
  };
}

// ─── les bougies ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Le bout des mèches, dans l'image du gâteau. */
const MECHES = [[0.3374, 0.2856], [0.4172, 0.266], [0.5, 0.2904], [0.5828, 0.266], [0.6626, 0.2856]] as const;
const FEUX = ["#ffd27a", "#ff8fa8", "#9fd8ff", "#fff2cf", "#ffb35c"];
function dessinerFlamme() {
  const c = toile(60, 120);
  const x = pinceau(c);
  const pied = (y: number) => 112 - (112 - y) * 0.2 + 6;
  const flamme = (l: number, h: number, y: number, couleurs: [number, string][]) => {
    const g = x.createRadialGradient(30, y, 1, 30, y - h * 0.3, h * 0.8);
    for (const [a, b] of couleurs) g.addColorStop(a, b);
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(30, pied(y));
    x.bezierCurveTo(30 - l * 1.5, y + 12, 30 - l * 0.8, y - h * 0.5, 30, y - h);
    x.bezierCurveTo(30 + l * 0.8, y - h * 0.5, 30 + l * 1.5, y + 12, 30, pied(y));
    x.fill();
  };
  flamme(15, 74, 86, [[0, "#fffbe8"], [0.35, "#ffdc7af2"], [0.75, "#ff9a2ecc"], [1, "#ff6a0000"]]);
  flamme(8, 46, 90, [[0, "#ffffff"], [0.6, "#fff4c8e0"], [1, "#ffe08000"]]);
  const bleu = x.createRadialGradient(30, 106, 0, 30, 106, 11);
  bleu.addColorStop(0, "#4a7cffa0");
  bleu.addColorStop(1, "#2050ff00");
  x.fillStyle = bleu;
  x.fillRect(0, 80, 60, 40);
  return c;
}
export const vapeur = () => lueur(48, [[0, "#ffffff70"], [0.4, "#ffffff30"], [1, "#ffffff00"]]);
export const doree = () => lueur(48, [[0, "#fff6dcff"], [0.12, "#ffdf9ad0"], [0.4, "#ffa84a40"], [1, "#ff800000"]]);
/** Le trou que fait une lumière dans le noir. */
export const trou = () => lueur(64, [[0, "#000f"], [0.4, "#0008"], [1, "#0000"]]);

/** Il les allume une à une ; l'autre fait un vœu, souffle, et le ciel s'illumine. */
export function bougies(s: Scene): Moment {
  const { W, H } = s;
  const [flamme, dore, noirci, fumante] = [dessinerFlamme(), doree(), trou(), vapeur()];
  const la = MECHES.map(() => ({ va: !s.prepare, force: s.prepare ? 0 : 1, s: hasard(0, 9) }));
  const l = Math.min(W * 0.56, H * 0.34);
  const h = l * 0.92;
  const [a, b] = [W / 2 - l / 2, H * 0.795 - h * 0.8];
  let images: HTMLImageElement[] = [];
  let doigt: Point | null = null;
  let vent = 0;
  let noir = 0;
  let fete = false;
  let clarte = 0;
  let fumee: { x: number; y: number; t: number; s: number }[] = [];
  let feux: { x: number; y: number; vx: number; vy: number; t: number; dure: number; c: string }[] = [];
  const tirer = () => {
    const [X, Y, c] = [hasard(0.14, 0.86) * W, hasard(0.13, 0.34) * H, auHasard(FEUX)];
    s.son.coup(130, 38, 0.28, 0.5);
    for (let i = 0; i < 74; i++) {
      const angle = (i / 74) * Math.PI * 2 + hasard(-0.05, 0.05);
      const v = hasard(0.72, 1) * W * (i % 3 ? 0.42 : 0.25);
      feux.push({ x: X, y: Y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, t: 0, dure: hasard(1.3, 2.1), c });
    }
  };
  const allumer = (p: Point) => {
    if (!s.prepare) return;
    MECHES.forEach((m, i) => {
      // (la flamme est dessinée au-dessus du doigt, pour qu'on la voie : on accepte l'un et l'autre)
      if (la[i].va || Math.hypot(a + m[0] * l - p.x, (b + m[1] * h - p.y + 6) * 0.6) > W * 0.06) return;
      la[i].va = true;
      s.son.note([523, 587, 659, 784, 1047][i], 0.05, 1.4);
      if (la.every((f) => f.va)) s.aide(`Elles attendent ${s.prenom}`);
    });
  };
  return {
    decor: "ici",
    async commence() {
      images = await Promise.all([s.image(`${LA}/gateau-allume.webp`), s.image(`${LA}/gateau-nuit.webp`)]);
    },
    bas(p) {
      doigt = p;
      allumer(p);
    },
    bouge(p) {
      if (!doigt) return;
      doigt = p;
      allumer(p);
    },
    leve: () => void (doigt = null),
    image(x, t, dt) {
      if (!images.length) return;
      const souffle = s.prepare || noir ? 0 : Math.max(doigt ? 1 : 0, s.micro.force());
      vent += (souffle - vent) * Math.min(1, dt * 3);
      // (micro ouvert, le téléphone se tait : il s'entendrait souffler lui-même)
      s.son.souffle("vent", 420 + 500 * vent, s.micro.ouvert ? 0 : vent * 0.3, 0.4);
      if (vent > 0.55) {
        const i = la.findIndex((f) => f.va && Math.random() < dt * 1.5);
        if (i >= 0) {
          la[i].va = false;
          for (let k = 0; k < 9; k++) fumee.push({ x: a + MECHES[i][0] * l, y: b + MECHES[i][1] * h, t: -k * 0.11, s: hasard(0, 6) });
        }
      }
      for (const f of la) f.force += ((f.va ? 1 : 0) - f.force) * dt * (f.va ? 4 : 11);
      const feu = la.reduce((n, f) => n + f.force / la.length, 0);
      if (!s.prepare && !noir && !la.some((f) => f.va)) {
        noir = t;
        s.apres(1500, () => {
          fete = true;
          tirer();
          s.son.accord([523, 659, 784, 1047, 1319], 120);
          s.fini("Ne me demande pas mon vœu.");
        });
      }
      if (fete && t - noir < 9 && Math.random() < dt * 1.5) tirer();
      clarte += ((fete ? 1 : 0) - clarte) * dt * 1.4;
      const lueurs = feu * (0.93 + 0.07 * Math.sin(t * 11) * Math.sin(t * 7.3));
      x.fillStyle = `rgba(5,6,18,${0.84 - (s.clair ? 0.2 : 0.5) * clarte})`;
      x.fillRect(0, 0, W, H);
      const cy = b + 0.28 * h;
      x.globalCompositeOperation = "destination-out";
      poser(x, noirci, W / 2, cy + W * 0.06, W * 0.72, lueurs);
      poser(x, noirci, W / 2, cy, W * 0.5, 0.8 * lueurs);
      x.globalCompositeOperation = "source-over";
      x.globalAlpha = 1;
      s.peindre(x, images[1], a, b, l, h);
      x.globalAlpha = borne(Math.max(lueurs, clarte * 0.55));
      s.peindre(x, images[0], a, b, l, h);
      x.globalCompositeOperation = "lighter";
      poser(x, dore, W / 2, cy, W * 0.75, 0.2 * lueurs);
      MECHES.forEach((m, i) => {
        const f = la[i];
        if (f.force < 0.02) return;
        const [X, Y, v] = [a + m[0] * l, b + m[1] * h, W * 0.036 * f.force];
        const haut = v * 2 * (1 + 0.1 * Math.sin(t * 13 + f.s));
        poser(x, dore, X, Y - haut * 0.5, W * 0.11, 0.55 * f.force);
        x.globalAlpha = 1;
        x.save();
        x.translate(X, Y);
        x.transform(1, 0, -vent * (0.9 + 0.4 * Math.sin(t * 30 + f.s)) - 0.06 * Math.sin(t * 3 + f.s), 1 - vent * 0.35, 0, 0);
        x.drawImage(flamme, -v / 2, -haut * 0.96, v, haut);
        x.restore();
      });
      if (s.prepare && doigt) {
        const v = W * 0.05;
        poser(x, dore, doigt.x, doigt.y - 20, W * 0.13, 0.7);
        x.globalAlpha = 1;
        x.drawImage(flamme, doigt.x - v / 2, doigt.y - 20 - v * 1.6, v, v * 2);
      }
      for (const p of feux) {
        p.t += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - 1.7 * dt;
        p.vy = p.vy * (1 - 1.7 * dt) + 34 * dt;
        const v = borne(1 - p.t / p.dure);
        x.strokeStyle = p.c;
        x.lineWidth = 1.7 * v + 0.3;
        x.globalAlpha = v * (v < 0.5 ? 0.5 + 0.5 * Math.random() : 1);
        x.beginPath();
        x.moveTo(p.x, p.y);
        x.lineTo(p.x - p.vx * 0.075, p.y - p.vy * 0.075);
        x.stroke();
      }
      feux = feux.filter((p) => p.t < p.dure);
      x.globalCompositeOperation = "source-over";
      for (const p of fumee) {
        p.t += dt;
        if (p.t < 0) continue;
        const v = p.t / 2.6;
        p.y -= 34 * dt;
        p.x += Math.sin(p.t * 3 + p.s) * 9 * dt + vent * 40 * dt;
        poser(x, fumante, p.x, p.y, W * (0.012 + 0.05 * v), 0.3 * borne(1 - v));
      }
      fumee = fumee.filter((p) => p.t < 2.6);
    },
  };
}

// ─── le souffle ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Une vraie aigrette : la graine, sa tige, une couronne de filaments. */
function dessinerGraine() {
  const c = toile(120, 150);
  const x = pinceau(c);
  x.lineCap = "round";
  x.translate(60, 146);
  x.strokeStyle = "#fff6e4b0";
  x.lineWidth = 1.6;
  x.beginPath();
  x.moveTo(0, 0);
  x.quadraticCurveTo(3, -40, 0, -84);
  x.stroke();
  x.fillStyle = "#6a4a2c";
  x.beginPath();
  x.ellipse(0, -5, 2.8, 8, 0, 0, 7);
  x.fill();
  for (let i = 0; i < 34; i++) {
    const a = (i / 33 - 0.5) * 2.5;
    const l = 52 * (0.86 + 0.14 * Math.sin(i * 7.1)) * (1 - 0.12 * Math.abs(a));
    x.strokeStyle = `rgba(255,250,238,${0.34 + (0.3 * ((i * 13) % 7)) / 7})`;
    x.lineWidth = 0.9;
    x.beginPath();
    x.moveTo(0, -84);
    x.quadraticCurveTo(Math.sin(a) * l * 0.55, -84 - Math.cos(a) * l * 0.35, Math.sin(a) * l, -84 - Math.cos(a) * l * 0.92 - 6);
    x.stroke();
  }
  const g = x.createRadialGradient(0, -108, 2, 0, -108, 46);
  g.addColorStop(0, "#fff8e63a");
  g.addColorStop(1, "#fff0");
  x.fillStyle = g;
  x.fillRect(-60, -150, 120, 90);
  return c;
}
type Graine = { X: number; Y: number; Z: number; n: number; s: number; a: number; pousse: number; loin: boolean; x: number; y: number; vx: number; vy: number; r: number; /** 1 : une graine ; 0 : un point de lumière */ e: number; c?: [number, number] };
const GRAINES = 420;

/** Il cache ses mots dans un pissenlit ; l'autre souffle, et les graines les écrivent dans le ciel. */
export function souffle(s: Scene): Moment {
  const { W, H } = s;
  const graine = dessinerGraine();
  const poudre = lueur(16, [[0, "#ffffff"], [0.2, "#fff4d8"], [0.45, "#ffd9964d"], [1, "#ffb05000"]]);
  const R = W * 0.2;
  let la: Graine[] = [];
  let doigt = false;
  let vent = 0;
  let soir = 0;
  let quoi: "fleur" | "vole" | "mot" | "fin" = "fleur";
  let depuis = 0;
  let premier = -1;
  const fleurir = () => {
    quoi = "fleur";
    premier = -1;
    la = Array.from({ length: GRAINES }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / GRAINES;
      const rayon = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      return { X: rayon * Math.cos(a), Y: y, Z: rayon * Math.sin(a), n: Math.random(), s: hasard(0.85, 1.1), a: hasard(0, 6), pousse: s.calme ? 1 : 0, loin: false, x: 0, y: 0, vx: 0, vy: 0, r: 0, e: 1 };
    }).sort((p, q) => p.Z - q.Z);
  };
  const lacher = (o: Graine, cx: number, cy: number) => Object.assign(o, { loin: true, x: cx + o.X * R * 0.6, y: cy + o.Y * R * 0.6, vx: hasard(60, 210), vy: hasard(-120, -10), r: Math.atan2(o.X, -o.Y), e: 1 });
  return {
    decor: "ici",
    commence: fleurir,
    bas: () => void (doigt = true),
    leve: () => void (doigt = false),
    image(x, t, dt) {
      vent += ((quoi === "fleur" ? Math.max(doigt ? 1 : 0, s.micro.force()) : 0) - vent) * Math.min(1, dt * 3);
      s.son.souffle("vent", 420 + 500 * vent, s.micro.ouvert ? 0 : vent * 0.3, 0.4);
      // (le soir tombe quand les mots s'allument)
      soir += ((quoi === "mot" ? 1 : 0) - soir) * dt * 1.6;
      const bal = Math.sin(t * 0.8) * 0.035 + vent * 0.2;
      const bx = W * 0.5;
      const cx = bx + Math.sin(bal) * H * 0.62 + Math.sin(t * 0.5) * 3;
      const cy = H * (0.385 + 0.2 * soir) + vent * 8;
      if (soir > 0.01) {
        const g = x.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, `rgba(24,12,44,${0.86 * soir})`);
        g.addColorStop(0.5, `rgba(48,18,44,${0.74 * soir})`);
        g.addColorStop(0.72, `rgba(48,18,44,${0.25 * soir})`);
        x.fillStyle = g;
        x.fillRect(0, 0, W, H);
      }
      const tige = x.createLinearGradient(bx - 4, 0, bx + 6, 0);
      tige.addColorStop(0, "#d9c27a");
      tige.addColorStop(0.45, "#8a8c4a");
      tige.addColorStop(1, "#4d4f2c");
      x.strokeStyle = tige;
      x.lineCap = "round";
      x.lineWidth = W * 0.013;
      x.beginPath();
      x.moveTo(bx - 8, H * 1.02);
      x.quadraticCurveTo(bx - 14, H * 0.68, cx, cy + 4);
      x.stroke();
      const k = R / 150;
      const tete = () => {
        const g = x.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, W * 0.032);
        g.addColorStop(0, "#e6cf9c");
        g.addColorStop(0.6, "#a8834f");
        g.addColorStop(1, "#6b4d2c");
        x.globalAlpha = 1;
        x.fillStyle = g;
        x.beginPath();
        x.arc(cx, cy, W * 0.03, 0, 7);
        x.fill();
      };
      let coeur = false;
      for (const o of la) {
        if (!coeur && o.Z > 0) {
          tete();
          coeur = true;
        }
        if (o.loin) continue;
        if (quoi === "fleur" && vent > 0.35 && Math.random() < dt * vent * (0.5 + (1 - o.X) * 0.3 + (premier >= 0 && t - premier > 1.2 ? 2.5 : 0))) {
          if (premier < 0) premier = t;
          lacher(o, cx, cy);
          continue;
        }
        o.pousse = Math.min(1, o.pousse + dt * (0.6 + o.n));
        const face = Math.hypot(o.X, o.Y);
        const e = k * o.pousse * o.s;
        x.save();
        x.translate(cx + o.X * W * 0.02, cy + o.Y * W * 0.02);
        x.rotate(Math.atan2(o.X, -o.Y) + bal * 0.5 + Math.sin(t * 26 + o.a) * 0.09 * vent);
        x.scale(e * (0.72 + 0.28 * face), e * (0.34 + 0.66 * face));
        x.globalAlpha = 0.1 + (0.42 * (o.Z + 1)) / 2;
        x.drawImage(graine, -60, -146);
        x.restore();
      }
      if (!coeur) tete();
      if (quoi === "fleur" && la.filter((o) => o.loin).length > GRAINES * 0.8) {
        quoi = "vole";
        depuis = t;
        for (const o of la) if (!o.loin) lacher(o, cx, cy);
        const pts = s.pointsDuTexte(s.mot, GRAINES, H * 0.31, 0.36);
        la.forEach((o, i) => (o.c = pts[i]));
      }
      if (quoi === "vole" && t - depuis > 1.1) {
        quoi = "mot";
        s.son.accord([523, 659, 784, 1047], 200, 0.04);
        s.apres(1700, () => s.fini("Pfiou. Merci."));
      }
      if (quoi === "mot" && t - depuis > 9) quoi = "fin";
      if (quoi === "fin" && t - depuis > 12.5) return fleurir();
      for (const o of la) {
        if (!o.loin) continue;
        const ecrit = quoi === "mot" && o.c && t - depuis > 1.1 + o.n * 0.9 ? o.c : null;
        let [ax, ay, frein] = [30 + Math.sin(t * 1.6 + o.a) * 60, Math.cos(t * 1.3 + o.a) * 50 - 6, 0.9];
        if (ecrit) [ax, ay, frein] = [(ecrit[0] - o.x) * 20, (ecrit[1] - o.y) * 20, 7];
        else if (quoi === "fin") [ax, ay] = [ax + 60, ay - 40];
        else [ax, ay] = [ax + (W * 0.55 - o.x) * 1.3, ay + (H * 0.3 - o.y) * 1.3];
        o.vx = (o.vx + ax * dt) * (1 - frein * dt);
        o.vy = (o.vy + ay * dt) * (1 - frein * dt);
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        o.e += ((ecrit ? 0 : 1) - o.e) * Math.min(1, dt * 3);
        o.r += (borne(o.vx * 0.004, -0.7, 0.7) + Math.sin(t * 1.4 + o.a) * 0.25 - o.r) * dt * 2;
        const fane = quoi === "fin" ? borne(1 - (t - depuis - 9) / 2.6) : 1;
        const e = k * 0.62 * o.s * (0.3 + 0.7 * o.e);
        x.save();
        x.translate(o.x, o.y);
        x.rotate(o.r);
        x.scale(e, e);
        x.globalAlpha = (0.08 + 0.92 * o.e) * fane;
        x.drawImage(graine, -60, -98);
        x.restore();
        poser(x, poudre, o.x, o.y, W * 0.021 * (1 - o.e * 0.75), (1 - o.e) * fane);
      }
    },
  };
}
