/**
 * 🎞️ LE FIL DES VIDÉOS DU JOUR (`docs/univers/fil-videos.md`), lot FV1 : les vidéos. Maquette validée par le propriétaire
 * le 28 novembre 2026 : https://claude.ai/artifact/Pv2122zaPma4XMHEM6uprL.
 *
 * Le propriétaire : « on scroll juste les vidéos du jour dans le désordre, et sans que ce soit par thème, avec peut-être
 * un filtre en haut ». Ses cinq choix :
 * - ce fil remplace les salons par thème ; la séance entre proches et Mes groupes restent ;
 * - sans le son au départ ;
 * - la vidéo en pleine largeur par défaut ;
 * - l'ordre : ce que ses proches ont aimé, puis ses passions, puis le plus regardé du jour, mélangés ;
 * - les vidéos en hauteur prennent tout l'écran.
 *
 * Chaque vidéo est son propre salon. Les réactions et les mots de ceux qui l'ont vue passent à leur seconde ; on réagit et
 * on dit un mot sur place. La présence en direct, la salle qui se déplie, « 🔴 12 en direct » viendront au lot FV2.
 *
 * FICHIER PARTAGÉ (l'écran et le serveur).
 */
import type { RushDUnCote } from "./reactions-video";
import type { DebatTermine } from "./episode-duel";
import type { VideoFigurine } from "./videos-figurines";
import type { DuelDuMoment, DuelVu } from "./duel-eclair";
import type { Frise } from "./frise";
import type { PancarteVue } from "./pancarte";
import type { CommentaireVu } from "./commentaires";
import type { CampsVus } from "./camps";
import { THEMES_DECOUVRIR, themeDe, type IdTheme } from "./decouvrir";
import type { JeuVu } from "./jeux-salon";
import { GESTES_SALON, REACTIONS_SALON, type CleGeste, type CleReaction } from "./salons-ouverts";
import type { QuoiDeNeufFil, SeanceFil, SilhouetteFil } from "./fil-decouvrir";
import type { PropositionGroupe } from "./groupes";
import type { FigurineVivante } from "./expressions-figurine";

/** Une vidéo du jour, telle que la sélection de la nuit la donne. */
export type VideoDuFil = {
  id: string;
  titre: string;
  chaine: string;
  /** en secondes */
  duree: number;
  /** ses vues sur YouTube, si on les a */
  vues?: number;
  publiee?: string;
  /** la vidéo est en hauteur (un Short) : elle prend tout l'écran */
  hauteur?: true;
  /** 🎭 (lot F2b) une conversation de vidéos de figurines (l'onglet Figurines) : pas YouTube, ses propres vidéos */
  figurine?: VideoFigurine;
  /** (le serveur : c'est la salle d'une conversation de figurines) */
  salleFigurine?: true;
};

/** Pourquoi elle est là : « Léa a réagi », « Pour toi : ⚽ Foot », « Tendance aujourd'hui ». */
export type RaisonCarte = { sorte: "proches"; prenoms: string[] } | { sorte: "passion" } | { sorte: "tendance" } | { sorte: "chaine"; nom: string };

export type CarteVideo = VideoDuFil & { theme: IdTheme; raison: RaisonCarte };

/** 😇😈 (lot QS4) un rush de mon ange ou de mon démon, sur fond vert (à détourer) */
export type RushAngeDemon = { video: string; vert: true; /** (😇😈 tourné rapetissé pour les ailes : `MARGE_AILES`) */ marge?: number };
/** 😇😈 (lot QS4) mon ange et mon démon, assis : calme (sur le rebord), bouche ouverte (pour la question) — s'ils sont faits */
export type MonAngeDemon = Record<"ange" | "demon", { calme: RushAngeDemon; bouche?: RushAngeDemon }>;

export type FilVideos = {
  /** le jour de la sélection (Paris) */
  jour: string;
  /** ses thèmes, pour le filtre (ses passions d'abord) */
  themes: IdTheme[];
  cartes: CarteVideo[];
  /** sa figurine (assise, détourée) : elle prend la scène quand il réagit */
  moi: { figurine: string | null; angeDemon?: MonAngeDemon };
  /** 👀 (S4, 2 décembre 2026) un visiteur sans figurine : il regarde, il ne réagit pas encore (« ✨ Crée ta figurine ») */
  visiteur?: true;
};

/** Quelqu'un qui l'a vue avant moi : sa figurine, ses réactions à leur seconde. */
export type QuelquunAvant = {
  cle: string;
  prenom: string;
  figurine: string | null;
  proche: boolean;
  /** quand il l'a vue (ms) */
  vu: number;
  reactions: { t: number; cle: CleReaction; /** 😇😈 (lot AD4) faite par son ange ou son démon */ cote?: "ange" | "demon" }[];
  /** 😇😈 (lot AD4) leurs rushes, si une de ses réactions vient d'eux */
  angeDemon?: Partial<Record<"ange" | "demon", RushDUnCote>>;
};

/** Un mot écrit sous la vidéo, à sa seconde. */
export type MotALaSeconde = { id: string; q: string; prenom: string; texte: string; t: number; le: number; moi: boolean; proche: boolean; figurine: string | null; /** 😇😈 (lot AD4b) dit par son ange ou son démon */ cote?: "ange" | "demon"; rush?: RushDUnCote };

/** Ce qui vit sur une vidéo (chargé quand elle approche de l'écran). */
export type DetailsVideo = {
  id: string;
  avant: QuelquunAvant[];
  mots: MotALaSeconde[];
  /** combien ont réagi (moi compris, si j'ai réagi) */
  reagi: number;
  /** combien de mots écrits sous elle (sa discussion, 🌍) */
  coms: number;
  /** mes réactions déjà laissées (une autre fois) */
  miennes: { t: number; cle: CleReaction }[];
  /** ⚡ (phase 1, P2) la frise des moments : absente sans assez de vraies réactions */
  frise?: Frise;
  /** 🪧 (phase 1, P3) les pancartes plantées à leur seconde (la mienne comprise) */
  pancartes?: PancarteVue[];
  /** 📺 (lot R9) les moments commentés : à leur seconde, la vidéo s'arrête et leur figurine surgit (le mien compris) */
  commentaires?: CommentaireVu[];
  /** ⚖️ (phase 1, P4) les camps de son thème (s'il en a), en têtes ; le mien */
  camps?: CampsVus;
  /** ⚔️ (phase 2, D1-D2) les duels éclair sur cette vidéo */
  duels?: DuelVu[];
  /** la maison des 15-17 ans (🛋️ les habitués y parlent plus doucement) */
  jeunes?: true;
};

