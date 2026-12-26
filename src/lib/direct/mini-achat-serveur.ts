/**
 * 💳 LE PETIT CLIKME — OUVRIR UN CADENAS EN PAYANT (lot MC4, `docs/univers/mini-clikme.md` § 3.7) : 2,99 € un Mini-moi (ou lui, son Ange et son Démon d'un coup), 9,90 €
 * tous ceux qui restent, une fois, à lui pour toujours. Par Stripe Checkout, sans webhook, comme ClikMe Pro.
 *
 * La commande attend sous `mini/_commandes/<id>.json`, avec le numéro de la session Stripe : au retour (`/m/paye`), ou à sa
 * visite suivante s'il a fermé la page trop tôt, on demande à Stripe si elle est payée. Son lien privé ne part jamais chez Stripe.
 */
import { randomBytes } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { MARQUE } from "@/lib/marque";
import { depotDans } from "./ma-figurine-serveur";
import { estRoleMini, estRoleRire, prixDe, rireFermes, lotDe, mouvementMini, mouvementsFermes, nomLot, rolesFermes, roleMini, tousAuPrix, type Carnet, type MouvementMini, type RoleMini } from "./mini-clikme";
import { garderEssai } from "./mini-rire-serveur";
import { garderParEmail } from "./mini-compte-serveur";
import { ecrireCarnet, lireCarnet } from "./mini-clikme-serveur";
import { ID_COMMANDE, leStripe, venteProOuverte } from "./serie-pro-paiement-serveur";
import { TVA_POURCENT } from "./serie-pro";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
type Commande = { carnet: string; roles: RoleMini[]; mouvement?: MouvementMini; centimes: number; le: string; /** « tout de suite, je renonce aux 14 jours » : quand il l'a coché */ renonce: string; /** « J'ai 18 ans » ou « un parent est d'accord » : ce qu'il a répondu avant de payer */ accord: AccordAchat; session?: string };
export type AccordAchat = "majeur" | "parent";
const COMMANDES = "mini/_commandes";
/** Une page de paiement Stripe s'éteint toute seule au bout d'un jour. */
const ATTENTE_MAX = 25 * 3_600_000;

export const venteMiniOuverte = () => venteProOuverte();

const ranger = async (supabase: Supabase, id: string, c: Commande) => {
  if (!(await depotDans(supabase, COMMANDES).ecrire(`${id}.json`, Buffer.from(JSON.stringify(c)), "application/json"))) throw new Error("commande refusée par le stockage");
};
async function lireCommande(supabase: Supabase, id: string): Promise<Commande | null> {
  if (!ID_COMMANDE.test(id)) return null;
  const b = await depotDans(supabase, COMMANDES)
    .lire(`${id}.json`)
    .catch(() => null);
  try {
    const o = JSON.parse(b?.toString("utf8") || "null") as Commande | null;
    return o?.carnet ? o : null;
  } catch {
    return null;
  }
}

