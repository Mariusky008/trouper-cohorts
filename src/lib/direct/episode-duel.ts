/**
 * 🎬 L'ÉPISODE D'UN DUEL (phase 3, lot E1 — `docs/univers/suite.md`, 2.8 ; maquette validée le 4 décembre 2026,
 * https://claude.ai/artifact/4jHD4QgfBsDCP3GreZobe2).
 *
 * Le duel rejoué comme une mini-émission d'environ 45 s : le générique (la question du camp en titre, « Léa ⚔️ Hugo »),
 * le passage disputé, le tour de celui qui a été défié, puis celui de celui qui a lancé, la salle qui bascule, le verdict
 * de 21 h et ses trois mentions. Il se lance tout seul, comme une story. Un seul épisode pour les deux joueurs.
 *
 * Décidé le 4 décembre 2026 (avec la maquette) :
 * - le passage est un plan « le passage à 1:14 », **sans l'image de la vidéo** (les droits de la vidéo ne partent pas) ;
 * - **une voix n'est jamais coupée** : si les tours sont longs, l'épisode dure plus de 45 s ;
 * - celui qui n'a pas donné son accord apparaît en silhouette, sans sa voix, ses sous-titres gardés (lot E4) ;
 * - dans le fil, la carte « ⚔️ Débat terminé » arrive le lendemain chez ceux qui ont vu la vidéo (lot E2).
 *
 * ✨ Lot L3 (maquette validée le 5 décembre 2026, https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1) : quand la salle a
 * assez réagi, les deux tours laissent la place aux **trois meilleurs moments** (`moments-duel.ts`) — chacun sa phrase
 * entière, jamais coupée. Sinon, les tours entiers, comme avant.
 *
 * Pur, partagé, essayé par `scripts/verifier-episode-duel.mjs`.
 */
import { minuteFrise } from "./frise";
import type { CoteDuel, DuelVu, SalleDuel, TourDuel } from "./duel-eclair";
import type { PhraseDuel } from "./moments-duel";

export type CleePlan = "generique" | "passage" | "tour" | "moment" | "salle" | "verdict";
/** Un plan de l'épisode, et sa durée (secondes). `de` : le joueur du tour ; ✨ un moment : sa phrase (`i`), son rang (`n`). */
export type PlanEpisode = { cle: CleePlan; duree: number; de?: CoteDuel; i?: number; n?: number };

export const EPISODE = {
  generique: 3,
  passage: 4,
  /** 🪧 une pancarte : le temps de la lire */
  pancarte: 6,
  /** ⏪ une preuve : ses 3 s, et une seconde pour la poser */
  preuve: 4,
  /** 🎙 une voix : sa durée entière, et une seconde de respiration (jamais coupée) */
  apresVoix: 1,
  /** une voix sans durée connue */
  voixInconnue: 8,
  salle: 7,
  /** la dernière image reste : c'est elle qu'on voit en vignette */
  verdict: 6,
} as const;

/** La durée d'un tour dans l'épisode. Une voix n'est jamais coupée. */
export function dureeDuTour(t: Pick<TourDuel, "arme" | "duree">): number {
  if (t.arme === "voix") return (typeof t.duree === "number" && t.duree > 0 ? t.duree : EPISODE.voixInconnue) + EPISODE.apresVoix;
  return t.arme === "pancarte" ? EPISODE.pancarte : EPISODE.preuve;
}

/** ✨ (lot L3) La durée d'un moment : sa phrase entière et une respiration ; une pancarte ou une preuve, comme leur tour. */
export function dureeDuMoment(p: Pick<PhraseDuel, "arme" | "a" | "b">): number {
  if (p.arme === "voix") return Math.max(0.5, p.b - p.a) + EPISODE.apresVoix;
  return p.arme === "pancarte" ? EPISODE.pancarte : EPISODE.preuve;
}

/**
 * Les plans d'un épisode, dans l'ordre ; rien si le duel n'a pas d'épisode (pas encore ses deux tours, ou pas encore son
 * verdict de 21 h). ✨ Avec ses meilleurs moments quand la salle en a fait (sinon les deux tours entiers).
 */
export function plansDeLEpisode(d: Pick<DuelVu, "t" | "tours" | "b">, s: Pick<SalleDuel, "resultat" | "montage"> | null | undefined): PlanEpisode[] {
  const b = d.tours.find((x) => x.de === "b");
  const a = d.tours.find((x) => x.de === "a");
  if (!d.b || !a || !b || !s?.resultat) return [];
  const m = s.montage;
  const moments = m ? m.moments.filter((i) => m.phrases[i]) : [];
  return [
    { cle: "generique", duree: EPISODE.generique },
    ...(d.t !== null ? [{ cle: "passage" as const, duree: EPISODE.passage }] : []),
    // (celui qui a été défié joue d'abord ; ✨ ou ses meilleurs moments, dans l'ordre du débat)
    ...(m && moments.length
      ? moments.map((i, k): PlanEpisode => ({ cle: "moment", duree: dureeDuMoment(m.phrases[i]), de: m.phrases[i].de, i, n: k + 1 }))
      : ([
          { cle: "tour", duree: dureeDuTour(b), de: "b" },
          { cle: "tour", duree: dureeDuTour(a), de: "a" },
        ] as PlanEpisode[])),
    { cle: "salle", duree: EPISODE.salle },
    { cle: "verdict", duree: EPISODE.verdict },
  ];
}