// ─── 🛋️ LA SALLE DE LA VIDÉO, EN DIRECT (lot FV2) ───
/**
 * La règle du propriétaire (28 novembre 2026) :
 * - on entre dans la salle en la dépliant, en réagissant ou en disant un mot ;
 * - replier ne fait pas sortir ; glisser à une autre vidéo fait sortir après quelques secondes, l'appli en arrière-plan
 *   aussi ;
 * - ceux qui regardent sans entrer sont comptés, sans nom ni figurine ;
 * - une seule salle à la fois : celle de la vidéo qui joue sur son écran.
 */
export const FIL_PRESENCE = {
  /** « je regarde » : redit toutes les 12 s tant que la vidéo joue sur l'écran */
  battementMs: 12_000,
  /** ce qui est dit dans la salle : relu toutes les 4 s */
  poulsMs: 4_000,
  /** … en reprenant les cinq dernières secondes déjà lues : une réaction porte l'heure où sa demande est arrivée, et s'écrit
   * un peu après ; une lecture entre les deux la manquait (elle n'arrivait qu'au battement suivant, jusqu'à 12 s plus tard) */
  repriseMs: 5_000,
  /** sans nouvelle depuis 35 s : parti */
  fraisMs: 35_000,
  /** glissé à une autre vidéo : on sort après 4 s (un retour rapide ne fait pas clignoter) */
  sortieMs: 4_000,
  /** ce qui s'est passé dans la salle (réactions, mots) : gardé 2 min pour ceux qui sont là */
  evenementsMs: 120_000,
  /** les places de la salle dépliée : le canapé de cinq (🛋️ Découvrir simplifié, lot D2b, 14 décembre 2026 ; sept avant) */
  fauteuils: 5,
} as const;

/** Quelqu'un dans la salle, là maintenant (jamais un compte). */
export type PresentFil = { cle: string; prenom: string; figurine: string | null; proche: boolean };
/** Ce qui vient de se passer dans la salle : une réaction, un mot, une pancarte, ou (🪪 lot FV7) un geste vers quelqu'un. */
export type EvenementFil = { id: string; cle: string; prenom: string; figurine: string | null; proche: boolean; le: number } & (
  | { sorte: "reaction"; reaction: CleReaction; /** (🛋️ lot L1) la seconde de la vidéo où il a réagi */ t?: number; /** 😇😈 (lot AD4) son ange ou son démon, et son rush */ cote?: "ange" | "demon"; rush?: RushDUnCote }
  | { sorte: "mot"; texte: string; /** (🗂️ la partie 1 du 1er décembre) la seconde de la vidéo où il l'a dit */ t?: number; /** 😇😈 (lot AD4b) */ cote?: "ange" | "demon"; rush?: RushDUnCote }
  /** 🗂️ (la partie 1 du 1er décembre) une pancarte plantée à sa seconde, par quelqu'un de la salle */
  | { sorte: "pancarte"; texte: string; t: number }
  | { sorte: "geste"; geste: CleGeste; a: string; aPrenom: string; /** le geste est pour moi */ aMoi?: true }
  /** ⚔️ (lot L2) un duel en direct dans la salle : le défi, l'acceptation, un tour, une traversée ou un ❤️ (on relit le duel) */
  | { sorte: "duel"; duel: string; quoi: string }
);

/**
 * 🪪 (lot FV7, le propriétaire, 29 novembre 2026 : « quand je clique sur une figurine, je ne vois pas toutes les options :
 * voir sa maison, ses passions… ») LA FICHE D'UNE FIGURINE DE LA SALLE, comme dans les salons ouverts : celle d'un présent
 * (là maintenant) ou de quelqu'un qui a vu la vidéo plus tôt (sept jours, ses réactions à leur seconde). Prénom et
 * figurine seulement ; ses passions ; sa maison si elle est ouverte à tous ; son bonjour s'il l'a enregistré ; « c'est
 * ton proche » pour moi seul (et la clé de notre conversation). Les gestes : vers ceux qui sont là maintenant.
 */
export type FicheFil = {
  cle: string;
  prenom: string;
  figurine: string | null;
  /** là maintenant (sinon : il l'a vue plus tôt, `vu`) */
  la: boolean;
  vu?: number;
  passions?: string[];
  maison?: string;
  bonjour?: string;
  proche?: true;
  /** la clé de notre conversation (proches seulement) : « 💬 Lui écrire » */
  ecrire?: string;
};
/** Les gestes de la fiche : ceux des salons ouverts (👋 Coucou, 👏 Bravo, 😂 Rire). */
export const GESTES_FIL = GESTES_SALON;
export const gesteDuFil = (x: unknown) => GESTES_FIL.find((g) => g.cle === x);
/** Les gestes : douze par minute au plus, comme les réactions. */
export const GESTES_PAR_MINUTE = 12;
/** La salle d'une vidéo, là maintenant (soi exclu des comptes et des noms). */
export type SalleVue = {
  id: string;
  /** 📡 (lot S5) le canal du direct : un « ping » dessus, et l'on relit tout de suite */
  canal?: string;
  /** dans la salle : nommés, avec leur figurine */
  dedans: PresentFil[];
  /** ceux qui la regardent sans être entrés : comptés seulement */
  regardent: number;
  /** suis-je dans la salle ? */
  moi: boolean;
  /** 🎮 (lot FV9) ma clé dans la salle (celle des votes d'un jeu) */
  cle?: string;
  /** ce qui s'est passé depuis `depuis` */
  evenements: EvenementFil[];
  /** l'heure du serveur, à repasser en `depuis` */
  maintenant: number;
  /** 🎮 (lot FV9) le jeu en cours dans la salle (les jeux des salons : 🙋 « Qui est d'accord ? », 🎯 « Je te mets au défi ») */
  jeu?: JeuVu | null;
  /** ⚔️ (lot L2) un duel en direct dans la salle (sa dernière annonce, ces deux dernières minutes) : son identifiant */
  duelDirect?: string;
};

