/**
 * 🔑 MON COMPTE, CÔTÉ SERVEUR (lot AL2, `docs/univers/album.md` § 3.6) : son e-mail, prouvé par un code à six chiffres, garde son
 * petit ClikMe ; sur un nouveau téléphone, le même e-mail et un nouveau code le lui rendent. Sans mot de passe.
 *
 * Le code est celui de Ma maison (`maison-serveur.ts` : dix minutes, cinq essais, trois envois par quart d'heure, seule son
 * empreinte est gardée). Rangé dans le seau privé : `mini/_comptes/<empreinte de l'e-mail>.json`, vers quel carnet il mène.
 *
 * 🤫 Demander un code depuis un nouveau téléphone répond toujours la même chose, tout de suite : personne n'apprend ici si un
 * e-mail garde un Mini-moi.
 */
import { createHash } from "node:crypto";
import type { createAdminClient } from "@/lib/supabase/admin";
import { envoyerCodeFigurine } from "@/lib/site-internet/ville-mail";
import { EMAIL_VALIDE, normaliserEmail, nouveauCode, verifierCode } from "./maison-serveur";
import { depotDans } from "./ma-figurine-serveur";
import { prenomMini, villeValide, type Carnet } from "./mini-clikme";
import { ecrireCarnet, lireCarnet, nouveauLien } from "./mini-clikme-serveur";
import { rangerFigurant } from "./mini-figurant-serveur";
import { telValide } from "./serie-pro-avis";

type Supabase = ReturnType<typeof createAdminClient>;
type Resultat<T> = T | { erreur: string; statut: number };
const COMPTES = "mini/_comptes";
const fichier = (email: string) => `${createHash("sha256").update(`clikme-compte:${email}`).digest("hex")}.json`;
const s = (v: unknown) => (v == null ? "" : String(v)).trim();
const PAS_COMPLET = { erreur: "Cette adresse ne semble pas complète.", statut: 400 };

/** Le petit ClikMe que garde cet e-mail (il a pu être effacé depuis, ou avoir changé d'e-mail). */
async function carnetDe(supabase: Supabase, email: string): Promise<Carnet | null> {
  const b = await depotDans(supabase, COMPTES).lire(fichier(email)).catch(() => null);
  if (!b) return null;
  const c = await lireCarnet(supabase, s((JSON.parse(b.toString("utf8")) as { id?: unknown }).id));
  return c?.email === email ? c : null;
}

// ─── depuis son Mini-moi ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Il donne son e-mail : le code part. */
export async function demanderCode(supabase: Supabase, v: unknown): Promise<Resultat<{ ok: true }>> {
  const email = normaliserEmail(v);
  if (!EMAIL_VALIDE.test(email)) return PAS_COMPLET;
  const r = await nouveauCode(supabase, email, "mini");
  if ("erreur" in r) return r.erreur === "trop" ? { erreur: "Trois codes viennent de partir. Attends quelques minutes.", statut: 429 } : { erreur: "Ça n’a pas marché. Réessaie.", statut: 503 };
  return (await envoyerCodeFigurine(email, r.code)) ? { ok: true } : { erreur: "L’e-mail n’est pas parti. Réessaie.", statut: 502 };
}
async function codeJuste(supabase: Supabase, email: string, code: unknown): Promise<{ erreur: string; statut: number } | null> {
  const chiffres = s(code).replace(/\D/g, "");
  if (!EMAIL_VALIDE.test(email) || chiffres.length !== 6) return { erreur: "Il faut les six chiffres.", statut: 400 };
  const verdict = await verifierCode(supabase, email, chiffres);
  if (verdict === "base") return { erreur: "Ça n’a pas marché. Réessaie.", statut: 503 };
  // (les mêmes mots pour un code faux, passé ou jamais envoyé : voir 🤫)
  return verdict === "ok" ? null : { erreur: "Ce n’est pas le bon code, ou il est trop vieux.", statut: 400 };
}
/** Le bon code : cet e-mail garde son petit ClikMe. S'il en garde déjà un autre, on le lui ouvre plutôt que de l'écraser. */
export async function poserEmail(supabase: Supabase, c: Carnet, v: unknown, code: unknown): Promise<Resultat<{ carnet: Carnet } | { autre: string }>> {
  const email = normaliserEmail(v);
  const refus = await codeJuste(supabase, email, code);
  if (refus) return refus;
  const autre = await carnetDe(supabase, email);
  if (autre && autre.id !== c.id) return { autre: await nouveauLien(supabase, autre.id) };
  if (!(await depotDans(supabase, COMPTES).ecrire(fichier(email), Buffer.from(JSON.stringify({ id: c.id })), "application/json"))) throw new Error("compte refusé par le stockage");
  const carnet = { ...c, email };
  await ecrireCarnet(supabase, carnet);
  if (c.email && c.email !== email) await depotDans(supabase, COMPTES).effacer(fichier(c.email)).catch(() => undefined);
  return { carnet };
}
/**
 * 💳 L'e-mail qu'il a donné en payant (`mini-achat-serveur.ts`) garde son petit ClikMe, sauf s'il en a déjà un, ou si cet e-mail
 * garde un autre Mini-moi. Pas de code ici : pour le retrouver, il en faudra un, reçu dans cette boîte.
 */
