/**
 * 🎭 LE PETIT CLIKME (`docs/univers/mini-clikme.md`, décidé par le propriétaire les 22 et 23 décembre 2026 ; maquette
 * https://claude.ai/artifact/JZvwP3zqYU1fTMP5GMCbkW) : le client qui a laissé son avis chez un pro garde son Mini-moi et
 * joue avec, sur un lien à lui, sans compte. Ici : la forme, les rôles, les consignes. Le serveur : `mini-clikme-serveur.ts`.
 */
import type { DroitLive, LivePublic } from "./mini-live";
import type { AttentionPublique, CleAttention } from "./mini-attentions";
import type { FilmPublic, MotDuPartage, StudioPublic } from "./mini-film";
import type { SceneDuJour } from "./mini-jour";
import type { Change, Monde, MondePublic } from "./mini-monde";
import type { DroitFichiers, PiecePublique } from "./mini-pieces";
import { prenomAvis } from "./serie-pro-avis";
import { consigneAutreTenue, consigneSelfieEnTenue } from "./serie-pro";
import { court } from "./serie-pro-semaine";
import type { AlbumPublic } from "./mini-album";
import type { EmoticonePublique } from "./mini-crees";
import type { DroitCoups, GestePublic, JeuDuMot, MesGestes } from "./mini-gestes";
import type { LettresPubliques } from "./mini-lettres";
import type { PouvoirsPublics } from "./mini-super";
import type { TroisPublic } from "./mini-trois";
import type { VieMini, ViePublique } from "./mini-vivant";

/** L'interrupteur : allumé le 23 décembre 2026 sur le oui du propriétaire. `false` : `/m/…` répond 404, l'avis redevient celui d'avant. */
const MINI_OUVERT = true;
export const miniAllumee = () => MINI_OUVERT || process.env.CLIKME_MINI === "1";

// ─── les six rôles ───────────────────────────────────────────────────────────────────────────────────────────────────────

export const ROLES_MINI = [
  { cle: "normal", nom: "Moi", salut: "Bon, on va où ?" },
  { cle: "ange", nom: "Mon Ange", salut: "Je serai sage. Promis." },
  { cle: "demon", nom: "Mon Démon", salut: "On va embêter qui ?" },
  { cle: "heros", nom: "Mon Héros", salut: "Qui a besoin de moi ?" },
  { cle: "detective", nom: "Mon Détective", salut: "J’ai un indice." },
  { cle: "showman", nom: "Mon Showman", salut: "Mesdames, messieurs…" },
] as const;
/** 🤡 POUR RIRE (`docs/univers/mini-clikme.md` § 3.12) : à part des six, chacun avec son numéro filmé ; un essai d'un jour, puis à garder. */
export const RIRE_MINI = [
  { cle: "vieux", nom: "Moi à 80 ans", salut: "De mon temps, c’était mieux !" },
  { cle: "bebe", nom: "Moi bébé", salut: "OUIIIN !" },
  { cle: "zombie", nom: "Zombie du lundi", salut: "Pas… avant… le café…" },
  { cle: "diva", nom: "Moi en diva", salut: "Pas de photo. Enfin… si." },
] as const;
/** 🌟 LE SUPER MINI-MOI (`docs/univers/super-mini-moi.md`) : à part lui aussi, vendu seul ; ses pouvoirs jouent dans la conversation (`mini-super.ts`). */
export const SUPER_MINI = [{ cle: "super", nom: "Mon Super Mini-moi", salut: "Montre-moi un message." }] as const;
export type RoleRire = (typeof RIRE_MINI)[number]["cle"];
export type RoleSuper = (typeof SUPER_MINI)[number]["cle"];
/** Ni gagnés par un cadenas, ni choisis chez un pro, ni le tout premier. */
export type RoleAPart = RoleRire | RoleSuper;
export type RoleMini = (typeof ROLES_MINI)[number]["cle"] | RoleAPart;
export const TOUS_LES_ROLES = [...ROLES_MINI, ...SUPER_MINI, ...RIRE_MINI] as const;
export const estRoleRire = (v: unknown): v is RoleRire => RIRE_MINI.some((r) => r.cle === v);
export const estRoleSuper = (v: unknown): v is RoleSuper => SUPER_MINI.some((r) => r.cle === v);
export const estAPart = (v: unknown): v is RoleAPart => estRoleRire(v) || estRoleSuper(v);
export const estRoleMini = (v: unknown): v is RoleMini => TOUS_LES_ROLES.some((r) => r.cle === v);
export const roleMini = (cle: RoleMini) => TOUS_LES_ROLES.find((r) => r.cle === cle)!;
/** Le costume sans visage (avant le selfie, et tant que le rôle est fermé). */
export const costume = (cle: RoleMini) => `/mini/costumes/${cle}.webp`;

