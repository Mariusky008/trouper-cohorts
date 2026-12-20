/**
 * 🤝 LA RENCONTRE DU JOUR (`docs/univers/rencontre-du-jour.md` ; maquette validée le 12 décembre 2026,
 * https://claude.ai/artifact/EkDgeB4rr8zJ7mNnPs2FeM). Chaque jour, dans le fil 🎭 Figurines, une nouvelle personne de sa
 * maison : vos deux figurines vivantes se retrouvent dans un décor et discutent une douzaine de secondes d'une vidéo du
 * jour, prise dans une passion que vous avez tous les deux.
 *
 * Les mots sont LEURS VRAIS MOTS du jour (décidé par le propriétaire le 12 décembre 2026) : la pancarte plantée, le
 * commentaire d'un moment (sa vraie voix s'il l'a dit), le camp choisi — tout ce qui est déjà visible par la maison dans
 * la salle de la vidéo. Quand quelqu'un n'a qu'un camp, sa figurine le dit avec une phrase écrite par nous (ci-dessous).
 * Jamais une IA ne fait parler quelqu'un ; jamais de voix de synthèse.
 *
 * FICHIER PARTAGÉ (l'écran et le serveur) : il n'importe rien.
 */

export const RENCONTRE = {
  /** sa réplique écrite : 70 signes au plus */
  phraseMax: 70,
  /** sa voix : 4 s au plus (3 s visées), 0,6 s au moins */
  voixMax: 4,
  voixMin: 0.6,
  /** on ne revoit pas la même personne avant tant de jours */
  pasAvantJours: 30,
  /** les vidéos du jour regardées pour trouver quelqu'un, au plus */
  videosMax: 6,
  /** les personnes relues pour choisir, au plus */
  candidatsMax: 12,
  /** personne ne collait : on recherche au plus tôt tant de minutes après */
  rechercherApresMin: 120,
  /** les répliques ajoutées à une rencontre (les deux côtés), au plus */
  reponsesMax: 8,
  /** 🪑 (lot PC8) une rencontre continuée (oui des deux côtés) : les répliques, et combien de jours on la retrouve */
  reponsesSuiteMax: 60,
  suiteJours: 30,
  /** les temps de la carte, en millisecondes : le sujet, sa réplique, la tienne, ce qui vous rapproche */
  temps: { sujet: 2200, lui: 3800, moi: 3200, ensemble: 2800 },
  /** 😂 deux rires de la vidéo comptent « à la même seconde » s'ils sont à moins de tant de secondes l'un de l'autre */
  memeSecondeEcart: 1,
} as const;

/** Les rushes joués : tourné vers l'autre (« moi » à gauche, l'autre à droite), au repos, et le rire ensemble. */
export const PLANS_RENCONTRE = {
  gauche: { parle: "d34", repos: "debout", rire: "rit" },
  droite: { parle: "g34", repos: "debout", rire: "rit" },
} as const;

/**
 * Le décor de la rencontre, selon le thème de la vidéo : un des seize décors photo, en version vide (rien n'est généré).
 * Un thème inconnu : le café.
 */
export const DECOR_DU_THEME: Record<string, string> = {
  influ: "rooftop",
  foot: "salle",
  musique: "soiree",
  tele: "coloc",
  societe: "cafe",
  series: "chambre",
  humour: "coloc",
  jeux: "chambre",
  manga: "tokyo",
  mode: "rooftop",
  cuisine: "cuisine",
  sciences: "fac",
  livres: "train",
  animaux: "parc",
  revisions: "fac",
  parents: "parc",
};
export const decorDeLaRencontre = (theme: string) => (Object.prototype.hasOwnProperty.call(DECOR_DU_THEME, theme) ? DECOR_DU_THEME[theme] : "cafe");

/**
 * Les phrases écrites par nous, pour dire son camp quand on n'a rien écrit : `{c}` devient le texte du camp (« Énorme »,
 * « Je valide »…). Elles ont un sens quel que soit le camp, et ne s'accordent pas en genre.
 */
export const PHRASES_DU_CAMP = ["Pour moi, c’est « {c} », sans hésiter !", "« {c} », et je ne change pas d’avis.", "Franchement ? « {c} ».", "Moi je dis « {c} », point final."] as const;
/** La phrase du camp, toujours la même pour une personne et une vidéo (tirée de leurs deux noms). */
export function phraseDuCamp(texte: string, graine: string): string {
  let n = 0;
  for (const c of graine) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return PHRASES_DU_CAMP[n % PHRASES_DU_CAMP.length].replace("{c}", texte);
}

