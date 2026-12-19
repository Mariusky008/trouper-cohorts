/**
 * ⚡ LE DÉPART DU FIL DES VIDÉOS, sans le fil lui-même (audit du 18 décembre 2026, la performance).
 *
 * Le fil des vidéos (`fil-videos.tsx`) pèse lourd et n'est téléchargé qu'à l'ouverture de Découvrir
 * (`fil-videos-paresseux.tsx`). Ce qui doit partir AVANT, dès le premier affichage de l'appli, vit ici : le choix du
 * fil sur ce téléphone, et la première réponse du fil, demandée tout de suite (lot FV5 : « un écran vide pendant 7 ou 8
 * secondes »), que le fil prend en arrivant.
 */

/**
 * Le fil des vidéos est celui de tout le monde depuis le lot FV4 (29 novembre 2026). Roue de secours : `?fil=pieces`
 * remet le fil « de pièce en pièce » sur ce téléphone, `?fil=videos` remet le nouveau. Rien n'est gardé ailleurs que sur
 * ce téléphone.
 */
export const CLE_FIL_VIDEOS = "clikme-fil-videos";
export function filVideosChoisi(): boolean {
  try {
    const f = new URL(window.location.href).searchParams.get("fil");
    if (f === "pieces") window.localStorage.setItem(CLE_FIL_VIDEOS, "pieces");
    if (f === "videos") window.localStorage.removeItem(CLE_FIL_VIDEOS);
    return window.localStorage.getItem(CLE_FIL_VIDEOS) !== "pieces";
  } catch {
    return true;
  }
}

export const ROUTE_FIL_VIDEOS = "/api/direct/fil-videos";

export type Lu = { ok: boolean; j: Record<string, unknown> };
/** (la réponse, lue tout de suite : même si l'onglet ne la prend jamais, rien ne reste en suspens) */
export const lire = (url: string): Promise<Lu> =>
  fetch(url, { cache: "no-store" })
    .then(async (r) => ({ ok: r.ok, j: ((await r.json().catch(() => ({}))) ?? {}) as Record<string, unknown> }))
    .catch(() => ({ ok: false, j: { panne: true } }));

let premierFil: Promise<Lu> | null = null;
let premierAutour: Promise<Lu> | null = null;
let precharge = false;
/** Le fil part dès le premier affichage de l'appli, avant que l'onglet ne se monte : sa réponse l'attend. */
export function prechargerFilVideos(): void {
  if (typeof window === "undefined" || precharge) return;
  precharge = true;
  premierFil = lire(ROUTE_FIL_VIDEOS);
  premierAutour = lire(`${ROUTE_FIL_VIDEOS}?autour=1`);
}
/** La réponse préchargée du fil, prise une seule fois (la suivante repart). */
export function prendrePremierFil(): Promise<Lu> | null {
  const p = premierFil;
  premierFil = null;
  return p;
}
/** La réponse préchargée de « autour du fil », prise une seule fois. */
export function prendrePremierAutour(): Promise<Lu> | null {
  const p = premierAutour;
  premierAutour = null;
  return p;
}