/** « 🔴 12 en direct » : tous ceux qui la regardent en ce moment (soi exclu). */
export const enDirect = (s: Pick<SalleVue, "dedans" | "regardent"> | null | undefined) => (s ? s.dedans.length + s.regardent : 0);

/**
 * La rangée, quand quelqu'un la regarde en ce moment :
 * « Léa, Hugo et Karim sont dans la salle · 9 autres regardent, sans entrer » ; « 4 la regardent en ce moment, personne
 * dans la salle » ; « Toi, dans la salle ». `null` : personne en ce moment (la rangée dit qui a réagi avant).
 */
export function phraseDeLaSalle(prenoms: string[], regardent: number, avecToi: boolean): string | null {
  const noms = [...(avecToi ? ["Toi"] : []), ...prenoms];
  const sansEntrer = regardent > 0 ? `${regardent} autre${regardent > 1 ? "s" : ""} ${regardent > 1 ? "regardent" : "regarde"}, sans entrer` : "";
  if (!noms.length) return regardent > 0 ? `${regardent} la ${regardent > 1 ? "regardent" : "regarde"} en ce moment, personne dans la salle` : null;
  const qui = noms.length === 1 ? noms[0] : `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`;
  const dedans = noms.length === 1 && avecToi ? "Toi, dans la salle" : `${qui} ${noms.length > 1 ? "sont" : "est"} dans la salle`;
  return sansEntrer ? `${dedans} · ${sansEntrer}` : dedans;
}

// ─── 📊 LA MESURE, SANS NOM (lot FV3) ───
/**
 * Ce qu'on compte, jour par jour (heure de Paris), sans jamais garder qui :
 * - une **vue** : une vidéo regardée au moins 12 s d'affilée (le deuxième « je regarde »), ou sur laquelle on a fait
 *   quelque chose ; une fois par personne, par vidéo et par jour ;
 * - **déplié**, **réagi**, **écrit** : une fois par personne, par vidéo et par jour ;
 * - les **personnes** : celles qui ont vu au moins une vidéo dans la journée, et parmi elles, celles qui ont déplié,
 *   réagi ou écrit au moins une fois. La part de celles qui réagissent est le chiffre à suivre (le propriétaire, le 28
 *   novembre 2026 : « la plupart des gens ne déplieront pas » était une intuition, pas une mesure).
 */
export const CLES_MESURE_FIL = ["filVues", "filDeplies", "filReactions", "filEcrits", "filPersonnes", "filPersonnesDeplie", "filPersonnesReagi", "filPersonnesEcrit"] as const;
export type CleMesureFil = (typeof CLES_MESURE_FIL)[number];
export type MesureFil = Record<CleMesureFil, number>;
export const MESURE_FIL_VIDE: MesureFil = Object.fromEntries(CLES_MESURE_FIL.map((k) => [k, 0])) as MesureFil;
/** Ce qui se compte, pour une personne et une vidéo. */
export type GesteMesure = "vue" | "deplie" | "reaction" | "ecrit";
/** (le compteur des vidéos, et celui des personnes, pour chaque geste) */
export const COMPTEURS_DU_GESTE: Record<GesteMesure, { videos: CleMesureFil; personnes: CleMesureFil }> = {
  vue: { videos: "filVues", personnes: "filPersonnes" },
  deplie: { videos: "filDeplies", personnes: "filPersonnesDeplie" },
  reaction: { videos: "filReactions", personnes: "filPersonnesReagi" },
  ecrit: { videos: "filEcrits", personnes: "filPersonnesEcrit" },
};

/** Les parts, en pour cent (arrondies) ; `null` quand il n'y a encore rien à diviser. */
export function partsDeLaMesure(m: MesureFil): { deplie: number | null; reagi: number | null; ecrit: number | null; personnesReagi: number | null } {
  const part = (a: number, b: number) => (b > 0 ? Math.round((100 * a) / b) : null);
  return { deplie: part(m.filDeplies, m.filVues), reagi: part(m.filReactions, m.filVues), ecrit: part(m.filEcrits, m.filVues), personnesReagi: part(m.filPersonnesReagi, m.filPersonnes) };
}

/** Les réactions du fil : celles des salons (la même mémoire, « ceux qui l'ont vue avant moi »). */
export const REACTIONS_FIL = REACTIONS_SALON;
export const reactionDuFil = (x: unknown) => REACTIONS_FIL.find((r) => r.cle === x);

/**
 * 🛋️ (Découvrir simplifié, lot D2a, 14 décembre 2026 ; le propriétaire : « il faut une limite […] certains vont l'appuyer
 * sur leur figurine 20 fois par vidéo ») cinq réactions par vidéo et par jour, dix secondes au moins entre deux. Gardé sur
 * le téléphone : la route garde son frein contre les rafales (`FIL_VIDEOS.reactionsParMinute`).
 */
export const LIMITE_REACTIONS = { parVideo: 5, ecartMs: 10_000 } as const;

/** Où j'en suis sur cette vidéo (`miennes` : les instants de mes réactions d'aujourd'hui) : combien il en reste, combien attendre. Pur. */
export function etatDesReactions(miennes: readonly number[], maintenant: number): { faites: number; reste: number; attendreMs: number } {
  const faites = miennes.length;
  const reste = Math.max(0, LIMITE_REACTIONS.parVideo - faites);
  const derniere = faites ? Math.max(...miennes) : -Infinity;
  const attendreMs = reste > 0 ? Math.max(0, Math.ceil(derniere + LIMITE_REACTIONS.ecartMs - maintenant)) : 0;
  return { faites, reste, attendreMs };
}

/** Les points de ce qu'il me reste : « ●●○○○ ». */
export const pointsDesReactions = (faites: number): string => "●".repeat(Math.min(faites, LIMITE_REACTIONS.parVideo)) + "○".repeat(Math.max(0, LIMITE_REACTIONS.parVideo - faites));

