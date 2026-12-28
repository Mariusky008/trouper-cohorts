/**
 * 😆 LES RÉACTIONS SONT DES GESTES (`docs/univers/album.md` § 18, maquette https://claude.ai/artifact/PekoYqG6GWUjcaLb1u38JW) : dans une
 * conversation, un petit bouton ouvre ses Mini-moi et ce que chacun sait faire. Un geste est filmé (3 s, 360p, fond vert) la première
 * fois qu'il sert, puis gardé pour toujours, avec tous ses amis. Ici : la forme. Le serveur : `mini-gestes-serveur.ts`.
 */
import type { Sujet } from "./mini-mots";
import { POUVOIRS, type ClipsSuper, type Pouvoir } from "./mini-super";
import { RIRE_MINI, estRoleRire, type RoleMini, type RoleRire } from "./mini-clikme";

/** 💶 Une vidéo ≈ 0,076 $. Ouverts à tous (le propriétaire, 25 décembre 2026, 16 h 20). `false` : tout se referme, rien ne se filme. */
export const GESTES_OUVERTS = true as boolean;
/**
 * Par jour, pour toute l'appli (≈ 1,50 $), et pour un même Mini-moi ; au-delà, les nouveaux gestes attendent demain. Le compte Google
 * s'arrête vers 40 à 50 vidéos par jour : 20 gestes et 15 films (`FILMS_PAR_JOUR`) y tiennent, avec un peu de place pour ClikMe Pro.
 */
export const VIDEOS_PAR_JOUR = 20;
export const VIDEOS_PAR_PERSONNE = 10;
/**
 * 📺 (§ 30) Les trois réactions des vidéos du jour, filmées quand on les choisit. Ouvertes à tous (le propriétaire, 26 décembre 2026) :
 * chacune une seule fois par personne (≈ 0,23 $ les trois), et dans les plafonds ci-dessus. `false` : plus rien ne se filme.
 */
export const REACTIONS_FILMEES = true as boolean;
/** Raté deux fois : on ne le refilme plus. */
export const PRISES = 2;

const RIT = "Then it calms down, still smiling, and sits still again exactly as at the start. No new object appears.";
type Serieux = Exclude<RoleMini, RoleRire>;
/** 🤡 Le numéro de chacun pour rire : la seule chose qu'il sait faire (les quatre ont réussi du premier coup, 26 décembre 2026). */
const NUMEROS: Record<RoleRire, string> = {
  vieux: "The grumpy sporty grandparent figurine complains: it shakes its head in disapproval, mutters with bouncing cheeks, wags its index finger twice at the camera like scolding noisy kids, then throws one hand up in the air as if giving up, crosses its arms with a huff, and finally puts both hands back on its knees, looking at the camera as at the start.",
  bebe: "The baby figurine's lower lip trembles, then it bursts into an enormous comical tantrum: mouth wide open crying, eyes squeezed shut, little fists shaking in the air, feet kicking. Suddenly it stops, opens one eye to check whether the camera is watching, and sits still again with its sulky lip and hands on its knees.",
  zombie: "The sleepy zombie figurine's eyelids slowly close, its head drops forward as it falls asleep, then it jolts awake with wide eyes, brings the empty mug to its face, looks inside, turns it upside down (nothing comes out), and lets out a long silent desperate groan with its mouth open, then slumps back into its starting pose.",
  diva: "The diva figurine slowly lowers its sunglasses with one finger and stares at the camera over them, shocked, mouth open in an outraged gasp, pushes them back up, throws the end of the feather boa over its shoulder with a dramatic sweep, turns its head away with its chin up, then faces the camera again with a superior pout.",
};
const numero = (role: RoleMini) => (estRoleRire(role) ? NUMEROS[role] : "");
const rire = (role: RoleMini) =>
  ({
    normal: `The figurine bursts out laughing: head thrown back, mouth wide open, eyes shut, shoulders shaking, slapping its thigh with one hand. ${RIT}`,
    ange: `The angel figurine tries to stay well-behaved, cheeks puffed, one hand on its mouth, then bursts out laughing: head thrown back, mouth wide open, eyes shut, shoulders and wings shaking. ${RIT}`,
    demon: `The devil figurine cackles with wicked delight: head thrown back, mouth wide open, eyes shut, shoulders and small wings shaking, slapping its knee, its tail whipping. ${RIT}`,
    heros: `The superhero figurine bursts into a big, hearty, heroic belly laugh: head thrown back, mouth wide open, eyes shut, shoulders and cape shaking, slapping its thigh. It wipes a tear from the corner of its eye with one finger. ${RIT} Keep the plain gold star on its chest exactly as in the image.`,
    detective: `The detective figurine tries to hold back its laughter, cheeks puffed, lowers what it holds onto its lap, then explodes laughing: mouth wide open, eyes shut, shoulders shaking, holding its belly with its free hand. ${RIT}`,
    super: `The black and gold superhero figurine tries to stay dignified, jaw clenched, then bursts into a huge booming laugh: head thrown back, mouth wide open, eyes shut, shoulders and cape shaking, pounding its thigh with one fist. ${RIT}`,
    showman: `The showman figurine cracks up: doubled over with laughter, mouth wide open, eyes shut, one hand on its belly, the microphone shaking in the other hand. Then it straightens up, still chuckling. ${RIT} No confetti.`,
  })[role as Serieux];

