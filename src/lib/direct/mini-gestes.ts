/**
 * 😆 LES RÉACTIONS SONT DES GESTES (`docs/univers/album.md` § 18, maquette https://claude.ai/artifact/PekoYqG6GWUjcaLb1u38JW) : dans une
 * conversation, un petit bouton ouvre ses Mini-moi et ce que chacun sait faire. Un geste est filmé (3 s, 360p, fond vert) la première
 * fois qu'il sert, puis gardé pour toujours, avec tous ses amis. Ici : la forme. Le serveur : `mini-gestes-serveur.ts`.
 */
import type { RoleMini } from "./mini-clikme";

/**
 * 💶 Une vidéo ≈ 0,076 $. « essai » (le propriétaire, 24 décembre 2026 : « Oui, code comme ça », d'abord sur sa page) : seulement les
 * Mini-moi ouverts avec `/m/<jeton>?gestes=1`, deux en tout (les deux bouts d'une conversation) ; « tous » : seulement avec son accord.
 */
export const GESTES_OUVERTS = "essai" as "non" | "essai" | "tous";
export const ESSAYEURS = 2;
/** Au plus : 24 vidéos pour tout l'essai (≈ 1,82 $), 65 par jour ensuite (≈ 5 $). Au-delà, les nouveaux gestes attendent. */
export const VIDEOS_ESSAI = 24;
export const VIDEOS_PAR_JOUR = 65;
/** Raté deux fois : on ne le refilme plus. */
export const PRISES = 2;

const RIT = "Then it calms down, still smiling, and sits still again exactly as at the start. No new object appears.";
const rire = (role: RoleMini) =>
  ({
    normal: `The figurine bursts out laughing: head thrown back, mouth wide open, eyes shut, shoulders shaking, slapping its thigh with one hand. ${RIT}`,
    ange: `The angel figurine tries to stay well-behaved, cheeks puffed, one hand on its mouth, then bursts out laughing: head thrown back, mouth wide open, eyes shut, shoulders and wings shaking. ${RIT}`,
    demon: `The devil figurine cackles with wicked delight: head thrown back, mouth wide open, eyes shut, shoulders and small wings shaking, slapping its knee, its tail whipping. ${RIT}`,
    heros: `The superhero figurine bursts into a big, hearty, heroic belly laugh: head thrown back, mouth wide open, eyes shut, shoulders and cape shaking, slapping its thigh. It wipes a tear from the corner of its eye with one finger. ${RIT} Keep the plain gold star on its chest exactly as in the image.`,
    detective: `The detective figurine tries to hold back its laughter, cheeks puffed, lowers what it holds onto its lap, then explodes laughing: mouth wide open, eyes shut, shoulders shaking, holding its belly with its free hand. ${RIT}`,
    showman: `The showman figurine cracks up: doubled over with laughter, mouth wide open, eyes shut, one hand on its belly, the microphone shaking in the other hand. Then it straightens up, still chuckling. ${RIT} No confetti.`,
  })[role];

const tomate = () =>
  "The devil figurine whips a ripe, round, shiny red tomato (no stem, no leaves) out from behind its back with a mischievous grin, winds its whole arm far back, then at 1.3 seconds hurls the tomato as hard as it can, horizontally, toward the RIGHT edge of the frame: the tomato flies out of the frame on the RIGHT. The arm swings all the way through and the torso twists. In the last second its hands are empty and it laughs out loud with its mouth wide open, slapping its knee, looking RIGHT.";
const pousse = () =>
  "The devil figurine glances toward the RIGHT with a naughty grin, winds both arms back, then at 0.9 seconds lunges its whole torso toward the RIGHT and SHOVES hard with both open palms at shoulder height, arms fully extended toward the RIGHT. It holds the push for a beat, then sits back up straight, dusts its hands off, and cheerfully waves goodbye while looking down toward the bottom RIGHT, giggling. No object appears.";
