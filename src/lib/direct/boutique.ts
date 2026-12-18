/**
 * 🛍️ LA BOUTIQUE DE TA FIGURINE (11 décembre 2026, `docs/univers/boutique.md` ; maquette validée
 * https://claude.ai/artifact/4JwfE6EgXWwVhxpxRG2Bts).
 *
 * Ses 12 rushes de base restent offerts (`rushes-serveur.ts`). La boutique vend des packs à thème de 12 rushes, 10 € à
 * vie, tournés pour SA figurine juste après le paiement (Stripe Checkout, sur le web). Chaque pack a son aperçu : un vrai
 * rush tourné sur fond vert pour la figurine du propriétaire (`public/collection/boutique/`), détouré dans le
 * téléphone sur la couleur du pack.
 *
 * FICHIER COMMUN (serveur et navigateur) : rien de secret ici.
 */

/** `mot` (pack « Ça se dit ») : l'expression que la figurine articule, écrite en lettres de BD par le téléphone. */
export type RushDePack = { cle: string; nom: string; e: string; consigne: string; mot?: string };
export type Pack = {
  cle: string;
  nom: string;
  e: string;
  /** les deux couleurs de sa carte (dégradé) */
  couleurs: readonly [string, string];
  accroche: string;
  /** l'aperçu (rush sur fond vert), dans `public/` */
  apercu: string;
  /** 💬 l'expression écrite sur son aperçu (pack « Ça se dit ») */
  motApercu?: string;
  /** 🔞 réservé aux 18 ans et plus (lot B5 : en attendant, il n'est pas montré) */
  adultes?: true;
  /** 🎬 son aperçu n'est pas encore tourné : pas montré en vitrine tant qu'il manque */
  sansApercu?: true;
  rushes: readonly RushDePack[];
};

/** 10 € : le prix de tous les packs, en centimes. */
export const PRIX_PACK = 1000;
/** ✨ Le sur mesure (lot B4), en centimes : le prix est au propriétaire. */
export const PRIX_SUR_MESURE = 2900;
/** 💬 Une expression proposée, en signes */
export const IDEE_MAX = 60;
/** ✨ Son vœu, en signes */
export const VOEU_MAX = 140;
export const prixEnEuros = (centimes: number) => `${Math.round(centimes / 100)} €`;

const APERCUS = "/collection/boutique";
const r = (pack: string, cle: string, e: string, nom: string, consigne: string): RushDePack => ({ cle: `${pack}-${cle}`, e, nom, consigne });
/**
 * 💬 (13 décembre 2026, maquette validée https://claude.ai/artifact/Hae4vnkvyTSfYZ4QwuDcqn : « parfait ») Un rush qui DIT une
 * expression : le geste, et ses lèvres qui articulent les mots, sans aucun son (le rush reste muet, le mot est écrit par le
 * téléphone, et sa vraie voix viendra en option ; jamais de voix de synthèse).
 */
const dit = (cle: string, e: string, mot: string, geste: string): RushDePack => ({
  cle: `ca-se-dit-${cle}`,
  e,
  nom: `« ${mot} »`,
  mot,
  consigne: `${geste} At the same time its lips clearly mouth the French words "${mot}" once, silently, as if saying it to a friend. No sound, no text, no letters on screen.`,
});

