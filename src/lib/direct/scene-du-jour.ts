/**
 * 🎭 LA SCÈNE DU JOUR — la règle (`docs/univers/scene-du-jour.md`). Ton humeur du matin devient une scène de ta
 * figurine, envoyée à tes amis ; ils y entrent dans la journée d'un geste ; à 21 h (heure de Paris), elle se ferme en clip.
 *
 * Ce fichier n'importe rien : la page, le serveur et `scripts/verifier-scene-du-jour.mjs` le lisent tel quel.
 */

/** Les gestes pour entrer dans une scène, en un toucher : ceux du salon du duo (`lib/direct/salon.ts`, mêmes clés). */
export const GESTES_SCENE = [
  { cle: "coucou", e: "👋", nom: "Coucou" },
  { cle: "cafe", e: "☕", nom: "Un café" },
  { cle: "calin", e: "🤗", nom: "Câlin" },
  { cle: "fleur", e: "🌷", nom: "Une fleur" },
  { cle: "check", e: "🤜", nom: "Check" },
  { cle: "bisou", e: "😘", nom: "Bisou" },
  { cle: "danser", e: "🎶", nom: "Danser" },
  { cle: "surprise", e: "🎁", nom: "Surprise" },
] as const;
export type CleGesteScene = (typeof GESTES_SCENE)[number]["cle"];
export const gesteValide = (x: unknown): CleGesteScene | null => (GESTES_SCENE.some((g) => g.cle === x) ? (x as CleGesteScene) : null);
export const gesteDe = (cle: string) => GESTES_SCENE.find((g) => g.cle === cle) ?? null;

/**
 * 🎬 (FJ1, `docs/univers/mini-serie.md` § 6) RÉAGIR AVEC SA FIGURINE sous une scène : un de ses rushes de face (tournés
 * une fois par la fabrique), en boucle dans un rond, au lieu d'un emoji. Une réaction par personne et par scène.
 */
export const REACTIONS_RUSH = [
  { cle: "rit", e: "😂", nom: "Rire", dit: "Ton Mini-moi rit" },
  { cle: "larmes", e: "🤣", nom: "Mort de rire", dit: "Ton Mini-moi est morte de rire" },
  { cle: "choc", e: "😮", nom: "Choqué", dit: "Ton Mini-moi est choqué" },
  { cle: "hurle", e: "😱", nom: "Hurler", dit: "Ton Mini-moi hurle" },
  { cle: "cache", e: "🙈", nom: "Se cacher", dit: "Ton Mini-moi se cache" },
  { cle: "malin", e: "😏", nom: "Le malin", dit: "Ton Mini-moi fait le malin" },
] as const;
export type CleReactionRush = (typeof REACTIONS_RUSH)[number]["cle"];
export const reactionRushValide = (x: unknown): CleReactionRush | null => (REACTIONS_RUSH.some((r) => r.cle === x) ? (x as CleReactionRush) : null);
export const reactionRushDe = (cle: string) => REACTIONS_RUSH.find((r) => r.cle === cle) ?? null;

/**
 * 🎬 (lot FJ3, l'onglet Figurines validé le 10 décembre 2026) ENTRER DANS LA SCÈNE D'UN AMI AVEC SON RUSH : sa vraie
 * figurine qui bouge, en face à face (écran partagé) avec lui, et dans son clip de 21 h. Seulement les rushes déjà
 * tournés ; `geste` : le geste rangé avec (l'entrée garde toujours un geste, pour les écrans qui ne lisent pas la vidéo).
 */
export const ENTREES_RUSH = [
  { cle: "marche", e: "🚶", nom: "J’arrive !", geste: "coucou" },
  { cle: "g34", e: "💬", nom: "Je lui parle", geste: "coucou" },
  { cle: "rit", e: "😂", nom: "Mort de rire", geste: "danser" },
  { cle: "malin", e: "😏", nom: "Le malin", geste: "check" },
  { cle: "choc", e: "😮", nom: "Choqué", geste: "surprise" },
  { cle: "hurle", e: "😱", nom: "Je hurle", geste: "surprise" },
] as const;
export type CleEntreeRush = (typeof ENTREES_RUSH)[number]["cle"];
export const entreeRushValide = (x: unknown): CleEntreeRush | null => (ENTREES_RUSH.some((r) => r.cle === x) ? (x as CleEntreeRush) : null);
export const entreeRushDe = (cle: string) => ENTREES_RUSH.find((r) => r.cle === cle) ?? null;
/**
 * 🟩 (lot P2, 11 décembre 2026) SA FIGURINE VIVANTE DANS SA SCÈNE : le rush (tourné sur fond vert, détouré à l'écran)
 * qui joue son humeur, dans l'univers choisi, à la place de l'image ; le premier tourné de la liste. Sans rush vert : la pose.
 */
export const RUSHES_DE_L_HUMEUR: Record<string, readonly string[]> = {
  joie: ["marche", "malin"],
  rire: ["rit", "larmes"],
  euphorie: ["larmes", "rit"],
  // (😐 12/12) une journée tranquille : il arrive, l'air de rien
  normal: ["marche", "debout"],
  amour: ["malin", "marche"],
  grimace: ["malin", "hurle"],
  tete: ["cache", "dos"],
  tristesse: ["cache", "dos"],
  colere: ["d34", "hurle"],
};
/**
 * 🧍 (12 décembre 2026, « parfois en 2D, parfois en 3D ») Sans les rushes verts de son humeur, la scène prend n'importe
 * lequel de ses rushes verts debout plutôt que sa pose en image fixe : la figurine reste vivante partout.
 */
const RUSHES_DE_SECOURS = ["debout", "marche", "malin", "d34"] as const;
export const rushesDeLHumeur = (humeur: string): readonly string[] => [...new Set([...(RUSHES_DE_L_HUMEUR[humeur] ?? RUSHES_DE_L_HUMEUR.joie), ...RUSHES_DE_SECOURS])];
/**
 * 🎬 (lot P3, 11 décembre 2026, la maquette https://claude.ai/artifact/3iVBYpcZAJj7ubr9WPaecY) LES PASSAGES : un ami qui
 * entre fait une ACTION (sa figurine joue le rush `ami`, retourné en miroir s'il le faut pour qu'elle se tourne vers la
 * gauche, là où se tient celle de la scène) et dit sa phrase ; la figurine de la scène RÉPOND avec le rush `repond`.
 * `geste` : le geste rangé avec (pour les écrans qui ne jouent pas les passages).
 */
