/** 🎁 CLIKME PRO — UN CODE GRATUIT SERT (`serie-pro-codes.ts`) : les mêmes codes que ceux des particuliers (`mini-codes-serveur.ts`). */
import type { createAdminClient } from "@/lib/supabase/admin";
import { codeBon, prendre, rendre } from "./mini-codes-serveur";
import { PACK_CREDITS, abonnementAllume, enPause, etatAbonnement, type Serie } from "./serie-pro";
import { ajouterPack } from "./serie-pro-avis-serveur";
import { avecUnMoisOffert, type OffrePro } from "./serie-pro-codes";
import { ecrireSerie } from "./serie-pro-serveur";

type Supabase = ReturnType<typeof createAdminClient>;

/** Ce qui empêche ce code de servir tout de suite (il lui reste), ou `""`. */
function refus(serie: Serie, offre: OffrePro): string {
  if (offre !== "mois") return enPause(serie) ? "Ta série est en pause. Garde ce code : il marchera dès qu’elle repart." : "";
  if (!abonnementAllume()) return "L’abonnement n’est pas encore ouvert. Garde ce code pour plus tard.";
  if (!serie.lancee) return "Entre d’abord dans ta série : ta première semaine est déjà offerte. Garde ce code pour après.";
  // (Stripe le prélève chaque mois : un mois offert par-dessus ne lui épargnerait rien)
  if (etatAbonnement(serie).etat === "abonne" && !serie.abonnement?.finPrevue) return "Tu es déjà abonné. Garde ce code : il marchera si tu arrêtes ton abonnement.";
  return "";
}

function appliquer(serie: Serie, offre: OffrePro, commande: string): Serie {
  if (offre === "mois") return avecUnMoisOffert(serie);
  if (offre === "avis") return ajouterPack(serie, commande);
  if (offre === "spectacle") return { ...serie, credits: (serie.credits ?? 0) + PACK_CREDITS, commandesCredits: [...(serie.commandesCredits ?? []), commande].slice(-50) };
  return { ...serie, offerts: (serie.offerts ?? 0) + 1 };
}

export async function utiliserCodePro(supabase: Supabase, siteId: string, serie: Serie, v: unknown): Promise<{ serie: Serie; offre: OffrePro } | { erreur: string; statut: number }> {
  const bon = await codeBon(supabase, v, `pro-${siteId}`, "pro");
  if ("erreur" in bon) return bon;
  if (!bon.pro) return { erreur: "Ce code ne marche pas.", statut: 404 };
  const non = refus(serie, bon.pro);
  if (non) return { erreur: non, statut: 409 };
  if (!(await prendre(supabase, bon.code, { le: new Date().toISOString(), carnet: siteId, prenom: serie.commerce.nom, ville: serie.commerce.metier, quoi: bon.pro }))) return { erreur: "Ce code a déjà servi.", statut: 404 };
  const suivant = appliquer(serie, bon.pro, `code-${bon.code}`);
  try {
    await ecrireSerie(supabase, siteId, suivant);
  } catch (e) {
    // (rien n'est noté chez lui : le code lui reste)
    await rendre(supabase, bon.code);
    throw e;
  }
  return { serie: suivant, offre: bon.pro };
}
