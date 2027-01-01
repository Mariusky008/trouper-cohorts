/**
 * 🔁 LE TROC ENTRE PROS, dans ClikMe Pro (`docs/univers/troc.md`) : ce que l'onglet « Troc » (`serie/troc.tsx`) propose selon le
 * métier, et sa pile. Les règles, les comptes et la route sont ceux de l'échange d'octobre 2026 (`echanges.ts`), sans rien changer.
 */
import type { EtatEchanges, OffreReelle } from "./echanges";

const sansAccents = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const PROPOSITIONS: readonly [RegExp, string, number][] = [
  [/restau|brasser|bistro|pizz|traiteur|creper|cuisin/, "Un repas", 30],
  [/boulang|patiss|chocolat|glac/, "Une belle boîte gourmande", 20],
  [/\bcafe|salon de the|\bbar\b/, "Un brunch", 20],
  [/coiff|barb/, "Une coupe", 35],
  [/fleur/, "Un bouquet de saison", 35],
  [/hypno|sophro|osteo|naturo|massa|reflexo|reiki|bien-etre|magneti|energeti/, "Une séance", 50],
  [/estheti|ongl|beaute|maquill/, "Un soin", 40],
  [/coach|sport|yoga|pilates|danse|moniteur|professeur/, "Une séance", 40],
  [/vetement|mode|boutique|friper|chauss|bijou/, "Un bon d’achat", 30],
  [/photograph/, "Un portrait", 50],
];

/** De quoi partir : ce que son métier mettrait naturellement au troc. Un métier inconnu : à lui d'écrire. */
export function propositionDuMetier(metier: string): { titre: string; prix: number } {
  const t = sansAccents(metier ?? "");
  const p = PROPOSITIONS.find(([re]) => re.test(t));
  return { titre: p?.[1] ?? "", prix: p?.[2] ?? 30 };
}

/** SA PILE : les offres de sa ville qu'il peut prendre aujourd'hui (pas celles à moitié prix seulement, ni celles du mois déjà toutes prises). */
export const pileDuTroc = (etat: EtatEchanges): OffreReelle[] => etat.offres.filter((o) => o.villeSlug === etat.maVille.slug && o.paiement !== "moitie" && o.restant > 0);

/** Ce que son Mini-moi dit au bord de sa photo : des mots qui n'engagent personne (jamais une phrase inventée au nom d'un pro). */
const MOTS = ["On troque ?", "Ça te tente ?", "Je t’attends !", "Viens me voir !"];
export const motDuVoisin = (id: string) => MOTS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % MOTS.length];
