/**
 * 🧭 DÉCOUVRIR — LE LOT D0 (`docs/univers/decouvrir.md`, sections 3, 4.1 et 9) : les passions de chacun, et la
 * sélection YouTube de chaque nuit, la même pour tout le monde par thème (une pour les 15-17 ans).
 *
 * - « Tes passions » : de 3 à 5 parmi les thèmes (la vitrine, puis « Plus de thèmes ») (`<habitant>/passions.json` = { passions, poids, le }) ; le salon
 *   des jeunes parents est réservé aux adultes. Les poids montent et baissent avec ce qu'on regarde (lot D1).
 * - La sélection du jour (`decouvrir/selection/<jour>/<thème>[-jeunes].json`) : chaque nuit, trois recherches par thème
 *   (`search.list` : en France, en français, lisibles ailleurs, publiées dans les sept derniers jours, `safeSearch=strict`
 *   pour les 15-17 ans), puis `videos.list` pour la durée et le droit d'être lue ailleurs ; une quinzaine de vidéos par
 *   thème, entre 30 secondes et 20 minutes ; rien d'alcoolisé.
 *
 * FICHIER PARTAGÉ (l'écran et le serveur).
 */

export const IDS_THEMES = ["influ", "foot", "musique", "tele", "societe", "series", "humour", "jeux", "manga", "mode", "cuisine", "sciences", "livres", "animaux", "revisions", "parents"] as const;
export type IdTheme = (typeof IDS_THEMES)[number];

export type ThemeDecouvrir = {
  id: IdTheme;
  e: string;
  nom: string;
  /** (dans une phrase : « foot · cuisine ») */
  court: string;
  /** réservé aux adultes (le salon des jeunes parents) */
  adultes?: true;
  /** ➕ (4 décembre 2026) rangé sous « Plus de thèmes » : une seule recherche la nuit, hors de la vitrine */
  plus?: true;
  /** les recherches de la nuit (YouTube, en français) */
  recherches: readonly string[];
};

/**
 * Les thèmes (le propriétaire, 17 novembre 2026 ; revus le 4 décembre 2026 : des sujets qui font choisir un camp,
 * `docs/univers/choisir-ses-themes.md`). D'abord la vitrine (trois recherches chacun), puis « Plus de thèmes » (`plus`,
 * une seule recherche). L'ordre compte : celui de l'écran et du tour de rôle des 40 vidéos du jour. « foot » garde son
 * identifiant (les passions déjà choisies), devenu « Sport ». Pas de politique (jamais chez les 15-17 ans).
 */
export const THEMES_DECOUVRIR: readonly ThemeDecouvrir[] = [
  { id: "influ", e: "📱", nom: "Influenceurs", court: "influenceurs", recherches: ["clash youtubeurs", "influenceurs drama", "tiktokeur réagit"] },
  { id: "foot", e: "🏅", nom: "Sport", court: "sport", recherches: ["résumé match ligue 1", "résumé match NBA français", "meilleurs moments sport"] },
  { id: "musique", e: "🎵", nom: "Musique", court: "musique", recherches: ["clip officiel", "live session musique", "nouveau son français"] },
  { id: "tele", e: "📺", nom: "Télé-réalité et people", court: "télé-réalité", recherches: ["télé réalité meilleurs moments", "actualité people", "émission télé moments cultes"] },
  { id: "societe", e: "💬", nom: "La vie, la société", court: "société", recherches: ["micro trottoir", "débat jeunes société", "témoignage travail argent"] },
  { id: "series", e: "🎬", nom: "Séries et films", court: "séries", recherches: ["bande annonce série vf", "bande annonce film vf", "critique série"] },
  { id: "humour", e: "😂", nom: "Humour", court: "humour", recherches: ["sketch humour", "stand up français", "caméra cachée"] },
  { id: "jeux", e: "🎮", nom: "Jeux vidéo", court: "jeux vidéo", recherches: ["jeu vidéo gameplay", "speedrun", "actualité jeux vidéo"] },
  { id: "manga", e: "🍥", nom: "Manga et anime", court: "manga", recherches: ["anime bande annonce vostfr", "actualité manga", "anime meilleurs moments"] },
  { id: "mode", e: "👗", nom: "Mode et beauté", court: "mode", recherches: ["tendances mode", "tuto maquillage", "idées tenues"] },
  { id: "cuisine", e: "🍳", nom: "Cuisine", court: "cuisine", recherches: ["recette facile", "recette rapide", "pâtisserie maison"] },
  { id: "sciences", e: "🔬", nom: "Sciences", court: "sciences", plus: true, recherches: ["vulgarisation scientifique"] },
  { id: "livres", e: "📖", nom: "Livres", court: "livres", plus: true, recherches: ["booktube nouveautés livres"] },
  { id: "animaux", e: "🐾", nom: "Animaux", court: "animaux", plus: true, recherches: ["animaux drôles"] },
  { id: "revisions", e: "📚", nom: "Révisions et études", court: "révisions", plus: true, recherches: ["méthode de travail étudiant"] },
  { id: "parents", e: "👶", nom: "Jeunes parents", court: "jeunes parents", adultes: true, plus: true, recherches: ["astuces jeunes parents"] },
];

