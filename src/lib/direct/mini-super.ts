/**
 * 🌟 LE SUPER MINI-MOI (`docs/univers/super-mini-moi.md`, maquette https://claude.ai/artifact/XqsGNm5ipgEkKmcagEwue6) : dans une
 * conversation, il quitte sa place, vole derrière les messages, et s'en prend à celui qu'on a touché. Trois pouvoirs, tournés une seule
 * fois par personne, pour tous ses amis. Ici : la forme. Le serveur : `mini-super-serveur.ts` ; le jeu : `src/app/m/super-jeu.ts`.
 */
import { comprendre } from "./mini-mots";

export const POUVOIRS = [
  { cle: "soulever", nom: "Soulever" },
  { cle: "casser", nom: "Casser" },
  { cle: "gnagnagna", nom: "Gnagnagna" },
] as const;
export type Pouvoir = (typeof POUVOIRS)[number]["cle"];
export const pouvoirDe = (geste: unknown): Pouvoir | null => POUVOIRS.find((p) => p.cle === geste)?.cle ?? null;
/** Un message grave : personne n'y touche. */
export const seTouche = (texte: string) => comprendre(texte) !== "grave";
/** Sur ce message : les siens, il les porte seulement ; un message grave, il n'y touche pas. */
export const pouvoirsSur = (moi: boolean, texte: string): Pouvoir[] => (!seTouche(texte) ? [] : moi ? ["soulever"] : POUVOIRS.map((p) => p.cle));
export type PouvoirsPublics = { prets: Pouvoir[]; entraine: boolean; /** il aura tout appris dans combien de jours (0 : aujourd'hui) */ jours: number };

/** Ce qu'on filme (3 s, 360p, ≈ 0,076 $ chacune) ; les trois premières servent à tous ses pouvoirs. */
export const PRISES_SUPER = ["envolee", "vole", "atterrit", "porte", "poing", "gna", "splatch"] as const;
export type PriseSuper = (typeof PRISES_SUPER)[number];
export type ClipsSuper = Partial<Record<PriseSuper, string>>;
export const PRISES_DU_POUVOIR: Record<Pouvoir, readonly PriseSuper[]> = {
  soulever: ["envolee", "vole", "atterrit", "porte"],
  casser: ["envolee", "vole", "atterrit", "poing"],
  gnagnagna: ["envolee", "vole", "atterrit", "gna", "splatch"],
};
/** Les trois images dont elles partent : assis (son image de base), debout, déguisé pour se moquer. */
export type ImageSuper = "assis" | "debout" | "perruque";
/**
 * Comment il est posé dans la première image de chaque prise (en 720 × 1280) : sa hauteur, ses pieds (ou le bas de ses jambes), le milieu
 * de sa tête. C'est nous qui composons cette image : le téléphone sait donc où il est, sans rien chercher.
 */
export const POSES: Record<PriseSuper, { de: ImageSuper; h: number; bas: number; x: number }> = {
  envolee: { de: "assis", h: 600, bas: 1213, x: 400 },
  vole: { de: "debout", h: 743, bas: 990, x: 400 },
  atterrit: { de: "debout", h: 702, bas: 1211, x: 405 },
  porte: { de: "debout", h: 662, bas: 1222, x: 400 },
  poing: { de: "debout", h: 662, bas: 1182, x: 480 },
  gna: { de: "perruque", h: 968, bas: 1162, x: 355 },
  splatch: { de: "perruque", h: 551, bas: 1085, x: 205 },
};
/** 💶 Par jour, pour toute l'appli : deux Super Mini-moi. Au-delà, le tournage reprend le lendemain. */
export const PRISES_SUPER_PAR_JOUR = 2 * PRISES_SUPER.length;
/** Dans combien de jours sa dernière vidéo se tourne, quand il y en a `avant` à tourner d'abord (celles d'aujourd'hui comptées), et `siennes` à lui. */
export const joursAvant = (avant: number, siennes: number) => Math.max(0, Math.ceil((avant + siennes) / PRISES_SUPER_PAR_JOUR) - 1);
/** Ce délai, en mots (il se dit avant de payer). */
export const quandPret = (jours: number) => (jours < 1 ? "Prêt en une dizaine de minutes." : jours < 2 ? "Prêt demain : c’est complet pour aujourd’hui." : `Prêt dans ${jours} jours : d’autres sont avant toi.`);
/** Celui qui attend son tour sans revenir depuis deux jours ne retient plus la place des autres. */
export const ATTENTE_SUPER_MS = 48 * 3_600_000;
/** Ratée quatre fois : on ne la refait plus toute seule. */
export const ESSAIS_SUPER = 4;

