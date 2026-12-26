/**
 * 🎬 NOTRE FILM (`docs/univers/album.md` § 21, maquette https://claude.ai/artifact/PmkZ44Ki5xk44vCfFyP3zH) : les deux Mini-moi d'une
 * conversation, dans un vrai petit film animé, d'après une phrase ou une surprise. Il prend le haut de leur conversation 24 heures, puis
 * leur ciel revient ; lui reste dans la conversation. Un crédit = une seconde. Ici : la forme. Le serveur : `mini-film-serveur.ts`.
 */

/** Le film normal, et celui des grandes occasions (le propriétaire, 25 décembre 2026). */
export const DUREES = [8, 15] as const;
export type Duree = (typeof DUREES)[number];
export const estDuree = (v: unknown): v is Duree => DUREES.some((d) => d === v);
export const CREDIT_CENTIMES = 25;
/** ≈ ce qu'une seconde de film nous coûte chez Google, en dollars (0,63 $ les 8 secondes, 1,12 $ les 15). */
export const COUT_CREDIT = 0.079;
/** « 2 € », « 3,75 € » */
export const enEuros = (credits: number) => `${((credits * CREDIT_CENTIMES) / 100).toLocaleString("fr-FR", { minimumFractionDigits: (credits * CREDIT_CENTIMES) % 100 ? 2 : 0 })}\u00a0€`;
export const enCredits = (n: number) => `${n}\u00a0crédit${n > 1 ? "s" : ""}`;
/** 🪙 (lot 3) Ce qu'on propose d'abord : un film, trois, cinq ; ou n'importe quel nombre. */
export const PACKS = [8, 24, 40] as const;
export const ACHAT_MIN = 8;
/** (100 € d'un coup, pas plus : c'est souvent un doigt qui a glissé) */
export const ACHAT_MAX = 400;
export const achatPossible = (n: number) => Number.isInteger(n) && n >= ACHAT_MIN && n <= ACHAT_MAX;
/** 🧪 Les deux Mini-moi du propriétaire (`/m/<jeton>?gestes=1`) partagent 24 secondes offertes (≈ 1,90 $). Personne d'autre n'en reçoit. */
export const ESSAYEURS = 2;
export const CREDITS_ESSAI = 24;
/** Par jour, pour toute l'appli (avec `VIDEOS_PAR_JOUR`, sous la limite de Google), et pour une même personne : un film raté est rendu, mais il a coûté. */
export const FILMS_PAR_JOUR = 15;
export const FILMS_PAR_PERSONNE = 5;
export const IDEE_MAX = 140;
export const EN_HAUT_MS = 24 * 3_600_000;

/** Pour qui ne sait pas quoi demander. */
export const IDEES_FILM = ["On danse sur la Lune", "On fait la course à New York", "Un pique-nique sur la plage", "On devient des stars"] as const;

/** Où en est leur film. `attend` : l'autre doit d'abord prêter un Mini-moi. */
export type FilmPublic = { id: string; moi: boolean; etat: "tourne" | "pret"; titre: string; secondes: Duree; adresse: string; affiche: string; /** quand il a été demandé */ le: string; /** il prend encore le haut de la conversation */ enHaut: boolean; neuf: boolean; partage?: PartageFilm };
/**
 * 📤 Le montrer ailleurs que sur ClikMe : il faut que les deux le veuillent, leurs deux visages y sont. `oui` : c'est bon ; `attend` : il l'a
 * demandé ; `repondre` : l'autre le lui demande ; `refuse` : l'autre préfère le garder pour eux.
 */
export type PartageFilm = "demander" | "attend" | "repondre" | "oui" | "refuse";
export type MotDuPartage = "demande" | "oui" | "non";
/** D'après ce qu'ils se sont dit : le dernier mot de chacun compte. */
export function partageDuFilm(mots: { moi: boolean; mot: MotDuPartage }[]): PartageFilm {
  const [moi, lui] = [true, false].map((x) => mots.findLast((m) => m.moi === x)?.mot);
  if (lui === "non") return "refuse";
  if (moi && moi !== "non") return lui ? "oui" : "attend";
  return lui ? "repondre" : "demander";
}
export const partageEnMots = (moi: boolean, mot: MotDuPartage) =>
  ({ demande: moi ? "Tu veux montrer votre film ailleurs" : "voudrait montrer votre film ailleurs", oui: moi ? "Tu es d’accord pour montrer votre film" : "est d’accord pour montrer votre film", non: moi ? "Tu gardes votre film pour vous deux" : "préfère garder votre film pour vous deux" })[mot];
export type DroitFilm = "oui" | "non" | "age";
/** Ce qu'il peut faire : `null`, les films ne sont pas ouverts pour lui. */
export type StudioPublic = { droit: DroitFilm; solde: number; /** on peut en acheter */ vente: boolean } | null;
