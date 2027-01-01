/**
 * 📲 LES TROIS STORIES DU PLAT (`docs/univers/mes-pros.md` § 9, maquette https://claude.ai/artifact/CmukGequWKarhsJ4EqT4oA) : la cloche, le gros
 * plan, l'ardoise. Dessinées instant par instant sur une toile 1080 × 1920, sans aucune génération : 0 € la story. Le tournage : `story.tsx`.
 *
 * Instagram pose son en-tête sur les 200 premiers points et sa barre sur les 130 derniers : rien d'important n'y est.
 */
type C = CanvasRenderingContext2D;
/** un plat, son prix */
export type Ligne = [string, string];
export type CleStory = "cloche" | "gros" | "ardoise";
/** `vue` : l'instant de la vignette */
export const STORIES: { cle: CleStory; nom: string; vue: number }[] = [
  { cle: "cloche", nom: "La cloche", vue: 6.5 },
  { cle: "gros", nom: "Gros plan", vue: 6.5 },
  { cle: "ardoise", nom: "L’ardoise", vue: 6.8 },
];
export type Mini = {
  image: HTMLCanvasElement | HTMLImageElement;
  /** dans l'image, en parts de sa hauteur : le haut de sa tête, puis lui, de la tête aux pieds */
  haut: number;
  part: number;
  /** une image, pas un rush : il respire */
  fixe?: boolean;
};
export type DansLaStory = { nom: string; quand: string; plat: HTMLImageElement; lignes: Ligne[]; /** lui, à cet instant */ mini: (parle: boolean) => Mini | null };
export const DUREE_STORY = 9;

const L = 1080;
const H = 1920;
/** là où il est assis, de la tête aux pieds */
const ASSIS = 0.672;
const SOURCES = {
  solo: "/mini/table/solo-bar.webp",
  cloche: "/mini/table/cloche.webp",
  bar: "/mini/table/bar.webp",
  vapeur: "/mini/story/vapeur.webp",
  ardoise: "/mini/story/ardoise.webp",
  craie: "/mini/story/craie.webp",
};
const im = {} as Record<keyof typeof SOURCES, HTMLImageElement>;
let polices = { serif: "serif", bd: "sans-serif", main: "cursive" };

export const chargerImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, ko) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => ko(new Error("image"));
    i.src = src;
  });
/** Le décor et les lettres, avant le premier dessin. */
export async function preparerStories(p: typeof polices): Promise<void> {
  polices = p;
  await Promise.all([
    ...Object.entries(SOURCES).map(async ([k, src]) => void (im[k as keyof typeof SOURCES] = await chargerImage(src))),
    ...[`70px ${p.bd}`, `600 60px ${p.serif}`, `60px ${p.main}`].map((f) => document.fonts.load(f, "Aé€").catch(() => [])),
  ]);
}

const p = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a))),
  doux = (x: number) => 1 - Math.pow(1 - x, 3),
  lent = (x: number) => x * x * (3 - 2 * x),
  rebond = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2)),
  mix = (a: number, b: number, x: number) => a + (b - a) * x;
const serif = (x: number) => `600 ${x}px ${polices.serif}`,
  bd = (x: number) => `${x}px ${polices.bd}`,
  main = (x: number) => `${x}px ${polices.main}`;
