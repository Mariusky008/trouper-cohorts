// 🛰️ Les erreurs du serveur partent à Sentry (lot S2 : `src/lib/suivi-erreurs.ts`). Sans clé, rien ne se charge.
import type { Instrumentation } from "next";

export async function register() {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  const [Sentry, { reglagesSentry }] = await Promise.all([import("@sentry/nextjs"), import("@/lib/suivi-erreurs")]);
  Sentry.init(reglagesSentry);
}

/** (une erreur d'une page ou d'une route : Next la donne ici, Sentry la reçoit) */
export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  const Sentry = await import("@sentry/nextjs");
  Sentry.captureRequestError(...args);
};