/** Les phrases proposées pour lui répondre (écrites et relues par nous). Les 15-17 ans ne voient jamais la rencontre. */
export const PHRASES_REPONDRE_RENCONTRE = ["Pas d’accord, mais j’aime ton style 😄", "Pareil, on est d’accord !", "Tu m’as fait rire 😂", "On en reparle demain ?", "Toi, tu as du goût."] as const;

/** La réplique, nettoyée (rien : pas de réplique). */
export const phraseRencontreLue = (v: unknown) =>
  (v == null ? "" : String(v))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, RENCONTRE.phraseMax);

/** D'où vient ce que dit une figurine : toujours de quelque chose qu'elle a fait aujourd'hui. */
export type SourceReplique = "pancarte" | "commentaire" | "camp";

/** Une personne de la rencontre, telle que la page la joue (`rushes` : ses plans signés ; sinon son image). */
export type RushRencontre = { video: string; debut?: number; fin?: number; vert?: true };
export type QuiRencontre = {
  cle: string;
  prenom: string;
  image: string;
  rushes: Partial<Record<"parle" | "repos" | "rire" | "assis", RushRencontre>>;
};
export type RepliqueRencontre = {
  texte: string;
  source: SourceReplique;
  /** la seconde de la vidéo (pancarte, commentaire) */
  t?: number;
  /** 1 ou 2 */
  camp?: 1 | 2;
  voix?: { src: string; duree: number };
};
export type ReponseRencontre = { de: "moi" | "lui"; phrase: string; voix?: { src: string; duree: number }; le: string };

export type RencontreVue = {
  /** le jour (AAAA-MM-JJ) */
  jour: string;
  /** l'identifiant de la rencontre (les deux, rangés) */
  id: string;
  /** la vidéo du jour dont on parle */
  video: { id: string; titre: string; theme: string; e: string; passion: string; question: string; camps: [string, string] };
  decor: string;
  lui: QuiRencontre & { replique: RepliqueRencontre };
  moi: QuiRencontre & { replique: RepliqueRencontre | null };
  /** ce qui vous rapproche (ou pas) : le même camp, deux camps */
  ensemble: "meme-camp" | "deux-camps" | null;
  /** 😂 vous avez ri à la même seconde de la vidéo (leurs vraies réactions du fil) : la seconde */
  rireEnsemble?: { t: number };
  reponses: ReponseRencontre[];
  /** chez l'autre : « Kilian t'a répondu » (la rencontre vient de lui) */
  recue?: true;
  /** 🪑 (lot PC8) « On continue ? » : ma réponse (`null` : pas encore), et `ensemble` si on a dit oui tous les deux. Le non de
   * l'autre ne se voit jamais. */
  suite?: { oui: boolean | null; ensemble: boolean };
};
export type RencontresVues = {
  /** sa rencontre du jour (rien : personne ne collait, ou pas pour lui) */
  rencontre: RencontreVue | null;
  /** les rencontres où quelqu'un lui a répondu (aujourd'hui et hier) */
  recues: RencontreVue[];
  /** « 🤝 Me faire rencontrer » coupé */
  non?: true;
};

/** Ce qui vous rapproche, en une ligne (sans chiffre, sans accord en genre). */
export function ensembleDe(a: 1 | 2 | undefined, b: 1 | 2 | undefined): RencontreVue["ensemble"] {
  if (!a || !b) return null;
  return a === b ? "meme-camp" : "deux-camps";
}

/** Une réaction laissée sur la vidéo, à sa seconde (`sorte` : la clé de la réaction du fil, « rire » pour 😂). */
export type ReactionALaSeconde = { t?: number; sorte?: string };

/**
 * 😂 La première seconde où vous avez ri tous les deux (à `ecart` près), ou `null`. Seules les vraies réactions « rire »
 * comptent ; la seconde rendue est la plus tôt des deux.
 */
export function rireALaMemeSeconde(a: readonly ReactionALaSeconde[], b: readonly ReactionALaSeconde[], ecart: number = RENCONTRE.memeSecondeEcart): number | null {
  const rires = (l: readonly ReactionALaSeconde[]) => l.filter((r) => r.sorte === "rire" && Number.isFinite(Number(r.t)) && Number(r.t) >= 0).map((r) => Number(r.t));
  const ra = rires(a);
  const rb = rires(b);
  let mieux: number | null = null;
  for (const x of ra) for (const y of rb) if (Math.abs(x - y) <= ecart) {
    const t = Math.floor(Math.min(x, y));
    if (mieux === null || t < mieux) mieux = t;
  }
  return mieux;
}

