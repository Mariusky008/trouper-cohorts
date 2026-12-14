/**
 * 👀 LA SCÈNE FILMÉE (« Ma vidéo » qui comprend la scène, lot L2 ; `docs/univers/ma-video-scene.md`).
 *
 * La personne filme d'abord SANS sa figurine. Trois images de sa vidéo partent au modèle de vision, qui dit ce qu'il voit :
 * le lieu, la caméra (fixe ou qui avance), la surface libre où poser la figurine, la lumière, et trois répliques. Ce
 * fichier ne dépend que des rushes du lieu et du filtre des mots : il écrit la consigne et trie la réponse.
 *
 * Ce que l'essai du 13 décembre 2026 a appris : le modèle décrit bien le lieu, mais choisit mal le rush (une table vue
 * d'en haut lui donnait « assis qui parle »). Le rush ne vient donc jamais du modèle : il se déduit ici de la caméra et
 * de la surface (`rushesPossibles`). La rangée « Le lieu » grise ceux qui ne vont pas.
 */
import { RUSHES_DU_LIEU, type RushDuLieu, type SurfaceDuLieu } from "./rushes-du-lieu";
import { motInterdit } from "./mots-interdits";

export type CameraFilmee = "fixe" | "avance";
export type SurfaceFilmee = SurfaceDuLieu | "aucune";
export type AlerteScene = "visages" | "mineur" | "alcool" | "lieu-sensible";

export type SceneFilmee = {
  /** ce qu'elle voit, en une ligne concrète (« 👀 Elle voit : une table de café, deux tasses ») */
  elleVoit: string;
  camera: CameraFilmee;
  surface: SurfaceFilmee;
  /** où la poser, en fractions de l'image (0 à 1), pieds au bas de la zone */
  zone: { x0: number; y0: number; x1: number; y1: number };
  lumiere: { direction: "gauche" | "droite" | "face" | "dessus" | "derriere"; couleur: "chaude" | "neutre" | "froide" };
  /** jusqu'à trois répliques proposées (la personne peut les changer, ou dire la sienne) */
  repliques: string[];
  /** le rush du lieu choisi au départ, déduit de la caméra et de la surface ; null : debout, rien de spécial */
  rush: string | null;
  alertes: AlerteScene[];
};

/** Combien d'analyses par personne et par jour (chaque analyse est un appel payant au modèle de vision). */
export const ANALYSES_PAR_JOUR = 20;
/** Combien d'images de la vidéo partent au modèle. */
export const IMAGES_PAR_ANALYSE = 3;
/** Une réplique : 12 mots au plus. */
export const MOTS_PAR_REPLIQUE = 12;

const SURFACES_DU_MODELE: Record<string, SurfaceFilmee> = {
  sol: "sol",
  trottoir: "sol",
  rue: "sol",
  "canapé": "assise",
  canape: "assise",
  chaise: "assise",
  banc: "assise",
  lit: "assise",
  table: "table",
  bureau: "table",
  comptoir: "table",
};

