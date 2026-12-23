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
import { PACK_CREDITS, PRIX_ABONNEMENT_HT_CENTIMES, PRIX_PACK_CREDITS_CENTIMES, TVA_POURCENT, enEuros, ttc, type Abonnement, ROLES_AJOUTABLES, MODELES, PRIX_PERSONNAGE_CENTIMES, comprisRestants, nouveauPersonnage, texteCourt, type Role, type Serie } from "./serie-pro";
import { ecrireSerie, lireSerie, nouvelId } from "./serie-pro-serveur";
import { MINI_MOI_PAR_PACK, PRIX_OPTION_AVIS_CENTIMES } from "./serie-pro-avis";
import { ajouterPack, miniMoiRestants } from "./serie-pro-avis-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const COMMANDES = "serie-pro/_commandes";
export const ID_COMMANDE = /^[a-z0-9]{16}$/;
/** (les prix sont HT, Stripe encaisse le TTC) */
const TVA = `TVA ${TVA_POURCENT} % comprise`;

/** 🛒 Le paiement est branché (une clé Stripe). */
export const venteProOuverte = () => Boolean(s(process.env.STRIPE_SECRET_KEY));

/** Le client Stripe (`CLIKME_PRO_STRIPE_BASE` : un faux Stripe, pour les essais seulement). */
export async function leStripe(): Promise<Stripe> {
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
            unit_amount: ttc(PRIX_PERSONNAGE_CENTIMES),
            product_data: { name: `Un personnage de plus dans ta série : ${nom}`, description: `${serie.commerce.nom} · payé une fois · ${TVA}` },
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
            unit_amount: ttc(PRIX_PACK_CREDITS_CENTIMES),
            product_data: { name: `${PACK_CREDITS} crédits pour refaire ton spectacle`, description: `${serie.commerce.nom} · un crédit = un spectacle refait · ${TVA}` },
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

/** ⭐ La page de paiement d'un pack avis : 9,90 € pour 30 clients avec leur Mini-moi, sans date limite. */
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
            unit_amount: ttc(PRIX_OPTION_AVIS_CENTIMES),
            product_data: { name: `Pack avis · ${MINI_MOI_PAR_PACK} clients`, description: `${serie.commerce.nom} · ${MINI_MOI_PAR_PACK} clients avec leur Mini-moi, sans date limite · ${TVA}` },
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

// ─── 📅 l'abonnement : 29,90 € HT par mois (voir `etatAbonnement` dans serie-pro.ts) ───────────────────────────────────────

/** 📅 La page d'abonnement (Stripe Checkout, reconduit chaque mois). */
export async function abonner(supabase: Supabase, siteId: string, serie: Serie, o: { origine: string }): Promise<{ url: string; commande: string } | { erreur: string; statut: number }> {
  if (!venteProOuverte()) return { erreur: "Le paiement n’est pas encore branché.", statut: 503 };
  if (serie.abonnement?.id && ["active", "trialing", "past_due"].includes(serie.abonnement.statut ?? "")) return { erreur: "Tu es déjà abonné.", statut: 400 };
  const commande = randomBytes(12).toString("hex").slice(0, 16);
  await depotDans(supabase, COMMANDES).ecrire(`${commande}.json`, Buffer.from(JSON.stringify({ site: siteId, quoi: "abonnement", le: new Date().toISOString() })), "application/json");
  try {
    const stripe = await leStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: ttc(PRIX_ABONNEMENT_HT_CENTIMES),
            recurring: { interval: "month" },
            product_data: { name: `ClikMe Pro · la série de ${serie.commerce.nom}`, description: `${enEuros(PRIX_ABONNEMENT_HT_CENTIMES)} HT par mois · ${TVA} · résiliable à tout moment` },
          },
        },
      ],
      subscription_data: { metadata: { quoi: "serie-pro-abonnement", site: siteId } },
      success_url: `${o.origine}/serie-pro/paye?commande=${commande}&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${o.origine}/serie-pro/paye?commande=${commande}&annule=1`,
      metadata: { quoi: "serie-pro-abonnement", commande, site: siteId },
    });
    return session.url ? { url: session.url, commande } : { erreur: "Stripe n’a pas rendu de page de paiement.", statut: 502 };
  } catch {
    return { erreur: "Le paiement ne répond pas : réessaie dans un instant.", statut: 502 };
  }
}

