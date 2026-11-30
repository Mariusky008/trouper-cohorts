// 🐢 LA LENTEUR, ÉCRITE DANS LE JOURNAL DU SERVEUR (30 novembre 2026, le soir, le propriétaire : « les trois rubriques de
// Mes groupes mettent 30 à 50 secondes à apparaître ») — sur le faux Supabase, tout répond en quelques millisecondes : la
// lenteur ne se voit qu'en production. Une route lente écrit, dans le journal de Vercel, combien chacune de ses parties a
// pris (rien quand tout va vite).

/** Le seuil au-delà duquel une route est lente (en millisecondes). */
export const LENTEUR_MS = 2500;

/**
 * Chaque partie, chronométrée : `parts.x(promesse)` rend la même promesse et note son temps ; `fin()` écrit le tout dans
 * le journal si la route a dépassé `LENTEUR_MS`.
 */
export function chrono(route: string) {
  const debut = Date.now();
  const temps: Record<string, number> = {};
  return {
    part<T>(nom: string, p: Promise<T>): Promise<T> {
      const t0 = Date.now();
      return p.finally(() => {
        temps[nom] = Date.now() - t0;
      });
    },
    fin(): void {
      const total = Date.now() - debut;
      if (total > LENTEUR_MS) console.warn(`[lenteur] ${route} ${total} ms`, temps);
    },
  };
}
