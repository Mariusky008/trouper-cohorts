/**
 * 🖼️ AU BORD DE LA PHOTO DU PRO (`docs/univers/mini-clikme.md`) — dessiné dans un canvas du téléphone : son avis, les places
 * gardées, le comptoir. Ce qu'il crée se dessine dans `mini-scene-grande.ts`. Aucune génération.
 *
 * Un Mini-moi est assis : `ASSISE` dit où sont ses fesses, depuis le haut de son image (posées dans la photo, ou sur le bord
 * bas, les jambes dans le vide). Sa bulle est toujours juste au-dessus de sa tête.
 *
 * FICHIER DU NAVIGATEUR (il dessine dans un canvas).
 */
export const LARGE = 1080;
export const HAUTE = 1350;
/** Le bord bas de la photo quand il est assis dessus. */
export const BORD = 1120;
export const ASSISE = 0.71;
/** Sur un rebord (un muret, vu d'un peu haut) : ses genoux passent l'arête, ses cuisses sont posées sur le dessus. */
export const ASSISE_REBORD = 0.765;

/** Une image de Mini-moi, et où est le milieu de sa tête (0 : tout à gauche, 1 : tout à droite). */
export type Silhouette = { img: HTMLImageElement | HTMLCanvasElement; tete: number };
/** Où il est posé dans la photo : le milieu de sa tête, ses fesses, sa hauteur. */
export type Pose = { x: number; y: number; h: number };
/** Assis au bord de la photo du pro (`mini-scene-grande.ts` : ce qu'il crée). */
export type SceneMini = {
  /** ce que dit chacun */
  textes: string[];
  /** un Mini-moi, ou deux */
  qui: Silhouette[];
  fonds: Fond[];
  badge: string;
  /** 💺 une place vide à côté de lui, sur le bord */
  siege?: boolean;
};
export type Fond = HTMLImageElement | HTMLVideoElement | null;
/** Les lettres de la page, prêtes pour un canvas. */
export type Lettres = { bd: string; texte: string; titre: string };

