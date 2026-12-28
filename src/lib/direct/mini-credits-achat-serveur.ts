/**
 * 🪙 ACHETER DES CRÉDITS (lot 3 du monde à deux, `docs/univers/album.md` § 22) : un premier film à 2 €, puis par 5 ou par 10 € (0,25 € TTC
 * l'un), par Stripe Checkout, sans webhook, comme les Mini-moi (`mini-achat-serveur.ts`). La commande attend sous `mini/_commandes-credits/<id>.json` ; au retour
 * (`/m/credits`), ou à la lecture suivante de ses crédits s'il a fermé la page trop tôt, on demande à Stripe si elle est payée. Les
 * crédits d'une commande n'arrivent qu'une fois (`mini-credits-serveur.ts`). Son lien privé ne part jamais chez Stripe.
 */
import { randomBytes } from "node:crypto";
import { MARQUE } from "@/lib/marque";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, depotDans } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { lireCarnet } from "./mini-clikme-serveur";
import { aboOuvert, commencerAbo, confirmerAbo, couperAbo, enCours, relireAbo } from "./mini-abo-serveur";
import { ajouterCredits, compte } from "./mini-credits-serveur";
import { ageDuMois } from "./mini-lettres";
import { CREDIT_CENTIMES, achatPossible, enCredits, enEuros, filmsEnMots, formuleDe, type CleFormule } from "./mini-film";
import { MONDE_OUVERT } from "./mini-monde";
import { PAGE_RENONCER } from "./mini-retractation";
import { ID_COMMANDE, leStripe, venteProOuverte } from "./serie-pro-paiement-serveur";
import { TVA_POURCENT } from "./serie-pro";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
type Commande = { carnet: string; credits: number; centimes: number; /** 📅 un abonnement, pas un achat */ formule?: CleFormule; le: string; accord: "majeur" | "parent"; /** « tout de suite : un crédit servi n'est plus remboursable » : quand il l'a coché (absent des commandes d'avant le 26 déc. 2026) */ renonce?: string; /** la conversation où il était : il y revient */ ami?: string; /** 🔓 ce qu'il allait prendre dans la boutique (`#prendre-heros`), ou la conversation où il offrait (`#reponse-…`) */ pour?: string; session?: string; paye?: string };
const oui = (pour: unknown) => (typeof pour === "string" && /^(prendre-[a-z]{2,12}(-tous)?|reponse-[a-f0-9]{8,64}|boutique|mini-[a-f0-9]{16}|creer-mini)$/.test(pour) ? { pour } : {});
const COMMANDES = "mini/_commandes-credits";
/** Une page de paiement Stripe s'éteint toute seule au bout d'un jour. */
const ATTENTE_MAX = 25 * 3_600_000;
const attente = (carnet: string) => `${COMMANDES}/attente/${carnet}`;

const ranger = async (supabase: Supabase, id: string, c: Commande) => {
  if (!(await depotDans(supabase, COMMANDES).ecrire(`${id}.json`, Buffer.from(JSON.stringify(c)), "application/json"))) throw new Error("commande refusée par le stockage");
};
async function lireCommande(supabase: Supabase, id: string): Promise<Commande | null> {
  if (!ID_COMMANDE.test(id)) return null;
  const b = await depotDans(supabase, COMMANDES).lire(`${id}.json`).catch(() => null);
  try {
    return b ? (JSON.parse(b.toString("utf8")) as Commande) : null;
  } catch {
    return null;
  }
}

/** 💳 La page de paiement. */
export async function acheterCredits(supabase: Supabase, c: Carnet, o: { ami: unknown; pour?: unknown; credits: unknown; accord: unknown; renonce: boolean; origine: string }): Promise<{ url: string } | Refus> {
  if (!MONDE_OUVERT) return { erreur: "Pas encore ouvert.", statut: 409 };
  if (!venteProOuverte()) return { erreur: "Le paiement n’est pas encore ouvert.", statut: 503 };
  const credits = Number(o.credits);
  if (o.accord !== "majeur" && o.accord !== "parent") return { erreur: "Avant 18 ans, il faut l’accord d’un parent.", statut: 400 };
  if (!o.renonce) return { erreur: "Coche la case pour les avoir tout de suite.", statut: 400 };
  // (un achat payé dont il n'est pas revenu compte aussi)
  await rattraperCredits(supabase, c).catch(() => undefined);
  if (!achatPossible(credits, !(await compte(supabase, c.id)).achete)) return { erreur: "Choisis 5 € ou 10 € de crédits.", statut: 400 };
  const id = randomBytes(8).toString("hex");
  const le = new Date().toISOString();
  const commande: Commande = { carnet: c.id, credits, centimes: credits * CREDIT_CENTIMES, le, renonce: le, accord: o.accord, ami: c.amis?.find((x) => x.id === o.ami)?.id, ...oui(o.pour) };
  await ranger(supabase, id, commande);
  try {
    const session = await (
      await leStripe()
    ).checkout.sessions.create({
      mode: "payment",
      line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: commande.centimes, product_data: { name: `${credits} crédits ${MARQUE}`, description: `${filmsEnMots(credits)} · sans date limite · remboursés sous 14 jours s’ils ne servent pas · TVA ${TVA_POURCENT} % comprise` } } }],
      success_url: `${o.origine}/m/credits?commande=${id}`,
      cancel_url: `${o.origine}/m/credits?annule=1`,
      metadata: { quoi: "mini-credits", commande: id },
    });
    if (!session.url) return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
    await ranger(supabase, id, { ...commande, session: session.id });
    await depotDans(supabase, attente(c.id)).ecrire(`${id}.json`, Buffer.from(JSON.stringify({ le: commande.le })), "application/json");
    return { url: session.url };
  } catch (e) {
    console.warn("[mini] paiement des crédits", e instanceof Error ? e.message : String(e));
    return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
  }
}

