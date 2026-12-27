/**
 * 🎬 CLIKME PRO — « VOTRE COMMERCE DEVIENT UNE SÉRIE » (`docs/univers/clikme-pro.md` § 10 à 12, décidé le 20 décembre 2026).
 *
 * Ce fichier ne parle ni au serveur ni au navigateur : la forme d'une série et de ses personnages, les réglages par défaut
 * de chaque rôle (la bible, § 10), les réglages commerciaux (§ 11.7), et les consignes envoyées aux moteurs d'image et de
 * vidéo (à relire avant de les changer). Le serveur : `serie-pro-serveur.ts` ; l'écran : `app/autour-de-moi/assistante/serie/`.
 */

/** 🔀 L'interrupteur : éteint, rien de « Ma série » ne se montre ni ne répond (`CLIKME_PRO_SERIE=1` l'allume). */
export const serieProAllumee = (v: string | undefined = typeof process !== "undefined" ? process.env.CLIKME_PRO_SERIE : undefined) => v === "1";

// ─── les réglages commerciaux (§ 11.7, validés par le propriétaire le 20 décembre 2026) ─────────────────────────────────

/** Personnages compris dans l'abonnement : le patron, son Ange, son Démon et 2 au choix. */
export const PERSONNAGES_COMPRIS = 5;
/** Un personnage de plus : 9,90 € HT, payé une fois. */
export const PRIX_PERSONNAGE_CENTIMES = 990;
/**
 * 🎟️ Refaire le spectacle (le propriétaire, 21 décembre 2026) : 2 Refaire gratuits par mois (dans le plafond), puis des
 * crédits achetés par 5 à 4,90 € (un crédit = un spectacle refait, hors plafond).
 */
export const REFAIRE_GRATUITS_PAR_MOIS = 2;
export const PACK_CREDITS = 5;
export const PRIX_PACK_CREDITS_CENTIMES = 490;
/**
 * 💶 Tous les prix ci-dessus et l'abonnement sont HORS TAXES (le propriétaire, 22 décembre 2026 : sa SAS facture la TVA ;
 * les packs à 9,90 € et 4,90 € sont HT). Stripe encaisse le prix TTC : `ttc()`. Le taux est réglé ici, une seule fois.
 */
export const TVA_POURCENT = 20;
export const ttc = (htCentimes: number) => Math.round((htCentimes * (100 + TVA_POURCENT)) / 100);
/** « 9,90 € » (des centimes). */
export const enEuros = (c: number) => `${(c / 100).toFixed(2).replace(".", ",")} €`;

/**
 * 📅 L'ABONNEMENT (le propriétaire, 22 décembre 2026) : 29,90 € HT par mois, par Stripe (reconduit chaque mois, résiliable
 * depuis Compte). Après l'essai gratuit (compté depuis « Entrer dans ma série », sans carte), un pro qui n'est pas abonné
 * passe EN PAUSE : plus rien de nouveau n'est fabriqué ; ses épisodes, ses avis et ses liens restent visibles.
 * Éteint tant que `CLIKME_PRO_ABONNEMENT=1` n'est pas posé : rien ne se montre, rien ne se bloque.
 */
