/**
 * 🪙 LA BOUTIQUE EN CRÉDITS (`docs/univers/album.md` § 22 ter, le propriétaire, 28 décembre 2026) : un Mini-moi de plus, un mouvement, ceux
 * pour rire, tous ceux qui manquent. Une seule monnaie, sans page de paiement : ses crédits sont déjà là, il touche, il l'a. Le trio du
 * départ reste en euros (`mini-achat-serveur.ts`).
 *
 * Le nom de la dépense dit ce qu'il prend : touché deux fois, ou coupé juste après, il n'est payé qu'une fois (`payerUneFois`).
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { creditsPour, enEurosSeulement, estRoleMini, estRoleRire, mouvementMini, mouvementsFermes, rireFermes, rolesFermes, tousAuPrix, type Carnet, type RoleMini } from "./mini-clikme";
import { ecrireCarnet, lireCarnet } from "./mini-clikme-serveur";
import { payerUneFois } from "./mini-credits-serveur";
import { boursesDe, creditsDe } from "./mini-film-serveur";
import { garderEssai } from "./mini-rire-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
export const PAS_ASSEZ: Refus = { erreur: "Il te manque des crédits.", statut: 402 };

/** 🪙 Payé avec ses crédits ; il se fabrique quand il l'ouvre, comme avant. */
export async function prendreEnCredits(supabase: Supabase, c: Carnet, o: { role: unknown; tous: boolean }): Promise<{ carnet: Carnet } | Refus> {
  if (c.billet?.dort || !Object.keys(c.roles).length) return { erreur: "Ton Mini-moi doit d’abord se réveiller.", statut: 409 };
  const mouvement = mouvementMini(o.role)?.cle;
  const fermes: RoleMini[] = estRoleRire(o.role) ? rireFermes(c) : rolesFermes(c);
  if (mouvement ? !mouvementsFermes(c).includes(mouvement) : !estRoleMini(o.role) || !fermes.includes(o.role)) return { erreur: "Il est déjà à toi.", statut: 409 };
  if (o.tous ? mouvement || !tousAuPrix(fermes) : enEurosSeulement(o.role as RoleMini)) return { erreur: "Choisis-en un.", statut: 400 };
  const role = o.role as RoleMini;
  const roles = mouvement ? [] : o.tous ? [role, ...fermes.filter((r) => r !== role)] : [role];
  const credits = creditsPour(mouvement ?? role, o.tous);
  const quoi = `mini-${mouvement ?? [...roles].sort().join("-")}`;
  // (un achat payé dont il n'est pas revenu compte aussi)
  await creditsDe(supabase, c);
  if (!(await payerUneFois(supabase, boursesDe(c), quoi, credits))) return PAS_ASSEZ;
  const frais = (await lireCarnet(supabase, c.id)) ?? c;
  if (frais.achats?.some((a) => a.commande === quoi)) return { carnet: frais };
  const carnet: Carnet = { ...frais, achats: [...(frais.achats ?? []), { commande: quoi, roles, ...(mouvement ? { mouvement } : {}), centimes: 0, credits, le: new Date().toISOString() }], ...garderEssai(frais, roles) };
  await ecrireCarnet(supabase, carnet);
  return { carnet };
}
