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
/** « 2 € », « 3,75 € » */
export const enEuros = (credits: number) => `${((credits * CREDIT_CENTIMES) / 100).toLocaleString("fr-FR", { minimumFractionDigits: (credits * CREDIT_CENTIMES) % 100 ? 2 : 0 })}\u00a0€`;
export const enCredits = (n: number) => `${n}\u00a0crédit${n > 1 ? "s" : ""}`;
/** 🪙 (lot 3) Ce qu'on propose d'abord : un film, trois, cinq ; ou n'importe quel nombre. */
export const PACKS = [8, 24, 40] as const;
export const ACHAT_MIN = 8;
/** (100 € d'un coup, pas plus : c'est souvent un doigt qui a glissé) */
export const ACHAT_MAX = 400;
export const achatPossible = (n: number) => Number.isInteger(n) && n >= ACHAT_MIN && n <= ACHAT_MAX;
/** 🧪 L'essai du propriétaire : 24 secondes offertes en tout (trois films de 8 s, ≈ 1,90 $), pour ses deux Mini-moi ensemble. */
export const CREDITS_ESSAI = 24;
/** Ouvert à tous : au plus tant de films par jour pour toute l'appli (la limite de Google est au-dessus de ce nombre). */
export const FILMS_PAR_JOUR = 30;
export const IDEE_MAX = 140;
export const EN_HAUT_MS = 24 * 3_600_000;

/** Pour qui ne sait pas quoi demander. */
export const IDEES_FILM = ["On danse sur la Lune", "On fait la course à New York", "Un pique-nique sur la plage", "On devient des stars"] as const;

/** Où en est leur film. `attend` : l'autre doit d'abord prêter un Mini-moi. */
export type FilmPublic = { id: string; moi: boolean; etat: "tourne" | "pret"; titre: string; secondes: Duree; adresse: string; affiche: string; /** quand il a été demandé */ le: string; /** il prend encore le haut de la conversation */ enHaut: boolean; neuf: boolean };
export type DroitFilm = "oui" | "non" | "age";
/** Ce qu'il peut faire : `null`, les films ne sont pas ouverts pour lui. */
export type StudioPublic = { droit: DroitFilm; solde: number; /** on peut en acheter */ vente: boolean } | null;
