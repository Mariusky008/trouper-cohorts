/**
 * ⭐ LES CHAÎNES DE LA SEMAINE — LES RÈGLES (la partie 1 du propriétaire, « calculées avec les ❤️ et les 👏 » ;
 * `docs/univers/suite.md`, section 4.4 ; maquette https://claude.ai/artifact/1Fei6WgHb3HMeocNfv47M5, validée par le
 * propriétaire le 9 décembre 2026 : « ok pour coder »).
 *
 * Les chaînes YouTube que la maison (les adultes entre eux, les 15-17 ans entre eux) a le plus aimées ces sept derniers
 * jours, dans le fil des vidéos du jour :
 * - seuls les ❤️ et les 👏 comptent, une personne une fois par vidéo ;
 * - une chaîne entre avec deux personnes au moins ; dix chaînes au plus ;
 * - moins de trois chaînes : ni pastille ni carte (jamais une pièce vide) ;
 * - aucun chiffre à l'écran : le rang, les têtes de ceux qui ont aimé, « et d'autres ».
 *
 * FICHIER PARTAGÉ (l'écran, le serveur, les essais) : aucun import qui ne soit pas un type.
 */

export const CHAINES_SEMAINE = {
  /** les jours glissants */
  jours: 7,
  /** une chaîne entre avec au moins … personnes */
  personnesMin: 2,
  /** … chaînes au plus */
  max: 10,
  /** en dessous : ni pastille ni carte */
  min: 3,
  /** le podium */
  podium: 3,
  /** les têtes montrées par chaîne (puis « et d'autres ») */
  tetes: 5,
  /** le classement est refait au plus une fois par … (calculé à la lecture, jamais en boucle) */
  refaitMs: 3600_000,
  /** la carte dans le fil : après la … e vidéo de « Tout », une fois par jour */
  carteApres: 8,
  /** la ligne après un ❤️ ou un 👏 : … ms */
  ligneMs: 3000,
  /** la clé du téléphone pour « une fois par jour » */
  cleCarte: "clikme-chaines-semaine-carte",
} as const;

/** Les réactions du fil qui comptent. */
export const REACTIONS_QUI_COMPTENT = ["coeur", "bravo"] as const;
export type ReactionQuiCompte = (typeof REACTIONS_QUI_COMPTENT)[number];
export const reactionQuiCompte = (x: unknown): x is ReactionQuiCompte => x === "coeur" || x === "bravo";

/** Un ❤️ ou un 👏 laissé : qui (`q`, son identifiant court), sur quelle vidéo, de quelle chaîne, quand. */
export type AimeDeLaSemaine = { q: string; video: string; chaine: string; titre: string; le: number };

/** La clé d'une chaîne : son nom, sans les majuscules ni les espaces en trop. */
export const cleDeChaine = (nom: string) => nom.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();

/** Une chaîne classée : `qs` ceux qui l'ont aimée (le plus récent d'abord), sa meilleure vidéo de la semaine. */
export type ChaineClassee = {
  cle: string;
  nom: string;
  qs: string[];
  meilleure: { id: string; titre: string; qs: string[] };
};

/**
 * Le classement : sept jours glissants ; une personne une fois par vidéo ; la chaîne la plus aimée d'abord (le nombre
 * de « personne × vidéo »), puis celle qui touche le plus de monde, puis la plus récente ; deux personnes au moins ;
 * dix au plus ; moins de trois : rien.
 */
