/** 🍅 LES DESSINS DES POUVOIRS DU RÉVEIL, faits par le téléphone : la tomate, la couette, les fissures, l'écran et le bouton qui éclatent. */
type G = CanvasRenderingContext2D;
type P = [number, number];
export const R = (a: number, b: number) => a + Math.random() * (b - a);
/** Joue `f` de 0 à 1 pendant `ms`. */
export type Film = (ms: number, f: (u: number) => void) => Promise<void>;

/** La tomate vient de s'écraser sur la vitre. */
export function tomateEcrasee(g: G, W: number, H: number, cx: number, cy: number) {
  const tache = (x: number, y: number, r: number, n = 18) => {
    const pts = Array.from({ length: n }, (_, i): P => {
      const a = (i / n) * Math.PI * 2;
      const k = r * R(0.72, 1.12) * (i % 4 ? 1 : R(1.1, 1.5));
      return [x + Math.cos(a) * k, y + Math.sin(a) * k];
    });
    const q = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r * 1.3);
    q.addColorStop(0, "#ff6a4a");
    q.addColorStop(0.45, "#dd2417");
    q.addColorStop(1, "#a30f0c");
    g.fillStyle = q;
    g.beginPath();
    const milieu = (i: number): P => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
    g.moveTo(...milieu(0));
    for (let i = 1; i <= n; i++) g.quadraticCurveTo(...pts[i % n], ...milieu(i));
    g.closePath();
    g.fill();
  };
  g.save();
  g.shadowColor = "#3a000060";
  g.shadowBlur = 14;
  g.shadowOffsetY = 6;
  for (let i = 0; i < 34; i++) {
    const [a, d] = [R(0, 6.28), R(0.3, 0.75) * H * 0.62];
    tache(cx + Math.cos(a) * d * 0.8, cy + Math.sin(a) * d, R(5, 30), 9);
  }
  for (let i = 0; i < 9; i++) tache(cx + R(-0.38, 0.38) * W, cy + R(-0.32, 0.34) * H, R(54, 105));
  tache(cx, cy, Math.min(W * 0.42, 260), 26);
  for (let i = 0; i < 9; i++) {
    const [x, y, l, r] = [cx + R(-0.42, 0.42) * W, cy + R(0, 0.2) * H, R(60, 190), R(7, 14)];
    g.fillStyle = "#c41a12";
    g.beginPath();
    g.roundRect(x - r, y, r * 2, l, r);
    g.fill();
    g.beginPath();
    g.arc(x, y + l - r * 0.4, r * 1.35, 0, 7);
    g.fill();
  }
  g.restore();
  for (let i = 0; i < 46; i++) {
    g.save();
    g.translate(cx + R(-0.42, 0.42) * W, cy + R(-0.3, 0.3) * H);
    g.rotate(R(0, 6));
    g.fillStyle = "#ffd98a";
    g.beginPath();
    g.ellipse(0, 0, 6, 3.6, 0, 0, 7);
    g.fill();
    g.fillStyle = "#fff6";
    g.beginPath();
    g.ellipse(-1.5, -1, 2, 1, 0, 0, 7);
    g.fill();
    g.restore();
  }
  g.fillStyle = "#ffffff3d";
  for (let i = 0; i < 16; i++) {
    g.beginPath();
    g.ellipse(cx + R(-0.38, 0.38) * W, cy + R(-0.3, 0.28) * H, R(6, 22), R(3, 7), -0.6, 0, 7);
    g.fill();
  }
}

/** Une couette matelassée, son bord replié en haut. */
export function couette(W: number, H: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H + 150;
  const g = c.getContext("2d")!;
  const T = Math.min(W / 3.2, 150);
  g.fillStyle = "#e9e4f4";
  g.fillRect(0, 0, W, H + 150);
  for (let y = -1; y < ((H + 150) / T) * 2 + 1; y++)
    for (let x = -1; x < W / T + 1; x++) {
      const [X, Y] = [x * T + (y % 2 ? T / 2 : 0), (y * T) / 2];
      const q = g.createRadialGradient(X - T * 0.1, Y - T * 0.12, 2, X, Y, T * 0.56);
      q.addColorStop(0, "#fff");
      q.addColorStop(0.6, "#dcd5ee");
      q.addColorStop(1, "#a9a0c8");
      g.fillStyle = q;
      g.beginPath();
      g.moveTo(X, Y - T / 2);
      g.quadraticCurveTo(X + T * 0.2, Y - T * 0.2, X + T / 2, Y);
      g.quadraticCurveTo(X + T * 0.2, Y + T * 0.2, X, Y + T / 2);
      g.quadraticCurveTo(X - T * 0.2, Y + T * 0.2, X - T / 2, Y);
      g.quadraticCurveTo(X - T * 0.2, Y - T * 0.2, X, Y - T / 2);
      g.fill();
      g.fillStyle = "#8d83b4";
      g.beginPath();
      g.arc(X, Y - T / 2, 4, 0, 7);
      g.fill();
    }
  const o = g.createLinearGradient(0, 0, 0, 70);
  o.addColorStop(0, "#8a7fb0");
  o.addColorStop(0.35, "#fff");
  o.addColorStop(1, "#fff0");
  g.fillStyle = o;
  g.fillRect(0, 0, W, 70);
  return c;
}

