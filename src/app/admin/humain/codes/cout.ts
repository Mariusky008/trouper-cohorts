// 💶 Ce que ses codes lui coûtent, en mots (la page et le formulaire disent la même chose).
import { COUT_CREDIT } from "@/lib/direct/mini-film";
import { OFFRES_PRO, type OffrePro } from "@/lib/direct/serie-pro-codes";

const dollars = (n: number) => `${n.toFixed(2).replace(".", ",")} $`;
/** « environ 0,63 $ » : ce que `n` codes coûtent chez Google s'ils servent tous (`credits` : 0, le trio). */
export const coutEnMots = (credits: number, trio: { images: number; gestes: number }, n = 1) => (credits ? `environ ${dollars(n * credits * COUT_CREDIT)}` : `environ ${dollars(n * trio.images)}, et jusqu’à ${dollars(n * (trio.images + trio.gestes))} si la personne filme tous ses gestes`);
/** Pour un pro, au plus : il ne se sert pas forcément de tout. */
export const coutPro = (offre: OffrePro, n = 1) => `au plus ${dollars(n * OFFRES_PRO[offre].cout)}`;
