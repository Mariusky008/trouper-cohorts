/**
 * 🎙️ « MON BONJOUR », AVEC SA VOIX (le chantier « Ma figurine », lot 4 ; `docs/univers/ma-figurine.md`, section 6 ; le
 * serveur : `bonjour-serveur.ts` ; la route du son : `/api/direct/bonjour/<clé>`).
 *
 * Le propriétaire : « 🎙️ bonjour avec SA voix, entendu quand on touche la figurine dans le fil, un salon ou Autour ».
 * Jamais de voix de synthèse : sa propre voix, enregistrée au micro dans « Mon double du jour » (quelques secondes),
 * écoutée, gardée ou refaite. Quand quelqu'un touche sa figurine (dans le fil, un salon ouvert, chez un proche devant sa
 * télé, Autour), on l'entend, et sa figurine dit « 👋 ».
 *
 * FICHIER PARTAGÉ (l'écran et le serveur).
 */

export const BONJOUR = {
  /** Cinq secondes au plus. */
  max: 5,
  /** Un toucher plus court n'est pas un bonjour. */
  min: 0.7,
} as const;

/**
 * Son bonjour, tel que les autres l'entendent : l'adresse du son (sans jamais son compte), sa durée, et la phrase qu'il a
 * lue au prompteur (MS2, `docs/univers/mini-serie.md` : elle s'écrit en sous-titre sous sa figurine vivante).
 */
export type BonjourVu = { src: string; duree: number; phrase?: string };

/** 🎬 (MS2) La phrase du bonjour : au plus 60 signes, ses idées toutes prêtes (celles de la maquette v3.1 validée). */
export const PHRASE_BONJOUR_MAX = 60;
export const PHRASES_A_DIRE = ["Salut ! Bienvenue chez moi.", "Hey ! Entre, fais comme chez toi.", "Coucou, c’est moi ! Installe-toi."] as const;
/** La durée qu'on se donne pour la dire (le karaoké du prompteur avance à ce rythme). */
export const DUREE_A_DIRE = 3.5;
/** La phrase, nettoyée (rien : pas de phrase). */
export const phraseDuBonjour = (v: unknown) =>
  (v == null ? "" : String(v)).replace(/\s+/g, " ").trim().slice(0, PHRASE_BONJOUR_MAX);

/** L'adresse du son de son bonjour (sa clé de profil ; `v` : quand il l'a enregistré, pour ne pas réentendre l'ancien). */
export const adresseBonjour = (cle: string, le: number) => `/api/direct/bonjour/${cle}?v=${Math.round(le)}`;

export const PHRASES_BONJOUR = {
  onglet: "Bonjour",
  titre: "🎙️ Mon bonjour",
  chapo: "Dis bonjour avec ta voix, quelques secondes. Quand quelqu’un touche ton Mini-moi (le fil, un salon, Autour), il l’entend.",
  appuie: "Garde le micro appuyé et dis bonjour",
  pret: "Ton bonjour est prêt : écoute-le, puis garde-le.",
  ecouter: "▶️ Écouter",
  garder: "✓ Garder ce bonjour",
  refaire: "Refaire",
  enlever: "Enlever mon bonjour",
  garde: "✓ Ton bonjour, partout : on l’entend quand on touche ton Mini-moi.",
  enleve: "✓ Plus de bonjour.",
  sien: "Ton bonjour",
  sans: "Pas encore de bonjour : ton Mini-moi reste muette quand on la touche.",
  court: "Garde le micro appuyé un peu plus longtemps.",
  refus: "Le micro n’a pas pu s’allumer : autorise-le dans les réglages de ton téléphone.",
  rate: "Ton bonjour n’est pas parti : réessaie.",
  entendre: (prenom: string) => `🔊 Le bonjour de ${prenom}`,
  dit: "👋",
  // 🎬 (MS2) sa figurine vivante : sa vidéo de bonjour en boucle, à qui il donne sa voix
  vivanteTitre: "🎬 Ton Mini-moi est vivant",
  vivanteChapo: "Donne-lui ta voix : lis ta phrase au micro. Elle s’écrit sous ton Mini-moi quand on l’entend.",
  muette: "🔇 Il lui manque ta voix",
  aDire: "À dire avec ta voix",
  ton: "Souriant, comme si tu ouvrais ta porte. 3 à 4 secondes.",
  laMienne: "✏️ La mienne",
  maPhrase: "Ta phrase",
} as const;
