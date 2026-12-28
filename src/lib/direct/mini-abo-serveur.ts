/**
 * 📅 L'ABONNEMENT DU PETIT CLIKME (`docs/univers/album.md` § 22 bis, maquette https://claude.ai/artifact/KCmuqgVv4QWt88dAaM6YEE, validée le
 * 28 décembre 2026) : 5,99 € ou 9,99 € par mois, des films et le nouveau Mini-moi du mois. Réservé aux 18 ans et plus. Sans webhook :
 * on relit Stripe quand il ouvre son petit ClikMe, et chaque nuit (`/api/cron/mini-abonnements`).
 *   · `mini/_abos/<carnet>.json` : ce que Stripe a dit la dernière fois ;
 *   · chaque facture payée pose ses crédits une seule fois (`abo-<facture>`, `mini-credits-serveur.ts`), ils n'ont pas de date limite.
 */
import type Stripe from "stripe";
import { MARQUE } from "@/lib/marque";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { ajouterCredits } from "./mini-credits-serveur";
import { MINI_DU_MOIS, filmsEnMots, formuleDe, prixFormule, type AboPublic, type CleFormule } from "./mini-film";
import { PAGE_RENONCER } from "./mini-retractation";
import { leStripe, venteProOuverte } from "./serie-pro-paiement-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
export type Abo = { id: string; client: string; formule: CleFormule; statut: string; /** la fin du mois payé */ jusqua: string; finPrevue: boolean; verifie: string; /** celui donné à Stripe : prévenir trois jours avant */ email: string; /** le `jusqua` déjà annoncé */ prevenu?: string; /** le mois a commencé, sa facture n'est pas encore payée */ attend?: boolean };
const ABOS = "mini/_abos";
const UNE_HEURE = 3_600_000;
const UN_JOUR = 24 * UNE_HEURE;
const EN_COURS = ["active", "trialing", "past_due", "unpaid"];

/**
 * 🔒 Éteint tant que le Mini-moi du mois n'existe pas : l'écran le promet. `MINI_ABONNEMENT=1` ne suffit donc pas, il faut aussi
 * `MINI_DU_MOIS`. (`essai` : pour nos essais seulement.)
 */
export const aboOuvert = () => venteProOuverte() && (process.env.MINI_ABONNEMENT === "essai" || (process.env.MINI_ABONNEMENT === "1" && Boolean(MINI_DU_MOIS)));
export const enCours = (a: Abo | null): a is Abo => Boolean(a && EN_COURS.includes(a.statut));

const ranger = async (supabase: Supabase, carnet: string, a: Abo) => {
  if (!(await depotDans(supabase, ABOS).ecrire(`${carnet}.json`, Buffer.from(JSON.stringify(a)), "application/json"))) throw new Error("abonnement refusé par le stockage");
};
export async function lireAbo(supabase: Supabase, carnet: string): Promise<Abo | null> {
  const b = await depotDans(supabase, ABOS).lire(`${carnet}.json`).catch(() => null);
  try {
    return b ? (JSON.parse(b.toString("utf8")) as Abo) : null;
  } catch {
    return null;
  }
}

/** Ce que Stripe en dit maintenant ; les crédits de chaque mois payé arrivent. */
async function noter(supabase: Supabase, stripe: Stripe, carnet: string, sub: Stripe.Subscription, avant: Pick<Abo, "formule" | "email" | "prevenu">): Promise<Abo> {
  const mois = sub.items.data[0];
  const { data } = await stripe.invoices.list({ subscription: sub.id, status: "paid", limit: 12 });
  const payees = data.filter((f) => f.id && f.amount_paid > 0 && (f.billing_reason === "subscription_create" || f.billing_reason === "subscription_cycle"));
  for (const f of payees) await ajouterCredits(supabase, carnet, `abo-${f.id}`, formuleDe(avant.formule)!.credits, { centimes: f.amount_paid });
  const a: Abo = {
    formule: avant.formule,
    email: avant.email,
    ...(avant.prevenu ? { prevenu: avant.prevenu } : {}),
    id: sub.id,
    client: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    statut: sub.status,
    jusqua: new Date(mois.current_period_end * 1000).toISOString(),
    finPrevue: Boolean(sub.cancel_at_period_end || sub.cancel_at),
    verifie: new Date().toISOString(),
    // (Stripe garde une facture ouverte environ une heure avant de l'encaisser)
    ...(!payees.some((f) => f.created >= mois.current_period_start - 3600) ? { attend: true } : {}),
  };
  await ranger(supabase, carnet, a);
  return a;
}