export const PACKS: readonly Pack[] = [
  {
    cle: "soiree",
    nom: "Soirée",
    e: "🎉",
    couleurs: ["#ff5f9a", "#8a0f3d"],
    accroche: "danse, trinque, chante faux…",
    apercu: `${APERCUS}/p-soiree.mp4`,
    rushes: [
      r("soiree", "danse", "💃", "danse les bras en l'air", "The figurine dances wildly at a party, both arms in the air, hips swinging, eyes closed, totally euphoric."),
      r("soiree", "trinque", "🥂", "trinque", "The figurine raises an invisible glass high toward the camera to make a toast, then pretends to drink, delighted."),
      r("soiree", "chante", "🎤", "chante faux", "The figurine sings at the top of its lungs into an invisible microphone, eyes closed, totally out of tune and proud of it."),
      r("soiree", "dj", "🕺", "fait le DJ", "The figurine plays DJ: one hand on an invisible headphone at its ear, the other scratching an invisible turntable, nodding to the beat."),
      r("soiree", "selfie", "📸", "fait un selfie", "The figurine holds out an invisible phone at arm's length and makes a series of duck-face selfie poses."),
      r("soiree", "lunettes", "😎", "met ses lunettes", "The figurine slowly lowers imaginary sunglasses onto its nose, then nods slowly with a very cool smug face."),
      r("soiree", "applaudit", "👏", "applaudit", "The figurine applauds enthusiastically above its head, cheering, bouncing on its feet."),
      r("soiree", "ouais", "🙌", "crie « ouais ! »", "The figurine throws both fists in the air and shouts with joy, mouth wide open, totally hyped."),
      r("soiree", "dort", "😴", "s'endort debout", "The figurine, exhausted at the end of the night, slowly falls asleep standing up, head dropping, then jerks awake."),
      r("soiree", "chenille", "🐍", "fait la chenille", "The figurine dances a goofy wave-like dance, arms rolling like a snake, laughing."),
      r("soiree", "grimace", "🤪", "fait une grimace", "The figurine makes a crazy funny face, tongue out, eyes crossed, shaking its head."),
      r("soiree", "part", "🚪", "part en dansant", "The figurine turns around and leaves dancing toward the background, waving goodbye over its shoulder."),
    ],
  },
  {
    cle: "sport",
    nom: "Sport",
    e: "⚽",
    couleurs: ["#2f6fdb", "#0b2a6b"],
    accroche: "célèbre un but, râle sur l'arbitre…",
    apercu: `${APERCUS}/p-sport.mp4`,
    rushes: [
      r("sport", "but", "⚽", "célèbre un but", "The figurine celebrates a winning goal like a football fan: jumps, pumps both fists, screams with joy, then slides onto its knees."),
      r("sport", "arbitre", "😤", "râle sur l'arbitre", "The figurine is furious at the referee: arms wide open, shouting in protest, shaking its head in disbelief. No smiling."),
      r("sport", "genoux", "😩", "tombe à genoux", "The figurine falls to its knees in despair after a missed chance, hands on its head. No smiling."),
      r("sport", "echarpe", "🧣", "agite son écharpe", "The figurine waves an imaginary supporter scarf above its head, chanting with passion."),
      r("sport", "ola", "🙌", "fait la ola", "The figurine does a stadium wave: crouches, then jumps up with both arms raised, cheering."),
      r("sport", "rate", "🤦", "n'y croit pas", "The figurine grabs its head with both hands, mouth open, unable to believe the missed shot. No smiling."),
      r("sport", "siffle", "🫡", "siffle", "The figurine puts two fingers in its mouth and whistles loudly, then points forward like a coach."),
      r("sport", "muscles", "💪", "montre ses muscles", "The figurine flexes both biceps proudly like a champion, with a big confident grin."),
      r("sport", "trophee", "🏆", "soulève la coupe", "The figurine lifts an imaginary trophy high above its head, shouting with joy."),
      r("sport", "course", "🏃", "court sur place", "The figurine jogs on the spot, elbows pumping, determined face, then stops out of breath."),
      r("sport", "carton", "🟥", "sort un carton", "The figurine pulls an imaginary card from its pocket and holds it high like a strict referee, stern face."),
      r("sport", "danse", "🕺", "danse de la victoire", "The figurine does a silly victory dance, wiggling, pointing at the camera."),
    ],
  },
  {
    cle: "amour",
    nom: "Amour",
    e: "❤️",
    couleurs: ["#ff5f9a", "#a3124a"],
    accroche: "bisou, cœur avec les mains…",
    apercu: `${APERCUS}/p-amour.mp4`,
    rushes: [
      r("amour", "coeur", "🫶", "fait un cœur", "The figurine falls in love: it blows a big kiss toward the camera, then makes a heart shape with both hands, blushing and smiling dreamily."),
      r("amour", "bisou", "😘", "envoie un bisou", "The figurine blows a big theatrical kiss toward the camera with its hand."),
      r("amour", "rougit", "😊", "rougit", "The figurine blushes and looks down shyly, twisting a foot on the ground, hands behind its back."),
      r("amour", "soupir", "😍", "soupire d'amour", "The figurine clasps its hands against its cheek and sighs dreamily, swaying."),
      r("amour", "clin", "😉", "fait un clin d'œil", "The figurine gives a charming wink and a little finger-gun at the camera."),
      r("amour", "boude", "😒", "boude", "The figurine crosses its arms and turns its head away, sulking. No smiling."),
      r("amour", "pame", "😵", "se pâme", "The figurine puts the back of its hand on its forehead and swoons dramatically."),
      r("amour", "rose", "🌹", "tend une rose", "The figurine kneels on one knee and holds out an imaginary rose, smiling tenderly."),
      r("amour", "slow", "💞", "danse un slow", "The figurine slow-dances alone, arms around an invisible partner, eyes closed."),
      r("amour", "attend", "⌛", "attend", "The figurine waits impatiently, tapping its foot and checking an imaginary watch."),
      r("amour", "saute", "🥰", "saute de joie", "The figurine jumps with joy, hands clasped, beaming."),
      r("amour", "brise", "💔", "a le cœur brisé", "The figurine clutches its chest, heartbroken, and lets its head fall. No smiling."),
    ],
  },
  {
    cle: "malade",
    nom: "Malade",
    e: "🤒",
    couleurs: ["#14b8a6", "#0b4f4a"],
    accroche: "éternue, grelotte, tousse…",
    apercu: `${APERCUS}/p-malade.mp4`,
    rushes: [
      r("malade", "eternue", "🤧", "éternue", "The figurine has a bad cold: it sneezes violently three times, its whole body jerking forward, then sniffles miserably."),
      r("malade", "fievre", "🤒", "a de la fièvre", "The figurine touches its own burning forehead, sways, looks feverish and miserable. No smiling."),
      r("malade", "grelotte", "🥶", "grelotte", "The figurine shivers violently, arms wrapped around itself, teeth chattering. No smiling."),
      r("malade", "tousse", "😷", "tousse", "The figurine coughs hard into its elbow several times, bent forward. No smiling."),
      r("malade", "mouche", "🧻", "se mouche", "The figurine blows its nose loudly into an imaginary tissue, eyes watering."),
      r("malade", "nausee", "🤢", "a la nausée", "The figurine puts a hand over its mouth, cheeks puffed, looking nauseous. No smiling."),
      r("malade", "baille", "🥱", "bâille", "The figurine yawns enormously, stretching its arms, exhausted."),
      r("malade", "tete", "🤕", "a mal à la tête", "The figurine holds its head with both hands, wincing from a headache. No smiling."),
      r("malade", "effondre", "🛌", "s'effondre", "The figurine sighs and slowly collapses to the ground, exhausted, like a deflating balloon."),
      r("malade", "tisane", "🍵", "boit sa tisane", "The figurine blows on an imaginary hot cup and sips it carefully, comforted."),
      r("malade", "plaint", "😩", "se plaint", "The figurine whines dramatically, arms hanging, head thrown back, complaining."),
      r("malade", "gueri", "💪", "est guéri", "The figurine suddenly stands tall, fully recovered, flexing proudly with a big grin."),
    ],
  },
  {
    cle: "fan",
    nom: "Fan",
    e: "🤩",
    couleurs: ["#9b5cff", "#3b1478"],
    accroche: "hurle de joie, s'évanouit…",
    apercu: `${APERCUS}/p-fan.mp4`,
    rushes: [
      r("fan", "idole", "🤩", "voit son idole", "The figurine sees its idol: it screams with excitement, hands on its cheeks, jumps up and down, then pretends to faint backwards."),
      r("fan", "hurle", "😱", "hurle de joie", "The figurine screams with joy, both hands on its cheeks, jumping on the spot."),
      r("fan", "pleure", "🥹", "pleure d'émotion", "The figurine is so moved it cries happy tears, hands pressed to its heart."),
      r("fan", "pancarte", "🪧", "brandit sa pancarte", "The figurine raises an imaginary sign high above its head with both hands, cheering."),
      r("fan", "autographe", "✍️", "demande un autographe", "The figurine eagerly holds out an imaginary notebook and pen, bouncing with excitement."),
      r("fan", "lumiere", "🔦", "agite sa lumière", "The figurine waves an imaginary phone light slowly side to side above its head, swaying like at a concert."),
      r("fan", "evanouit", "😵", "s'évanouit", "The figurine puts its hand on its forehead and faints dramatically backwards."),
      r("fan", "applaudit", "👏", "applaudit à tout rompre", "The figurine applauds frantically above its head, shouting."),
      r("fan", "chante", "🎶", "chante avec la foule", "The figurine sings along passionately, fist pumping to the rhythm."),
      r("fan", "coeur", "💜", "fait un cœur à la scène", "The figurine makes a big heart with its arms above its head toward the stage."),
      r("fan", "bondit", "🦘", "bondit partout", "The figurine jumps up and down repeatedly, arms waving, totally hyped."),
      r("fan", "choc", "😳", "n'en revient pas", "The figurine freezes, mouth wide open, eyes huge, unable to believe it."),
    ],
  },
  {
    cle: "ca-se-dit",
    nom: "Ça se dit",
    e: "💬",
    couleurs: ["#ffe14d", "#6b2bd9"],
    accroche: "« Okkkkk », « Chiche ! »…",
    // (en attendant le sien : un rush du pack Fan, l'expression écrite dessus)
    apercu: `${APERCUS}/p-fan.mp4`,
    motApercu: "C'est une dinguerie",
    rushes: [
      dit("souci", "👌", "Y a pas de souci", "The figurine gives a relaxed thumbs-up and a friendly wink, totally chill."),
      dit("ok", "😐", "Okkkkk", "The figurine nods very slowly, eyebrows raised, lips pursed, clearly not convinced at all."),
      dit("chiche", "😏", "Chiche !", "The figurine points its finger at the camera with a mischievous, challenging smile, chin up."),
      dit("dinguerie", "🤯", "C'est une dinguerie", "The figurine is blown away: both hands on its cheeks, eyes huge, then it grabs its head in disbelief."),
      dit("askip", "🤫", "Askip", "The figurine leans in with one hand beside its mouth like sharing a secret, eyes glancing sideways."),
      dit("grave", "🙌", "Grave !", "The figurine throws both arms in the air, nodding hard, totally agreeing."),
      dit("troppas", "🙅", "Trop pas", "The figurine shakes its head firmly, arms crossed, a disgusted little pout. No smiling."),
      dit("wesh", "👋", "Wesh !", "The figurine gives a casual, cool wave of the hand with a relaxed half-smile, one hand in its pocket."),
      dit("meurs", "💀", "Je meurs", "The figurine bursts out laughing so hard it bends over and drops to its knees, holding its belly."),
      dit("chaud", "🔥", "C'est chaud", "The figurine fans its face quickly with one hand, eyes wide, impressed and a bit worried."),
      dit("flemme", "🥱", "La flemme", "The figurine yawns, shoulders dropping, arms hanging, totally lazy and unmotivated."),
      dit("valide", "🫶", "Je valide", "The figurine makes a heart shape with both hands toward the camera, nodding with a big approving smile."),
    ],
  },
  // 🎭 (14 décembre 2026, choisi par le propriétaire) LE PACK DRAMA : les quatre rushes sortis des douze de base (hurle,
  // pleure de rire, part de dos, se lève et part : ils ne servaient que comme boutons de ＋ Créer), et huit nouveaux.
  {
    cle: "drama",
    nom: "Drama",
    e: "🎭",
    couleurs: ["#ffb03b", "#6b1d0a"],
    accroche: "hurle, s'évanouit, claque la porte…",
    apercu: `${APERCUS}/p-drama.mp4`,
    sansApercu: true,
    rushes: [
      r("drama", "hurle", "😫", "hurle", "The figurine suddenly screams in panic, hands on its head, then freezes, mouth wide open."),
      r("drama", "larmes", "🤣", "pleure de rire", "The figurine laughs so hard it cries, wiping tears from its eyes, bent forward."),
      r("drama", "dos", "🔙", "part de dos", "The figurine turns around and walks away into the background with its back to the camera, shaking its head in disbelief."),
      r("drama", "part", "🚪", "s'en va, outré", "The figurine throws its arms up, outraged, turns around and storms off toward the background."),
      r("drama", "evanouit", "😵", "s'évanouit", "The figurine puts the back of its hand on its forehead and dramatically faints, falling backwards."),
      r("drama", "yeux", "🙄", "lève les yeux au ciel", "The figurine rolls its eyes slowly and theatrically toward the sky, sighing deeply."),
      r("drama", "front", "🤦", "se tape le front", "The figurine slaps its own forehead with its palm, eyes closed, as if it just realised something stupid."),
      r("drama", "boude", "😤", "boude", "The figurine crosses its arms, turns its head away with a pout and refuses to look at the camera."),
      r("drama", "genoux", "🧎", "tombe à genoux", "The figurine falls to its knees, arms raised to the sky, as if begging or despairing dramatically."),
      r("drama", "cent-pas", "🚶", "fait les cent pas", "The figurine paces back and forth nervously, hands behind its back, shaking its head."),
      r("drama", "doigts", "🫰", "claque des doigts", "The figurine snaps its fingers in the air with sass, head tilted, a confident 'that's it' face."),
      r("drama", "salue", "🎩", "salue comme au théâtre", "The figurine takes a big theatrical bow, one arm across its belly, as at the end of a play."),
    ],
  },
  {
    cle: "sans-filtre",
    nom: "Sans filtre",
    e: "🔞",
    couleurs: ["#ff3b3b", "#4a0606"],
    accroche: "bourré, gueule de bois…",
    apercu: `${APERCUS}/p-sansfiltre.mp4`,
    adultes: true,
    rushes: [
      r("sans-filtre", "bourre", "🥴", "est bourré", "The figurine is completely drunk: it sways and stumbles from side to side, hiccups, eyes half closed, a silly goofy smile."),
      r("sans-filtre", "honneur", "🖕", "fait un doigt d'honneur", "The figurine gives the middle finger to the camera with a cheeky grin."),
      r("sans-filtre", "bras", "💪", "fait un bras d'honneur", "The figurine does a defiant arm gesture (bras d'honneur), smirking."),
      r("sans-filtre", "gueule", "🤕", "a la gueule de bois", "The figurine has a terrible hangover: squints, holds its head, groans. No smiling."),
      r("sans-filtre", "rote", "😮‍💨", "rote", "The figurine lets out a big burp, then looks surprised and covers its mouth, laughing."),
      r("sans-filtre", "langue", "😛", "tire la langue", "The figurine sticks its tongue out rudely and blows a raspberry."),
      r("sans-filtre", "blabla", "🙄", "« blablabla »", "The figurine mimics someone talking too much with its hand like a puppet mouth, rolling its eyes."),
      r("sans-filtre", "yeux", "🙄", "lève les yeux au ciel", "The figurine rolls its eyes dramatically and sighs, arms crossed."),
      r("sans-filtre", "fou", "🤪", "« t'es fou »", "The figurine taps its temple with a finger, meaning 'you're crazy', with a mocking face."),
      r("sans-filtre", "facepalm", "🤦", "facepalm", "The figurine slaps its own face with its palm and shakes its head slowly."),
      r("sans-filtre", "fesses", "🍑", "remue les fesses", "The figurine turns around and wiggles its bottom cheekily at the camera."),
      r("sans-filtre", "titube", "🍻", "titube et tombe", "The figurine, very drunk, takes a few wobbly steps and falls over, laughing."),
    ],
  },
];