const TENUES: Record<Exclude<RoleMini, "normal" | RoleAPart>, string> = {
  ange: "a small ANGEL: a white and gold outfit (a white hoodie with golden trims, light trousers, golden sneakers), large white feathered wings on its back, a golden halo floating just above its head, a kind gentle smile",
  demon: "a small DEVIL: a black and red outfit (a black leather jacket over a hoodie, black trousers, black and red sneakers), its skin keeps its natural colour, curved dark-red horns on its head, small bat wings on its back, a long thin tail ending in an arrow tip, a mischievous half smile",
  heros: "an original SUPERHERO: a blue suit with golden seams, a plain golden star on the chest, blue boots, a long red cape, a confident smile (an invented costume: no logo, no letter, nothing from an existing hero)",
  detective: "an old-school DETECTIVE: a beige trench coat over a brown jumper, dark trousers, polished shoes, holding a small magnifying glass, one eyebrow raised (no hat, so the hair stays visible)",
  showman: "a TV SHOWMAN: a glittering purple tuxedo jacket, a white shirt, a black bow tie, black trousers, holding a golden microphone, a big stage smile with closed lips",
};
/** 📸 Du selfie à son Mini-moi, déjà dans le rôle choisi : une seule image. */
export const consigneSelfieRole = (role: Exclude<RoleMini, "normal" | RoleAPart>) => consigneSelfieEnTenue(`Outfit: this person is dressed as ${TENUES[role]}.`);

/** 🎨 (la recette de ClikMe, `serie-pro-mini-moi-serveur.ts`) la même tenue, pour son selfie. */
export const tenueDuRole = (role: Exclude<RoleMini, "normal" | RoleAPart>) => `Outfit: this person is dressed as ${TENUES[role]}. If the outfit has something to hold, one hand holds it; closed lips.`;

/** 🔓 Un rôle qui s'ouvre : fait à partir d'un Mini-moi déjà à lui (jamais d'un selfie : on n'en garde aucun). */
export const changementDeRole = (role: Exclude<RoleMini, RoleAPart>): string =>
  role === "normal"
    ? "it is now dressed in simple everyday clothes (a white t-shirt, dark jeans, white sneakers), with NOTHING left of any costume: no wings, no horns, no tail, no halo, no cape, no accessory; a friendly expression"
    : `it is now ${TENUES[role]}. Nothing is left of its previous outfit or accessories (wings, horns, tail, halo, cape…) unless the new outfit has it`;
export const consigneOuvrirRole = (role: Exclude<RoleMini, RoleAPart>) => consigneAutreTenue(changementDeRole(role));

// ─── ses mouvements (MC7) ────────────────────────────────────────────────────────────────────────────────────────────────

export const MOUVEMENTS_MINI = [
  { cle: "dos", nom: "Devant toi", salut: "Allez, suis-moi !" },
  { cle: "recule", nom: "À reculons", salut: "Dis-moi s’il y a un poteau." },
  { cle: "court", nom: "Il court vers toi", salut: "Attends-moi !" },
] as const;
export type MouvementMini = (typeof MOUVEMENTS_MINI)[number]["cle"];
export const mouvementMini = (cle: unknown) => MOUVEMENTS_MINI.find((m) => m.cle === cle) ?? null;
/** 🔓 Ce qu'un cadenas ouvre : un Mini-moi, ou un mouvement. */
export type Cible = RoleMini | MouvementMini;
export const nomCible = (c: Cible) => mouvementMini(c)?.nom ?? roleMini(c as RoleMini).nom;
export type MouvementPublic = { cle: MouvementMini; /** avec lequel de ses Mini-moi il est fait */ role: RoleMini; pret: boolean; video: string };

// ─── ce qu'on peut faire (MC2) ───────────────────────────────────────────────────────────────────────────────────────────

