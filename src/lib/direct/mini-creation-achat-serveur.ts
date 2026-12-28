/**
 * 💶 PAYER SON MINI-MOI INVENTÉ (`docs/univers/onglet-mini-moi.md`) : 9,99 €, une fois, par Stripe Checkout, sans webhook, comme les crédits
 * (`mini-credits-achat-serveur.ts`). L'idée est déjà vérifiée ; la commande et le Mini-moi portent le même identifiant : payé, il naît une
 * seule fois. S'il ne sort jamais (trois prises ratées), il est remboursé tout seul. Son lien privé ne part jamais chez Stripe.
 */
import { MARQUE } from "@/lib/marque";
import type { createAdminClient } from "@/lib/supabase/admin";
import { depotDans, ecrireJson } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { lireCarnet, nouvelId } from "./mini-clikme-serveur";
import { PRIX_CREATION_CENTIMES } from "./mini-crees";
import { complet, lireCree, lireIdee, lireJsonDe, naitreCree, nomsDe, offertes, type Idee, type Refus } from "./mini-crees-serveur";
import { TVA_POURCENT } from "./serie-pro";
import { ID_COMMANDE, leStripe, venteProOuverte } from "./serie-pro-paiement-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
type Commande = { carnet: string; idee: Idee; centimes: number; le: string; accord: "majeur" | "parent"; renonce: string; session?: string; paye?: string };
const COMMANDES = "mini/_commandes-crees";
const ATTENTE_MAX = 25 * 3_600_000;
const attente = (carnet: string) => `${COMMANDES}/attente/${carnet}`;
const PANNE = { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
const euros = (centimes: number) => `${(centimes / 100).toFixed(2).replace(".", ",")} €`;

const ranger = async (supabase: Supabase, id: string, o: Commande) => {
  if (!(await ecrireJson(supabase, `${COMMANDES}/${id}.json`, o))) throw new Error("commande refusée par le stockage");
};
const lireCommande = async (supabase: Supabase, id: string) => (ID_COMMANDE.test(id) ? lireJsonDe<Commande>(supabase, `${COMMANDES}/${id}.json`) : null);

/** 💳 La page de paiement ; ou, pour le propriétaire qui essaie, son Mini-moi tout de suite (`id`). */
export async function creerSonMini(supabase: Supabase, c: Carnet, o: { idee: unknown; accord: unknown; renonce: boolean; origine: string }): Promise<{ url: string } | { id: string } | Refus> {
  const idee = await lireIdee(supabase, c, o.idee);
  if (!idee) return { erreur: "Ton idée n’est plus là. Écris-la encore une fois.", statut: 404 };
  if (await complet(supabase)) return { erreur: "Le studio est plein aujourd’hui. Reviens demain !", statut: 429 };
  if (await offertes(supabase, c)) return { id: (await naitreCree(supabase, c, { ...idee, id: nouvelId(16), par: c.prenom })).id };
  if (!venteProOuverte()) return { erreur: "Le paiement n’est pas encore ouvert.", statut: 503 };
  if (o.accord !== "majeur" && o.accord !== "parent") return { erreur: "Avant 18 ans, il faut l’accord d’un parent.", statut: 400 };
  if (!o.renonce) return { erreur: "Coche la case pour l’avoir tout de suite.", statut: 400 };
  const id = nouvelId(16);
  const le = new Date().toISOString();
  const commande: Commande = { carnet: c.id, idee, centimes: PRIX_CREATION_CENTIMES, le, accord: o.accord, renonce: le };
  await ranger(supabase, id, commande);
  try {
    const session = await (
      await leStripe()
    ).checkout.sessions.create({
      mode: "payment",
      line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: commande.centimes, product_data: { name: `Mon Mini-moi : ${idee.nom}`, description: `Payé une fois, à toi pour toujours · fabriqué tout de suite, sans délai de rétractation · TVA ${TVA_POURCENT} % comprise` } } }],
      success_url: `${o.origine}/m/paye?mini=${id}`,
      cancel_url: `${o.origine}/m/paye?annule=1`,
      metadata: { quoi: "mini-creation", commande: id },
    });
    if (!session.url) return PANNE;
    await ranger(supabase, id, { ...commande, session: session.id });
    await ecrireJson(supabase, `${attente(c.id)}/${id}.json`, { le });
    return { url: session.url };
  } catch (e) {
    console.warn("[mini] paiement d’une création", e instanceof Error ? e.message : String(e));
    return PANNE;
  }
}