export const PRIX_ABONNEMENT_HT_CENTIMES = 2990;
export const JOURS_ESSAI = 7;
export const abonnementAllume = (v: string | undefined = typeof process !== "undefined" ? process.env.CLIKME_PRO_ABONNEMENT : undefined) => v === "1";
export type Abonnement = {
  /** L'abonnement chez Stripe (sub_…) et son client (cus_…). */
  id?: string;
  client?: string;
  /** Son état chez Stripe (active, trialing, past_due, canceled, unpaid…), relu au plus toutes les 6 heures. */
  statut?: string;
  /** Payé jusqu'à cette date (la fin de la période en cours). */
  jusqua?: string | null;
  /** Résilié : il s'arrête à `jusqua`. */
  finPrevue?: boolean;
  verifie?: string;
  commandes?: string[];
  /** 🎁 Offert par un code du propriétaire jusqu'à cette date (`serie-pro-codes.ts`) : rien chez Stripe, donc rien à prélever. */
  offertJusqua?: string;
};
/** Abonné (payé, ou un paiement en retard que Stripe réessaie), un mois offert, à l'essai, ou en pause. */
export function etatAbonnement(serie: Serie, maintenant = new Date()): { etat: "abonne" | "offert" | "essai" | "pause"; finEssai: string | null } {
  const debut = Date.parse(serie.lancee ?? "");
  const finEssai = Number.isFinite(debut) ? new Date(debut + JOURS_ESSAI * 86_400_000).toISOString() : null;
  const a = serie.abonnement;
  const paye = a?.id && ["active", "trialing", "past_due"].includes(a.statut ?? "") && (!a.jusqua || Date.parse(a.jusqua) + 3 * 86_400_000 > maintenant.getTime());
  if (paye) return { etat: "abonne", finEssai };
  if (Date.parse(a?.offertJusqua ?? "") > maintenant.getTime()) return { etat: "offert", finEssai };
  if (!finEssai || Date.parse(finEssai) > maintenant.getTime()) return { etat: "essai", finEssai };
  return { etat: "pause", finEssai };
}
/** En pause : l'abonnement est allumé, l'essai est fini, et il n'est pas abonné. */
export const enPause = (serie: Serie, maintenant = new Date()) => abonnementAllume() && etatAbonnement(serie, maintenant).etat === "pause";

/** Le plafond d'IA d'une série, par mois (en dollars, l'unité des factures des moteurs ; ≈ 5 €). */
export const PLAFOND_MOIS_DOLLARS = 5.4;

// ─── les rôles (§ 10) ────────────────────────────────────────────────────────────────────────────────────────────────────

export type Role = "patron" | "ange" | "demon" | "employe" | "client" | "fournisseur" | "partenaire" | "actionnaire" | "autre";
export const ROLES: readonly Role[] = ["patron", "ange", "demon", "employe", "client", "fournisseur", "partenaire", "actionnaire", "autre"];
/** Les rôles qu'on ajoute soi-même (le patron, l'Ange et le Démon viennent avec la série). */
export const ROLES_AJOUTABLES: readonly Role[] = ["employe", "client", "fournisseur", "partenaire", "actionnaire", "autre"];

export type Jauges = { moquerie: number; provocation: number; vulgarite: number; energie: number; ironie: number; susceptibilite: number; spontaneite: number };
/** Les quatre que le commerçant voit ; les trois autres restent au moteur (§ 10). */
export const JAUGES_VISIBLES = ["moquerie", "provocation", "vulgarite", "energie"] as const;
export const NOMS_JAUGES: Record<(typeof JAUGES_VISIBLES)[number], string> = { moquerie: "Moquerie", provocation: "Provocation", vulgarite: "Vulgarité", energie: "Énergie" };

