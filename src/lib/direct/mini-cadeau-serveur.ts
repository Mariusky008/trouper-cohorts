/**
 * 🎁 OFFRIR SON MINI-MOI À UN AMI SANS COMPTE (`docs/univers/album.md` § 25) : 2,99 €, par Stripe Checkout, sans webhook, comme les
 * Mini-moi (`mini-achat-serveur.ts`). Payé, un code gratuit (`mini-codes-serveur.ts`) est créé pour l'ami : son lien le porte déjà, il
 * n'a rien à taper. Il ne sert qu'une fois, et ouvre ce que 2,99 € ouvrent.
 *
 * La commande attend sous `mini/_commandes-cadeaux/<id>.json` ; `<id>-code.json` : son code, écrit une seule fois. Au retour
 * (`/m/cadeau`), ou à la visite suivante de celui qui offre, on demande à Stripe si elle est payée.
 */
import { randomBytes } from "node:crypto";
import { MARQUE } from "@/lib/marque";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, ecrireJson, lireJson } from "./ma-figurine-serveur";
import { PRIX_MINI_CENTIMES, codeLisible, deQui, type Carnet } from "./mini-clikme";
import { codePris, codeOffert, unCode } from "./mini-codes-serveur";
import { venteMiniOuverte } from "./mini-achat-serveur";
import { ID_COMMANDE, leStripe } from "./serie-pro-paiement-serveur";
import { TVA_POURCENT } from "./serie-pro";

type Supabase = ReturnType<typeof createAdminClient>;
type Refus = { erreur: string; statut: number };
/** `lettre` : l'empreinte de leur conversation ; `pour` : le prénom de l'ami. */
type Commande = { carnet: string; de: string; lettre: string; pour: string; centimes: number; le: string; /** « dès qu'il s'en sert, je perds mes 14 jours » : quand il l'a coché */ renonce: string; accord: "majeur" | "parent"; session?: string };
/** Ce que garde celui qui l'a offert, avec la lettre (`lettres.json`). */
export type Cadeau = { commande: string; le: string; /** payé */ code?: string };
const COMMANDES = "mini/_commandes-cadeaux";
/** Une page de paiement Stripe s'éteint toute seule au bout d'un jour. */
const ATTENTE_MAX = 25 * 3_600_000;

const lireCommande = async (supabase: Supabase, id: string): Promise<Commande | null> => {
  const x = ID_COMMANDE.test(id) ? await lireJson<Commande>(supabase, `${COMMANDES}/${id}.json`) : {};
  return x.carnet ? (x as Commande) : null;
};
const ranger = async (supabase: Supabase, id: string, x: Commande) => {
  if (!(await ecrireJson(supabase, `${COMMANDES}/${id}.json`, x))) throw new Error("commande refusée par le stockage");
};
/** (une fonction, jamais une copie : ces fichiers s'importent en rond, et l'autre n'est pas toujours chargé avant) */
export const cadeauOuvert = () => venteMiniOuverte();
/** Pas encore payé, mais ça peut venir : on redemande à Stripe. */
export const cadeauEnAttente = (x?: Cadeau) => Boolean(x && !x.code && Date.now() - Date.parse(x.le) < ATTENTE_MAX);

/** 💳 La page de paiement ; `commande` : à garder avec la lettre. */
export async function payerCadeau(supabase: Supabase, c: Carnet, o: { lettre: string; pour: string; renonce: boolean; accord: unknown; origine: string }): Promise<{ url: string; commande: string } | Refus> {
  if (o.accord !== "majeur" && o.accord !== "parent") return { erreur: "Avant 18 ans, il faut l’accord d’un parent.", statut: 400 };
  if (!o.renonce) return { erreur: "Coche la case pour l’offrir.", statut: 400 };
  const id = randomBytes(8).toString("hex");
  const le = new Date().toISOString();
  const x: Commande = { carnet: c.id, de: c.prenom, lettre: o.lettre, pour: o.pour, centimes: PRIX_MINI_CENTIMES, le, renonce: le, accord: o.accord };
  await ranger(supabase, id, x);
  try {
    const session = await (
      await leStripe()
    ).checkout.sessions.create({
      mode: "payment",
      line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: x.centimes, product_data: { name: "Un trio de Mini-moi à offrir", description: `Payé une fois · remboursé sous 14 jours s’il n’a pas servi · TVA ${TVA_POURCENT} % comprise` } } }],
      success_url: `${o.origine}/m/cadeau?commande=${id}`,
      cancel_url: `${o.origine}/m/cadeau?annule=1`,
      metadata: { quoi: "mini-cadeau", commande: id },
    });
    if (!session.url) return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
    await ranger(supabase, id, { ...x, session: session.id });
    return { url: session.url, commande: id };
  } catch (e) {
    console.warn("[mini] paiement du cadeau", e instanceof Error ? e.message : String(e));
    return { erreur: "Le paiement ne répond pas. Réessaie dans un instant.", statut: 502 };
  }
}