/**
 * ⚔️ (Découvrir simplifié, lot D3a : « les duels passent totalement inaperçus ») le duel de cette vidéo qu'on montre dans
 * le bandeau, sur la carte du fil : d'abord celui qui se joue en direct, puis celui qui m'attend, puis un duel à deux qui
 * se joue, puis un duel fini, enfin un défi lancé que personne n'a encore relevé. Jamais un duel éteint. Pur.
 */
export function duelALaUne(duels: readonly DuelVu[] | undefined): DuelVu | null {
  const l = (duels ?? []).filter((x) => x.etat !== "eteint");
  const rang = (x: DuelVu) => (x.direct && x.direct.etape !== "verdict" ? 0 : x.aMoi ? 1 : x.b && x.etat !== "fini" ? 2 : x.etat === "fini" ? 3 : 4);
  return [...l].sort((x, y) => rang(x) - rang(y))[0] ?? null;
}

/** ⚔️ (lot D3a) ceux du canapé qui sont dans un duel qui se joue (pas fini, pas éteint) : leur place le dit. Pur. */
export function enDuel(duels: readonly DuelVu[] | undefined): Set<string> {
  const qs = new Set<string>();
  for (const x of duels ?? []) {
    if (x.etat === "eteint" || (x.etat === "fini" && !(x.direct && x.direct.etape !== "verdict"))) continue;
    if (x.a.moi) qs.add("toi");
    else qs.add(x.a.q);
    if (x.b) qs.add(x.b.moi ? "toi" : x.b.q);
  }
  return qs;
}

/** ⚔️😇😈 (lot AD5) les mêmes places, avec le côté qui joue pour chacun (l'ange, le démon, ou lui-même : `null`). Pur. */
export function enDuelAvecCote(duels: readonly DuelVu[] | undefined): Map<string, "ange" | "demon" | null> {
  const qs = new Map<string, "ange" | "demon" | null>();
  const tous = enDuel(duels);
  for (const x of duels ?? []) {
    for (const j of [x.a, x.b]) {
      if (!j) continue;
      const q = j.moi ? "toi" : j.q;
      if (tous.has(q) && !qs.get(q)) qs.set(q, j.cote ?? null);
    }
  }
  return qs;
}

/** ⚔️ (lot D3b) les duels posés sur la frise, à la seconde disputée : un par seconde, trois au plus, jamais un éteint. Pur. */
export function duelsSurLaFrise(duels: readonly DuelVu[] | undefined): { id: string; t: number }[] {
  const vus = new Set<number>();
  const l: { id: string; t: number }[] = [];
  for (const x of duels ?? []) {
    if (x.etat === "eteint" || typeof x.t !== "number" || !Number.isFinite(x.t)) continue;
    const s = Math.round(x.t);
    if (vus.has(s)) continue;
    vus.add(s);
    l.push({ id: x.id, t: x.t });
    if (l.length >= 3) break;
  }
  return l;
}

/** ⚔️ (lot D3b) ceux du canapé qui ont choisi l'autre camp que le mien (rien tant que je n'ai pas choisi). Pur. */
export function pensentLeContraire(camps: CampsVus | undefined): Set<string> {
  if (!camps?.mien) return new Set();
  return new Set(camps.cotes[camps.mien === 1 ? 1 : 0].qui.filter((z) => !z.moi).map((z) => z.q));
}

export const FIL_VIDEOS = {
  /** le motif du mélange : un de ce que ses proches ont aimé, deux de ses passions, un du plus regardé */
  motif: ["proches", "passion", "passion", "tendance"] as const,
  /** les réactions : douze par minute au plus, une toutes les 0,7 s */
  reactionsParMinute: 12,
  ecartReactionMs: 700,
  /** les proches lus pour savoir ce qu'ils ont aimé aujourd'hui */
  prochesLus: 40,
  /** ceux qui l'ont vue avant moi, montrés (la rangée) */
  places: 8,
  /** les mots montrés sur la vidéo, à leur seconde */
  motsMontres: 30,
  /** 🏅 (lot T4 de `choisir-ses-themes.md`) les vidéos de ses chaînes (son équipe, ses idoles), en plus des 40 du jour :
   *  la première en 3ᵉ position, puis une toutes les 7 cartes, 3 au plus */
  chaines: { premiere: 2, ecart: 7, max: 3 },
} as const;

/**
 * L'ordre du fil (pur, essayé par `scripts/verifier-fil-videos.mjs`). Trois réserves :
 * - ce que ses proches ont aimé aujourd'hui (le plus de proches d'abord) ;
 * - ses passions (chaque thème par vues décroissantes, les thèmes à tour de rôle) ;
 * - le reste, le plus regardé d'abord.
 * Elles sont mélangées selon `FIL_VIDEOS.motif`, et jamais deux vidéos du même thème de suite quand on peut l'éviter.
 * Une vidéo n'y est qu'une fois.
 */
export function ordreDesVideos(o: { parTheme: Partial<Record<IdTheme, VideoDuFil[]>>; passions: IdTheme[]; aimees: Record<string, string[]> }): CarteVideo[] {
  const vues = (v: VideoDuFil) => (typeof v.vues === "number" ? v.vues : -1);
  const toutes: (VideoDuFil & { theme: IdTheme })[] = [];
  const deja = new Set<string>();
  // (les thèmes dans l'ordre du catalogue ; une vidéo dans deux thèmes reste dans le premier)
  for (const t of THEMES_DECOUVRIR) {
    for (const v of o.parTheme[t.id] ?? []) {
      if (!v?.id || deja.has(v.id)) continue;
      deja.add(v.id);
      toutes.push({ ...v, theme: t.id });
    }
  }
  const passions = o.passions.filter((p) => themeDe(p));
  const reserveProches = toutes
    .filter((v) => (o.aimees[v.id]?.length ?? 0) > 0)
    .sort((a, b) => o.aimees[b.id].length - o.aimees[a.id].length || vues(b) - vues(a))
    .map((v): CarteVideo => ({ ...v, raison: { sorte: "proches", prenoms: o.aimees[v.id].slice(0, 3) } }));
  const prises = new Set(reserveProches.map((v) => v.id));
  // (ses passions : les thèmes à tour de rôle, chacun par vues décroissantes)
  const parPassion = passions.map((p) => toutes.filter((v) => v.theme === p && !prises.has(v.id)).sort((a, b) => vues(b) - vues(a)));
  const reservePassions: CarteVideo[] = [];
  for (let i = 0; parPassion.some((l) => i < l.length); i++) for (const l of parPassion) if (l[i]) reservePassions.push({ ...l[i], raison: { sorte: "passion" } });
  for (const v of reservePassions) prises.add(v.id);
  const reserveTendance = toutes
    .filter((v) => !prises.has(v.id))
    .sort((a, b) => vues(b) - vues(a))
    .map((v): CarteVideo => ({ ...v, raison: { sorte: "tendance" } }));

  const reserves: Record<(typeof FIL_VIDEOS.motif)[number], CarteVideo[]> = { proches: reserveProches, passion: reservePassions, tendance: reserveTendance };
  const fil: CarteVideo[] = [];
  let k = 0;
  while (reserves.proches.length + reserves.passion.length + reserves.tendance.length > 0) {
    const sorte = FIL_VIDEOS.motif[k++ % FIL_VIDEOS.motif.length];
    const l = reserves[sorte];
    if (!l.length) continue;
    // (jamais deux du même thème de suite, si cette réserve en a une autre)
    const avant = fil[fil.length - 1]?.theme;
    const i = Math.max(0, l.findIndex((v) => v.theme !== avant));
    fil.push(l.splice(i, 1)[0]);
  }
  return fil;
}

