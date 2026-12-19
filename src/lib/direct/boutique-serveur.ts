/**
 * 🛍️ LA BOUTIQUE, CÔTÉ SERVEUR (lot B1, `docs/univers/boutique.md`) : ses packs achetés, rangés dans SON dossier
 * (`<h>/boutique/<pack>.json`, une marque par pack, avec la session Stripe qui l'a payé), et le paiement Stripe Checkout.
 *
 * L'achat est noté au retour du paiement, après avoir demandé à Stripe que la session soit bien payée, pour ce pack et
 * pour cette figurine (les métadonnées de la session) : pas besoin d'un webhook. Noter deux fois le même achat ne change
 * rien.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans } from "./ma-figurine-serveur";
import { randomBytes } from "node:crypto";
import { IDEE_MAX, PRIX_PACK, PRIX_SUR_MESURE, VOEU_MAX, type Pack } from "./boutique";
import { ID_SUR_MESURE, RUSHES_SUR_MESURE, avancerLesRushes, packsPayes, rushVu, sesDemandesSurMesure, type DemandeSurMesure } from "./rushes-serveur";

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
  if (packs.length) await avancerLaFabrique(supabase, h);
}
/** (📍 aussi pour les rushes du lieu, demandés par « Ma vidéo ») */
export async function avancerLaFabrique(supabase: Supabase, h: string): Promise<void> {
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
            product_data: { name: `Pack ${pack.nom} — 12 rushes pour ton Mini-moi`, description: "Tournés pour ton Mini-moi, à toi pour toujours." },
          },
        },
      ],
      success_url: `${site}/collection?boutique=${encodeURIComponent(pack.cle)}&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/collection?boutique=${encodeURIComponent(pack.cle)}`,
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

// ─── ✨ LE SUR MESURE (lot B4) ─────────────────────────────────────────────────────────────────────────────────────

/** (l'index des demandes à relire, pour l'administrateur : une marque par demande) */
const INDEX = "_boutique/demandes";
const nomIndex = (h: string, id: string) => `${h}__${id}.json`;
const enJson = (o: unknown) => Buffer.from(JSON.stringify(o));
const lireJson = (b: Buffer | null): Record<string, unknown> => {
  try {
    const v = JSON.parse(b?.toString("utf8") || "{}");
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

/** 💳 Le paiement d'une demande sur mesure (son vœu voyage dans la session, relu au retour). */
export async function sessionSurMesure(h: string, voeu: string, site: string): Promise<{ url: string } | { erreur: string }> {
  const v = voeu.replace(/\s+/g, " ").trim().slice(0, VOEU_MAX);
  if (v.length < 3) return { erreur: "Dis-nous ce que tu veux pour ton Mini-moi." };
  const id = `sm-${randomBytes(6).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "0").slice(0, 8)}`;
  try {
    const stripe = await leStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: PRIX_SUR_MESURE,
            product_data: { name: "Ton Mini-moi sur mesure — 12 rushes", description: `« ${v} » · relue avant le tournage, remboursée si on ne peut pas la faire.` },
          },
        },
      ],
      success_url: `${site}/collection?boutique=sur-mesure&session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/collection?boutique=sur-mesure`,
      metadata: { habitant: h, quoi: "sur-mesure", sm: id, voeu: v },
    });
    return session.url ? { url: session.url } : { erreur: "Stripe n’a pas rendu de page de paiement." };
  } catch {
    return { erreur: "Le paiement ne répond pas : réessaie dans un instant." };
  }
}

