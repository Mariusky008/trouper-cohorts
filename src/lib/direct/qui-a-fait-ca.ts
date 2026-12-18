/**
 * 🕵️ « QUI A FAIT ÇA ? », L'INTERROGATOIRE DU JOUR (lot FJ4, `docs/univers/mini-serie.md` § 6, maquette de l'onglet
 * Figurines validée le 10 décembre 2026 : https://claude.ai/artifact/VBt9qZkmZWLiJ6wEqSkNwj).
 *
 * Une affaire par jour pour sa bande de potes (`mes-bandes.md`), la même pour toute la table, tirée du catalogue écrit et
 * relu ici (rien de méchant, tout passe chez les 15-17 ans). Chacun choisit son rôle en un toucher (j'accuse, je me
 * cache, je fais le malin, je suis choqué) : rien à enregistrer, son rush fait le reste. À 21 h, l'interrogatoire sort
 * (les rushes de chacun, l'un après l'autre, commentés en sous-titre par Pablito), la bande vote, et le verdict se montre
 * en têtes, sans aucun chiffre.
 */

/** Le catalogue des affaires : des petits crimes de bande, drôles, jamais méchants. */
export const AFFAIRES = [
  { cle: "pizza", e: "🍕", titre: "Qui a mangé la dernière part de pizza ?" },
  { cle: "lumiere", e: "💡", titre: "Qui a laissé la lumière allumée toute la nuit ?" },
  { cle: "playlist", e: "🎵", titre: "Qui a mis cette chanson en boucle ?" },
  { cle: "chaussette", e: "🧦", titre: "Qui a perdu une chaussette… dans le frigo ?" },
  { cle: "biscuits", e: "🍪", titre: "Qui a vidé la boîte de biscuits ?" },
  { cle: "telecommande", e: "📺", titre: "Qui a caché la télécommande ?" },
  { cle: "plante", e: "🪴", titre: "Qui a oublié d’arroser la plante ?" },
  { cle: "reveil", e: "⏰", titre: "Qui a fait sonner le réveil à 5 h du matin ?" },
  { cle: "message", e: "📱", titre: "Qui a lu le message sans répondre ?" },
  { cle: "danse", e: "🕺", titre: "Qui a dansé tout seul dans l’ascenseur ?" },
  { cle: "chips", e: "🥔", titre: "Qui a fini les chips en cachette ?" },
  { cle: "parapluie", e: "☂️", titre: "Qui a emprunté le parapluie sans le rendre ?" },
  { cle: "photo", e: "📸", titre: "Qui a pris la photo floue de la bande ?" },
  { cle: "chat", e: "🐈", titre: "Qui a appris au chat à ouvrir le placard ?" },
  { cle: "gateau", e: "🎂", titre: "Qui a goûté le gâteau avant la fête ?" },
  { cle: "wifi", e: "📶", titre: "Qui a changé le mot de passe du wifi ?" },
] as const;
export type CleAffaire = (typeof AFFAIRES)[number]["cle"];
export type Affaire = (typeof AFFAIRES)[number];

/** L'affaire du jour d'une bande : la même pour toute la table, une autre chaque jour (tirée de l'identifiant et du jour). */
export function affaireDuJour(bande: string, jour: string): Affaire {
  let x = 2166136261;
  for (const c of `${bande}|${jour}`) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0;
  return AFFAIRES[x % AFFAIRES.length];
}

/** Les quatre rôles, chacun joué par un rush (`rushes-serveur.ts`) ; `voix` : la phrase de Pablito en sous-titre. */
export const ROLES_AFFAIRE = [
  { cle: "accuse", e: "👉", nom: "J’accuse", rush: "d34", voix: (p: string) => (p === "Toi" ? "Tu pointes du doigt… un peu trop vite ?" : `${p} pointe du doigt… un peu trop vite ?`) },
  { cle: "cache", e: "🙈", nom: "Je me cache", rush: "cache", voix: (p: string) => (p === "Toi" ? "Tu te caches. Très suspect." : `${p} se cache. Très suspect.`) },
  { cle: "malin", e: "😏", nom: "Je fais le malin", rush: "malin", voix: (p: string) => (p === "Toi" ? "Tu fais le malin. Trop sûr de toi…" : `${p} fait le malin. Trop sûr de lui…`) },
  { cle: "choc", e: "😮", nom: "Je suis choqué", rush: "choc", voix: (p: string) => (p === "Toi" ? "Tu n’en reviens pas. Vraiment ?" : `${p} n’en revient pas. Vraiment ?`) },
] as const;
export type CleRoleAffaire = (typeof ROLES_AFFAIRE)[number]["cle"];
export const roleValide = (x: unknown): CleRoleAffaire | null => (ROLES_AFFAIRE.some((r) => r.cle === x) ? (x as CleRoleAffaire) : null);
export const roleDe = (cle: string) => ROLES_AFFAIRE.find((r) => r.cle === cle) ?? null;

/** Un de la table, tel que l'écran le voit (sa clé de bande, jamais son compte). */
export type SuspectVu = {
  q: string;
  prenom: string;
  image: string | null;
  moi?: true;
  /** son rôle a été choisi (avant 21 h on ne dit pas lequel : la surprise est pour l'interrogatoire) */
  pret?: true;
  /** son rôle du jour (le sien tout de suite ; celui des autres à 21 h) */
  role?: CleRoleAffaire;
  /** 🎬 son rush pour ce rôle, s'il est tourné (sinon sa tête) */
  rush?: { video: string; debut?: number; fin?: number };
  /** (après 21 h) les clés de ceux qui l'accusent : le verdict se montre en têtes, sans chiffres */
  accuse?: string[];
};
export type AffaireVue = {
  jour: string;
  affaire: { cle: CleAffaire; e: string; titre: string };
  /** passé 21 h : l'interrogatoire est sorti, on vote */
  soir: boolean;
  suspects: SuspectVu[];
  monRole?: CleRoleAffaire;
  monVote?: string;
  /** (après 21 h, dès un vote) ceux que la bande accuse le plus : un, ou plusieurs à égalité */
  coupables?: string[];
};

export const PHRASES_AFFAIRE = {
  titre: "🕵️ Qui a fait ça ?",
  sous: "L’affaire du jour de ta bande",
  choisis: "Choisis ton rôle : ton Mini-moi le joue ce soir",
  monRole: (nom: string) => `✓ Ton rôle : ${nom}`,
  changer: "Changer",
  attente: "À 21 h, l’interrogatoire sort.",
  pasEncore: "pas encore là",
  voir: "▶ Voir l’interrogatoire",
  revoir: "↻ Revoir",
  ouvre: (titre: string) => `Affaire du jour : ${titre}`,
  fin: "À vous de voter : qui a fait ça ?",
  voter: "Touche le coupable",
  verdict: (prenoms: string[]) => (prenoms.length === 1 && prenoms[0] === "Toi" ? "La bande t’accuse !" : `La bande accuse ${prenoms.map((x) => (x === "Toi" ? "toi" : x)).join(" et ")} !`),
  personne: "Personne n’a joué de rôle aujourd’hui.",
  seul: "Il faut au moins deux rôles pour un interrogatoire.",
  notif: (prenom: string, titre: string) => ({ titre: `🕵️ ${prenom} est dans l’affaire du jour`, corps: `${titre} Choisis ton rôle avant 21 h.` }),
} as const;
