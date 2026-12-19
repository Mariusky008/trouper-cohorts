/**
 * 🧭 LE MENU À 4, LOT L4 (`docs/univers/menu-a-4.md`, maquette validée le 12 décembre 2026) : MA MAISON = MOI.
 *
 * Ma maison garde ma figurine (✨ La préparer), mes rushes, la boutique, mes moments forts, mes « Qui a raison ? » et ce
 * que j'ai gardé avec mes proches. Le reste est mis de côté derrière cet interrupteur, sans rien effacer :
 * · l'humeur en en-tête (elle vit dans la scène du jour, onglet Figurines) ;
 * · « Frapper à la porte » / les visites (on entre dans la scène d'un proche) : ni « 🚪 … a frappé » à l'arrivée, ni le
 *   lien « 🏠 Chez lui » dans la conversation (la page `/univers/chez/<clé>` reste, pour les anciens liens) ;
 * · « 🛎️ Pendant ton absence » : sa feuille s'ouvre depuis la cloche Activité (`?absence=1`, « Chez toi pendant ton
 *   absence »), plus depuis une tuile ;
 * · « 👯 Mes proches » (le carnet) : ses proches sont dans 💬 et dans Mes bandes.
 * `true` remet tout comme avant.
 */
export const MA_MAISON_COMPLETE = false as boolean;

/** (sur un téléphone : `?maison=complete` remet l'ancienne Ma maison, retenue ; `?maison=moi` la nouvelle — la roue de secours) */
export const MEMOIRE_MAISON_COMPLETE = "clikme-maison-complete";

/**
 * 🐞 L'AUDIT DU 18 DÉCEMBRE 2026, B17 (maquette « Ma maison sur un seul écran », validée le 19 décembre 2026) : la pièce
 * du catalogue (son décor, ses objets, « ＋ Ajouter chez moi », ⚙️) ne sert plus avec la photo commentée — le
 * propriétaire : « ma pièce ne sert plus à rien avec le nouveau concept ». Ma maison tient sur un écran : ma photo du
 * moment, « ✨ Mon Mini-moi du jour », les tuiles, mon étagère, le réglage. La pièce reste choisie en silence à
 * l'inscription (d'après ses passions) et rien n'est effacé ; « Les humeurs du jour » partent aussi.
 * `true` remet la pièce sous les tuiles, comme avant.
 */
export const PIECE_DANS_MA_MAISON = false as boolean;
