/**
 * 🌡️ LE BAROMÈTRE CLIKME ET LA BANDE DES CINQ (lots L4 et L5, `docs/univers/suite.md`, section 0.1 ; maquette
 * https://claude.ai/artifact/Wy6hjyqGX2Hsjh5t3Qx7xz) — la partie partagée, sans serveur : ce qui se calcule et ce qui se dit.
 *
 * « La chaleur révèle les visages » : chaque figurine croisée dans les salles passe par quatre niveaux, montrés seulement
 * par l'image (le brouillard, elle s'approche, « Qui est-ce ? », brûlant). Jamais de chiffre ni de jauge à l'écran ; jamais
 * personne de « froid » (celui avec qui ça refroidit retourne doucement dans la foule, sans message).
 *
 * La chaleur d'une paire :
 *   · elle monte avec les gestes faits ensemble (du plus fort au plus faible : un duel, un épisode, une réponse en vidéo,
 *     un soutien ❤️, un rire à la même seconde, un geste dans la salle, le même camp) ;
 *   · les gestes des deux côtés comptent plus qu'un geste d'un seul (la réciprocité) ;
 *   · elle refroidit chaque jour sans geste commun (une demi-vie, réglée aux essais : `BAROMETRE.demiVieJours`).
 * Elle est la même vue de chaque côté (elle se calcule avec les gestes des deux).
 *
 * Vérifié sans téléphone : `node scripts/verifier-bande.mjs`.
 */

/** Les gestes qui font chauffer, et leur poids (aucun ne s'affiche). */
export const GESTES_CHALEUR = {
  duel: { poids: 5, e: "⚔️" },
  episode: { poids: 4, e: "🎬" },
  reponse: { poids: 3, e: "🎭" },
  soutien: { poids: 2, e: "❤️" },
  rire: { poids: 1.5, e: "😂" },
  geste: { poids: 1, e: "👋" },
  camp: { poids: 0.5, e: "🚩" },
} as const;
export type SorteGeste = keyof typeof GESTES_CHALEUR;
export const sorteGeste = (x: unknown): SorteGeste | null => (typeof x === "string" && Object.prototype.hasOwnProperty.call(GESTES_CHALEUR, x) ? (x as SorteGeste) : null);

export const BAROMETRE = {
  /** la chaleur perd la moitié de sa force en tant de jours sans geste commun */
  demiVieJours: 6,
  /** les gestes des deux côtés : la somme est multipliée d'autant */
  reciprocite: 1.6,
  /** les seuils des quatre niveaux (le brouillard en dessous du premier) */
  seuils: { approche: 1.5, quiEst: 5, brulant: 10 },
  /** une paire de la bande, entre elles : au moins « ça chauffe » */
  seuilEntreEux: 3,
  /** gardés par lien, dans le fichier de chacun */
  gestesGardes: 30,
  /** liens gardés par personne */
  liensGardes: 80,
  /** un rire « à la même seconde » : à tant de secondes de la vidéo l'un de l'autre */
  memeSecondeS: 1.5,
  /** au-delà de tant de jours, un geste ne compte plus */
  oubliJours: 45,
  /** deux gestes de la même sorte avec la même personne : un seul par tant de minutes (une rafale compte une fois) */
  rafaleMin: 10,
  /** la foule montrée autour de moi */
  fouleMax: 24,
  places: 4,
} as const;

const JOUR = 86_400_000;

/** Un geste tel qu'il est gardé : sa sorte, quand, et le thème de la vidéo (la passion commune). */
export type GesteGarde = { s: SorteGeste; le: number; th?: string };
/** Ce que je sais de l'autre (son prénom, sa figurine), pris au moment du geste. */
export type FicheLien = { prenom?: string; figurine?: string | null; g: GesteGarde[] };
/** `bande/liens/<q>.json` : mes gestes avec chacun (moi seul l'écris). */
export type FicheLiens = { q?: string; /** (le serveur seul : son compte, pour le prévenir) */ h?: string; prenom?: string; figurine?: string | null; liens?: Record<string, FicheLien>; le?: number };

