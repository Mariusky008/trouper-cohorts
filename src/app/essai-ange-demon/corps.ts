/**
 * 🧍 LA LECTURE DU CORPS pour l'essai de l'ange et du démon (`page.tsx`) : MediaPipe « Pose Landmarker » (le modèle léger),
 * chargé comme la lecture du visage (`app/univers/visage/lire-visage.ts`). Rien ne part du téléphone : on ne garde que des
 * points (0 à 1, dans l'image de la caméra, pas en miroir).
 *
 * Les points utiles : 0 le nez, 11 l'épaule gauche, 12 l'épaule droite (de la personne), 15 et 16 les poignets, 19 et 20
 * les index.
 */
import { MODULE_LECTURE, VERSION_LECTURE } from "@/app/univers/visage/lire-visage";

const FICHIERS = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION_LECTURE}/wasm`;
const MODELE = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

export type Point = { x: number; y: number; v: number };
type Resultat = { landmarks?: { x: number; y: number; visibility?: number }[][] };
type Lecteur = { detectForVideo: (v: HTMLVideoElement, t: number) => Resultat; close?: () => void };
type ModuleCorps = {
  FilesetResolver: { forVisionTasks: (chemin: string) => Promise<unknown> };
  PoseLandmarker: { createFromOptions: (f: unknown, o: Record<string, unknown>) => Promise<Lecteur> };
};
const importer = new Function("u", "return import(u)") as (u: string) => Promise<ModuleCorps>;

/** Ouvre la lecture du corps (la carte graphique si elle veut bien, sinon le processeur). */
export async function ouvrirCorps(): Promise<{ lire: (v: HTMLVideoElement) => Point[] | null; fermer: () => void }> {
  const m = await importer(MODULE_LECTURE);
  const fichiers = await m.FilesetResolver.forVisionTasks(FICHIERS);
  const options = (delegate: "GPU" | "CPU") => ({ baseOptions: { modelAssetPath: MODELE, delegate }, runningMode: "VIDEO", numPoses: 1 });
  const lecteur = await m.PoseLandmarker.createFromOptions(fichiers, options("GPU")).catch(() => m.PoseLandmarker.createFromOptions(fichiers, options("CPU")));
  let dernier = -1;
  return {
    lire: (v) => {
      if (v.readyState < 2) return null;
      const t = Math.max(dernier + 1, performance.now());
      dernier = t;
      const p = lecteur.detectForVideo(v, t).landmarks?.[0];
      return p && p.length > 20 ? p.map((q) => ({ x: q.x, y: q.y, v: q.visibility ?? 1 })) : null;
    },
    fermer: () => lecteur.close?.(),
  };
}