/** ✉️ La confirmation écrite, avec le code : si leur conversation s'efface, le cadeau n'est pas perdu. */
async function confirmer(x: Commande, code: string, to: string): Promise<void> {
  const key = String(process.env.RESEND_API_KEY || "").trim();
  if (!to || !key) return void console.warn("[mini] confirmation de cadeau non envoyée : adresse ou réglage absent");
  const lignes = [
    `Merci ! Tu as offert son Mini-moi à ${x.pour} sur clikme.fr.`,
    `Prix : ${(x.centimes / 100).toFixed(2).replace(".", ",")} €, TVA ${TVA_POURCENT} % comprise, payé une fois, sans abonnement.`,
    `Son cadeau l’attend dans votre conversation. Au besoin, voici son code : ${codeLisible(code)}`,
    `Tu changes d’avis ? Pendant 14 jours, réponds à cet e-mail : on te rembourse s’il n’a pas servi. Le ${new Date(x.renonce).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" })}, avant de payer, tu as accepté de perdre ce délai dès que ton cadeau sert.`,
    x.accord === "parent" ? "Tu as indiqué avoir moins de 18 ans et l’accord d’un parent. Si ce n’est pas le cas, un parent peut répondre à cet e-mail." : "Tu as indiqué avoir 18 ans ou plus.",
    "Garde cet e-mail : c’est la confirmation de ton achat.",
  ];
  try {
    const { Resend } = await import("resend");
    const { error } = await new Resend(key).emails.send({ from: String(process.env.RESEND_FROM || "Popey Academy <contact@popey.academy>").trim(), to, subject: `Ton cadeau sur ${MARQUE}`, text: lignes.join("\n\n"), html: lignes.map((l) => `<p>${l.replace(/[&<>]/g, (y) => `&#${y.charCodeAt(0)};`)}</p>`).join("") });
    if (error) console.error("[mini] confirmation de cadeau refusée", error.message);
  } catch (e) {
    console.error("[mini] confirmation de cadeau", e instanceof Error ? e.message : String(e));
  }
}

/** ✓ Stripe dit que c'est payé : son code, le même à chaque fois qu'on le demande. */
export async function verifierCadeau(supabase: Supabase, id: string): Promise<{ carnet: string; lettre: string; pour: string; le: string; code: string; /** il vient d'être payé */ neuf: boolean } | { erreur: string }> {
  const x = await lireCommande(supabase, id);
  if (!x?.session) return { erreur: "Paiement introuvable." };
  const chemin = `${COMMANDES}/${id}-code.json`;
  const deja = (await lireJson<{ code: string }>(supabase, chemin)).code;
  const rendu = { carnet: x.carnet, lettre: x.lettre, pour: x.pour, le: x.le };
  if (deja) {
    // (coupé juste avant de l'inscrire parmi les codes : on le fait maintenant)
    await codeOffert(supabase, deja, x.de);
    return { ...rendu, code: deja, neuf: false };
  }
  let email = "";
  try {
    const se = await (await leStripe()).checkout.sessions.retrieve(x.session);
    if (se.metadata?.commande !== id || se.metadata?.quoi !== "mini-cadeau") return { erreur: "Paiement introuvable." };
    if (se.payment_status !== "paid") return { erreur: "Le paiement n’est pas passé. Rien n’a été débité." };
    email = se.customer_details?.email ?? "";
  } catch {
    return { erreur: "On n’a pas pu vérifier ton paiement. Rouvre tes messages dans un instant : rien n’est perdu." };
  }
  const code = unCode();
  // (deux vérifications au même instant : la première a écrit le code, l'autre le relit)
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(chemin, Buffer.from(JSON.stringify({ code })), { contentType: "application/json", upsert: false });
  if (error) {
    const premier = (await lireJson<{ code: string }>(supabase, chemin)).code;
    if (!premier) throw new Error(error.message);
    return { ...rendu, code: premier, neuf: false };
  }
  await codeOffert(supabase, code, x.de);
  await confirmer(x, code, email);
  return { ...rendu, code, neuf: true };
}
/** Son cadeau, encore à prendre ? */
export const cadeauPris = (supabase: Supabase, x: Cadeau) => codePris(supabase, x.code ?? "");
export const motDuCadeau = (prenom: string) => ({ titre: `Un cadeau ${deQui(prenom)}`, corps: "Touche pour voir." });