/** `textes` : ce qui est déjà écrit quand on arrive (il le remplace) ; `roles` : ceux qu'il faut avoir. */
export const IDEES_MINI = [
  { cle: "photo", nom: "Une photo", textes: ["Je bouge plus d’ici."], max: 70, roles: [] },
  { cle: "video", nom: "Une vidéo", textes: ["Attends, regarde ça."], max: 70, roles: [] },
  // (les souvenirs d'avant : elle est dans « Les vidéos du jour » de Messages depuis le 26 décembre 2026)
  { cle: "jour", nom: "La vidéo du jour", textes: ["Non mais t’as vu ça ?!"], max: 70, roles: [] },
  { cle: "balade", nom: "Une balade", textes: ["Allez, suis-moi !"], max: 70, roles: [] },
  { cle: "pensee", nom: "Une pensée", textes: ["Le lundi devrait être facultatif."], max: 110, roles: [] },
  { cle: "question", nom: "Une question", textes: ["On mange où ce soir ?"], max: 90, roles: [] },
  { cle: "choix", nom: "Deux choix", textes: ["Resto ou canapé ?"], max: 60, roles: [] },
  { cle: "dispute", nom: "Ange et Démon", textes: ["Encore cinq minutes !", "Tu te lèves à 7 h."], max: 50, roles: ["demon", "ange"] },
  { cle: "verdict", nom: "Le verdict", textes: ["Et le dessert ?", "Équilibré. Parfait."], max: 50, roles: ["demon", "ange"] },
] as const satisfies readonly { cle: string; nom: string; textes: readonly string[]; max: number; roles: readonly RoleMini[] }[];
export type IdeeMini = (typeof IDEES_MINI)[number]["cle"];
export const ideeMini = (cle: unknown) => IDEES_MINI.find((i) => i.cle === cle) ?? null;
/** Dans la photo ; ou assis sur son bord (jusqu'au 26 décembre 2026). */
export type PlaceMini = "photo" | "bord";
/** Les photos déjà là, et où il s'y assoit (en 1080 × 1920 : le milieu de sa tête, ses fesses, sa hauteur). */
export const PHOTOS_MINI = [
  { cle: "cafe", nom: "Le café", pose: { x: 767, y: 1190, h: 634 } },
  { cle: "canape", nom: "Le canapé", pose: { x: 497, y: 1210, h: 806 } },
  { cle: "rooftop", nom: "La terrasse", pose: { x: 281, y: 1085, h: 461 } },
  { cle: "parc", nom: "Le pique-nique", pose: { x: 356, y: 1344, h: 614 } },
] as const;

// ─── ses souvenirs ───────────────────────────────────────────────────────────────────────────────────────────────────────

const jourParis = (d: Date) => Math.floor(Date.parse(`${d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })}T00:00:00Z`) / 86_400_000);
/** « Aujourd'hui », « Hier », « Il y a 3 jours », « Il y a un an ». */
export function ilYA(le: string, maintenant = new Date()): string {
  const j = jourParis(maintenant) - jourParis(new Date(le));
  if (j <= 0) return "Aujourd’hui";
  if (j === 1) return "Hier";
  if (j < 7) return `Il y a ${j} jours`;
  if (j < 30) return j < 14 ? "Il y a une semaine" : `Il y a ${Math.floor(j / 7)} semaines`;
  if (j < 365) return j < 60 ? "Il y a un mois" : `Il y a ${Math.floor(j / 30.4)} mois`;
  return j < 730 ? "Il y a un an" : `Il y a ${Math.floor(j / 365)} ans`;
}

// ─── le carnet ───────────────────────────────────────────────────────────────────────────────────────────────────────────

export const ID_MINI = /^[a-z0-9]{12}$/;
export const JETON_MINI = /^[A-Za-z0-9_-]{32}$/;
export const VILLE_MAX = 60;

