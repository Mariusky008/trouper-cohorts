/**
 * 🎬 CE QU'IL CRÉE, EN GRAND (`docs/univers/album.md` § 33) : une image 9:16, dessinée dans un canvas de son téléphone. Ce qu'il voit
 * est exactement ce qu'il envoie. Aucune génération : ses Mini-moi déjà faits, une photo ou sa vidéo, ses mots.
 *
 *   · photo, vidéo, balade : il est posé dedans, et il le glisse où il veut ;
 *   · Ange et Démon, le verdict : chacun sur son nuage ;
 *   · une pensée, une question, deux choix : assis sur un rebord, sa bulle en grand.
 *
 * FICHIER DU NAVIGATEUR (il dessine dans un canvas).
 */
import type { IdeeMini } from "./mini-clikme";
import { ASSISE, ASSISE_REBORD, LARGE, boiteDe, bulle, couvrir, raccourci, type Boite, type Fond, type Lettres, type Pose, type Silhouette } from "./mini-scene";

export const GRANDE = 1920;
/** Où passe l'arête du rebord. */
export const REBORD = 0.62;
/** Son nuage : sa hauteur, et de combien il dépasse au-dessus de l'assise (pour un Mini-moi d'une hauteur de 1). */
export const NUEE = { h: 0.3, haut: 0.1 };
/** Les deux sur leurs nuages : le Démon, puis l'Ange (ses ailes le font paraître plus grand). */
export const SUR_LES_NUAGES: Record<"dispute" | "verdict", readonly [Pose, Pose]> = {
  dispute: [
    { x: 330, y: 864, h: 480 },
    { x: 750, y: 1094, h: 422 },
  ],
  verdict: [
    { x: 310, y: 730, h: 403 },
    { x: 760, y: 1114, h: 355 },
  ],
};
/** Assis sur le rebord. */
export const AU_REBORD: Pose = { x: 540, y: GRANDE * REBORD + 10, h: 576 };

export type SceneGrande = {
  idee: IdeeMini;
  textes: string[];
  /** lui, puis ses amis ; ou son Démon et son Ange */
  qui: Silhouette[];
  /** la photo ou la vidéo (deux photos, pour « deux choix »), puis le nuage ou le rebord */
  fonds: Fond[];
  /** où est chacun, dans la photo (sur le rebord : seulement s'ils sont plusieurs) */
  poses: Pose[];
  /** « Offert par … » et clikme.fr, en bas de ce qu'il envoie ; `null` : rien (une scène qu'on montre seulement) */
  badge: string | null;
  /** ⚖️ (le verdict) qui a raison : 0 son Démon, 1 son Ange */
  gagne?: 0 | 1 | null;
  /** 🎙️ la force de sa voix, de 0 à 1 : il bouge en parlant */
  force?: number;
  /** la scène vit : le temps qui passe, en secondes (il respire, les nuages flottent) */
  temps?: number;
  /** il est ailleurs un instant (son numéro se joue par-dessus) */
  sansLui?: boolean;
};

/** Combien de place il faut au-dessus de sa tête : sa bulle, et les boutons du haut. */
const HAUT_MIN = 360;
/** (sur un téléphone très haut, les deux côtés de l'image dépassent de l'écran : ses bulles restent en dedans) */
const COTES: [number, number] = [110, LARGE - 110];
/** Sa pose, ramenée dans l'image (sa tête, sa bulle et ses pieds se voient). */
export function poseDansLaGrande(p: Pose): Pose {
  const h = Math.min(1150, Math.max(260, p.h));
  return { h, x: Math.min(LARGE - 150, Math.max(150, p.x)), y: Math.min(GRANDE - h * 0.09, Math.max(HAUT_MIN + h * ASSISE, p.y)) };
}

/** Une photo large ne perd pas ses côtés : elle garde sa place au milieu, et déborde en flou au-dessus et au-dessous. */
function fond(g: CanvasRenderingContext2D, f: Fond, x = 0, l = LARGE) {
  if (!f) return;
  const [L0, H0] = f instanceof HTMLVideoElement ? [f.videoWidth, f.videoHeight] : [f.naturalWidth, f.naturalHeight];
  if (l < LARGE || L0 / H0 < 0.82) return couvrir(g, f, { x, y: 0, l, h: GRANDE });
  // (un petit dessin agrandi est déjà flou : les téléphones qui ne savent pas flouter un canvas le font aussi)
  const petit = document.createElement("canvas");
  [petit.width, petit.height] = [18, 32];
  couvrir(petit.getContext("2d")!, f, { x: 0, y: 0, l: 18, h: 32 });
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = "high";
  g.drawImage(petit, 0, 0, LARGE, GRANDE);
  g.fillStyle = "#160d1f66";
  g.fillRect(0, 0, LARGE, GRANDE);
  const h = Math.min(1350, (LARGE * H0) / L0 > 900 ? (LARGE * H0) / L0 : 900);
  couvrir(g, f, { x: 0, y: (GRANDE - h) * 0.42, l: LARGE, h });
}
function ombre(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.save();
  g.translate(x, y);
  g.scale(1, 0.22);
  const o = g.createRadialGradient(0, 0, 0, 0, 0, r);
  o.addColorStop(0, "#00000090");
  o.addColorStop(1, "#00000000");
  g.fillStyle = o;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}

