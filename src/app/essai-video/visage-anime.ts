/**
 * 🎭 LE VISAGE ANIMÉ, SUR LA TOILE (2 décembre 2026 ; les têtes : `lib/direct/visage-anime-serveur.ts`).
 *
 * Sa tête habituelle, et par-dessus, ZONE PAR ZONE, des morceaux de ses autres têtes, chacun plus ou moins visible : la
 * bouche (entrouverte, grande ouverte, en « o », en « i », le sourire), les yeux (fermés, un clin d'œil de chaque côté),
 * les sourcils (levés, froncés). Les zones sont trouvées une fois : par la lecture du visage sur la tête de la figurine
 * elle-même (ses yeux, sa bouche, ses sourcils) ; si elle n'y voit pas de visage, là où chaque tête diffère de l'habituelle.
 * Chaque morceau a des bords très doux : il se fond dans le visage.
 *
 * 🧊 Le relief : quand la tête tourne, le milieu du visage (les yeux, le nez, la bouche) glisse un peu plus que le tour de
 * la tête — comme une tête ronde qui tourne.
 */
import type { PartieVisage } from "@/lib/direct/visage-anime";

export type Couche = PartieVisage | "a" | "sourire";
/** L'ordre où les morceaux se posent (les sourcils, puis la bouche, puis les yeux : chacun sur sa zone). */
const ORDRE: readonly Couche[] = ["haut", "bas", "sourire", "i", "mi", "o", "a", "yeux", "clin-g", "clin-d"];
type Zone = "yeux-g" | "yeux-d" | "yeux" | "sourcils" | "bouche" | "sourire" | "visage";
const ZONE_DE: Record<Couche, Zone> = { haut: "sourcils", bas: "sourcils", sourire: "sourire", i: "bouche", mi: "bouche", o: "bouche", a: "bouche", yeux: "yeux", "clin-g": "yeux-g", "clin-d": "yeux-d" };

export type Poids = Partial<Record<Couche, number>>;
type Ellipse = { x: number; y: number; rx: number; ry: number };
type Pt = [number, number];

// (les repères de la lecture du visage : les deux yeux, les deux sourcils, les lèvres, le menton)
const OEIL_A = [33, 133, 159, 145, 160, 144, 158, 153];
const OEIL_B = [263, 362, 386, 374, 387, 373, 385, 380];
const SOURCIL_A = [70, 63, 105, 66, 107, 46, 53, 52, 65, 55];
const SOURCIL_B = [300, 293, 334, 296, 336, 276, 283, 282, 295, 285];
const LEVRES = [61, 291, 0, 17, 13, 14, 78, 308, 40, 270, 91, 321, 37, 267, 84, 314];
const MENTON = 152;

const boite = (p: Pt[], ix: number[]) => {
  let [x0, y0, x1, y1] = [1, 1, 0, 0];
  for (const i of ix) {
    const [x, y] = p[i];
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, l: x1 - x0, h: y1 - y0 };
};

/** Les zones, d'après les points du visage de la figurine (de 0 à 1 dans sa tête). */
function zonesDesPoints(p: Pt[]): Record<Zone, Ellipse> {
  const a = boite(p, OEIL_A);
  const b = boite(p, OEIL_B);
  const [g, d] = a.x < b.x ? [a, b] : [b, a];
  const oeil = (o: typeof a): Ellipse => ({ x: o.x, y: o.y, rx: o.l * 0.95, ry: Math.max(o.h * 3, o.l * 0.65) });
  const s1 = boite(p, SOURCIL_A);
  const s2 = boite(p, SOURCIL_B);
  const sx = (Math.min(s1.x - s1.l / 2, s2.x - s2.l / 2) + Math.max(s1.x + s1.l / 2, s2.x + s2.l / 2)) / 2;
  const sl = Math.max(s1.x + s1.l / 2, s2.x + s2.l / 2) - Math.min(s1.x - s1.l / 2, s2.x - s2.l / 2);
  const sy = (s1.y + s2.y) / 2;
  const levres = boite(p, LEVRES);
  const menton = p[MENTON][1];
  const bas = Math.max(levres.h, menton - levres.y);
  const bouche: Ellipse = { x: levres.x, y: levres.y + bas * 0.2, rx: levres.l * 0.95, ry: bas * 1.15 };
  const ecartYeux = d.x - g.x;
  return {
    "yeux-g": oeil(g),
    "yeux-d": oeil(d),
    yeux: { x: (g.x + d.x) / 2, y: (g.y + d.y) / 2, rx: ecartYeux / 2 + g.l * 0.95, ry: Math.max(g.h, d.h) * 2.4 + 0.01 },
    sourcils: { x: sx, y: sy - ecartYeux * 0.05, rx: sl * 0.62, ry: ecartYeux * 0.42 },
    bouche,
    sourire: { x: levres.x, y: levres.y, rx: levres.l * 1.35, ry: bas * 1.2 },
    visage: { x: (g.x + d.x) / 2, y: (sy + levres.y) / 2 + ecartYeux * 0.1, rx: ecartYeux * 0.95, ry: (levres.y - sy) * 0.85 + ecartYeux * 0.2 },
  };
}

