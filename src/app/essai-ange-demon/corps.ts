/**
 * 🧍 LA LECTURE DE LA PERSONNE pour l'essai de l'ange et du démon (`page.tsx`), avec deux petits modèles MediaPipe faits
 * pour le selfie, chargés comme la lecture du visage (`app/univers/visage/lire-visage.ts`) :
 * - le visage (« Face Landmarker », celui de la lecture du visage) : sa boîte, qui donne la taille du personnage et le côté
 *   du cou, et son expression (le sourire, la grimace) à laquelle le personnage réagit ;
 * - la silhouette (« Image Segmenter », le modèle selfie) : 0 à 1 par pixel, qui donne le vrai haut de l'épaule.
 *
 * Le modèle du corps entier (« Pose ») a été essayé d'abord : de près, il invente les épaules, et le personnage sautait de
 * minuscule à énorme. Rien ne part du téléphone ; tout est en part de l'image de la caméra (0 à 1, pas en miroir).
 */
import { MODULE_LECTURE, VERSION_LECTURE } from "@/app/univers/visage/lire-visage";

const FICHIERS = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION_LECTURE}/wasm`;
const MODELE_VISAGE = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const MODELE_SILHOUETTE = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite";

/** La boîte du visage (x, y = le coin haut gauche ; l, h = largeur et hauteur). */
export type Boite = { x: number; y: number; l: number; h: number };
export type Masque = { l: number; h: number; d: Float32Array };
/** (0 à 1 : le sourire ; la grimace = sourcils froncés, nez plissé ou bouche tordue vers le bas) */
export type Expression = { sourire: number; grimace: number };
export type Lecture = { visage: Boite | null; expression: Expression | null; masque: Masque | null };

type MasqueMP = { width: number; height: number; getAsFloat32Array: () => Float32Array; close: () => void };
type Visages = { faceLandmarks?: { x: number; y: number }[][]; faceBlendshapes?: { categories?: { categoryName: string; score: number }[] }[] };
type LecteurVisage = { detectForVideo: (v: HTMLVideoElement, t: number) => Visages; close?: () => void };
type LecteurSilhouette = { segmentForVideo: (v: HTMLVideoElement, t: number) => { confidenceMasks?: MasqueMP[]; close?: () => void }; close?: () => void };
type ModuleCorps = {
  FilesetResolver: { forVisionTasks: (chemin: string) => Promise<unknown> };
  FaceLandmarker: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<LecteurVisage> };
  ImageSegmenter: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<LecteurSilhouette> };
};
const importer = new Function("u", "return import(u)") as (u: string) => Promise<ModuleCorps>;

/** Ouvre les deux lectures (la carte graphique si elle veut bien, sinon le processeur). */
export async function ouvrirCorps(): Promise<{ lire: (v: HTMLVideoElement) => Lecture | null; fermer: () => void }> {
  const m = await importer(MODULE_LECTURE);
  const fichiers = await m.FilesetResolver.forVisionTasks(FICHIERS);
  const base = (modele: string, delegate: "GPU" | "CPU") => ({ modelAssetPath: modele, delegate });
  const ouvrirVisage = (d: "GPU" | "CPU") => m.FaceLandmarker.createFromOptions(fichiers, { baseOptions: base(MODELE_VISAGE, d), runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true });
  const ouvrirSilhouette = (d: "GPU" | "CPU") =>
    m.ImageSegmenter.createFromOptions(fichiers, { baseOptions: base(MODELE_SILHOUETTE, d), runningMode: "VIDEO", outputConfidenceMasks: true, outputCategoryMask: false });
  const visage = await ouvrirVisage("GPU").catch(() => ouvrirVisage("CPU"));
  const silhouette = await ouvrirSilhouette("GPU").catch(() => ouvrirSilhouette("CPU"));
  let dernier = -1;
  return {
    lire: (v) => {
      if (v.readyState < 2 || !v.videoWidth) return null;
      const t = Math.max(dernier + 1, performance.now());
      dernier = t;
      // (la boîte du visage tirée de ses points : les joues 234 et 454, le front 10, le menton 152)
      const lu = visage.detectForVideo(v, t);
      const p = lu.faceLandmarks?.[0];
      let boite: Boite | null = null;
      if (p && p.length > 454) {
        const x0 = Math.min(p[234].x, p[454].x);
        const x1 = Math.max(p[234].x, p[454].x);
        boite = { x: x0, y: p[10].y, l: x1 - x0, h: p[152].y - p[10].y };
      }
      let expression: Expression | null = null;
      const c = lu.faceBlendshapes?.[0]?.categories;
      if (c?.length) {
        const f: Record<string, number> = {};
        for (const x of c) f[x.categoryName] = x.score;
        const moy = (a: string, b: string) => ((f[a] ?? 0) + (f[b] ?? 0)) / 2;
        expression = {
          sourire: moy("mouthSmileLeft", "mouthSmileRight"),
          grimace: Math.max(moy("browDownLeft", "browDownRight"), moy("noseSneerLeft", "noseSneerRight"), moy("mouthFrownLeft", "mouthFrownRight") * 1.4),
        };
      }
      const r = silhouette.segmentForVideo(v, t);
      const mm = r.confidenceMasks?.[0];
      // (le masque est copié puis rendu tout de suite : MediaPipe le réutilise)
      const masque = mm ? { l: mm.width, h: mm.height, d: mm.getAsFloat32Array().slice() } : null;
      r.confidenceMasks?.forEach((x) => x.close());
      return { visage: boite, expression, masque };
    },
    fermer: () => {
      visage.close?.();
      silhouette.close?.();
    },
  };
}
