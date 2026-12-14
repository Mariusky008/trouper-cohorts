/**
 * 📍 LES RUSHES DU LIEU (« Ma vidéo » qui comprend la scène, lot L1 ; `docs/univers/ma-video-scene.md`, décidé le
 * 13 décembre 2026 par le propriétaire après l'essai https://claude.ai/artifact/68eu72h3pXQZzSizcy2rR1).
 *
 * Six rushes muets de 3 s en 360p, sur fond vert comme les douze de la mini-série, OFFERTS À TOUS avec eux : ils servent à
 * poser sa figurine dans ce que la personne filme (la rue en marchant, un canapé, une table vue d'en haut). Ce fichier ne
 * dépend de rien : la fabrique (`rushes-serveur.ts`) les tourne, et le téléphone sait comment les jouer.
 *
 * Ce que l'essai a appris (13 décembre 2026) :
 * - une figurine qui « marche avec la caméra » donne un effet de tapis roulant : on la filme caméra FIXE, elle avance
 *   vraiment, et le téléphone la garde à la même taille (`lecture.normaliser`) en réglant son pas sur la vitesse du sol ;
 * - « reculer » se tourne en marchant VERS la caméra, joué à l'envers (`lecture.envers`) : ses jambes reculent vraiment ;
 * - s'asseoir sur un siège invisible ne marche pas : elle s'assoit sur un cube peint du même vert que le fond (détouré avec
 *   lui), et « s'assoit » est le rush « se lève » joué à l'envers ;
 * - une table se filme d'en haut : un rush de face y paraît posé à plat, d'où une image de base vue en plongée.
 */

/** Les images de départ des rushes du lieu : `debout` (celle des douze), et trois nouvelles. */
export type BaseDuLieu = "debout" | "cube" | "haut" | "loin";
/** Où la figurine se pose dans la scène filmée. */
export type SurfaceDuLieu = "sol" | "assise" | "table";

export type RushDuLieu = {
  cle: string;
  nom: string;
  /** (l'emoji du bouton, dans la rangée « Le lieu ») */
  e: string;
  base: BaseDuLieu;
  surface: SurfaceDuLieu;
  /** pour la caméra qui avance (la rue en marchant), ou fixe */
  camera: "avance" | "fixe";
  consigne: string;
  lecture: {
    /** joué de la fin au début */
    envers?: true;
    /** gardé à la même taille, image après image (elle avance ou recule dans le rush) */
    normaliser?: true;
    /** joué une fois, puis ce rush-là en boucle (elle s'assoit, puis reste assise) */
    puis?: string;
  };
};

/** (la caméra du rush ne bouge pas : la figurine se déplace vraiment) */
const FIXE = "Camera static, never moves.";

export const RUSHES_DU_LIEU: readonly RushDuLieu[] = [
  {
    cle: "lieu-dos",
    nom: "trottine devant toi",
    e: "🏃",
    base: "debout",
    surface: "sol",
    camera: "avance",
    consigne: `${FIXE} The figurine turns around and jogs lightly away from the camera, seen from behind, with a relaxed natural jog, bouncy steps, arms swinging, getting smaller as it goes away; its feet really move over the ground.`,
    lecture: { normaliser: true },
  },
  {
    cle: "lieu-recule",
    nom: "recule en te parlant",
    e: "🔙",
    base: "loin",
    surface: "sol",
    camera: "avance",
    consigne: `${FIXE} The figurine jogs lightly toward the camera with a relaxed natural jog, bouncy steps, talking cheerfully with hand gestures, getting a little bigger as it comes closer, and it stays fully inside the frame.`,
    lecture: { envers: true, normaliser: true },
  },
  {
    cle: "lieu-assoit",
    nom: "s'assoit",
    e: "🛋️",
    base: "cube",
    surface: "assise",
    camera: "fixe",
    consigne: `${FIXE} The figurine stands up from the green cube in one smooth natural motion and then stands still, relaxed, looking at the camera.`,
    lecture: { envers: true, puis: "lieu-assis" },
  },
  {
    cle: "lieu-assis",
    nom: "parle sur le siège",
    e: "💬",
    base: "cube",
    surface: "assise",
    camera: "fixe",
    consigne: `${FIXE} The figurine stays seated on the green cube and talks animatedly to the camera with lively hand gestures, mouth moving as if speaking, staying seated the whole time.`,
    lecture: {},
  },
  {
    cle: "lieu-haut-parle",
    nom: "parle, vu d'en haut",
    e: "☕",
    base: "haut",
    surface: "table",
    camera: "fixe",
    consigne: `${FIXE} High angle looking down at the figurine. The figurine looks up at the camera and talks cheerfully with lively hand gestures, mouth moving as if speaking.`,
    lecture: {},
  },
  {
    cle: "lieu-haut-rit",
    nom: "rit, vu d'en haut",
    e: "😂",
    base: "haut",
    surface: "table",
    camera: "fixe",
    consigne: `${FIXE} High angle looking down at the figurine. The figurine looks up at the camera and bursts out laughing, head thrown back, shoulders shaking.`,
    lecture: {},
  },
];

export const CLES_RUSHES_DU_LIEU = RUSHES_DU_LIEU.map((r) => r.cle);
export const rushDuLieu = (cle: string) => RUSHES_DU_LIEU.find((r) => r.cle === cle);
/** Quand sa voix parle : le rush du lieu qui parle, selon la surface (en marchant, elle continue de marcher : `null`). */
export const PARLE_DU_LIEU: Record<SurfaceDuLieu, string | null> = { sol: null, assise: "lieu-assis", table: "lieu-haut-parle" };

/**
 * 🖼️ Les consignes des deux nouvelles images de départ, faites une fois à partir de sa figurine debout sur le vert (la
 * troisième, `loin`, n'est pas générée : c'est la debout rapetissée et remontée, `rushes-serveur.ts`).
 */
export const CONSIGNES_BASES_DU_LIEU = {
  cube: "now SITTING on a simple cube-shaped stool at knee height, the stool painted exactly the same pure chroma-key green as the background so it is invisible, hands resting on its knees, relaxed, friendly smile, seen from the front.",
  haut: "standing, seen from a HIGH ANGLE: the camera is above, looking down at the figurine at about 40 degrees, as when you film a small toy standing on a table; the figurine looks up toward the camera with a friendly smile; we see the top of its head and its feet foreshortened.",
} as const;

/** (`loin` : la figurine debout ramenée à 34 % de la hauteur, les pieds à 55 %, pour qu'elle ait la place de venir) */
export const BASE_LOIN = { hauteur: 0.34, pieds: 0.55 } as const;