/** 💳 (MC4) Le trio du départ, TTC, payé une fois en euros. */
export const PRIX_MINI_CENTIMES = 299;
/** 🪙 Tout le reste se prend en crédits (le propriétaire, 28 décembre 2026 ; `docs/univers/album.md` § 22 ter) : un Mini-moi de plus, un mouvement, ou l'offrir ; tous ceux qui manquent. */
export const CREDITS_MINI = 12;
export const CREDITS_TOUS = 40;
/** 🤡 Un Mini-moi pour rire, et les quatre. */
export const CREDITS_RIRE = 8;
export const CREDITS_QUATRE_RIRE = 28;
/** 🌟 Le Super Mini-moi, seul : 10 € (≈ 0,75 $ à fabriquer, une fois). */
export const CREDITS_SUPER = 40;
export const creditsPour = (c: Cible, tous: boolean) => (estRoleSuper(c) ? CREDITS_SUPER : estRoleRire(c) ? (tous ? CREDITS_QUATRE_RIRE : CREDITS_RIRE) : tous ? CREDITS_TOUS : CREDITS_MINI);
/** L'essai gratuit : un seul des quatre, une fois, un jour ; et combien par jour pour toute l'appli (≈ 0,14 $ chacun). */
export const ESSAI_RIRE_MS = 24 * 3_600_000;
export const ESSAIS_RIRE_PAR_JOUR = 30;
/** Raté deux fois : on ne repaie plus. */
export const PRISES_ESSAI_RIRE = 2;
/** 👼😈 2,99 €, c'est lui, son Ange et son Démon d'un coup (24 décembre 2026) ; les trois autres et les mouvements, chacun. */
export const TRIO: readonly RoleMini[] = ["normal", "ange", "demon"];
/** Ce que 2,99 € (ou un code) ouvrent quand il touche ce rôle, parmi ceux qui lui sont fermés. `premier` : il n'a encore rien. */
export const lotDe = (fermes: readonly RoleMini[], role: RoleMini, premier = false): RoleMini[] => (premier || TRIO.includes(role) ? TRIO.filter((r) => fermes.includes(r)) : [role]);
/** « Toi, ton Ange et ton Démon ». */
export function nomLot(roles: readonly RoleMini[]): string {
  if (roles.length === 1) return roleMini(roles[0]).nom;
  if (roles.every(estRoleRire)) return roles.length === RIRE_MINI.length ? "Les quatre pour rire" : roles.map((r) => roleMini(r).nom).join(", ");
  const noms = roles.map((r) => (r === "normal" ? "toi" : roleMini(r).nom.replace(/^Mon /, "ton ")));
  const t = `${noms.slice(0, -1).join(", ")} et ${noms.at(-1)}`;
  return t[0].toUpperCase() + t.slice(1);
}
/** Ce rôle se paie en euros : c'est un des trois du départ. Les autres, en crédits. */
export const enEurosSeulement = (c: Cible) => TRIO.some((r) => r === c);
/** « Tous » ne se propose que s'il y gagne. */
export const tousAuPrix = (fermes: readonly RoleMini[]) => (fermes.some(estRoleRire) ? fermes.length * CREDITS_RIRE > CREDITS_QUATRE_RIRE : ((fermes.some((r) => TRIO.includes(r)) ? 1 : 0) + fermes.filter((r) => !TRIO.includes(r)).length) * CREDITS_MINI > CREDITS_TOUS);