export const themeDe = (id: unknown): ThemeDecouvrir | undefined => THEMES_DECOUVRIR.find((t) => t.id === id);
/** Les thèmes qu'il peut choisir : sans le salon des jeunes parents tant qu'il n'a pas dit ses 18 ans. */
export const themesPour = (adulte: boolean | null): ThemeDecouvrir[] => THEMES_DECOUVRIR.filter((t) => !(t.adultes && adulte !== true));

export const PASSIONS_MIN = 3;
export const PASSIONS_MAX = 5;
/** Ses passions ; `perso` (le lot D9) : sa passion à soi, écrite librement (ses vidéos ont leur poids, « perso »). */
export type Passions = { passions: IdTheme[]; poids: Record<string, number>; le: string; perso?: { mots: string; cle: string } };

/** Ses passions choisies (de 3 à 5, sans double, parmi celles qu'il peut choisir) — sinon ce qui ne va pas. */
export function passionsValides(ids: unknown, adulte: boolean | null): { passions: IdTheme[] } | { error: string } {
  if (!Array.isArray(ids)) return { error: "Choisis tes passions." };
  const permis = new Set(themesPour(adulte).map((t) => t.id));
  const l = [...new Set(ids.map(String))];
  if (l.some((id) => !themeDe(id))) return { error: "Cette passion n’existe pas." };
  if (l.some((id) => !permis.has(id as IdTheme))) return { error: "Le salon des jeunes parents est réservé aux adultes." };
  if (l.length < PASSIONS_MIN) return { error: `Choisis-en au moins ${PASSIONS_MIN}.` };
  if (l.length > PASSIONS_MAX) return { error: `${PASSIONS_MAX} au plus.` };
  return { passions: l as IdTheme[] };
}

// ─── la sélection du jour ──────────────────────────────────────────────────────────────────────────
export type VideoDuJour = {
  /** l'identifiant YouTube (11 signes) */
  id: string;
  titre: string;
  chaine: string;
  /** en secondes */
  duree: number;
  publiee: string;
  /** (27 novembre 2026) ses vues sur YouTube, lues la nuit avec la sélection (absentes : on ne les montre pas) */
  vues?: number;
  /** l'identifiant de sa chaîne (`UC…` ; « 📺 Suivre cette chaîne », le lot D8) */
  chaineId?: string;
  /** ajoutée à la main par l'administrateur */
  ajoutee?: true;
  /** 🎞️ (le fil des vidéos, lot FV1) plus haute que large (un Short) : elle prend tout l'écran */
  hauteur?: true;
};
export type SelectionDuJour = { jour: string; theme: IdTheme; jeunes: boolean; videos: VideoDuJour[]; le: string; erreur?: string };

export const DUREE_MIN = 30;
export const DUREE_MAX = 20 * 60;
export const VIDEOS_PAR_THEME = 15;
/** (publiées dans les sept derniers jours) */
export const FRAICHEUR_JOURS = 7;

/** Rien d'alcoolisé, nulle part (`decouvrir.md`, section 2) : un titre qui en parle n'entre pas dans la sélection. */
export const MOTS_EXCLUS = /\b(alcool|alcoolis\w*|bi[èe]res?|vins?|cocktails?|whisky|vodka|rhum|ap[ée]ro|ivres?|cuite|open[- ]?bar|d[ée]gustation)\b/i;

