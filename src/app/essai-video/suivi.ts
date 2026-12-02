/**
 * 🎥 L'ESSAI « MA FIGURINE À L'ÉCRAN » — LE SUIVI DU VISAGE (2 décembre 2026 ; une page d'essai, liée de nulle part).
 *
 * La même lecture du visage que le miroir (`app/univers/visage/lire-visage.ts` : MediaPipe « Face Landmarker », chargée
 * depuis son dépôt public), mais lue à CHAQUE image (le miroir se contente d'une image sur quatre), avec tout ce qu'elle
 * sait : les 52 formes du visage (la bouche, les sourcils, les clins d'œil), la tête qui penche, se tourne et hoche, et où
 * elle est dans l'image. Rien ne part du téléphone : on ne garde que des nombres.
 */
import { MODULE_LECTURE, VERSION_LECTURE } from "@/app/univers/visage/lire-visage";

const FICHIERS = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION_LECTURE}/wasm`;
const MODELE = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

/**
 * Une lecture : les formes du visage (0 à 1) ; la tête — `roulis` (penchée, radians), `lacet` (tournée : le nez par
 * rapport au milieu des yeux, en écarts d'yeux), `tangage` (hochée : la hauteur du nez sous les yeux, en écarts d'yeux) ;
 * où est le visage dans l'image (0 à 1, l'image de la caméra, pas en miroir) et sa largeur.
 */
export type Lecture = { formes: Record<string, number>; roulis: number; lacet: number; tangage: number; x: number; y: number; taille: number };
type Point = { x: number; y: number };
type Resultat = { faceBlendshapes?: { categories?: { categoryName: string; score: number }[] }[]; faceLandmarks?: Point[][] };
type Lecteur = { detectForVideo: (v: HTMLVideoElement, t: number) => Resultat; close?: () => void };
type ModuleLecture = {
  FilesetResolver: { forVisionTasks: (chemin: string) => Promise<unknown> };
  FaceLandmarker: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<Lecteur> };
};
const importer = new Function("u", "return import(u)") as (u: string) => Promise<ModuleLecture>;

export type Suivi = { lire: (v: HTMLVideoElement) => Lecture | null; fermer: () => void; moteur: "GPU" | "CPU"; chargement: number };

export async function ouvrirSuivi(): Promise<Suivi> {
  const debut = performance.now();
  const m = await importer(MODULE_LECTURE);
  const fichiers = await m.FilesetResolver.forVisionTasks(FICHIERS);
  const options = (delegate: "GPU" | "CPU") => ({ baseOptions: { modelAssetPath: MODELE, delegate }, outputFaceBlendshapes: true, runningMode: "VIDEO", numFaces: 1 });
  let moteur: "GPU" | "CPU" = "GPU";
  const lecteur = await m.FaceLandmarker.createFromOptions(fichiers, options("GPU")).catch(() => {
    moteur = "CPU";
    return m.FaceLandmarker.createFromOptions(fichiers, options("CPU"));
  });
  let dernier = -1;
  return {
    moteur,
    chargement: performance.now() - debut,
    lire: (v) => {
      if (v.readyState < 2) return null;
      const t = Math.max(dernier + 1, performance.now());
      dernier = t;
      const r = lecteur.detectForVideo(v, t);
      const cats = r.faceBlendshapes?.[0]?.categories;
      const p = r.faceLandmarks?.[0];
      if (!cats?.length || !p || p.length < 264) return null;
      const formes: Record<string, number> = {};
      for (const c of cats) formes[c.categoryName] = c.score;
      // (les mêmes repères que le miroir : 33 et 263 les coins des yeux, 1 le bout du nez)
      const [g, d, nez] = [p[33], p[263], p[1]];
      const ecart = Math.hypot(d.x - g.x, d.y - g.y) || 1;
      const mx = (g.x + d.x) / 2;
      const my = (g.y + d.y) / 2;
      let minX = 1;
      let maxX = 0;
      let sx = 0;
      let sy = 0;
      for (const q of p) {
        if (q.x < minX) minX = q.x;
        if (q.x > maxX) maxX = q.x;
        sx += q.x;
        sy += q.y;
      }
      return {
        formes,
        roulis: Math.atan2(d.y - g.y, d.x - g.x),
        lacet: (nez.x - mx) / ecart,
        tangage: (nez.y - my) / ecart,
        x: sx / p.length,
        y: sy / p.length,
        taille: maxX - minX,
      };
    },
    fermer: () => lecteur.close?.(),
  };
}
