/**
 * 👯 AMIS : INVITER, AJOUTER, PARTAGER, PARTOUT (`docs/univers/inviter-ajouter-partager.md`, lot AM1) — les textes.
 *
 * Le propriétaire, le 17 décembre 2026 : « il faut que partout on ait : Inviter des amis ou ajouter des amis et partager
 * le post […] il faut là aussi que ce soit notre figurine qui le fasse et que ce soit super original ». Maquette validée
 * le même jour : https://claude.ai/artifact/W7QvwAuGKRmHnqPsm3x8vi (écran 0 : 👯 Amis en haut de chaque onglet).
 *
 * FICHIER PARTAGÉ (l'écran et les essais).
 */

export const PHRASES_AMIS = {
  bouton: "👯 Amis",
  boutonAria: "Inviter ou ajouter un ami",
  titre: "👯 Amis",
  bulle: "On ramène qui ? J’y vais pour toi.",
  inviter: "🪑 Inviter un ami",
  inviterDit: "pas encore sur ClikMe : ton Mini-moi lui garde une chaise",
  ajouter: "✊ Ajouter un ami",
  ajouterDit: "déjà sur ClikMe : ton lien vous rend proches",
  aCote: "📲 À côté de toi, en vrai",
  aCoteDit: "ton Mini-moi tient ton code : il suffit de le scanner",
  // 🪑 inviter
  prenom: "Son prénom",
  prenomAide: "Ton Mini-moi lui garde une chaise à son nom.",
  texteInvitation: (prenom: string) => (prenom ? `Hé ${prenom} ! J’ai un truc à te montrer… 👀` : "Hé ! J’ai un truc à te montrer… 👀"),
  // ✊ ajouter
  ajouterChapo: "Envoie ton lien : en l’ouvrant, vous devenez proches tous les deux.",
  texteAjouter: "On devient proches sur ClikMe ? Mon Mini-moi t’attend 👋",
  // 📲 à côté
  aCoteChapo: "Tends ton téléphone : la pancarte se scanne avec l’appareil photo, et vous devenez proches.",
  scanneMoi: "SCANNE-MOI !",
  // envoyer
  whatsapp: "WhatsApp",
  sms: "SMS",
  copier: "🔗 Copier",
  copie: "✓ Copié",
  retour: "‹ Retour",
  attendre: "…",
  sansLien: "Le lien n’arrive pas. Vérifie ta connexion et réessaie.",
} as const;

