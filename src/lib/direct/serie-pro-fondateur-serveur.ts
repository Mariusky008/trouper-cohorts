/**
 * 🍽️ « MON MENU DU JOUR » POUR LE PROPRIÉTAIRE DE CLIKME (1er janvier 2027, `docs/univers/mes-pros.md` § 9) : il est hypnothérapeute, et
 * veut essayer la carte des restaurants, et la montrer. Lui seul : sa série est celle d'un compte de la table `admins`, reconnu à
 * l'adresse enregistrée dans Compte, ou à sa session d'admin ouverte dans ce navigateur. Aucune adresse n'est écrite ici.
 *
 * Cela n'ouvre que la carte et ses stories (rien au serveur, rien aux clients).
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { isCurrentUserAdmin } from "@/lib/admin-guard";
import { emailPro, lireEmailPro } from "./serie-pro-lien-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const GARDE_MS = 10 * 60_000;
let gardees: { le: number; emails: Set<string> } | null = null;

async function emailsDesAdmins(supabase: Supabase): Promise<Set<string>> {
  if (gardees && Date.now() - gardees.le < GARDE_MS) return gardees.emails;
  const { data } = await supabase.from("admins").select("user_id").limit(20);
  const lus = await Promise.all(((data ?? []) as { user_id: string }[]).map((a) => supabase.auth.admin.getUserById(a.user_id)));
  const emails = new Set(lus.map((x) => emailPro(x.data?.user?.email)).filter(Boolean));
  if (emails.size) gardees = { le: Date.now(), emails };
  return emails;
}

export async function estLeProprietaire(supabase: Supabase, siteId: string): Promise<boolean> {
  try {
    if (await isCurrentUserAdmin()) return true;
    const email = await lireEmailPro(supabase, siteId);
    return Boolean(email) && (await emailsDesAdmins(supabase)).has(email);
  } catch {
    return false;
  }
}