/**
 * 🏅 (lot T4 de `choisir-ses-themes.md`, 4 décembre 2026) Les vidéos de ses chaînes (son équipe, son joueur, ses idoles)
 * glissées dans son fil, de temps en temps : la première à `premiere`, puis une toutes les `ecart` cartes, `max` au plus,
 * jamais une vidéo déjà dans le fil. Pur (essayé par `scripts/verifier-fil-videos.mjs`).
 */
export function glisserMesChaines(fil: CarteVideo[], miennes: CarteVideo[], o: { premiere: number; ecart: number; max: number } = FIL_VIDEOS.chaines): CarteVideo[] {
  const deja = new Set(fil.map((c) => c.id));
  const aGlisser = miennes.filter((c) => !deja.has(c.id) && Boolean(deja.add(c.id))).slice(0, o.max);
  const l = [...fil];
  aGlisser.forEach((c, k) => l.splice(Math.min(l.length, o.premiere + k * (o.ecart + 1)), 0, c));
  return l;
}

/**
 * 🎯 LES 40 VIDÉOS DU JOUR (phase 1 de `docs/univers/suite.md`, 3 décembre 2026). La frise, les camps et les duels ont
 * besoin de monde sur les mêmes vidéos : chaque maison (adultes, 15-17 ans) a les mêmes quarante vidéos dans la journée,
 * prises dans la sélection de la nuit, les thèmes à tour de rôle (dans l'ordre du catalogue), chacun par vues
 * décroissantes. Le même calcul pour tous : seul l'ordre du fil change d'une personne à l'autre (`ordreDesVideos`).
 */
export const VIDEOS_DU_JOUR = 40;
export function videosDuJour<V extends VideoDuFil>(parTheme: Partial<Record<IdTheme, V[]>>, n: number = VIDEOS_DU_JOUR): Partial<Record<IdTheme, V[]>> {
  const vues = (v: V) => (typeof v.vues === "number" ? v.vues : -1);
  const deja = new Set<string>();
  const listes = THEMES_DECOUVRIR.map((t) => ({
    id: t.id,
    l: (parTheme[t.id] ?? []).filter((v) => v?.id).sort((a, b) => vues(b) - vues(a) || a.id.localeCompare(b.id)),
  }));
  const gardees: Partial<Record<IdTheme, V[]>> = {};
  let pris = 0;
  for (let i = 0; pris < n && listes.some((x) => i < x.l.length); i++) {
    for (const { id, l } of listes) {
      if (pris >= n) break;
      const v = l[i];
      if (!v || deja.has(v.id)) continue;
      deja.add(v.id);
      (gardees[id] ??= []).push(v);
      pris++;
    }
  }
  return gardees;
}

/** Les thèmes du filtre : ses passions d'abord, puis les autres qui ont des vidéos aujourd'hui. */
export function themesDuFiltre(cartes: CarteVideo[], passions: IdTheme[]): IdTheme[] {
  const avec = new Set(cartes.map((c) => c.theme));
  return [...passions.filter((p) => avec.has(p)), ...THEMES_DECOUVRIR.map((t) => t.id).filter((t) => avec.has(t) && !passions.includes(t))];
}

/** « Léa a réagi », « Léa et Hugo ont réagi », « Léa, Hugo et Sam ont réagi ». */
export function phraseDesProches(prenoms: string[]): string {
  const l = prenoms.filter(Boolean);
  if (!l.length) return "";
  if (l.length === 1) return `${l[0]} a réagi`;
  return `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]} ont réagi`;
}

/** La rangée sous la vidéo : « Léa, Hugo et 9 autres ont réagi » (toi d'abord, si tu as réagi). */
export function phraseDeLaRangee(prenoms: string[], total: number, avecToi: boolean): string {
  const noms = [...(avecToi ? ["Toi"] : []), ...prenoms].slice(0, 2);
  const reste = Math.max(0, total - noms.length);
  // (personne : rien — 30 novembre 2026, le propriétaire : « Sois le premier à réagir, à supprimer »)
  if (!noms.length) return total > 0 ? `${total} ${total > 1 ? "ont" : "a"} réagi` : "";
  if (!reste) return noms.length === 1 ? (noms[0] === "Toi" ? "Tu as réagi" : `${noms[0]} a réagi`) : `${noms.join(" et ")} ont réagi`;
  return `${noms.join(", ")} et ${reste} autre${reste > 1 ? "s" : ""} ${noms.length + reste > 1 ? "ont" : "a"} réagi`;
}