/** « 2:41 » : la seconde d'une vidéo. */
export const secondeLue = (t: number) => {
  const x = Math.max(0, Math.floor(t));
  return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`;
};

/**
 * Le score d'une personne pour la rencontre (le plus haut gagne) : deux camps d'abord (ça fait une vraie discussion),
 * quelque chose d'écrit ou de dit, une vidéo qu'on a vue tous les deux, un futur pote qui se rapproche.
 */
export function scoreRencontre(x: { sonCamp?: 1 | 2; monCamp?: 1 | 2; ecrit: boolean; voix: boolean; jAiReagi: boolean; futurPote: boolean; passionCommune: boolean }): number {
  let n = 0;
  if (x.sonCamp && x.monCamp) n += x.sonCamp !== x.monCamp ? 4 : 2;
  if (x.ecrit) n += 2;
  if (x.voix) n += 1;
  if (x.jAiReagi) n += 2;
  if (x.futurPote) n += 3;
  if (x.passionCommune) n += 1;
  return n;
}

/** La paire, rangée : la même pour les deux. */
export const idRencontre = (a: string, b: string) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export const PHRASES_RENCONTRE = {
  titre: "🤝 Ta rencontre du jour",
  titreRecue: (prenom: string) => `🤝 ${prenom} t’a répondu`,
  sujet: "📺 Vidéo du jour",
  passion: (e: string, nom: string) => `${e} ${nom}, votre passion commune`,
  etToi: "Et toi, t’en penses quoi ?",
  aToi: "À toi de lui répondre",
  repondre: "🎤 Répondre",
  rejouer: "▶ Rejouer",
  memeCamp: "🤝 Du même avis",
  deuxCamps: "⚖️ Pas du même avis",
  rireEnsemble: (t: number) => `😂 Vous avez ri à la même seconde · ${secondeLue(t)}`,
  source: { pancarte: "sa pancarte", commentaire: "son commentaire", camp: "son camp" } as Record<SourceReplique, string>,
  sourceMoi: { pancarte: "ta pancarte", commentaire: "ton commentaire", camp: "ton camp" } as Record<SourceReplique, string>,
  saVoix: "sa voix",
  feuille: "Ta réplique",
  laMienne: "✏️ La mienne",
  aDire: "À dire avec ta voix",
  voixAide: "Appuie, puis lis la phrase (3 secondes). Tu pourras réécouter et refaire.",
  enregistrer: "🎙 Dire ma réplique",
  cestDit: "■ C’est dit",
  reecouter: "▶ Réécouter",
  refaire: "↺ Refaire",
  envoyer: "Envoyer ma réplique",
  sansVoix: "Sans ma voix, juste la bulle",
  partie: (prenom: string) => `✓ ${prenom} la verra dans son fil`,
  menu: "Plus de choix",
  masquer: (prenom: string) => `🙈 Ne plus voir ${prenom}`,
  couper: "Ne plus me faire rencontrer",
  remettre: "🤝 Me faire rencontrer à nouveau",
  coupe: "Les rencontres sont coupées : ton Mini-moi n’apparaît plus chez les autres, et tu n’en vois plus. Tu peux changer d’avis ici.",
  notif: (prenom: string) => ({ titre: `🤝 ${prenom} t’a répondu`, corps: "Vos Mini-moi ont parlé de la vidéo du jour. Touche pour voir." }),
} as const;

/** 🪑 (lot PC8) La rencontre assise sur le fond, et « On continue ? ». */
export const PHRASES_SUITE = {
  question: (prenom: string) => `On continue, ${prenom} et toi ?`,
  oui: "🤝 Continuer",
  non: "Pas cette fois",
  aide: "Si vous dites oui tous les deux, la scène reste ouverte dans Mes scènes et vous continuez à vous répondre, assis sur ce fond. Personne ne sait jamais que l'autre a dit non.",
  ditOui: "✓ Tu as dit oui",
  ditOuiAide: (prenom: string) => `Si ${prenom} dit oui aussi, vous vous retrouvez dans Mes scènes. Sinon, tu n'en sauras rien, et une autre rencontre viendra demain.`,
  ditNon: "C'est noté",
  ditNonAide: (prenom: string) => `${prenom} ne saura pas que tu as dit non. Une autre rencontre viendra demain.`,
  ensemble: (prenom: string) => `🤝 ${prenom} et toi continuez : la scène est dans Mes scènes.`,
  taPlace: "Ton Mini-moi",
  pied: "Une fois par jour · entre adultes · leurs vrais mots du jour, jamais une phrase inventée par l'IA",
};
