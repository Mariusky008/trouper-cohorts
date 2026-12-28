/**
 * ↩️ RENONCER À UN ACHAT, CÔTÉ SERVEUR (`mini-retractation.ts`). Sa déclaration est gardée (`mini/_retractations/<numéro>.json`), l'accusé de
 * réception part tout de suite avec la date et l'heure, et le propriétaire est prévenu : il rembourse dans Stripe, sous 14 jours.
 *
 * Aucun compte demandé, et rien n'est remboursé ni arrêté tout seul : n'importe qui pourrait écrire l'e-mail d'un autre.
 */
import { createHash } from "node:crypto";
import { MARQUE } from "@/lib/marque";
import type { createAdminClient } from "@/lib/supabase/admin";
import { EMAIL_VALIDE, normaliserEmail } from "./maison-serveur";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";
import { nouvelId } from "./mini-clikme-serveur";
import { NOM_MAX, achatARenoncer, jourEnMots, type Retractation, type RetractationRecue } from "./mini-retractation";
import { court } from "./serie-pro-semaine";

type Supabase = ReturnType<typeof createAdminClient>;
const DOSSIER = "mini/_retractations";
/** Au-delà, d'une même adresse ou vers un même e-mail : c'est une machine. Il lui reste contact@popey.academy. */
const PAR_JOUR = 5;
export const CONTACT = "contact@popey.academy";

async function envoyer(to: string, subject: string, lignes: string[], replyTo: string): Promise<boolean> {
  const key = String(process.env.RESEND_API_KEY || "").trim();
  if (!key) return (console.error("[mini] rétractation : e-mail non envoyé, réglage absent", subject), false);
  try {
    const { Resend } = await import("resend");
    const html = lignes.map((l) => `<p>${l.replace(/[&<>]/g, (x) => `&#${x.charCodeAt(0)};`)}</p>`).join("");
    const { error } = await new Resend(key).emails.send({ from: String(process.env.RESEND_FROM || `Popey Academy <${CONTACT}>`).trim(), to, replyTo, subject, text: lignes.join("\n\n"), html });
    if (error) console.error("[mini] rétractation : e-mail refusé", error.message);
    return !error;
  } catch (e) {
    console.error("[mini] rétractation : e-mail", e instanceof Error ? e.message : String(e));
    return false;
  }
}

/** `true` : il peut encore ; le compteur avance. */
async function encore(supabase: Supabase, de: string): Promise<boolean> {
  const chemin = `mini/_ip/${new Date().toISOString().slice(0, 10)}-renonce-${createHash("sha256").update(`clikme-mini-ip:${de}`).digest("hex").slice(0, 24)}.json`;
  const n = Number((await lireJson<{ n: number }>(supabase, chemin)).n) || 0;
  if (n >= PAR_JOUR) return false;
  await ecrireJson(supabase, chemin, { n: n + 1 });
  return true;
}

export async function renoncer(supabase: Supabase, o: Record<string, unknown>, ip: string): Promise<RetractationRecue | { erreur: string; statut: number }> {
  const [nom, email, achat] = [court(o.nom, NOM_MAX), normaliserEmail(o.email), achatARenoncer(o.achat)];
  if (nom.length < 2) return { erreur: "Ton prénom et ton nom ?", statut: 400 };
  if (!EMAIL_VALIDE.test(email)) return { erreur: "Cette adresse ne semble pas complète.", statut: 400 };
  if (!achat) return { erreur: "Quel achat ?", statut: 400 };
  const jour = typeof o.jour === "string" && /^\d{4}-\d\d-\d\d$/.test(o.jour) && !Number.isNaN(Date.parse(o.jour)) ? o.jour : "";
  if (!(await encore(supabase, ip)) || !(await encore(supabase, email))) return { erreur: `Trop de demandes aujourd’hui. Écris-nous à ${CONTACT}.`, statut: 429 };
  const numero = nouvelId(8).toUpperCase();
  const maintenant = new Date();
  const demande: Retractation & { le: string } = { nom, email, achat: achat.cle, jour, le: maintenant.toISOString() };
  // (gardée AVANT de dire que c'est reçu)
  if (!(await ecrireJson(supabase, `${DOSSIER}/${numero}.json`, demande))) return { erreur: `Ça n’a pas marché. Réessaie, ou écris à ${CONTACT}.`, statut: 503 };
  const quand = maintenant.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" });
  const declaration = [`Déclaration : je renonce à mon achat (${achat.nom.toLowerCase()})${jour ? `, commandé le ${jourEnMots(jour)}` : ""}.`, `Nom : ${nom}`, `E-mail : ${email}`, `Envoyée le ${quand} (heure de Paris), numéro ${numero}.`];
  const [parti] = await Promise.all([
    envoyer(email, `Ta demande est bien reçue, ${MARQUE}`, ["On a bien reçu ta déclaration. La voici, garde cet e-mail : c’est ta preuve.", ...declaration, `${achat.suite} S’il y a un remboursement, il arrive au plus tard 14 jours après ta déclaration. Un Mini-moi fabriqué, un film tourné ou un crédit utilisé n’est pas remboursé.`, "Ce n’était pas toi ? Réponds à cet e-mail."], CONTACT),
    envoyer(String(process.env.SITE_NOTIFY_EMAIL || CONTACT).trim(), `↩️ Rétractation ${numero} : ${achat.nom}`, ["À rembourser seulement : ce qui a été acheté il y a moins de 14 jours et n’a pas servi. Vérifie dans Stripe que l’e-mail correspond bien à un achat, et dans l’admin ce qui a servi. S’il n’a rien à récupérer, réponds-le lui. Sinon, rembourse au plus tard 14 jours après cette date.", ...declaration], email),
  ]);
  return { numero, quand, email: parti };
}