/** Dessine toute la scène ; rend où sont ses Mini-moi et leurs bulles. */
export function dessinerGrande(g: CanvasRenderingContext2D, L: Lettres, s: SceneGrande): { mini: Boite[]; bulles: (Boite | null)[] } {
  const balade = s.idee === "balade";
  const nuages = s.idee === "dispute" || s.idee === "verdict" ? SUR_LES_NUAGES[s.idee] : null;
  const rebord = s.idee === "pensee" || s.idee === "question" || s.idee === "choix";
  g.save();
  g.fillStyle = "#160d1f";
  g.fillRect(0, 0, LARGE, GRANDE);
  if (s.idee === "choix") {
    fond(g, s.fonds[0], 0, LARGE / 2);
    fond(g, s.fonds[1], LARGE / 2, LARGE / 2);
    g.fillStyle = "#fff";
    g.fillRect(LARGE / 2 - 4, 0, 8, GRANDE * REBORD);
  } else if (rebord && s.fonds[0]) couvrir(g, s.fonds[0], { x: 0, y: 0, l: LARGE, h: GRANDE * REBORD + 2 });
  else fond(g, s.fonds[0]);
  const meuble = s.fonds[s.idee === "choix" ? 2 : 1];
  if (rebord && meuble) couvrir(g, meuble, { x: 0, y: GRANDE * REBORD, l: LARGE, h: GRANDE * (1 - REBORD) + 1 });

  const flotte = (k: number) => (s.temps === undefined ? 0 : Math.sin(s.temps * 1.05 + k * 3) * 9);
  const poses = nuages ? nuages.map((p, k) => ({ ...p, y: p.y + flotte(k) })) : rebord ? (s.poses.length ? s.poses : [AU_REBORD]) : s.poses.map(poseDansLaGrande);
  const mini = s.qui.map((q, k) => {
    const p = poses[k];
    const b = boiteDe(q, p, rebord ? ASSISE_REBORD : ASSISE);
    if (nuages && meuble) {
      const h = p.h * NUEE.h;
      const l = (h * 800) / 351;
      couvrir(g, meuble, { x: p.x - l / 2, y: p.y - p.h * NUEE.haut, l, h });
    } else if (balade) ombre(g, p.x, b.y + b.h * 0.985, b.h * 0.24);
    else ombre(g, p.x, rebord ? p.y - b.h * 0.05 : p.y + b.h * 0.03, b.h * 0.34);
    // (il parle : il se redresse, sans bouger de sa place ; à son verdict, l'autre s'efface)
    const f = (k ? 0 : (s.force ?? 0) * 0.05) + (s.temps === undefined || balade ? 0 : (1 + Math.sin(s.temps * 1.75 + k * 2)) * 0.005);
    g.globalAlpha = s.gagne != null && s.gagne !== k ? 0.6 : 1;
    if (!s.sansLui || k) g.drawImage(q.img, b.x - (b.l * f) / 4, b.y - b.h * f * ASSISE, b.l * (1 + f / 2), b.h * (1 + f));
    g.globalAlpha = 1;
    return b;
  });

  const bulles = mini.map((b, k) => {
    const tete = { x: poses[k].x, y: b.y };
    const texte = s.textes[k] || "";
    if (rebord) return bulle(g, L, texte, tete, 800, COTES, "#ffe27a", texte.length > 60 ? 66 : 84);

    if (mini.length < 2) return bulle(g, L, texte, tete, 700, COTES, "#ffe27a", 60);
    // (à plusieurs : chaque bulle s'arrête à mi-chemin de la tête d'à côté ; l'un plus haut que l'autre, elle a plus de place)
    if (nuages) return bulle(g, L, texte, tete, 560, COTES, k ? "#ffe27a" : "#fff", 56);
    const autres = poses.filter((_, i) => i !== k && i < mini.length).map((p) => p.x);
    const [g0, d0] = [autres.filter((y) => y < tete.x), autres.filter((y) => y >= tete.x)];
    const place: [number, number] = [g0.length ? (Math.max(...g0) + tete.x) / 2 + 10 : COTES[0], d0.length ? (Math.min(...d0) + tete.x) / 2 - 10 : COTES[1]];
    return bulle(g, L, texte, tete, Math.min(480, Math.max(280, place[1] - place[0])), place, k ? "#ffe27a" : "#fff", 50);
  });

  if (s.gagne != null && mini[s.gagne]) {
    // ⚖️ son tampon, sur les genoux de celui qui a raison
    g.save();
    g.translate(poses[s.gagne].x, poses[s.gagne].y + 40);
    g.rotate(-0.13);
    g.font = `400 72px ${L.bd}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const mot = "Il a raison !";
    const l = g.measureText(mot).width + 52;
    g.fillStyle = "#ffd23f";
    g.strokeStyle = "#1c1026";
    g.lineWidth = 7;
    g.beginPath();
    g.roundRect(-l / 2, -54, l, 108, 24);
    g.fill();
    g.stroke();
    g.fillStyle = "#1c1026";
    g.fillText(mot, 0, 5);
    g.restore();
  }

  if (s.badge === null) {
    g.restore();
    return { mini, bulles };
  }
  g.textBaseline = "middle";
  g.fillStyle = "#fff";
  g.shadowColor = "#000";
  g.shadowBlur = 10;
  g.textAlign = "right";
  g.font = `800 32px ${L.texte}`;
  g.fillText("Fait sur clikme.fr", LARGE - 40, GRANDE - 48);
  g.textAlign = "left";
  g.font = `800 32px ${L.texte}`;
  g.fillText(raccourci(g, s.badge, 640), 40, GRANDE - 48);
  g.restore();
  return { mini, bulles };
}
