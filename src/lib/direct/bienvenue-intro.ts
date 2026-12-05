/**
 * 👋 LA BIENVENUE EN 40 SECONDES (décidée par le propriétaire le 4 décembre 2026 au soir ; `docs/univers/suite.md`, 4.6 ;
 * maquette validée, version 5 : https://claude.ai/artifact/WfWh2GezWhg1b8guKenfZM ; `app/collection/bienvenue-intro.tsx`).
 *
 * Une seule histoire, dans les vrais écrans de l'appli, enchaînée par un doigt, racontée par Pablito (les voix
 * ElevenLabs fournies par le propriétaire, `public/collection/pablito/intro-*.mp3` — l'exception qu'il a décidée pour la
 * démo) : le fil d'actualité ; le salon, ta réaction et celle de Fabiano en grands moments, son duel, la salle qui vote ;
 * pas de montage, ClikMe sort les meilleurs moments du débat et ils partent vers tes potes ; le baromètre ClikMe dans
 * « Mes groupes » ; la bande, sa messagerie, son générique ; au café, en vrai ; « Crée ta figurine ».
 *
 * Ce qui s'y dit est écrit d'avance, et les nombres montrent comment ça marchera (le propriétaire : dans une démo, ils
 * sont assumés) : la démo ne se fait jamais passer pour une vraie conversation.
 */

/** Les six temps (ms depuis le toucher du départ), calés sur les voix : 5,6 s, 8,1 s, 8,1 s, 10 s, 5,7 s, 5,7 s. */
export const ETAPES_INTRO = [
  { cle: "fil", ms: 0, voix: 5642 },
  { cle: "salon", ms: 6000, voix: 8124 },
  { cle: "episode", ms: 16000, voix: 8124 },
  { cle: "barometre", ms: 24800, voix: 9953 },
  { cle: "bande", ms: 35200, voix: 5721 },
  { cle: "cafe", ms: 41600, voix: 5721 },
] as const;
/** La fin : les boutons (« Créer ma figurine », « ↻ Revoir »), la bande toujours au café derrière. */
export const FIN_INTRO_MS = 48400;

/** 🎙 Un fichier par temps (`public/collection/pablito/<nom>.mp3`). */
export const VOIX_INTRO = ["intro-1", "intro-2", "intro-3", "intro-4", "intro-5", "intro-6"] as const;

/** (le décor où Kilian se filme, et le café : de vrais décors de l'appli, sans personne) */
export const DECOR_VIDEO_INTRO = "/direct/double/bar/decor.jpg";
export const DECOR_CAFE_INTRO = "/direct/double/librairie/decor.jpg";

