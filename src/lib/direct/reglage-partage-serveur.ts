/**
 * 💬 (lot F5, `docs/univers/fil-mini-moi.md`) MON RÉGLAGE : mes réponses publiques peuvent-elles apparaître (avec mon
 * prénom) quand l'auteur d'une photo la partage hors de ClikMe ? `<h>/reglage-partage.json` { oui, le }. Pas encore
 * répondu : `null`, traité comme non (une silhouette sans texte).
 *
 * FICHIER SERVEUR.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const chemin = (h: string) => `${h}/reglage-partage.json`;

export async function monReglagePartage(supabase: Supabase, h: string): Promise<boolean | null> {
  if (!/^[0-9a-f-]{36}$/i.test(h)) return null;
  const f = await lireJson<{ oui?: unknown }>(supabase, chemin(h)).catch(() => ({}) as { oui?: unknown });
  return typeof f.oui === "boolean" ? f.oui : null;
}

export async function direMonReglagePartage(supabase: Supabase, h: string, oui: unknown): Promise<{ oui?: boolean; error?: string; statut?: number }> {
  if (typeof oui !== "boolean") return { error: "Demande incomplète.", statut: 400 };
  if (!(await ecrireJson(supabase, chemin(h), { oui, le: new Date().toISOString() }))) return { error: "Ça n’est pas passé. Réessaie.", statut: 502 };
  return { oui };
}