/** 📅 La page de paiement d'un abonnement (`mini-abo-serveur.ts`) : la même commande, reconduite chaque mois. */
export async function sAbonner(supabase: Supabase, c: Carnet, o: { ami: unknown; pour?: unknown; formule: unknown; accord: unknown; renonce: boolean; origine: string }): Promise<{ url: string } | Refus> {
  if (!MONDE_OUVERT || !aboOuvert()) return { erreur: "Pas encore ouvert.", statut: 409 };
  const f = formuleDe(o.formule);
  if (!f) return { erreur: "Quel abonnement ?", statut: 400 };
  if (o.accord !== "majeur" || (ageDuMois(c.naissance) ?? 18) < 18) return { erreur: "L’abonnement s’ouvre à 18 ans.", statut: 403 };
  if (!o.renonce) return { erreur: "Coche la case pour les avoir tout de suite.", statut: 400 };
  await rattraperCredits(supabase, c).catch(() => undefined);
  if (enCours(await relireAbo(supabase, c.id))) return { erreur: "Tu es déjà abonné.", statut: 409 };
  const id = randomBytes(8).toString("hex");
  const le = new Date().toISOString();
  const commande: Commande = { carnet: c.id, formule: f.cle, credits: f.credits, centimes: f.centimes, le, renonce: le, accord: "majeur", ami: c.amis?.find((x) => x.id === o.ami)?.id, ...oui(o.pour) };
  try {
    // (une page de paiement restée ouverte ailleurs ne doit pas l'abonner deux fois)
    await fermerCommandes(supabase, c.id);
    await ranger(supabase, id, commande);
    const session = await (
      await leStripe()
    ).checkout.sessions.create({
      mode: "subscription",
      line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: f.centimes, recurring: { interval: "month" }, product_data: { name: `Abonnement ${MARQUE}`, description: `${filmsEnMots(f.credits)}, et le nouveau Mini-moi, chaque mois · tu arrêtes quand tu veux · TVA ${TVA_POURCENT} % comprise` } } }],
      subscription_data: { metadata: { quoi: "mini-abonnement", commande: id } },
      success_url: `${o.origine}/m/credits?commande=${id}`,
      cancel_url: `${o.origine}/m/credits?annule=1`,
      metadata: { quoi: "mini-abonnement", commande: id },
    });
    if (!session.url) return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
    await ranger(supabase, id, { ...commande, session: session.id });
    await depotDans(supabase, attente(c.id)).ecrire(`${id}.json`, Buffer.from(JSON.stringify({ le })), "application/json");
    return { url: session.url };
  } catch (e) {
    console.warn("[mini] paiement de l’abonnement", e instanceof Error ? e.message : String(e));
    return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
  }
}
/**
 * 🚪 Ses pages d'abonnement encore ouvertes se ferment ; celle qu'il vient de payer (`effacer` : son petit ClikMe s'en va) s'arrête aussi.
 * Une panne de Stripe se voit : sans lui, on ne sait pas s'il va payer.
 */
export async function fermerCommandes(supabase: Supabase, carnet: string, effacer = false): Promise<void> {
  const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(attente(carnet), { limit: 100 });
  if (error) throw new Error("les commandes ne se lisent pas");
  for (const { name } of data ?? []) {
    const o = await lireCommande(supabase, name.replace(/\.json$/, ""));
    if (o?.formule && o.session) {
      const stripe = await leStripe();
      const se = await stripe.checkout.sessions.retrieve(o.session);
      const sub = typeof se.subscription === "string" ? se.subscription : se.subscription?.id;
      if (sub && effacer) await couperAbo(sub);
      else if (se.status === "open") await stripe.checkout.sessions.expire(o.session);
    }
    if (effacer) await depotDans(supabase, attente(carnet)).effacer(name).catch(() => undefined);
  }
}

