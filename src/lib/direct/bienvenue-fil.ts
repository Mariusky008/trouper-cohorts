/**
 * 👋 LA BIENVENUE DANS LE VRAI FIL (30 novembre 2026, le soir). Le propriétaire, de la démo d'avant : « ça ne ressemble
 * pas à la réalité qu'on a, qui est beaucoup mieux. Il faudrait la refaire en mettant les figurines déjà créées dans le
 * vrai fil d'actualité, à la troisième ou quatrième vidéo du jour, et de là on les fait interagir avec leur figurine qui
 * réagit réellement […] Peut-être faudra-t-il que Pablito soit dans un rond quelque part et qu'il commente la scène dans
 * des bulles de discussion au-dessus de lui, comme une BD. »
 *
 * La démo joue donc le VRAI fil de Découvrir (`FilVideos`, ses cartes, sa salle, ses fauteuils, sa fiche) : les vidéos du
 * jour, les figurines de l'essai du visage (ses amis sont d'accord) assises dans la salle de la troisième vidéo, qui
 * réagissent au moment drôle avec leurs vraies têtes, se parlent et s'envoient un geste. Ce que le fil demande au serveur
 * pendant la démo reçoit les réponses écrites ici (`scenarioDeLaDemo`) : rien n'est envoyé, rien n'est inventé sur
 * quelqu'un — ce qui se dit est écrit d'avance. Pablito, dans un rond, commente chaque étape dans une bulle de BD.
 *
 * Ce fichier : le scénario (les réponses du fil), le minutage, les phrases. Le téléphone : `app/collection/bienvenue-fil.tsx`.
 */
import type { DemoBienvenue, FigurineDemo } from "./bienvenue-demo";
import type { FigurineVivante } from "./expressions-figurine";
import type { CarteVideo, DetailsVideo, EvenementFil, FicheFil, FilVideos, MotALaSeconde, PresentFil, QuelquunAvant, SalleVue } from "./fil-videos";
import { FIL_PRESENCE } from "./fil-videos";
import type { IdTheme } from "./decouvrir";
import type { CleReaction } from "./salons-ouverts";

/** Le minutage (ms), depuis que le fil de la démo est à l'écran. */
export const MINUTAGE_BIENVENUE_FIL = {
  /** la deuxième vidéo du fil, puis la troisième (celle où il y a du monde) */
  deuxieme: 2800,
  troisieme: 5600,
  /** le doigt va sur « 🛋️ Entrer », puis il touche */
  doigtEntrer: 8000,
  entrer: 8900,
  /** le moment drôle attendu au plus tard (la vidéo ne joue pas : leurs réactions arrivent quand même) */
  gagAuPlusTard: 9000,
  /** après le moment drôle : ils se parlent, puis le doigt touche une figurine, puis sa fiche se referme */
  parlent: 4200,
  fiche: 9000,
  ficheFermee: 14500,
  /** sans le fil à l'écran au bout de ce temps : l'ancienne bienvenue prend la place */
  filAuPlusTard: 12000,
} as const;

/** Ce que dit Pablito, une bulle par étape — sans voix. */
export const PHRASES_BIENVENUE_FIL = {
  salut: "Salut ! Moi, c’est Pablito. Je te montre ClikMe, en vrai.",
  fil: "Ici, ce sont les vidéos du jour.",
  monde: "Sur celle-là, il y a du monde !",
  entre: "On entre : ils regardent la même vidéo, en même temps.",
  tetes: "Quand c’est drôle… regarde leurs têtes ! 😂",
  parlent: "Ils se parlent, ils s’envoient des gestes.",
  fiche: "Touche quelqu’un : tu vois qui c’est, tu peux l’ajouter en proche.",
  fin: "À toi ! Crée ta figurine et viens t’asseoir avec eux.",
  passer: "Passer",
  creer: "Créer ma figurine",
  deja: "J’ai déjà une figurine",
  revoir: "↻ Revoir",
  taPlace: "Ta place",
  // (ce qui se dit dans la salle : écrit d'avance)
  motVideo: "MDR 😂",
  motSalle: "Trop fort 😂",
} as const;

/** (les réactions du gradin au moment drôle, une par figurine, à quelques dixièmes l'une de l'autre) */
export const REACTIONS_GRADIN: CleReaction[] = ["rire", "rire", "surprise", "coeur", "rire", "bravo"] as CleReaction[];
/** (leurs passions, sur leur fiche) */
const PASSIONS: IdTheme[][] = [
  ["humour", "animaux"],
  ["musique", "foot"],
  ["series", "humour"],
  ["cuisine", "animaux"],
  ["jeux", "manga"],
  ["mode", "musique"],
] as IdTheme[][];
/** (« Toi », dans la salle : une silhouette, sa place qui l'attend) */
export const SILHOUETTE_TOI = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="200" viewBox="0 0 120 200"><g fill="none" stroke="#FF8FCB" stroke-width="5" stroke-dasharray="10 8"><circle cx="60" cy="52" r="36"/><path d="M14 196c0-52 20-92 46-92s46 40 46 92"/></g><text x="60" y="64" text-anchor="middle" font-family="sans-serif" font-size="36" font-weight="700" fill="#FF8FCB">?</text></svg>')}`;

/** (un événement de la salle, sans son identifiant ni son heure : ils lui sont donnés quand il arrive) */
type SansId<T> = T extends unknown ? Omit<T, "id" | "le"> : never;
export type EvtDemo = SansId<EvenementFil>;
export type DirectDemo = { apresMs: number; evt: EvtDemo };
export type ScenarioFil = {
  fil: FilVideos;
  /** la vidéo de la salle (la troisième du fil), et la seconde du moment drôle */
  video: string;
  gag: number;
  pablito: FigurineDemo;
  presents: PresentFil[];
  vivantes: Record<string, FigurineVivante>;
  details: Record<string, DetailsVideo>;
  fiches: Record<string, FicheFil>;
  /** ce qui se passe dans la salle après le moment drôle (un mot, un geste) */
  direct: DirectDemo[];
};