/** Ce que chacun porte et qui réagit au choc. */
const VOLE: Record<RoleMini, string> = { normal: "", ange: ", the wings jolt and ruffle, the halo wobbles", demon: ", the small bat wings jolt", heros: ", the cape flaps", detective: ", the coat flaps", showman: ", the bow tie goes crooked" };
const recoit = (role: RoleMini) =>
  `The figurine smiles calmly. At 0.4 seconds a ripe red tomato flies in fast from the LEFT edge of the frame and bursts on the side of its forehead, on the left side of the frame: juicy red splatter, pulp and drops flying. The head is knocked toward the RIGHT by the impact, eyes shut, mouth open in shock${VOLE[role]}. Red pulp and juice stay on its forehead, cheek and hair and drip down. Then it opens its eyes, wipes one cheek with the back of its hand, and glares toward the LEFT edge of the frame with an outraged, offended face. The face stays recognisable.`;
const tombe = (role: RoleMini) =>
  `The figurine sits calmly smiling. At 0.6 seconds an invisible shove from the LEFT hits its shoulder: its head snaps, it tips over toward the RIGHT, arms windmilling, mouth wide open in surprise, legs flying up, teeters for a beat, then it topples and FALLS DOWN straight down out of the bottom of the frame, feet last, never crossing the left or right edges. For the last 0.8 seconds the frame is completely empty flat green${role === "ange" ? " with only three small white feathers drifting down" : ""}. This time the figurine DOES leave its seat.`;

/**
 * `attente` : ce qu'il dit pendant qu'on le filme, la première fois. `par` : qui sait le faire. `effet` : ce que l'autre reçoit, filmé
 * aussi (une fois, avec SON Mini-moi). Tout se tourne avec l'autre assis à DROITE ; vu de l'autre téléphone, la vidéo se retourne.
 */
type UnGeste = { cle: string; nom: string; moi: string; lui: string; attente: string; par?: readonly RoleMini[]; effet?: "recoit" | "tombe" };
export const GESTES = [
  { cle: "rire", nom: "Rire", moi: "Tu as ri", lui: "a ri", attente: "Attends… ça monte, ça monte…" },
  { cle: "tomate", nom: "Tomate", moi: "Tu as lancé une tomate", lui: "t’a lancé une tomate", attente: "Je la choisis bien mûre…", par: ["demon"], effet: "recoit" },
  { cle: "pousse", nom: "Pousser", moi: "Tu as poussé fort", lui: "t’a fait tomber", attente: "Attends, je prends mon élan…", par: ["demon"], effet: "tombe" },
] as const satisfies readonly UnGeste[];
export type Geste = (typeof GESTES)[number]["cle"];
export type Effet = "recoit" | "tombe";
export const gesteMini = (cle: unknown): (UnGeste & { cle: Geste }) | null => GESTES.find((g) => g.cle === cle) ?? null;
export const effetDe = (g: Geste): Effet | null => gesteMini(g)?.effet ?? null;
export const saitFaire = (role: RoleMini, g: Geste) => gesteMini(g)?.par?.includes(role) ?? true;
/** Ce qu'on filme : un geste, ou ce que l'autre en reçoit. */
export type Rush = Geste | Effet;
export const CONSIGNES: Record<Rush, (role: RoleMini) => string> = { rire, tomate, pousse, recoit, tombe };

/** Ce qui se dit au moteur, en plus du style des rushes : il reste assis à sa place, et joue vite. */
export const JEU_DU_GESTE =
  "The figurine stays SEATED at the same place on its invisible green cube, same size, from the first to the last frame. Fast, snappy, very lively cartoon acting with strong anticipation, real arm and shoulder movement, overshoot and follow-through.";

/**
 * 🍅 La tomate et la poussée, avec cet ami : « oui » ; « non » (entre un adulte et un mineur, seulement les rires) ; « age » (il n'a pas
 * dit le sien) ; « payer » (son Mini-moi lui a été offert : il rit, le reste vient avec les 2,99 €).
 */
export type DroitCoups = "oui" | "non" | "age" | "payer";
/** Dans la conversation. `clip` vide : on le filme encore (`attend`), ou il n'a pas pu se faire. `sur` : le mot auquel il réagit. */
export type GestePublic = { geste: Geste; role: RoleMini; image: string; clip: string; attend: boolean; sur: string; neuf: boolean; /** ce que l'autre reçoit (`clip` vide : raté, le geste se joue seul) */ effet?: { quoi: Effet; image: string; clip: string } };
/** Ses gestes déjà filmés ; `null` : les réactions ne sont pas ouvertes pour lui. */
export type MesGestes = { role: RoleMini; geste: Geste; clip: string }[] | null;