type ModeleRole = { nom: string; emoji: string; libelle: string; caracteres: string[]; jauges: Jauges; voix: string };
const j = (moquerie: number, provocation: number, vulgarite: number, energie: number, ironie = 2, susceptibilite = 2, spontaneite = 3): Jauges => ({ moquerie, provocation, vulgarite, energie, ironie, susceptibilite, spontaneite });
export const MODELES: Record<Role, ModeleRole> = {
  patron: { nom: "", emoji: "🧑‍🍳", libelle: "Le patron", caracteres: ["Fier", "Susceptible", "Veut le dernier mot", "Blagueur", "Zen"], jauges: j(3, 2, 1, 4, 2, 4, 3), voix: "Fenrir" },
  ange: { nom: "Ange", emoji: "😇", libelle: "L'Ange", caracteres: ["Raisonnable", "Ironique", "Élégant", "Patient"], jauges: j(2, 1, 0, 2, 3, 1, 2), voix: "Achird" },
  demon: { nom: "Démon", emoji: "😈", libelle: "Le Démon", caracteres: ["Provocateur", "Mauvaise foi", "Sans filtre", "Gourmand"], jauges: j(5, 5, 2, 5, 4, 1, 5), voix: "Algenib" },
  employe: { nom: "", emoji: "🧑‍💼", libelle: "Employé", caracteres: ["Franc-parler", "Répond du tac au tac", "Connaît les manies du patron", "Gourmand"], jauges: j(4, 3, 2, 4, 3, 2, 4), voix: "Aoede" },
  client: { nom: "M. Gérard", emoji: "🧓", libelle: "Le client fidèle", caracteres: ["Exigeant", "Fidèle", "Imprévisible", "Héros malgré lui"], jauges: j(3, 2, 0, 2, 2, 3, 4), voix: "Charon" },
  fournisseur: { nom: "", emoji: "🚚", libelle: "Fournisseur", caracteres: ["Toujours pressé", "Toujours en retard", "Bavard"], jauges: j(2, 2, 1, 4, 2, 2, 4), voix: "Puck" },
  partenaire: { nom: "", emoji: "🤝", libelle: "Partenaire", caracteres: ["Voisin complice", "Joueur", "Retourne les situations"], jauges: j(3, 3, 1, 3, 3, 2, 3), voix: "Kore" },
  actionnaire: { nom: "", emoji: "💼", libelle: "Actionnaire", caracteres: ["Le patron du patron", "Compte tout", "Pince-sans-rire"], jauges: j(3, 2, 0, 2, 4, 3, 2), voix: "Orus" },
  autre: { nom: "", emoji: "✨", libelle: "Personnage", caracteres: ["Joueur", "Trouble-fête", "Discret"], jauges: j(3, 3, 1, 3, 3, 2, 3), voix: "Puck" },
};

/** 🔊 Les voix (Gemini TTS), dites par leur caractère (le propriétaire, 20 décembre 2026 : « Grave, voix 2 », pas compris). */
/** (le propriétaire, 24 décembre 2026 : séparer les voix d'homme et de femme ; le genre est celui de la voix chez Google) */
export const VOIX: readonly { cle: string; nom: string; genre: "homme" | "femme" }[] = [
  { cle: "Fenrir", nom: "Grave et fier", genre: "homme" },
  { cle: "Charon", nom: "Posé, voix de conteur", genre: "homme" },
  { cle: "Achird", nom: "Doux et ironique", genre: "homme" },
  { cle: "Algenib", nom: "Rauque et moqueur", genre: "homme" },
  { cle: "Puck", nom: "Jeune et pressé", genre: "homme" },
  { cle: "Orus", nom: "Sec et sûr de lui", genre: "homme" },
  { cle: "Aoede", nom: "Vive et rieuse", genre: "femme" },
  { cle: "Kore", nom: "Claire et complice", genre: "femme" },
  { cle: "Leda", nom: "Jeune et pétillante", genre: "femme" },
  { cle: "Gacrux", nom: "Mûre et assurée", genre: "femme" },
  { cle: "Sulafat", nom: "Chaleureuse et rassurante", genre: "femme" },
  { cle: "Pulcherrima", nom: "Directe et franche", genre: "femme" },
];
export const nomDeVoix = (cle: string) => VOIX.find((v) => v.cle === cle)?.nom ?? cle;

// ─── le ton de la série (§ 10) ──────────────────────────────────────────────────────────────────────────────────────────