export const ACTIONS_PASSAGE = [
  { cle: "accuse", e: "👉", nom: "L’accuser", ami: "d34", miroir: true, repond: "choc", toi: "choqué", reaction: "le choc", geste: "surprise" },
  { cle: "malin", e: "😏", nom: "Faire le malin", ami: "malin", miroir: false, repond: "rit", toi: "tu ris", reaction: "fou rire", geste: "check" },
  { cle: "hurle", e: "😱", nom: "Hurler", ami: "hurle", miroir: false, repond: "cache", toi: "tu te caches", reaction: "se cache", geste: "surprise" },
  { cle: "parle", e: "💬", nom: "Lui parler", ami: "g34", miroir: false, repond: "debout", toi: "tu réponds", reaction: "répond", geste: "coucou" },
  // 🎭 (FR3, 12 décembre 2026, l'idée du propriétaire : « avoir les poses dont on dispose et pouvoir rajouter un texte, une
  // voix, une pancarte ») chacun de ses autres rushes verts devient une façon d'entrer ; la figurine de la scène répond
  // avec le rush qui va. Les quatre du dessus restent seuls dans les vidéos ＋ Créer (`ACTIONS_PASSAGE_VIDEO`).
  { cle: "rit", e: "😂", nom: "Rire", ami: "rit", miroir: false, repond: "rit", toi: "tu ris", reaction: "fou rire", geste: "check" },
  { cle: "larmes", e: "🤣", nom: "Pleurer de rire", ami: "larmes", miroir: false, repond: "rit", toi: "tu ris", reaction: "fou rire", geste: "check" },
  { cle: "choc", e: "😲", nom: "Le choc", ami: "choc", miroir: false, repond: "rit", toi: "tu ris", reaction: "fou rire", geste: "surprise" },
  { cle: "cache", e: "🙈", nom: "Se cacher", ami: "cache", miroir: false, repond: "rit", toi: "tu ris", reaction: "fou rire", geste: "surprise" },
  { cle: "arrive", e: "🚶", nom: "Arriver", ami: "marche", miroir: false, repond: "debout", toi: "tu réponds", reaction: "répond", geste: "coucou" },
  { cle: "discute", e: "🗣️", nom: "Discuter", ami: "debout", miroir: false, repond: "debout", toi: "tu réponds", reaction: "répond", geste: "coucou" },
  { cle: "dos", e: "🙄", nom: "Partir de dos", ami: "dos", miroir: false, repond: "choc", toi: "choqué", reaction: "le choc", geste: "surprise" },
] as const;
/** 🎬 (P5) Dans les vidéos ＋ Créer : les quatre actions d'origine. */
export const ACTIONS_PASSAGE_VIDEO = ACTIONS_PASSAGE.slice(0, 4);
/** 🎭 (FR3) Les rushes verts dont on entre dans une scène (pour les lire tous à l'ouverture de l'onglet). */
export const RUSHES_POUR_ENTRER = [...new Set(ACTIONS_PASSAGE.map((a) => a.ami))];
export type ClePassage = (typeof ACTIONS_PASSAGE)[number]["cle"];
export const passageValide = (x: unknown): ClePassage | null => (ACTIONS_PASSAGE.some((a) => a.cle === x) ? (x as ClePassage) : null);
export const passageDe = (cle: string | undefined | null) => ACTIONS_PASSAGE.find((a) => a.cle === cle) ?? null;
/** Les rushes de réponse de la figurine de la scène (ceux que lisent les passages). */
export const RUSHES_DE_REPONSE = [...new Set(ACTIONS_PASSAGE.map((a) => a.repond))];
/** À l'ouverture de la scène, les derniers passages qui se jouent à la suite (les autres attendent en public). */
export const PASSAGES_A_L_OUVERTURE = 3;
/** Un rush à l'écran : la vidéo signée, et le morceau à garder (les rushes de secours Hailuo sont coupés). */
export type RushScene = { cle: string; video: string; debut?: number; fin?: number; /** 🟩 tourné sur fond vert (détouré à l'écran) */ vert?: true };

/**
 * 📸 LES DÉCORS PHOTO DE LA SCÈNE DU JOUR (12 décembre 2026, § 10 du cahier ; maquette validée
 * https://claude.ai/artifact/8AyPhDS53bhwsvnmrWCuBH). Seize décors photoréalistes, en « Lifestyle cinématique » (le
 * style choisi par le propriétaire), rangés en trois niveaux. Chacun existe en VERSION VIDE, commune à tout le monde
 * (`public/collection/decors/<cle>.webp`, 9:16) : elle fixe ses PLACES, où se tiennent les figurines (la première pour
 * celle de la scène, les suivantes pour les amis qui entrent), et sert de fond à « Avec mes rushes ».
 *
 * Une place : le centre `x` et les pieds `bas` en fraction de l'image (0 à 1), et la hauteur `h` d'une figurine debout
 * à cet endroit, en fraction de la hauteur de l'image (la perspective : plus près, plus grande). Une figurine occupe
 * environ 1,3 × h en largeur : deux places sont écartées d'au moins 0,3.
 */
export type PlaceDecor = { x: number; bas: number; h: number };
export type StyleDecor = "principal" | "flash" | "imaginaire";

export const STYLES_DECOR: Record<StyleDecor, string> = {
  principal: "Lifestyle cinématique",
  flash: "Flash & spontanéité",
  imaginaire: "Univers imaginaires",
};