export const packDe = (cle: string): Pack | null => PACKS.find((p) => p.cle === cle) ?? null;
/** Les packs montrés (lot B5 : « Sans filtre » viendra avec la déclaration de ses 18 ans). */
export const PACKS_EN_VITRINE: readonly Pack[] = PACKS.filter((p) => !p.adultes && !p.sansApercu);
/** 🔥 Le drop de la semaine : le pack mis en grand en haut de la vitrine (il tourne chaque semaine). */
export function dropDeLaSemaine(maintenant = Date.now()): Pack {
  const semaine = Math.floor(maintenant / (7 * 86_400_000));
  return PACKS_EN_VITRINE[semaine % PACKS_EN_VITRINE.length];
}

export const SUR_MESURE = {
  apercuAvant: `${APERCUS}/avant.webp`,
  apercuApres: `${APERCUS}/noel-2.mp4`,
  apercuCarte: `${APERCUS}/noel-1.mp4`,
  idees: ["🎅 Père Noël", "🤵 marié", "🧑‍🚀 astronaute", "🦸 super-héros", "🧛 vampire"],
} as const;

export const PHRASES_BOUTIQUE = {
  titre: "La boutique",
  bouton: "🛍️ La boutique",
  drop: "🔥 drop de la semaine",
  packs: "Les packs",
  douze: "12 rushes chacun",
  aVie: "À VIE",
  aToi: "✓ à toi",
  offerts: "Tes 12 rushes de base restent offerts.",
  surMesureTitre: "Ton Mini-moi comme tu la rêves",
  surMesureTexte: "Père Noël, marié, astronaute… dis-le, on la fabrique rien que pour toi.",
  proposerTitre: "Il te manque une expression ?",
  proposerTexte: "Propose-la : les plus demandées deviennent le prochain pack.",
  proposerIndice: "Fait un dab, a le hoquet, tape du pied…",
  proposerBouton: "Proposer",
  proposee: "Merci ! C'est noté.",
  pasPasse: "Ça n'est pas passé : réessaie dans un instant.",
  tonVoeu: "Ton vœu",
  voeuIndice: "Mon Mini-moi en Père Noël, en mariée, en astronaute…",
  commander: (prix: string) => `✨ TRANSFORMER MON MINI-MOI · ${prix}`,
  surMesureMerci: "Merci ! On relit ta demande, puis ton Mini-moi la tourne. Tu la verras ici.",
  tesDemandes: "Tes demandes",
  aRelire: "⏳ On relit ta demande",
  refusee: "✕ Pas possible, désolé : tu es remboursé",
  ficheTitre: (p: Pack) => `Pack ${p.nom}`,
  ficheListe: "Les 12 rushes du pack",
  ficheNote: "Tournés pour Ton Mini-moi juste après le paiement. Si un rush rate, on le retourne sans rien payer de plus.",
  apercu: "Aperçu : le Mini-moi de la vitrine. Les tiens sont tournés avec le tien.",
  jeLeVeux: (prix: string) => `JE LE VEUX · ${prix}`,
  dejaAToi: "✓ Il est à toi",
  venteFermee: "La vente ouvre bientôt.",
  paiement: "Paiement sécurisé par Stripe : Apple Pay ou carte.",
  enRoute: "On t'emmène au paiement…",
  merci: (p: Pack) => `Merci ! Le pack ${p.nom} est à toi.`,
  verifie: "On vérifie ton paiement…",
  pasPaye: "Le paiement n'est pas passé : rien n'a été débité.",
  sansFigurine: "Crée d'abord ton Mini-moi.",
  caTourne: "Ça tourne !",
  prets: "Tes rushes du pack",
  compte: (n: number, total: number) => `${n} sur ${total}`,
  caTourneNote: "Ton Mini-moi tourne ses rushes, un par un : quelques minutes. Garde cette page ouverte ; si tu pars, il reprend quand tu reviens ici.",
  pretsNote: "Ils sont à toi pour toujours.",
} as const;
