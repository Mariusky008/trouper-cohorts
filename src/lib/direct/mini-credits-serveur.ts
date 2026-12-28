/**
 * 🪙 LES CRÉDITS (`docs/univers/album.md` § 21) : un film en prend 6, ou 9 en haute qualité. Pas de compteur qu'on réécrit : chaque mouvement est un
 * fichier, posé une seule fois, et le solde est leur somme. Deux touchers au même instant ne paient donc qu'une fois, et rien ne se perd :
 *   · `mini/_credits/<bourse>/<quoi>_<nombre>.json` : « offre-essai_24 », « film-<id>_-8 », « achat-<commande>_24 », « abo-<facture>_16 », « rendu-film-<id>_8 ».
 * La bourse, c'est l'identifiant de son petit ClikMe ; celle de l'essai est commune aux deux Mini-moi du propriétaire.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES } from "./ma-figurine-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const dossier = (bourse: string) => `mini/_credits/${bourse}`;
const PAGE = 1000;

async function mouvements(supabase: Supabase, bourse: string): Promise<string[]> {
  const noms: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list(dossier(bourse), { limit: PAGE, offset });
    if (error) throw new Error("les crédits ne se lisent pas");
    noms.push(...(data ?? []).map((f) => f.name));
    if ((data ?? []).length < PAGE) return noms;
  }
}
const nombre = (nom: string) => Number(/_(-?\d+)\.json$/.exec(nom)?.[1]) || 0;
export const solde = async (supabase: Supabase, bourse: string) => (await compte(supabase, bourse)).solde;
/** Son solde, et s'il a déjà acheté (un code offert n'est pas un achat). */
export async function compte(supabase: Supabase, bourse: string): Promise<{ solde: number; achete: boolean }> {
  const noms = await mouvements(supabase, bourse);
  return { solde: noms.reduce((n, x) => n + nombre(x), 0), achete: noms.some((x) => /^(achat|abo)-/.test(x)) };
}

/** ➕ Des crédits arrivent (offerts, achetés, rendus) : `quoi` les nomme, et ne compte qu'une fois. */
/** (`true` : c'est la première fois) */
export async function ajouterCredits(supabase: Supabase, bourse: string, quoi: string, n: number, plus: Record<string, unknown> = {}): Promise<boolean> {
  const nom = `${quoi}_${n}.json`;
  const { error } = await supabase.storage.from(SEAU_FIGURINES).upload(`${dossier(bourse)}/${nom}`, Buffer.from(JSON.stringify({ le: new Date().toISOString(), ...plus })), { contentType: "application/json", upsert: false });
  // (déjà là : c'est fait ; sinon, il faut le savoir)
  if (error && !(await mouvements(supabase, bourse)).includes(nom)) throw new Error("les crédits n’ont pas pu être rangés");
  return !error;
}
/** ➖ Il dépense : posé d'abord, compté ensuite ; s'il n'y en a pas assez, on retire la dépense. */
export async function depenserCredits(supabase: Supabase, bourse: string, quoi: string, n: number): Promise<boolean> {
  await ajouterCredits(supabase, bourse, quoi, -n);
  if ((await solde(supabase, bourse)) >= 0) return true;
  await supabase.storage.from(SEAU_FIGURINES).remove([`${dossier(bourse)}/${quoi}_${-n}.json`]);
  return false;
}
/**
 * 🪙 Un achat qui ne se fait qu'une fois dans sa vie (un Mini-moi, un cadeau) : toujours le même `quoi`, donc touché deux fois au même
 * instant, ou repris après une coupure, il n'est payé qu'une fois. Pris dans une seule bourse si elle suffit.
 */
export async function payerUneFois(supabase: Supabase, bourses: string[], quoi: string, n: number): Promise<boolean> {
  const listes = await Promise.all(bourses.map((b) => mouvements(supabase, b)));
  if (listes.flat().reduce((t, x) => (x.startsWith(`${quoi}_-`) ? t - nombre(x) : t), 0) >= n) return true;
  const soldes = listes.map((l) => l.reduce((t, x) => t + nombre(x), 0));
  if (soldes.reduce((a, b) => a + Math.max(0, b), 0) < n) return false;
  const seule = bourses.find((_, i) => soldes[i] >= n);
  if (seule) return depenserCredits(supabase, seule, quoi, n);
  // (🧪 le propriétaire : un peu dans la bourse offerte, le reste dans la sienne)
  let reste = n;
  for (const [i, bourse] of bourses.entries()) {
    const pris = Math.min(reste, Math.max(0, soldes[i]));
    if (pris && (await depenserCredits(supabase, bourse, quoi, pris))) reste -= pris;
  }
  if (!reste) return true;
  await rendreCredits(supabase, bourses, quoi);
  return false;
}
/** ↩️ Tout ce qu'une dépense a pris dans ces bourses y revient, une seule fois (on relit les mouvements : rien d'autre n'est cru). */
export async function rendreCredits(supabase: Supabase, bourses: string[], quoi: string): Promise<void> {
  for (const bourse of bourses)
    for (const nom of await mouvements(supabase, bourse)) if (nom.startsWith(`${quoi}_-`)) await ajouterCredits(supabase, bourse, `rendu-${quoi}`, -nombre(nom));
}
/** 🗑️ « Tout effacer ». */
export async function oublierCredits(supabase: Supabase, bourse: string): Promise<void> {
  const noms = await mouvements(supabase, bourse);
  if (noms.length) await supabase.storage.from(SEAU_FIGURINES).remove(noms.map((n) => `${dossier(bourse)}/${n}`));
}