/**
 * (sans les points : là où une tête diffère de l'habituelle — le centre et l'étendue des différences fortes, lus en
 * petit ; les petites différences du moteur ailleurs, les cheveux, la lumière, ne comptent pas)
 */
function zoneDesDifferences(neutre: HTMLImageElement, autre: HTMLImageElement): Ellipse | null {
  const L = 96;
  const H = Math.max(1, Math.round((L * neutre.naturalHeight) / neutre.naturalWidth));
  const lire = (i: HTMLImageElement) => {
    const c = document.createElement("canvas");
    c.width = L;
    c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (!x) return null;
    x.drawImage(i, 0, 0, L, H);
    return x.getImageData(0, 0, L, H).data;
  };
  const a = lire(neutre);
  const b = lire(autre);
  if (!a || !b) return null;
  const ecarts: number[] = [];
  for (let i = 0; i < L * H; i++) {
    const k = i * 4;
    ecarts.push(a[k + 3] > 128 && b[k + 3] > 128 ? Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) : 0);
  }
  const tries = [...ecarts].sort((x, y) => y - x);
  const seuil = Math.max(60, tries[Math.floor(tries.length * 0.04)] ?? 60);
  let [n, sx, sy] = [0, 0, 0];
  for (let i = 0; i < ecarts.length; i++)
    if (ecarts[i] >= seuil) {
      const w = ecarts[i];
      n += w;
      sx += (i % L) * w;
      sy += Math.floor(i / L) * w;
    }
  if (!n) return null;
  const [cx, cy] = [sx / n, sy / n];
  let [vx, vy] = [0, 0];
  for (let i = 0; i < ecarts.length; i++)
    if (ecarts[i] >= seuil) {
      const w = ecarts[i];
      vx += ((i % L) - cx) ** 2 * w;
      vy += (Math.floor(i / L) - cy) ** 2 * w;
    }
  return { x: cx / L, y: cy / H, rx: Math.min(0.35, (Math.sqrt(vx / n) * 2.4) / L + 0.04), ry: Math.min(0.3, (Math.sqrt(vy / n) * 2.4) / H + 0.04) };
}

/** Un masque : une ellipse pleine au milieu, qui s'efface doucement vers ses bords. */
function masque(l: number, h: number, e: Ellipse): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  const x = c.getContext("2d");
  if (!x) return c;
  x.save();
  x.translate(e.x * l, e.y * h);
  x.scale(Math.max(1, e.rx * l), Math.max(1, e.ry * h));
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.6, "rgba(0,0,0,1)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.beginPath();
  x.arc(0, 0, 1, 0, Math.PI * 2);
  x.fill();
  x.restore();
  return c;
}

/** Un morceau : la tête `img`, seulement dans le masque. */
function morceau(img: CanvasImageSource, l: number, h: number, m: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  const x = c.getContext("2d");
  if (!x) return c;
  x.drawImage(img, 0, 0, l, h);
  x.globalCompositeOperation = "destination-in";
  x.drawImage(m, 0, 0);
  return c;
}

export type VisageAnime = {
  /** sa tête du moment : `base` (l'habituelle ou une expression entière), les morceaux selon `poids`, et le relief (`tourne` : -1 à 1) */
  composer: (base: CanvasImageSource, poids: Poids, avecMorceaux: boolean, tourne: number) => HTMLCanvasElement;
  couches: Couche[];
  /** les zones viennent des points du visage de la figurine (sinon : des différences entre ses têtes) */
  parLesPoints: boolean;
};

