/**
 * 🖼️ LA SCÈNE DU PETIT CLIKME (`docs/univers/mini-clikme.md`, lot MC2) — dessinée dans un canvas du téléphone : ce qu'il
 * voit en la composant est exactement l'image qu'il partage. Aucune génération : ses Mini-moi déjà faits, une photo, ses mots.
 *
 * Un Mini-moi est assis : `ASSISE` dit où sont ses fesses, depuis le haut de son image (posées dans la photo, ou sur le bord
 * bas, les jambes dans le vide). Sa bulle est toujours juste au-dessus de sa tête.
 *
 * FICHIER DU NAVIGATEUR (il dessine dans un canvas).
 */
import { type IdeeMini, type PlaceMini } from "./mini-clikme";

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
export type SceneMini = {
  idee: IdeeMini;
  place: PlaceMini;
  /** ce qu'il dit, sa phrase, les deux choix ou les deux répliques */
  textes: string[];
  /** un Mini-moi ; ou deux ou trois (« Ange et Démon », ses amis) */
  qui: Silhouette[];
  /** une photo, ou sa vidéo (MC7) */
  fonds: (HTMLImageElement | HTMLVideoElement | null)[];
  pose: Pose;
  /** 👯 dans la photo, à plusieurs : où est chacun (lui d'abord) */
  poses?: Pose[];
  badge: string;
  /** 📺 d'où vient l'image (« YouTube · la chaîne ») */
  source?: string;
  /** 💺 une place vide à côté de lui, sur le bord */
  siege?: boolean;
  /** ⚖️ (Double Verdict) qui a raison : 0 son Démon, 1 son Ange */
  gagne?: 0 | 1 | null;
  /** 🎙️ la force de sa voix, de 0 à 1 : il bouge en parlant */
  force?: number;
};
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