export type Ton = "familial" | "decale" | "irreverencieux" | "sans-filtre";
export const TONS: readonly { cle: Ton; nom: string; dit: string; emoji: string }[] = [
  { cle: "familial", nom: "Familial", dit: "Taquin, jamais un gros mot", emoji: "😊" },
  { cle: "decale", nom: "Décalé", dit: "Mauvaise foi et petites catastrophes", emoji: "😏" },
  { cle: "irreverencieux", nom: "Irrévérencieux", dit: "Ça pique, les gros mots sont bipés", emoji: "😈" },
  // (le propriétaire, 20 décembre 2026 : sans accord écrit supplémentaire ; l'accord de chacun pour son visage reste)
  { cle: "sans-filtre", nom: "Sans filtre", dit: "Rien n'est bipé", emoji: "🔞" },
];
/** La vulgarité la plus haute permise par le ton (Familial : aucune ; 2 par défaut ; Sans filtre : tout). */
export const plafondVulgarite = (t: Ton) => (t === "familial" ? 0 : t === "sans-filtre" ? 5 : 2);

// ─── la série et ses personnages ────────────────────────────────────────────────────────────────────────────────────────

export type Accord = { le: string; par: "pro" | "personne"; retire?: string };
export type EtatFabrication = "attend-selfie" | "a-fabriquer" | "en-cours" | "pret" | "rate";
export type Personnage = {
  id: string;
  role: Role;
  nom: string;
  /** Ce qu'il fait dans la vie (« Vendeuse », « Apprenti ») ; le rôle de la série sinon. */
  metier: string;
  caracteres: string[];
  jauges: Jauges;
  /** Une voix du catalogue, ou sa vraie voix (« enregistree »). */
  voix: string;
  /** Une vraie personne (son visage) ; sinon un personnage inventé. */
  reel: boolean;
  accord?: Accord | null;
  /** Le jeton de son lien (une vraie personne qui fait son selfie elle-même). */
  invitation?: string | null;
  fabrication: EtatFabrication;
  erreur?: string | null;
  /** Compris dans l'abonnement, ou payé (`paiement`). */
  compris: boolean;
  /** (P6) La session Stripe qui l'a payé (un personnage de plus) ; et sa commande (pour le retrouver au retour). */
  paiement?: string | null;
  commande?: string | null;
  /** Ses selfies du jour (une image coûte, réussie ou non). */
  essais?: { jour: string; n: number } | null;
  cree: string;
  /** (fiche d'identité) L'épisode validé où sa fiche « NOUVEAU PERSONNAGE » a été montrée (« <lundi>#<n> »). */
  presente?: string | null;
};
export type Serie = {
  version: 1;
  commerce: { nom: string; metier: string };
  ton: Ton;
  /** L'inscription finie (« Entrer dans ma série »). */
  lancee?: string | null;
  personnages: Personnage[];
  /** Ce que l'IA a coûté, par mois (« 2026-12 » → dollars). */
  couts?: Record<string, number>;
  /** (P7) Ce que l'usage a coûté (sans la fabrication de la troupe), par mois : il se compare au plafond. */
  usage?: Record<string, number>;
  /** 🎟️ Les Refaire gratuits du spectacle pris, par mois ; les crédits achetés qui restent ; les commandes déjà comptées. */
  refaits?: Record<string, number>;
  credits?: number;
  commandesCredits?: string[];
  /** (P4) Le rappel pour publier (lundi, mercredi, vendredi, dimanche), à cette heure ; absent = éteint (par défaut). */
  rappel?: { heure: number } | null;
  /** (P5) Les annonces du mois qui ont un quota (dans la scène, animée) : « 2026-12 » → compte. */
  annoncesMois?: Record<string, { scene: number; animee: number }>;
  /** 🏘️ Les demandes reçues d'autres commerces (un cross-over dans LEUR épisode spectacle ; `serie-pro-invites.ts`). */
  demandes?: Demande[];
  /** ⭐ L'option avis (`serie-pro-avis.ts`) : les Mini-moi de clients qui restent dans ses packs ; ses commandes déjà comptées. */
  avis?: { restants?: number; commandes?: string[] };
  /** 🤝 Le parrainage : le commerce qui l'a fait venir (son slug), ses filleuls déjà comptés, les personnages offerts. */
  parrain?: string | null;
  parrainCompte?: boolean;
  filleuls?: string[];
  offerts?: number;
  /** 📅 L'abonnement mensuel (voir `etatAbonnement`). */
  abonnement?: Abonnement;
  /** 🎬 Une démo tournée devant le pro (`serie-pro-demo-serveur.ts`) : quand, et quand il l'a récupérée (« Je veux la suite »). */
  demo?: { le: string; reclamee: string | null } | null;
};
/** 🏘️ Une demande de cross-over reçue : sa réponse, et l'épisode qui en est sorti. */
export type Demande = {
  /** L'id de l'invité, dans la semaine de celui qui invite. */
  id: string;
  de: { siteId: string; slug: string; nom: string; metier: string };
  sujet: string;
  semaine: string;
  etat: "attente" | "accepte" | "refuse" | "retire";
  cree: string;
  /** Le lien public de l'épisode, une fois validé. */
  lien?: string | null;
};

