/**
 * 👣 LES PREMIERS PAS : LE PREMIER JOUR SIMPLIFIÉ (décidé par le propriétaire le 7 décembre 2026 ; la page validée :
 * https://claude.ai/artifact/LYhNAm2rVbxN5GFLiDJsvm ; `docs/univers/premiers-pas.md`).
 *
 * Le but de ClikMe, redit ce jour-là : chaque jour une vidéo, tu choisis ton camp avec ta figurine, et tu découvres qui
 * était avec toi ou contre toi. Le premier jour, un nouveau venu ne voit que ça ; le reste s'ouvre jour après jour, ou
 * quand il y a quelque chose dedans (un proche, un duel, un moment gardé). RIEN N'EST EFFACÉ : chaque fonction reste dans
 * le code, et l'interrupteur (`PREMIERS_PAS`, freiné côté serveur par `CLIKME_PREMIERS_PAS`) remet tout comme avant.
 *
 * Ce fichier ne parle pas au serveur : la règle seule (le serveur : `premiers-pas-serveur.ts`).
 */

/** L'interrupteur. Allumé : les nouveaux venus suivent leurs premiers pas ; éteint : tout le monde voit tout. */
export const PREMIERS_PAS = true;

/**
 * Où en est quelqu'un. `jour` : son jour dans l'appli, 1 le jour de sa première figurine (jour de Paris) ; `null` pour
 * ceux d'avant les premiers pas (ils voient tout, rien ne leur est repris).
 */
export type EtatPremiersPas = {
  jour: number | null;
  /** au moins un proche */
  proche?: boolean;
  /** au moins un duel joué (lancé ou relevé) */
  duel?: boolean;
  /** au moins un moment ou un épisode gardé */
  moment?: boolean;
};

/** Ce qui ouvre une fonction : un jour, ou quelque chose dedans. Sans règle : elle se voit dès le premier jour. */
type Regle = { jour?: number; avec?: "proche" | "duel" | "moment"; cote?: true };

/**
 * LES FONCTIONS ET CE QUI LES OUVRE (la frise de la page validée). `cote` : mises de côté pour tous les nouveaux venus,
 * « quand il y aura du monde » (ceux d'avant les gardent).
 */
export const DEBLOCAGE = {
  // ─── Découvrir ───
  bandeauEclair: { jour: 2 },
  pancarte: { jour: 2 },
  courbe: { jour: 2 },
  cartouche: { jour: 2 },
  direUnMot: { jour: 2 },
  ficheFigurine: { jour: 2 },
  lancerDuel: { jour: 2 },
  tribunes: { jour: 2 },
  duelDirect: { jour: 3 },
  quoiDeNeuf: { jour: 3 },
  figurines: { jour: 3 },
  creer: { jour: 3 },
  discussionVideo: { avec: "proche" },
  mesCamps: { jour: 7 },
  jeuxSalle: { cote: true },
  tousLesSalons: { cote: true },
  // ─── Mes groupes ───
  groupesAUneHeure: { cote: true },
  seanceTele: { cote: true },
  prochesOntAime: { avec: "proche" },
  // ─── Messages ───
  conversations: { avec: "proche" },
  // ─── Ma maison ───
  maFigurine: { jour: 2 },
  humeur: { jour: 2 },
  // 🎭 (9 décembre 2026, `docs/univers/scene-du-jour.md`) la scène du jour naît de l'humeur : le 5e onglet « Figurines »
  sceneDuJour: { jour: 2 },
  questionDuJour: { jour: 3 },
  portrait: { jour: 3 },
  ajouterChezMoi: { avec: "moment" },
  momentsForts: { avec: "moment" },
  mesDuels: { avec: "duel" },
  carnetProches: { avec: "proche" },
  bonjour: { cote: true },
  collectionDuMois: { cote: true },
  figurineDuJour: { cote: true },
} as const satisfies Record<string, Regle>;

export type FonctionPremiersPas = keyof typeof DEBLOCAGE;