const quoi = () =>
  "The figurine watches something just in front of it, calm. At 0.4 seconds it jolts with total disbelief: its eyebrows shoot up, its eyes go huge, its jaw drops wide open, its head snaps back and both hands fly up beside its head, fingers spread. It freezes like that for a beat, blinks twice, then leans its head forward to look again, mouth still open. No new object appears.";
const honte = () =>
  "The figurine cringes with second-hand embarrassment: it winces, sucks in its cheeks, turns its face away, slaps one open hand over its eyes and shrinks its shoulders up to its ears. Then it opens two fingers and peeks through them with one eye at the camera, winces again and shakes its head slowly behind its hand. No new object appears.";
const adore = () =>
  "The figurine is completely delighted: it gasps with a huge open-mouthed smile, eyes sparkling, both fists shaking with excitement under its chin, bouncing on its seat, then throws both arms up in the air in triumph, cheering, and finally claps its hands three times very fast, beaming at the camera. No new object, no heart appears.";

/** 💋 Le bisou de chacun : soufflé vers l'autre, à droite. */
const LUI: Record<Serieux, [string, string]> = { normal: ["The figurine", ""], ange: ["The angel figurine", " The wings flutter with joy."], demon: ["The devil figurine", " Its tail swishes with joy."], heros: ["The superhero figurine", " The cape flutters."], super: ["The black and gold superhero figurine", " The long cape billows."], detective: ["The detective figurine lowers what it holds onto its lap and", ""], showman: ["The showman figurine lowers its microphone and", ""] };
const bisou = (r: RoleMini, role = r as Serieux) =>
  `${LUI[role][0]} looks toward the RIGHT edge of the frame with a tender, mischievous smile. It brings the fingertips of one free hand to its puckered lips, gives them a big exaggerated kiss with its eyes shut, then sweeps the arm out toward the RIGHT, open palm, blowing the kiss with puffed cheeks. It ends with a proud wink toward the RIGHT and a big smile, and lowers its hand.${LUI[role][1]} No heart, no object appears.`;

const tomate = () =>
  "The devil figurine whips a ripe, round, shiny red tomato (no stem, no leaves) out from behind its back with a mischievous grin, winds its whole arm far back, then at 1.3 seconds hurls the tomato as hard as it can, horizontally, toward the RIGHT edge of the frame: the tomato flies out of the frame on the RIGHT. The arm swings all the way through and the torso twists. In the last second its hands are empty and it laughs out loud with its mouth wide open, slapping its knee, looking RIGHT.";
const pousse = () =>
  "The devil figurine glances toward the RIGHT with a naughty grin, winds both arms back, then at 0.9 seconds lunges its whole torso toward the RIGHT and SHOVES hard with both open palms at shoulder height, arms fully extended toward the RIGHT. It holds the push for a beat, then sits back up straight, dusts its hands off, and cheerfully waves goodbye while looking down toward the bottom RIGHT, giggling. No object appears.";