export const DECORS_PHOTO = [
  { cle: "coloc", e: "🛋️", nom: "En coloc", style: "principal", places: [{ x: 0.45, bas: 0.8, h: 0.24 }, { x: 0.14, bas: 0.88, h: 0.27 }, { x: 0.78, bas: 0.92, h: 0.28 }] },
  { cle: "chambre", e: "🛏️", nom: "Dans ma chambre", style: "principal", places: [{ x: 0.5, bas: 0.8, h: 0.24 }, { x: 0.2, bas: 0.9, h: 0.27 }, { x: 0.82, bas: 0.88, h: 0.27 }] },
  { cle: "bureau", e: "💻", nom: "Au bureau", style: "principal", places: [{ x: 0.45, bas: 0.82, h: 0.24 }, { x: 0.15, bas: 0.92, h: 0.27 }, { x: 0.75, bas: 0.9, h: 0.27 }] },
  { cle: "cafe", e: "☕", nom: "Au café", style: "principal", places: [{ x: 0.5, bas: 0.93, h: 0.27 }, { x: 0.13, bas: 0.96, h: 0.28 }, { x: 0.87, bas: 0.97, h: 0.28 }] },
  { cle: "cuisine", e: "🍳", nom: "En cuisine", style: "principal", places: [{ x: 0.55, bas: 0.9, h: 0.27 }, { x: 0.2, bas: 0.97, h: 0.28 }, { x: 0.86, bas: 0.95, h: 0.28 }] },
  { cle: "fac", e: "🎓", nom: "À la fac", style: "principal", places: [{ x: 0.5, bas: 0.74, h: 0.22 }, { x: 0.18, bas: 0.8, h: 0.24 }, { x: 0.82, bas: 0.86, h: 0.26 }] },
  { cle: "train", e: "🚆", nom: "Dans le train", style: "principal", places: [{ x: 0.5, bas: 0.88, h: 0.27 }, { x: 0.18, bas: 0.97, h: 0.29 }, { x: 0.82, bas: 0.97, h: 0.29 }] },
  { cle: "salle", e: "🏋️", nom: "À la salle", style: "principal", places: [{ x: 0.5, bas: 0.8, h: 0.24 }, { x: 0.18, bas: 0.88, h: 0.26 }, { x: 0.82, bas: 0.9, h: 0.27 }] },
  { cle: "soiree", e: "🎉", nom: "En soirée", style: "flash", places: [{ x: 0.5, bas: 0.9, h: 0.27 }, { x: 0.83, bas: 0.95, h: 0.28 }, { x: 0.17, bas: 0.99, h: 0.3 }] },
  { cle: "plage", e: "🏖️", nom: "À la plage", style: "flash", places: [{ x: 0.5, bas: 0.78, h: 0.24 }, { x: 0.18, bas: 0.86, h: 0.26 }, { x: 0.82, bas: 0.9, h: 0.27 }] },
  { cle: "rooftop", e: "🌆", nom: "Sur un rooftop", style: "flash", places: [{ x: 0.5, bas: 0.88, h: 0.27 }, { x: 0.2, bas: 0.95, h: 0.29 }, { x: 0.82, bas: 0.95, h: 0.29 }] },
  { cle: "parc", e: "🧺", nom: "Pique-nique au parc", style: "flash", places: [{ x: 0.25, bas: 0.86, h: 0.26 }, { x: 0.58, bas: 0.94, h: 0.28 }, { x: 0.88, bas: 0.96, h: 0.28 }] },
  { cle: "lune", e: "🌕", nom: "Sur la lune", style: "imaginaire", places: [{ x: 0.5, bas: 0.78, h: 0.23 }, { x: 0.2, bas: 0.86, h: 0.26 }, { x: 0.8, bas: 0.88, h: 0.27 }] },
  { cle: "espace", e: "🚀", nom: "Dans l’espace", style: "imaginaire", places: [{ x: 0.5, bas: 0.88, h: 0.27 }, { x: 0.18, bas: 0.94, h: 0.29 }, { x: 0.82, bas: 0.96, h: 0.29 }] },
  { cle: "tokyo", e: "🏮", nom: "Tokyo la nuit", style: "imaginaire", places: [{ x: 0.5, bas: 0.82, h: 0.24 }, { x: 0.18, bas: 0.9, h: 0.27 }, { x: 0.82, bas: 0.94, h: 0.28 }] },
  { cle: "insolite", e: "🐋", nom: "Le salon dans le désert", style: "imaginaire", places: [{ x: 0.5, bas: 0.8, h: 0.24 }, { x: 0.2, bas: 0.88, h: 0.27 }, { x: 0.8, bas: 0.9, h: 0.27 }] },
] as const satisfies readonly { cle: string; e: string; nom: string; style: StyleDecor; places: readonly PlaceDecor[] }[];

export type CleDecorPhoto = (typeof DECORS_PHOTO)[number]["cle"];
export type DecorPhoto = (typeof DECORS_PHOTO)[number];

/** Les anciens univers dessinés (scènes d'avant le 12 décembre) : le décor photo qui les remplace. */
const ANCIENS: Record<string, CleDecorPhoto> = { piece: "coloc", couette: "chambre", nuit: "tokyo", fete: "soiree" };

/** Le décor photo d'une scène (une ancienne clé dessinée a le sien ; rien : la coloc). */
export function decorPhotoDe(cle: string | null | undefined): DecorPhoto {
  const k = cle ? (ANCIENS[cle] ?? cle) : "coloc";
  return DECORS_PHOTO.find((d) => d.cle === k) ?? DECORS_PHOTO[0];
}
export const estDecorPhoto = (x: unknown): x is CleDecorPhoto => DECORS_PHOTO.some((d) => d.cle === x);
/** La version vide du décor, commune à tous. */
export const imageDecorVide = (cle: string | null | undefined) => `/collection/decors/${decorPhotoDe(cle).cle}.webp`;
/** La place n de ce décor (au-delà de ses places : les amis se serrent, de part et d'autre de la dernière). */
export function placeDuDecor(cle: string | null | undefined, n: number): PlaceDecor {
  const l = decorPhotoDe(cle).places;
  if (n < l.length) return l[n];
  const p = l[l.length - 1];
  const decale = (n - l.length + 1) * 0.12 * (n % 2 ? -1 : 1);
  return { x: Math.min(0.9, Math.max(0.1, p.x + decale)), bas: p.bas, h: p.h };
}

/**
 * 🎲 Les univers de la scène (lot SC5, refaits en vraie mise en scène le 10 décembre 2026, lot SM1 : la maquette v3 validée,
 * https://claude.ai/artifact/UnzWfM4ahNrZtwm1YSgs5y). Chacun est dessiné par la page en trois plans (fond, figurine,
 * premier plan), avec sa lumière ; `surprises` : ses petites aventures (la scène de base est la n° 0). Chaque humeur a
 * son univers de départ (`UNIVERS_DE_L_HUMEUR`). « 📷 Là où je suis » n'est pas un décor : c'est le studio ＋ Créer.
 */
