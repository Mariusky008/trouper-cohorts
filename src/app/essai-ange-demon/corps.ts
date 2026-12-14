/**
 * 🧍 LA LECTURE DE LA PERSONNE pour l'essai de l'ange et du démon (`page.tsx`), avec deux petits modèles MediaPipe faits
 * pour le selfie, chargés comme la lecture du visage (`app/univers/visage/lire-visage.ts`) :
 * - le visage (« Face Detector », le modèle de près) : sa boîte, qui donne la taille du personnage et le côté du cou ;
 * - la silhouette (« Image Segmenter », le modèle selfie) : 0 à 1 par pixel, qui donne le vrai haut de l'épaule.
 *
 * Le modèle du corps entier (« Pose ») a été essayé d'abord : de près, il invente les épaules, et le personnage sautait de
 * minuscule à énorme. Rien ne part du téléphone ; tout est en part de l'image de la caméra (0 à 1, pas en miroir).
 */
import { MODULE_LECTURE, VERSION_LECTURE } from "@/app/univers/visage/lire-visage";

const FICHIERS = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION_LECTURE}/wasm`;
const MODELE_VISAGE = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
const MODELE_SILHOUETTE = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite";

/** La boîte du visage (x, y = le coin haut gauche ; l, h = largeur et hauteur). */
export type Boite = { x: number; y: number; l: number; h: number };
export type Masque = { l: number; h: number; d: Float32Array };
export type Lecture = { visage: Boite | null; masque: Masque | null };

type MasqueMP = { width: number; height: number; getAsFloat32Array: () => Float32Array; close: () => void };
type Visages = { detections?: { keypoints?: { x: number; y: number }[] }[] };
type LecteurVisage = { detectForVideo: (v: HTMLVideoElement, t: number) => Visages; close?: () => void };
type LecteurSilhouette = { segmentForVideo: (v: HTMLVideoElement, t: number) => { confidenceMasks?: MasqueMP[]; close?: () => void }; close?: () => void };
type ModuleCorps = {
  FilesetResolver: { forVisionTasks: (chemin: string) => Promise<unknown> };
  FaceDetector: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<LecteurVisage> };
  ImageSegmenter: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<LecteurSilhouette> };
};
const importer = new Function("u", "return import(u)") as (u: string) => Promise<ModuleCorps>;

/** Ouvre les deux lectures (la carte graphique si elle veut bien, sinon le processeur). */
export async function ouvrirCorps(): Promise<{ lire: (v: HTMLVideoElement) => Lecture | null; fermer: () => void }> {
  const m = await importer(MODULE_LECTURE);
  const fichiers = await m.FilesetResolver.forVisionTasks(FICHIERS);
  const base = (modele: string, delegate: "GPU" | "CPU") => ({ modelAssetPath: modele, delegate });
  const ouvrirVisage = (d: "GPU" | "CPU") => m.FaceDetector.createFromOptions(fichiers, { baseOptions: base(MODELE_VISAGE, d), runningMode: "VIDEO", minDetectionConfidence: 0.5 });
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
      // (les six points du visage, en part de l'image : les yeux, le nez, la bouche, les oreilles ; la boîte en pixels
      // rendue par le modèle s'est montrée décalée, les points non)
      const k = visage.detectForVideo(v, t).detections?.[0]?.keypoints;
      let boite: Boite | null = null;
      if (k && k.length >= 6) {
        const ar = v.videoWidth / v.videoHeight;
        const yeux = Math.hypot((k[0].x - k[1].x) * ar, k[0].y - k[1].y);
        const oreilles = Math.hypot((k[4].x - k[5].x) * ar, k[4].y - k[5].y);
        const l = Math.max(yeux * 2.3, oreilles * 1.1) / ar;
        const h = l * ar * 1.35;
        boite = { x: k[2].x - l / 2, y: k[2].y - h * 0.55, l, h };
      }
      const r = silhouette.segmentForVideo(v, t);
      const mm = r.confidenceMasks?.[0];
      // (le masque est copié puis rendu tout de suite : MediaPipe le réutilise)
      const masque = mm ? { l: mm.width, h: mm.height, d: mm.getAsFloat32Array().slice() } : null;
      r.confidenceMasks?.forEach((x) => x.close());
      return { visage: boite, masque };
    },
    fermer: () => {
      visage.close?.();
      silhouette.close?.();
    },
  };
}