type Boite = { x: number; y: number; l: number; h: number };
const boiteDe = (s: Silhouette, p: Pose): Boite => {
  const l = s.img instanceof HTMLCanvasElement ? (p.h * s.img.width) / s.img.height : (p.h * s.img.naturalWidth) / s.img.naturalHeight;
  return { x: p.x - l * s.tete, y: p.y - p.h * ASSISE, l, h: p.h };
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
export function bulle(g: CanvasRenderingContext2D, L: Lettres, texte: string, pointe: { x: number; y: number }, large: number, bords: [number, number], fond = "#fff"): Boite | null {
  if (!texte.trim()) return null;
  g.font = `400 50px ${L.bd}`;
  const mots = lignes(g, texte, large - 56);
  const l = Math.max(120, ...mots.map((m) => g.measureText(m).width)) + 56;
  const h = mots.length * 56 + 36;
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
  mots.forEach((m, i) => g.fillText(m, x + l / 2, y + 60 + i * 56));
  return { x, y, l, h: h + 32 };
}
function phrase(g: CanvasRenderingContext2D, L: Lettres, texte: string, haut: number, place: number) {
  let taille = 140;
  let mots: string[] = [];
  for (; taille > 56; taille -= 6) {
    g.font = `400 ${taille}px ${L.bd}`;
    mots = lignes(g, texte, LARGE - 130);
    if (mots.length * taille * 1.08 <= place) break;
  }
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const y = haut + (place - mots.length * taille * 1.08) / 2;
  mots.forEach((m, i) => g.fillText(m, LARGE / 2, y + taille * 0.9 + i * taille * 1.08));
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

const FONDS: Record<string, string> = { pensee: "#c4126a", question: "#2450c8" };
/** Combien de place il faut au-dessus de sa tête dans la photo : sa bulle, et le badge du commerce. */
const HAUT_MIN = 330;
/** Sa pose, ramenée dans l'image (sa tête, sa bulle et ses pieds se voient). */
export function poseDansLImage(p: Pose): Pose {
  const h = Math.min(900, Math.max(220, p.h));
  return { h, x: Math.min(LARGE - 90, Math.max(90, p.x)), y: Math.min(HAUTE - h * (1 - ASSISE) + h * 0.2, Math.max(HAUT_MIN + h * ASSISE, p.y)) };
}

/** Dessine toute la scène ; rend où sont ses Mini-moi et leurs bulles. */
export function dessinerScene(g: CanvasRenderingContext2D, L: Lettres, s: SceneMini): { mini: Boite[]; bulles: (Boite | null)[] } {
  // (🚶 en balade : debout, les pieds au sol, toujours dans sa vidéo)
  const balade = s.idee === "balade";
  const devant = s.idee === "photo" || s.idee === "video" || balade;
  const surLeBord = !devant || (s.place === "bord" && !balade);
  const bas = surLeBord ? BORD : HAUTE;
  g.save();
  g.fillStyle = "#160d1f";
  g.fillRect(0, 0, LARGE, HAUTE);
  if (s.idee === "jour") {
    // (la vidéo du jour est large : nette en haut, et en grand, assombrie, derrière)
    g.fillStyle = "#21132d";
    g.fillRect(0, 0, LARGE, bas);
    if (s.fonds[0]) {
      couvrir(g, s.fonds[0], { x: 0, y: 0, l: LARGE, h: bas });
      g.fillStyle = "#160d1fb8";
      g.fillRect(0, 0, LARGE, bas);
      couvrir(g, s.fonds[0], { x: 0, y: 124, l: LARGE, h: 608 });
    }
  } else if (s.idee === "choix") {
    [0, 1].forEach((k) => {
      const b = { x: (k * LARGE) / 2, y: 0, l: LARGE / 2, h: bas };
      const img = s.fonds[k];
      if (img) couvrir(g, img, b);
      else {
        g.fillStyle = k ? "#2450c8" : "#c4126a";
        g.fillRect(b.x, b.y, b.l, b.h);
      }
    });
    g.fillStyle = "#fff";
    g.fillRect(LARGE / 2 - 5, 0, 10, bas);
  } else if (s.fonds[0]) couvrir(g, s.fonds[0], { x: 0, y: 0, l: LARGE, h: bas });
  else {
    g.fillStyle = FONDS[s.idee] ?? "#4a3260";
    g.fillRect(0, 0, LARGE, bas);
  }
  if (s.idee === "pensee" || s.idee === "question") phrase(g, L, s.textes[0] || "", 130, 380);
  if (s.idee === "choix")
    [0, 1].forEach((k) => {
      const t = s.textes[k]?.trim();
      if (!t) return;
      let taille = 92;
      do g.font = `400 ${(taille -= 6)}px ${L.bd}`;
      while (taille > 40 && g.measureText(t).width > 420);
      const l = g.measureText(t).width + 70;
      const x = LARGE * (0.25 + 0.5 * k);
      g.fillStyle = "#160d1fd9";
      g.beginPath();
      g.roundRect(x - l / 2, 370, l, 130, 40);
      g.fill();
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(t, x, 440);
    });

  // où ils sont assis
  const poses: Pose[] = !surLeBord
    ? (s.poses ?? [s.pose]).map(poseDansLImage)
    : s.qui.length > 2
      ? [190, 540, 890].map((x) => ({ x, y: BORD, h: 470 }))
    : s.qui.length > 1
      ? [
          { x: 270, y: BORD, h: 560 },
          { x: 810, y: BORD, h: 560 },
        ]
      : [{ x: s.idee === "question" ? 250 : s.idee === "choix" || s.siege ? 270 : LARGE / 2, y: BORD, h: s.idee === "jour" ? 480 : devant ? 640 : 600 }];
  if (s.idee === "question") [600, 890].forEach((x) => siege(g, L, x));
  if (s.idee === "choix" || s.siege) siege(g, L, LARGE * 0.75);
  const mini = s.qui.map((q, k) => {
    const b = boiteDe(q, poses[k]);
    if (!surLeBord) {
      // son ombre, sous lui
      g.save();
      g.translate(poses[k].x, balade ? b.y + b.h * 0.985 : poses[k].y + b.h * 0.03);
      g.scale(1, 0.22);
      const o = g.createRadialGradient(0, 0, 0, 0, 0, b.h * (balade ? 0.24 : 0.34));
      o.addColorStop(0, "#00000080");
      o.addColorStop(1, "#00000000");
      g.fillStyle = o;
      g.fillRect(-b.h, -b.h * 2, b.h * 2, b.h * 4);
      g.restore();
    }
    // (il parle : il se redresse, sans bouger de sa place ; à son verdict, l'autre s'efface)
    const f = k ? 0 : (s.force ?? 0) * 0.05;
    g.globalAlpha = s.gagne != null && s.gagne !== k ? 0.6 : 1;
    g.drawImage(q.img, b.x - (b.l * f) / 4, b.y - b.h * f * ASSISE, b.l * (1 + f / 2), b.h * (1 + f));
    g.globalAlpha = 1;
    return b;
  });
  const deux = s.qui.length > 1;
  // (à plusieurs : chaque bulle s'arrête à mi-chemin de la tête d'à côté)
  const places = mini.map((_, k) => {
    const x = poses[k].x;
    const autres = poses.filter((_p, i) => i !== k && i < mini.length).map((p) => p.x);
    const [g0, d0] = [autres.filter((y) => y < x), autres.filter((y) => y >= x)];
    return [g0.length ? (Math.max(...g0) + x) / 2 + 10 : 20, d0.length ? (Math.min(...d0) + x) / 2 - 10 : LARGE - 20] as [number, number];
  });
  const bulles =
    devant || deux || s.idee === "jour"
      ? mini.map((b, k) => bulle(g, L, s.textes[k] || "", { x: poses[k].x, y: b.y }, deux ? Math.min(480, Math.max(280, places[k][1] - places[k][0])) : 700, deux ? places[k] : [24, LARGE - 24], k ? "#ffe27a" : "#fff"))
      : [];

  if (s.gagne != null && mini[s.gagne]) {
    // ⚖️ son tampon, sur les genoux de celui qui a raison
    g.save();
    g.translate(poses[s.gagne].x, BORD - 60);
    g.rotate(-0.13);
    g.font = `400 84px ${L.bd}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const mot = "Il a raison !";
    const l = g.measureText(mot).width + 60;
    g.fillStyle = "#ffd23f";
    g.strokeStyle = "#1c1026";
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(-l / 2, -64, l, 128, 26);
    g.fill();
    g.stroke();
    g.fillStyle = "#1c1026";
    g.fillText(mot, 0, 6);
    g.restore();
  }

  // « Offert par … », en haut à droite ; clikme.fr, en bas
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.font = `800 32px ${L.texte}`;
  let badge = s.badge;
  while (badge.length > 4 && g.measureText(badge).width > 560) badge = `${badge.slice(0, -2).trimEnd()}…`;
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
  if (s.source) {
    g.textAlign = "left";
    g.font = `700 30px ${L.texte}`;
    g.fillText(s.source.length > 34 ? `${s.source.slice(0, 32).trimEnd()}…` : s.source, 34, HAUTE - 42);
  }
  g.restore();
  return { mini, bulles };
}
