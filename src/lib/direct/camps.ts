/**
 * ⚖️ CHOISIR SON CAMP À LA FIN DE LA VIDÉO (phase 1, lot P4 — `docs/univers/suite.md`, 2.3 ; 3 décembre 2026).
 *
 * Quand la vidéo se termine, la carte se retourne sur la dernière image (« Vidéo terminée · ⚡ à 1:14, ça divise ») et
 * pose la question de son thème. On peut aussi y venir en touchant le ⚡ de la barre, une fois le passage vu. Sans
 * réponse, on glisse simplement à la vidéo suivante.
 *
 * Les camps sont écrits d'avance par nous, jamais par une IA (le tableau du cahier, 2.3, complété le 4 décembre 2026 pour
 * les six thèmes qui n'en avaient pas) : un thème inconnu n'a pas de camps. Ils se montrent en têtes, jamais en chiffres. « Mes camps » reste privé.
 * Pur, partagé, essayé par `scripts/verifier-camps.mjs`.
 */
import type { IdTheme } from "./decouvrir";
import { minuteFrise } from "./frise";

export type Camp = { e: string; texte: string };
export type CampsDuTheme = { question: string; camps: readonly [Camp, Camp] };

/** Le tableau du cahier (2.3), pour les thèmes du fil qui y correspondent. Pas de thème politique (les 15-17 ans aussi). */
export const CAMPS: Partial<Record<IdTheme, CampsDuTheme>> = {
  // (4 décembre 2026 : un camp pour chaque thème ; `docs/univers/choisir-ses-themes.md`)
  influ: { question: "Il a raison ?", camps: [{ e: "👑", texte: "Il a raison" }, { e: "🙄", texte: "Il abuse" }] },
  foot: { question: "Il méritait ?", camps: [{ e: "🏆", texte: "Il méritait" }, { e: "🤨", texte: "Volé" }] },
  musique: { question: "Ce son ?", camps: [{ e: "🔥", texte: "Énorme" }, { e: "🗑️", texte: "Surcoté" }] },
  tele: { question: "Elle a eu raison ?", camps: [{ e: "👑", texte: "Elle a eu raison" }, { e: "🙄", texte: "Elle abuse" }] },
  societe: { question: "Tu es d’accord ?", camps: [{ e: "👍", texte: "D’accord" }, { e: "🙅", texte: "Pas d’accord" }] },
  humour: { question: "Ça t’a fait rire ?", camps: [{ e: "😂", texte: "Ça m’a fait rire" }, { e: "😐", texte: "Pas drôle" }] },
  cuisine: { question: "Tu goûtes ?", camps: [{ e: "😋", texte: "Direct" }, { e: "🤢", texte: "Jamais" }] },
  sciences: { question: "Tu y crois ?", camps: [{ e: "🤯", texte: "Incroyable" }, { e: "🤨", texte: "J’y crois pas" }] },
  livres: { question: "Tu le lirais ?", camps: [{ e: "📖", texte: "Je le lis" }, { e: "💤", texte: "Pas pour moi" }] },
  animaux: { question: "Ce chat ?", camps: [{ e: "😂", texte: "Trop drôle" }, { e: "😠", texte: "Ça va trop loin" }] },
  // (4 décembre 2026, le propriétaire : « j'ai été jusqu'à la fin de la vidéo et rien n'est apparu pour me demander mon
  // camp » — sa vidéo était une bande-annonce, et « Séries et films » n'avait pas de camps. Chaque thème du fil a
  // désormais les siens, écrits par nous comme les autres)
  series: { question: "Tu vas regarder ?", camps: [{ e: "🍿", texte: "Je regarde" }, { e: "🥱", texte: "Pas pour moi" }] },
  jeux: { question: "Ce jeu ?", camps: [{ e: "🎮", texte: "J’y joue" }, { e: "😴", texte: "Bof" }] },
  mode: { question: "Ce look ?", camps: [{ e: "😍", texte: "Validé" }, { e: "🙅", texte: "Non merci" }] },
  manga: { question: "Tu accroches ?", camps: [{ e: "🔥", texte: "J’ai hâte" }, { e: "🥱", texte: "Bof" }] },
  revisions: { question: "Ça t’aide ?", camps: [{ e: "💡", texte: "Utile" }, { e: "🤷", texte: "Pas vraiment" }] },
  parents: { question: "Tu ferais pareil ?", camps: [{ e: "👍", texte: "Pareil" }, { e: "🙅", texte: "Jamais" }] },
};

/** 🎭 (lot F2b du fil des figurines, 3 décembre 2026) Les camps d'une vidéo de figurine : quelqu'un a donné son avis. */
export const CAMPS_FIGURINE: CampsDuTheme = { question: "Tu es d’accord ?", camps: [{ e: "👍", texte: "D’accord" }, { e: "🙅", texte: "Pas d’accord" }] };
/** (le « thème » des camps d'une vidéo de figurine) */
export const THEME_CAMPS_FIGURINE = "figurines";

export const campsDuTheme = (theme: unknown): CampsDuTheme | null =>
  theme === THEME_CAMPS_FIGURINE ? CAMPS_FIGURINE : typeof theme === "string" && Object.prototype.hasOwnProperty.call(CAMPS, theme) ? (CAMPS[theme as IdTheme] ?? null) : null;

/** 1 ou 2 ; sinon `null`. */
export const campValide = (x: unknown): 1 | 2 | null => (x === 1 || x === 2 ? x : null);

export const CAMPS_REGLES = {
  /** les têtes montrées de chaque côté, au plus */
  tetes: 6,
  /** la vidéo est finie : à moins de tant de secondes de sa fin */
  finS: 1.5,
  /** « Mes camps » : les derniers choisis, au plus */
  mesCamps: 200,
} as const;

/** Quelqu'un dans un camp (jamais un compte : la clé courte). */
export type DansLeCamp = { q: string; prenom: string; figurine: string | null; proche: boolean; moi: boolean };
/** Les camps d'une vidéo, vus par moi. */
export type CampsVus = { question: string; cotes: [Camp & { qui: DansLeCamp[] }, Camp & { qui: DansLeCamp[] }]; mien?: 1 | 2 };

/**
 * La vidéo vient-elle de se finir ? `avant` et `t` : les deux dernières secondes vues. Elle boucle : arrivée près de la
 * fin, ou repartie du début juste après la fin.
 */
export function finDeLaVideo(avant: number | null, t: number, duree: number): boolean {
  if (!(duree > 0) || avant === null) return false;
  const fin = duree - CAMPS_REGLES.finS;
  return (avant < fin && t >= fin) || (avant >= duree - 4 && t < avant - 2);
}

/**
 * ⚖️ (4 décembre 2026) Le camp demandé EN PARTANT : on glisse à la vidéo suivante après en avoir vu au moins la moitié
 * (`part`), sans avoir choisi — une petite carte, par-dessus la suivante, qui se ferme toute seule après `ms`.
 */
export const CAMP_EN_PARTANT = { part: 0.5, ms: 9000 } as const;

export const PHRASES_CAMPS = {
  avantDePartir: "Avant de passer à la suite",
  terminee: "Vidéo terminée",
  divise: (t: number) => `⚡ à ${minuteFrise(t)}, ça divise`,
  rejoint: "✓ Ta figurine a rejoint sa tribune",
  personne: "Personne encore : sois le premier.",
  plusTard: "Plus tard",
  changer: "Changer de camp",
  choisir: (texte: string) => `Choisir : ${texte}`,
  ouvrir: "Choisir son camp",
} as const;