/** ✉️ La confirmation écrite de son achat, à l'adresse donnée à Stripe (son lien privé n'y est pas). */
async function confirmer(o: Commande, to: string): Promise<void> {
  const key = String(process.env.RESEND_API_KEY || "").trim();
  if (!to || !key) return void console.warn("[mini] confirmation de crédits non envoyée : adresse ou réglage absent");
  const lignes = [
    `Merci ! Tu as acheté ${enCredits(o.credits)} sur clikme.fr.`,
    `Prix : ${enEuros(o.credits)}, TVA ${TVA_POURCENT} % comprise, payé une fois, sans abonnement.`,
    "Un film de 8 secondes prend 6 crédits, ou 9 en haute qualité ; un Mini-moi de plus, 12. Ils n’ont pas de date limite. Si un film rate, ses crédits te sont rendus.",
    `Tu changes d’avis ? Pendant 14 jours, on te rembourse les crédits qui n’ont pas servi : renonce sur ${PAGE_RENONCER}, ou réponds à cet e-mail.`,
    ...(o.renonce ? [`Le ${new Date(o.renonce).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" })}, avant de payer, tu as demandé à les avoir tout de suite, et tu as reconnu perdre ton délai de 14 jours pour chaque crédit qui a servi : il n’est plus remboursé.`] : []),
    o.accord === "parent" ? "Tu as indiqué avoir moins de 18 ans et l’accord d’un parent. Si ce n’est pas le cas, un parent peut répondre à cet e-mail." : "Tu as indiqué avoir 18 ans ou plus.",
    "Garde cet e-mail : c’est la confirmation de ton achat.",
  ];
  try {
    const { Resend } = await import("resend");
    const { error } = await new Resend(key).emails.send({ from: String(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>").trim(), to, subject: `Tes crédits ${MARQUE}`, text: lignes.join("\n\n"), html: lignes.map((l) => `<p>${l}</p>`).join("") });
    if (error) console.error("[mini] confirmation de crédits refusée", error.message);
  } catch (e) {
    console.error("[mini] confirmation de crédits", e instanceof Error ? e.message : String(e));
  }
}

/** ✓ Stripe dit que c'est payé : ses crédits arrivent, une seule fois. */
export async function verifierAchatCredits(supabase: Supabase, id: string): Promise<{ credits: number; formule?: CleFormule; ami?: string; pour?: string } | { erreur: string }> {
  const o = await lireCommande(supabase, id);
  if (!o?.session) return { erreur: "Paiement introuvable." };
  const recu = { credits: o.credits, ...(o.formule ? { formule: o.formule } : {}), ami: o.ami, pour: o.pour };
  if (o.paye) return recu;
  let email = "";
  let sub: string | undefined;
  try {
    const se = await (await leStripe()).checkout.sessions.retrieve(o.session);
    if (se.metadata?.commande !== id || se.metadata?.quoi !== (o.formule ? "mini-abonnement" : "mini-credits")) return { erreur: "Paiement introuvable." };
    if (se.payment_status !== "paid") return { erreur: "Le paiement n’est pas passé. Rien n’a été débité." };
    email = se.customer_details?.email ?? "";
    sub = typeof se.subscription === "string" ? se.subscription : se.subscription?.id;
  } catch {
    return { erreur: "On n’a pas pu vérifier ton paiement. Reviens dans un instant : rien n’est perdu." };
  }
  if (!(await lireCarnet(supabase, o.carnet))) return { erreur: "Ton petit ClikMe a été effacé." };
  if (o.formule) {
    if (!sub) return { erreur: "Paiement introuvable." };
    try {
      const a = await commencerAbo(supabase, o.carnet, sub, o.formule, email);
      await ranger(supabase, id, { ...o, paye: new Date().toISOString() });
      await depotDans(supabase, attente(o.carnet)).effacer(`${id}.json`).catch(() => undefined);
      await confirmerAbo(a, o.renonce ?? o.le);
    } catch (e) {
      console.warn("[mini] abonnement pas noté", e instanceof Error ? e.message : String(e));
      return { erreur: "On n’a pas pu vérifier ton paiement. Reviens dans un instant : rien n’est perdu." };
    }
    return recu;
  }
  const premier = await ajouterCredits(supabase, o.carnet, `achat-${id}`, o.credits, { centimes: o.centimes, accord: o.accord });
  await ranger(supabase, id, { ...o, paye: new Date().toISOString() });
  await depotDans(supabase, attente(o.carnet)).effacer(`${id}.json`).catch(() => undefined);
  if (premier) await confirmer(o, email);
  return recu;
}

/** 🔄 Il a payé puis fermé la page avant le retour : on le retrouve dès qu'il regarde ses crédits. */
export async function rattraperCredits(supabase: Supabase, c: Carnet): Promise<void> {
  const { data } = await supabase.storage.from(SEAU_FIGURINES).list(attente(c.id), { limit: 20 });
  await Promise.all(
    (data ?? []).map(async ({ name }) => {
      const id = name.replace(/\.json$/, "");
      const r = await verifierAchatCredits(supabase, id).catch(() => null);
      const o = r && "erreur" in r ? await lireCommande(supabase, id) : null;
      if (o && Date.now() - Date.parse(o.le) > ATTENTE_MAX) await depotDans(supabase, attente(c.id)).effacer(name).catch(() => undefined);
    }),
  );
}