/** ✉️ La confirmation écrite, AVANT la fabrication : sans elle, la loi lui garde ses 14 jours même s'il a coché la case. */
async function confirmer(o: Commande, to: string): Promise<void> {
  const key = String(process.env.RESEND_API_KEY || "").trim();
  if (!to || !key) return void console.warn("[mini] confirmation de création non envoyée : adresse ou réglage absent");
  const quand = new Date(o.renonce).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
  const lignes = [
    "Merci ! Tu as créé ton Mini-moi sur clikme.fr.",
    `Prix : ${euros(o.centimes)}, TVA ${TVA_POURCENT} % comprise, payé une fois, sans abonnement.`,
    `Le ${quand}, avant de payer, tu as demandé à l’avoir tout de suite, et tu as reconnu perdre ainsi ton délai de 14 jours pour changer d’avis.`,
    "Si on n’arrive pas à le fabriquer, tu es remboursé, sans rien demander.",
    o.accord === "parent" ? "Tu as indiqué avoir moins de 18 ans et l’accord d’un parent. Si ce n’est pas le cas, un parent peut répondre à cet e-mail." : "Tu as indiqué avoir 18 ans ou plus.",
    "Un souci ? Réponds à cet e-mail. Garde-le : c’est la confirmation de ton achat.",
  ];
  try {
    const { Resend } = await import("resend");
    const { error } = await new Resend(key).emails.send({ from: String(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>").trim(), to, subject: `Ton Mini-moi ${MARQUE}`, text: lignes.join("\n\n"), html: lignes.map((l) => `<p>${l}</p>`).join("") });
    if (error) console.error("[mini] confirmation de création refusée", error.message);
  } catch (e) {
    console.error("[mini] confirmation de création", e instanceof Error ? e.message : String(e));
  }
}

/** ✓ Stripe dit que c'est payé : il naît, une seule fois. Il se tourne ensuite (`avancer`). */
export async function verifierCreation(supabase: Supabase, id: string): Promise<{ id: string } | { erreur: string }> {
  const o = await lireCommande(supabase, id);
  if (!o?.session) return { erreur: "Paiement introuvable." };
  if (o.paye && (await lireCree(supabase, id))) return { id };
  let email = "";
  try {
    const se = await (await leStripe()).checkout.sessions.retrieve(o.session);
    if (se.metadata?.commande !== id || se.metadata?.quoi !== "mini-creation") return { erreur: "Paiement introuvable." };
    if (se.payment_status !== "paid") return { erreur: "Le paiement n’est pas passé. Rien n’a été débité." };
    email = se.customer_details?.email ?? "";
  } catch {
    return { erreur: "On n’a pas pu vérifier ton paiement. Reviens dans un instant : rien n’est perdu." };
  }
  const c = await lireCarnet(supabase, o.carnet);
  if (!c) {
    await rembourserCreation(supabase, id);
    return { erreur: "Ton petit ClikMe a été effacé. Tu es remboursé." };
  }
  if (!o.paye) await confirmer(o, email);
  await naitreCree(supabase, c, { ...o.idee, id, par: c.prenom, commande: id });
  await ranger(supabase, id, { ...o, paye: new Date().toISOString() });
  await depotDans(supabase, attente(o.carnet)).effacer(`${id}.json`).catch(() => undefined);
  return { id };
}
/** 🔄 Il a payé puis fermé la page : on le retrouve quand il ouvre l'onglet. */
export async function rattraperCreations(supabase: Supabase, c: Carnet): Promise<void> {
  for (const nom of await nomsDe(supabase, attente(c.id), 20)) {
    const id = nom.replace(/\.json$/, "");
    const r = await verifierCreation(supabase, id).catch(() => null);
    const o = r && "erreur" in r ? await lireCommande(supabase, id) : null;
    if (o && Date.now() - Date.parse(o.le) > ATTENTE_MAX) await depotDans(supabase, attente(c.id)).effacer(nom).catch(() => undefined);
  }
}
/** 💛 Remboursé, une seule fois (la clé d'idempotence de Stripe). Une panne remonte : on réessaiera. */
export async function rembourserCreation(supabase: Supabase, id: string): Promise<void> {
  const o = await lireCommande(supabase, id);
  if (!o?.session) return;
  const stripe = await leStripe();
  const se = await stripe.checkout.sessions.retrieve(o.session);
  const intention = typeof se.payment_intent === "string" ? se.payment_intent : se.payment_intent?.id;
  if (!intention) throw new Error(`remboursement impossible : ${id}`);
  await stripe.refunds.create({ payment_intent: intention }, { idempotencyKey: `mini-creation-${id}` });
}
