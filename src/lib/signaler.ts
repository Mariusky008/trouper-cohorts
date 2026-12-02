/**
 * 🚨 SIGNALER UNE PANNE AU LIEU DE L'AVALER (phase 0, lot S3 — `docs/univers/suite.md`, 4.1). Beaucoup de chemins
 * finissaient en `.catch(() => null)` : la réaction qui ne s'enregistre pas, la sélection du jour illisible, l'e-mail qui
 * ne part pas… et personne ne le savait. Sur les chemins qui comptent, on garde la même valeur de secours (l'appli
 * continue comme avant), mais la panne est écrite dans le journal et part à Sentry (lot S2 : `suivi-erreurs.ts`).
 *
 * - Sans `NEXT_PUBLIC_SENTRY_DSN` (les essais, la machine de chacun), seulement le journal.
 * - Pas d'avalanche : un même lieu n'est envoyé qu'une fois par minute (une panne du stockage toucherait des centaines
 *   de lectures à la fois, et le quota gratuit de Sentry est de 5 000 erreurs par mois).
 * - Jamais de donnée personnelle dans `lieu` : un nom de chemin du code, pas une adresse ni un prénom.
 */

const dernierEnvoi = new Map<string, number>();
const UNE_MINUTE = 60_000;

export function signaler(lieu: string, e: unknown): void {
  const x = (e ?? {}) as { name?: unknown; message?: unknown; status?: unknown; statusCode?: unknown };
  const code = String(x.statusCode ?? x.status ?? "");
  console.error(`[panne] ${lieu} :`, String(x.name ?? ""), code, String(x.message ?? e));
  if (!process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  const maintenant = Date.now();
  if (maintenant - (dernierEnvoi.get(lieu) ?? 0) < UNE_MINUTE) return;
  dernierEnvoi.set(lieu, maintenant);
  const erreur = e instanceof Error ? e : new Error(String(x.message ?? e));
  void import("@sentry/nextjs")
    .then((Sentry) => Sentry.captureException(erreur, { tags: { lieu, ...(code ? { code } : {}) } }))
    .catch(() => undefined);
}

/** Pour un `.catch` : signale la panne, puis rend la valeur de secours (`.catch(enSilence("fil · sélection", null))`). */
export function enSilence<T>(lieu: string, secours: T): (e: unknown) => T {
  return (e) => {
    signaler(lieu, e);
    return secours;
  };
}

/** Une lecture du Storage qui échoue parce que le fichier n'existe pas (normal) — et non parce que le Storage est en panne. */
export function estAbsent(e: unknown): boolean {
  const x = (e ?? {}) as { message?: unknown; status?: unknown; statusCode?: unknown };
  const code = String(x.statusCode ?? "");
  return code === "404" || x.status === 404 || /not.?found|introuvable|does not exist/i.test(String(x.message ?? ""));
}