/** La durée totale (secondes, arrondie). */
export const dureeDeLEpisode = (plans: readonly PlanEpisode[]) => Math.round(plans.reduce((n, p) => n + p.duree, 0));

/** Où en est la lecture à `t` secondes : le plan, et sa part jouée (0 à 1). */
export function ouEnEst(plans: readonly PlanEpisode[], t: number): { i: number; part: number; fini: boolean } {
  let debut = 0;
  for (let i = 0; i < plans.length; i++) {
    const fin = debut + plans[i].duree;
    if (t < fin) return { i, part: Math.max(0, Math.min(1, (t - debut) / plans[i].duree)), fini: false };
    debut = fin;
  }
  return { i: Math.max(0, plans.length - 1), part: 1, fini: true };
}

/** L'instant (secondes) où commence le plan `i`. */
export const debutDuPlan = (plans: readonly PlanEpisode[], i: number) => plans.slice(0, Math.max(0, i)).reduce((n, p) => n + p.duree, 0);

/** ⚔️ (lot E2) Un débat terminé hier, pour la carte du fil : le duel, sa salle à 21 h, la vidéo. */
export type DebatTermine = { titre: string; duel: DuelVu; salle: SalleDuel };

/**
 * ⭐ (lot E3) « Mes moments forts » : mes épisodes, rangés par paire — ceux avec la même personne ensemble, le groupe le
 * plus récent d'abord, l'épisode le plus récent d'abord. Privés par défaut (« 🔒 vous deux »).
 */
export type GroupeEpisodes = { avec: { q: string; prenom: string; figurine: string | null }; moi: string; episodes: DebatTermine[] };
export function groupesParPaire(l: readonly DebatTermine[]): GroupeEpisodes[] {
  const parQ = new Map<string, GroupeEpisodes>();
  const quand = (x: DebatTermine) => Math.max(0, ...x.duel.tours.map((t) => t.le));
  for (const x of [...l].sort((a, b) => quand(b) - quand(a))) {
    const b = x.duel.b;
    if (!b || (!x.duel.a.moi && !b.moi)) continue;
    const autre = x.duel.a.moi ? b : x.duel.a;
    const moi = x.duel.a.moi ? x.duel.a : b;
    const g = parQ.get(autre.q) ?? { avec: { q: autre.q, prenom: autre.prenom, figurine: autre.figurine }, moi: moi.prenom, episodes: [] };
    g.episodes.push(x);
    parQ.set(autre.q, g);
  }
  return [...parQ.values()];
}

/**
 * ↗ (lot E5) La carte qui part avec la vidéo : « J'ai fait basculer la salle ! » pour le joueur chez qui la salle a
 * basculé ; sinon ce qui s'est passé (« La salle a basculé chez Léa »). Puis « Et toi, tu serais dans quelle tribune ? ».
 */
export function texteDeLaCarte(d: Pick<DuelVu, "a" | "b">, s: Pick<SalleDuel, "resultat">): [string, string] {
  const r = s.resultat;
  const gagnant = r && r.bascule !== "egal" ? (r.bascule === "a" ? d.a : d.b) : null;
  const premier = gagnant?.moi ? PHRASES_EPISODE.carteGagne : gagnant ? PHRASES_EPISODE.basculeChez(nomDansLEpisode(gagnant)) : PHRASES_EPISODE.egal;
  return [premier, PHRASES_EPISODE.tribune];
}

/**
 * 😇😈 (lot AD5, `ange-demon.md`) le nom d'un joueur dans l'épisode et dans ce qui part sur WhatsApp : « 😈 le démon de
 * Kilian » s'il a joué avec son ange ou son démon, sinon son prénom (`debut` : en tête de phrase).
 */
export function nomDansLEpisode(j: { prenom: string; cote?: "ange" | "demon" }, debut = false): string {
  if (!j.cote) return j.prenom;
  const le = j.cote === "ange" ? (debut ? "L’ange" : "l’ange") : debut ? "Le démon" : "le démon";
  return `${j.cote === "ange" ? "😇" : "😈"} ${le} ${deDevant(j.prenom)}${j.prenom}`;
}
const deDevant = (prenom: string) => (/^[aeiouyéèêàâîïôûh]/i.test(prenom) ? "d’" : "de ");
/** 😇😈 (lot AD5) « Tribune de Léa », « Tribune du démon de Kilian » */
export function tribuneDuJoueur(j: { prenom: string; cote?: "ange" | "demon" }): string {
  if (!j.cote) return PHRASES_EPISODE.tribuneDe(j.prenom);
  return `Tribune ${j.cote === "ange" ? "de l’ange" : "du démon"} ${deDevant(j.prenom)}${j.prenom}`;
}