export const ID_PERSONNAGE = /^[a-z0-9]{8}$/;
export const JETON_INVITATION = /^[A-Za-z0-9_-]{24,64}$/;
const borne = (v: unknown, max = 5) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));

/** Des jauges lues d'une requête, bornées de 0 à 5, la vulgarité sous le plafond du ton. */
export function jaugesValides(v: unknown, defaut: Jauges, ton: Ton): Jauges {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const lire = (k: keyof Jauges) => (o[k] === undefined ? defaut[k] : borne(o[k]));
  const x: Jauges = { moquerie: lire("moquerie"), provocation: lire("provocation"), vulgarite: lire("vulgarite"), energie: lire("energie"), ironie: lire("ironie"), susceptibilite: lire("susceptibilite"), spontaneite: lire("spontaneite") };
  x.vulgarite = Math.min(x.vulgarite, plafondVulgarite(ton));
  return x;
}

/** Un texte court venu d'une requête (nom, métier…). */
export const texteCourt = (v: unknown, max = 40) =>
  String(v ?? "")
    .replace(/[\u0000-\u001f<>]/g, "")
    .trim()
    .slice(0, max);

/** Un nouveau personnage, avec les réglages de son rôle. */
export function nouveauPersonnage(o: { id: string; role: Role; nom?: string; metier?: string; reel: boolean; compris: boolean; ton: Ton; maintenant?: Date }): Personnage {
  const m = MODELES[o.role];
  return {
    id: o.id,
    role: o.role,
    nom: texteCourt(o.nom) || m.nom || m.libelle,
    metier: texteCourt(o.metier) || m.libelle,
    caracteres: m.caracteres.slice(0, 2),
    jauges: jaugesValides({}, m.jauges, o.ton),
    voix: m.voix,
    reel: o.reel,
    accord: null,
    invitation: null,
    // (un personnage inventé, l'Ange et le Démon n'attendent aucun selfie)
    fabrication: o.reel ? "attend-selfie" : "a-fabriquer",
    compris: o.compris,
    cree: (o.maintenant ?? new Date()).toISOString(),
  };
}

/** Une série neuve : le patron, son Ange, son Démon et le client fidèle inventé (4 des 5 compris). */
export function nouvelleSerie(o: { nom: string; metier: string; ids: [string, string, string, string]; maintenant?: Date }): Serie {
  const ton: Ton = "decale";
  const p = (role: Role, i: number, reel: boolean) => nouveauPersonnage({ id: o.ids[i], role, reel, compris: true, ton, maintenant: o.maintenant });
  const patron = { ...p("patron", 0, true), nom: "", metier: "Le patron" };
  return { version: 1, commerce: { nom: texteCourt(o.nom, 60), metier: texteCourt(o.metier, 40) }, ton, personnages: [patron, p("ange", 1, false), p("demon", 2, false), p("client", 3, false)] };
}