const chargees = new Map<string, Promise<HTMLImageElement>>();
export function chargerImage(src: string): Promise<HTMLImageElement> {
  const deja = chargees.get(src);
  if (deja) return deja;
  const p = new Promise<HTMLImageElement>((ok, ko) => {
    const i = new Image();
    if (/^https?:/i.test(src) && !src.startsWith(window.location.origin)) i.crossOrigin = "anonymous";
    i.onload = () => ok(i);
    i.onerror = () => {
      chargees.delete(src);
      ko(new Error("image"));
    };
    i.src = src;
  });
  chargees.set(src, p);
  return p;
}
/** Son image, et le milieu de sa tête : la moyenne de ce qui est dessiné dans son tout premier dixième. */
export async function chargerSilhouette(src: string): Promise<Silhouette> {
  const img = await chargerImage(src);
  const h = 200;
  const l = Math.max(1, Math.round((h * img.naturalWidth) / img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, l, h);
  let [somme, n] = [0, 0];
  try {
    const px = g.getImageData(0, 0, l, h / 10).data;
    for (let i = 3; i < px.length; i += 4)
      if (px[i] > 60) {
        somme += ((i - 3) / 4) % l;
        n++;
      }
  } catch {
    /* (illisible : le milieu de l'image) */
  }
  return { img, tete: n ? Math.min(0.8, Math.max(0.2, (somme / n + 0.5) / l)) : 0.5 };
}

export type Boite = { x: number; y: number; l: number; h: number };
export const boiteDe = (s: Silhouette, p: Pose, assise = ASSISE): Boite => {
  const l = s.img instanceof HTMLCanvasElement ? (p.h * s.img.width) / s.img.height : (p.h * s.img.naturalWidth) / s.img.naturalHeight;
  return { x: p.x - l * s.tete, y: p.y - p.h * assise, l, h: p.h };
};

function lignes(g: CanvasRenderingContext2D, texte: string, large: number): string[] {
  const sortie: string[] = [];
  let ligne = "";
  for (const mot of texte.trim().split(/\s+/)) {
    // (un mot plus large que la place : coupé)
    let reste = mot;
    while (g.measureText(reste).width > large && reste.length > 1) {
      let k = reste.length - 1;
      while (k > 1 && g.measureText(reste.slice(0, k)).width > large) k--;
      if (ligne) sortie.push(ligne);
      ligne = "";
      sortie.push(reste.slice(0, k));
      reste = reste.slice(k);
    }
    const essai = ligne ? `${ligne} ${reste}` : reste;
    if (ligne && g.measureText(essai).width > large) {
      sortie.push(ligne);
      ligne = reste;
    } else ligne = essai;
  }
  return ligne ? [...sortie, ligne] : sortie;
}
export function couvrir(g: CanvasRenderingContext2D, img: HTMLImageElement | HTMLVideoElement, b: Boite) {
  const [L0, H0] = img instanceof HTMLVideoElement ? [img.videoWidth, img.videoHeight] : [img.naturalWidth, img.naturalHeight];
  if (!L0 || !H0) return;
  const k = Math.max(b.l / L0, b.h / H0);
  const [l, h] = [b.l / k, b.h / k];
  g.drawImage(img, (L0 - l) / 2, (H0 - h) / 2, l, h, b.x, b.y, b.l, b.h);
}
/** 💬 La bulle : sa pointe touche presque la tête (`pointe`) ; elle reste dans l'image. Rend sa boîte. */
export function bulle(g: CanvasRenderingContext2D, L: Lettres, texte: string, pointe: { x: number; y: number }, large: number, bords: [number, number], fond = "#fff", taille = 50): Boite | null {
  if (!texte.trim()) return null;
  g.font = `400 ${taille}px ${L.bd}`;
  const mots = lignes(g, texte, large - 56);
  const ligne = taille * 1.12;
  const l = Math.max(120, ...mots.map((m) => g.measureText(m).width)) + 56;
  const h = mots.length * ligne + taille * 0.72;
  const x = Math.min(Math.max(pointe.x - l / 2, bords[0]), Math.max(bords[0], bords[1] - l));
  const y = Math.max(20, pointe.y - 34 - h);
  const px = Math.min(Math.max(pointe.x, x + 50), x + l - 50);
  g.lineJoin = "round";
  g.fillStyle = fond;
  g.strokeStyle = "#111";
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(x, y, l, h, 38);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(px - 24, y + h - 4);
  g.lineTo(pointe.x, y + h + 32);
  g.lineTo(px + 24, y + h - 4);
  g.fill();
  g.beginPath();
  g.moveTo(px - 24, y + h);
  g.lineTo(pointe.x, y + h + 32);
  g.lineTo(px + 24, y + h);
  g.stroke();
  g.fillStyle = "#111";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  mots.forEach((m, i) => g.fillText(m, x + l / 2, y + taille * 1.2 + i * ligne));
  return { x, y, l, h: h + 32 };
}
/** 🪑 Une place vide : « ? ». */
function siege(g: CanvasRenderingContext2D, L: Lettres, x: number) {
  g.beginPath();
  g.roundRect(x - 112, BORD - 330, 224, 420, [112, 112, 56, 56]);
  g.fillStyle = "#160d1f99";
  g.fill();
  g.setLineDash([26, 20]);
  g.lineWidth = 9;
  g.strokeStyle = "#ffd23f";
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = "#ffd23f";
  g.font = `800 130px ${L.titre}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("?", x, BORD - 120);
}

/** Dessine la scène au bord de la photo ; rend où sont ses Mini-moi et leurs bulles. */
export function dessinerScene(g: CanvasRenderingContext2D, L: Lettres, s: SceneMini): { mini: Boite[]; bulles: (Boite | null)[] } {
  g.save();
  g.fillStyle = "#160d1f";
  g.fillRect(0, 0, LARGE, HAUTE);
  if (s.fonds[0]) couvrir(g, s.fonds[0], { x: 0, y: 0, l: LARGE, h: BORD });
  else {
    g.fillStyle = "#4a3260";
    g.fillRect(0, 0, LARGE, BORD);
  }
  const deux = s.qui.length > 1;
  const poses: Pose[] = deux ? [270, 810].map((x) => ({ x, y: BORD, h: 560 })) : [{ x: s.siege ? 270 : LARGE / 2, y: BORD, h: 640 }];
  if (s.siege) siege(g, L, LARGE * 0.75);
  const mini = s.qui.map((q, k) => {
    const b = boiteDe(q, poses[k]);
    g.drawImage(q.img, b.x, b.y, b.l, b.h);
    return b;
  });
  // (à deux : chaque bulle s'arrête à mi-chemin de la tête d'à côté)
  const places: [number, number][] = deux ? [[20, 530], [550, LARGE - 20]] : [[24, LARGE - 24]];
  const bulles = mini.map((b, k) => bulle(g, L, s.textes[k] || "", { x: poses[k].x, y: b.y }, deux ? 480 : 700, places[k], k ? "#ffe27a" : "#fff"));

  // « Offert par … », en haut à droite ; clikme.fr, en bas
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.font = `800 32px ${L.texte}`;
  const badge = raccourci(g, s.badge, 560);
  if (badge) {
    const l = g.measureText(badge).width + 48;
    g.fillStyle = "#fff";
    g.beginPath();
    g.roundRect(LARGE - 28 - l, 28, l, 64, 32);
    g.fill();
    g.fillStyle = "#1c1026";
    g.fillText(badge, LARGE - 4 - l, 62);
  }
  g.textAlign = "right";
  g.font = `800 34px ${L.texte}`;
  g.fillStyle = "#fff";
  g.shadowColor = "#000";
  g.shadowBlur = 10;
  g.fillText("clikme.fr", LARGE - 34, HAUTE - 42);
  g.restore();
  return { mini, bulles };
}
/** « Offert par le café d’Él… », s'il est trop long (avec les lettres déjà choisies). */
export function raccourci(g: CanvasRenderingContext2D, texte: string, large: number): string {
  let t = texte;
  while (t.length > 4 && g.measureText(t).width > large) t = `${t.slice(0, -2).trimEnd()}…`;
  return t;
}