export const DECORS_SCENE = [
  { cle: "bureau", e: "💻", nom: "Au bureau", surprises: ["", "La chaise qui s’emballe", "Avalanche de dossiers"] },
  { cle: "couette", e: "🛏️", nom: "Sous la couette", surprises: ["", "Le chat s’installe", "La couette volante"] },
  { cle: "parc", e: "🌳", nom: "Au parc", surprises: ["", "Les pigeons l’adoptent", "Le cerf-volant l’emporte"] },
  { cle: "nuit", e: "🌙", nom: "Sous les étoiles", surprises: ["", "La pêche aux étoiles", "À cheval sur une fusée"] },
  { cle: "fete", e: "🎉", nom: "En fête", surprises: ["", "Sur la boule disco", "Le canon à confettis"] },
  { cle: "plage", e: "🏖️", nom: "À la plage", surprises: ["", "Une vague à surfer", "Le crabe pince !"] },
  { cle: "cuisine", e: "🍳", nom: "En cuisine", surprises: ["", "La crêpe volante"] },
  { cle: "piece", e: "🛋️", nom: "Ma pièce", surprises: ["", "Le fauteuil décolle", "La plante géante"] },
] as const;
/** L'univers de départ de chaque humeur : un toucher choisit l'humeur, l'univers, la lumière et l'animation. */
// (📸 12 décembre 2026 : les décors photo, `decors-photo.ts`, remplacent les univers dessinés)
export const UNIVERS_DE_L_HUMEUR: Record<string, CleDecorPhoto> = { joie: "parc", rire: "coloc", normal: "cuisine", euphorie: "soiree", amour: "rooftop", grimace: "soiree", tete: "bureau", tristesse: "chambre", colere: "salle" };
type DecorVu = { cle: string; e: string; nom: string; surprises: readonly string[] };
/** Le décor d'une scène : un décor photo (sans surprises), sinon un ancien univers dessiné (lu sur les scènes d'avant). */
export const decorDe = (cle: string | null | undefined): DecorVu => {
  if (estDecorPhoto(cle)) {
    const d = decorPhotoDe(cle);
    return { cle: d.cle, e: d.e, nom: d.nom, surprises: [""] };
  }
  return DECORS_SCENE.find((d) => d.cle === (cle || "piece")) ?? DECORS_SCENE[DECORS_SCENE.length - 1];
};
/** Sa surprise (0 : la scène de base), bornée à celles de l'univers. */
/**
 * 🧍 (lot SM2) LES SIX POSES DE SCÈNE : faites une fois par personne, en fond, d'après sa figurine (`poses-figurine.ts`,
 * l'essai P0) ; refaites avec sa tenue du mois. Tant qu'une pose manque, ou si elle rate, la scène garde le fauteuil et
 * la tête de son humeur.
 */
export const POSES_SCENE = ["debout", "assise", "danse", "tasse", "bras-leves", "affalee"] as const;
export type PoseScene = (typeof POSES_SCENE)[number];
export const poseSceneValide = (x: unknown): x is PoseScene => POSES_SCENE.includes(x as PoseScene);
const JOYEUSES = new Set(["joie", "euphorie", "rire", "grimace"]);
const SOMBRES = new Set(["tristesse", "tete"]);
/**
 * La pose que prend sa figurine dans cette scène (`null` : dans son fauteuil, avec la tête de son humeur). Les poses ont
 * un visage calme : la colère et les humeurs sombres gardent le fauteuil (sa vraie tête) quand rien ne bouge.
 */
export function poseDeScene(decor: string | null | undefined, surprise: number | null | undefined, humeur: string): PoseScene | null {
  const n = surprise ?? 0;
  const joie = JOYEUSES.has(humeur);
  const sombre = SOMBRES.has(humeur);
  // (📸 dans un décor photo, toutes les scènes y sont : debout à sa place, elle danse quand l'humeur est joyeuse)
  if (DECORS_PHOTO.length) return humeur === "rire" || humeur === "grimace" ? "bras-leves" : joie ? "danse" : "debout";
  switch (decor || "piece") {
    case "bureau":
      return n === 2 ? "bras-leves" : n === 1 ? "assise" : sombre ? "affalee" : humeur === "colere" ? null : "assise";
    case "couette":
      return n === 1 ? "affalee" : n === 2 ? "assise" : sombre ? "affalee" : humeur === "colere" ? null : "assise";
    case "parc":
      return n === 1 ? "debout" : n === 2 ? "bras-leves" : joie ? "danse" : sombre || humeur === "colere" ? null : "debout";
    case "nuit":
      return n === 0 && (sombre || humeur === "colere") ? null : "assise";
    case "fete":
      return n === 2 ? "bras-leves" : n === 1 || joie ? "danse" : null;
    case "plage":
      return n === 1 ? "debout" : n === 2 ? "bras-leves" : joie ? "danse" : sombre || humeur === "colere" ? null : "debout";
    case "cuisine":
      return n === 1 ? "bras-leves" : humeur === "colere" ? null : "tasse";
    default:
      // (sa pièce : le fauteuil est chez lui ; il décolle avec lui)
      return n === 2 ? "debout" : n === 0 && humeur === "euphorie" ? "danse" : null;
  }
}
export type PosesVues = Partial<Record<PoseScene, string>>;