/** Les personnages encore dans la série (ceux qui ont retiré leur accord en sont sortis). */
export const presents = (s: Serie) => s.personnages.filter((x) => !x.accord?.retire);
/** Combien de personnages compris il reste. */
export const comprisRestants = (s: Serie) => Math.max(0, PERSONNAGES_COMPRIS + (s.offerts ?? 0) - presents(s).filter((x) => x.compris).length);
/** Un personnage peut jouer : il est fabriqué, et une vraie personne a donné son accord. */
export const peutJouer = (x: Personnage) => x.fabrication === "pret" && (!x.reel || Boolean(x.accord && !x.accord.retire));

// ─── les consignes des moteurs (à relire) ───────────────────────────────────────────────────────────────────────────────

const VERT_UNI = "The background is a perfectly flat, uniform, pure chroma-key green (#00FF00) studio backdrop, evenly lit, with no shadow on the background and no green reflections on the figurine.";
/**
 * ASSIS AU BORD, de face, avec de la marge : c'est la pose de la série (les Mini-moi assis sur le bord bas de la photo,
 * jambes dans le vide). Les ailes de l'Ange tiennent dans le cadre (le propriétaire, 20 décembre 2026 : jamais coupées).
 */
const ASSIS = `SITTING on the front edge of a simple cube at knee height, legs dangling down in front of it, hands resting on its knees, relaxed, seen from the front. The cube is painted exactly the same pure chroma-key green as the background, so it is invisible. Full body visible from head to shoes. The character fills only about half of the frame height, centered, with wide empty green margins on the left and on the right (wings, if any, stay fully inside the frame). No floor, no shadow, nothing else in the frame. ${VERT_UNI} Vertical 9:16 picture.`;
const STYLE = "A high-quality stylized 3D animated feature-film character as a collectible bobblehead figurine: big head, small body, glossy designer-toy render, soft shading, appealing shapes.";
const MEME =
  "Keep EXACTLY the same face, same hairstyle, same skin colour, same body proportions and the SAME APPARENT AGE as the figurine in the image: we recognise the person at first glance. Same glossy 3D vinyl toy render, big head and small body. Family-friendly and fully dressed.";

