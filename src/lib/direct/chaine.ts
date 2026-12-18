/**
 * 🔗 LA RÉPLIQUE EN CHAÎNE (FJ2, `docs/univers/mini-serie.md` § 6 ; la maquette validée le 10 décembre 2026,
 * https://claude.ai/artifact/VBt9qZkmZWLiJ6wEqSkNwj, onglet 1). Quelqu'un lance une phrase avec un de ses plans (ses
 * rushes, tournés une fois) ; ses amis répondent chacun avec un plan tourné vers celui qui vient de parler et 3 s de leur
 * vraie voix (ou le sous-titre seul). La chaîne se rejoue comme un seul petit film, en champ / contre-champ. Huit
 * répliques au plus, puis elle se ferme. Chez les 15-17 ans : seulement les phrases proposées.
 *
 * FICHIER PARTAGÉ (l'écran et le serveur) : il n'importe rien.
 */

export const CHAINE = {
  /** huit répliques au plus, puis la chaîne se ferme en petit film */
  repliquesMax: 8,
  /** sa phrase : 70 signes au plus */
  phraseMax: 70,
  /** sa voix : 4 s au plus (3 s visées), 0,6 s au moins */
  voixMax: 4,
  voixMin: 0.6,
  /** une chaîne reste dans le fil deux jours après sa dernière réplique */
  vieMs: 2 * 24 * 3600 * 1000,
  /** dix chaînes au plus dans le fil */
  fil: 10,
  /** le temps d'une réplique sans voix (le sous-titre seul) */
  sansVoixS: 2.8,
} as const;

/** Les plans qu'on peut jouer dans une chaîne (les rushes de la fabrique) : leur nom à l'écran. */
export const PLANS_CHAINE = [
  { cle: "d34", nom: "Parle vers la droite", e: "👉" },
  { cle: "g34", nom: "Parle vers la gauche", e: "👈" },
  { cle: "debout", nom: "Debout, il parle", e: "🧍" },
  { cle: "rit", nom: "Rit", e: "😂" },
  { cle: "larmes", nom: "Mort de rire", e: "🤣" },
  { cle: "choc", nom: "Choqué", e: "😮" },
  { cle: "hurle", nom: "Hurle", e: "😱" },
  { cle: "cache", nom: "Se cache", e: "🙈" },
  { cle: "malin", nom: "Fait le malin", e: "😏" },
  { cle: "marche", nom: "Arrive en marchant", e: "🚶" },
  { cle: "part", nom: "Se lève et part", e: "🚪" },
  { cle: "dos", nom: "Part de dos", e: "🙄" },
] as const;
export type ClePlanChaine = (typeof PLANS_CHAINE)[number]["cle"];
export const planValide = (x: unknown): ClePlanChaine | null => (PLANS_CHAINE.some((p) => p.cle === x) ? (x as ClePlanChaine) : null);
export const planDe = (cle: string) => PLANS_CHAINE.find((p) => p.cle === cle) ?? null;

/**
 * Le plan conseillé pour la réplique n° `i` (comptée de 0) : en champ / contre-champ, celui qui lance parle vers la
 * droite, celui qui répond vers la gauche (tourné vers lui), et ainsi de suite.
 */
export const planConseille = (i: number): ClePlanChaine => (i % 2 === 0 ? "d34" : "g34");

/** Les phrases proposées (écrites et relues par nous, rien de méchant) : pour lancer, et pour répondre. */
export const PHRASES_LANCER = [
  "Qui a mangé la dernière part de pizza ?",
  "J’ai un truc énorme à vous raconter…",
  "Quelqu’un a vu mes clés ?",
  "Ce soir, c’est moi qui choisis le film.",
  "Avouez, c’est vous qui avez caché la télécommande !",
] as const;
export const PHRASES_REPONDRE = [
  "Quoi ?! C’est pas moi !",
  "Attends, attends… tu peux répéter ?",
  "Tu rigoles, j’espère ?",
  "Moi, je n’ai rien vu, rien entendu.",
  "Trop tard, c’est déjà fait.",
  "Franchement, ça ne m’étonne pas de toi.",
] as const;

/** La phrase, nettoyée (rien : pas de phrase). */
export const phraseChaineLue = (v: unknown) =>
  (v == null ? "" : String(v))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, CHAINE.phraseMax);

/** Une réplique, telle que la page la montre (`video` : son plan, signé ; `voix` : sa voix, signée). */
export type RepliqueVue = {
  de: { cle: string; prenom: string; image: string };
  plan: ClePlanChaine;
  video: string;
  debut?: number;
  fin?: number;
  /** 🟩 tourné sur fond vert (détouré à l'écran) */
  vert?: true;
  phrase: string;
  voix?: { src: string; duree: number };
  le: string;
  moi?: true;
};
export type ChaineVue = {
  id: string;
  /** celui qui l'a lancée */
  de: { cle: string; prenom: string; image: string };
  le: string;
  repliques: RepliqueVue[];
  /** huit répliques : elle est fermée */
  fermee?: true;
  moi?: true;
  /** sa figurine y est déjà */
  dedans?: true;
};
export type ChainesVues = {
  chaines: ChaineVue[];
  /** ses plans tournés (rien : il n'a pas encore ses rushes, il ne peut ni lancer ni répondre) */
  mesPlans: ClePlanChaine[];
  /** 15-17 ans : seulement les phrases proposées */
  proposeesSeulement?: true;
};

export const PHRASES_CHAINE = {
  titre: (prenom: string, moi: boolean) => (moi ? "🔗 Ta chaîne" : `🔗 La chaîne de ${prenom}`),
  lancer: "🔗 Lancer une chaîne",
  ajouter: "＋ Ajouter ma réplique",
  rejouer: "▶ Rejouer",
  fermee: "La chaîne est complète : huit répliques.",
  sansRushes: "Tes plans ne sont pas encore tournés : la chaîne s’ouvrira dès qu’ils seront prêts.",
  feuilleLancer: "Ta première réplique",
  feuilleRepondre: "Ta réplique dans la chaîne",
  ton: "1 · Ton plan",
  tonVers: (prenom: string) => `1 · Ton plan (tourné vers ${prenom}, qui vient de parler)`,
  taPhrase: "2 · Ta phrase",
  laMienne: "✏️ La mienne",
  aDire: "À dire avec ta voix",
  voixAide: "Appuie, puis lis la phrase (3 secondes). Tu pourras réécouter et refaire.",
  enregistrer: "🎙 Dire ma réplique",
  cestDit: "■ C’est dit",
  reecouter: "▶ Réécouter",
  refaire: "↺ Refaire",
  envoyer: "Envoyer ma réplique",
  sansVoix: "Sans ma voix (le sous-titre seul)",
  partie: "✓ Ta réplique rejoint la chaîne",
  notifReponse: (prenom: string) => ({ titre: `🔗 ${prenom} a répondu dans ta chaîne`, corps: "Touche pour rejouer la chaîne." }),
  notifLancee: (prenom: string) => ({ titre: `🔗 ${prenom} a lancé une chaîne`, corps: "Réponds avec ton Mini-moi, 3 secondes." }),
} as const;