const grand = (c: C, txt: string, max: number, px: number, f: (x: number) => string) => {
  do {
    c.font = f(px);
    px -= 2;
  } while (px > 22 && c.measureText(txt).width > max);
  return px + 2;
};
/* la photo : un point de la photo (fx, fy) au centre du cadre, z fois sa taille minimale */
function photo(c: C, i: HTMLImageElement | HTMLCanvasElement, x: number, y: number, w: number, h: number, z = 1, fx = 0.5, fy = 0.5) {
  const k = Math.max(w / i.width, h / i.height) * z,
    a = i.width * k,
    b = i.height * k,
    X = Math.min(0, Math.max(w - a, w / 2 - a * fx)),
    Y = Math.min(0, Math.max(h - b, h / 2 - b * fy));
  c.drawImage(i, x + X, y + Y, a, b);
}
const flous = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
function flou(i: HTMLImageElement) {
  if (!flous.has(i)) {
    const k = document.createElement("canvas");
    k.width = 40;
    k.height = Math.round((40 * i.height) / i.width);
    k.getContext("2d")!.drawImage(i, 0, 0, k.width, k.height);
    flous.set(i, k);
  }
  return flous.get(i)!;
}
/* la fumée : une vraie simulation, 48 images en boucle */
function vapeur(c: C, t: number, x: number, bas: number, w: number, h: number, a: number) {
  if (a <= 0) return;
  const n = (((t * 13) % 48) + 48) % 48,
    i = Math.floor(n),
    f = n - i,
    V = (k: number, o: number) => {
      c.globalAlpha = o;
      c.drawImage(im.vapeur, (k % 8) * 144, Math.floor(k / 8) * 216, 144, 216, x - w / 2, bas - h, w, h);
    };
  c.save();
  c.globalCompositeOperation = "screen";
  V(i, a * (1 - f));
  V((i + 1) % 48, a * f);
  c.restore();
}
function poussiere(c: C, t: number, a: number) {
  if (a <= 0) return;
  c.save();
  c.globalCompositeOperation = "screen";
  for (let i = 0; i < 26; i++) {
    const s = i * 97.13,
      x = (s * 7.7 + Math.sin(t * 0.5 + i) * 50) % L,
      y = (s * 13.1 - t * (26 + (i % 5) * 13)) % 1150,
      Y = y < 0 ? y + 1150 : y,
      r = 3 + (i % 4) * 2.6,
      o = a * (0.25 + 0.25 * Math.sin(t * 2 + i * 1.7)),
      g = c.createRadialGradient(x, Y, 0, x, Y, r * 2.6);
    g.addColorStop(0, `rgba(255,214,140,${o})`);
    g.addColorStop(1, "rgba(255,190,100,0)");
    c.fillStyle = g;
    c.fillRect(x - r * 3, Y - r * 3, r * 6, r * 6);
  }
  c.restore();
}
const degrade = (c: C, x0: number, y0: number, x1: number, y1: number, ...s: [number, number][]) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  s.forEach(([o, a]) => g.addColorStop(o, `rgba(18,10,8,${a})`));
  return g;
};
const eclat = (c: C, x: number, y: number, r: number, a: number, bas = H) => {
  if (a <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,228,170,${a})`);
  g.addColorStop(1, "rgba(255,214,150,0)");
  c.save();
  c.globalCompositeOperation = "screen";
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, Math.min(2 * r, bas - y + r));
  c.restore();
};
function comptoir(c: C, E: number, K: number) {
  const W = L * K,
    x = (L - W) / 2,
    T = E - (0.604 * W) / 0.9;
  c.drawImage(im.solo, x, T, W, (W * 1700) / 1080);
  const b = T + (W * 1700) / 1080;
  if (b < H) {
    c.fillStyle = "#160d0a";
    c.fillRect(0, b - 2, L, H - b + 2);
  }
  return { x: x + 0.765 * W, T, W, h: (0.466 * W) / 0.9, fond: T + 0.692 * W };
}
/** Son Mini-moi, assis : `E`, la hauteur de ce sur quoi il est assis ; rend le haut de sa tête. */
function assis(c: C, d: DansLaStory, x: number, E: number, h: number, t: number, parle: boolean, a = 1) {
  const m = d.mini(parle);
  if (m) {
    const r = m.fixe ? Math.sin(t * 2.2) * 2.2 : 0;
    const H1 = (h + r) / m.part;
    const W1 = (H1 * m.image.width) / m.image.height;
    c.save();
    c.globalAlpha = a;
    c.drawImage(m.image, x - W1 / 2, E - ASSIS * h - r - m.haut * H1, W1, H1);
    c.restore();
  }
  return E - ASSIS * h;
}
function bulle(c: C, txt: string, a: number, droite: number, haut: number, px = 78, cote = 0) {
  if (a <= 0) return;
  c.save();
  c.font = bd(px);
  const li = [""];
  for (const m of txt.split(" ")) {
    const e = (li[li.length - 1] + " " + m).trim();
    if (c.measureText(e).width > px * 7.2) li.push(m);
    else li[li.length - 1] = e;
  }
  const w = Math.max(...li.map((l) => c.measureText(l).width)) + px,
    h = li.length * px * 1.06 + px * 0.56,
    x = droite - w,
    y = haut - h - 32,
    q = cote ? droite : droite - Math.min(165, w * 0.42),
    s = 0.5 + 0.5 * rebond(a);
  c.translate(q, haut);
  c.scale(s, s);
  c.globalAlpha = Math.min(1, a * 2.5);
  c.translate(-q, -haut);
  const forme = () => {
    c.beginPath();
    c.roundRect(x, y, w, h, 46);
    c.closePath();
    if (cote) {
      c.moveTo(x + w - 4, y + h * 0.34);
      c.lineTo(x + w + 50, y + h * 0.62);
      c.lineTo(x + w - 4, y + h * 0.72);
    } else {
      c.moveTo(q - 28, y + h - 4);
      c.lineTo(q + 6, haut);
      c.lineTo(q + 28, y + h - 4);
    }
    c.closePath();
  };
  c.shadowColor = "rgba(0,0,0,.45)";
  c.shadowBlur = 30;
  c.shadowOffsetY = 10;
  forme();
  c.strokeStyle = c.fillStyle = "#111";
  c.lineWidth = 13;
  c.lineJoin = "round";
  c.stroke();
  c.shadowColor = "transparent";
  c.fillStyle = "#ffe27a";
  c.fill();
  c.fillStyle = "#111";
  c.textAlign = "center";
  c.textBaseline = "middle";
  li.forEach((l, i) => c.fillText(l, x + w / 2, y + px * 0.31 + px * 0.53 + i * px * 1.06));
  c.restore();
}
const ombre = (c: C, b = 30, a = 0.85) => {
  c.shadowColor = `rgba(10,4,2,${a})`;
  c.shadowBlur = b;
  c.shadowOffsetY = 4;
};
/* une ligne de la carte : le plat, les points, le prix */
function ligne(c: C, [n, px]: Ligne, y: number, t: number, a: number, g = 80, d = L - 80) {
  if (a <= 0) return;
  a = doux(a);
  c.save();
  c.globalAlpha = a;
  c.translate((1 - a) * -70, 0);
  c.textBaseline = "alphabetic";
  c.font = serif(t);
  const wp = px ? c.measureText(px).width : 0;
  c.fillStyle = "#ffe27a";
  c.textAlign = "right";
  c.fillText(px, d, y);
  c.textAlign = "left";
  c.fillStyle = "#f9e7c4";
  grand(c, n, d - g - wp - 60, t, serif);
  c.fillText(n, g, y);
  const a1 = g + c.measureText(n).width + 24,
    a2 = d - wp - 24;
  if (px && a2 > a1 + 20) {
    c.strokeStyle = "rgba(246,223,180,.45)";
    c.lineWidth = 4.5;
    c.lineCap = "round";
    c.setLineDash([1, 14]);
    c.beginPath();
    c.moveTo(a1, y - 8);
    c.lineTo(a2, y - 8);
    c.stroke();
  }
  c.restore();
}
const nomDuLieu = (c: C, d: DansLaStory, y: number, a: number, px = 66) => {
  if (a <= 0) return;
  c.save();
  c.globalAlpha = a;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  grand(c, d.nom, 700, px, serif);
  c.fillStyle = "#ffe2a8";
  ombre(c, 16, 0.5);
  c.fillText(d.nom, L / 2, y);
  const w = c.measureText(d.nom).width / 2 + 34;
  c.strokeStyle = "rgba(255,226,168,.6)";
  c.lineWidth = 3;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(L / 2 + s * w, y - px * 0.3);
    c.lineTo(L / 2 + s * (w + 110 * a), y - px * 0.3);
    c.stroke();
  }
  c.restore();
};

const STYLES: Record<CleStory, (c: C, t: number, d: DansLaStory) => void> = {
  cloche(c, t, d) {
    const leve = p(t, 1.95, 2.7),
      ph = p(t, 2.05, 2.9),
      E = 1120;
    photo(c, im.bar, 0, -40, L, 1040, 1.02 + (0.03 * t) / 9);
    if (ph > 0) {
      c.save();
      c.beginPath();
      c.rect(0, 0, L, 960);
      c.clip();
      if (ph < 1) {
        c.beginPath();
        c.arc(430, 900, 40 + 1300 * doux(ph), 0, 7);
        c.clip();
      }
      photo(c, d.plat, 0, 0, L, 960, 1.42 - 0.38 * rebond(ph) + 0.09 * p(t, 2.9, 9), 0.5, 0.56);
      c.fillStyle = degrade(c, 0, 0, 0, 960, [0, 0.86], [0.34, 0.36], [0.56, 0], [0.86, 0], [1, 0.55]);
      c.fillRect(0, 0, L, 960);
      c.restore();
    }
    const q = comptoir(c, E, 1.25);
    vapeur(c, t, 300, 800, 700, 1000, 0.3 * p(t, 2.3, 3.2));
    vapeur(c, t + 2, 640, 740, 620, 900, 0.24 * p(t, 2.5, 3.4));
    if (leve < 1) {
      const w = 0.52 * q.W,
        h = (w * 671) / 561,
        cx = q.x - 0.37 * q.W,
        y = q.T + 0.235 * q.W,
        e = lent(leve),
        tr = t > 1 && t < 1.95 ? p(t, 1, 1.9) : 0;
      c.save();
      c.globalAlpha = 1 - p(leve, 0.6, 1);
      c.translate(cx, y + h * 0.78);
      c.rotate((tr ? Math.sin(t * 47) * 0.024 * tr : 0) + e * 0.34);
      c.translate(-e * 120, -e * 1050);
      c.drawImage(im.cloche, -w / 2, -h * 0.78, w, h);
      c.restore();
      vapeur(c, t * 1.5, cx, E + 10, 520, 420, tr * 0.35);
    }
    eclat(c, 430, 760, 900, Math.sin(Math.PI * p(t, 1.95, 2.9)) * 0.8, E - 4);
    poussiere(c, t, p(t, 2.3, 3.5));
    const y = assis(c, d, q.x, E, q.h, t, t < 1.9 || (t > 5.1 && t < 6.9));
    const a = doux(p(t, 2.9, 3.3));
    if (a > 0) {
      c.save();
      c.globalAlpha = a;
      c.translate(0, (1 - a) * -50);
      c.font = bd(132);
      c.fillStyle = "#fff";
      c.textBaseline = "alphabetic";
      ombre(c);
      c.fillText(d.quand, 62, 356);
      c.restore();
    }
    const li = d.lignes,
      un = li.length < 2,
      serre = li.length > 3;
    if (li[0]) ligne(c, li[0], un ? 1520 : 1462, 88, p(t, 3.3, 3.8));
    li.slice(1).forEach((l, i) => ligne(c, l, (serre ? 1540 : 1566) + i * (serre ? 68 : 88), serre ? 56 : 62, p(t, 3.8 + i * 0.4, 4.3 + i * 0.4)));
    // (aucun plat écrit : son enseigne prend la place)
    if (li[0]) nomDuLieu(c, d, serre ? 1790 : 1780, doux(p(t, 4.8, 5.4)));
    else nomDuLieu(c, d, 1580, doux(p(t, 3.3, 3.9)), 104);
    if (t < 2) bulle(c, "Devine ce que j’ai préparé !", p(t, 0.12, 0.45), L - 40, y - 4);
    else bulle(c, "À table !", p(t, 5.1, 5.4), L - 50, y - 4, 92);
  },

  gros(c, t, d) {
    const E = 1400,
      z = lent(p(t, 1.9, 2.75)),
      net = doux(p(t, 0, 0.7)),
      K = 1.2,
      bas = 1260,
      ht = mix(H, bas + 30, z),
      debout = d.plat.height > d.plat.width * 1.3;
    const zz = mix(2.75 - 0.18 * t, 1.02, z) + 0.07 * p(t, 2.75, 9),
      fx = mix(0.3 + (0.16 * t) / 1.9, 0.5, z),
      fy = mix(0.46 + 0.05 * t, debout ? 0.36 : 0.52, z);
    c.save();
    c.beginPath();
    c.rect(0, 0, L, ht);
    c.clip();
    photo(c, d.plat, 0, 0, L, ht, zz, fx, fy);
    if (net < 1) {
      c.globalAlpha = 1 - net;
      photo(c, flou(d.plat), 0, 0, L, ht, zz, fx, fy);
      c.globalAlpha = 1;
    }
    const e = Math.sin(Math.PI * p(t, 1.95, 2.7));
    if (e > 0)
      for (let i = 1; i < 5; i++) {
        c.globalAlpha = e * 0.16;
        photo(c, d.plat, 0, 0, L, ht, zz * (1 + i * 0.035), fx, fy);
      }
    c.globalAlpha = 1;
    c.fillStyle = degrade(c, 0, 0, 0, bas, [0, 0.62], [0.25, 0.1], [0.5, 0], [0.62, 0.12 + 0.14 * z], [0.8, 0.3 + 0.4 * z], [1, 0.35 + 0.58 * z]);
    c.fillRect(0, 0, L, ht);
    c.restore();
    const g = z < 1 ? H + (E - H) * z : E,
      q = z > 0 ? comptoir(c, g, K) : null;
    vapeur(c, t, 620, 980, 900, 1150, 0.27 * p(t, 2.3, 3.4));
    vapeur(c, t + 1.7, 300, 900, 560, 900, 0.2 * p(t, 2.6, 3.6));
    poussiere(c, t, 1);
    eclat(c, 540, 760, 1100, e * 0.5, Math.min(H, g + (q ? -4 : H)));
    const f = p(t, 0.15, 0.5) * (1 - p(t, 1.75, 1.95));
    if (f > 0) {
      c.save();
      c.translate(L / 2, 1000);
      const s = (0.6 + 0.4 * rebond(p(t, 0.15, 0.5))) * (1 + 0.05 * t) + p(t, 1.75, 1.95) * 0.8;
      c.scale(s, s);
      c.rotate(-0.05);
      c.globalAlpha = f;
      c.textAlign = "center";
      c.font = bd(212);
      c.lineJoin = "round";
      c.lineWidth = 30;
      c.strokeStyle = "#111";
      ombre(c, 50, 0.7);
      c.strokeText("Tu as faim ?", 0, 0);
      c.shadowColor = "transparent";
      c.fillStyle = "#ffe27a";
      c.fillText("Tu as faim ?", 0, 0);
      c.restore();
    }
    if (q && t > 2.9) {
      const s = p(t, 2.95, 3.35),
        y0 = E - (1 - doux(s)) * 900;
      const y = assis(c, d, q.x, y0 + (s >= 1 ? Math.sin(Math.PI * p(t, 3.35, 3.6)) * -16 : 0), q.h, t, t > 5 && t < 6.9, Math.min(1, s * 4));
      bulle(c, "Il n’attend que toi !", p(t, 5, 5.3), L - 40, y - 4);
    }
    /* le nom du plat, lettre après lettre */
    if (t > 3.3 && d.lignes[0]) {
      const [n, px] = d.lignes[0];
      c.save();
      c.textBaseline = "alphabetic";
      c.textAlign = "left";
      const w = 640;
      let li = [n];
      c.font = serif(118);
      if (c.measureText(n).width > w && n.includes(" ")) {
        const m = n.split(" ");
        let b = 1,
          best = 1e9;
        for (let i = 1; i < m.length; i++) {
          const k = Math.max(c.measureText(m.slice(0, i).join(" ")).width, c.measureText(m.slice(i).join(" ")).width);
          if (k < best) {
            best = k;
            b = i;
          }
        }
        li = [m.slice(0, b).join(" "), m.slice(b).join(" ")];
      }
      const T = Math.min(...li.map((l) => grand(c, l, w, 118, serif)));
      c.font = serif(T);
      c.fillStyle = "#fff";
      ombre(c, 34, 0.95);
      let k = 0;
      li.forEach((l, i) => {
        let x = 62;
        const y = bas - 64 - (li.length - 1 - i) * T * 1.08;
        for (const ch of l) {
          const a = doux(p(t, 3.35 + k * 0.035, 3.7 + k * 0.035));
          c.globalAlpha = a;
          c.fillText(ch, x, y + (1 - a) * 50);
          x += c.measureText(ch).width;
          k++;
        }
      });
      c.restore();
      const a = p(t, 4.05, 4.3);
      if (px && a > 0) {
        const s = mix(2.6, 1, a * a),
          r = 142,
          yy = bas - 64 - li.length * T * 1.08 - 150;
        c.save();
        c.globalAlpha = Math.min(1, a * 2);
        c.translate(214, yy);
        c.rotate(-0.14);
        c.scale(s, s);
        ombre(c, 40, 0.7);
        c.beginPath();
        for (let i = 0; i <= 72; i++) {
          const R = r + (i % 2 ? 0 : 9),
            o = (i / 72) * Math.PI * 2;
          c.lineTo(Math.cos(o) * R, Math.sin(o) * R);
        }
        c.fillStyle = "#ffe27a";
        c.fill();
        c.shadowColor = "transparent";
        c.beginPath();
        c.arc(0, 0, r - 17, 0, 7);
        c.strokeStyle = "#1c1026";
        c.lineWidth = 4;
        c.stroke();
        c.fillStyle = "#1c1026";
        c.textAlign = "center";
        c.textBaseline = "middle";
        grand(c, px, 205, 118, bd);
        c.fillText(px, 0, 7);
        c.restore();
        eclat(c, 214, yy, 420, Math.sin(Math.PI * p(t, 4.25, 4.6)) * 0.5);
      }
      const b = doux(p(t, 4.5, 4.9));
      if (b > 0) {
        c.save();
        c.globalAlpha = b;
        c.textBaseline = "alphabetic";
        c.font = bd(92);
        c.fillStyle = "#fff";
        ombre(c, 14, 0.5);
        c.fillText(d.quand, 64, 1560);
        grand(c, d.nom, 560, 58, serif);
        c.fillStyle = "#ffe2a8";
        c.fillText(d.nom, 66, 1634);
        c.restore();
      }
      d.lignes.slice(1).forEach((l, i) => ligne(c, l, 1730 + i * (d.lignes.length > 3 ? 64 : 74), d.lignes.length > 3 ? 46 : 52, p(t, 5 + i * 0.3, 5.4 + i * 0.3), 66, L - 66));
    }
  },

  ardoise(c, t, d) {
    const X = 72,
      Y = 612,
      W = 936,
      k = W / 900,
      B = Y + 1120 * k * 0.94,
      cx = L / 2;
    photo(c, im.bar, 0, 0, L, 1700, 1.02 + (0.03 * t) / 9, 0.3, 0.5);
    c.fillStyle = "rgba(18,10,8,.42)";
    c.fillRect(0, 0, L, H);
    comptoir(c, 1850, 1.25);
    c.save();
    c.shadowColor = "rgba(0,0,0,.75)";
    c.shadowBlur = 70;
    c.shadowOffsetY = 26;
    c.drawImage(im.ardoise, X, Y, W, B - Y);
    c.restore();
    const g = c.createLinearGradient(X, Y, X + W, B);
    g.addColorStop(0.1, "rgba(255,240,210,.0)");
    g.addColorStop(0.32 + 0.05 * Math.sin(t * 0.7), "rgba(255,240,210,.09)");
    g.addColorStop(0.55, "rgba(255,240,210,0)");
    c.fillStyle = g;
    c.fillRect(X + 42, Y + 42, W - 84, B - Y - 84);
    const un = d.lignes.length < 2,
      serre = d.lignes.length > 3,
      monte = serre ? 78 : 0;
    craie(c, d.quand, X + 88, Y + 196, 172, 520, p(t, 0.45, 1.15), "left");
    /* la photo, collée d'un coup */
    const a = p(t, 1.5, 1.72),
      pl = un ? 490 : serre ? 372 : 440,
      py = Y + (un ? 512 : serre ? 442 : 485);
    if (a > 0) {
      const s = mix(1.9, 1, a * a);
      c.save();
      c.globalAlpha = Math.min(1, a * 3);
      c.translate(cx - 20, py);
      c.rotate(mix(0.16, -0.045, a) + Math.sin(Math.PI * p(t, 1.72, 2.1)) * 0.02);
      c.scale(s, s);
      c.shadowColor = "rgba(0,0,0,.65)";
      c.shadowBlur = 36;
      c.shadowOffsetY = 16;
      c.fillStyle = "#fbf6ea";
      const w = 690;
      c.fillRect(-w / 2, -pl / 2 - 20, w, pl + 40);
      c.shadowColor = "transparent";
      c.beginPath();
      c.rect(-w / 2 + 20, -pl / 2, w - 40, pl);
      c.clip();
      photo(c, d.plat, -w / 2 + 20, -pl / 2, w - 40, pl, 1.03 + 0.12 * p(t, 1.7, 9), 0.5, 0.55);
      vapeur(c, t, 0, pl / 2 + 30, w, pl * 1.3, 0.34 * p(t, 1.9, 3));
      c.restore();
      c.save();
      c.translate(cx - 20, py - pl / 2 - 20);
      c.rotate(-0.1);
      c.globalAlpha = Math.min(1, a * 3) * 0.82;
      c.fillStyle = "#f0d48c";
      c.fillRect(-84, -24, 168, 46);
      c.restore();
      eclat(c, cx, py, 620, Math.sin(Math.PI * p(t, 1.68, 2)) * 0.55);
    }
    const [n, px] = d.lignes[0] ?? ["", ""],
      y1 = un ? Y + 886 : Y + 838 - monte;
    craie(c, n, cx, y1, un ? 132 : 122, 790, p(t, 2.5, 3.3), "center");
    if (un) {
      craie(c, px, cx, Y + 1016, 132, 400, p(t, 3.5, 3.9), "center", "#ffe27a");
    } else {
      craie(c, px, cx, Y + 946 - monte, 100, 300, p(t, 3.5, 3.8), "center", "#ffe27a");
      const autres = d.lignes.slice(1).map((l) => l.join(" "));
      // (trois autres plats : deux lignes, pour qu'on les lise)
      const lignes = serre ? [autres.slice(0, 2).join("   ·   "), ...autres.slice(2)] : [autres.join("   ·   ")];
      lignes.forEach((l, i) => craie(c, l, cx, Y + (serre ? 962 : 1027) + i * 68, 54, 790, p(t, 4.3 + i * 0.5, 5.1 + i * 0.5), "center"));
    }
    const r = p(t, 3.9, 4.4);
    if (r > 0 && px) {
      c.save();
      c.strokeStyle = "rgba(255,226,122,.85)";
      c.lineWidth = 7;
      c.lineCap = "round";
      c.beginPath();
      const yy = un ? Y + 973 : Y + 913 - monte,
        rx = un ? 186 : 156,
        ry = un ? 66 : 54;
      for (let i = 0; i <= 60 * r; i++) {
        const o = -2.4 + (i / 60) * 6.7;
        c.lineTo(cx + Math.cos(o) * (rx + i * 0.16), yy + Math.sin(o) * (ry + i * 0.07));
      }
      c.stroke();
      c.restore();
    }
    poussiere(c, t, 0.8);
    const h = 590,
      y = assis(c, d, 858, Y + 12, h, t, t < 1.2 || (t > 5.3 && t < 7));
    const b = doux(p(t, 4.6, 5.1));
    if (b > 0) {
      c.save();
      c.globalAlpha = b;
      c.translate((1 - b) * -60, 0);
      c.textBaseline = "alphabetic";
      c.textAlign = "left";
      grand(c, d.nom, 500, 84, serif);
      c.fillStyle = "#ffe2a8";
      ombre(c);
      c.fillText(d.nom, X + 4, Y - 46);
      c.restore();
    }
    if (t < 1.5) bulle(c, "Regarde ça !", p(t, 0.1, 0.4) * (1 - p(t, 1.35, 1.5)), 715, y + 190, 84, 1);
    else bulle(c, "C’est prêt !", p(t, 5.3, 5.6), 715, y + 190, 84, 1);
  },
};
/* l'écriture à la craie : grain, puis elle s'écrit de gauche à droite */
const cacheC = new Map<string, { k: HTMLCanvasElement; T: number }>();
function craie(c: C, txt: string, x: number, y: number, px: number, max: number, a: number, al: "left" | "center", col = "#f6f3ea") {
  if (a <= 0 || !txt) return;
  const cle = [txt, px, max, col].join();
  let g0 = cacheC.get(cle);
  if (!g0) {
    if (cacheC.size > 60) cacheC.clear();
    const k = document.createElement("canvas");
    const q = k.getContext("2d")!;
    const T = grand(q, txt, max, px, main),
      w = q.measureText(txt).width;
    k.width = w + 40;
    k.height = T * 1.6;
    q.font = main(T);
    q.textBaseline = "alphabetic";
    q.fillStyle = col;
    q.fillText(txt, 20, T * 1.15);
    q.strokeStyle = col;
    q.lineWidth = T * 0.022;
    q.strokeText(txt, 20, T * 1.15);
    q.globalAlpha = 0.25;
    q.fillText(txt, 22, T * 1.15 + 2);
    q.globalAlpha = 1;
    q.globalCompositeOperation = "destination-in";
    q.fillStyle = q.createPattern(im.craie, "repeat")!;
    q.fillRect(0, 0, k.width, k.height);
    cacheC.set(cle, (g0 = { k, T }));
  }
  const { k, T } = g0;
  const X = al === "left" ? x - 20 : x - k.width / 2,
    w = k.width * a;
  c.drawImage(k, 0, 0, w, k.height, X, y - T * 1.15, w, k.height);
  if (a < 1) {
    const g = X + w,
      yy = y - T * (0.35 + 0.2 * Math.sin(a * 40));
    for (let i = 0; i < 9; i++) {
      c.fillStyle = `rgba(255,255,255,${0.5 - 0.05 * i})`;
      c.fillRect(g - i * 5 + Math.sin(i * 9 + a * 50) * 8, yy + i * 7, 4, 4);
    }
  }
}
export function dessinerStory(c: C, t: number, d: DansLaStory, s: CleStory) {
  c.setTransform(c.canvas.width / L, 0, 0, c.canvas.height / H, 0, 0);
  c.imageSmoothingQuality = "high";
  c.globalAlpha = 1;
  c.textAlign = "left";
  c.fillStyle = "#160d0a";
  c.fillRect(0, 0, L, H);
  STYLES[s](c, t, d);
}