/** 📸 Du selfie d'une vraie personne à son Mini-moi assis (sa tenue : celle de son métier dans ce commerce). */
export function consigneDepuisSelfie(o: { metierCommerce: string; metier: string }): string {
  return consigneSelfieEnTenue(
    `Outfit: what they would wear at work in this business (in French: « ${texteCourt(o.metierCommerce, 40)} », their job: « ${texteCourt(o.metier, 40)} »), with a small detail of the trade; closed lips, a friendly expression.`,
  );
}
/** 📸 Pareil, avec une tenue déjà écrite (🎭 les rôles du petit ClikMe, `mini-clikme.ts`). */
export function consigneSelfieEnTenue(tenue: string): string {
  return [
    `${STYLE} Based on the reference photo of a real person: preserve their recognizable identity — the shape of their nose, eyes, eyebrows, jawline and face, their age, skin tone, hair colour and hairstyle, facial hair (never add any). If they wear glasses, keep them; if not, add none.`,
    tenue,
    ASSIS,
  ].join("\n");
}
export const TENUE: Record<"ange" | "demon", string> = {
  ange: "Transform this exact figurine into a small ANGEL version of itself: a white and gold outfit (a white hoodie or tunic with golden trims, light trousers, golden sneakers), large white feathered wings on its back, a golden halo floating just above its head, a kind gentle smile.",
  demon: "Transform this exact figurine into a small DEVIL version of itself: a black and red outfit, its skin keeps its natural colour, curved dark-red horns on its head, small bat wings on its back, a long thin tail ending in an arrow tip, a mischievous half smile.",
};
/** 😇😈 L'Ange et le Démon du patron, à partir de son Mini-moi. */
export const consigneAngeDemon = (cote: "ange" | "demon") => `${TENUE[cote]} ${MEME} Now ${ASSIS}`;
/** 🎭 Son Mini-moi dans une autre tenue (les rôles du petit ClikMe, `mini-clikme.ts`) : le même visage. */
export const consigneAutreTenue = (tenue: string) => `Transform this exact figurine: ${tenue}. ${MEME} Now ${ASSIS}`;
/** 🎭 Un personnage inventé (le client fidèle…) : dans le style exact de la figurine de référence, mais quelqu'un d'autre. */
/** Qui est un personnage inventé, en mots (la même description pour les deux moteurs). */
export function quiInvente(o: { role: Role; nom: string; metier: string; metierCommerce: string }): string {
  const qui: Partial<Record<Role, string>> = {
    client: "an elderly, slightly grumpy but loyal regular customer, cap or hat, cardigan, a shopping bag",
    fournisseur: "a delivery person always in a hurry, work jacket, a cardboard box under the arm",
    partenaire: "a friendly neighbour shopkeeper, apron of another trade",
    actionnaire: "a serious business investor in a suit, a small briefcase",
  };
  return `${qui[o.role] ?? `a character described in French as « ${texteCourt(o.metier, 40)} » (named « ${texteCourt(o.nom, 30)} »)`}, around a business described in French as « ${texteCourt(o.metierCommerce, 40)} »`;
}
/** La tenue du Mini-moi d'une vraie personne, d'après son métier (en français dans la consigne). */
export const tenueDuMetier = (o: { metierCommerce: string; metier: string }) =>
  `Outfit: what they would wear at work in this business (in French: « ${texteCourt(o.metierCommerce, 40)} », their job: « ${texteCourt(o.metier, 40)} »), in the colours of their clothes in the photo when it fits, with a small detail of the trade (never a badge, never a logo); closed lips, a friendly expression.`;
export function consigneInvente(o: { role: Role; nom: string; metier: string; metierCommerce: string }): string {
  const qui: Partial<Record<Role, string>> = {
    client: "an elderly, slightly grumpy but loyal regular customer, cap or hat, cardigan, a shopping bag",
    fournisseur: "a delivery person always in a hurry, work jacket, a cardboard box under the arm",
    partenaire: "a friendly neighbour shopkeeper, apron of another trade",
    actionnaire: "a serious business investor in a suit, a small briefcase",
  };
  return [
    `${STYLE} Create a NEW, DIFFERENT character (NOT the person of the reference image) in exactly the same figurine style as the reference: ${qui[o.role] ?? `a character described in French as « ${texteCourt(o.metier, 40)} » (named « ${texteCourt(o.nom, 30)} »)`}, around a business described in French as « ${texteCourt(o.metierCommerce, 40)} ». Closed lips, an expressive face. Fully dressed, family-friendly.`,
    ASSIS,
  ].join("\n");
}

/** Les deux rushes de chaque personnage (360p, 3 s, sur le vert) : il écoute, il parle. */
export const RUSHES_SERIE = [
  { cle: "calme", consigne: "Seated on the edge of the invisible green cube, legs dangling, the figurine listens calmly: slow breathing, blinks, a small nod, mouth closed; wings or tail, if any, move gently and always stay fully inside the frame." },
  { cle: "parle", consigne: "Seated on the edge of the invisible green cube, legs dangling, the figurine talks animatedly to someone next to it: mouth clearly opening and closing as if speaking, small lively hand gestures; wings or tail, if any, move gently and always stay fully inside the frame." },
] as const;
export type CleRush = (typeof RUSHES_SERIE)[number]["cle"];

/**
 * Ce que coûte la fabrication : une image de base, deux rushes de 3 s en 360p (mesurés le 20 décembre 2026). Depuis le
 * 23 décembre 2026, l'image est faite avec la recette de ClikMe (OpenAI, `serie-pro-mini-moi-serveur.ts`) : ≈ 0,05 $
 * (≈ 0,04 $ l'image d'après la facture du 12 novembre 2026, et ses traits) au lieu de 0,067 $ chez Google.
 */