/** Un rôle ouvert : d'où il vient. */
export type RoleOuvert = { le: string; par: "avis" | "ami" | "retour" | "achat" | "essai"; /** 🤡 un essai : après, il s'en va (`lireCarnet`) */ fin?: string };
/** 📖 Un souvenir : une scène vécue. Une scène composée ici garde de quoi « Refaire la même » (son image est déjà complète). */
export type Souvenir = { id: string; le: string; lieu: string; phrase: string; role: RoleMini; scene?: { idee: IdeeMini; place: PlaceMini; textes: string[] }; /** 👯 (MC5) une surprise : avec qui, et laquelle */ avec?: string[]; surprise?: string };
export type Carnet = {
  version: 1;
  id: string;
  cree: string;
  prenom: string;
  /** En chiffres avec l'indicatif, ou vide. */
  tel: string;
  /** La ville donnée à l'inscription : c'est elle, partout, dans « les commerçants de… ». */
  ville: string;
  role: RoleMini;
  roles: Partial<Record<RoleMini, RoleOuvert>>;
  /** « Tu veux bien jouer pour d'autres commerçants de ta ville ? » (à partir de 18 ans) ; `null` : pas encore répondu. */
  figurant: { oui: boolean; le: string } | null;
  /** Les pros chez qui il a laissé un avis, le premier d'abord (`avis` : pour tout effacer). */
  commerces: { site: string; nom: string; avis: string; le: string }[];
  souvenirs: Souvenir[];
  /** 💺 (MC3) les places qu'il a gardées à ses amis : seulement leur jeton, leur état est rangé chez le pro */
  places?: { jeton: string; site: string; le: string }[];
  /** 🎫 (MC3) la place qu'un ami lui a gardée : son Mini-moi l'attend au comptoir (`dort` : il n'a encore jamais joué) */
  billet?: { site: string; commerce: string; place: string; dort: boolean } | null;
  /** 🔨 un rôle en train de se faire (le cadenas n'est pris qu'une fois) */
  enCours?: { role: RoleMini; le: string; /** tous ceux qui se font en ce moment */ roles?: RoleMini[] } | null;
  /** 📍 (MC4) les fois où il est revenu au comptoir et a gagné un cadenas (une par semaine au plus) */
  retours?: { site: string; le: string }[];
  /** 💳 (MC4) ce qu'il a payé ; chaque rôle se fabrique quand il l'ouvre */
  achats?: { commande: string; roles: RoleMini[]; /** 🚶 (MC7) */ mouvement?: MouvementMini; centimes: number; /** 🪙 pris en crédits : combien */ credits?: number; le: string; /** ce qu'il a dit de son âge ; quand la confirmation écrite est partie */ accord?: "majeur" | "parent"; confirme?: string }[];
  /** 🤡 son essai d'un Mini-moi pour rire ; `fin` : il l'a eu ; `prises` : combien de fois on l'a fabriqué */
  essaiRire?: { role: RoleRire; prises: number; fin?: string };
  /** les pages de paiement ouvertes, pas encore vues payées */
  commandes?: { id: string; le: string }[];
  /** 👯 (MC5) ses amis, les Mini-moi qu'il leur prête, et quand il a envoyé ses surprises d'aujourd'hui */
  amis?: { id: string; prenom: string; le: string }[];
  pretes?: RoleMini[];
  /** 🎬 (MC6) ce que des pros lui ont demandé de jouer (leur état est chez eux) */
  demandes?: { id: string; site: string; semaine: string; le: string }[];
  surprises?: string[];
  /** 🚶 (MC7) ses mouvements ouverts, et combien de fois on a lancé une fabrication */
  mouvements?: Partial<Record<MouvementMini, RoleOuvert & { role: RoleMini; pret: boolean }>>;
  tournages?: number;
  /** 🐣 combien de fois on a fabriqué son tout premier (acheté sans avis) */
  naissances?: number;
  /** 📒 (AL1) il essaie l'album avant tout le monde (`/m/<jeton>?album=1`) */
  essaiAlbum?: boolean;
  /** 😆 il essaie les réactions avant tout le monde (`/m/<jeton>?gestes=1`) */
  essaiGestes?: boolean;
  /** 🌙 il essaie « 3 minutes avec quelqu'un » avant tout le monde (`/m/<jeton>?minutes=1`) */
  essaiTrois?: boolean;
  /** 🚫 « Plus de gestes ici » : les amis dont il ne veut plus en voir (eux n'en savent rien) */
  sansGestes?: string[];
  /** 🫁 ses Mini-moi filmés, pour vivre dans « Moi » */
  vivants?: Partial<Record<RoleMini, VieMini>>;
  /** 🔑 (AL2) son e-mail, prouvé par un code : il retrouve son petit ClikMe avec */
  email?: string;
  /** 🥇 (`mini-premiers-serveur.ts`) sa place dans les 50 premiers, et le code de celle qu'il donne à un ami */
  premier?: { place: number; ami: string };
  /** 🎂 (« 2010-04 ») dit une fois, pour recevoir des réponses ici ; jamais montré */
  naissance?: string;
};