/**
 * 🧭 (lot FV4, 29 novembre 2026 : le nouveau fil ouvert à tous) Ce qui vit autour des vidéos, repris du fil « de pièce en
 * pièce » pour ne rien perdre en l'ouvrant à tous :
 * - en haut, « Quoi de neuf ? » (l'humeur du jour de ses proches ; sans proche qui l'a dite, des maisons ouvertes de ceux
 *   qui partagent une de ses passions) et la surprise d'une visite (un cadeau, quelqu'un qui a frappé) ;
 * - entre les vidéos, les séances en cours chez ses proches (invité : sa place l'attend ; sinon il demande à les
 *   rejoindre) et un rendez-vous de Mes groupes où il reste de la place.
 * Les invitations et les demandes de proche sont dans Mes groupes depuis le lot G1 ; une invitation se voit aussi sur la
 * carte de la séance (« Tu es invité : ta place t'attend »).
 */
export type AutourDesVideos = {
  /** sa figurine, telle que « Quoi de neuf ? » la montre (« Ton humeur ») */
  moi: SilhouetteFil | null;
  quoiDeNeuf: QuoiDeNeufFil;
  /** ☀️ (30 novembre 2026) en haut de « Quoi de neuf ? » : les réactions du moment */
  reactions?: ReactionDuMoment[];
  surprise?: { genre: "cadeau" | "toc"; prenom: string };
  seances: SeanceFil[];
  rdv: PropositionGroupe | null;
  /** ⚔️ (phase 3, lot E2) les débats terminés hier, sur une vidéo que j'ai vue : leur épisode */
  debats?: DebatTermine[];
  /** ⚔️ (lot D3c de « Découvrir simplifié ») le duel d'aujourd'hui qui vit le plus : la carte « Le duel du moment » */
  duelDuMoment?: DuelDuMoment;
};
/** Une carte du fil : une vidéo, la séance d'un proche, un rendez-vous de Mes groupes, ou un débat terminé. */
export type ElementDuFil = { sorte: "video"; c: CarteVideo } | { sorte: "seance"; s: SeanceFil } | { sorte: "rdv"; p: PropositionGroupe } | { sorte: "debat"; d: DebatTermine } | { sorte: "duel"; d: DuelDuMoment };
/**
 * 🛋️ (14 décembre 2026, « Découvrir simplifié », `docs/univers/decouvrir-simplifie.md`, lot D1) le fil ne garde que les
 * vidéos du jour, et les débats terminés (les duels doivent se voir). Les séances des proches et le rendez-vous vivent dans
 * Mes bandes, les vidéos de figurines et les moments commentés dans 🎭 Figurines, les chaînes de la semaine dans leur pastille.
 * `false` remet le fil d'avant.
 */
export const DECOUVRIR_SIMPLE = true;

/** Le fil simplifié : les vidéos, et les débats d'hier glissés comme avant (après la 1re vidéo, puis toutes les trois). */
export const filSimple = (cartes: CarteVideo[], debats: DebatTermine[] = [], duel?: DuelDuMoment | null): ElementDuFil[] => {
  const l = filAvecAutour(cartes, [], null, debats);
  // (⚔️ lot D3c : « Le duel du moment », juste après la première vidéo — seulement si sa vidéo est dans mon fil du jour)
  if (!duel || !cartes.some((c) => c.id === duel.video)) return l;
  const i = l.findIndex((x) => x.sorte === "video");
  return [...l.slice(0, i + 1), { sorte: "duel", d: duel }, ...l.slice(i + 1)];
};

/** Combien de séances de ses proches au plus dans le fil. */
export const SEANCES_DANS_LE_FIL = 3;

/**
 * Où glisser les séances et le rendez-vous (pur, essayé par `scripts/verifier-fil-videos.mjs`) : les séances d'abord
 * (une invitation en premier), puis le rendez-vous ; le premier après la première vidéo — le fil s'ouvre toujours sur une
 * vidéo qui joue —, puis un toutes les trois vidéos. Ce qui ne trouve pas de place vient à la fin.
 */
export function filAvecAutour(cartes: CarteVideo[], seances: SeanceFil[], rdv: PropositionGroupe | null, debats: DebatTermine[] = []): ElementDuFil[] {
  const autour: ElementDuFil[] = [
    // (⚔️ lot E2 : les débats d'hier d'abord, ils ne reviennent pas)
    ...debats.map((d): ElementDuFil => ({ sorte: "debat", d })),
    ...[...seances]
      .sort((a, b) => Number(Boolean(b.invite)) - Number(Boolean(a.invite)))
      .slice(0, SEANCES_DANS_LE_FIL)
      .map((s): ElementDuFil => ({ sorte: "seance", s })),
    ...(rdv ? [{ sorte: "rdv", p: rdv } as ElementDuFil] : []),
  ];
  const fil: ElementDuFil[] = [];
  cartes.forEach((c, i) => {
    fil.push({ sorte: "video", c });
    // (après la 1re vidéo, la 4e, la 7e…)
    const suivant = i % 3 === 0 ? autour.shift() : undefined;
    if (suivant) fil.push(suivant);
  });
  return [...fil, ...autour];
}

/** Les vues, comme YouTube les dit : « 1,2 M de vues », « 860 k vues », « 412 vues ». */
export function vuesLisibles(n: number | undefined): string {
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0) return "";
  if (n >= 1_000_000) return `${(Math.round(n / 100_000) / 10).toString().replace(".", ",")} M de vues`;
  if (n >= 1000) return `${Math.round(n / 1000)} k vues`;
  return `${n} vue${n > 1 ? "s" : ""}`;
}