export function classerLesChaines(aimes: AimeDeLaSemaine[], maintenant = Date.now()): ChaineClassee[] {
  const depuis = maintenant - CHAINES_SEMAINE.jours * 86_400_000;
  // (une personne une fois par vidéo : la plus récente)
  const uniques = new Map<string, AimeDeLaSemaine>();
  for (const a of aimes) {
    if (!a.q || !a.video || !cleDeChaine(a.chaine || "") || !(a.le > depuis) || a.le > maintenant + 60_000) continue;
    const k = `${a.q}|${a.video}`;
    const deja = uniques.get(k);
    if (!deja || deja.le < a.le) uniques.set(k, a);
  }
  type Groupe = { nom: string; points: number; dernier: number; qui: Map<string, number>; videos: Map<string, { titre: string; qui: Map<string, number>; dernier: number }> };
  const groupes = new Map<string, Groupe>();
  for (const a of uniques.values()) {
    const cle = cleDeChaine(a.chaine);
    const g = groupes.get(cle) ?? { nom: a.chaine.trim(), points: 0, dernier: 0, qui: new Map(), videos: new Map() };
    g.points++;
    g.dernier = Math.max(g.dernier, a.le);
    g.qui.set(a.q, Math.max(g.qui.get(a.q) ?? 0, a.le));
    const v = g.videos.get(a.video) ?? { titre: a.titre, qui: new Map(), dernier: 0 };
    v.qui.set(a.q, a.le);
    v.dernier = Math.max(v.dernier, a.le);
    if (!v.titre && a.titre) v.titre = a.titre;
    g.videos.set(a.video, v);
    groupes.set(cle, g);
  }
  const parRecence = (m: Map<string, number>) => [...m.entries()].sort((x, y) => y[1] - x[1]).map(([q]) => q);
  const classees = [...groupes.entries()]
    .filter(([, g]) => g.qui.size >= CHAINES_SEMAINE.personnesMin)
    .sort(([, a], [, b]) => b.points - a.points || b.qui.size - a.qui.size || b.dernier - a.dernier)
    .slice(0, CHAINES_SEMAINE.max)
    .map(([cle, g]) => {
      const [id, v] = [...g.videos.entries()].sort(([, a], [, b]) => b.qui.size - a.qui.size || b.dernier - a.dernier)[0];
      return { cle, nom: g.nom, qs: parRecence(g.qui), meilleure: { id, titre: v.titre, qs: parRecence(v.qui) } };
    });
  return classees.length >= CHAINES_SEMAINE.min ? classees : [];
}

/** Une tête : la figurine de quelqu'un qui a aimé (son prénom pour l'accessibilité). */
export type TeteDeLaSemaine = { src: string; prenom: string };

/** Ce que l'écran reçoit : jamais un chiffre ; l'ordre est le rang. */
export type ChaineDeLaSemaine = {
  cle: string;
  nom: string;
  tetes: TeteDeLaSemaine[];
  /** « et d'autres » */
  autres: boolean;
  /** « ✓ Ta ❤️ l'a fait monter » */
  moi: boolean;
  /** déjà dans « Mes chaînes » */
  suivie: boolean;
  meilleure: { id: string; titre: string; tetes: TeteDeLaSemaine[]; autres: boolean; moi: boolean };
};
export type ChainesDeLaSemaine = { chaines: ChaineDeLaSemaine[] };

/** (l'écran) l'événement qu'une carte du fil envoie quand un ❤️ ou un 👏 a été gardé : la ligne de 3 s */
export const EVENEMENT_AIME = "clikme:chaines-semaine-aime";
export type AimeDansLeFil = { chaine: string; e: string };

/** La carte du fil, une fois par jour : la clé du jour (Paris) suffit. */
export const carteDejaVue = (vue: string | null, jour: string) => vue === jour;

export const PHRASES_CHAINES_SEMAINE = {
  pastille: "⭐ Chaînes de la semaine",
  titre: "⭐ Chaînes de la semaine",
  sousTitre: "Les chaînes que la maison a le plus aimées ces sept derniers jours, avec ses ❤️ et ses 👏.",
  sousTitreJeunes: "Les chaînes que les 15-17 ans ont le plus aimées ces sept derniers jours, avec leurs ❤️ et leurs 👏.",
  laSuite: "Et la suite",
  etDAutres: "et d’autres",
  aimeePar: "Aimée par",
  meilleure: "Sa meilleure vidéo de la semaine",
  laRevoir: "▶ La voir dans le fil",
  taReaction: "✓ Ta ❤️ l’a fait monter",
  suivre: "⭐ Suivre la chaîne",
  suivreEnCours: "⭐ Un instant…",
  suivie: "✓ Dans Mes chaînes",
  suivieJuste: "✓ Elle rejoint Mes chaînes",
  fermer: "Fermer",
  retour: "← Les chaînes",
  carteTitre: "⭐ Les chaînes de la semaine",
  carteTexte: "Celles que la maison a le plus aimées.",
  carteVoir: "Voir le podium",
  /** la ligne de 3 s après un ❤️ ou un 👏 */
  compte: (emoji: string, nom: string) => `⭐ ${emoji === "👏" ? "Ton 👏 compte" : "Ta ❤️ compte"} pour ${nom} cette semaine`,
  /** (le podium seulement : la suite n'a pas de numéro, l'ordre suffit) */
  rang: (i: number) => (i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : ""),
} as const;
