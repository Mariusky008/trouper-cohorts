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
  // (5 décembre 2026, le propriétaire : « on connaît pas le contenu de la vidéo » ; « T'es d'accord avec quoi ? » — la
  // question porte sur la vidéo elle-même, et chaque camp est MA réaction : elle a un sens quelle que soit la vidéo)
  influ: { question: "Tu valides ou ça abuse ?", camps: [{ e: "👑", texte: "Je valide" }, { e: "🙄", texte: "Ça abuse" }] },
  foot: { question: "Énorme ou surcoté ?", camps: [{ e: "🔥", texte: "Énorme" }, { e: "🥱", texte: "Surcoté" }] },
  musique: { question: "Ce son, tu le remets ?", camps: [{ e: "🔁", texte: "Je le remets" }, { e: "⏭️", texte: "Je zappe" }] },
  tele: { question: "Tu valides ou ça abuse ?", camps: [{ e: "👑", texte: "Je valide" }, { e: "🙄", texte: "Ça abuse" }] },
  societe: { question: "Ça te parle ?", camps: [{ e: "🙋", texte: "Ça me parle" }, { e: "🙅", texte: "Pas du tout" }] },
  humour: { question: "Ça t’a fait rire ?", camps: [{ e: "😂", texte: "J’ai ri" }, { e: "😐", texte: "Pas drôle" }] },
  cuisine: { question: "Tu goûtes ?", camps: [{ e: "😋", texte: "Direct" }, { e: "🤢", texte: "Jamais" }] },
  sciences: { question: "Tu y crois ?", camps: [{ e: "🤯", texte: "J’y crois" }, { e: "🤨", texte: "J’y crois pas" }] },
  livres: { question: "Tu le lirais ?", camps: [{ e: "📖", texte: "Je le lis" }, { e: "👎", texte: "Non merci" }] },
  animaux: { question: "Ça t’a fait craquer ?", camps: [{ e: "🥰", texte: "J’ai craqué" }, { e: "😐", texte: "Bof" }] },
  // (4 décembre 2026, le propriétaire : « j'ai été jusqu'à la fin de la vidéo et rien n'est apparu pour me demander mon
  // camp » — sa vidéo était une bande-annonce, et « Séries et films » n'avait pas de camps. Chaque thème du fil a
  // désormais les siens, écrits par nous comme les autres)
  // (10 décembre 2026, le propriétaire : « "tu vas regarder" alors qu'on a déjà regardé ne veut rien dire, et "pas pour
  // moi" on ne comprend pas » — la question porte sur ce qu'on vient de voir)
  series: { question: "Ça te donne envie ?", camps: [{ e: "🤩", texte: "Grave" }, { e: "👎", texte: "Pas du tout" }] },
  jeux: { question: "Ce jeu ?", camps: [{ e: "🎮", texte: "J’y joue" }, { e: "😴", texte: "Bof" }] },
  mode: { question: "Ce look, tu le portes ?", camps: [{ e: "😍", texte: "Je le porte" }, { e: "🙅", texte: "Jamais" }] },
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
 * ⚖️ (4 décembre 2026) Le camp demandé EN PARTANT : on glisse à la vidéo suivante, ou on replie sa salle, sans avoir
 * choisi — une petite carte, par-dessus la suivante, qui se ferme toute seule après `ms`.
 * (10 décembre 2026, le propriétaire : « je ne le vois jamais ; mieux vaut que dès qu'on sort, on ait l'écran, même au bout
 * de 3 secondes ») : plus de moitié à voir, `minS` secondes suffisent.
 */
export const CAMP_EN_PARTANT = { minS: 3, ms: 12000 } as const;

export const PHRASES_CAMPS = {
  avantDePartir: "Avant de passer à la suite",
  // (10 décembre 2026 : la carte de fin, plus petite et plus directe — une question, deux réactions, « Qui a raison ? »)
  tonAvis: "Ton avis ?",
  // (⚖️ lot QS1 de `question-de-sortie.md`, 15 décembre 2026 : sous la question, en sortant du salon)
  sortieAdversaire: "Réponds, on te trouve un adversaire ⚔️",
  tonCamp: (e: string, texte: string) => `✓ Tu es dans le camp ${e} ${texte}`,
  quiARaison: "⚔️ Qui a raison ? Défie l’autre camp",
  terminee: "Vidéo terminée",
  divise: (t: number) => `⚡ à ${minuteFrise(t)}, ça divise`,
  rejoint: "✓ Ton Mini-moi a rejoint sa tribune",
  personne: "Personne encore : sois le premier.",
  plusTard: "Plus tard",
  changer: "Changer de camp",
  choisir: (texte: string) => `Choisir : ${texte}`,
  ouvrir: "Choisir son camp",
  // (✨ lot R2, 5 décembre 2026 : l'écran refait — les deux avis en grand, les tribunes, le duel mis en avant)
  pancarte: (t: number) => `🪧 sa pancarte à ${minuteFrise(t)}`,
  dejaLa: "et ceux d’avant",
  encore: "Encore dans la salle",
  toi: "Toi",
  autreCamp: (prenoms: string[]) => (prenoms.length > 1 ? `${prenoms.slice(0, -1).join(", ")} et ${prenoms[prenoms.length - 1]} sont dans l’autre camp` : `${prenoms[0]} est dans l’autre camp`),
  autreCampVide: "Personne encore dans l’autre camp",
  autreCampDit: "Un duel : un tour chacun, la salle tranche",
  lancer: "⚔️ Lancer un duel",
  tribune: (texte: string, n: number) => `${texte} : ${n === 0 ? "personne encore" : "sa tribune"}`,
} as const;

/** Celui qui parle pour un camp, en grand : sa vraie phrase s'il a planté une pancarte sur cette vidéo, sinon sa figurine seule. */
export type VoixDuCamp = DansLeCamp & { texte?: string; t?: number };
/**
 * ✨ (lot R2) La voix d'un camp : un proche avec une pancarte d'abord, puis quelqu'un d'autre avec une pancarte, puis moi avec
 * la mienne ; sans pancarte, un proche, puis quelqu'un d'autre (sa figurine seule, sans bulle : jamais une phrase inventée).
 * Moi sans pancarte, jamais (ma figurine saute dans ma tribune). Personne : `null`.
 */
export function voixDuCamp(qui: DansLeCamp[], pancartes: { q: string; texte: string; t: number }[]): VoixDuCamp | null {
  const dit = new Map(pancartes.map((p) => [p.q, p]));
  const avec = (x: DansLeCamp): VoixDuCamp => {
    const p = dit.get(x.q);
    return p ? { ...x, texte: p.texte, t: p.t } : x;
  };
  const rang = (x: DansLeCamp) => (dit.has(x.q) ? (x.moi ? 2 : x.proche ? 0 : 1) : x.moi ? 9 : x.proche ? 3 : 4);
  const meilleur = [...qui].sort((a, b) => rang(a) - rang(b))[0];
  return meilleur && rang(meilleur) < 9 ? avec(meilleur) : null;
}

/** ✨ (lot R2) La tribune la plus pleine, vers laquelle la lumière penche (jamais un chiffre à l'écran) ; égalité : `null`. */
export const tribunePleine = (c: CampsVus): 1 | 2 | null => (c.cotes[0].qui.length === c.cotes[1].qui.length ? null : c.cotes[0].qui.length > c.cotes[1].qui.length ? 1 : 2);