/** Ce que chacun porte et qui réagit au choc. */
const VOLE: Partial<Record<RoleMini, string>> = { normal: "", ange: ", the wings jolt and ruffle, the halo wobbles", demon: ", the small bat wings jolt", heros: ", the cape flaps", super: ", the long cape flaps", detective: ", the coat flaps", showman: ", the bow tie goes crooked" };
const recoit = (role: RoleMini) =>
  `The figurine smiles calmly. At 0.4 seconds a ripe red tomato flies in fast from the LEFT edge of the frame and bursts on the side of its forehead, on the left side of the frame: juicy red splatter, pulp and drops flying. The head is knocked toward the RIGHT by the impact, eyes shut, mouth open in shock${VOLE[role] ?? ""}. Red pulp and juice stay on its forehead, cheek and hair and drip down. Then it opens its eyes, wipes one cheek with the back of its hand, and glares toward the LEFT edge of the frame with an outraged, offended face. The face stays recognisable.`;
const tombe = (role: RoleMini) =>
  `The figurine sits calmly smiling. At 0.6 seconds an invisible shove from the LEFT hits its shoulder: its head snaps, it tips over toward the RIGHT, arms windmilling, mouth wide open in surprise, legs flying up, teeters for a beat, then it topples and FALLS DOWN straight down out of the bottom of the frame, feet last, never crossing the left or right edges. For the last 0.8 seconds the frame is completely empty flat green${role === "ange" ? " with only three small white feathers drifting down" : ""}. This time the figurine DOES leave its seat.`;
const attrape = () =>
  "The superhero figurine looks toward the LEFT, confident. At 0.4 seconds a ripe, round, shiny red tomato (no stem, no leaves) flies in fast from the LEFT edge of the frame at head height. The hero shoots its arm out toward the LEFT and catches the tomato cleanly in its open hand, stopping it dead: the arm recoils, the cape billows, the tomato stays whole, nothing splatters. Then it brings the tomato to its mouth, takes one big juicy bite, chews with a cocky, delighted smile and raises one eyebrow toward the LEFT.";
const envol = () =>
  "Two figurines sit side by side: a superhero on the LEFT and another figurine on the RIGHT. The superhero leaps up from its seat, swoops over to the RIGHT, scoops the other figurine up in both arms in one quick smooth move (cradling it, the other one laughing with delight, holding on to the hero's neck), then rockets straight UP with the red cape streaming down, carrying it, and by 2.3 seconds both have completely left through the TOP of the frame. The last half second is completely empty flat green. This time the figurines DO leave their seats. Both faces stay recognisable.";
const fete = () =>
  "The showman figurine turns toward the RIGHT with a huge smile, flings its free arm up and throws a big handful of gold, pink and purple confetti toward the RIGHT, confetti fluttering everywhere. Then it presents the person on its RIGHT with a grand sweeping open arm gesture, like introducing a star on stage, speaking into the microphone, bouncing with excitement. No green confetti.";
const salue = () =>
  "The figurine is caught by a bright warm spotlight from above: its eyes and mouth go wide with happy surprise, it puts one hand on its heart, beams with pride, blows a big kiss toward the camera, then bows its head and torso gracefully with a hand on its heart and straightens up, radiant. No spotlight, no light beam is visible in the background: it stays flat green.";
const loupe = () =>
  "The detective figurine lowers its magnifying glass, narrows its eyes, then leans its whole torso far toward the RIGHT and thrusts the magnifying glass out toward the RIGHT, inspecting someone there very closely, one eye squinting, moving the glass slowly up and down. Then it sits back up, strokes its chin, raises one suspicious eyebrow and nods slowly with a knowing smirk, still looking RIGHT.";

/**
 * `attente` : ce qu'il dit pendant qu'on le filme, la première fois. `par` : qui sait le faire (🌟 les trois derniers : un pouvoir, joué sur un message, `mini-super.ts`). `effet` : ce que l'autre reçoit, filmé
 * aussi (une fois, avec SON Mini-moi) ; `envol` : les deux dans la même vidéo, une par ami. `coup` : à l'autre de répondre avant le
 * suivant. `dit` : ce qu'il dit en le faisant. Tout se tourne avec l'autre assis à DROITE ; vu de l'autre téléphone, la vidéo se retourne.
 */
