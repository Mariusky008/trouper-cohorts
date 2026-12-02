// 🛰️ Les erreurs du téléphone partent à Sentry (lot S2 : `src/lib/suivi-erreurs.ts`). Sans clé, rien ne se charge.
import { DSN, reglagesSentry } from "@/lib/suivi-erreurs";

if (DSN) {
  void import("@sentry/nextjs").then((Sentry) => Sentry.init(reglagesSentry));
}
