/**
 * 👀 LA SCÈNE FILMÉE, CÔTÉ SERVEUR (lot L2 ; `scene-filmee.ts`, `docs/univers/ma-video-scene.md`).
 *
 * Trois images JPEG de la vidéo (prises par le téléphone, jamais la vidéo entière) partent au modèle de vision de Google.
 * Rien n'est gardé : ni les images, ni la réponse. Seul un compteur du jour, par personne, borne la dépense.
 *
 * Le modèle : `SCENE_FILMEE_MODEL`, sinon `gemini-3.8-flash` en réflexion basse (essai du 13 décembre 2026 : juste, 7 à 8 s ;
 * `gemini-2.5-flash` est fermé aux nouveaux comptes, `gemini-3.5-flash-lite` se trompe de surface).
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import type { Habitant } from "./habitant";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { ANALYSES_PAR_JOUR, IMAGES_PAR_ANALYSE, consigneScene, lireScene, type SceneFilmee } from "./scene-filmee";

type Supabase = ReturnType<typeof createAdminClient>;

const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const cle = () => s(process.env.GEMINI_API_KEY) || s(process.env.GOOGLE_API_KEY);
const modele = () => s(process.env.SCENE_FILMEE_MODEL) || "gemini-3.8-flash";
const cheminCompteur = (h: string) => `${h}/scene-filmee-jour.json`;
/** Une image : 600 Ko au plus (le téléphone envoie du JPEG d'environ 720 px de haut). */
const OCTETS_MAX = 600_000;

export const sceneFilmeeBranchee = () => Boolean(cle());

/** Les images reçues (data URL JPEG ou WebP), vérifiées : 1 à 3, pas trop lourdes. `null` : refusées. */
export function imagesRecues(v: unknown): { mimeType: string; data: string }[] | null {
  if (!Array.isArray(v) || v.length < 1 || v.length > IMAGES_PAR_ANALYSE) return null;
  const images = v.map((x) => {
    const m = /^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof x === "string" ? x : "");
    return m && (m[2].length * 3) / 4 <= OCTETS_MAX ? { mimeType: m[1], data: m[2] } : null;
  });
  return images.every(Boolean) ? (images as { mimeType: string; data: string }[]) : null;
}

export type ResultatScene = { scene: SceneFilmee } | { erreur: "plus-aujourdhui" | "pas-branchee" | "rate" };

/** Regarder la scène : le compteur du jour, puis le modèle, puis le tri de sa réponse. */
export async function regarderLaScene(supabase: Supabase, moi: Habitant, images: { mimeType: string; data: string }[]): Promise<ResultatScene> {
  if (!sceneFilmeeBranchee()) return { erreur: "pas-branchee" };
  const jour = jourParis();
  const c = await lireJson<{ jour?: string; n?: number }>(supabase, cheminCompteur(moi.id));
  const n = c.jour === jour ? Number(c.n) || 0 : 0;
  if (n >= ANALYSES_PAR_JOUR) return { erreur: "plus-aujourdhui" };
  await ecrireJson(supabase, cheminCompteur(moi.id), { jour, n: n + 1 });

  const base = s(process.env.GEMINI_BASE_URL) || "https://generativelanguage.googleapis.com";
  try {
    const r = await fetch(`${base}/v1beta/models/${modele()}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": cle() },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: consigneScene(moi.prenom) }, ...images.map((inlineData) => ({ inlineData }))] }],
        generationConfig: { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "low" } },
      }),
      signal: AbortSignal.timeout(25_000),
    });
    if (!r.ok) {
      console.warn(`[scene-filmee] ${modele()} ${r.status}`);
      return { erreur: "rate" };
    }
    const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    const texte = (j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
    const scene = lireScene(JSON.parse(texte.replace(/^```json|```$/g, "").trim()));
    return scene ? { scene } : { erreur: "rate" };
  } catch (e) {
    console.warn("[scene-filmee]", e instanceof Error ? e.message : e);
    return { erreur: "rate" };
  }
}