export const COUTS = { image: 0.05, rush: 0.076 } as const;

/**
 * (P7) LE PLAFOND D'IA DU MOIS (§ 12.6) : 5 € (≈ 5,40 $) par commerce, sur 29,90 € d'abonnement, remonté à 5,70 $ le
 * 21 décembre 2026 pour les 2 Refaire gratuits du spectacle. Il compte l'usage de la série (semaines, annonces, Refaire
 * gratuits), pas la fabrication de la troupe (l'inscription) ni les spectacles payés en crédits. Au-delà, le spectacle et les scènes
 * d'annonce (image, animée) attendent le mois suivant ; l'écriture, les voix et le montage restent libres.
 */
export const PLAFOND_DOLLARS = 5.7;
export const plafondDuMois = () => {
  const t = (process.env.CLIKME_PRO_PLAFOND_DOLLARS ?? "").trim();
  const v = Number(t);
  return t && Number.isFinite(v) && v >= 0 ? v : PLAFOND_DOLLARS;
};

// ─── 🪪 la fiche d'identité animée (21 décembre 2026) ───────────────────────────────────────────────────────────────────

/**
 * Qui reçoit sa fiche « NOUVEAU PERSONNAGE » dans l'épisode `n` de la semaine `semaine` : arrivé APRÈS le lancement de la
 * série, il parle dans cet épisode, ne parle dans aucun épisode plus tôt de la semaine, et sa fiche n'a pas déjà été
 * montrée dans un autre épisode validé. La troupe du lancement n'en a pas (le générique la présente).
 */
export function fichesDeLEpisode(
  serie: Pick<Serie, "lancee"> & { personnages: Pick<Personnage, "id" | "cree" | "presente">[] },
  semaine: string,
  n: number,
  parlent: string[],
  parlentAvant: string[] = [],
): string[] {
  const ici = `${semaine}#${n}`;
  return serie.personnages
    .filter((p) => serie.lancee && p.cree > serie.lancee && parlent.includes(p.id) && !parlentAvant.includes(p.id) && (!p.presente || p.presente === ici))
    .map((p) => p.id);
}

/** Sa jauge la plus forte (celle que montre sa fiche). */
export function jaugeForte(j: Jauges): { nom: string; valeur: number } {
  const cle = [...JAUGES_VISIBLES].sort((a, b) => (j[b] ?? 0) - (j[a] ?? 0))[0];
  return { nom: NOMS_JAUGES[cle], valeur: Math.max(0, Math.min(5, j[cle] ?? 0)) };
}

/** 🎟️ Les Refaire gratuits du spectacle qui restent ce mois-ci. */
export function refairesGratuitsRestants(serie: Pick<Serie, "refaits">, mois: string): number {
  return Math.max(0, REFAIRE_GRATUITS_PAR_MOIS - (serie.refaits?.[mois] ?? 0));
}

/**
 * 🚫 Google refuse d'animer l'image elle-même (« Input blocked… guardrails related to third-party content » : le visage
 * ressemble trop à une vraie personne ou à un personnage protégé). Réessayer la même image ne sert à rien : on s'arrête
 * tout de suite, et « Relancer » dessine une nouvelle tête au lieu de garder l'image (24 décembre 2026, M. Gérard).
 */
export const REFUS_GOOGLE = /guardrail|input blocked|content[_ ]blocked|third[- ]party/i;
export const RAISON_REFUS = "Google refuse d'animer cette image : son visage ressemble trop à une vraie personne ou à un personnage connu.";
export const refuseParGoogle = (texte: string | null | undefined) => !!texte && (REFUS_GOOGLE.test(texte) || texte.includes(RAISON_REFUS));