export const PHRASES_INTRO = {
  depart: "Pablito te montre ClikMe.",
  regarder: "▶ Regarder",
  regarderSon: "▶ Regarder (avec le son)",
  passer: "Passer",
  creer: "Créer ma figurine",
  revoir: "↻ Revoir",
  // (ce que dit Pablito : le texte de ses voix, pour qui lit sans le son)
  pablito: [
    "Tout commence avec tes vidéos, selon tes vrais goûts. Jusqu'à ce qu'un extrait te fasse vraiment réagir.",
    "Tu entres dans le salon, tu balances ta réaction… et ça débat ! Et si un duel éclate, les autres figurines votent pour dire avec qui elles sont d'accord.",
    "Pas besoin de faire un montage, ClikMe prend les meilleurs moments du débat et tu les envoies à tes amis sur WhatsApp ou tes réseaux sociaux pour recueillir davantage de votes.",
    "À force de réagir sur des vidéos et des duels, des affinités se créent : le baromètre ClikMe te les montre. Ta bande de cinq se dessine.",
    "Et un jour, ClikMe vous propose de vous retrouver en vrai. Ta vie sociale devient une série !",
    "Tu ne regarderas plus jamais tes vidéos préférées de la même manière… Crée ta figurine et lance-toi.",
  ],
  // 1 · le fil
  moi: "Toi",
  themes: ["Tout", "⚽ foot", "🎵 musique", "😂 humour", "💍 société"],
  plusGrand: "⤢ Plus grand",
  entrer: "🛋️ Entrer",
  dedans: (n: number) => `● ${n} dedans`,
  dansLaSalle: (qui: string[], autres: number) => (autres > 0 ? `${qui.join(", ")} et ${autres} autres sont dans la salle` : qui.length > 1 ? `${qui.slice(0, -1).join(", ")} et ${qui[qui.length - 1]} sont dans la salle` : `${qui[0]} est dans la salle`),
  disUnMot: "Dis un mot sur cette vidéo…",
  rxLui: "La honte… 😡",
  vues: (n: string) => `${n} vues`,
  // 2 · le salon et le duel
  ici: "🛋️ 6 ici · 2 places libres",
  toucheSon: "🔊 Touche pour le son",
  reagis: "Réagis :",
  ecrisSalon: "Écris au salon…",
  envoyer: "Envoyer",
  ditB: "mdr elle a craqué 😂",
  ditC: "moi je dis courage ❤️",
  gmMoi: "J’ADORE !!",
  gmLui: "LA HONTE !!!",
  defi: (qui: string) => `⚔️ ${qui} te lance un duel !`,
  defiDit: "« Romantique ? C'est un piège ! »",
  accepter: "Accepter",
  debat: "⚔️ Débat en face-à-face",
  chrono: "0:42",
  repliqueMoi: "« Un piège ? C'est le plus beau des courages ! »",
  repliqueLui: "« Elle peut pas dire non devant tout le stade. C'est un piège ! »",
  vs: "VS",
  salleVote: "La salle vote",
  penche: (qui: string) => `🏁 La salle penche pour ${qui}`,
  // 3 · pas de montage, l'épisode, le partage
  pasDeMontage: "Pas de montage",
  meilleurs: "✨ ClikMe garde les meilleurs moments du débat",
  moment: (n: number) => `✨ Moment ${n}/3`,
  leDebat: "▶ le débat",
  bascule: (qui: string) => `🏁 La salle bascule chez ${qui}`,
  debatEntier: "Le débat entier · 2:14",
  episodeSeFait: "🎬 L'épisode",
  toutSeul: "se fait tout seul",
  ruban: "✨ Les 3 meilleurs moments du débat",
  episode: "ÉPISODE",
  titreEpisode: "Le piège du stade !",
  episodeN: "Épisode 1 :",
  courtMoi: "Le plus beau des courages !",
  courtLui: "C'est un piège !",
  lecture: "▶ 0:24 · les meilleurs moments",
  reactionsSalon: "Réactions du salon",
  compteurs: ["🔥 124", "💬 89", "❤️ 56"],
  partager: "PARTAGER L'ÉPISODE ↗",
  partagerSous: "À tes potes, pour récolter des votes",
  partagerTitre: "Partager l'épisode",
  partagerDit: "Tes potes peuvent le voir et voter, sans compte.",
  reseaux: ["WhatsApp", "Instagram", "TikTok", "Snapchat", "Le lien"],
  votes: "votes",
  // 4 · le baromètre
  mesGroupes: "Mes groupes",
  onglets: ["Découvrir", "Mes groupes", "Messages", "Ma maison"],
  barometre: "🌡️ Ton baromètre ClikMe",
  barometreSous: "Les figurines avec qui ça accroche",
  temperatures: ["❄️ Ça démarre", "🔥 Ça chauffe", "🔥🔥 Brûlant !"],
  evenements: (lui: string, b: string, c: string, d: string) => [`⚔️ Ton duel avec ${lui}`, `😂 ${b} a ri au même moment que toi`, `🎬 Un épisode avec ${c}`, `❤️ ${d} a soutenu ton avis`],
  taBande: "🔥 Ta bande",
  nouveau: "Nouveau",
  // 5 · la bande : la proposition, sa messagerie, son générique
  clikme: "ClikMe",
  maintenant: "maintenant",
  bandeDeCinq: "🔥 Ta bande de cinq",
  proposition: "Et si vous vous retrouviez en vrai ? Votre chat à cinq est ouvert.",
  salonBande: "🔥 Ta bande · votre salon",
  salonBandeSous: "Ici, on se parle avec sa figurine",
  videoDe: (qui: string) => `🎭 Vidéo de ${qui}`,
  cafeSamedi: "« Café samedi ? ☕ »",
  saVoix: "sa figurine, sa voix",
  grave: "Grave !! 🙌",
  memeHaut: "J'AVAIS RAISON",
  memeBas: "POUR LE STADE 😏",
  outils: [
    ["🎙", "Talkie"],
    ["🎭", "Vidéo"],
    ["🙌", "Geste"],
    ["🖼️", "Mème"],
    ["📺", "Télé"],
  ] as const,
  ecrisBande: "Écris à ta bande…",
  // (🎬 5 décembre 2026, le propriétaire : qui arrive une heure après doit pouvoir lire tout ce qui s'est dit) l'historique
  // écrit, sous le salon : ce qui s'est dit avant ton passage, le repère, puis ce qui arrive pendant que tu regardes
  avant: (b: string, lui: string) => [
    [b, "hier 22:14", "Le duel d'hier soir 😂😂"],
    [lui, "hier 22:16", "C'était un piège, je maintiens 😏"],
  ],
  nouveauDepuis: "Nouveau depuis ton passage",
  filVideo: "🎭 sa vidéo · « Café samedi ? ☕ »",
  filMeme: "🖼️ un mème · « J'avais raison 😏 »",
  maintenantCourt: "à l'instant",
  generique: ["Le blagueur", "Toujours cash", "Le fou rire", "A toujours raison 😏", "La nouvelle de la bande"],
  toiGenerique: "TOI",
  laBande: "LA BANDE",
  // 6 · au café
  enVraiSamedi: "📍 En vrai, samedi",
  repliquesCafe: ["J'avais raison pour le stade !", "😂😂😂", "Cette bande ❤️", "On remet ça quand ?", "Mais nooon 😂"],
  creeTaFigurine: "✨ Crée ta figurine",
} as const;
