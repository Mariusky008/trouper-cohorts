/**
 * 🏆 LE CONCOURS DU MOIS (`docs/univers/onglet-mini-moi.md`) : on vote jusqu'au 24, un vote par personne, qu'on peut changer. Le plus de votes gagne.
 *   · `mini/_concours/<2027-04>/votes/<carnet>_<mini>.json` ; `gagnant.json` (le gagnant, les trois premiers et le nombre
 *     de votes), posé une seule fois, à la première visite après la fin. Avant la fin, aucun score ne sort d'ici.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { jourParis } from "@/lib/jour-paris";
import { SEAU_FIGURINES, signer } from "./ma-figurine-serveur";
import type { Carnet } from "./mini-clikme";
import { CREDITS_DU_GAGNANT, DERNIER_JOUR, PREMIER_CONCOURS, concoursDAvant, concoursDu, lesPremiers, type CataloguePublic, type PalmaresPublic } from "./mini-crees";
import { lireCree, lireJsonDe, nomsDe, poserUneFois, type Refus } from "./mini-crees-serveur";
import { ajouterCredits } from "./mini-credits-serveur";
import { prevenirMini } from "./mini-notif-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
const dossier = (cle: string) => `mini/_concours/${cle}`;
type Resultat = { id: string; votes?: number; podium?: { id: string; votes: number }[] };
const lireResultat = (supabase: Supabase, cle: string) => lireJsonDe<Resultat>(supabase, `${dossier(cle)}/gagnant.json`);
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
  let id = (await lireResultat(supabase, cle))?.id;
  if (id === undefined) {
    const v = [...(await votes(supabase, cle)).values()];
    const enLice = (await Promise.all([...new Set(v)].map((x) => lireCree(supabase, x)))).flatMap((x) => (x?.public && x.concours === cle ? [{ id: x.id, publieLe: x.publieLe ?? x.le }] : []));
    const ordre = lesPremiers(v, enLice);
    const gagne = ordre[0]?.id ?? "";
    // (deux visites au même instant : un seul résultat fait foi, celui qui est posé)
    const premier = await poserUneFois(supabase, chemin, { id: gagne, votes: ordre.reduce((n, x) => n + x.votes, 0), podium: ordre.slice(0, 3) } satisfies Resultat);
    id = (await lireResultat(supabase, cle))?.id ?? gagne;
    const x = premier && id ? await lireCree(supabase, id) : null;
    if (x) await prevenirMini(supabase, x.de, { titre: "Ton Mini-moi a gagné le concours !", corps: `${CREDITS_DU_GAGNANT} crédits pour toi.`, url: `/m#mini-${x.id}`, tag: `concours-${cle}` }).catch(() => undefined);
  }
  const x = id ? await lireCree(supabase, id) : null;
  if (!x) return null;
  // (à chaque visite, sans jamais les donner deux fois : une panne ici ne les lui fait pas perdre)
  await ajouterCredits(supabase, x.de, `concours-${cle}`, CREDITS_DU_GAGNANT).catch(() => undefined);
  return { id: x.id, nom: x.nom, par: x.par, mois };
}

/** 🏆 L'écran du concours : le dernier résultat, et les gagnants d'avant (un an au plus). Qui a été retiré du catalogue n'y est plus. */
export async function palmares(supabase: Supabase): Promise<PalmaresPublic> {
  const jour = jourParis();
  const encours = concoursDu(jour).cle;
  await gagnantDAvant(supabase, encours);
  const montrer = async (id: string) => {
    const x = await lireCree(supabase, id);
    return x?.public ? { id: x.id, nom: x.nom, par: x.par, image: await signer(supabase, `mini/_crees/${x.id}/mini.webp`, 86_400).catch(() => "") } : null;
  };
  const dernier = concoursDAvant(encours);
  const r = await lireResultat(supabase, dernier.cle);
  const podium = (await Promise.all((r?.podium ?? (r?.id ? [{ id: r.id, votes: 0 }] : [])).map(async (p) => ({ ...(await montrer(p.id)), votes: p.votes })))).flatMap((p) => (p.id ? [p as PodiumPlein] : []));
  const mois: { cle: string; mois: string }[] = [];
  for (let m = concoursDAvant(dernier.cle); m.cle >= PREMIER_CONCOURS && mois.length < 11; m = concoursDAvant(m.cle)) mois.push(m);
  const anciens = await Promise.all(
    mois.map(async (m) => {
      const id = (await lireResultat(supabase, m.cle))?.id;
      const x = id ? await montrer(id) : null;
      return x && { ...x, mois: m.mois };
    }),
  );
  // (le gagnant n'est plus là : pas de podium sans lui)
  return { resultat: r?.id && podium[0]?.id === r.id ? { mois: dernier.mois, neuf: Number(jour.slice(8, 10)) > DERNIER_JOUR, votes: r.votes ?? 0, podium } : null, anciens: anciens.filter((x) => x !== null) };
}
type PodiumPlein = NonNullable<PalmaresPublic["resultat"]>["podium"][number];