export function surpriseLue(x: unknown, decor: string | null | undefined): number {
  const n = Number(x);
  const max = decorDe(decor).surprises.length;
  return Number.isInteger(n) && n > 0 && n < max ? n : 0;
}
/** ✨ Un effet sur la scène, si on veut. */
export const EFFETS_SCENE = [
  { cle: "paillettes", nom: "Paillettes" },
  { cle: "neon", nom: "Néon" },
] as const;
export type CleEffetScene = (typeof EFFETS_SCENE)[number]["cle"];
export const effetValide = (x: unknown): CleEffetScene | null => (EFFETS_SCENE.some((e) => e.cle === x) ? (x as CleEffetScene) : null);
/** 💬 La phrase que sa figurine dit dans une bulle : courte, sur une ligne, sans balise. */
export const PHRASE_SCENE_MAX = 40;
export const PHRASES_PROPOSEES = ["Ça va ?", "Café d’abord", "Qui me motive ?", "Journée de fou", "Je vous aime"] as const;
export function phraseLue(x: unknown): string {
  const t = (typeof x === "string" ? x : "").replace(/[<>\n\r\t]/g, " ").replace(/\s+/g, " ").trim();
  return t.slice(0, PHRASE_SCENE_MAX).trim();
}
/** Une clé de décor : un décor photo, ou un ancien univers dessiné (toujours lu sur les scènes d'avant le 12 décembre). */
export type CleDecorScene = (typeof DECORS_SCENE)[number]["cle"] | CleDecorPhoto;
export const decorValide = (x: unknown): CleDecorScene | null => (estDecorPhoto(x) || DECORS_SCENE.some((d) => d.cle === x) ? (x as CleDecorScene) : null);
/** 🎲 Un autre décor photo que celui-ci (au hasard). */
export function autreDecor(actuel: string, hasard = Math.random()): CleDecorScene {
  const l = DECORS_PHOTO.filter((d) => d.cle !== actuel);
  return l[Math.min(l.length - 1, Math.floor(hasard * l.length))].cle;
}
/** 💬 (lot SC5) Ce dont on a envie aujourd'hui : une seule, facultative (celles de la maquette validée). */
export const ENVIES_SCENE = [
  { cle: "rire", e: "😂", nom: "Fais-moi rire" },
  { cle: "motive", e: "💪", nom: "Motive-moi" },
  { cle: "douceur", e: "🤗", nom: "De la douceur" },
  { cle: "ecoute", e: "💬", nom: "Écoute-moi" },
  { cle: "fete", e: "🎉", nom: "On fête ça" },
  { cle: "sortir", e: "🚶", nom: "On sort ?" },
  { cle: "tranquille", e: "🤫", nom: "Tranquille" },
] as const;
export type CleEnvieScene = (typeof ENVIES_SCENE)[number]["cle"];
export const envieValide = (x: unknown): CleEnvieScene | null => (ENVIES_SCENE.some((d) => d.cle === x) ? (x as CleEnvieScene) : null);
/** 🎥 (lot SC5b) Le studio ＋ Créer, ouvert pour une scène : la sienne (« Là où je suis ») ou celle d'un ami. */
export const adresseStudioScene = (cle: string | "moi") => `/collection/creer-video?scene=${encodeURIComponent(cle)}`;
export const SCENE_STUDIO = /^(moi|[a-f0-9]{16})$/;
export const envieDe = (cle: string | null | undefined) => ENVIES_SCENE.find((e) => e.cle === cle) ?? null;

// ─── 📷 (lot SM3) « LÀ OÙ JE SUIS » EN PHOTO, ET SA VOIX (5 s) ─────────────────────────────────────────────────────
// Une photo prise avec la caméra de derrière devient le décor de sa scène (sa figurine devant), et sa vraie voix (5 s)
// se joue sous la scène. Les deux sont déposées AVANT « Partager » sous un nom tiré au sort (rien ne change chez ses amis
// avant ce toucher) : `<h>/scene/<jour>/ici-<nom>.jpg` et `<h>/scene/<jour>/voix-<nom>.<ext>`. Jamais une voix de
// synthèse : seulement la sienne. Les inconnus (« 🌍 Tout le monde ») ne voient ni la photo (elle dit où l'on est) ni
// n'entendent la voix : chez eux, la scène garde l'univers de son humeur.
export const SCENE_ICI = {
  /** La photo, déjà réduite par le téléphone (1080 px de haut au plus, JPEG). */
  photoMaxOctets: 1_500_000,
  /** Sa voix : 5 s, une demi-seconde de tolérance. */
  voixMaxS: 5,
  voixMaxOctets: 400_000,
} as const;
export const FORMATS_VOIX = { "audio/mp4": "m4a", "audio/aac": "m4a", "audio/x-m4a": "m4a", "audio/webm": "webm", "audio/ogg": "ogg", "audio/mpeg": "mp3" } as const;
/** Le nom d'une photo « Là où je suis » (`null` : pas un des siens). */
export const nomPhotoIci = (x: unknown): string | null => (typeof x === "string" && /^ici-[a-z0-9]{10}\.jpg$/.test(x) ? x : null);
/** Le nom de sa voix et sa durée (`null` : pas valable). */
export function voixLue(x: unknown): { nom: string; duree: number } | null {
  const o = (x ?? {}) as { nom?: unknown; duree?: unknown };
  const nom = typeof o.nom === "string" && /^voix-[a-z0-9]{10}\.(m4a|webm|ogg|mp3)$/.test(o.nom) ? o.nom : null;
  const duree = Math.round(Number(o.duree) * 10) / 10;
  return nom && Number.isFinite(duree) && duree >= 0.5 && duree <= SCENE_ICI.voixMaxS + 0.5 ? { nom, duree } : null;
}
/** La voix d'une scène, prête à jouer. */
export type VoixScene = { url: string; duree: number };

export const SCENE = {
  /** L'heure du clip (heure de Paris) : recommandation retenue le 9 décembre 2026, modifiable. */
  heureClip: 21,
  /** « Seulement… » : une à cinq personnes. */
  seulementMax: 5,
  /** Au plus, tant d'amis prévenus d'une nouvelle scène (une fois par jour chacun). */
  prevenirMax: 40,
  /** Au plus, tant d'amis lus pour l'onglet (les scènes d'aujourd'hui). */
  amisMax: 60,
  /** 🎥 (lot SC5b) Une vidéo pour la scène : 15 s au plus (règle des 15 s pour entrer), une demi-seconde de tolérance. */
  videoMax: 15,
  /** 🔗 (lot SC2) Au plus, tant d'invités sans compte entrés par le lien WhatsApp, dans une scène. */
  invitesMax: 12,
  /** Le prénom qu'un invité sans compte peut donner (facultatif). */
  prenomInviteMax: 20,
} as const;

/** Qui la voit : « amis » (par défaut), ou les identifiants choisis avec « Seulement… ». */
export type PourScene = "amis" | string[];
const UUID = /^[0-9a-f-]{36}$/;
export function pourLu(x: unknown): PourScene {
  if (!Array.isArray(x)) return "amis";
  const l = [...new Set(x.map((v) => (typeof v === "string" ? v.trim() : "")).filter((v) => UUID.test(v)))].slice(0, SCENE.seulementMax);
  return l.length ? l : "amis";
}
/** Ce spectateur (un ami des deux côtés, vérifié par l'appelant) voit-il la scène ? */
export const voitLaScene = (pour: PourScene, h: string) => pour === "amis" || pour.includes(h);