const cleDe = (f: FigurineDemo) => `demo${f.id.replace(/[^A-Za-z0-9]/g, "").slice(-16)}`;

/** Sa figurine vivante (son corps sans tête, sa tête, ses têtes d'expression) — celles qui manquent : sa tête habituelle. */
function vivanteDe(f: FigurineDemo): FigurineVivante {
  const e = f.expressions;
  return {
    ratio: f.ratio,
    corps: f.corps,
    tete: { src: f.tete, boite: f.boite, pivot: f.pivot },
    expressions: { sourire: e.sourire ?? f.tete, rire: e.rire ?? f.tete, surprise: e.surprise ?? f.tete, bof: e.bof ?? f.tete, grimace: e.grimace ?? f.tete },
  };
}

/**
 * 🎬 Le scénario de la démo, d'après ce que le serveur a préparé (`/api/direct/bienvenue-demo`) : le fil (les vidéos du
 * jour, celle de la démo en troisième), la salle de la troisième (les figurines de l'essai, assises, sauf Pablito qui
 * commente), leurs réactions au moment drôle, un mot, leurs fiches. Rien : pas de vidéo, ou pas assez de figurines.
 */
export function scenarioDeLaDemo(d: DemoBienvenue, jour: string): ScenarioFil | null {
  const v = d.video;
  if (!v) return null;
  const pablito = d.figurines.find((f) => f.moi) ?? d.figurines[0];
  const assis = d.figurines.filter((f) => f !== pablito).slice(0, FIL_PRESENCE.fauteuils - 1);
  if (!pablito || assis.length < 2) return null;
  const cartes: CarteVideo[] = d.cartes.map((c, k): CarteVideo => ({
    id: c.id,
    titre: c.titre,
    chaine: "",
    duree: 0,
    theme: c.theme,
    raison: c.id === v.id ? { sorte: "proches", prenoms: assis.slice(0, 2).map((f) => f.prenom) } : k === 0 ? { sorte: "passion" } : { sorte: "tendance" },
  }));
  const gag = v.debut + v.gag;
  const presents: PresentFil[] = assis.map((f, k) => ({ cle: cleDe(f), prenom: f.prenom, figurine: f.tete, proche: k < 2 }));
  const vivantes = Object.fromEntries(assis.map((f) => [cleDe(f), vivanteDe(f)]));
  const avant: QuelquunAvant[] = assis.map((f, k) => ({
    cle: cleDe(f),
    prenom: f.prenom,
    figurine: f.tete,
    proche: k < 2,
    vu: 0,
    reactions: [{ t: Math.round((gag + k * 0.4) * 10) / 10, cle: REACTIONS_GRADIN[k % REACTIONS_GRADIN.length] }],
  }));
  const parleur = assis[1] ?? assis[0];
  const mots: MotALaSeconde[] = [{ id: "demo-mot-1", q: cleDe(parleur), prenom: parleur.prenom, texte: PHRASES_BIENVENUE_FIL.motVideo, t: gag + 2, le: 0, moi: false, proche: true, figurine: parleur.tete }];
  const details: Record<string, DetailsVideo> = Object.fromEntries(
    cartes.map((c) => [c.id, { id: c.id, avant: c.id === v.id ? avant : [], mots: c.id === v.id ? mots : [], reagi: c.id === v.id ? avant.length : 0, coms: c.id === v.id ? 1 : 0, miennes: [] } satisfies DetailsVideo]),
  );
  const fiches = Object.fromEntries(assis.map((f, k) => [cleDe(f), { cle: cleDe(f), prenom: f.prenom, figurine: f.tete, la: true, passions: PASSIONS[k % PASSIONS.length] } satisfies FicheFil]));
  const [a, b, c] = [assis[0], assis[1] ?? assis[0], assis[2] ?? assis[0]];
  const qui = (f: FigurineDemo, k: number) => ({ cle: cleDe(f), prenom: f.prenom, figurine: f.tete, proche: k < 2 });
  const direct: DirectDemo[] = [
    { apresMs: 0, evt: { ...qui(a, 0), sorte: "mot", texte: PHRASES_BIENVENUE_FIL.motSalle } },
    { apresMs: 1500, evt: { ...qui(c, 2), sorte: "geste", geste: "coucou", a: cleDe(b), aPrenom: b.prenom } },
  ];
  return { fil: { jour, themes: [], cartes, moi: { figurine: SILHOUETTE_TOI } }, video: v.id, gag, pablito, presents, vivantes, details, fiches, direct };
}

/** La salle d'une vidéo du fil de la démo, là maintenant (`depuis` : ce qui s'y est passé depuis). */
export function salleDeLaDemo(s: ScenarioFil, video: string, o: { entre: boolean; depuis: number; maintenant: number; direct: { le: number; evt: EvtDemo }[] }): SalleVue {
  const ici = video === s.video;
  const evenements: EvenementFil[] = ici ? o.direct.filter((x) => o.depuis > 0 && x.le > o.depuis && x.le <= o.maintenant).map((x, k) => ({ ...x.evt, id: `demo-${x.le}-${k}`, le: x.le }) as EvenementFil) : [];
  return { id: video, dedans: ici ? s.presents : [], regardent: 0, moi: ici && o.entre, cle: "demotoi", evenements, maintenant: o.maintenant, jeu: null };
}