export const PHRASES_FIL_VIDEOS = {
  tout: "Tout",
  fermer: "Fermer",
  /** 🍿 (lot FV5) la toute première attente */
  attente: ["On allume la télé…", "On fait chauffer le pop-corn…", "Les Mini-moi s’installent…", "Les vidéos du jour arrivent…"],
  pourToi: (theme: IdTheme) => {
    const t = themeDe(theme);
    return t ? `Pour toi : ${t.e} ${t.nom}` : "Pour toi";
  },
  tendance: "Tendance aujourd’hui",
  /** 🏅 (lot T4) une vidéo d'une chaîne qu'il suit (son équipe, son joueur, une idole) */
  deTaChaine: (nom: string) => `⭐ ${nom}`,
  dis: "Dis un mot sur cette vidéo…",
  envoyer: "Envoyer",
  plusGrand: "⤢ Plus grand",
  touteLaLargeur: "⤡ Toute la largeur",
  discussion: "La discussion",
  /** ⏸ (29 novembre 2026) un toucher sur la vidéo : la pause, la reprise */
  pause: "Mettre en pause",
  reprendre: "Reprendre la vidéo",
  rien: "Pas encore de vidéos aujourd’hui : la sélection arrive dans la nuit.",
  panne: "Le fil ne répond pas pour l’instant.",
  reessayer: "Réessayer",
  /** 👀 (S4, 2 décembre 2026) sans figurine : la vraie raison, et le bouton pour la faire */
  sansFigurine: "Crée ton Mini-moi pour voir le fil : il réagit aux vidéos avec toi.",
  creerFigurine: "✨ Créer mon Mini-moi",
  bandeCreer: "✨ Crée ton Mini-moi pour réagir aux vidéos",
  // (🔑 14/12 : sur un nouveau téléphone, sa figurine d'ailleurs — l'adresse e-mail et le code)
  dejaUneFigurine: "J’ai déjà un Mini-moi",
  tuAsReagi: "Ton Mini-moi a réagi : ceux qui le regarderont après toi le verront.",
  tuAsReagiCache: "Ton Mini-moi a réagi. « Mon Mini-moi peut réapparaître dans les salons » est coupé : personne d’autre ne le verra.",
  reagir: (nom: string) => `Réagir : ${nom}`,
  /** (🛋️ lot D2a) cinq réactions par vidéo, dix secondes entre deux */
  resteReactions: (reste: number) => (reste > 1 ? `encore ${reste} réactions` : reste === 1 ? "encore 1 réaction" : "Tu as tout dit sur cette vidéo"),
  toutDit: "Tu as tout dit sur cette vidéo. Tu peux encore choisir ton camp ou l’envoyer.",
  attendsUnPeu: (s: number) => `Encore ${s} s avant ta prochaine réaction.`,
  /** 🛋️ (lot FV10, le propriétaire : « le bouton Entrer pourrait être mis un peu plus différemment au niveau UX ») à côté
   *  du titre, sous la vidéo ; combien sont dedans, quand il y a du monde */
  entrer: "🛋️ M’asseoir",
  laSalle: "🛋️ Le canapé",
  // (🛋️ lot D2e, la maquette : « Réagis avec ta figurine · ●●○○○ encore 3 sur 5 »)
  reagisAvecTaFigurine: "Réagis avec ton Mini-moi",
  disAssis: "Écris, ton Mini-moi le dit…",
  // (🎭 lot D4 : un seul envoi, WhatsApp et le fil)
  aussiDansMonFil: "Aussi dans mon fil 🎭",
  dansTonFil: "✓ Dans ton fil 🎭",
  encoreSurCinq: (reste: number) => (reste > 0 ? `encore ${reste} sur ${LIMITE_REACTIONS.parVideo}` : "c’est tout pour cette vidéo"),
  nomCourt: (cle: string, nom: string) => ({ rire: "MDR", coeur: "J’adore", surprise: "Choc", fache: "Grr", triste: "Snif", bravo: "Bravo", reflexion: "Hmm" })[cle] ?? nom,
  // (🛋️ lot D2d, la maquette : « Elodie, Fabiano, Aurélia et Gus 🤖. Il reste 1 place. »)
  ligneDuCanape: (phrase: string, libres: number) => {
    const places = libres === 0 ? "Le canapé est complet." : `Il reste ${libres} place${libres > 1 ? "s" : ""}.`;
    return phrase ? `${phrase}. ${places}` : libres === 0 ? places : `${libres} place${libres > 1 ? "s" : ""} libre${libres > 1 ? "s" : ""} sur le canapé.`;
  },
  /** ⚔️ (lot D3a) le bandeau du duel, sur la vidéo du fil ; la place de ceux qui se défient */
  duelEnDirect: "En direct",
  duelContre: (a: string, b: string) => `${a} contre ${b}`,
  duelLance: (a: string) => `${a} lance un duel`,
  duelTonDefi: "Ton défi attend quelqu’un",
  duelATonTour: "À toi de jouer",
  duelTeDefie: (a: string) => `${a} te défie`,
  duelRegarder: "Regarder",
  // (⚔️ lot D3c, la maquette : la carte « Le duel du moment » du fil)
  duelDuMoment: "⚔️ Le duel du moment",
  duelDuMomentVoir: "⚔️ Regarder le duel",
  duelAttendSonTour: "attend son tour",
  duelJouer: "Jouer",
  enDuelPlace: "⚔️ en duel",
  /** 😇😈 (lot AD5) sous la place : le côté qui joue pour lui */
  enDuelAvec: (cote: "ange" | "demon", toi: boolean) => `⚔️ ${cote === "ange" ? "😇" : "😈"} ${toi ? "ton" : "son"} ${cote === "ange" ? "Ange" : "Démon"} en duel`,
  /** ⚔️ (lot D3b) sous la place de qui a choisi l'autre camp ; le bouton pour le défier ; le ⚔️ de la frise */
  penseLeContraire: "pense le contraire",
  defier: "⚔️ Défier",
  defierAria: (prenom: string) => `Défier ${prenom} : ${prenom} pense le contraire`,
  duelSurLaFrise: "Regarder le duel sur ce passage",
  replier: "Replier ▴",
  dedans: (n: number) => `${n} dedans`,
  replierLaSalle: "▲ Replier la salle",
  enDirect: (n: number) => `${n} en direct`,
  laMaintenant: "là maintenant",
  toi: "Toi",
  sansEntrer: (n: number) => `👀 ${n} autre${n > 1 ? "s" : ""} ${n > 1 ? "regardent" : "regarde"}, sans entrer`,
  exclu: "Tu ne peux plus entrer dans les salles pour l’instant (des signalements). Tu peux toujours regarder.",
  /** 🎮 (lot FV9) les jeux de la salle */
  jouer: "🎮 Jouer",
  entrerPourJouer: "Entre dans la salle pour jouer.",
  // ─── 🪪 (lot FV7) la fiche d'une figurine de la salle ───
  ouOnSestVus: "le fil des vidéos",
  ficheLa: "Dans cette salle · prénom et Mini-moi seulement",
  ficheVue: (quand: string) => `A vu la vidéo ${quand} · prénom et Mini-moi seulement`,
  voirFiche: (prenom: string) => `Voir la fiche de ${prenom}`,
  gestesPlusTard: "Plus dans la salle : ton geste lui arrivera en notification.",
  // (👋 4 décembre 2026 : un geste vers quelqu'un qui n'est plus là part en notification)
  gesteEnvoyePlusTard: (prenom: string) => `Envoyé : ${prenom} le verra en notification.`,
  gesteDejaEnvoye: "Tu lui as déjà fait signe pour cette vidéo.",
  gesteDiffereTitre: (prenom: string, e: string, cle: string) => `${e} ${prenom} ${cle === "coucou" ? "t’a fait coucou" : cle === "bravo" ? "t’applaudit" : "a ri avec toi"}`,
  gesteDiffereCorps: "Sur une vidéo que vous avez regardée tous les deux. Viens voir le fil du jour.",
  gesteVers: (de: string, e: string, a: string) => `${e} ${de} → ${a}`,
  gesteFait: (e: string, a: string) => `${e} envoyé à ${a}`,
  sesMots: "Ses mots",
  ilYa: (ms: number) => {
    const min = Math.max(1, Math.round(ms / 60_000));
    if (min < 60) return `il y a ${min} min`;
    const h = Math.round(min / 60);
    return h < 24 ? `il y a ${h} h` : "hier";
  },
} as const;