/** Une durée YouTube (« PT1H2M30S ») en secondes ; 0 si elle ne se lit pas. */
export function dureeIso(d: unknown): number {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(d ?? ""));
  if (!m) return 0;
  return (Number(m[1]) || 0) * 86400 + (Number(m[2]) || 0) * 3600 + (Number(m[3]) || 0) * 60 + (Number(m[4]) || 0);
}

export const PHRASES_PASSIONS = {
  sur: "Découvrir",
  titre: "Tes passions",
  intro: "Choisis-en de 3 à 5. Elles font ta télé du jour, et les salons où l’on parle de ce que tu aimes.",
  compte: (n: number) => `${n} sur ${PASSIONS_MAX}`,
  go: "C’est parti",
  trop: `${PASSIONS_MAX} au plus : enlève-en une d’abord`,
  potins: "🗞️ Les potins de ta ville : pour tout le monde, en plus.",
  gardees: "C’est noté : ta télé du jour suivra tes passions.",
  plus: "＋ Plus de thèmes",
  /** 🏅 (lot T5) rouvre « Ton sport, tes idoles » */
  tesCamps: "🏅 Ton sport, tes idoles, ton son",
  moins: "Moins de thèmes",
} as const;

/**
 * ✨ « TA FIGURINE CHOISIT AVEC TOI » (`docs/univers/choisir-ses-themes.md`, lot T2 ; 4 décembre 2026) : juste après sa
 * figurine, avant sa pièce. Ses trois thèmes de la vitrine ; sa figurine répond à chacun dans une bulle écrite (jamais de
 * voix). Écrites par nous.
 */
export const CHOIX_THEMES_NOMBRE = 3;
export const PHRASES_FIGURINE_CHOISIT = {
  sur: "Ta figurine est née",
  titre: "Touche ce qui te fait réagir",
  bonjour: "Salut ! Choisis 3 trucs qui te font réagir. Je prendrai parti avec toi.",
  trop: "Trois, pas plus ! Touche un rond pour en retirer un.",
  parfait: "Parfait. On va bien s’amuser, toi et moi.",
  oublie: (court: string) => `Ok, on oublie ${court}.`,
  reste: (n: number) => `${n} sur ${CHOIX_THEMES_NOMBRE} · tes choix vont dans les ronds`,
  retirer: (nom: string) => `Retirer ${nom}`,
  libre: "Place libre",
  go: "On y va, ensemble",
  plusTard: "Plus tard",
  erreur: "Ça n’a pas marché : réessaie.",
  // (✨ lot R6 : en y revenant — « Mes passions », « ✎ Tes passions » — le même écran, sans « Ta figurine est née »)
  surRetour: "Tes passions",
  bonjourRetour: (min: number, max: number) => `Tes passions du moment. Touche un rond pour en retirer une ; de ${min} à ${max}.`,
  resteRetour: (n: number, min: number, max: number) => (n < min ? `${n} sur ${max} · encore ${min - n} au moins` : `${n} sur ${max}`),
  trop5: (max: number) => `${max}, pas plus ! Touche un rond pour en retirer un.`,
  garder: "C’est bon",
  fermer: "Fermer",
  reglages: "📺 Tes chaînes, ta passion à toi ›",
  // (✨ lot R6 : en passant, cinq secondes, les vraies vidéos du jour de ses thèmes ; elle au bord y réagit déjà)
  fil: "Ton fil, à ton goût",
  filSous: "Les vidéos du jour de tes passions",
  filReagit: ["MDR !!!", "QUOI ?!", "Bof…"] as readonly string[],
  reactions: {
    influ: "Les clashs d’influenceurs ? Je prends des notes.",
    foot: "Sport ! Tu me diras ton équipe.",
    musique: "Mets le son, je juge.",
    tele: "Télé-réalité… j’ai déjà un avis.",
    societe: "Les vrais débats. J’adore.",
    series: "Pop-corn prêt.",
    humour: "Si c’est pas drôle, je le dirai.",
    jeux: "Manette en main.",
    manga: "Enfin quelqu’un de cultivé.",
    mode: "Je juge les tenues, promis.",
    cuisine: "J’ai faim maintenant.",
  } as Partial<Record<IdTheme, string>>,
} as const;
