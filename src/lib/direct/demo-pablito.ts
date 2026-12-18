/**
 * 🎬 LES TROIS DÉMOS COURTES DE PABLITO (`app/collection/demo-pablito.tsx`, `docs/univers/demo-pablito.md`).
 *
 * Décidées par le propriétaire le 17 décembre 2026 (« découper et faire plusieurs démos pour chaque fonctionnalité pour que
 * ça ne soit pas trop long d'un seul coup »), maquette validée le 17 décembre 2026 au soir
 * (https://claude.ai/artifact/X15SAXVfykLCEzt1mEfqAs), voix enregistrées par lui le 18 décembre 2026 (ElevenLabs, sa
 * voix de Pablito, ses fichiers : l'exception du 4 décembre 2026) — « ok tout est bon ».
 *
 *   1. 📷 la photo commentée (≈ 27 s) : à l'arrivée, avant l'inscription (elle remplace l'intro de 40 s) ;
 *   2. 😇😈 l'ange et le démon (≈ 23 s) : la première fois qu'on touche ＋ Créer › 😇😈 Ange et démon ;
 *   3. 🤳 le selfie devient figurine (≈ 18 s) : au début de l'inscription, juste avant le selfie.
 *
 * Tout ce qui s'y dit est écrit d'avance, au compte d'Élodie : la démo ne se fait jamais passer pour une vraie
 * conversation. Chaque démo se revoit avec `/collection?demo=photo|ange|figurine`.
 */

export type CleDemoPablito = "photo" | "ange" | "figurine";

/** Les scènes dessinées (les numéros de la maquette) : 1 l'appareil photo, 2 « Qui parle ? », 3 écrire et publier,
 *  4 publiée, un ami s'assoit (ping-pong), 5 « Suivant » (le démon, puis mort de rire), 7 la fin, 8 la question de Kilian
 *  (son ange et son démon se disputent, la team), 9 le selfie devient figurine. */
export type SceneDemoPablito = 1 | 2 | 3 | 4 | 5 | 7 | 8 | 9;

export type TempsDemoPablito = {
  scene: SceneDemoPablito;
  /** sa durée, en millisecondes (la voix de Pablito y tient, avec de quoi voir la scène) */
  ms: number;
  /** le fichier de sa voix, dans `public/collection/pablito/` */
  voix: string;
  /** ce que dit Pablito (écrit aussi sous la scène : on la comprend sans le son) */
  phrase: string;
};

export type DemoPablito = {
  titre: string;
  temps: TempsDemoPablito[];
  /** le bouton de la fin */
  bouton: string;
};

export const DEMOS_PABLITO: Record<CleDemoPablito, DemoPablito> = {
  photo: {
    titre: "La photo commentée",
    bouton: "Créer mon Mini-moi",
    temps: [
      { scene: 1, ms: 6000, voix: "demo-photo-1", phrase: "Élodie a une vue magnifique devant elle. Elle touche Créer… et prend la photo." },
      { scene: 3, ms: 8000, voix: "demo-photo-2", phrase: "Elle écrit ce que dit son Mini-moi, ou prend une idée de l’IA. Elle publie : son Mini-moi s’assoit au bord de la photo." },
      { scene: 4, ms: 8000, voix: "demo-photo-3", phrase: "Ses amis viennent s’asseoir à côté d’elle, un par un, et lui répondent." },
      { scene: 7, ms: 5000, voix: "demo-photo-4", phrase: "Ta photo prend vie. Tes amis entrent dans la scène." },
    ],
  },
  ange: {
    titre: "Mon Ange et mon Démon",
    bouton: "😇😈 À mon tour",
    temps: [
      { scene: 8, ms: 10000, voix: "demo-ange-1", phrase: "Kilian hésite. Son Ange et son Démon se disputent… et ses amis votent : team Ange, ou team Démon ?" },
      { scene: 5, ms: 9000, voix: "demo-ange-2", phrase: "Et sous la photo d’un ami, tu peux venir en Ange… ou en Démon." },
      { scene: 7, ms: 4000, voix: "demo-ange-3", phrase: "Ton Ange et ton Démon ont toujours un avis." },
    ],
  },
  figurine: {
    titre: "Le selfie devient Mini-moi",
    bouton: "📸 Prendre mon selfie",
    temps: [
      { scene: 9, ms: 7000, voix: "demo-figurine-1", phrase: "Un selfie… et voilà ton Mini-moi. C’est lui qui parlera pour toi." },
      { scene: 2, ms: 7000, voix: "demo-figurine-2", phrase: "Morte de rire, choquée, en Ange ou en Démon : à chaque fois, tu choisis qui parle." },
      { scene: 7, ms: 4000, voix: "demo-figurine-3", phrase: "À toi ! Crée ton Mini-moi." },
    ],
  },
};

export const PHRASES_DEMO_PABLITO = {
  entete: "Pablito te montre le compte d’Élodie",
  regarder: "▶ Regarder (avec le son)",
  passer: "Passer",
  revoir: "↻ Revoir",
  deja: "J’ai déjà un Mini-moi",
  fin: ["Ta photo ", "prend vie.", "Tes amis entrent dans ", "la scène."],
} as const;

/**
 * 🔀 Le frein des trois démos (comme les autres interrupteurs) : allumées ; une appli construite avec
 * `NEXT_PUBLIC_CLIKME_DEMO_PABLITO=0` ne les montre jamais d'elle-même (la CI : les essais d'avant passent l'ancienne
 * bienvenue, le selfie et ＋ Créer comme avant). `?demo=photo|ange|figurine` les rejoue toujours.
 */
export const DEMOS_PABLITO_ALLUMEES = process.env.NEXT_PUBLIC_CLIKME_DEMO_PABLITO !== "0";

/** 👋 l'interrupteur : à l'arrivée, la démo 1 (la photo commentée) à la place de l'intro de 40 s (`?demo=intro` la remet) */
export const DEMO_PHOTO_A_L_ARRIVEE = DEMOS_PABLITO_ALLUMEES;

/** (vue une fois sur ce téléphone : la démo 2 ne repasse plus devant « Ange et démon », la 3 devant le selfie) */
export const MEMOIRE_DEMO_PABLITO: Record<Exclude<CleDemoPablito, "photo">, string> = {
  ange: "clikme-demo-pablito-ange",
  figurine: "clikme-demo-pablito-figurine",
};

export function demoPablitoVue(cle: Exclude<CleDemoPablito, "photo">): boolean {
  // (freinées : comme déjà vues, elles ne passent jamais devant)
  if (!DEMOS_PABLITO_ALLUMEES) return true;
  try {
    return window.localStorage.getItem(MEMOIRE_DEMO_PABLITO[cle]) === "1";
  } catch {
    return true;
  }
}

export function retenirDemoPablito(cle: Exclude<CleDemoPablito, "photo">) {
  try {
    window.localStorage.setItem(MEMOIRE_DEMO_PABLITO[cle], "1");
  } catch {
    /* rien */
  }
}

export function dureeDemoPablito(cle: CleDemoPablito): number {
  return DEMOS_PABLITO[cle].temps.reduce((n, t) => n + t.ms, 0);
}