/**
 * ☀️ « QUOI DE NEUF ? » : LES RÉACTIONS DU MOMENT (30 novembre 2026 ; `docs/univers/fil-videos.md`, section 16). Le
 * propriétaire : « en haut de Quoi de neuf, les extraits des réactions plutôt que les humeurs — on voit une vidéo, une
 * figurine qui réagit, une expression, une émotion ; on comprend qu'il se passe quelque chose entre les utilisateurs ».
 * Jamais sans contexte : la vidéo, la figurine et sa tête de l'émotion, le prénom, la seconde ; un toucher rejoue le
 * moment (la vidéo quatre secondes avant, sa figurine qui prend la scène, quatre secondes après), puis « Réagis toi
 * aussi ». Ses proches d'abord, puis les autres de sa maison ; aujourd'hui, à une vidéo du fil. Les humeurs restent, dans
 * « Ma maison ».
 */
export type ReactionDuMoment = {
  id: string;
  prenom: string;
  proche: boolean;
  video: { id: string; titre: string };
  t: number;
  cle: CleReaction;
  le: number;
  /** son image (sans sa figurine vivante) */
  figurine: string | null;
  /** sa figurine vivante : la tête de l'émotion */
  vivante: FigurineVivante | null;
  /** (30 novembre 2026) la mienne : personne d'autre n'a réagi aujourd'hui, ma dernière réaction (sept jours) reste là */
  moi?: true;
};
export const REACTIONS_DU_MOMENT = {
  /** au plus, dans la rangée */
  max: 12,
  /** (les fiches lues pour les trouver) */
  lues: 36,
  /** (les vidéos regardées par personne, la plus récente d'abord) */
  parPersonne: 3,
} as const;
export const PHRASES_REACTIONS_DU_MOMENT = {
  titre: "Quoi de neuf ?",
  sous: "Les réactions du moment",
  aMinute: (minute: string) => `à ${minute}`,
  aReagi: (prenom: string, minute: string) => `${prenom} a réagi à ${minute}`,
  reagisAussi: "🛋️ Réagis toi aussi",
  fermer: "Fermer",
  /** (30 novembre 2026, le propriétaire : « quand il n'y a aucune réaction de quiconque, laisse ma carte avec ma dernière
   *  réaction ») */
  sousMoi: "Personne n’a encore réagi aujourd’hui",
  toi: "Toi",
  taReaction: (minute: string) => `Ta réaction à ${minute}`,
  revoirDansLeFil: "🛋️ La revoir dans le fil",
} as const;

/**
 * 👯 « CE QUE MES PROCHES ONT AIMÉ », EN HAUT DE « MES GROUPES » (30 novembre 2026 ; `docs/univers/mes-groupes.md`). Le
 * propriétaire : « on doit pouvoir voir les vidéos que mes amis ont vues : la liste de mes amis, et pour chaque ami les
 * vidéos sur lesquelles il a réagi, pas celles où il n'a rien fait. C'est la clé de cette page. Et quand j'ouvre son fil,
 * je vois seulement ces vidéos, en mode fil d'actu comme Découvrir, pour qu'on ait la même expérience. »
 * Ses proches qui ont réagi ces sept derniers jours ; un toucher : son fil (les cartes de Découvrir, sa salle, ses
 * réactions qui passent à leur seconde), seulement ces vidéos, la plus récente d'abord.
 */
export type ProcheQuiAAime = {
  /** sa clé courte (jamais son compte) */
  cle: string;
  prenom: string;
  figurine: string | null;
  /** combien de vidéos il a aimées, ces sept derniers jours (0 : rien cette semaine — il est dans la liste quand même) */
  n: number;
  /** la plus récente : sa vignette sur la carte */
  derniere?: { id: string; titre: string };
  le: number;
};
export const PROCHES_ONT_AIME = {
  /** on remonte sept jours */
  jours: 7,
  /** au plus, de proches dans la rangée */
  prochesMax: 20,
  /** au plus, de vidéos dans son fil */
  videosMax: 30,
} as const;
export const PHRASES_PROCHES_ONT_AIME = {
  rangee: "Ce que mes proches ont aimé",
  videos: (n: number) => `${n} vidéo${n > 1 ? "s" : ""}`,
  titre: (prenom: string) => `Ce que ${prenom} a aimé`,
  sous: "Ses réactions, ces sept derniers jours",
  retour: "Retour",
  rien: (prenom: string) => `${prenom} n’a réagi à aucune vidéo ces derniers jours.`,
  /** (30 novembre 2026, « la liste de mes amis n'apparaît nulle part » : tous ses proches, même sans réaction) */
  aucune: "Pas de réaction cette semaine",
  sousRangee: "Leurs réactions, ces sept derniers jours",
  /** (sa raison, sur chaque carte de son fil) */
  aReagi: (prenom: string) => `${prenom} a réagi`,
  pasUnProche: "Ce n’est pas un de tes proches.",
} as const;