/** ✓ Il vient de payer : son abonnement est noté, et ses crédits du mois sont là. */
export async function commencerAbo(supabase: Supabase, carnet: string, id: string, formule: CleFormule, email: string): Promise<Abo> {
  const stripe = await leStripe();
  return noter(supabase, stripe, carnet, await stripe.subscriptions.retrieve(id), { formule, email });
}

/** 🔄 Relu chez Stripe, au plus une fois par heure (`force` : tout de suite). Une panne garde ce qu'on savait. */
export async function relireAbo(supabase: Supabase, carnet: string, force = false): Promise<Abo | null> {
  const a = await lireAbo(supabase, carnet);
  if (!enCours(a) || !venteProOuverte() || (!force && Date.now() - Date.parse(a.verifie) < UNE_HEURE)) return a;
  try {
    const stripe = await leStripe();
    return await noter(supabase, stripe, carnet, await stripe.subscriptions.retrieve(a.id), a);
  } catch (e) {
    console.warn("[mini] abonnement pas relu", e instanceof Error ? e.message : String(e));
    return a;
  }
}

/** « Mon abonnement » : `null`, il n'en a pas. */
export async function aboPublic(supabase: Supabase, c: Carnet): Promise<AboPublic | null> {
  const a = await relireAbo(supabase, c.id);
  return enCours(a) ? { formule: a.formule, jusqua: a.jusqua, arrete: a.finPrevue, impaye: a.statut === "past_due" || a.statut === "unpaid" } : null;
}

/** ⏹️ L'arrêter à la fin du mois payé, ou le reprendre avant cette date. */
export async function arreterAbo(supabase: Supabase, c: Carnet, arrete: boolean): Promise<{ abo: AboPublic | null } | Refus> {
  const a = await lireAbo(supabase, c.id);
  if (!enCours(a)) return { erreur: "Tu n’as pas d’abonnement.", statut: 409 };
  try {
    const stripe = await leStripe();
    // (le dernier paiement n'est pas passé : il n'y a pas de mois payé à finir)
    if (arrete && a.statut !== "active" && a.statut !== "trialing") await stripe.subscriptions.cancel(a.id);
    else await stripe.subscriptions.update(a.id, { cancel_at_period_end: arrete });
    const suite = await noter(supabase, stripe, c.id, await stripe.subscriptions.retrieve(a.id), a);
    // (⚖️ la preuve écrite de l'arrêt, avec sa date)
    if (arrete) await ecrireA(a.email, `Ton abonnement ${MARQUE} est arrêté`, [enCours(suite) ? `C’est arrêté : ton abonnement prend fin le ${jour(suite.jusqua)}, et plus rien ne sera pris.` : "C’est arrêté tout de suite, et plus rien ne sera pris.", "Tes crédits et tes Mini-moi restent à toi."]);
  } catch (e) {
    console.warn("[mini] arrêter l’abonnement", e instanceof Error ? e.message : String(e));
    return { erreur: "Ça n’a pas marché, rien n’a changé. Réessaie dans un instant.", statut: 502 };
  }
  return { abo: await aboPublic(supabase, c) };
}

/** 💳 Sa carte a été refusée : la page de Stripe où il la change. */
export async function changerDeCarte(supabase: Supabase, c: Carnet, retour: string): Promise<{ url: string } | Refus> {
  const a = await lireAbo(supabase, c.id);
  if (!enCours(a)) return { erreur: "Tu n’as pas d’abonnement.", statut: 409 };
  try {
    return { url: (await (await leStripe()).billingPortal.sessions.create({ customer: a.client, return_url: retour })).url };
  } catch (e) {
    console.warn("[mini] changer de carte", e instanceof Error ? e.message : String(e));
    return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
  }
}

/** 🗑️ « Tout effacer » : arrêté tout de suite chez Stripe. Si Stripe ne le confirme pas, on n'efface rien : il paierait sans le voir. */
export async function oublierAbo(supabase: Supabase, carnet: string): Promise<void> {
  const a = await lireAbo(supabase, carnet);
  if (!a) return;
  if (enCours(a)) await couperAbo(a.id);
  await depotDans(supabase, ABOS).effacer(`${carnet}.json`);
}
export async function couperAbo(id: string): Promise<void> {
  const stripe = await leStripe();
  if ((await stripe.subscriptions.retrieve(id)).status === "canceled") return;
  if ((await stripe.subscriptions.cancel(id)).status !== "canceled") throw new Error("l’abonnement n’est pas arrêté");
}