// ─── ses amis (MC5) ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** Deux amis au plus dans une scène. */
export const AMIS_PAR_SCENE = 2;
export const MOT_MAX = 240;
/** 🎬 (MC6) Ce qu'un figurant dit dans l'épisode d'un pro. */
export const MOT_FIGURANT_MAX = 90;
export type FigurantTrouve = { id: string; prenom: string; role: RoleMini; image: string; client: boolean };
export type DemandeFigurant = { id: string; commerce: string; phrase: string; etat: "attente" | "oui" | "non"; le: string; photo: string; image: string; episode: string };
export type AmiPublic = {
  id: string;
  prenom: string;
  /** ceux qu'il prête ; ceux qu'il a, et qu'on peut lui demander */
  prets: { cle: RoleMini; image: string }[];
  /** celui qu'il me montre (`mini-amis-serveur.ts`) */
  montre: Montre | null;
  fermes: RoleMini[];
  dernier: { quoi: MessagePublic["quoi"]; texte: string; role: RoleMini | null; moi: boolean; le: string } | null;
  nouveaux: number;
  /** la surprise qui m'attend ; la mienne qu'il vient de voir */
  surprise: string | null;
  vue: string | null;
};
export type SurprisePublique = { jeton: string; /** qui me la fait (vide : c'est la mienne) */ de: string; ami: string; pour: { prenom: string; vue: boolean }[]; le: string; visible: boolean; image: string; texte: string };
export type MessagePublic = { id: string; moi: boolean; le: string } & ({ quoi: "mot"; texte: string } | { quoi: "scene"; image: string } | { quoi: "surprise"; surprise: SurprisePublique | null } | { quoi: "demande"; role: RoleMini } | { quoi: "ami"; /** 🌙 rencontrés à 21 h */ trois?: true } | { quoi: "piece"; piece: PiecePublique } | ({ quoi: "geste" } & GestePublic) | /** 😄 un Mini-moi inventé (`mini-crees.ts`) ; `null` : effacé, ou pas pour son âge (`ferme`) */ { quoi: "emoticone"; nom: string; /** ✋ le message qu'il attrape */ sur?: string; emoticone: EmoticonePublique | null; ferme?: DroitFichiers; neuf: boolean } | { quoi: "ciel"; change: Change; fond: Monde["fond"]; role?: RoleMini } | { quoi: "film"; film: FilmPublic } | { quoi: "partage"; film: string; mot: MotDuPartage; /** à lui de répondre */ attend: boolean } | /** 🌷 */ ({ quoi: "attention" } & AttentionPublique) | { quoi: "reponse"; attention: CleAttention; oui: boolean; mot: string } | /** 🎙️ */ ({ quoi: "live" } & LivePublic));
/** 🎭 Le Mini-moi qu'un ami montre dans une conversation. */
export type Montre = { role: RoleMini; image: string };
export type FilPublic = { ami: string; prenom: string; /** le sien, comme il a choisi de se montrer ici */ lui: Montre | null; /** celui sous lequel il me voit */ mien: RoleMini | null; messages: MessagePublic[]; fichiers: DroitFichiers; /** 🎙️ se parler, pour de vrai */ live: DroitLive; /** 🍅 */ coups: DroitCoups; /** il n'en veut plus avec cet ami */ sansGestes: boolean; /** 🗣️ de quoi jouer le dernier mot (§ 35) */ duMot: JeuDuMot | null; /** 🌤️ leur monde à deux ; `ciel` : il peut le changer */ monde: MondePublic | null; ciel: boolean; /** 🎬 le dernier film (ou celui qui se tourne : seul celui qui l'a demandé le sait) ; `studio` : ce qu'il peut demander */ film: FilmPublic | null; studio: StudioPublic; /** 🎭 personne n'a changé leur ciel depuis un jour : leur petite scène à eux (`mini-jour.ts`) */ jour: SceneDuJour | null; /** 🌷 on connaît sa ville : une attention peut attendre la pluie */ pluie: boolean };

