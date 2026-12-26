/**
 * 🎁 CLIKME PRO — LES CODES GRATUITS (le propriétaire, 26 décembre 2026, `docs/univers/clikme-pro.md` § 12.14) : il offre à un
 * pro ce que le pro achète d'habitude, dans `/admin/humain/codes`. Un code sert une seule fois. Un mois offert ne crée rien
 * chez Stripe : pas de carte, donc aucun prélèvement à la fin.
 */
import { COUTS, PACK_CREDITS, PLAFOND_DOLLARS, PRIX_ABONNEMENT_HT_CENTIMES, PRIX_PACK_CREDITS_CENTIMES, PRIX_PERSONNAGE_CENTIMES, enEuros, etatAbonnement, type Serie } from "./serie-pro";
import { COUT_AVIS, MINI_MOI_PAR_PACK, PRIX_OPTION_AVIS_CENTIMES } from "./serie-pro-avis";
import { COUT_SPECTACLE } from "./serie-pro-semaine";

export type OffrePro = "mois" | "avis" | "spectacle" | "personnage";
type Fiche = {
  nom: string;
  quoi: string;
  prix: string;
  /** Ce que le code coûte au propriétaire chez les moteurs d'IA, au plus, en dollars. */
  cout: number;
  /** Dans le message au pro : « Je t'offre… ». */
  offert: string;
};
const ht = (centimes: number) => `${enEuros(centimes)} HT`;
export const OFFRES_PRO: Record<OffrePro, Fiche> = {
  mois: { nom: "Un mois d’abonnement", quoi: "Rien n’est prélevé à la fin", prix: ht(PRIX_ABONNEMENT_HT_CENTIMES), cout: PLAFOND_DOLLARS, offert: "un mois de ClikMe Pro" },
  avis: { nom: "Un pack avis", quoi: `${MINI_MOI_PAR_PACK} clients avec leur Mini-moi`, prix: ht(PRIX_OPTION_AVIS_CENTIMES), cout: MINI_MOI_PAR_PACK * (COUT_AVIS.image + COUT_AVIS.rush + COUT_AVIS.texte + 2 * COUT_AVIS.voix), offert: `un pack avis de ${MINI_MOI_PAR_PACK} clients avec leur Mini-moi` },
  spectacle: { nom: `${PACK_CREDITS} crédits`, quoi: "Un crédit, un spectacle refait", prix: ht(PRIX_PACK_CREDITS_CENTIMES), cout: PACK_CREDITS * (COUT_SPECTACLE.image + COUT_SPECTACLE.video), offert: `${PACK_CREDITS} crédits pour refaire ton spectacle` },
  personnage: { nom: "Un personnage de plus", quoi: "À vie dans sa série", prix: ht(PRIX_PERSONNAGE_CENTIMES), cout: COUTS.image + 2 * COUTS.rush, offert: "un personnage de plus dans ta série" },
};
export const estOffrePro = (v: unknown): v is OffrePro => typeof v === "string" && Object.hasOwn(OFFRES_PRO, v);

/** Un mois plus tard, le même jour (le 31 janvier donne le dernier jour de février). */
export function unMoisApres(ms: number): string {
  const d = new Date(ms);
  const jour = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + 1);
  if (d.getUTCDate() !== jour) d.setUTCDate(0);
  return d.toISOString();
}

/** 📅 Le mois offert commence quand finit ce qu'il a déjà : l'essai, un autre mois offert, un abonnement résilié. */
export function avecUnMoisOffert(serie: Serie, maintenant = new Date()): Serie {
  const a = serie.abonnement;
  const { finEssai } = etatAbonnement(serie, maintenant);
  const fins = [finEssai, a?.offertJusqua, a?.finPrevue ? a.jusqua : null].map((x) => Date.parse(x ?? "")).filter(Number.isFinite);
  return { ...serie, abonnement: { ...a, offertJusqua: unMoisApres(Math.max(maintenant.getTime(), ...fins)) } };
}