/** ✓ Au retour : payée, pour lui → la demande est notée, à relire par l'administrateur. */
export async function verifierSurMesure(supabase: Supabase, h: string, sessionId: string): Promise<{ ok: true } | { erreur: string; pasPaye?: true }> {
  if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(sessionId)) return { erreur: "Paiement introuvable." };
  try {
    const stripe = await leStripe();
    const se = await stripe.checkout.sessions.retrieve(sessionId);
    const id = s(se.metadata?.sm);
    if (s(se.metadata?.habitant) !== h || s(se.metadata?.quoi) !== "sur-mesure" || !ID_SUR_MESURE.test(id)) return { erreur: "Ce paiement n’est pas le tien." };
    if (se.payment_status !== "paid") return { erreur: "Le paiement n’est pas passé.", pasPaye: true };
    const d = depotDans(supabase, `${dossier(h)}/sm`);
    if ((await d.lister().catch(() => [] as string[])).includes(`${id}.json`)) return { ok: true };
    const demande: DemandeSurMesure = { id, voeu: s(se.metadata?.voeu).slice(0, VOEU_MAX), statut: "a-relire", le: new Date().toISOString(), session: se.id, paiement: typeof se.payment_intent === "string" ? se.payment_intent : s(se.payment_intent?.id) };
    await d.ecrire(`${id}.json`, enJson(demande), "application/json");
    await depotDans(supabase, INDEX).ecrire(nomIndex(h, id), enJson({ h, id }), "application/json");
    return { ok: true };
  } catch {
    return { erreur: "On n’a pas pu vérifier ton paiement : réessaie dans un instant." };
  }
}

/** ✨ Ses demandes, et pour celles acceptées, leurs rushes (tournés ou pas encore). */
export type SurMesureVu = DemandeSurMesure & { rushes?: RushDuPackVu[] };
export async function sesSurMesures(supabase: Supabase, h: string): Promise<SurMesureVu[]> {
  const l = await sesDemandesSurMesure(supabase, h).catch(() => [] as DemandeSurMesure[]);
  return Promise.all(
    l.map(async (x): Promise<SurMesureVu> => {
      const base = { id: x.id, voeu: x.voeu, statut: x.statut, le: x.le, ...(x.rembourse ? { rembourse: true } : {}) };
      if (x.statut !== "accepte") return base;
      const rushes = await Promise.all(RUSHES_SUR_MESURE.map(async (r) => ({ cle: `${x.id}-${r.cle}`, ...((await rushVu(supabase, h, `${x.id}-${r.cle}`).catch(() => null)) ?? {}) })));
      return { ...base, rushes };
    }),
  );
}

/** 🛠️ La fabrique avance pour lui s'il a un sur mesure accepté pas encore tourné (même cadence que les packs). */
export async function avancerSesSurMesures(supabase: Supabase, h: string, l: readonly SurMesureVu[]): Promise<boolean> {
  if (!l.some((x) => x.statut === "accepte" && (x.rushes ?? []).some((r) => !r.video))) return false;
  await avancerLaFabrique(supabase, h);
  return true;
}

/** 🗂️ (administrateur) Les demandes à relire, avec le prénom de la figurine. */
export async function demandesARelire(supabase: Supabase): Promise<(DemandeSurMesure & { h: string; prenom: string })[]> {
  const idx = depotDans(supabase, INDEX);
  const noms = await idx.lister().catch(() => [] as string[]);
  const l = await Promise.all(
    noms.map(async (n) => {
      const m = /^([0-9a-f-]{36})__(sm-[a-z0-9]{8})\.json$/.exec(n);
      if (!m) return null;
      const x = lireJson(await depotDans(supabase, `${dossier(m[1])}/sm`).lire(`${m[2]}.json`).catch(() => null)) as Partial<DemandeSurMesure>;
      if (x.statut !== "a-relire") return null;
      const { data } = await supabase.from("clik_ma_figurine").select("prenom").eq("habitant_id", m[1]).maybeSingle();
      return { ...(x as DemandeSurMesure), h: m[1], prenom: s((data as { prenom?: string } | null)?.prenom) || "Quelqu’un" };
    }),
  );
  return l.filter((x): x is NonNullable<typeof x> => Boolean(x)).sort((a, b) => s(a.le).localeCompare(s(b.le)));
}

