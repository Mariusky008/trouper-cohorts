/**
 * 👼😈 LE TRIO (le propriétaire, 24 décembre 2026, `docs/univers/mini-clikme.md` § 3.11) : 2,99 € = lui, son Ange et son Démon,
 * avec un seul selfie. Ici : le combien pour ceux d'avant, qui n'en ont eu qu'un. Rien ne se fabrique : on leur ouvre le droit
 * aux deux autres, et chacun se fait quand la personne l'ouvre.
 */
import type { createAdminClient } from "@/lib/supabase/admin";
import { SEAU_FIGURINES } from "./ma-figurine-serveur";
import { ID_MINI, TRIO, rolesFermes, type Carnet, type RoleMini } from "./mini-clikme";
import { ecrireCarnet, lireCarnet } from "./mini-clikme-serveur";
import { COUT_MINI_MOI } from "./serie-pro-mini-moi-serveur";

type Supabase = ReturnType<typeof createAdminClient>;
/** ≈ ce qu'un trio coûte, en dollars : ses images ; puis, au plus, tous ses gestes filmés un jour (`docs/univers/album.md` § 25 bis). */
export const COUT_TRIO = { images: TRIO.length * COUT_MINI_MOI, gestes: 1.06 };
const PAGE = 1000;
const A_LA_FOIS = 20;

const manquants = (c: Carnet): RoleMini[] => rolesFermes(c).filter((r) => TRIO.includes(r));
/** Il est venu par clikme.fr (payé, ou avec un code), pas par l'avis chez un pro. */
const parClikMe = (c: Carnet) => Boolean(c.naissances) || (!Object.keys(c.roles).length && Boolean(c.achats?.length));

async function aCompleter(supabase: Supabase): Promise<Carnet[]> {
  const ids: string[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabase.storage.from(SEAU_FIGURINES).list("mini", { limit: PAGE, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(error.message);
    ids.push(...(data ?? []).map((f) => f.name).filter((n) => ID_MINI.test(n)));
    if ((data ?? []).length < PAGE) break;
  }
  const trouves: Carnet[] = [];
  for (let i = 0; i < ids.length; i += A_LA_FOIS) {
    const lus = await Promise.all(ids.slice(i, i + A_LA_FOIS).map((id) => lireCarnet(supabase, id)));
    trouves.push(...lus.filter((c): c is Carnet => Boolean(c && parClikMe(c) && manquants(c).length)));
  }
  return trouves;
}

/** Combien ils sont, combien d'images il leur manque, et ce qu'elles coûteraient si tous les ouvraient (en dollars). */
export async function compterTrios(supabase: Supabase): Promise<{ personnes: number; images: number; cout: number }> {
  const eux = await aCompleter(supabase);
  const images = eux.reduce((n, c) => n + manquants(c).length, 0);
  return { personnes: eux.length, images, cout: images * COUT_MINI_MOI };
}

/** 🎁 Le propriétaire le leur offre : les deux qui manquent les attendent à leur prochaine visite. */
export async function offrirTrios(supabase: Supabase): Promise<void> {
  for (const c of await aCompleter(supabase)) await ecrireCarnet(supabase, { ...c, achats: [...(c.achats ?? []), { commande: "trio-offert", roles: manquants(c), centimes: 0, le: new Date().toISOString() }] });
}