/** 💳 La page de paiement (`tous` : tous ses rôles encore fermés, celui qu'il a touché d'abord). */
export async function acheterMini(supabase: Supabase, c: Carnet, o: { role: unknown; tous: boolean; renonce: boolean; accord: unknown; origine: string }): Promise<Resultat<{ url: string }>> {
  if (!venteMiniOuverte()) return { erreur: "Le paiement n’est pas encore ouvert.", statut: 503 };
  if (c.billet?.dort) return { erreur: "Ton Mini-moi doit d’abord se réveiller au comptoir.", statut: 409 };
  const fermes: RoleMini[] = estRoleRire(o.role) ? rireFermes(c) : rolesFermes(c);
  const mouvement = mouvementMini(o.role)?.cle;
  if (mouvement ? !mouvementsFermes(c).includes(mouvement) : !estRoleMini(o.role) || !fermes.includes(o.role)) return { erreur: "Il est déjà à toi.", statut: 409 };
  // (🐣 ses tout premiers, sans avis chez un pro : le trio, pas un mouvement)
  const premier = !Object.keys(c.roles).length;
  if (premier && (o.tous || mouvement || estRoleRire(o.role))) return { erreur: "Choisis-en un.", statut: 400 };
  if (o.tous && (mouvement || !tousAuPrix(fermes))) return { erreur: "Choisis-en un.", statut: 400 };
  if (o.accord !== "majeur" && o.accord !== "parent") return { erreur: "Avant 18 ans, il faut l’accord d’un parent.", statut: 400 };
  if (!o.renonce) return { erreur: "Coche la case pour l’avoir tout de suite.", statut: 400 };
  const role = o.role as RoleMini;
  const roles = mouvement ? [] : o.tous ? [role, ...fermes.filter((r) => r !== role)] : lotDe(fermes, role, premier);
  const centimes = prixDe(mouvement ?? role, o.tous);
  const id = randomBytes(8).toString("hex");
  const le = new Date().toISOString();
  const commande: Commande = { carnet: c.id, roles, ...(mouvement ? { mouvement } : {}), centimes, le, renonce: le, accord: o.accord };
  await ranger(supabase, id, commande);
  try {
    const session = await (
      await leStripe()
    ).checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: centimes,
            product_data: { name: mouvement ? `Mouvement : ${mouvementMini(mouvement)!.nom}` : roles.length > 1 ? `${roles.length} Mini-moi : ${roles.map((r) => roleMini(r).nom).join(", ")}` : `Mini-moi : ${roleMini(role).nom}`, description: `Payé une fois, à toi pour toujours · fabriqué tout de suite, sans délai de rétractation · TVA ${TVA_POURCENT} % comprise` },
          },
        },
      ],
      success_url: `${o.origine}/m/paye?commande=${id}`,
      cancel_url: `${o.origine}/m/paye?annule=1`,
      metadata: { quoi: "mini-clikme", commande: id },
    });
    if (!session.url) return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
    await ranger(supabase, id, { ...commande, session: session.id });
    await ecrireCarnet(supabase, { ...c, commandes: [...(c.commandes ?? []), { id, le }].slice(-10) });
    return { url: session.url };
  } catch (e) {
    console.warn("[mini] paiement", e instanceof Error ? e.message : String(e));
    return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
  }
}

/**
 * ✉️ La confirmation écrite de son achat, partie AVANT que son Mini-moi se fabrique : sans elle, la loi lui garde ses 14 jours
 * même s'il a coché la case (code de la consommation, L. 221-13 et L. 221-28, 13°). À l'adresse qu'il a donnée à Stripe ; son
 * lien privé n'y est pas. Rend l'heure d'envoi, ou rien.
 */
