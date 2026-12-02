/**
 * 🛰️ VOIR LES ERREURS (phase 0, lot S2 — `docs/univers/suite.md`, 4.1). À trois sur l'appli, beaucoup de pannes se
 * perdaient en silence. Sentry (offre gratuite) les reçoit, du téléphone comme du serveur.
 *
 * - La clé : `NEXT_PUBLIC_SENTRY_DSN`, créée par le propriétaire et rangée dans Vercel (jamais dans le dépôt). Sans elle,
 *   rien ne part : l'appli marche comme avant (les essais, la machine de chacun).
 * - Seulement les erreurs : ni le suivi des performances, ni l'enregistrement des écrans (le quota gratuit, et la vie
 *   privée des 15-17 ans) ; jamais l'adresse IP, les cookies ni le corps des demandes (`sendDefaultPii: false`).
 */
export const DSN = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() || "";

export const reglagesSentry = {
  dsn: DSN,
  enabled: DSN !== "",
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.VERCEL_ENV || process.env.NODE_ENV,
  release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || undefined,
  sendDefaultPii: false,
  tracesSampleRate: 0,
  // (le bruit des navigateurs et des extensions, qui n'est pas une panne de ClikMe)
  ignoreErrors: ["ResizeObserver loop limit exceeded", "ResizeObserver loop completed with undelivered notifications", "AbortError", "The operation was aborted"],
};