/** Une personne, telle que la page la montre : sa clé de profil, jamais son identifiant. */
export type QuiScene = { cle: string; prenom: string; image: string };
/** `invite` : entré par le lien WhatsApp, sans compte (avec la figurine de départ). */
/** 🎥 (lot SC5b) une vidéo filmée dans le studio ＋ Créer pour la scène (elle reste dans la scène, jamais dans le fil). */
export type VideoScene = { url: string; vignette: string; duree: number };
export type EntreeVue = {
  de: QuiScene;
  geste: CleGesteScene;
  le: string;
  moi?: true;
  invite?: true;
  video?: VideoScene;
  /** 🎬 (FJ3) entré avec son rush */
  rush?: RushScene;
  /** 🎬 (P3) son passage : l'action, ce que dit sa figurine, sa vraie voix, et son rush vert pour l'action (détouré) */
  passage?: ClePassage;
  dit?: string;
  voix?: VoixScene;
  passageRush?: RushScene;
  /** 🪧 (FR3) ce que dit sa figurine est écrit sur une pancarte, pas dans une bulle */
  pancarte?: true;
  /** ↩ (P3) la réponse de celui dont c'est la scène */
  reponse?: string;
};
export type SceneVue = {
  de: QuiScene;
  humeur: string;
  /** 📸 (DP2) sa scène en photo dans ce décor (adresse signée), quand elle est faite */
  photo?: string;
  /** Sa tête de cette humeur (si elle est faite ; sinon la page garde `de.image`). */
  tete: string;
  le: string;
  /** « 🔒 Rien que pour toi » (chez un ami), ou « Seulement… » (chez soi) : les prénoms choisis. */
  prive?: true;
  seulement?: QuiScene[];
  entrees: EntreeVue[];
  moi?: true;
  /** (lot SC5) son décor (absent : sa pièce) et ce dont il a envie (absent : rien de dit) */
  decor?: CleDecorScene;
  envie?: CleEnvieScene;
  /** 🎥 (lot SC5b) « Là où je suis » : sa vidéo du jour, filmée pour sa scène */
  video?: VideoScene;
  /** 🎬 (lot SM1) sa surprise (la petite aventure de l'univers), la phrase de sa bulle, son effet */
  surprise?: number;
  phrase?: string;
  effet?: CleEffetScene;
  /** 🧍 (lot SM2) la pose de cette scène, si elle est faite (`poseDeScene`) */
  poses?: PosesVues;
  /** 💬 (lot FA2) les mots écrits dessous, du plus ancien au plus récent */
  mots?: MotVue[];
  /** 🎬 (FJ1) ceux qui ont réagi avec leur figurine (leur rush, en boucle ; `debut`/`fin` : les secondes à garder) */
  reactions?: ReactionRushVue[];
  /** 🟩 (P2) sa figurine vivante : son rush d'humeur, sur fond vert (détouré dans le décor) */
  vivant?: RushScene;
  /** 🎬 (P3) ses rushes verts de réponse aux passages (choqué, rit, se cache, parle debout), par clé */
  reponses?: Record<string, RushScene>;
  /** 🎬 (FJ3) le face à face : son rush à lui (« parle debout », ou « parle vers la droite »), quand un ami est entré avec le sien */
  face?: RushScene;
  /** 🌍 (lot FA3) partagée avec tout le monde ; `inconnu` : celle d'un inconnu (on n'y entre pas, on y écrit) */
  public?: true;
  inconnu?: true;
  /** 📷 (lot SM3) « Là où je suis » : la photo qui sert de décor (adresse signée), et sa voix (5 s) */
  ici?: string;
  voix?: VoixScene;
};
/** 🌍 Les scènes d'inconnus, par jour (le propriétaire, le 10 décembre 2026 : dix). */
export const SCENES_PUBLIQUES_MAX = 10;
/** `connus` (lot SC4) : les clés de profil de ses amis des deux côtés (leurs vidéos ＋ Créer passent devant). */
export type ScenesDuJour = { /** 📸 (15/12) le décor de sa scène dont la photo intégrée se fait (la carte la suit, `GET ?photo=`) */ photoAFaire?: string; /** 🟩 (P2) ses rushes verts d'humeur, par clé (pour faire sa scène) */ mesVivants?: Record<string, RushScene>; /** 🎬 (FJ1) ses rushes de réaction déjà tournés */ mesRushes?: CleReactionRush[]; /** 🎬 (FJ3) ses rushes pour entrer, déjà tournés */ mesEntrees?: CleEntreeRush[]; /** 🌍 (lot FA3) */ autres?: SceneVue[]; peutPublic?: true; connus?: string[]; /** 🧍 (lot SM2) ses poses faites, pour faire sa scène ; `posesAFaire` : il en manque */ mesPoses?: PosesVues; posesAFaire?: true; jour: string; /** Passé 21 h (heure de Paris) : la journée est finie. */ soir: boolean; mienne: SceneVue | null; amis: SceneVue[]; humeur: string | null };

/** Entrées du plus ancien au plus récent, une par personne (la dernière gagne). */
export function entreesRangees<T extends { de: { cle: string }; le: string }>(l: readonly T[]): T[] {
  const par = new Map<string, T>();
  for (const e of l) {
    const d = par.get(e.de.cle);
    if (!d || d.le < e.le) par.set(e.de.cle, e);
  }
  return [...par.values()].sort((a, b) => a.le.localeCompare(b.le));
}

/**
 * L'ordre de l'onglet : les scènes où l'on n'est pas encore entré d'abord (les plus récentes en haut), puis celles où
 * l'on est déjà ; « 🔒 Rien que pour toi » passe devant à égalité.
 */
export function scenesRangees(l: readonly SceneVue[]): SceneVue[] {
  const dedans = (s: SceneVue) => s.entrees.some((e) => e.moi);
  return [...l].sort((a, b) => Number(dedans(a)) - Number(dedans(b)) || Number(Boolean(b.prive)) - Number(Boolean(a.prive)) || b.le.localeCompare(a.le));
}