/** ✓ / ✕ (administrateur) Accepter une demande (la fabrique la tournera), ou la refuser : Stripe la rembourse. */
export async function deciderSurMesure(supabase: Supabase, h: string, id: string, accepter: boolean): Promise<{ ok: true } | { erreur: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(h) || !ID_SUR_MESURE.test(id)) return { erreur: "Quelle demande ?" };
  const d = depotDans(supabase, `${dossier(h)}/sm`);
  const x = lireJson(await d.lire(`${id}.json`).catch(() => null)) as Partial<DemandeSurMesure>;
  if (x.statut !== "a-relire") return { erreur: "Cette demande est déjà décidée." };
  let rembourse = false;
  if (!accepter) {
    if (!s(x.paiement)) return { erreur: "Paiement introuvable : rembourse-la depuis Stripe." };
    try {
      const stripe = await leStripe();
      await stripe.refunds.create({ payment_intent: s(x.paiement) }, { idempotencyKey: `sur-mesure-${id}` });
      rembourse = true;
    } catch {
      return { erreur: "Stripe n’a pas remboursé : réessaie, ou rembourse depuis Stripe." };
    }
  }
  await d.ecrire(`${id}.json`, enJson({ ...x, statut: accepter ? "accepte" : "refuse", ...(rembourse ? { rembourse: true } : {}), decide: new Date().toISOString() }), "application/json");
  await depotDans(supabase, INDEX).effacer(nomIndex(h, id)).catch(() => undefined);
  return { ok: true };
}

// ─── 💬 LES DEMANDES D'EXPRESSIONS (lot B5) ──────────────────────────────────────────────────────────────────────

/** (une marque par proposition, dans un dossier commun ; trois par personne et par jour au plus) */
const IDEES = "_boutique/idees";
const IDEES_PAR_JOUR = 3;

/** 💬 Il propose une expression qui manque. */
export async function proposerUneExpression(supabase: Supabase, h: string, texte: string): Promise<{ ok: true } | { erreur: string }> {
  const t = texte.replace(/\s+/g, " ").trim().slice(0, IDEE_MAX);
  if (t.length < 2) return { erreur: "Écris l’expression que tu voudrais." };
  const d = depotDans(supabase, `${dossier(h)}/idees`);
  const jour = new Date().toISOString().slice(0, 10);
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(`${dossier(h)}/idees`, { limit: 10, search: jour });
  const deja = ((Array.isArray(data) ? data : []) as { name?: string }[]).filter((f) => s(f.name).startsWith(jour));
  if (deja.length >= IDEES_PAR_JOUR) return { erreur: "Merci ! Tu en as déjà proposé trois aujourd’hui : reviens demain." };
  const nom = `${jour}-${Date.now()}-${randomBytes(3).toString("hex")}.json`;
  const corps = enJson({ h, texte: t, le: new Date().toISOString() });
  await d.ecrire(nom, corps, "application/json");
  await depotDans(supabase, IDEES).ecrire(`${Date.now()}-${h.slice(0, 8)}-${randomBytes(3).toString("hex")}.json`, corps, "application/json");
  return { ok: true };
}

/** 🗂️ (administrateur) Les expressions demandées, regroupées (même texte, sans majuscules ni accents) : les plus demandées d'abord. */
export async function expressionsDemandees(supabase: Supabase): Promise<{ texte: string; fois: number; dernier: string }[]> {
  const d = depotDans(supabase, IDEES);
  // (les 1 000 plus récentes)
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(IDEES, { limit: 1000, sortBy: { column: "name", order: "desc" } });
  const noms = ((Array.isArray(data) ? data : []) as { name?: string }[]).map((f) => s(f.name)).filter((n) => n.endsWith(".json"));
  const l = await Promise.all(noms.map(async (n) => lireJson(await d.lire(n).catch(() => null))));
  const groupes = new Map<string, { texte: string; fois: number; dernier: string }>();
  for (const x of l) {
    const texte = s(x.texte);
    if (!texte) continue;
    const cle = texte.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, "").trim();
    const g = groupes.get(cle) ?? { texte, fois: 0, dernier: "" };
    g.fois += 1;
    if (s(x.le) > g.dernier) g.dernier = s(x.le);
    groupes.set(cle, g);
  }
  return [...groupes.values()].sort((a, b) => b.fois - a.fois || b.dernier.localeCompare(a.dernier));
}
