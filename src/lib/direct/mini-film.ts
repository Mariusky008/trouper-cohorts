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
/** ≈ ce qu'une seconde de film nous coûte, en dollars : tourné en petit puis agrandi, 0,35 $ les 8 secondes (0,63 $ sans `FAL_KEY`). */
export const COUT_CREDIT = 0.044;
/** « 2 € », « 3,75 € » */
export const enEuros = (credits: number) => `${((credits * CREDIT_CENTIMES) / 100).toLocaleString("fr-FR", { minimumFractionDigits: (credits * CREDIT_CENTIMES) % 100 ? 2 : 0 })}\u00a0€`;
export const enCredits = (n: number) => `${n}\u00a0crédit${n > 1 ? "s" : ""}`;
/** 🪙 Son tout premier achat peut être un seul film, à 2 € ; ensuite, des crédits par 5 ou par 10 € (le propriétaire, 28 décembre 2026). */
export const PREMIER_FILM = 8;
export const PACKS = [20, 40] as const;
export type Pack = (typeof PACKS)[number];
export const achatPossible = (n: number, premier: boolean) => (n === PREMIER_FILM ? premier : PACKS.some((x) => x === n));
/** Combien de films de 8 secondes, et ce qui reste. */
export const enFilms = (credits: number) => ({ films: Math.floor(credits / DUREES[0]), reste: credits % DUREES[0] });
/** 📅 Les deux abonnements par mois (le propriétaire, 28 décembre 2026) : des films de 8 secondes et le Mini-moi du mois. */
export const FORMULES = [
  { cle: "petite", centimes: 599, credits: 16 },
  { cle: "grande", centimes: 999, credits: 32 },
] as const;
export type Formule = (typeof FORMULES)[number];
export type CleFormule = Formule["cle"];
export const formuleDe = (v: unknown): Formule | null => FORMULES.find((f) => f.cle === v) ?? null;
/** « 5,99 € » */
export const prixFormule = (f: Formule) => `${(f.centimes / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2 })}\u00a0€`;
/** 🎭 Celui que les abonnés reçoivent ce mois-ci. `null` : il n'y en a pas encore, et l'abonnement ne peut pas s'ouvrir. */
export const MINI_DU_MOIS: { nom: string; image: string } | null = null;
export type AboPublic = { formule: CleFormule; /** la fin du mois payé */ jusqua: string; /** il s'arrête à cette date */ arrete: boolean; /** sa carte a été refusée */ impaye: boolean };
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

/**
 * 🎭 TRANSFORMER EN SCÈNE (`docs/univers/album.md` § 37) : il choisit de 2 à 5 messages qu'ils se sont écrits, et un genre. Les deux Mini-moi les
 * rejouent dans un vrai petit film sans paroles ; leurs vrais mots sont posés par l'appli, dans des bulles. Même prix qu'un film.
 */
export const STYLES_SCENE = [
  { cle: "western", nom: "Western" },
  { cle: "policier", nom: "Film policier" },
  { cle: "telenovela", nom: "Telenovela" },
  { cle: "tribunal", nom: "Tribunal" },
  { cle: "espace", nom: "Dans l’espace" },
] as const;
export type StyleScene = (typeof STYLES_SCENE)[number]["cle"];
export const estStyleScene = (v: unknown): v is StyleScene => STYLES_SCENE.some((x) => x.cle === v);
export const SCENE_MIN = 2;
export const SCENE_MAX = 5;
/** Jusqu'à trois messages : le film normal ; au-delà, chacun n'aurait pas le temps d'être joué. */
export const secondesDeScene = (messages: number): Duree => (messages <= 3 ? 8 : 15);
/** Où parle chacun, sur l'image du film (de 0 à 1) : le haut de sa tête (`x`, `y`) et sa bouche (`bx`, `by`) ; `a` : à quelle seconde. */
export type PlaceBulle = { a: number; x: number; y: number; bx: number; by: number };
export type BulleScene = PlaceBulle & { moi: boolean; texte: string };
/** Il parle un peu après le début de son moment : on voit d'abord son geste commencer. */
export const momentsDeScene = (n: number, secondes: number) => Array.from({ length: n }, (_, i) => ({ de: Math.round((i * secondes * 10) / n) / 10, a: Math.round(((i + 1) * secondes * 10) / n) / 10 }));
export const RETARD_BULLE = 0.3;
/** Les places du plan demandé (à gauche, à droite), quand le film ne se laisse pas lire. */
export const placeParDefaut = (gauche: boolean) => (gauche ? { x: 0.3, y: 0.16, bx: 0.32, by: 0.4 } : { x: 0.7, y: 0.16, bx: 0.68, by: 0.4 });
const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
/** Ce que le modèle a vu (`tete` : haut, gauche, bas, droite ; `bouche` : y, x, ou un cadre ; sur 1000), relu avec méfiance : à chacun son côté. */
export function lirePlace(v: unknown, gauche: boolean): Omit<PlaceBulle, "a"> {
  const x = (v ?? {}) as { tete?: unknown; bouche?: unknown };
  const nombres = (l: unknown) => (Array.isArray(l) && l.every((n) => typeof n === "number" && n >= 0 && n <= 1000) ? (l as number[]) : []);
  const [t, b] = [nombres(x.tete), nombres(x.bouche)];
  const [cx, large, haute] = [(t[1] + t[3]) / 2000, (t[3] - t[1]) / 1000, (t[2] - t[0]) / 1000];
  if (t.length !== 4 || !(large > 0.04 && large < 0.6 && haute > 0.08) || cx < 0.5 !== gauche) return placeParDefaut(gauche);
  const [by, bx] = b.length === 4 ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : b.length === 2 ? b : [t[0] + haute * 700, cx * 1000];
  return { x: cx, y: t[0] / 1000, bx: entre(bx / 1000, t[1] / 1000, t[3] / 1000), by: entre(by / 1000, t[0] / 1000, t[2] / 1000) };
}

/** Où en est leur film. `attend` : l'autre doit d'abord prêter un Mini-moi. */
export type FilmPublic = { id: string; moi: boolean; etat: "tourne" | "pret"; titre: string; secondes: Duree; adresse: string; affiche: string; /** quand il a été demandé */ le: string; /** il prend encore le haut de la conversation */ enHaut: boolean; neuf: boolean; partage?: PartageFilm; /** 🎭 leurs messages, rejoués : le film est en largeur, et leurs mots se posent dessus */ bulles?: BulleScene[] };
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
export type StudioPublic = { droit: DroitFilm; solde: number; /** il n'a encore rien acheté : son premier film est à 2 € */ premier: boolean; /** on peut en acheter */ vente: boolean; /** 📅 il peut s’abonner */ abonnement: boolean } | null;