type UnGeste = { cle: string; nom: string; moi: string; lui: string; attente: string; par?: readonly RoleMini[]; effet?: Effet; coup?: true; dit?: string };
export type Effet = "recoit" | "attrape" | "tombe" | "salue" | "envol";
export const GESTES = [
  { cle: "rire", nom: "Rire", moi: "Tu as ri", lui: "a ri", attente: "Attends… ça monte, ça monte…" },
  { cle: "numero", nom: "Son numéro", moi: "Tu as fait ton numéro", lui: "t’a fait son numéro", attente: "Attends, je me prépare…", par: RIRE_MINI.map((r) => r.cle) },
  { cle: "bisou", nom: "Bisou", moi: "Tu as envoyé un bisou", lui: "t’a envoyé un bisou", attente: "Attends, je me fais un beau sourire…" },
  { cle: "tomate", nom: "Tomate", moi: "Tu as lancé une tomate", lui: "t’a lancé une tomate", attente: "Je la choisis bien mûre…", par: ["demon"], effet: "recoit", coup: true },
  { cle: "pousse", nom: "Pousser", moi: "Tu as poussé fort", lui: "t’a fait tomber", attente: "Attends, je prends mon élan…", par: ["demon"], effet: "tombe", coup: true },
  { cle: "vol", nom: "S’envoler", moi: "Vous vous êtes envolés", lui: "t’emmène dans les airs", attente: "Je chauffe ma cape…", par: ["heros"], effet: "envol" },
  { cle: "bravo", nom: "Bravo !", moi: "Tu fais une ovation", lui: "te fait une ovation", attente: "Lumières ! Où sont mes lumières ?", par: ["showman"], effet: "salue" },
  { cle: "louche", nom: "Louche…", moi: "Tu trouves ça louche", lui: "trouve ça louche", attente: "Où est ma loupe ?", par: ["detective"], dit: "Hmm… C’est louche." },
  { cle: "vu", nom: "Tu as lu !", moi: "Tu attends sa réponse", lui: "attend ta réponse", attente: "Où est ma loupe ?", par: ["detective"], dit: "Tu as lu. Et tu n’as pas répondu !" },
  { cle: "soulever", nom: "Soulever", moi: "Tu as soulevé un message", lui: "a soulevé un message", attente: "", par: ["super"] },
  { cle: "casser", nom: "Casser", moi: "Tu as cassé son message", lui: "a cassé ton message", attente: "", par: ["super"], coup: true },
  { cle: "gnagnagna", nom: "Gnagnagna", moi: "Tu as fait gnagnagna", lui: "t’a fait gnagnagna", attente: "", par: ["super"], coup: true },
] as const satisfies readonly UnGeste[];
export type Geste = (typeof GESTES)[number]["cle"];
export const gesteMini = (cle: unknown): (UnGeste & { cle: Geste }) | null => GESTES.find((g) => g.cle === cle) ?? null;
/** Ce qui arrive à l'autre, selon le Mini-moi qu'il a (un Héros attrape la tomate). */
export const effetDe = (g: Geste, cible?: RoleMini): Effet | null => (g === "tomate" && cible === "heros" ? "attrape" : (gesteMini(g)?.effet ?? null));
export const estUnCoup = (g: Geste) => Boolean(gesteMini(g)?.coup);
/** 🪑 Il se joue seul, à côté d'une place vide (§ 29) : ni coup, ni envol. */
export const joueSeul = (g: Geste) => !estUnCoup(g) && g !== "vol" && g !== "soulever";
/** Tous, sauf les pouvoirs : ceux-là ont plusieurs vidéos. */
export type GesteFilme = Exclude<Geste, Pouvoir>;
export const seFilme = (g: Geste): g is GesteFilme => !POUVOIRS.some((p) => p.cle === g);
/** La vidéo de ce geste. */
export const rushDe = (g: GesteFilme): Rush => (g === "vol" ? "envol" : g === "bravo" ? "fete" : g === "louche" || g === "vu" ? "loupe" : g);
export const saitFaire = (role: RoleMini, g: Geste) => gesteMini(g)?.par?.includes(role) ?? !estRoleRire(role);
/** 😆 Ce qui se fait avec tout le monde, même entre un adulte et un mineur, même offert par un avis. */
export const pourTous = (g: Geste) => g === "rire" || g === "numero";
/** Ce qu'on filme : un geste, ou ce que l'autre en reçoit. */
export type Rush = "rire" | "bisou" | "tomate" | "pousse" | "fete" | "loupe" | "numero" | Effet | Reaction | "marche" | GesteDuMot;
/**
 * 🎬 (§ 35) Ce que la scène joue quand un message en parle. Le premier mot qui l'appelle le filme, une fois par Mini-moi, dans les
 * plafonds ci-dessus (le propriétaire, 27 décembre 2026, 12 h 05 : « Oui, au premier mot »). `false` : plus rien ne se filme pour un mot.
 */