/** Ajoute un geste à mon lien avec quelqu'un (null : une rafale, rien ne change). */
export function ajouterGeste(lien: FicheLien | undefined, g: GesteGarde, maintenant = g.le): FicheLien | null {
  const l = (lien?.g ?? []).filter((x) => sorteGeste(x.s) && maintenant - x.le < BAROMETRE.oubliJours * JOUR);
  if (l.some((x) => x.s === g.s && Math.abs(g.le - x.le) < BAROMETRE.rafaleMin * 60_000)) return null;
  return { ...(lien ?? {}), g: [...l, g].sort((a, b) => a.le - b.le).slice(-BAROMETRE.gestesGardes) };
}

/** La force de mes gestes avec lui, refroidie par le temps. */
export function force(gestes: readonly GesteGarde[] | undefined, maintenant: number): number {
  let f = 0;
  for (const x of gestes ?? []) {
    const s = sorteGeste(x.s);
    if (!s || !Number.isFinite(x.le)) continue;
    const age = Math.max(0, maintenant - x.le) / JOUR;
    if (age > BAROMETRE.oubliJours) continue;
    f += GESTES_CHALEUR[s].poids * Math.pow(0.5, age / BAROMETRE.demiVieJours);
  }
  return f;
}

/** 🌡️ La chaleur d'une paire : mes gestes et les siens ; des deux côtés, elle compte davantage. */
export function chaleur(miens: readonly GesteGarde[] | undefined, siens: readonly GesteGarde[] | undefined, maintenant: number): number {
  const a = force(miens, maintenant);
  const b = force(siens, maintenant);
  return (a + b) * (a > 0 && b > 0 ? BAROMETRE.reciprocite : 1);
}

/** Les quatre niveaux : 0 le brouillard, 1 elle s'approche, 2 « Qui est-ce ? », 3 brûlant. */
export type Niveau = 0 | 1 | 2 | 3;
export function niveau(c: number, deuxCotes: boolean): Niveau {
  const S = BAROMETRE.seuils;
  // (brûlant, seulement des deux côtés : on ne brûle pas tout seul)
  if (c >= S.brulant && deuxCotes) return 3;
  if (c >= S.quiEst) return 2;
  if (c >= S.approche) return 1;
  return 0;
}

/** Un lien, calculé : avec qui, sa chaleur, son niveau. */
export type LienCalcule = { q: string; chaleur: number; niveau: Niveau; deuxCotes: boolean; prenom: string; figurine: string | null; passions: string[] };

/**
 * Les quatre places : les quatre liens les plus chauds (à chaleur égale, celui qui partage une passion avec moi) ; seuls
 * ceux qui ont atteint « Qui est-ce ? » s'y assoient vraiment, les autres places restent « ? ».
 */
export function lesQuatre(liens: readonly LienCalcule[], mesPassions: readonly string[] = []): LienCalcule[] {
  const commun = (l: LienCalcule) => (l.passions.some((p) => mesPassions.includes(p)) ? 1 : 0);
  return [...liens]
    .filter((l) => l.niveau >= 1)
    .sort((a, b) => b.chaleur - a.chaleur || commun(b) - commun(a) || a.q.localeCompare(b.q))
    .slice(0, BAROMETRE.places);
}

