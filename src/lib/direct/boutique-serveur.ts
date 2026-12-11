/**
 * 🛍️ LA BOUTIQUE, CÔTÉ SERVEUR (lot B1, `docs/univers/boutique.md`) : ses packs achetés, rangés dans SON dossier
 * (`<h>/boutique/<pack>.json`, une marque par pack, avec la session Stripe qui l'a payé), et le paiement Stripe Checkout.
 *
 * L'achat est noté au retour du paiement, après avoir demandé à Stripe que la session soit bien payée, pour ce pack et
 * pour cette figurine (les métadonnées de la session) : pas besoin d'un webhook. Noter deux fois le même achat ne change
 * rien.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans } from "./ma-figurine-serveur";
import { PRIX_PACK, type Pack } from "./boutique";
import { avancerLesRushes, packsPayes, rushVu } from "./rushes-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const dossier = (h: string) => `${h}/boutique`;

/** 🛒 La vente est ouverte : l'interrupteur `BOUTIQUE_VENTE=1` et une clé Stripe. */
export const venteOuverte = () => s(process.env.BOUTIQUE_VENTE) === "1" && Boolean(s(process.env.STRIPE_SECRET_KEY));

/** Ses packs achetés (leurs clés). */
export const packsAchetes = packsPayes;

/** 🎬 (lot B2) Un rush de son pack : tourné (son adresse, signée un jour) ou pas encore. */
export type RushDuPackVu = { cle: string; video?: string; debut?: number; fin?: number; vert?: true };
export type EtatDuPack = { pack: string; faits: number; total: number; rushes: RushDuPackVu[] };

/** 🎬 Où en sont les rushes de ce pack pour lui. */
export async function etatDuPack(supabase: Supabase, h: string, pack: Pack): Promise<EtatDuPack> {
  const rushes = await Promise.all(pack.rushes.map(async (r): Promise<RushDuPackVu> => ({ cle: r.cle, ...((await rushVu(supabase, h, r.cle).catch(() => null)) ?? {}) })));
  return { pack: pack.cle, faits: rushes.filter((r) => r.video).length, total: rushes.length, rushes };
}

/**
 * 🛠️ (lot B2) La fabrique avance d'un cran pour lui, depuis l'appli (plus seulement page admin ouverte) : quand il a un
 * pack acheté pas encore tourné, au plus une fois toutes les 20 secondes (la marque `<h>/boutique/_passage.json`), pour
 * garder le calcul bas. Ses rushes de base passent d'abord, s'il en manque.
 */
const ECART_PASSAGES = 20_000;
export async function avancerSesPacks(supabase: Supabase, h: string, packs: readonly Pack[]): Promise<void> {
  if (!packs.length) return;
  const d = depotDans(supabase, dossier(h));
  let dernier = 0;
  try {
    dernier = Date.parse(s(JSON.parse((await d.lire("_passage.json").catch(() => null))?.toString("utf8") || "{}").le)) || 0;
  } catch {
    dernier = 0;
  }
  if (Date.now() - dernier < ECART_PASSAGES) return;
  await d.ecrire("_passage.json", Buffer.from(JSON.stringify({ le: new Date().toISOString() })), "application/json");
  await avancerLesRushes(supabase, h).catch(() => undefined);
}

async function leStripe() {
  const { stripe } = await import("@/lib/stripe");
  return stripe;
}

/** 💳 Une session Stripe Checkout pour ce pack : l'adresse où l'envoyer payer. */
export async function sessionDePaiement(h: string, pack: Pack, site: string): Promise<{ url: string } | { erreur: string }> {
  try {
    const stripe = await leStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: PRIX_PACK,
            product_data: { name: `Pack ${pack.nom} — 12 rushes pour ta figurine`, description: "Tournés pour ta figurine, à toi pour toujours." },
          },
        },
      ],
      success_url: `${site}/collection/boutique?pack=${encodeURIComponent(pack.cle)}&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/collection/boutique?pack=${encodeURIComponent(pack.cle)}`,
      metadata: { habitant: h, pack: pack.cle, quoi: "boutique-pack" },
    });
    return session.url ? { url: session.url } : { erreur: "Stripe n’a pas rendu de page de paiement." };
  } catch {
    return { erreur: "Le paiement ne répond pas : réessaie dans un instant." };
  }
}

/** ✓ Au retour : la session est payée, pour ce pack et pour lui → l'achat est noté. */
export async function verifierEtNoter(supabase: Supabase, h: string, pack: Pack, sessionId: string): Promise<{ ok: true } | { erreur: string; pasPaye?: true }> {
  if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(sessionId)) return { erreur: "Paiement introuvable." };
  try {
    const stripe = await leStripe();
    const se = await stripe.checkout.sessions.retrieve(sessionId);
    if (s(se.metadata?.habitant) !== h || s(se.metadata?.pack) !== pack.cle || s(se.metadata?.quoi) !== "boutique-pack") return { erreur: "Ce paiement n’est pas le tien." };
    if (se.payment_status !== "paid") return { erreur: "Le paiement n’est pas passé.", pasPaye: true };
    await depotDans(supabase, dossier(h)).ecrire(
      `${pack.cle}.json`,
      Buffer.from(JSON.stringify({ pack: pack.cle, session: se.id, montant: se.amount_total, le: new Date().toISOString() })),
      "application/json",
    );
    return { ok: true };
  } catch {
    return { erreur: "On n’a pas pu vérifier ton paiement : réessaie dans un instant." };
  }
}