/** Ce que Stripe dit de l'abonnement : son état, la fin de la période payée, résilié ou non. */
function depuisStripe(sub: Stripe.Subscription, avant: Abonnement): Abonnement {
  const fin = sub.items?.data?.[0]?.current_period_end;
  return {
    ...avant,
    id: sub.id,
    client: typeof sub.customer === "string" ? sub.customer : (sub.customer?.id ?? avant.client),
    statut: sub.status,
    jusqua: fin ? new Date(fin * 1000).toISOString() : (avant.jusqua ?? null),
    finPrevue: Boolean(sub.cancel_at_period_end || sub.cancel_at),
    verifie: new Date().toISOString(),
  };
}

/** 🔄 Relit l'abonnement chez Stripe (au plus toutes les 6 heures, ou si la période payée est passée). */
export async function relireAbonnement(supabase: Supabase, siteId: string, serie: Serie, force = false): Promise<Serie> {
  const a = serie.abonnement;
  if (!a?.id || !venteProOuverte()) return serie;
  const vieux = Date.now() - Date.parse(a.verifie ?? "") > 6 * 3_600_000 || Date.parse(a.jusqua ?? "") < Date.now();
  if (!force && !vieux) return serie;
  try {
    const stripe = await leStripe();
    const suivant = { ...serie, abonnement: depuisStripe(await stripe.subscriptions.retrieve(a.id), a) };
    await ecrireSerie(supabase, siteId, suivant);
    return suivant;
  } catch {
    return serie;
  }
}

/** ⚙️ La page Stripe où il change sa carte, voit ses factures ou résilie. */
export async function gererAbonnement(serie: Serie, o: { retour: string }): Promise<{ url: string } | { erreur: string; statut: number }> {
  if (!venteProOuverte()) return { erreur: "Le paiement n’est pas encore branché.", statut: 503 };
  if (!serie.abonnement?.client) return { erreur: "Pas d’abonnement à gérer.", statut: 400 };
  try {
    const stripe = await leStripe();
    const p = await stripe.billingPortal.sessions.create({ customer: serie.abonnement.client, return_url: o.retour });
    return { url: p.url };
  } catch {
    return { erreur: "La page de ton abonnement ne répond pas : réessaie dans un instant.", statut: 502 };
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
): Promise<({ ok: true; commerce: string } & ({ id: string; nom: string; credits?: undefined; avis?: undefined; abonnement?: undefined } | { credits: number; id?: undefined; nom?: undefined; avis?: undefined; abonnement?: undefined } | { avis: number; credits?: undefined; id?: undefined; nom?: undefined; abonnement?: undefined } | { abonnement: string; avis?: undefined; credits?: undefined; id?: undefined; nom?: undefined })) | { erreur: string }> {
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
    const quoi = c.quoi === "credits" ? "serie-pro-credits" : c.quoi === "avis" ? "serie-pro-avis" : c.quoi === "abonnement" ? "serie-pro-abonnement" : "serie-pro-personnage";
    if (s(se.metadata?.commande) !== commande || s(se.metadata?.site) !== siteId || s(se.metadata?.quoi) !== quoi) return { erreur: "Ce paiement n’est pas celui de cette commande." };
    if (se.payment_status !== "paid") return { erreur: "Le paiement n’est pas passé." };
    if (c.quoi === "abonnement") {
      const subId = typeof se.subscription === "string" ? se.subscription : se.subscription?.id;
      if (!subId) return { erreur: "L’abonnement n’a pas été créé." };
      const serie = await lireSerie(supabase, siteId);
      if (!serie) return { erreur: "Série introuvable." };
      const avant: Abonnement = { ...serie.abonnement, commandes: [...new Set([...(serie.abonnement?.commandes ?? []), commande])].slice(-20) };
      const ab = depuisStripe(await stripe.subscriptions.retrieve(subId), avant);
      await ecrireSerie(supabase, siteId, { ...serie, abonnement: ab });
      return { ok: true, abonnement: ab.jusqua ?? "", commerce: serie.commerce.nom };
    }
  } catch {
    return { erreur: "On n’a pas pu vérifier ton paiement : réessaie dans un instant." };
  }
  const serie = await lireSerie(supabase, siteId);
  if (!serie) return { erreur: "Série introuvable." };
  if (c.quoi === "avis") {
    const suivant = ajouterPack(serie, commande);
    if (suivant !== serie) await ecrireSerie(supabase, siteId, suivant);
    return { ok: true, avis: miniMoiRestants(suivant), commerce: serie.commerce.nom };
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