export function preparerVisage(neutre: HTMLImageElement, tetes: Partial<Record<Couche, HTMLImageElement>>, points: Pt[] | null): VisageAnime {
  const l = neutre.naturalWidth;
  const h = neutre.naturalHeight;
  const zones = points ? zonesDesPoints(points) : null;
  const morceaux: Partial<Record<Couche, HTMLCanvasElement>> = {};
  for (const c of ORDRE) {
    const img = tetes[c];
    if (!img) continue;
    const e = zones ? zones[ZONE_DE[c]] : zoneDesDifferences(neutre, img);
    if (e) morceaux[c] = morceau(img, l, h, masque(l, h, e));
  }
  const masqueVisage = zones ? masque(l, h, zones.visage) : masque(l, h, { x: 0.5, y: 0.55, rx: 0.3, ry: 0.3 });
  const sortie = document.createElement("canvas");
  sortie.width = l;
  sortie.height = h;
  const ctx = sortie.getContext("2d");
  const milieu = document.createElement("canvas");
  milieu.width = l;
  milieu.height = h;
  const ctxM = milieu.getContext("2d");
  return {
    couches: ORDRE.filter((c) => morceaux[c]),
    parLesPoints: Boolean(zones),
    composer: (base, poids, avecMorceaux, tourne) => {
      if (!ctx || !ctxM) return sortie;
      ctx.clearRect(0, 0, l, h);
      ctx.globalAlpha = 1;
      ctx.drawImage(base, 0, 0, l, h);
      if (avecMorceaux)
        for (const c of ORDRE) {
          const m = morceaux[c];
          const p = Math.max(0, Math.min(1, poids[c] ?? 0));
          if (!m || p < 0.02) continue;
          ctx.globalAlpha = p;
          ctx.drawImage(m, 0, 0);
        }
      ctx.globalAlpha = 1;
      // (le relief : le milieu du visage, repris et glissé un peu plus loin que le tour de la tête)
      const dx = tourne * l * 0.045;
      if (Math.abs(dx) > 0.4) {
        ctxM.clearRect(0, 0, l, h);
        ctxM.globalCompositeOperation = "source-over";
        ctxM.drawImage(sortie, 0, 0);
        ctxM.globalCompositeOperation = "destination-in";
        ctxM.drawImage(masqueVisage, 0, 0);
        ctxM.globalCompositeOperation = "source-over";
        ctx.drawImage(milieu, dx, 0);
      }
      return sortie;
    },
  };
}

const lisse = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Les poids des morceaux, d'après les formes du visage lues par la caméra et la voix (`voix` : 0 à 1 ; `clair` : 0 = un
 * son sombre comme « o », 1 = un son clair comme « i »). Gauche et droite : de l'écran, la figurine faisant comme un
 * miroir (l'œil gauche de la personne est à gauche de l'écran).
 */
export function poidsDuVisage(f: Record<string, number>, voix: number, clair: number): Poids {
  const v = (k: string) => f[k] ?? 0;
  const sourire = (v("mouthSmileLeft") + v("mouthSmileRight")) / 2;
  const machoire = v("jawOpen");
  // (l'ouverture : la caméra, et la voix quand la caméra la voit mal — l'une ou l'autre, la plus grande)
  const ouvert = Math.max(lisse(0.04, 0.45, machoire), voix * 0.85);
  const rond = Math.max(v("mouthFunnel"), v("mouthPucker") * 0.8, voix * (1 - clair) * 0.5);
  const etire = Math.max((v("mouthStretchLeft") + v("mouthStretchRight")) / 2 * 1.4, voix * clair * 0.45);
  const g = v("eyeBlinkLeft");
  const d = v("eyeBlinkRight");
  const fermes = lisse(0.32, 0.62, Math.min(g, d));
  const clin = Math.abs(g - d) > 0.3 && Math.max(g, d) > 0.5;
  const leves = lisse(0.2, 0.6, v("browInnerUp") * 0.6 + ((v("browOuterUpLeft") + v("browOuterUpRight")) / 2) * 0.4);
  const fronces = lisse(0.15, 0.5, (v("browDownLeft") + v("browDownRight")) / 2);
  return {
    sourire: lisse(0.25, 0.6, sourire),
    // (entrouverte d'abord, puis grande ouverte par-dessus)
    mi: lisse(0.03, 0.3, ouvert),
    a: lisse(0.4, 0.8, ouvert),
    o: lisse(0.25, 0.6, rond) * (ouvert > 0.15 || v("mouthPucker") > 0.4 ? 1 : 0.5),
    i: lisse(0.2, 0.55, etire),
    yeux: clin ? 0 : fermes,
    "clin-g": clin && g > d ? lisse(0.45, 0.7, g) : 0,
    "clin-d": clin && d > g ? lisse(0.45, 0.7, d) : 0,
    haut: leves,
    bas: fronces * (1 - leves),
  };
}
