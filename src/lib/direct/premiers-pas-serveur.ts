/**
 * 👣 LES PREMIERS PAS, CÔTÉ SERVEUR (`premiers-pas.ts` ; `docs/univers/premiers-pas.md`) : le jour de l'inscription,
 * noté une fois, et l'interrupteur freiné sans déployer.
 *
 * Le jour de l'inscription est le jour (de Paris) de SA PREMIÈRE FIGURINE validée (« C'est moi ! », version 1). Il est
 * rangé dans le seau, à côté de sa fiche (`<habitant>/premiers-pas.json`) : sans migration. Ceux qui avaient déjà une
 * figurine avant les premiers pas n'ont pas ce fichier : ils voient tout, comme avant. Refaire sa figurine ne le change
 * pas.
 *
 * `CLIKME_PREMIERS_PAS` : « 0 » éteint (tout le monde voit tout, le retour en arrière promis au propriétaire), « 1 »
 * allume, sinon l'interrupteur.
 *
 * FICHIER SERVEUR.
 */
import { PREMIERS_PAS, jourDepuis, type EtatPremiersPas } from "./premiers-pas";
import { ecrireJson, lireJson } from "./ma-figurine-serveur";

type Supabase = Parameters<typeof lireJson>[0];

/** Allumé pour tout le monde ? */
export function premiersPasPourTous(): boolean {
  const f = String(process.env.CLIKME_PREMIERS_PAS ?? "").trim();
  return f === "0" ? false : f === "1" ? true : PREMIERS_PAS;
}

const jourParis = (d: Date = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
const chemin = (h: string) => `${h}/premiers-pas.json`;
type Fichier = { inscrit_le?: string };

/**
 * « C'est moi ! » : note le jour de l'inscription, seulement pour une toute première figurine (version 1) et seulement
 * s'il n'est pas déjà noté. Ne fait jamais échouer la validation.
 */
export async function noterInscription(supabase: Supabase, h: string, version: number, maintenant: Date = new Date()): Promise<void> {
  if (!h || version !== 1) return;
  try {
    const f = await lireJson<Fichier>(supabase, chemin(h));
    if (f.inscrit_le) return;
    await ecrireJson(supabase, chemin(h), { inscrit_le: jourParis(maintenant) });
  } catch (e) {
    console.error("[premiers-pas] le jour de l'inscription n'a pas pu être noté", e);
  }
}

/** Où en est-il ? `null` si l'interrupteur est éteint ; `{ jour: null }` pour ceux d'avant les premiers pas. */
export async function lirePremiersPas(supabase: Supabase, h: string | null | undefined, maintenant: Date = new Date()): Promise<EtatPremiersPas | null> {
  if (!premiersPasPourTous() || !h) return null;
  try {
    const f = await lireJson<Fichier>(supabase, chemin(h));
    return { jour: f.inscrit_le ? jourDepuis(f.inscrit_le, jourParis(maintenant)) : null };
  } catch {
    return { jour: null }; // (sans réponse du seau : tout se voit, comme avant)
  }
}
