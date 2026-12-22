/**
 * 💳 CLIKME PRO — UN PERSONNAGE DE PLUS (lot P6, `docs/univers/clikme-pro.md` § 11.5 et § 12.5) : 9,90 € payés une fois,
 * par Stripe Checkout, comme la boutique (`boutique-serveur.ts`) : pas de webhook. La commande attend sous
 * `serie-pro/_commandes/<id>.json` (le commerce, le rôle, le prénom) ; au retour du paiement, on demande à Stripe que la
 * session soit bien payée, pour cette commande, puis le personnage entre dans la troupe. Le noter deux fois ne change rien.
 *
 * Le retour se fait sur `/serie-pro/paye` : l'adresse privée du pro (son jeton) ne part jamais chez Stripe.
 */
import { randomBytes } from "node:crypto";
import type Stripe from "stripe";
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans } from "./ma-figurine-serveur";
import { PACK_CREDITS, PRIX_PACK_CREDITS_CENTIMES, ROLES_AJOUTABLES, MODELES, PRIX_PERSONNAGE_CENTIMES, comprisRestants, nouveauPersonnage, texteCourt, type Role, type Serie } from "./serie-pro";
import { ecrireSerie, lireSerie, nouvelId } from "./serie-pro-serveur";
import { JOURS_OPTION_AVIS, MINI_MOI_AVIS_PAR_MOIS, PRIX_OPTION_AVIS_CENTIMES } from "./serie-pro-avis";
import { prolongerOption } from "./serie-pro-avis-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const COMMANDES = "serie-pro/_commandes";
export const ID_COMMANDE = /^[a-z0-9]{16}$/;

/** 🛒 Le paiement est branché (une clé Stripe). */
export const venteProOuverte = () => Boolean(s(process.env.STRIPE_SECRET_KEY));

/** Le client Stripe (`CLIKME_PRO_STRIPE_BASE` : un faux Stripe, pour les essais seulement). */
async function leStripe(): Promise<Stripe> {
  const { default: S } = await import("stripe");
  const base = s(process.env.CLIKME_PRO_STRIPE_BASE);
  const u = base ? new URL(base) : null;
  return new S(s(process.env.STRIPE_SECRET_KEY), u ? { host: u.hostname, port: Number(u.port) || (u.protocol === "http:" ? 80 : 443), protocol: u.protocol === "http:" ? "http" : "https" } : {});
}

/** 💳 La page de paiement d'un personnage de plus (seulement quand les 5 compris sont pris). */
export async function acheterPersonnage(
  supabase: Supabase,
  siteId: string,
  serie: Serie,
  o: { role: unknown; nom: unknown; metier: unknown; reel: unknown; origine: string },
): Promise<{ url: string; commande: string } | { erreur: string; statut: number }> {
  if (!venteProOuverte()) return { erreur: "Le paiement n’est pas encore branché.", statut: 503 };
  if (comprisRestants(serie) > 0) return { erreur: "Il te reste des personnages compris : ajoute-le sans payer.", statut: 400 };
  const role = ROLES_AJOUTABLES.includes(o.role as Role) ? (o.role as Role) : null;
  const nom = texteCourt(o.nom);
  if (!role || !nom) return { erreur: "Son rôle et son prénom.", statut: 400 };
  const commande = randomBytes(12).toString("hex").slice(0, 16);
  const metier = texteCourt(o.metier) || MODELES[role].libelle;
  await depotDans(supabase, COMMANDES).ecrire(`${commande}.json`, Buffer.from(JSON.stringify({ site: siteId, role, nom, metier, reel: o.reel !== false, le: new Date().toISOString() })), "application/json");
  try {
    const stripe = await leStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: PRIX_PERSONNAGE_CENTIMES,
            product_data: { name: `Un personnage de plus dans ta série : ${nom}`, description: `${serie.commerce.nom} · payé une fois` },
          },
        },
      ],
      success_url: `${o.origine}/serie-pro/paye?commande=${commande}&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${o.origine}/serie-pro/paye?commande=${commande}&annule=1`,
      metadata: { quoi: "serie-pro-personnage", commande, site: siteId },
    });
    return session.url ? { url: session.url, commande } : { erreur: "Stripe n’a pas rendu de page de paiement.", statut: 502 };
  } catch {
    return { erreur: "Le paiement ne répond pas : réessaie dans un instant.", statut: 502 };
  }
}

/** 🎟️ La page de paiement de 5 crédits (4,90 €) : chacun refait un spectacle quand les Refaire gratuits du mois sont pris. */
export async function acheterCredits(supabase: Supabase, siteId: string, serie: Serie, o: { origine: string }): Promise<{ url: string; commande: string } | { erreur: string; statut: number }> {
  if (!venteProOuverte()) return { erreur: "Le paiement n’est pas encore branché.", statut: 503 };
  const commande = randomBytes(12).toString("hex").slice(0, 16);
  await depotDans(supabase, COMMANDES).ecrire(`${commande}.json`, Buffer.from(JSON.stringify({ site: siteId, quoi: "credits", n: PACK_CREDITS, le: new Date().toISOString() })), "application/json");
  try {
    const stripe = await leStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: PRIX_PACK_CREDITS_CENTIMES,
            product_data: { name: `${PACK_CREDITS} crédits pour refaire ton spectacle`, description: `${serie.commerce.nom} · un crédit = un spectacle refait` },
          },
        },
      ],
      success_url: `${o.origine}/serie-pro/paye?commande=${commande}&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${o.origine}/serie-pro/paye?commande=${commande}&annule=1`,
      metadata: { quoi: "serie-pro-credits", commande, site: siteId },
    });
    return session.url ? { url: session.url, commande } : { erreur: "Stripe n’a pas rendu de page de paiement.", statut: 502 };
  } catch {
    return { erreur: "Le paiement ne répond pas : réessaie dans un instant.", statut: 502 };
  }
}