/** Le jour, compté depuis le jour de l'inscription (deux dates « AAAA-MM-JJ » de Paris) : 1 le jour même. */
export function jourDepuis(inscritLe: string, aujourdhui: string): number | null {
  const a = Date.parse(`${inscritLe}T12:00:00Z`);
  const b = Date.parse(`${aujourdhui}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inscritLe) || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
}

/**
 * Cette fonction se voit-elle ? Toujours si l'interrupteur est éteint, ou pour ceux d'avant les premiers pas (`jour`
 * nul) ; sinon selon sa règle.
 */
export function debloque(f: FonctionPremiersPas, e: EtatPremiersPas | null | undefined, allume: boolean = PREMIERS_PAS): boolean {
  if (!allume || !e || e.jour == null) return true;
  const r: Regle = DEBLOCAGE[f];
  if (r.cote) return false;
  if (r.jour != null && e.jour < r.jour) return false;
  if (r.avec && !e[r.avec]) return false;
  return true;
}

/** La fonction qui s'ouvre aujourd'hui, à annoncer par la figurine (« Nouveau : … ») ; la première de la liste. */
export function nouveauAujourdhui(e: EtatPremiersPas | null | undefined, allume: boolean = PREMIERS_PAS): FonctionPremiersPas | null {
  if (!allume || !e || e.jour == null || e.jour < 2) return null;
  const jour = e.jour;
  return (Object.keys(DEBLOCAGE) as FonctionPremiersPas[]).find((f) => (DEBLOCAGE[f] as Regle).jour === jour) ?? null;
}

/**
 * 🏠 (lot 2) SA PIÈCE, CHOISIE D'APRÈS SES PASSIONS : le premier jour, « Choisis ta pièce » ne se pose plus (une question
 * de moins) ; la pièce qui va avec sa première passion qui en a une, parmi celles que son âge propose, sinon la première de
 * son catalogue. Il en change quand il veut (« Ma maison », ⚙️).
 */
export const PIECE_DE_LA_PASSION: Readonly<Record<string, string>> = {
  musique: "chambre-musicale",
  cuisine: "cuisine",
  foot: "hangar",
  jeux: "chambre",
  manga: "chambre",
  revisions: "chambre",
  series: "salon",
  tele: "salon",
  parents: "salon",
  societe: "cafe",
  influ: "cafe",
  livres: "cafe",
  mode: "newyork",
  sciences: "newyork",
  humour: "terrasse",
  animaux: "terrasse",
};

/** `passions` : dans l'ordre où il les a choisies ; `pieces` : celles de son catalogue, dans l'ordre de son âge. */
export function pieceDesPassions(passions: readonly string[], pieces: readonly string[]): string | null {
  for (const p of passions) {
    const c = PIECE_DE_LA_PASSION[p];
    if (c && pieces.includes(c)) return c;
  }
  return pieces[0] ?? null;
}

/** Les mots des premiers pas (à l'écran seulement). */
export const TEXTES_PREMIERS_PAS = {
  /** après « C'est moi ! » : ses passions, puis sa première vidéo (plus « Choisis ta pièce ») */
  suite: "Maintenant, dis-moi ce qui te fait réagir : ta première vidéo t’attend.",
  bouton: "✨ C’est parti",
} as const;

/**
 * 🛋️ (lot 3) LA SALLE LA PLUS PLEINE D'ABORD : le premier jour, le fil s'ouvre sur la vidéo où le plus de monde a déjà
 * réagi aujourd'hui (une salle vide casse la promesse « toute prise de parole a un public »). Le reste de son ordre ne
 * change pas ; sans personne nulle part, rien ne bouge. Les vidéos de ses chaînes ne passent pas devant pour autant.
 */
export function laPlusPleineDabord<T extends { id: string }>(cartes: readonly T[], monde: ReadonlyMap<string, number>): T[] {
  let i = -1;
  let n = 0;
  cartes.forEach((c, k) => {
    const x = monde.get(c.id) ?? 0;
    if (x > n) {
      i = k;
      n = x;
    }
  });
  if (i <= 0) return [...cartes];
  return [cartes[i], ...cartes.slice(0, i), ...cartes.slice(i + 1)];
}

/** (lot 4) Messages, sans proche : une seule chose à faire. */
export const PHRASES_PREMIERS_PAS_MESSAGES = {
  titre: "Invite un pote",
  texte: "Envoie-lui ton lien : sa figurine s’assoit à côté de la tienne, et vous vous parlez avec vos voix.",
  bouton: "📤 Invite un pote",
} as const;

/**
 * 🎉 (lot 5) CE QUI S'OUVRE AUJOURD'HUI, DIT PAR SA FIGURINE : au jour 2, 3 et 7, une bulle en haut du fil (une seule fois,
 * un toucher la range). Revenu après un jour manqué, il voit la dernière qui n'a pas été vue : celles d'avant comptent
 * comme vues.
 */
export const ANNONCES_PREMIERS_PAS: Readonly<Record<number, { titre: string; texte: string }>> = {
  2: { titre: "Nouveau aujourd’hui", texte: "Plante ta pancarte à la seconde qui te fait réagir, et défie quelqu’un du camp d’en face." },
  3: { titre: "Nouveau aujourd’hui", texte: "＋ Créer s’ouvre : ta figurine parle pour toi. Avec l’onglet 🎭 Figurines et le duel en direct." },
  7: { titre: "Une semaine ensemble !", texte: "« Mes camps » s’ouvre : tous les camps que tu as choisis, et qui était avec toi." },
};

/** La bulle à montrer aujourd'hui (`vue` : le dernier jour d'annonce déjà rangé), ou `null`. */
export function annonceDuJour(e: EtatPremiersPas | null | undefined, vue: number, allume: boolean = PREMIERS_PAS): { jour: number; titre: string; texte: string } | null {
  if (!allume || !e || e.jour == null) return null;
  const jours = Object.keys(ANNONCES_PREMIERS_PAS)
    .map(Number)
    .filter((d) => d <= (e.jour as number) && d > vue)
    .sort((a, b) => b - a);
  const d = jours[0];
  return d ? { jour: d, ...ANNONCES_PREMIERS_PAS[d] } : null;
}