export const rolesFermes = (c: Pick<Carnet, "roles" | "achats">): RoleMini[] => ROLES_MINI.map((r) => r.cle).filter((r) => !c.roles[r] && !droitsDe(c).includes(r));
/** 🤡 Ceux pour rire qu'il peut acheter (l'essai en cours compte : il n'est pas encore à lui). */
export const rireFermes = (c: Pick<Carnet, "roles" | "achats">): RoleRire[] => RIRE_MINI.map((r) => r.cle).filter((r) => (!c.roles[r] || c.roles[r]?.par === "essai") && !droitsDe(c).includes(r));
export const superFermes = (c: Pick<Carnet, "roles" | "achats">): RoleSuper[] => SUPER_MINI.map((r) => r.cle).filter((r) => !c.roles[r] && !droitsDe(c).includes(r));
/** Ceux qui se vendent avec ce rôle, et qu'il n'a pas. */
export const fermesAvec = (c: Pick<Carnet, "roles" | "achats">, role: unknown): RoleMini[] => (estRoleSuper(role) ? superFermes(c) : estRoleRire(role) ? rireFermes(c) : rolesFermes(c));
export const peutEssayerRire = (c: Pick<Carnet, "essaiRire" | "roles">) => Boolean(Object.keys(c.roles).length) && !c.essaiRire?.fin && (c.essaiRire?.prises ?? 0) < PRISES_ESSAI_RIRE;
/** 🎁 Les codes gratuits : sans 0, O, 1, I, L, on les recopie d'un message ou d'un papier. */
export const LETTRES_CODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
/** Le code dans ce qu'il a tapé ou collé : le code seul, comme il veut, ou tout le message qu'il a reçu. `""` : pas de code entier. */
export function codeDansTexte(v: unknown): string {
  const t = String(v ?? "").slice(0, 600).toUpperCase();
  const l = `[${LETTRES_CODE}]{4}`;
  const seul = t.replace(/[^A-Z0-9]/g, "");
  if (new RegExp(`^${l}${l}$`).test(seul)) return seul;
  return (t.match(new RegExp(`(?<![A-Z0-9])${l}-${l}(?![A-Z0-9])`))?.[0] ?? "").replace("-", "");
}
/** 🎁 Un code gratuit, tel qu'on le lit : « ABCD-EFGH ». */
export const codeLisible = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;
/** 💳 Payés (ou offerts par un code), pas encore ouverts. */
export const droitsDe = (c: Pick<Carnet, "roles" | "achats">): RoleMini[] => [...new Set((c.achats ?? []).flatMap((a) => a.roles))].filter((r) => !c.roles[r]);
/** 🔨 Une fabrication ne dure jamais plus : au-delà, elle a été coupée, et il peut recommencer. */
const FABRIQUE_MAX = 4 * 60_000;
export const fabriqueEnCours = (c: Pick<Carnet, "enCours">) => Boolean(c.enCours && Date.now() - Date.parse(c.enCours.le) < FABRIQUE_MAX);
/** 🚶 (MC7) Les mouvements payés, pas encore ouverts ; et ceux qu'il peut encore ouvrir. */
export const droitsMouvement = (c: Pick<Carnet, "mouvements" | "achats">): MouvementMini[] => [...new Set((c.achats ?? []).flatMap((a) => (a.mouvement ? [a.mouvement] : [])))].filter((m) => !c.mouvements?.[m]);
export const mouvementsFermes = (c: Pick<Carnet, "mouvements" | "achats">): MouvementMini[] => MOUVEMENTS_MINI.map((m) => m.cle).filter((m) => !c.mouvements?.[m] && !droitsMouvement(c).includes(m));
/** 📍 Quand revenir chez ce pro ouvrira un cadenas : un autre jour que sa première fois, et une semaine après le dernier. `null` : dès maintenant. */
export function prochainRetour(c: Carnet, site: string, maintenant = new Date()): string | null {
  const premier = c.commerces.find((x) => x.site === site)?.le;
  const dernier = c.retours?.at(-1)?.le;
  const jour = Math.max(premier ? jourParis(new Date(premier)) + 1 : 0, dernier ? jourParis(new Date(dernier)) + 7 : 0);
  return jourParis(maintenant) >= jour ? null : new Date(jour * 86_400_000).toISOString();
}

/** 💺 Une place gardée, vue par celui qui invite. */
export type EtatPlace = "libre" | "envoyee" | "reservee" | "venue";
export const PLACES_A_LA_FOIS = 3;