// ─── ce qu'on demande aux moteurs (les consignes de la maquette, réussies du premier coup le 28 décembre 2026) ──────────

const COSTUME =
  " COSTUME, completely replacing the old one: a premium superhero suit, deep matte BLACK, sculpted like fine armour, with thin polished liquid-GOLD lines following the muscles, a gold sun-shaped round medallion on the chest, gold belt, gold cuffs, black boots with gold edges. A very long, heavy, magnificent CAPE, black velvet outside and shining gold satin inside, held by two gold clasps, flowing in the wind. Hair slightly blown by the wind. No blue, no red, no star, no letters, no mask, no wings, no horns, no tail, no halo. Extremely refined luxury collectible, crisp micro-details, cinematic rim light on the edges of the figurine only.";
const FOND = " The whole figurine and the whole cape stay inside the frame. Background: one perfectly flat uniform pure chroma-key green (#0AAC42), no floor, no shadow, no glow, no gradient, no objects. No green reflections on the figurine.";
const PERSONNE = "This is a collectible caricature vinyl figurine with a big head and a small body. Keep EXACTLY the same person: same face, same skin, same beard or moustache if there is one and none otherwise, same glasses if any, same haircut, same gender, same head-to-body proportions";
export const CONSIGNES_IMAGE: Record<ImageSuper, string> = {
  assis: `${PERSONNE}, same SEATED pose facing the camera (hands resting beside the thighs, legs hanging), same size and position in the frame. Remove any wings, horns, tail, halo or prop it had. Change only the costume and the finish.${COSTUME} Confident, calm, magnetic half-smile.${FOND}`,
  debout: `${PERSONNE}, same costume, same cape. Change only the pose: the figurine now STANDS upright facing the camera, feet slightly apart, heroic, arms relaxed along the body and slightly away from it, fists softly closed, cape flowing behind to one side. Full body from hair to boots, centred, with a lot of empty green above and on both sides.${COSTUME}${FOND}`,
  perruque: `${PERSONNE}, same black and gold superhero costume, facing the camera, standing, same size and position in the frame. COMEDY CHANGE: the figurine is badly disguised to make fun of a friend: it wears a cheap, slightly crooked LONG WAVY DARK BROWN WIG falling over both shoulders, with a few of its own hairs sticking out from under it on one side, and a ridiculous fake golden halo wobbling above its head on a visible bent wire. Its face is a hilarious mocking impression: eyes rolled up to the ceiling, eyebrows raised very high, lips pushed out in an exaggerated duck pout. One hand on its tilted hip, the other hand raised beside its face, limp wrist, fingers making a 'blah blah' talking-mouth shape. The cape hangs narrow and straight behind. The whole figurine from the halo to the boots is inside the frame with generous empty green around. Extremely refined collectible, crisp details.${FOND}`,
};