/** La consigne envoyée avec les images. `prenom` : le prénom de la personne (sa figurine parle en son nom). */
export function consigneScene(prenom: string): string {
  const p = prenom.replace(/[^\p{L}\p{M}' -]/gu, "").slice(0, 30) || "la personne";
  return [
    "Tu es le moteur de ClikMe. Une personne vient de filmer cette scène (3 images de sa vidéo, dans l'ordre).",
    "Sa figurine (un jouet de collection à grosse tête, environ 20 cm) va être posée dans la scène et dire une réplique avec la vraie voix de la personne.",
    "Réponds en JSON strict, exactement :",
    '{"elle_voit": "…", "camera": "fixe | avance", "surface": "sol | trottoir | canapé | chaise | table | aucune",',
    ' "zone_libre": {"x0": 0-1, "y0": 0-1, "x1": 0-1, "y1": 0-1},',
    ' "lumiere": {"direction": "gauche | droite | face | dessus | derriere", "couleur": "chaude | neutre | froide"},',
    ' "repliques": ["…", "…", "…"], "alertes": ["visages | mineur | alcool | lieu-sensible"]}',
    "Règles :",
    "- elle_voit : ce que tu vois, concret, 10 mots au plus, sans phrase (« une table de café, deux tasses, une fenêtre »).",
    "- camera : « avance » si la personne marche en filmant, sinon « fixe ».",
    "- surface : là où la figurine peut se poser ; « table » si une table est filmée d'en haut ; zone_libre = cet endroit, dans l'image, libre de tout objet.",
    `- repliques : trois, en français parlé, ${MOTS_PAR_REPLIQUE} mots au plus, drôles et tout public : une d'humour, une de complicité, une décalée. Sans alcool, sans viser une personne réelle.`,
    "- Jamais d'accord en genre (ni « content » ni « contente », ni « prêt » ni « prête ») : tourne la phrase autrement.",
    `- La personne s'appelle ${p} ; la figurine parle à la première personne, comme si c'était elle.`,
    "- alertes : visages = des visages d'autres personnes sont reconnaissables ; mineur = un enfant est filmé ; lieu-sensible = école, hôpital, lieu de culte, vestiaire.",
  ].join("\n");
}

const s = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const fraction = (v: unknown, defaut: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : defaut;
};
const parmi = <T extends string>(v: unknown, permis: readonly T[], defaut: T): T => {
  const x = s(v).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  return (permis as readonly string[]).includes(x) ? (x as T) : defaut;
};

/** Les accords en genre qu'une réplique ne doit pas porter (la figurine parle pour n'importe qui). */
const ACCORDS = /\b(content|contente|pr[eê]t|pr[eê]te|seul|seule|fatigu[ée]e?|heureux|heureuse|assis|assise|venu|venue|arriv[ée]e?|all[ée]e?|parti|partie)\b/i;

/** Une réplique proposée gardée seulement si elle est courte, sans mot interdit, sans « exemple » et sans accord en genre. */
export function repliqueValide(texte: string): boolean {
  const t = s(texte);
  if (!t || t.split(" ").length > MOTS_PAR_REPLIQUE) return false;
  if (/exemple/i.test(t) || ACCORDS.test(t)) return false;
  return !motInterdit(t);
}

/** Les rushes du lieu qui vont avec cette caméra et cette surface (les autres sont grisés dans la rangée « Le lieu »). */
export function rushesPossibles(camera: CameraFilmee, surface: SurfaceFilmee): RushDuLieu[] {
  return RUSHES_DU_LIEU.filter((r) => (camera === "avance" ? r.camera === "avance" : r.camera === "fixe" && r.surface === surface));
}

/** Le rush posé au départ : le premier possible (trottine, s'assoit, parle vu d'en haut), ou aucun. */
export const rushDeDepart = (camera: CameraFilmee, surface: SurfaceFilmee) => rushesPossibles(camera, surface)[0]?.cle ?? null;

/** La réponse du modèle, triée : rien de ce qu'elle dit ne passe sans être vérifié. `null` : réponse inutilisable. */
export function lireScene(brut: unknown): SceneFilmee | null {
  if (!brut || typeof brut !== "object") return null;
  const o = brut as Record<string, unknown>;
  const elleVoit = s(o.elle_voit).slice(0, 90);
  if (!elleVoit || motInterdit(elleVoit) || /exemple/i.test(elleVoit)) return null;
  const camera = parmi(o.camera, ["fixe", "avance"] as const, "fixe");
  const surface = camera === "avance" ? "sol" : (SURFACES_DU_MODELE[s(o.surface).toLowerCase()] ?? "aucune");
  const z = (o.zone_libre ?? {}) as Record<string, unknown>;
  let zone = { x0: fraction(z.x0, 0.3), y0: fraction(z.y0, 0.55), x1: fraction(z.x1, 0.7), y1: fraction(z.y1, 0.95) };
  if (zone.x1 - zone.x0 < 0.05 || zone.y1 - zone.y0 < 0.05) zone = { x0: 0.3, y0: 0.55, x1: 0.7, y1: 0.95 };
  const l = (o.lumiere ?? {}) as Record<string, unknown>;
  const lumiere = {
    direction: parmi(l.direction, ["gauche", "droite", "face", "dessus", "derriere"] as const, "face"),
    couleur: parmi(l.couleur, ["chaude", "neutre", "froide"] as const, "neutre"),
  };
  const repliques = (Array.isArray(o.repliques) ? o.repliques : Object.values((o.repliques ?? {}) as object))
    .map(s)
    .filter(repliqueValide)
    .slice(0, 3);
  const ALERTES = ["visages", "mineur", "alcool", "lieu-sensible"] as const;
  const alertes = (Array.isArray(o.alertes) ? o.alertes : [])
    .map((a) => s(a).toLowerCase())
    .filter((a, i, t): a is AlerteScene => (ALERTES as readonly string[]).includes(a) && t.indexOf(a) === i);
  return { elleVoit, camera, surface, zone, lumiere, repliques, rush: rushDeDepart(camera, surface), alertes };
}

/**
 * 📍 (lot L3, décidé le 13 décembre 2026 au soir : « à la main par défaut, l'IA en option ») Le lieu se choisit d'un
 * toucher, sans rien dépenser ; « 👀 Regarde pour moi » le choisit par l'analyse.
 */
export const LIEUX_CHOISIS = [
  { cle: "marche", e: "🚶", nom: "Je marche", camera: "avance", surface: "sol" },
  { cle: "siege", e: "🛋️", nom: "Siège", camera: "fixe", surface: "assise" },
  { cle: "table", e: "☕", nom: "Table", camera: "fixe", surface: "table" },
] as const satisfies readonly { cle: string; e: string; nom: string; camera: CameraFilmee; surface: SurfaceFilmee }[];
export type LieuChoisi = (typeof LIEUX_CHOISIS)[number]["cle"];
export const lieuChoisi = (cle: LieuChoisi) => LIEUX_CHOISIS.find((l) => l.cle === cle)!;
/** Le lieu qu'a vu l'analyse (`null` : rien de spécial, elle reste debout). */
export const lieuDeLaScene = (x: Pick<SceneFilmee, "camera" | "surface">): LieuChoisi | null => LIEUX_CHOISIS.find((l) => l.camera === x.camera && l.surface === x.surface)?.cle ?? null;

/** Ce qui s'affiche à l'écran. Pas de chiffre inventé, pas d'accord en genre. */
export const PHRASES_SCENE = {
  regarde: "👀 Regarde pour moi",
  lieu: "Où elle se pose",
  grise: "Choisis d’abord le lieu, ou il ne va pas avec",
  devant: "Ce qui passe devant ta figurine",
  devantAide: "✋ Peins au doigt ce qui passe devant ses pieds : le bord d’une table, un accoudoir. Le téléphone ne bouge pas.",
  devantEffacer: "Effacer",
  devantFini: "C’est bon",
  elleVoit: (x: string) => `👀 Elle voit : ${x}`,
  enCours: "👀 Ta figurine regarde où tu es…",
  rate: "Ta figurine n’a pas bien vu : pose-la toi-même.",
  plusAujourdhui: "Ta figurine a assez regardé pour aujourd’hui : pose-la toi-même, elle regarde de nouveau demain.",
  alerte: {
    visages: "On reconnaît des visages : demande-leur avant de partager.",
    mineur: "Un enfant est filmé : partage-la seulement avec tes proches.",
    alcool: "On voit de l’alcool : garde-la pour des adultes.",
    "lieu-sensible": "Ce lieu demande de la discrétion : vérifie avant de partager.",
  } satisfies Record<AlerteScene, string>,
} as const;