export const villeValide = (v: unknown) =>
  court(v, VILLE_MAX)
    .replace(/[^\p{L}\p{M}' ’.-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
export const prenomMini = prenomAvis;

/** « chez Kilian » (« Chez Kilian »), « chez Le Fournil ». */
export const chezQui = (commerce: string) => `chez ${commerce.replace(/^chez\s+/i, "")}`;
/** « d'Aurélia », « de Kilian ». */
export const deQui = (nom: string) => (/^[aeiouyhâàäéèêëîïôöûüœ]/i.test(nom) ? `d’${nom}` : `de ${nom}`);

/** Ce que voit son téléphone (jamais les numéros des commerces ni l'avis : ils restent au serveur). */
/** 🔳 Quelqu'un a scanné son QR code et attend son oui ; `majeur` : dit seulement à qui n'a pas dit avoir 18 ans. */
export type VeutEtreAmi = { id: string; prenom: string; image: string; majeur: boolean };
/** Celui dont on vient de scanner le code ; `qui` : le même d'un code à l'autre, sans dire qui ; `bon` : il sert encore. */
export type QrPublic = { qui: string; prenom: string; role: RoleMini; image: string; bon: boolean };
/** Où en est sa demande (`age` : sa date de naissance d'abord ; `adulte` : l'autre a 18 ans ou plus, il confirme ; `moi` : son propre code). */
export type EtatQr = "amis" | "demande" | "age" | "jeune" | "adulte" | "moi";

export type CarnetPublic = {
  /** 🌙 la place de 21 h, sur le muret (`null` : pas pour lui) */
  trois: TroisPublic | null;
  prenom: string;
  ville: string;
  role: RoleMini;
  roles: { cle: RoleMini; image: string; ratio: number }[];
  figurant: boolean | null;
  commerce: string;
  /** la photo du pro, derrière la place qu'il offre */
  photo: string;
  ne: string;
  souvenirs: (Souvenir & { photo?: string })[];
  /** 🥇 le code de la place qu'il peut donner à un ami ; vide : aucune, ou elle a servi */
  placeAmi: string;
  /** 🔑 les cadenas qu'il peut ouvrir tout de suite */
  cles: number;
  /** d'où vient la prochaine : un ami venu, ou lui qui est revenu */
  cleDe: "ami" | "retour";
  /** 💳 payés, pas encore ouverts */
  droits: RoleMini[];
  /** 🔨 ceux qui enfilent leur costume en ce moment */
  seFabriquent: RoleMini[];
  mouvements: MouvementPublic[];
  droitsMouvement: MouvementMini[];
  /** 📒 (AL1) son album ; `null` : l'onglet Moi d'avant */
  album: AlbumPublic | null;
  /** 💌 les réponses de ses amis sans compte (`mini-lettres.ts`) */
  lettres: LettresPubliques;
  /** 🫁 ceux qui vivent ; `aFilmer` : celui qui joue se filme quand « Moi » s'ouvre ; `seFilme` : c'est en cours */
  vies: ViePublique[];
  aFilmer: boolean;
  /** 🧪 (l'essai) le bouton « Donne-lui vie » */
  filmable: boolean;
  seFilme: boolean;
  /** 😆 ses gestes filmés ; `null` : pas de réactions pour lui */
  gestes: MesGestes;
  /** 🎨 l'onglet « Mini-moi » est ouvert pour lui (`mini-crees.ts`) */
  minis: boolean;
  /** 🤡 `essai` : celui qu'il a essayé, jusqu'à quand, et son image (elle reste après, pour le garder) ; `tourne` : son numéro se filme */
  rire: { peut: boolean; essai: { role: RoleRire; fin: string; image: string } | null; tourne: boolean };
  /** 🌟 son Super Mini-moi : ce qu'il sait déjà faire, et s'il s'entraîne encore ; `null` : il ne l'a pas */
  pouvoirs: PouvoirsPublics | null;
  /** 🔑 (AL2) son compte : lui seul le voit */
  compte: { email: string; tel: string };
  amis: AmiPublic[];
  /** 🔳 ceux qui ont scanné son QR code (`mini-qr-serveur.ts`) */
  veulent: VeutEtreAmi[];
  pretes: RoleMini[];
  demandes: DemandeFigurant[];
  /** le paiement est branché */
  vente: boolean;
  /** 📍 le dernier pro où il est passé, et quand y revenir ouvrira un cadenas (`null` : dès maintenant) */
  revenir: { commerce: string; chemin: string; quand: string | null } | null;
  places: { jeton: string; etat: EtatPlace; prenom: string; commerce: string }[];
  billet: { commerce: string; dort: boolean; chemin: string; photo: string; ami: string } | null;
};
/** 💺 Ce que voit l'ami qui ouvre son lien : la scène du pro, et la place vide. */
export type PlacePublique = { commerce: string; ami: string; image: string; photo: string; etat: EtatPlace; offre: boolean };