/** La passion commune d'une bande : le thème qui revient le plus dans leurs gestes. */
export function passionCommune(gestes: readonly GesteGarde[]): string | null {
  const n = new Map<string, number>();
  for (const g of gestes) if (g.th) n.set(g.th, (n.get(g.th) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
}

/** L'identifiant d'une bande : le même pour les cinq, quel que soit celui qui la voit naître. */
export function idDeBande(qs: readonly string[]): string {
  const cle = [...new Set(qs)].sort().join(".");
  // (FNV-1a, 32 bits, deux fois : court et stable, sans dépendre du serveur)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < cle.length; i++) {
    h1 = Math.imul(h1 ^ cle.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ cle.charCodeAt(cle.length - 1 - i), 0x811c9dc5) >>> 0;
  }
  return `b${h1.toString(36)}${h2.toString(36)}`;
}
export const ID_BANDE = /^b[0-9a-z]{2,16}$/;

// ═══ CE QUE L'ÉCRAN VOIT ═══

/** Une figurine du baromètre telle que le téléphone la reçoit : sans prénom ni visage tant qu'elle n'est pas révélée. */
export type FigurineBarometre = {
  /** une clé pour l'écran (pas son identifiant : on ne sait pas qui c'est) */
  k: string;
  niveau: Niveau;
  /** son visage : à partir de « elle s'approche » (flou), net quand c'est brûlant */
  figurine?: string | null;
  /** son prénom : seulement quand c'est brûlant */
  prenom?: string;
};
/** Ce qui a chauffé (une ligne) : sans prénom tant que la figurine est floue. */
export type ChaleurRecente = { texte: string; quand: number };
export type Temperature = "demarre" | "chauffe" | "brulant";
export type BarometreVue = {
  moi: { prenom: string; figurine: string | null };
  /** les quatre places, dans l'ordre (vides : absentes) */
  places: FigurineBarometre[];
  /** la foule floue (le nombre seulement, et quelques visages très flous de ceux qui s'approchent) */
  foule: number;
  temperature: Temperature;
  /** le dernier geste qui a chauffé (la pastille de l'arène) */
  dernier?: ChaleurRecente;
  /** « Ce qui a chauffé cette semaine » (deux lignes au plus) */
  semaine: ChaleurRecente[];
  /** 🔥 ma bande, quand elle existe (les quatre autres, et où en est chacun) */
  bande?: BandeVue;
};

/** 🔥 La bande telle que chacun la voit (`ouiLe` : quand il a dit oui, l'ordre du générique). */
export type MembreBande = { q: string; prenom: string; figurine: string | null; oui: boolean; ouiLe?: number; moi?: true; etiquette?: string; ici?: boolean; parti?: true };
export type BandeVue = {
  id: string;
  membres: MembreBande[];
  passion: string | null;
  /** ce qu'on a partagé avec chacun (« ⚔️ Ton duel avec Fabiano ») */
  partages: string[];
  /** ai-je dit oui ? (« Pas maintenant » : la bande reste proposée, sans insister) */
  oui: boolean;
  pasMaintenant?: true;
  etiquette?: string;
  /** le salon est ouvert (au moins deux qui ont dit oui) */
  ouvert: boolean;
  /** des messages que je n'ai pas lus */
  nouveaux?: number;
};

export function temperatureDe(places: readonly { niveau: Niveau }[]): Temperature {
  const brulants = places.filter((p) => p.niveau === 3).length;
  if (brulants >= BAROMETRE.places) return "brulant";
  if (places.some((p) => p.niveau >= 2)) return "chauffe";
  return "demarre";
}

/** 🎬 L'étiquette du générique : choisie par chacun dans cette liste (décision 7). */
export const ETIQUETTES_BANDE = ["Le blagueur", "Toujours cash", "Le fou rire", "A toujours raison 😏", "La nouvelle de la bande", "Mon prénom seul"] as const;
export const etiquetteValide = (x: unknown): string | null => (typeof x === "string" && (ETIQUETTES_BANDE as readonly string[]).includes(x) ? x : null);

/** Une ligne de « Ce qui a chauffé » : avec son prénom seulement s'il est révélé. */
export function phraseGeste(s: SorteGeste, prenom: string | null, deMoi: boolean): string {
  const qui = prenom ?? "une figurine";
  const Qui = prenom ?? "Une figurine";
  switch (s) {
    case "duel":
      return prenom ? `⚔️ Ton duel avec ${prenom}` : "⚔️ Un duel avec une figurine";
    case "episode":
      return prenom ? `🎬 Un épisode avec ${prenom}` : "🎬 Un épisode à deux";
    case "reponse":
      return deMoi ? `🎭 Tu as répondu en vidéo à ${qui}` : `🎭 ${Qui} t’a répondu en vidéo`;
    case "soutien":
      return deMoi ? `❤️ Tu as soutenu ${qui}` : `❤️ ${Qui} a soutenu ton avis`;
    case "rire":
      return prenom ? `😂 Un fou rire avec ${prenom}` : "😂 Une figurine a ri au même moment que toi";
    case "geste":
      return deMoi ? `👋 Un geste à ${qui}` : `👋 ${Qui} t’a fait un geste`;
    case "camp":
      return prenom ? `🚩 Le même camp que ${prenom}` : "🚩 Une figurine dans ton camp";
  }
}
/** « ⚔️ Ton duel avec Fabiano » : ce qu'on a partagé, sur l'écran de la bande (le plus fort de nos gestes). */
export function partageAvec(gestes: readonly GesteGarde[], prenom: string, deMoi: boolean): string {
  const ordre = Object.keys(GESTES_CHALEUR) as SorteGeste[];
  const s = ordre.find((o) => gestes.some((g) => g.s === o)) ?? "geste";
  if (s === "rire") return `😂 Des fous rires avec ${prenom}`;
  return phraseGeste(s, prenom, deMoi);
}

/** Quand, en mots courts (« ce matin », « hier », « lun. »). */
export function quandCourt(le: number, maintenant: number): string {
  const jour = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  const heure = Number(new Date(le).toLocaleString("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }));
  if (jour(le) === jour(maintenant)) return heure < 12 ? "ce matin" : heure < 18 ? "cet après-midi" : "ce soir";
  if (jour(le) === jour(maintenant - JOUR)) return "hier";
  return new Date(le).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", weekday: "short" });
}

export const PHRASES_BAROMETRE = {
  // (🪑 8 décembre 2026, Mes bandes : « Ton baromètre ClikMe » devient « Tes futurs potes » — le propriétaire le trouvait
  // incompréhensible ; plus aucun mot de chaleur à l'écran)
  titre: "Tes futurs potes",
  sous: "De vrais gens qui rient aux mêmes moments que toi. Les quatre plus proches forment ta bande avec toi.",
  niveaux: ["Loin", "S’approche", "Qui est-ce ?"],
  temperature: { demarre: "❄️ Ça démarre", chauffe: "🔥 Ça chauffe", brulant: "🔥🔥 Brûlant !" } satisfies Record<Temperature, string>,
  debut: "Ils sont quelque part dans les salons",
  vide: "Ris, réagis, lance un duel : ils sortiront du brouillard.",
  brulantEvt: "🎉 Tes quatre futurs potes sont là !",
  quiEst: "Qui est-ce ?",
  floue: "Une figurine encore floue",
  toi: "Toi",
  ceQuiFait: "Ce qui fait chauffer",
  ceQuiFaitListe: ["😂 Rire à la même seconde qu’une autre", "⚔️ Lancer ou accepter un duel"],
  semaine: "Ce qui a chauffé cette semaine",
  ctaFil: "/collection#decouvrir",
  bande: "🔥 Ta bande de futurs potes",
  voir: "Voir",
  decouvrir: "🔥 Découvrir ta bande",
  salon: "💬 Le salon de ta bande",
} as const;

/** Le bouton du dessous et sa phrase : ils changent avec le temps, pour donner envie d'y retourner. */
export function appelDuBarometre(places: readonly { niveau: Niveau; prenom?: string }[]): { cta: string; sous: string } {
  const n = places.filter((p) => p.niveau === 3);
  const qui = places.filter((p) => p.niveau === 2).length;
  const proches = places.filter((p) => p.niveau === 1).length;
  if (n.length >= BAROMETRE.places) return { cta: PHRASES_BAROMETRE.decouvrir, sous: "Chacun reçoit la proposition. Le chat s’ouvre entre ceux qui disent oui." };
  if (n.length > 0) {
    const reste = BAROMETRE.places - n.length;
    const nom = n[n.length - 1].prenom;
    return { cta: reste === 1 ? "▶ Encore une à découvrir" : `▶ Encore ${reste === 2 ? "deux" : "trois"} à découvrir`, sous: nom ? `${nom} sort du brouillard ! Les autres arrivent.` : "Un visage sort du brouillard ! Les autres arrivent." };
  }
  if (qui > 0) return { cta: "▶ Qui est-ce ? Va réagir", sous: "Leurs visages se devinent. Continue à réagir avec elles." };
  if (proches > 0) return { cta: "▶ Retourner dans les salons", sous: "Elle s’approche… encore un fou rire et tu verras son visage." };
  return { cta: "▶ Réagir aux vidéos du jour", sous: "Plus vous réagissez ensemble, plus elles sortent du brouillard." };
}

export const PHRASES_BANDE = {
  notifTitre: "🔥 Ta bande de cinq",
  notifCorps: "À force de réagir ensemble, vous vous êtes trouvés.",
  titre: "🔥 Ta bande",
  passion: (p: string) => `${p} · votre passion commune`,
  regle: "Chacun dit oui de son côté. Le chat ne s’ouvre qu’entre ceux qui disent oui, et tu peux quitter la bande quand tu veux.",
  oui: "✓ J’en suis",
  pasMaintenant: "Pas maintenant",
  pasMaintenantDit: "Tu as dit « Pas maintenant ». Ta place t’attend, si tu changes d’avis.",
  etiquetteTitre: "🎬 Ton étiquette pour le générique",
  etiquetteSous: "C’est toi qui choisis. Sans choix, ton prénom seul.",
  ouvrir: "💬 Ouvrir le salon de la bande",
  quitter: "Quitter la bande",
  fermer: "Fermer",
  aDitOui: "a dit oui",
  pasEncore: "pas encore",
  toi: "Toi",
} as const;

/** « ✓ Fabiano et Kilian sont déjà dans le salon. On attend Aurélia et Teddy. » */
export function ouEnEstLaBande(membres: readonly MembreBande[]): string {
  const et = (l: string[]) => (l.length <= 1 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}`);
  const oui = membres.filter((m) => !m.moi && !m.parti && m.oui).map((m) => m.prenom);
  const attente = membres.filter((m) => !m.moi && !m.parti && !m.oui).map((m) => m.prenom);
  if (!oui.length) return attente.length ? `On attend ${et(attente)}.` : "";
  const deja = oui.length === 1 ? `✓ ${oui[0]} est déjà dans le salon.` : `✓ ${et(oui)} sont déjà dans le salon.`;
  return attente.length ? `${deja} On attend ${et(attente)}.` : `${deja} Toute la bande est là !`;
}

// ═══ 💬 LE SALON DE LA BANDE ═══
/** Les gestes du salon de la bande (ils s'envolent au-dessus de la tête, et restent dans l'historique). */
export const GESTES_BANDE = ["🙌", "😂", "❤️", "🔥", "👋", "😮"] as const;
export type GesteBande = (typeof GESTES_BANDE)[number];
/**
 * Ce qui se dit dans le salon de la bande : un écrit, un geste, 🎙 un vocal, 🖼️ un mème, 🎭 la vidéo d'une figurine, 📺 la télé ;
 * et 🎬 « Teddy rejoint la bande » (écrit par le serveur quand quelqu'un dit oui, lot L6).
 */
export type SorteMessageBande = "texte" | "geste" | "vocal" | "meme" | "video" | "tele" | "arrivee";
export type MessageBande = {
  id: string;
  q: string;
  sorte: SorteMessageBande;
  texte?: string;
  geste?: GesteBande;
  /** 🎙 sa vraie voix : son adresse (signée, une heure), sa durée (s), ses niveaux (`vocal.ts`) */
  voix?: { url: string; duree: number; niveaux: string };
  /** 🖼️ un mème : ce qu'il dit, sa tête (`meme-salon.ts`) */
  meme?: { texte: string; tete: string };
  /** 🎭 la vidéo de sa figurine (le fil des figurines), et sa question si elle en a une */
  video?: { id: string; url: string; vignette: string; duree: number; question?: string };
  /** 📺 ce qu'il a mis à la télé (une vidéo YouTube) */
  tele?: TeleBande;
  le: number;
};
/** 📺 La télé du salon de la bande : une vidéo YouTube, qui l'y a mise, quand. */
export type TeleBande = { id: string; titre: string; q?: string; le?: number };
export type SalonBandeVue = { bande: BandeVue; messages: MessageBande[]; ici: string[]; passage?: number; tele?: TeleBande; maintenant: number };
/** La ligne courte d'un message (la barre repliée, la liste de Messages). */
export function ligneMessageBande(m: Pick<MessageBande, "sorte" | "texte" | "geste" | "meme" | "tele">): string {
  if (m.sorte === "geste") return m.geste ?? "";
  if (m.sorte === "vocal") return "🎙 Un vocal";
  if (m.sorte === "meme") return `🖼️ « ${m.meme?.texte ?? ""} »`;
  if (m.sorte === "video") return "🎭 Une vidéo de sa figurine";
  if (m.sorte === "tele") return `📺 « ${m.tele?.titre ?? ""} » à la télé`;
  if (m.sorte === "arrivee") return "🎬 rejoint la bande";
  return m.texte ?? "";
}
export type LigneBande = { bande: BandeVue; dernier?: { prenom: string; texte: string; le: number }; nonLus: number };
/** une bulle reste au-dessus de la tête tant de secondes (le direct) */
export const BULLE_DIRECT_MS = 45_000;

export const PHRASES_SALON_BANDE = {
  titre: "🔥 Ta bande · votre salon",
  dansMessages: "🔥 Ta bande",
  personne: "Personne d’autre n’est là pour l’instant",
  sontLa: (prenoms: string[]) => (prenoms.length === 1 ? `${prenoms[0]} est là` : `${prenoms.slice(0, -1).join(", ")} et ${prenoms[prenoms.length - 1]} sont là`),
  messages: "💬 Les messages",
  replier: "▾ Replier",
  deplier: "▴ Déplier",
  nouveau: "Nouveau depuis ton passage",
  absence: "💬 Pendant ton absence, la bande a parlé",
  vide: "Le salon vient d’ouvrir. Dis bonjour à ta bande 👋",
  ecrire: "Écris à ta bande…",
  envoyer: "Envoyer",
  geste: "Geste",
  options: "Options : quitter la bande",
  retour: "Retour",
  unGeste: "un geste",
  toi: "Toi",
  talkie: "Talkie",
  video: "Vidéo",
  meme: "Mème",
  tele: "Télé",
  talkieAide: "Garde le micro appuyé et parle à ta bande",
  saVoix: "🎭 sa figurine, sa voix",
  memeTitre: "🖼️ Ton mème",
  memeIdee: "Des idées",
  memeEcrire: "Ce que dit ta figurine…",
  memeEnvoyer: "🎬 Envoyer le mème",
  videoTitre: "🎭 La vidéo de ta figurine",
  videoFilmer: "＋ Filmer une vidéo pour ta bande",
  videoPrivee: "Elle ne va que dans ce salon : pas dans le fil des figurines.",
  videoDuFil: "Ou une des tiennes déjà dans le fil, ces deux jours :",
  videoEnvoyer: "Envoyer à ta bande",
  teleTitre: "📺 Mettre à la télé",
  teleDuJour: "Les vidéos du jour",
  teleLien: "Ou colle un lien YouTube",
  teleMettre: "📺 À la télé !",
  teleEteinte: "La télé est éteinte. Touche-la pour y mettre une vidéo.",
  teleQui: (prenom: string) => `📺 Mise à la télé par ${prenom}`,
  teleRegarder: "▶ Regarder",
  fermer: "Fermer",
} as const;