async function confirmerParEmail(commande: Commande, to: string): Promise<string | undefined> {
  const key = String(process.env.RESEND_API_KEY || "").trim();
  if (!to || !key) return void console.warn("[mini] confirmation d’achat non envoyée : adresse ou réglage absent");
  const quoi = commande.mouvement ? `le mouvement « ${mouvementMini(commande.mouvement)!.nom} »` : commande.roles.length > 1 ? `${commande.roles.length} Mini-moi (${nomLot(commande.roles)})` : `le Mini-moi « ${roleMini(commande.roles[0]).nom} »`;
  const quand = new Date(commande.renonce).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
  const lignes = [
    `Merci ! Tu as acheté ${quoi} sur clikme.fr.`,
    `Prix : ${(commande.centimes / 100).toFixed(2).replace(".", ",")} €, TVA ${TVA_POURCENT} % comprise, payé une fois, sans abonnement.`,
    `Le ${quand}, avant de payer, tu as demandé à l’avoir tout de suite, et tu as reconnu perdre ainsi ton délai de 14 jours pour changer d’avis.`,
    commande.accord === "parent" ? "Tu as indiqué avoir moins de 18 ans et l’accord d’un parent. Si ce n’est pas le cas, un parent peut répondre à cet e-mail." : "Tu as indiqué avoir 18 ans ou plus.",
    "Sur un autre téléphone, retrouve ton Mini-moi sur clikme.fr, « J’ai déjà un Mini-moi », avec cette adresse e-mail.",
    "Un souci ? Réponds à cet e-mail. Garde-le : c’est la confirmation de ton achat.",
  ];
  try {
    const { Resend } = await import("resend");
    const { error } = await new Resend(key).emails.send({
      from: String(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>").trim(),
      to,
      subject: `Ton achat sur ${MARQUE}`,
      text: lignes.join("\n\n"),
      html: lignes.map((l) => `<p>${l}</p>`).join(""),
    });
    if (!error) return new Date().toISOString();
    console.error("[mini] confirmation d’achat refusée", error.message);
  } catch (e) {
    console.error("[mini] confirmation d’achat", e instanceof Error ? e.message : String(e));
  }
}

/** ✓ Stripe dit que c'est payé : c'est noté dans son carnet (une seule fois). Les rôles se fabriquent quand il les ouvre. */
export async function verifierAchatMini(supabase: Supabase, id: string): Promise<{ roles: RoleMini[]; mouvement?: MouvementMini } | { erreur: string }> {
  const commande = await lireCommande(supabase, id);
  if (!commande?.session) return { erreur: "Paiement introuvable." };
  let email = "";
  try {
    const se = await (await leStripe()).checkout.sessions.retrieve(commande.session);
    if (se.metadata?.commande !== id || se.metadata?.quoi !== "mini-clikme") return { erreur: "Paiement introuvable." };
    if (se.payment_status !== "paid") return { erreur: "Le paiement n’est pas passé. Rien n’a été débité." };
    email = se.customer_details?.email ?? "";
  } catch {
    return { erreur: "On n’a pas pu vérifier ton paiement. Rouvre ton Mini-moi dans un instant : rien n’est perdu." };
  }
  const c = await lireCarnet(supabase, commande.carnet);
  if (!c) return { erreur: "Ton petit ClikMe a été effacé." };
  if (!c.achats?.some((a) => a.commande === id)) {
    const confirme = await confirmerParEmail(commande, email);
    const achat = { commande: id, roles: commande.roles, ...(commande.mouvement ? { mouvement: commande.mouvement } : {}), centimes: commande.centimes, le: new Date().toISOString(), accord: commande.accord, ...(confirme ? { confirme } : {}) };
    // (🔑 l'e-mail du paiement garde son petit ClikMe, s'il n'en a pas encore donné : sans lui, un téléphone perdu, c'est un achat perdu)
    const avecCompte = await garderParEmail(supabase, c, email).catch(() => c);
    await ecrireCarnet(supabase, { ...avecCompte, achats: [...(c.achats ?? []), achat], ...garderEssai(c, commande.roles), commandes: (c.commandes ?? []).filter((x) => x.id !== id) });
  }
  return { roles: commande.roles, ...(commande.mouvement ? { mouvement: commande.mouvement } : {}) };
}

/** 🔄 Il a payé puis fermé la page avant le retour : on le retrouve à sa visite suivante. */
export async function rattraperAchats(supabase: Supabase, c: Carnet): Promise<Carnet> {
  if (!c.commandes?.length || !venteMiniOuverte()) return c;
  for (const x of c.commandes) await verifierAchatMini(supabase, x.id).catch(() => undefined);
  const frais = (await lireCarnet(supabase, c.id)) ?? c;
  const reste = (frais.commandes ?? []).filter((x) => Date.now() - Date.parse(x.le) < ATTENTE_MAX);
  if (reste.length === (frais.commandes ?? []).length) return frais;
  const net = { ...frais, commandes: reste };
  await ecrireCarnet(supabase, net);
  return net;
}
