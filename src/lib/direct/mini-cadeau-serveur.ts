/**
 * 🎁 OFFRIR SON MINI-MOI À UN AMI SANS COMPTE (`docs/univers/album.md` § 25) : 12 crédits. Payé, un code gratuit (`mini-codes-serveur.ts`)
 * est créé pour l'ami : son lien le porte déjà, il n'a rien à taper. Il ne sert qu'une fois, et ouvre le trio du départ.
 *
 * `mini/_commandes-cadeaux/<commande>-code.json` : son code, écrit une seule fois. Jusqu'au 28 décembre 2026, un cadeau se payait 2,99 €
 * chez Stripe : ces commandes-là (`<id>.json`) se vérifient toujours, au retour (`/m/cadeau`) ou à la visite suivante de celui qui offre.
 */
import { MARQUE } from "@/lib/marque";
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES, lireJson } from "./ma-figurine-serveur";
import { CREDITS_MINI, codeLisible, deQui, type Carnet } from "./mini-clikme";
import { codePris, codeOffert, donnerSaPlace, unCode } from "./mini-codes-serveur";
import { payerUneFois } from "./mini-credits-serveur";
import { boursesDe, creditsDe } from "./mini-film-serveur";
import { venteMiniOuverte } from "./mini-achat-serveur";
import { ID_COMMANDE, leStripe } from "./serie-pro-paiement-serveur";
import { TVA_POURCENT } from "./serie-pro";

type Supabase = ReturnType<typeof createAdminClient>;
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
/** (une fonction, jamais une copie : ces fichiers s'importent en rond, et l'autre n'est pas toujours chargé avant) */
export const cadeauOuvert = () => venteMiniOuverte();
/** Pas encore payé, mais ça peut venir : on redemande à Stripe. */
export const cadeauEnAttente = (x?: Cadeau) => Boolean(x && !x.code && Date.now() - Date.parse(x.le) < ATTENTE_MAX);

/** 🪙 Payé avec ses crédits, une seule fois par conversation : le code de l'ami, le même si on le redemande. `null` : il n'en a pas assez. */
export async function offrirEnCredits(supabase: Supabase, c: Carnet, lettre: string): Promise<{ commande: string; code: string } | null> {
  const commande = `credits-${lettre}`;
  await creditsDe(supabase, c);
  if (!(await payerUneFois(supabase, boursesDe(c), `cadeau-${lettre}`, CREDITS_MINI))) return null;
  const code = await leCode(supabase, commande);
  await codeOffert(supabase, code, c.prenom);
  return { commande, code };
}
/**
 * 🥇 Sans rien payer : la place qu'un des 50 premiers donne à un ami (`mini-premiers-serveur.ts`) devient le cadeau de cette conversation.
 * Son lien d'avant ne sert plus. Reprise après une coupure, la même conversation retrouve son code ; `null` : elle a déjà servi ailleurs.
 */
export async function offrirSaPlace(supabase: Supabase, c: Carnet, lettre: string, prenom: string): Promise<{ commande: string; code: string } | null> {
  const place = c.premier?.ami;
  if (!place) return null;
  const commande = `place-${lettre}`;
  if (!(await donnerSaPlace(supabase, place, { commande, prenom }))) return null;
  const code = await leCode(supabase, commande);
  await codeOffert(supabase, code, c.prenom);
  return { commande, code };
}
/** Le code d'une commande, écrit une seule fois : deux demandes au même instant rendent le même. */
async function leCode(supabase: Supabase, commande: string): Promise<string> {
  const chemin = `${COMMANDES}/${commande}-code.json`;
  const code = unCode();
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(chemin, Buffer.from(JSON.stringify({ code })), { contentType: "application/json", upsert: false });
  if (!error) return code;
  const premier = (await lireJson<{ code: string }>(supabase, chemin)).code;
  if (!premier) throw new Error(error.message);
  return premier;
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