// ─── 🔗 LE LIEN WHATSAPP, SANS COMPTE (lot SC2) ───────────────────────────────────────────────────────────────────
/** La figurine de départ : celle d'un invité qui n'a pas (encore) la sienne. Jamais un selfie obligatoire. */
export const FIGURINE_DE_DEPART = "/collection/figurine-de-depart.svg";
/** L'identifiant d'un lien : douze lettres et chiffres. */
export const idLienValide = (x: unknown): string | null => (typeof x === "string" && /^[a-z0-9]{12}$/.test(x) ? x : null);
export const adresseDuLien = (origine: string, id: string) => `${origine.replace(/\/+$/, "")}/scene/${id}`;
/** Le prénom facultatif d'un invité : court, sans retour à la ligne ni balise. */
export function prenomInviteLu(x: unknown): string {
  const t = (typeof x === "string" ? x : "").replace(/[<>\n\r\t]/g, " ").replace(/\s+/g, " ").trim();
  return t.slice(0, SCENE.prenomInviteMax).trim();
}
/** Ce que voit celui qui ouvre le lien (sans compte). */
export type SceneDuLien = { ici?: string; voix?: VoixScene; decor?: CleDecorScene; envie?: CleEnvieScene; surprise?: number; phrase?: string; effet?: CleEffetScene; poses?: PosesVues; de: { prenom: string; image: string }; humeur: string; tete: string; entrees: EntreeVue[]; soir: boolean; fini: boolean; dedans: CleGesteScene | null };

/** L'heure de Paris (0-23) à cet instant. */
export function heureDeParis(maintenant = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(maintenant));
}
/** Passé l'heure du clip : on n'entre plus dans les scènes du jour. */
export const apresLeClip = (maintenant = new Date(), heure: number = SCENE.heureClip) => heureDeParis(maintenant) >= heure;

/** Les mots de la scène (jamais « exemple », jamais un chiffre inventé). */
/**
 * 🧹 (12 décembre 2026, cahier § 11, lot FR2, maquette validée https://claude.ai/artifact/UU9K7wVSqMsvEMuQWpnDSx) Les
 * cartes du fil Figurines épurées : une ligne d'en-tête, la scène, les têtes de ceux qui sont passés, une barre
 * (🎭 Entrer · 💬 · 🎥 · ✉️), le dernier mot. Les phrases d'aide d'avant ne sont pas effacées : `false` les remet.
 */
export const FIL_EPURE = true;

