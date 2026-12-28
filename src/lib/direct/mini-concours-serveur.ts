/**
 * 🏆 LE CONCOURS DU MOIS (`docs/univers/onglet-mini-moi.md`) : on vote jusqu'au 24, un vote par personne, qu'on peut changer. Le plus de votes gagne.
 *   · `mini/_concours/<2027-04>/votes/<carnet>_<mini>.json` ; `gagnant.json`, posé une seule fois, à la première visite après la fin.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import { SEAU_FIGURINES } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { CREDITS_DU_GAGNANT, concoursDAvant, concoursDu, leGagnant, type CataloguePublic } from "./mini-crees";
import { lireCree, lireJsonDe, nomsDe, poserUneFois, type Refus } from "./mini-crees-serveur";
import { ajouterCredits } from "./mini-credits-serveur";
import { prevenirMini } from "./mini-notif-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const dossier = (cle: string) => `mini/_concours/${cle}`;
/** Le dernier vote de chacun (les plus récents d'abord : un ancien resté là ne compte pas). */
async function votes(supabase: Supabase, cle: string): Promise<Map<string, string>> {
  const par = new Map<string, string>();
  for (const n of await nomsDe(supabase, `${dossier(cle)}/votes`)) {
    const m = /^(.+)_([0-9a-f]{16})\.json$/.exec(n);
    if (m && !par.has(m[1])) par.set(m[1], m[2]);
  }
  return par;
}
export const sonVote = async (supabase: Supabase, cle: string, carnet: string) => (await votes(supabase, cle)).get(carnet) ?? "";

export async function voter(supabase: Supabase, c: Carnet, id: unknown): Promise<{ ok: true } | Refus> {
  const { cle } = concoursDu(jourParis());
  const x = await lireCree(supabase, id);
  if (!x?.public || x.concours !== cle) return { erreur: "Il n’est pas au concours ce mois-ci.", statut: 404 };
  if (x.de === c.id) return { erreur: "On ne vote pas pour le sien.", statut: 403 };
  if (!Object.keys(c.roles).length) return { erreur: "Il te faut d’abord ton Mini-moi.", statut: 409 };
  const d = `${dossier(cle)}/votes`;
  const nom = `${c.id}_${x.id}.json`;
  const avant = (await nomsDe(supabase, d)).filter((n) => n.startsWith(`${c.id}_`) && n !== nom);
  await poserUneFois(supabase, `${d}/${nom}`, {});
  if (avant.length) await supabase.storage.from(SEAU_FIGURINES).remove(avant.map((n) => `${d}/${n}`));
  return { ok: true };
}

/** Le concours qui vient de finir : son gagnant est compté une fois, et reçoit ses crédits. */
export async function gagnantDAvant(supabase: Supabase, encours: string): Promise<CataloguePublic["gagnant"]> {
  const { cle, mois } = concoursDAvant(encours);
  const chemin = `${dossier(cle)}/gagnant.json`;
  let id = (await lireJsonDe<{ id: string }>(supabase, chemin))?.id;
  if (id === undefined) {
    const v = [...(await votes(supabase, cle)).values()];
    const enLice = (await Promise.all([...new Set(v)].map((x) => lireCree(supabase, x)))).flatMap((x) => (x?.public && x.concours === cle ? [{ id: x.id, publieLe: x.publieLe ?? x.le }] : []));
    const gagne = leGagnant(v, enLice);
    // (deux visites au même instant : un seul résultat fait foi, celui qui est posé)
    const premier = await poserUneFois(supabase, chemin, { id: gagne });
    id = (await lireJsonDe<{ id: string }>(supabase, chemin))?.id ?? gagne;
    const x = premier && id ? await lireCree(supabase, id) : null;
    if (x) await prevenirMini(supabase, x.de, { titre: "Ton Mini-moi a gagné le concours !", corps: `${CREDITS_DU_GAGNANT} crédits pour toi.`, url: `/m#mini-${x.id}`, tag: `concours-${cle}` }).catch(() => undefined);
  }
  const x = id ? await lireCree(supabase, id) : null;
  if (!x) return null;
  // (à chaque visite, sans jamais les donner deux fois : une panne ici ne les lui fait pas perdre)
  await ajouterCredits(supabase, x.de, `concours-${cle}`, CREDITS_DU_GAGNANT).catch(() => undefined);
  return { id: x.id, nom: x.nom, par: x.par, mois };
}
