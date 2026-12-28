/**
 * 🔍 LE FILM EN QUALITÉ NORMALE (`docs/univers/album.md` § 21 ter ; le propriétaire, 28 décembre 2026) : il se tourne en 360p chez
 * Google, puis Topaz (fal.ai) le double en 720p en une vingtaine de secondes : ≈ 0,35 $ les 8 secondes au lieu de 0,63 $. L'agrandissement
 * ne fait jamais perdre un film : s'il rate, ou s'il traîne, le film part tel qu'il a été tourné.
 *
 * `FAL_KEY` (Vercel) l'allume ; sans elle, ou avec `MINI_FILM_PETIT=0`, le film normal se tourne aussi en 720p, et nous coûte plus cher.
 */
import { estUneVideo } from "./pieces-vivantes-serveur";
import { appelFal, cleFal, estChezFal, queueFal } from "./rushes-serveur";

const MODELE = "fal-ai/topaz/upscale/video";
const ATTENTE_MAX = 4 * 60_000;
export type Agrandissement = { statut: string; reponse: string; le: string };

export const filmPetit = () => Boolean(cleFal()) && process.env.MINI_FILM_PETIT !== "0";

/** Il part chez fal.ai ; `null` : ça n'a pas marché, on garde le petit. */
export async function agrandir(video: Buffer): Promise<Agrandissement | null> {
  // (leurs visages sont dedans : fal.ai efface tout au bout d'une heure)
  const j = await appelFal(`${queueFal()}/${MODELE}`, { video_url: `data:video/mp4;base64,${video.toString("base64")}`, model: "Proteus", upscale_factor: 2, H264_output: true }, { "x-fal-object-lifecycle-preference": JSON.stringify({ expiration_duration_seconds: 3600 }) });
  const { status_url: statut, response_url: reponse } = j as { status_url?: string; response_url?: string };
  if (statut && reponse && estChezFal(statut) && estChezFal(reponse)) return { statut, reponse, le: new Date().toISOString() };
  console.warn("[mini] film pas agrandi", "erreur" in j ? j.erreur : "aucune commande rendue");
  return null;
}
/** `attend` : pas encore ; une vidéo : la grande ; `null` : on garde le petit. */
export async function suivreAgrandissement(a: Agrandissement): Promise<Buffer | "attend" | null> {
  const encore = Date.now() - Date.parse(a.le) < ATTENTE_MAX;
  const st = await appelFal(a.statut);
  // (une coupure passagère n'est pas un échec)
  if ("erreur" in st || st.status === "IN_QUEUE" || st.status === "IN_PROGRESS") return encore ? "attend" : null;
  const r = (await appelFal(a.reponse)) as { erreur?: string; video?: { url?: string } };
  const url = String(r.video?.url ?? "");
  const octets = estChezFal(url)
    ? await fetch(url, { signal: AbortSignal.timeout(60_000) })
        .then(async (x) => (x.ok ? Buffer.from(await x.arrayBuffer()) : null))
        .catch(() => null)
    : null;
  if (estUneVideo(octets)) return octets;
  console.warn("[mini] film pas agrandi", r.erreur ?? "vidéo illisible");
  return null;
}