export async function garderParEmail(supabase: Supabase, c: Carnet, v: unknown): Promise<Carnet> {
  const email = normaliserEmail(v);
  if (c.email || !EMAIL_VALIDE.test(email) || (await carnetDe(supabase, email))) return c;
  if (!(await depotDans(supabase, COMPTES).ecrire(fichier(email), Buffer.from(JSON.stringify({ id: c.id })), "application/json"))) return c;
  return { ...c, email };
}
/** Son prénom, sa ville, son téléphone (facultatif). */
export async function changerProfil(supabase: Supabase, c: Carnet, o: { prenom: unknown; ville: unknown; tel: unknown }): Promise<Resultat<{ carnet: Carnet }>> {
  const [prenom, ville, tel] = [prenomMini(o.prenom), villeValide(o.ville), s(o.tel) ? telValide(o.tel) : ""];
  if (!prenom) return { erreur: "Ton prénom ?", statut: 400 };
  if (!ville) return { erreur: "Ta ville ?", statut: 400 };
  if (s(o.tel) && !tel) return { erreur: "Ce numéro n’a pas l’air juste.", statut: 400 };
  const carnet = { ...c, prenom, ville, tel };
  // (les commerçants le cherchent dans sa nouvelle ville, plus dans l'ancienne)
  if (c.figurant?.oui && ville !== c.ville) await rangerFigurant(supabase, c, false);
  await ecrireCarnet(supabase, carnet);
  if (c.figurant?.oui && ville !== c.ville) await rangerFigurant(supabase, carnet);
  return { carnet };
}

// ─── depuis un nouveau téléphone ─────────────────────────────────────────────────────────────────────────────────────────

/** « J'ai déjà un Mini-moi » : le code part seulement si cet e-mail en garde un ; celui qui demande n'en sait rien. */
export async function codePourRetrouver(supabase: Supabase, v: unknown): Promise<void> {
  const email = normaliserEmail(v);
  if (EMAIL_VALIDE.test(email) && (await carnetDe(supabase, email))) await demanderCode(supabase, email);
}
/** Le bon code : un nouveau lien vers son petit ClikMe (l'ancien marche toujours). */
export async function retrouver(supabase: Supabase, v: unknown, code: unknown): Promise<Resultat<{ jeton: string }>> {
  const email = normaliserEmail(v);
  const refus = await codeJuste(supabase, email, code);
  if (refus) return refus;
  const c = await carnetDe(supabase, email);
  return c ? { jeton: await nouveauLien(supabase, c.id) } : { erreur: "Aucun Mini-moi avec cet e-mail.", statut: 404 };
}

/** 🗑️ « Tout effacer » : son e-mail et ses codes s'en vont aussi. */
export async function oublierCompte(supabase: Supabase, c: Carnet): Promise<void> {
  if (!c.email) return;
  await depotDans(supabase, COMPTES).effacer(fichier(c.email)).catch(() => undefined);
  await supabase.from("human_habitant_codes").delete().eq("email", c.email).eq("ville_slug", "mini");
}