/** Des fissures qui partent d'un point (`k` : la première, la deuxième… de plus en plus grandes). */
export function fissures(g: G, x: number, y: number, k: number) {
  const n = 11 + k * 3;
  g.lineCap = "round";
  // (les mêmes deux fois : l'ombre, puis l'éclat du verre)
  for (const [l, c] of [[3.2, "#0008"], [1.5, "#ffffffe0"]] as const) {
    g.strokeStyle = c;
    g.lineWidth = l;
    let s = k * 97 + 7;
    const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const rayons: P[][] = [];
    for (let i = 0; i < n; i++) {
      let a = (i / n) * 6.283 + h() * 0.4;
      let [X, Y] = [x, y];
      const pts: P[] = [[X, Y]];
      const L = (90 + h() * 200) * (1 + k * 0.5);
      for (let d = 0; d < L; d += 26) {
        a += (h() - 0.5) * 0.5;
        X += Math.cos(a) * 26;
        Y += Math.sin(a) * 26;
        pts.push([X, Y]);
      }
      rayons.push(pts);
      g.beginPath();
      pts.forEach((p, j) => (j ? g.lineTo(...p) : g.moveTo(...p)));
      g.stroke();
    }
    for (const r of [1, 2, 4])
      for (let i = 0; i < n; i++) {
        const [a, b] = [rayons[i][r], rayons[(i + 1) % n][r]];
        if (h() <= 0.25 || !a || !b) continue;
        g.beginPath();
        g.moveTo(...a);
        g.lineTo(...b);
        g.stroke();
      }
  }
}

type Eclat = { t: P[]; x: number; y: number; vx: number; vy: number; w: number; o: number; dx: number; dy: number; a: number };
function morceaux(x: number, y: number, w: number, h: number, nx: number, ny: number): Eclat[] {
  const pts: P[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pts.push([x + ((i + (i && i < nx ? R(-0.32, 0.32) : 0)) * w) / nx, y + ((j + (j && j < ny ? R(-0.32, 0.32) : 0)) * h) / ny]);
  const tous: P[][] = [];
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * (nx + 1) + i;
      tous.push([pts[k], pts[k + 1], pts[k + nx + 1]], [pts[k + 1], pts[k + nx + 2], pts[k + nx + 1]]);
    }
  return tous.map((t) => ({ t, x: (t[0][0] + t[1][0] + t[2][0]) / 3, y: (t[0][1] + t[1][1] + t[2][1]) / 3, vx: 0, vy: 0, w: 0, o: 1, dx: 0, dy: 0, a: 0 }));
}
function tombent(film: Film, g: G, W: number, H: number, L: Eclat[], couleur: (p: Eclat) => string, ms: number): Promise<void> {
  let avant = performance.now();
  return film(ms, () => {
    const t = performance.now();
    const d = Math.min(0.04, (t - avant) / 1000);
    avant = t;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = "#fffc";
    g.lineWidth = 1;
    for (const p of L) {
      p.vy += 1500 * d;
      p.dx += p.vx * d;
      p.dy += p.vy * d;
      p.a += p.w * d;
      g.save();
      g.translate(p.x + p.dx, p.y + p.dy);
      g.rotate(p.a);
      g.scale(1, Math.cos(p.a * 1.3));
      g.beginPath();
      p.t.forEach((q, i) => (i ? g.lineTo(q[0] - p.x, q[1] - p.y) : g.moveTo(q[0] - p.x, q[1] - p.y)));
      g.closePath();
      g.fillStyle = couleur(p);
      g.fill();
      g.stroke();
      g.restore();
    }
  }).then(() => g.clearRect(0, 0, W, H));
}
/** Tout l'écran tombe en morceaux. */
export function ecranCasse(film: Film, g: G, W: number, H: number) {
  const L = morceaux(0, 0, W, H, 7, 11);
  for (const p of L) {
    const [dx, dy] = [p.x - W / 2, p.y - H * 0.42];
    const k = 420 / (60 + Math.hypot(dx, dy));
    p.vx = dx * k * 1.1;
    p.vy = dy * k - R(60, 260);
    p.w = R(-5, 5);
    p.o = R(0.12, 0.42);
  }
  return tombent(film, g, W, H, L, (p) => `rgba(226,240,255,${p.o})`, 1150);
}
/** Le bouton, là où il était. */
export function boutonCasse(film: Film, g: G, W: number, H: number, b: { x: number; y: number; w: number; h: number }) {
  const L = morceaux(b.x, b.y, b.w, b.h, 9, 3);
  for (const p of L) {
    p.vx = R(-420, 420);
    p.vy = R(-720, -80);
    p.w = R(-9, 9);
  }
  return tombent(film, g, W, H, L, () => "#7b7b8ce6", 1500);
}
/** Des confettis, des deux côtés. */
export function confettis(film: Film, g: G, W: number, H: number, ms: number) {
  const C = ["#ffe27a", "#ef2f8f", "#5fc4ff", "#66e3a0", "#fff", "#9d7bff"];
  const L = Array.from({ length: 150 }, (_, i) => ({ x: i % 2 ? -10 : W + 10, y: H * 0.55, vx: (i % 2 ? 1 : -1) * R(120, 620), vy: R(-900, -250), a: R(0, 6), w: R(-9, 9), c: C[i % 6], l: R(7, 13) }));
  let avant = performance.now();
  return film(ms, () => {
    const t = performance.now();
    const d = Math.min(0.04, (t - avant) / 1000);
    avant = t;
    g.clearRect(0, 0, W, H);
    for (const p of L) {
      p.vy = Math.min(p.vy + 620 * d, 260);
      p.vx *= 1 - d * 1.2;
      p.x += p.vx * d;
      p.y += p.vy * d;
      p.a += p.w * d;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      g.scale(1, Math.cos(p.a * 2));
      g.fillStyle = p.c;
      g.fillRect(-p.l / 2, -p.l / 3, p.l, p.l * 0.66);
      g.restore();
    }
  }).then(() => g.clearRect(0, 0, W, H));
}