/** Les prénoms de ceux qui étaient dans la salle (pas moi, pas les joueurs), deux au plus ; jamais un nombre. */
export function etaientLa(s: Pick<SalleDuel, "tribunes">): { prenoms: string[]; autres: boolean } {
  const l = [...s.tribunes.a, ...s.tribunes.b].filter((x) => !x.moi);
  return { prenoms: l.slice(0, 2).map((x) => x.prenom), autres: l.length > 2 };
}

/** Le titre de l'épisode : la question du camp. */
export const titreDeLEpisode = (d: Pick<DuelVu, "question">) => d.question;

export const PHRASES_EPISODE = {
  emission: "Clikme · Qui a raison ?",
  ouvrir: (s: number) => `▶ L’épisode · ${minuteFrise(s)}`,
  vs: (a: string, b: string) => `${a} ⚔️ ${b}`,
  passage: "Le passage disputé",
  preuve: (prenom: string, t: number) => `⏪ La preuve de ${prenom} : 3 s à ${minuteFrise(t)}`,
  penche: "La salle penche…",
  tribuneDe: (prenom: string) => `Tribune de ${prenom}`,
  verdict: "21 h · le verdict",
  basculeChez: (prenom: string) => `La salle a basculé chez ${prenom}`,
  egal: "La salle est restée partagée",
  tribune: "Et toi, tu serais dans quelle tribune ?",
  revoir: "↻ Revoir",
  leDuel: "⚔️ Revenir à la scène",
  suite: "Passer à la suite",
  fermer: "Fermer l’épisode",
  // (⚔️ lot E2 : la carte du fil)
  termine: "⚔️ Qui avait raison ?",
  hierSoir: "hier soir, 21 h",
  duree: (s: number) => `Épisode · ${minuteFrise(s)}`,
  regarder: "▶ Regarder l’épisode",
  // (⭐ lot E3 : l'étagère de Ma maison)
  momentsForts: "⭐ Mes moments forts",
  momentsFortsSous: "Tes épisodes, rangés avec ceux qui les ont joués avec toi",
  paire: (moi: string, autre: string) => `${moi} et ${autre}`,
  nEpisodes: (n: number) => `${n} épisode${n > 1 ? "s" : ""}`,
  vousDeux: "🔒 vous deux",
  // (↗ lot E5 : la vidéo verticale et sa carte)
  partager: "↗ Partager",
  carteGagne: "J’ai fait basculer la salle !",
  silhouette: (prenom: string) => `${prenom} n’a pas coché l’accord : son Mini-moi sera une silhouette, sans sa voix.`,
  silhouetteJeune: (prenom: string) => `Chez les 15-17 ans, la voix de ${prenom} ne part jamais hors de ClikMe : ses sous-titres restent.`,
  preparer: "🎬 Préparer la vidéo",
  prepare: (fait: number, total: number) => `Ta vidéo se prépare… ${minuteFrise(Math.floor(fait))} / ${minuteFrise(Math.round(total))}`,
  prete: "✓ Ta vidéo est prête",
  envoyer: "↗ Envoyer",
  enregistrer: "↓ Enregistrer la vidéo",
  copier: "🔗 Copier le lien",
  copie: "✓ Lien copié",
  pasDeVideo: "Ce téléphone ne sait pas fabriquer la vidéo : envoie le lien, il mène à l’épisode.",
  // (🎬 lot R4 : la vraie couverture, les moments, le public, le partage qui dit pourquoi ; maquette validée le
  // 5 décembre 2026, https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r4)
  pret: "🎬 L’épisode est prêt",
  pretMoments: (n: number) => (n > 1 ? `Les ${n} meilleurs moments du duel` : "Le meilleur moment du duel"),
  pretTours: "Le duel, rejoué",
  ruban: (n: number) => `✨ ${n > 1 ? `Les ${n} meilleurs moments` : "Le meilleur moment"} du duel`,
  numero: (n: number | null, a: string, b: string) => (n ? `Épisode ${n} · ${a} et ${b}` : `${a} et ${b}`),
  laVideo: "la vidéo du jour",
  ouDuMoment: (t: number, dernier: boolean) => `${dernier ? "Le dernier mot" : `À ${minuteFrise(Math.round(t))} du duel`} · là où la salle a le plus réagi`,
  parle: (prenom: string) => `${prenom} parle`,
  salleMoment: "La salle, à ce moment-là",
  ontEteLa: "Ils étaient dans la salle",
  partagerPourquoi: "Tes potes tranchent aussi : qui a raison ? Sans compte.",
  quiARaison: (a: string, b: string) => `${a} ou ${b} : qui a raison ?`,
  sansCompte: "Choisis ta tribune · pas besoin de compte",
  donnerMention: "🏅 Donner ma mention",
  etaientLa: (prenoms: string[], autres: boolean) =>
    !prenoms.length ? "" : autres ? `${prenoms.join(", ")} et d’autres étaient dans la salle` : prenoms.length === 2 ? `${prenoms[0]} et ${prenoms[1]} étaient dans la salle` : `${prenoms[0]} était dans la salle`,
} as const;