export const GESTES_DU_MOT_FILMES = true as boolean;
export type GesteDuMot = "dort" | "eternue" | "panique" | "decolle" | "faim" | "danse" | "boude" | "lance" | "paf";
export const GESTES_DU_MOT: readonly GesteDuMot[] = ["dort", "eternue", "panique", "decolle", "faim", "danse", "boude", "lance", "paf"];
/** Ce que joue celui qui écrit, et ce que l'autre en reçoit. */
export const RUSH_DU_SUJET: Partial<Record<Sujet, { lui: Rush; autre?: Rush }>> = {
  rire: { lui: "rire" },
  fatigue: { lui: "dort" },
  nuit: { lui: "dort" },
  ennui: { lui: "dort" },
  malade: { lui: "eternue" },
  retard: { lui: "panique" },
  peur: { lui: "panique" },
  pars: { lui: "decolle" },
  faim: { lui: "faim" },
  danse: { lui: "danse" },
  fete: { lui: "danse" },
  colere: { lui: "boude" },
  froid: { lui: "lance", autre: "paf" },
  bravo: { lui: "fete", autre: "adore" },
  bisou: { lui: "bisou" },
  ou: { lui: "loupe" },
  honte: { lui: "honte" },
  quoi: { lui: "quoi" },
};
const marche = () =>
  "The figurine cheerfully hops down from its seat onto its own small feet during the first half second, and is then standing, full body visible down to the shoes. From 0.6 seconds to the very last frame it WALKS ON THE SPOT facing the camera, like on an invisible treadmill: a relaxed, bouncy, steady walk, always the same rhythm and the same size, knees lifting, feet stepping, arms swinging naturally, a happy smile, glancing once to the RIGHT at a friend walking beside it. It never stops walking, never turns around, never leaves the center of the frame.";