export async function ecrireA(to: string, subject: string, lignes: string[]): Promise<boolean> {
  const key = String(process.env.RESEND_API_KEY || "").trim();
  if (!to || !key) return (console.warn(`[mini] e-mail « ${subject} » non envoyé : adresse ou réglage absent`), false);
  try {
    const { Resend } = await import("resend");
    const { error } = await new Resend(key).emails.send({ from: String(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>").trim(), to, subject, text: lignes.join("\n\n"), html: lignes.map((l) => `<p>${l}</p>`).join("") });
    if (error) console.error("[mini] e-mail refusé", subject, error.message);
    return !error;
  } catch (e) {
    console.error("[mini] e-mail", subject, e instanceof Error ? e.message : String(e));
    return false;
  }
}
const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
export const COMMENT_ARRETER = "Tu l’arrêtes quand tu veux, en deux touchers : clikme.fr, « Moi », « Mon compte », « Mon abonnement ». Tu gardes alors tes crédits et tes Mini-moi.";
export async function confirmerAbo(a: Abo, renonce: string): Promise<void> {
  const quand = new Date(renonce).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
  const f = formuleDe(a.formule)!;
  await ecrireA(a.email, `Ton abonnement ${MARQUE}`, [
    `Merci ! Ton abonnement sur clikme.fr a commencé : ${filmsEnMots(f.credits)} (${f.credits} crédits), et le nouveau Mini-moi, chaque mois.`,
    `Prix : ${prixFormule(f)} par mois, TVA comprise. Prochain paiement le ${jour(a.jusqua)}, puis chaque mois jusqu’à ce que tu arrêtes. Un e-mail te prévient trois jours avant.`,
    COMMENT_ARRETER,
    `Tu changes d’avis ? Pendant 14 jours, on arrête tout et on te rembourse ce qui n’a pas servi : renonce sur ${PAGE_RENONCER}, ou réponds à cet e-mail.`,
    `Le ${quand}, avant de payer, tu as demandé à avoir tes crédits tout de suite, et tu as reconnu perdre ton délai de 14 jours pour chaque crédit qui a servi : il n’est plus remboursé. Tu as indiqué avoir 18 ans ou plus.`,
    "Garde cet e-mail : c’est la confirmation de ton abonnement.",
  ]);
}

/** 🌙 Chaque nuit : les mois qui viennent de commencer donnent leurs crédits, et ceux qui vont être payés sont annoncés trois jours avant. */
export async function veillerSurLesAbos(supabase: Supabase, o: { fin: number }): Promise<{ relus: number; prevenus: number; reste: boolean }> {
  let [relus, prevenus] = [0, 0];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(ABOS, { limit: 1000, offset });
    if (error) throw new Error("les abonnements ne se lisent pas");
    for (const { name } of data ?? []) {
      if (Date.now() > o.fin) return { relus, prevenus, reste: true };
      const carnet = name.replace(/\.json$/, "");
      const connu = await lireAbo(supabase, carnet);
      // (un passage par jour : à moins de quatre jours, il en reste au moins trois)
      const bientot = (a: Abo) => Date.parse(a.jusqua) - Date.now() < 4 * UN_JOUR;
      if (!enCours(connu) || !(bientot(connu) || connu.attend || connu.statut !== "active")) continue;
      const a = await relireAbo(supabase, carnet, true);
      relus++;
      if (!enCours(a) || a.statut !== "active" || a.finPrevue || !bientot(a) || a.prevenu === a.jusqua) continue;
      const parti = await ecrireA(a.email, `${prixFormule(formuleDe(a.formule)!)} le ${jour(a.jusqua)}`, [`Ton abonnement clikme.fr continue : ${prixFormule(formuleDe(a.formule)!)} seront pris le ${jour(a.jusqua)}, TVA comprise.`, COMMENT_ARRETER]);
      if (parti) {
        await ranger(supabase, carnet, { ...a, prevenu: a.jusqua });
        prevenus++;
      }
    }
    if ((data ?? []).length < 1000) return { relus, prevenus, reste: false };
  }
}