const TON = {
  super: "Heavy, powerful, premium feature-film animation: strong anticipation, explosive speed, overshoot and follow-through, weight in every move. The face stays recognisable, the costume never changes.",
  rire: "Fast, broad, very funny slapstick feature-film comedy animation: strong anticipation, overshoot and follow-through. The face stays recognisable, the wig, the fake halo and the costume never change.",
};
const JEU: Record<PriseSuper, string> = {
  envolee: "The superhero, seated, looks up, clenches both fists on the knees, crouches forward for an instant gathering strength, then at 0.9 seconds bursts off the seat, one fist raised straight above the head, body stretched, cape snapping straight down behind, and rockets straight UP: by 1.8 seconds the superhero has completely left through the TOP of the frame, boots last. The last second is completely empty flat green. This time the figurine DOES leave the frame. It never crosses the left or right edges.",
  vole: "In the very first half second the superhero thrusts the right fist straight up above the head, body stretched, legs together, feet pointing down. For ALL the rest of the shot the superhero FLIES straight up at tremendous speed but stays perfectly CENTRED in the frame, same size, like the camera is flying along: face lifted with a fierce confident smile, one fist straight up above the head, the other fist at the hip, the long cape streaming straight DOWN behind, rippling fast, hair pushed down by the wind. No other move. Whole body always visible.",
  atterrit: "In the very first instant the superhero drops down into the iconic superhero landing: one knee down, one boot planted, one fist punched into the ground, head bowed, the big cape billowing up high and then falling slowly around. Stays crouched one second, slowly raises the head and stares at the camera with a fierce half-smile, then stands up tall, chest out, cape flowing. Stays at the same place in the frame, whole body always visible.",
  porte: "The superhero bends the knees, reaches down and grips with both hands a very heavy INVISIBLE horizontal beam at knee height, strains, teeth clenched, arms trembling, then at 1.2 seconds heaves it up in one powerful clean-and-jerk move to full arm's length ABOVE the head, both arms stretched straight up, both palms open flat facing the sky, hands wide apart, wider than the head. Holds it there, legs firmly planted, wobbles slightly under the weight, and breaks into a huge proud smile. Both arms stay straight up until the very last frame. Nothing is visible in the hands. The boots never leave the ground.",
  poing: "The superhero turns the body toward the LEFT edge of the frame, plants the boots wide, pulls the right fist far back behind the shoulder, twisting the whole torso, eyes locked on a target on the LEFT, holds for a beat, then at 1.3 seconds throws ONE gigantic straight punch toward the LEFT: arm fully extended horizontally at chest height toward the LEFT, the cape whipping forward from the force. Holds the punch pose for half a second, then straightens up, blows on the fist and gives the camera a cocky smile.",
  gna: "The figurine IMITATES an annoying friend in a hilariously exaggerated way, like a child going 'nya nya nya': head waggling fast from side to side, long wig swinging, eyes rolling, lips and jaw chattering in huge silly grimaces, the raised hand opening and closing like a talking puppet mouth in rhythm, hips swaying, shoulders bouncing. It keeps doing this non-stop with great energy until 2.2 seconds. Then it suddenly FREEZES, realising it has been caught: eyes slide toward the upper LEFT, very wide open, and it makes a huge guilty toothy grin, completely motionless, the fake halo still wobbling on its wire. Boots stay at the same place, whole body always visible.",
  splatch: "In the very first instant the figurine freezes with a huge guilty grin, eyes wide open. At 0.3 seconds a big ripe red tomato flies in very fast from the upper LEFT and SPLATS right in the middle of its face: the head snaps back, wig flying, red pulp and juice bursting everywhere and staying all over its face. It stays upright, stunned, arms windmilling, wobbling on its heels, one boot in the air, trying hard to keep its balance, leaning further and further. Then at 1.6 seconds it topples over, stiff as a plank, toward the RIGHT, crashes flat on its back on the ground with a heavy bounce, both boots kicking up in the air, cape flopping over it. It ends lying on the ground on the RIGHT side, legs up, boots twitching, the wig fallen over its eyes. The WHOLE body stays inside the frame the whole time, the ground is at the level of its boots.",
};
/** `style` : celui de tous les rushes sur fond vert (`rushes-serveur.ts`). */
export const consignePrise = (p: PriseSuper, style: string) =>
  `${style.replace("no objects, ", "")} It is a SUPERHERO in black and gold with a long heavy cape, black outside, shining gold inside. The cape and the hair are always alive in the wind. ${p === "gna" || p === "splatch" ? TON.rire : TON.super} No glow, no light effects, no smoke, no dust, no text. Pure flat green background.\nAction: ${JEU[p]}`;
