/**
 * 🟩 LE DÉTOURAGE DU FOND VERT, DANS LE TÉLÉPHONE (11 décembre 2026 ; l'essai validé par le propriétaire :
 * https://claude.ai/artifact/GyhYNFqmfBwSQ9B8Y8YxVh).
 *
 * Les rushes sont tournés sur un vert uni (`rushes-serveur.ts`, `fond.json`). Chaque image de la vidéo est dessinée dans
 * un canevas, puis chaque point perd son vert : sa « verdeur » (le vert qui dépasse le plus fort du rouge et du bleu)
 * décide de sa transparence — franche au-delà de `PLEIN`, opaque en deçà de `DEBUT`, en fondu entre les deux (les
 * cheveux) —, et le reflet vert qui resterait sur la figurine est ramené au niveau du rouge et du bleu. Rien n'est calculé
 * sur le serveur.
 */
export const VERT = { DEBUT: 25, PLEIN: 70, REFLET: 8 } as const;

/** Retire le vert d'une image (RGBA, modifiée sur place). */
export function detourer(p: Uint8ClampedArray): void {
  const { DEBUT, PLEIN, REFLET } = VERT;
  const pente = 255 / (PLEIN - DEBUT);
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i];
    const g = p[i + 1];
    const b = p[i + 2];
    const m = r > b ? r : b;
    const v = g - m;
    if (v >= PLEIN) {
      p[i + 3] = 0;
      continue;
    }
    if (v > DEBUT) p[i + 3] = Math.min(p[i + 3], 255 - (v - DEBUT) * pente);
    if (g > m + REFLET) p[i + 1] = m + REFLET;
  }
}