export const PHRASES_SCENE = {
  // 🧹 (FR2) la carte épurée
  barreEntrer: "🎭 Entrer",
  // 📸 (14/12) la photo du décor, faite dès qu'on le choisit
  photoEnCours: "✨ Ton Mini-moi s’installe dans le décor… (20 à 60 secondes)",
  photoRatee: "La photo de ce décor n’a pas pu se faire : ton Mini-moi y reste posé.",
  photoPlein: "Assez de nouvelles photos pour aujourd’hui : les autres décors se font demain.",
  barreRejouer: "🎭 Rejouer",
  barreMot: "Un mot",
  barreVideo: "Répondre en vidéo",
  barreParler: "Votre conversation",
  barreClip: "🎬 21 h",
  barreClipAide: "Ce soir à 21 h, le clip de la journée",
  feuilleEntrer: (prenom: string) => `Entrer chez ${prenom}`,
  // 🎭 (FR3) entrer avec un de ses rushes
  rushesChoisis: "Choisis un de tes rushes",
  rushesAjoute: "Ajoute si tu veux",
  rushesBulle: "💬 Une bulle",
  rushesVoix: "🎙 Ta voix",
  rushesPancarte: "🪧 Pancarte",
  rushesBulleAide: "Ce que dit ton Mini-moi…",
  rushesPancarteAide: "Ce qui est écrit sur ta pancarte…",
  rushesEntrer: "Entrer",
  rushesCadenas: "Les rushes sous cadenas se débloquent dans la boutique",
  rushesAucun: "Tes rushes se préparent : en attendant, entre d’un geste.",
  menuScene: "Ma scène : la modifier, changer d’humeur",
  voirMots: (n: number) => `Voir les ${n} mots`,
  // 🎬 (P3) les passages
  passageTitre: (prenom: string) => `🎬 Entre en vrai dans la scène de ${prenom}`,
  passageDit: "Ce que dit ton Mini-moi",
  passageDitAide: "Une phrase (80 signes), dite dans une bulle par ton Mini-moi.",
  passageVoix: "🎙️ Et avec ta vraie voix (5 s), si tu veux",
  passageEntrer: "Entrer dans sa scène",
  passageChoisis: "Choisis ce que fait ton Mini-moi.",
  passagePublic: "Ils sont passés dans ta scène · touche une tête pour revoir son passage",
  passagePublicAmi: "Ils sont passés dans sa scène · touche une tête pour revoir son passage",
  passageRepondre: (prenom: string) => `↩ Répondre à ${prenom}`,
  passageReponseAide: "Ton Mini-moi la dit à la fin de son passage.",
  passageReponseEnvoyer: "Envoyer",
  passageSimpleGeste: "Ou d’un simple geste :",
  /** 🎬 (P5) dans une vidéo ＋ Créer */
  passageVideoBouton: "🎬 Passer dans sa vidéo",
  passageVideoTitre: (prenom: string) => `🎬 Ton Mini-moi passe dans la vidéo de ${prenom}`,
  passageVideoSeconde: "À quel moment ? Glisse jusqu’à la bonne seconde",
  passageVideoEntrer: "Passer à ce moment",
  passageVideoVoir: "▶ Voir avec les passages",
  passageVideoPublic: "Ils sont passés dans ta vidéo · touche une tête pour revoir son passage",
  passageVideoPublicAmi: "Ils sont passés dans la vidéo · touche une tête pour revoir son passage",
  passageVideoReponseAide: "Ton Mini-moi la dit à la fin de ta vidéo.",
  onglet: "Mini-moi",
  maScene: "Ta scène du jour",
  annonceMoi: "🎬 Ce soir à 21 h, ta journée devient un clip",
  annonceMoiAvec: (prenoms: string[]) => `🎬 Ce soir à 21 h, ta journée devient un clip, avec ${listePrenoms(prenoms)} dedans`,
  annonceAmi: "🎬 Entre dans sa scène avant 21 h pour être dans son clip",
  sansHumeur: "Comment tu te sens ? Un toucher, et ta scène part chez tes amis.",
  sansHumeurBouton: "☀️ Faire ma scène",
  personne: "Personne n’est encore entré. Tes amis la voient en haut de leur onglet Mini-moi.",
  pourToiSeul: "🔒 Rien que pour toi",
  entrer: "✨ Entrer dans sa scène",
  rentrer: "↻ Changer mon geste",
  // 🎥 (lot SC5b) le studio ＋ Créer, ouvert pour une scène
  enVideo: "🎥 Ou entre en vidéo (15 s)",
  // 🎬 (FJ3) entrer avec son rush
  avecMonRush: "🎬 Ou entre en vrai : ton Mini-moi qui bouge, face à face",
  laOuJeSuis: "🎥 Là où je suis (15 s)",
  // 📷 (lot SM3) la photo d'ici, et sa voix
  iciTitre: "📷 Là où je suis",
  iciPhoto: "📸 Une photo",
  iciPhotoSous: "La caméra de derrière : ton Mini-moi se pose dedans.",
  iciVideo: "🎥 15 s en vidéo",
  iciVideoSous: "Ta vidéo du jour, dans ta scène.",
  iciEnvoi: "Ta photo arrive…",
  iciRate: "La photo n’est pas passée. Réessaie.",
  iciRetirer: "Retirer la photo",
  iciInconnus: "Ta photo et ta voix restent entre amis.",
  voixTitre: "🎙 Ta voix (5 s)",
  voixMaintiens: "Maintiens pour parler",
  voixEnCours: "Je t’écoute…",
  voixRefaire: "↻ Refaire",
  voixRetirer: "Retirer",
  voixRate: "Ta voix n’est pas passée. Réessaie.",
  voixMicro: "Le micro n’est pas autorisé sur ce téléphone.",
  ecouter: "🔊 Sa voix",
  ecouterMoi: "🔊 Ta voix",
  studioEnvoyer: (prenom: string) => (prenom === "toi" ? "🎭 Mettre dans ma scène" : `🎭 Entrer dans la scène de ${prenom}`),
  studioFait: (prenom: string) => (prenom === "toi" ? "Ta vidéo est dans ta scène." : `Tu es dans la scène de ${prenom}.`),
  studioReste: "Seulement dans la scène : rien dans le fil.",
  studioRetour: "Retour aux scènes",
  voirVideo: (prenom: string) => `▶ La vidéo de ${prenom}`,
  touche: "Touche un geste : tu es dedans",
  /** (🗞️ le fil, 10 décembre 2026) */
  toucheFil: "Entre dans sa scène d’un geste",
  autresFigurines: "🌍 D’autres Mini-moi",
  autresFigurinesSous: "Ce que d’autres Mini-moi de ta maison partagent aujourd’hui.",
  entre: (prenom: string) => `Tu es dans la scène de ${prenom}. ${prenom} le voit tout de suite.`,
  quiLaVoit: "🔒 Qui la voit",
  tousMesAmis: "Tous mes amis",
  seulement: "Seulement…",
  aucunAmi: "Tes amis verront ta scène ici dès qu’ils t’auront ajouté. Invite-les depuis 💬, en haut.",
  amisVides: "Aucun ami n’a encore posé sa scène aujourd’hui.",
  apres21: "🌙 La journée est finie : les scènes de demain arrivent au réveil.",
  envoyerWhatsApp: "↗ Envoyer à quelqu’un sans ClikMe",
  messageLien: (prenom: string) => `${prenom} t’attend dans sa scène du jour 🎭 Entre dedans en un toucher, sans compte :`,
  lienTitre: (prenom: string) => `${prenom} t’attend dans sa scène du jour`,
  lienAide: "Touche un geste pour entrer. Ni compte, ni appli, ni selfie : un Mini-moi de départ entre pour toi.",
  lienPrenom: "Ton prénom (si tu veux)",
  lienEntre: (prenom: string) => `Tu es dans la scène de ${prenom}, qui le voit tout de suite.`,
  lienFigurine: "✨ Faire mon Mini-moi (un selfie, si tu veux)",
  lienDemain: "Demain matin, à toi de faire ta scène.",
  lienFini: (prenom: string) => `La scène de ${prenom} s’est fermée. Il y en a une nouvelle chaque jour.`,
  lienMineur: "Chez les 15-17 ans, la scène du jour reste entre proches.",
  invite: "Un ami",
} as const;

/** « Sam », « Sam et Inès », « Sam, Inès et Hugo ». */
export function listePrenoms(l: readonly string[]): string {
  if (l.length <= 1) return l[0] ?? "";
  return `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`;
}

/** La notification d'une nouvelle scène, chez un ami. */
export const notifNouvelleScene = (prenom: string, emoji: string) => ({
  titre: `${emoji} ${prenom} a posé sa scène du jour`.trim(),
  corps: "Entre dans sa scène avant 21 h pour être dans son clip.",
});
/** La notification d'un invité sans compte, entré par le lien. */
export const notifInvite = (prenom: string, gesteEmoji: string) => ({
  titre: `${gesteEmoji} ${prenom || "Quelqu’un"} vient d’entrer dans ta scène`.trim(),
  corps: "Par ton lien WhatsApp. Touche pour la rejouer.",
});
/** La notification d'un ami qui vient d'entrer, tout de suite. */
/** 💬 (lot FA2, le fil des figurines) Un mot sous une scène : court, sur une ligne, sans balise. */
export const MOT_SCENE_MAX = 80;
export function motSceneLu(x: unknown): string {
  const t = typeof x === "string" ? x.replace(/[<>]/g, "").replace(/\s+/g, " ").trim() : "";
  return t.slice(0, MOT_SCENE_MAX);
}
export type MotVue = { de: QuiScene; texte: string; le: string; moi?: true };
export type ReactionRushVue = { de: QuiScene; rush: CleReactionRush; video: string; debut?: number; fin?: number; vert?: true; le: string; moi?: true };
export const notifMot = (prenom: string) => ({ titre: `💬 ${prenom} a écrit un mot sur ta scène`, corps: "Touche pour le lire." });

export const notifEntree = (prenom: string, gesteEmoji: string) => ({
  titre: `${gesteEmoji} ${prenom} vient d’entrer dans ta scène`.trim(),
  corps: "Touche pour la rejouer.",
});