/** Le prénom, propre, pour la chaise et le lien (lettres, espaces, tirets ; 14 signes au plus). */
export function prenomInvite(brut: string): string {
  return brut
    .replace(/[^\p{L}\p{M} '’-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 14);
}

/** Le lien d'invitation, avec le prénom de l'invité (`?pour=`), que la page de la table pourra montrer. */
export function lienPour(lien: string, prenom: string): string {
  const p = prenomInvite(prenom);
  if (!p) return lien;
  return `${lien}${lien.includes("?") ? "&" : "?"}pour=${encodeURIComponent(p)}`;
}

/** Un SMS tout prêt (sans destinataire). */
export const lienSms = (texte: string, url: string) => `sms:?&body=${encodeURIComponent(`${texte} ${url}`)}`;

// ─── ✊ AJOUTER : TOC TOC (lot AM4) ────────────────────────────────────────────────────────────────────────────────
/**
 * Ma figurine va frapper à sa porte. Ce qu'elle dit en frappant : une de ces phrases, jamais un texte libre (rien à
 * modérer, rien qu'on n'aurait pas choisi) ; aucune ne prétend un fait (« on était au même salon ») qu'on ne sait pas.
 */
export const MOTS_TOC = ["On devient proches ?", "Toc toc ! Ouvre-moi 👋", "Ton Mini-moi me plaît bien 😄", "On se suit ?"] as const;
export const motTocValide = (v: unknown): string => (MOTS_TOC as readonly string[]).includes(String(v)) ? String(v) : MOTS_TOC[0];
/** Pas plus de « toc toc » par jour (contre le harcèlement). */
export const TOCS_PAR_JOUR = 20;
/** Une porte frappée se garde 30 jours. */
export const TOC_JOURS = 30;

/**
 * 🧒 15-17 ans entre eux, adultes entre eux (`sesDixHuitAns` : `true`, `false` 15-17, `null` pas dit). Un 15-17 ans
 * n'ajoute que des 15-17 ans (déclarés) ; un adulte, ou qui ne l'a pas dit, n'ajoute pas un 15-17 ans.
 */
export function memeTrancheAge(a: boolean | null, b: boolean | null): boolean {
  if (a === false || b === false) return a === false && b === false;
  return true;
}

/** Une porte frappée chez moi, telle que mon téléphone la reçoit (sa clé, jamais son identifiant). */
export type TocVu = { cle: string; prenom: string; figurine: string; mot: string; le: string };

export const PHRASES_TOC = {
  ajouter: "＋",
  ajouterAria: (prenom: string) => `Ajouter ${prenom}`,
  titre: (prenom: string) => `✊ Ajouter ${prenom}`,
  avant: "J’y vais. Je lui dis quoi ?",
  frapper: "✊ Frapper à sa porte",
  toc: "TOC TOC !",
  attend: "Ton Mini-moi attend devant sa porte",
  attendDit: (prenom: string) => `${prenom} le verra en ouvrant ClikMe. Tant que la porte n’est pas ouverte, il reste devant.`,
  deja: (prenom: string) => `${prenom} et toi, vous êtes déjà proches 👯`,
  // chez celui qui reçoit
  frappe: (prenom: string) => `${prenom} frappe à ta porte`,
  tope: "✋ Tope là",
  plusTard: "Pas maintenant",
  plusTardDit: (prenom: string) => `« Pas maintenant » : ${prenom} n’est pas prévenu.`,
  topeLa: "TOPE LÀ !",
  proches: (prenom: string) => `${prenom} et toi, proches 👯`,
  prochesDit: "Vous êtes chacun dans la messagerie de l’autre.",
  parler: "💬 Lui parler",
  fermer: "Fermer",
  notifTitre: (prenom: string) => `✊ ${prenom} frappe à ta porte`,
  notifCorps: (mot: string) => `Son Mini-moi te dit : « ${mot} »`,
  ages: "Entre 15-17 ans et adultes, on ne s’ajoute pas.",
  tropDeTocs: "Ton Mini-moi a beaucoup frappé aujourd’hui. Il reprend demain.",
} as const;

// ─── 🎬 INVITER EN BANDE-ANNONCE (lot AM2) ─────────────────────────────────────────────────────────────────────────
/**
 * L'invitation n'est plus une carte : ma figurine joue une petite bande-annonce à l'invité (la chaise à son nom en néon,
 * ma figurine qui l'accueille, son vrai dernier post, sa place). Ce qu'elle lui dit : 5 répliques que je peux réécrire
 * (bulles BD : jamais une voix inventée). Maquette validée le 17 décembre 2026 (écrans 1 à 4, couleurs ClikMe, 0 €).
 */
export const REPLIQUES_BA = 5;
export const REPLIQUE_MAX = 110;
/** Une bande-annonce par jour et par personne, au plus (contre l'envoi en masse). */
export const BANDES_ANNONCES_PAR_JOUR = 20;
/** Une bande-annonce se garde 60 jours. */
export const BA_JOURS = 60;
export const ID_BA = /^a[0-9a-z]{10}$/;

export const repliquesParDefaut = (prenom: string): string[] => {
  const p = prenomInvite(prenom);
  return [
    p ? `Ah ! Te voilà enfin, ${p} ! Je commençais à croire que tu ne viendrais pas !` : "Ah ! Te voilà enfin ! Je commençais à croire que tu ne viendrais pas !",
    "Regarde ! Je t’ai gardé cette place. Mais il manque quelqu’un dessus…",
    "Allez, viens ! Je vais te montrer un truc que tu ne connais pas encore.",
    "Tu vois ? Ça va être bien plus drôle avec Ton Mini-moi !",
    "Ah ! Enfin ! Maintenant, on va pouvoir s’amuser !",
  ];
};

/** Une réplique propre (une ligne, 110 signes) ; vide = celle par défaut. */
export function repliqueNette(brut: unknown): string {
  return String(brut ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, REPLIQUE_MAX);
}

/** Les 5 répliques à garder : chaque vide reprend celle par défaut. */
export function repliquesNettes(brut: unknown, prenom: string): string[] {
  const d = repliquesParDefaut(prenom);
  const l = Array.isArray(brut) ? brut : [];
  return d.map((x, i) => repliqueNette(l[i]) || x);
}

/** Le lien de la bande-annonce : sur la page de ma table, avec l'invité et ses répliques (`/bande/<table>/a/<ba>`). */
export const lienBandeAnnonce = (lienTable: string, ba: string) => `${lienTable.replace(/[?#].*$/, "").replace(/\/$/, "")}/a/${ba}`;

/** Ce que l'invité reçoit (sans compte). */
export type BandeAnnonceVue = {
  id: string;
  table: string;
  pour: string;
  repliques: string[];
  hote: { prenom: string; figurine: string | null };
  /** 📰 (lot F4) le Mini-moi qui l'invite, vivant (un rush, adresse signée un jour) ; sans lui, l'image d'avant */
  mini?: { qui: MiniInvite; rush: RushInvite };
};

/**
 * 📰 (lot F4, `docs/univers/fil-mini-moi.md`) Quel Mini-moi envoie l'invitation : moi assis, moi qui rit, mon Ange ou mon
 * Démon. Seulement ceux qui sont tournés ; « moi » par défaut.
 */
export const MINIS_INVITE = ["moi", "rit", "ange", "demon"] as const;
export type MiniInvite = (typeof MINIS_INVITE)[number];
export const miniInviteValide = (x: unknown): x is MiniInvite => (MINIS_INVITE as readonly unknown[]).includes(x);
export const NOMS_MINIS_INVITE: Record<MiniInvite, string> = { moi: "Moi", rit: "Moi qui rit", ange: "😇 Mon Ange", demon: "😈 Mon Démon" };
export type RushInvite = { video: string; debut?: number; fin?: number; vert?: true };

export const PHRASES_BA = {
  quiInvite: "Quel Mini-moi l’invite ?",
  prenom: "Son prénom, en néon sur la chaise",
  chapo: "Ce qui part : une bande-annonce où ton Mini-moi l’accueille, lui montre sa chaise et ton dernier post.",
  dira: "Ce que ton Mini-moi lui dira",
  replique: (n: number) => `Réplique ${n}`,
  bulles: "En bulles BD. Jamais une voix inventée.",
  garde: "J’AI GARDÉ UNE PLACE POUR TOI !",
  preparer: "🎬 Préparer sa bande-annonce",
  prete: "✓ Sa bande-annonce est prête : envoie-la",
  modifier: "Modifier",
  refus: "Une réplique ne passe pas. Change-la.",
  tropDeBa: "Tu as déjà envoyé beaucoup d’invitations aujourd’hui. Reprends demain.",
  titreApercu: (hote: string, pour: string) => (pour ? `${hote} t’a gardé une place, ${pour}` : `${hote} t’a gardé une place`),
  descriptionApercu: "Touche pour voir ta bande-annonce sur ClikMe.",
} as const;

// ─── 🎬 LE PORTAIL SANS COMPTE (lot AM3) ───────────────────────────────────────────────────────────────────────────
/** Les temps du portail (0 portail, 1 il arrive, 2 la chaise, 3 entrer, 4 son vrai post, 5 ta figurine). */
export const TEMPS_PORTAIL = 6;
/** Les trois premiers temps passent seuls (ms) ; ensuite, c'est l'invité qui touche. */
export const DUREES_PORTAIL = [3000, 3800, 4200] as const;

export const PHRASES_PORTAIL = {
  attendu: (pour: string) => (pour ? `${pour}, on t’attend quelque part…` : "On t’attend quelque part…"),
  toucher: "Toucher pour continuer",
  passer: "Passer ›",
  entrer: "ENTRER DANS SON UNIVERS",
  sonPost: (hote: string) => `Le dernier post de ${hote}`,
  taPlace: "ta place",
  explication: (hote: string) => `Sur ClikMe, ton Mini-moi s’assoit au bord des photos de ${hote} et lui répond.`,
  etToi: "Et toi, tu dirais quoi ? ›",
  identite: "TON MINI-MOI. TON IDENTITÉ. TON UNIVERS.",
  creer: "📸 Crée ton Mini-moi pour lui répondre",
  creerDit: "Un selfie, et il est prêt. Gratuit.",
  rejoindre: (hote: string) => `🪑 M’asseoir à côté de ${hote}`,
  revoir: "↺ Revoir",
  partie: "Cette invitation n’est plus là. Demande un nouveau lien.",
  prive: "Tu deviens proche de qui t’invite : personne d’autre ne voit ce que vous vous dites.",
  reseau: "Pas de réseau. Réessaie.",
} as const;

// ─── 📲 FACE À FACE (lot AM5) ──────────────────────────────────────────────────────────────────────────────────────
/** Pendant que la pancarte est montrée : on regarde toutes les 5 s, 3 minutes au plus (peu de calcul). */
export const FACE_GUET_MS = 5000;
export const FACE_GUET_MAX_MS = 180_000;
/** Les nouveaux venus (une clé qui n'était pas là au début). */
export const nouvellesCles = (avant: readonly string[], apres: readonly string[]) => {
  const vu = new Set(avant);
  return apres.filter((c) => !vu.has(c));
};
/** Un code scanné : seulement un lien ClikMe de table (`/bande/<id>`, sur ce site), sinon rien. */
export function lienScanne(brut: string, origine: string): string | null {
  try {
    const u = new URL(String(brut).trim());
    if (u.origin !== origine) return null;
    return /^\/bande\/b[0-9a-z]{2,16}(\/a\/a[0-9a-z]{10})?\/?$/.test(u.pathname) ? `${u.pathname}${u.search}` : null;
  } catch {
    return null;
  }
}

export const PHRASES_FACE = {
  scanner: "📷 Scanner le sien",
  scannerDit: "Pas encore ClikMe ? Le même code ouvre sa chaise à ton nom.",
  viser: "Vise sa pancarte",
  arreter: "Fermer l’appareil photo",
  sansScanner: "Ouvre l’appareil photo de ton téléphone et vise sa pancarte : le lien s’ouvre tout seul.",
  pasClikme: "Ce code n’est pas une pancarte ClikMe.",
  camera: "L’appareil photo ne s’ouvre pas. Vérifie l’autorisation.",
  topeLa: "TOPE LÀ !",
  proches: (prenom: string) => `${prenom} et toi, proches 👯`,
  guette: "Ton Mini-moi attend qu’on la scanne…",
} as const;

// ─── 📤 PARTAGER LE POST (lot AM6) ─────────────────────────────────────────────────────────────────────────────────
/**
 * Hors de ClikMe, je ne partage QUE mes propres posts, avec MA phrase (décidé le 18 décembre 2026 : les réponses des
 * autres restent dans ClikMe) ; les 15-17 ans aussi partagent leurs propres posts, pour le moment. Le lien `/post/<id>`
 * montre la photo, ma figurine au bord avec sa bulle, et une place libre qui brille : « Crée ta figurine pour t'asseoir »
 * (lot AM7) ; l'ouvrir mène à ma table, comme l'invitation. Maquette validée le 17 décembre 2026 (écrans 7 et 8).
 */
export const ID_PARTAGE = /^p[0-9a-z]{10}$/;
/** Pas plus de partages par jour et par personne (contre l'envoi en masse). */
export const PARTAGES_PAR_JOUR = 20;
/** Un partage se garde 60 jours. */
export const PARTAGE_JOURS = 60;
/** La vidéo de 8 s, faite sur le téléphone (canevas filmé), à la verticale. */
export const VIDEO_POST = { largeur: 720, hauteur: 1280, ms: 8000, ips: 30, debit: 3_000_000 } as const;
/** Ses temps, en secondes : la photo, ma figurine qui s'assoit au bord, sa bulle, la place libre qui brille, la fin. */
export const MONTAGE_POST = { photo: 0, assise: 0.8, bulle: 1.8, place: 4.2, fin: 6.4 } as const;

/** Le lien du partage (sans compte). */
export const lienPartage = (origine: string, id: string) => `${origine.replace(/\/$/, "")}/post/${id}`;

/** Ce que reçoit l'ami (sans compte) : la photo et ma figurine passent par `/post/<id>/photo` et `/post/<id>/figurine`. */
export type PartageVue = {
  id: string;
  /** ma table : « Crée ta figurine pour t'asseoir » y mène */
  table: string;
  texte: string;
  hote: { prenom: string; figurine: string | null };
  /** 💬 (lot F5) la conversation partagée avec le post : seulement les réponses publiques ; une silhouette sans texte pour
   * qui n'a pas dit oui ; jamais un 15-17 ans, jamais un message privé */
  conversation?: MessagePartage[];
};

/**
 * 💬 (lot F5, décidé le 19 décembre 2026, `docs/univers/fil-mini-moi.md`) PARTAGER LA CONVERSATION ENTIÈRE. Chacun le règle
 * une fois (demandé à sa première réponse publique, modifiable dans Ma maison) : oui, sa réponse apparaît avec son prénom ;
 * non (ou pas encore répondu), une silhouette sans texte. Les messages privés et les 15-17 ans ne sortent jamais.
 */
export type MessagePartage = { auteur: boolean; prenom: string | null; texte: string | null };
export const CONVERSATION_PARTAGE_MAX = 5;
/** Chaque message de la conversation ajoute ce temps à la vidéo (ms). */
export const CONVERSATION_PARTAGE_MS = 1200;

export const PHRASES_REGLAGE_PARTAGE = {
  question: "Quand quelqu’un partage sa photo hors de ClikMe (WhatsApp, Instagram…), ta réponse publique peut apparaître dedans.",
  oui: "Oui, avec mon prénom",
  non: "Non, juste ma silhouette",
  modifiable: "Tu peux changer d’avis dans Ma maison. Tes messages privés ne sortent jamais.",
  reglage: "Mes réponses dans les partages des autres",
  reglageOui: "avec mon prénom",
  reglageNon: "ma silhouette seulement",
} as const;

export const PHRASES_PARTAGE = {
  bouton: "📤 Partager",
  boutonAria: "Partager ce post hors de ClikMe",
  titre: "📤 Partager ton post",
  chapo: "Ta photo, ton Mini-moi au bord et ta phrase. Les réponses des autres restent dans ClikMe.",
  avecConversation: "💬 Avec la conversation",
  avecConversationDit: "Les réponses publiques de ceux qui ont dit oui. Les autres : une silhouette, sans texte. Rien de privé.",
  chapoConversation: "Ta photo, ton Mini-moi et la conversation.",
  prepare: "Ta vidéo de 8 s se prépare…",
  prete: "✓ Ta vidéo de 8 s est prête",
  sansVideo: "Ce téléphone ne sait pas fabriquer la vidéo : le lien montre ton post.",
  whatsapp: "WhatsApp",
  story: "📲 Story",
  garder: "⬇︎ Garder",
  copier: "🔗 Copier",
  copie: "✓ Lien copié",
  texte: (prenom: string) => `${prenom ? `${prenom} t’a gardé une place` : "Une place t’attend"} au bord de sa photo 👀`,
  tropDePartages: "Tu as déjà beaucoup partagé aujourd’hui. Reprends demain.",
  pasCePost: "Seuls tes propres posts avec une photo se partagent hors de ClikMe.",
  reseau: "Pas de réseau. Réessaie.",
  // (la vidéo et l'aperçu WhatsApp)
  taPlace: "TA PLACE ?",
  // (lot AM7 : la page sans compte)
  titreApercu: (prenom: string) => (prenom ? `${prenom} t’a gardé une place au bord de sa photo` : "Une place t’attend au bord de cette photo"),
  descriptionApercu: "Touche pour voir sa photo sur ClikMe.",
  placeLibre: "ta place",
  creer: "📸 Crée ton Mini-moi pour t’asseoir",
  creerDit: "Un selfie, et il est prêt. Gratuit.",
  rejoindre: (prenom: string) => `🪑 M’asseoir à côté de ${prenom}`,
  explication: (prenom: string) => `Sur ClikMe, ton Mini-moi s’assoit au bord des photos de ${prenom} et lui répond.`,
  partie: "Ce post n’est plus là. Demande un nouveau lien.",
} as const;