/** 📺 Une réaction qui ne sert que sous une vidéo du jour. */
export type Reaction = "quoi" | "honte" | "adore";
export const REACTIONS: readonly Reaction[] = ["quoi", "honte", "adore"];
const AILES: Partial<Record<RoleMini, string>> = { ange: ", wings drooping", demon: ", bat wings drooping", heros: ", cape hanging limp", super: ", cape hanging limp" };
const ELAN: Partial<Record<RoleMini, string>> = { ange: ", flapping its wings powerfully", demon: ", flapping its bat wings powerfully", heros: ", the red cape streaming down", super: ", the long cape streaming down" };
/** (les dix de la maquette, réussis du premier coup le 27 décembre 2026, pour n'importe lequel de ses Mini-moi) */
const DU_MOT: Record<GesteDuMot, (role: RoleMini) => string> = {
  dort: (r) => `The figurine is EXHAUSTED: shoulders slumped${AILES[r] ?? ""}, it lets out one huge jaw-breaking yawn, eyes squeezed shut, one hand in front of its mouth. Its eyelids get heavy, its head nods forward once, it jerks awake for an instant, blinking, then its head slowly falls onto its shoulder and it is fast asleep, mouth slightly open, chest rising and falling. It ends asleep. No letters, no Z appears.`,
  eternue: (r) => `The figurine is SICK with a terrible cold, nose bright red, miserable watery eyes, shivering, hugging itself. At 0.9 seconds its nose twitches, its head tilts far back, mouth opening wider and wider for a gigantic sneeze, then at 1.5 seconds it SNEEZES explosively forward: the whole body folds forward, eyes shut${VOLE[r] ?? ""}, a burst of fine mist. Then it slowly sits up, dazed, sniffling, wiping its red nose with its sleeve, completely miserable.`,
  panique: () => "The figurine glances down casually at a wristwatch on its left wrist, does a violent double take, eyes bulging, jaw dropping in horror: it is terribly LATE. It grabs its head with both hands, screams, then looks frantically left and right, taps the watch, legs running in place in the air, in total panic, sweating.",
  decolle: (r) => `The figurine winks, crouches forward on its seat, both fists clenched, then at 0.8 seconds springs up off the seat, one fist raised like a superhero${ELAN[r] ?? ""}, and rockets straight UP: by 1.9 seconds it has completely left through the TOP of the frame, feet last. The last second is completely empty flat green. This time the figurine DOES leave its seat. It never crosses the left or right edges.`,
  faim: () => "The figurine is STARVING: it rubs its belly in circles with both hands, tongue licking its lips, then a big golden croissant drops into its hands from above. Its eyes light up, it takes one enormous greedy bite, cheeks puffed like a hamster, crumbs flying everywhere, chewing with its eyes closed in pure bliss, shoulders wiggling with delight.",
  danse: () => "The figurine DANCES sitting down to a very funky beat: head bobbing, shoulders rolling left then right, arms doing a groovy wave from one hand to the other, then both index fingers pointing up alternately, eyes closed, biting its lower lip, big cocky smile, feet tapping. Perfectly rhythmic. No new object appears.",
  boude: () => "The figurine is FURIOUS and SULKING: face scrunched in rage, it stamps both feet, clenches its fists, a small puff of grey smoke shoots out of each ear, then it crosses its arms hard, turns its head away toward the LEFT edge of the frame, chin up, pouting, refusing to look. Then it sneaks one quick sideways glance toward the RIGHT, and turns away again with a huff.",
  lance: () => "The figurine scoops up a handful of white snow from beside it, packs a round white snowball in both hands with a mischievous grin, winds its whole arm far back, then at 1.4 seconds hurls the snowball as hard as it can, horizontally, toward the RIGHT edge of the frame: the snowball flies out of the frame on the RIGHT. The arm swings all the way through and the torso twists. In the last second its hands are empty and it laughs out loud, pointing toward the RIGHT.",
  paf: () => "The figurine smiles calmly. At 0.5 seconds a big white snowball flies in fast from the LEFT edge of the frame and bursts on the side of its head, on the left side of the frame: white powder and chunks of snow exploding everywhere. The head is knocked toward the RIGHT by the impact, eyes shut, mouth open in shock. Snow stays on its hair, its forehead and its nose. It opens its eyes wide, stunned, shakes its head like a wet dog sending snow flying, then bursts into an amused, vengeful grin looking toward the LEFT edge of the frame.",
};
export const CONSIGNES: Record<Rush, (role: RoleMini) => string> = { rire, bisou, tomate, pousse, recoit, attrape, tombe, fete, salue, loupe, envol, quoi, honte, adore, numero, marche, ...DU_MOT };
/** 🦸 Le vol se filme pour chaque ami : cinq au plus. */
export const AMIS_EMMENES = 5;

/** Ce qui se dit au moteur, en plus du style des rushes : il reste assis à sa place, et joue vite. */
export const JEU_DU_GESTE =
  "The figurine stays SEATED at the same place on its invisible green cube, same size, from the first to the last frame. Fast, snappy, very lively cartoon acting with strong anticipation, real arm and shoulder movement, overshoot and follow-through.";

/**
 * 🍅 Tout sauf rire, avec cet ami : « oui » ; « non » (entre un adulte et un mineur, seulement les rires) ; « age » (il n'a pas
 * dit le sien) ; « payer » (son Mini-moi lui a été offert : il rit, le reste vient avec les 2,99 €).
 */
export type DroitCoups = "oui" | "non" | "age" | "payer";
/** Dans la conversation. `clip` vide : on le filme encore (`attend`), ou il n'a pas pu se faire. `sur` : le mot auquel il réagit. */
export type GestePublic = { geste: Geste; role: RoleMini; image: string; clip: string; attend: boolean; sur: string; neuf: boolean; /** ce que l'autre reçoit (`clip` vide : raté, le geste se joue seul) */ effet?: { quoi: Effet; image: string; clip: string }; /** 🌟 un pouvoir : toutes ses vidéos (`clip` : la première) */ pouvoir?: ClipsSuper };
/** 🗣️ (§ 35) De quoi jouer le dernier mot : ce qui est déjà filmé, du sien et de celui de l'autre. `attend` : l'un d'eux se filme. */
export type ClipsDuMot = Partial<Record<Rush, string>>;
export type JeuDuMot = { mot: string; mien: ClipsDuMot; lui: ClipsDuMot; attend: boolean };
/** Ses gestes déjà filmés ; `null` : les réactions ne sont pas ouvertes pour lui. */
export type MesGestes = { role: RoleMini; geste: Geste | Reaction | GesteDuMot; clip: string }[] | null;