/** ⭐ La page de paiement de l'option avis : 9,90 € pour 30 jours, 30 clients avec leur Mini-moi par mois (payée une fois, rien de reconduit). */
export async function acheterOptionAvis(supabase: Supabase, siteId: string, serie: Serie, o: { origine: string }): Promise<{ url: string; commande: string } | { erreur: string; statut: number }> {
  if (!venteProOuverte()) return { erreur: "Le paiement n’est pas encore branché.", statut: 503 };
  const commande = randomBytes(12).toString("hex").slice(0, 16);
  await depotDans(supabase, COMMANDES).ecrire(`${commande}.json`, Buffer.from(JSON.stringify({ site: siteId, quoi: "avis", le: new Date().toISOString() })), "application/json");
  try {
    const stripe = await leStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: PRIX_OPTION_AVIS_CENTIMES,
            product_data: { name: `Option avis · ${JOURS_OPTION_AVIS} jours`, description: `${serie.commerce.nom} · ${MINI_MOI_AVIS_PAR_MOIS} clients avec leur Mini-moi` },
          },
        },
      ],
      success_url: `${o.origine}/serie-pro/paye?commande=${commande}&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${o.origine}/serie-pro/paye?commande=${commande}&annule=1`,
      metadata: { quoi: "serie-pro-avis", commande, site: siteId },
    });
    return session.url ? { url: session.url, commande } : { erreur: "Stripe n’a pas rendu de page de paiement.", statut: 502 };
  } catch {
    return { erreur: "Le paiement ne répond pas : réessaie dans un instant.", statut: 502 };
  }
}

/**
 * ✓ Au retour : la session est payée, pour cette commande → le personnage entre dans la troupe, ou les crédits sont
 * ajoutés (une seule fois).
 */
export async function verifierAchat(
  supabase: Supabase,
  commande: string,
  sessionId: string,
): Promise<({ ok: true; commerce: string } & ({ id: string; nom: string; credits?: undefined; avis?: undefined } | { credits: number; id?: undefined; nom?: undefined; avis?: undefined } | { avis: string; credits?: undefined; id?: undefined; nom?: undefined })) | { erreur: string }> {
  if (!ID_COMMANDE.test(commande) || !/^cs_[A-Za-z0-9_]{8,200}$/.test(sessionId)) return { erreur: "Paiement introuvable." };
  const c = await depotDans(supabase, COMMANDES)
    .lire(`${commande}.json`)
    .then((b) => JSON.parse(b?.toString("utf8") || "{}") as Record<string, unknown>)
    .catch(() => ({}) as Record<string, unknown>);
  const siteId = s(c.site);
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) return { erreur: "Commande introuvable." };
  try {
    const stripe = await leStripe();
    const se = await stripe.checkout.sessions.retrieve(sessionId);
    const quoi = c.quoi === "credits" ? "serie-pro-credits" : c.quoi === "avis" ? "serie-pro-avis" : "serie-pro-personnage";
    if (s(se.metadata?.commande) !== commande || s(se.metadata?.site) !== siteId || s(se.metadata?.quoi) !== quoi) return { erreur: "Ce paiement n’est pas celui de cette commande." };
    if (se.payment_status !== "paid") return { erreur: "Le paiement n’est pas passé." };
  } catch {
    return { erreur: "On n’a pas pu vérifier ton paiement : réessaie dans un instant." };
  }
  const serie = await lireSerie(supabase, siteId);
  if (!serie) return { erreur: "Série introuvable." };
  if (c.quoi === "avis") {
    const suivant = prolongerOption(serie, commande);
    if (suivant !== serie) await ecrireSerie(supabase, siteId, suivant);
    return { ok: true, avis: s(suivant.avis?.jusqua), commerce: serie.commerce.nom };
  }
  if (c.quoi === "credits") {
    if (!(serie.commandesCredits ?? []).includes(commande)) {
      await ecrireSerie(supabase, siteId, { ...serie, credits: (serie.credits ?? 0) + PACK_CREDITS, commandesCredits: [...(serie.commandesCredits ?? []), commande].slice(-50) });
    }
    return { ok: true, credits: PACK_CREDITS, commerce: serie.commerce.nom };
  }
  const deja = serie.personnages.find((p) => p.commande === commande);
  if (deja) return { ok: true, id: deja.id, nom: deja.nom, commerce: serie.commerce.nom };
  const role = ROLES_AJOUTABLES.includes(c.role as Role) ? (c.role as Role) : "employe";
  const p = { ...nouveauPersonnage({ id: nouvelId(), role, nom: s(c.nom), metier: s(c.metier), reel: c.reel !== false, compris: false, ton: serie.ton }), paiement: sessionId, commande };
  await ecrireSerie(supabase, siteId, { ...serie, personnages: [...serie.personnages, p] });
  return { ok: true, id: p.id, nom: p.nom, commerce: serie.commerce.nom };
}
