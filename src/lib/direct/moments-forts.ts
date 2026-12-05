/**
 * ⭐ « MES MOMENTS FORTS », LA BIBLIOTHÈQUE (lot R5 — `docs/univers/suite.md`, 4.6 ; maquette validée le 5 décembre 2026,
 * https://claude.ai/artifact/SNsVfsb5xFXwCPd457v7cT#r5).
 *
 * L'étagère de Ma maison montre les couvertures debout ; « Tout voir › » ouvre la bibliothèque : à la une le dernier
 * épisode (sa couverture, qui y était, quand, qui peut le voir, « ▶ Lire » sur place), les catégories en puces (seulement
 * celles qui ont quelque chose), les séries (les épisodes avec la même personne, en piles), la figurine qui raconte en
 * « Bientôt ». Une série s'ouvre sur sa page : ses épisodes numérotés, lus dans la liste.
 *
 * Décidé avec la maquette :
 * - la page n'est qu'à moi ; chaque épisode est privé par défaut (« 🔒 vous deux ») et ne s'ouvre à d'autres qu'avec
 *   l'accord de l'autre (pas encore branché : ces choix se montrent, marqués « Bientôt ») ;
 * - les titres sont ceux des vidéos, les verdicts et les mentions sont les vrais ; aucune phrase inventée.
 *
 * Pur, partagé, essayé par `scripts/verifier-moments-forts.mjs`.
 */
import { MENTIONS_DUEL } from "./duel-eclair";
import type { DebatTermine, GroupeEpisodes } from "./episode-duel";

/** Quand un épisode a été joué : son dernier tour. */
export const quandEpisode = (d: Pick<DebatTermine, "duel">) => Math.max(0, ...d.duel.tours.map((t) => t.le));

/** Le rang d'un épisode dans sa série (« Épisode 3 ») : le plus ancien est le 1. */
export function numeroDans(g: Pick<GroupeEpisodes, "episodes">, id: string): number {
  const i = g.episodes.findIndex((x) => x.duel.id === id);
  return i < 0 ? 0 : g.episodes.length - i;
}

/** À la une : le dernier épisode joué, sa série et son rang ; rien sans épisode. */
export function aLaUne(groupes: readonly GroupeEpisodes[]): { g: GroupeEpisodes; d: DebatTermine; numero: number } | null {
  let meilleur: { g: GroupeEpisodes; d: DebatTermine; numero: number } | null = null;
  for (const g of groupes) {
    const d = g.episodes[0];
    if (d && (!meilleur || quandEpisode(d) > quandEpisode(meilleur.d))) meilleur = { g, d, numero: g.episodes.length };
  }
  return meilleur;
}

/** Les couvertures de l'étagère : les plus récentes d'abord, toutes séries mêlées. */
export function couvertures(groupes: readonly GroupeEpisodes[], n = 4): { g: GroupeEpisodes; d: DebatTermine; numero: number }[] {
  return groupes
    .flatMap((g) => g.episodes.map((d, i) => ({ g, d, numero: g.episodes.length - i })))
    .sort((a, b) => quandEpisode(b.d) - quandEpisode(a.d))
    .slice(0, n);
}

const JOUR = 86_400_000;
const parisJour = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));
/** Quand, en mots : « aujourd'hui », « hier », « mercredi » (cette semaine), sinon « 2 déc. ». */
export function quandLu(ms: number, maintenant: number): string {
  const j = parisJour(ms);
  if (j === parisJour(maintenant)) return "aujourd’hui";
  if (j === parisJour(maintenant - JOUR)) return "hier";
  if (maintenant - ms < 6 * JOUR) return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "long" }).format(new Date(ms));
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" }).format(new Date(ms));
}
/** « depuis le 2 décembre » : le premier épisode d'une série. */
export function depuis(g: Pick<GroupeEpisodes, "episodes">): string {
  const premier = g.episodes[g.episodes.length - 1];
  if (!premier) return "";
  return `depuis le ${new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" }).format(new Date(quandEpisode(premier)))}`;
}

/** Le verdict, court, vu par moi : « 🏁 chez toi », « 🏁 chez Fabiano », « 🏁 restée partagée ». */
export function verdictCourt(d: Pick<DebatTermine, "duel" | "salle">): string {
  const r = d.salle.resultat;
  if (!r) return "";
  if (r.bascule === "egal") return "🏁 restée partagée";
  const j = r.bascule === "a" ? d.duel.a : d.duel.b;
  return j?.moi ? "🏁 chez toi" : `🏁 chez ${j?.prenom ?? ""}`;
}

/** Une mention de l'épisode, la mienne d'abord : « 🎯 le plus convaincant : toi » ; rien sans mention. */
export function mentionCourte(d: Pick<DebatTermine, "duel" | "salle">): string {
  const l = d.salle.resultat?.mentions ?? [];
  const moi = d.duel.a.moi ? "a" : d.duel.b?.moi ? "b" : null;
  const x = l.find((m) => moi && m.pour.includes(moi)) ?? l[0];
  if (!x) return "";
  const m = MENTIONS_DUEL.find((y) => y.cle === x.cle);
  if (!m) return "";
  const qui = x.pour.map((c) => (c === moi ? "toi" : c === "a" ? d.duel.a.prenom : (d.duel.b?.prenom ?? ""))).join(" et ");
  return `${m.e} ${m.nom.toLowerCase()} : ${qui}`;
}

/** Ceux qui étaient dans la salle (pas moi, pas les joueurs), trois au plus, avec un prénom. */
export function laSalle(d: Pick<DebatTermine, "salle">): string[] {
  return [...d.salle.tribunes.a, ...d.salle.tribunes.b].filter((x) => !x.moi && x.prenom).slice(0, 3).map((x) => x.prenom);
}

/**
 * Les catégories de la bibliothèque, seulement celles qui ont quelque chose. Aujourd'hui seuls les duels deviennent des
 * épisodes : les puces ne se montrent qu'à partir de deux catégories (une seule puce ne trie rien).
 */
export type CategorieMF = "duels";
export function categories(groupes: readonly GroupeEpisodes[]): CategorieMF[] {
  return groupes.some((g) => g.episodes.length) ? ["duels"] : [];
}

export const PHRASES_MF = {
  titre: "⭐ Mes moments forts",
  toutVoir: "Tout voir ›",
  sous: "Ta vie sociale, en série. Cette page n’est qu’à toi.",
  tout: "Tout",
  duels: "⚔️ Duels",
  aLaUne: (n: number, a: string, b: string) => `À la une · Épisode ${n} · ${a} et ${b}`,
  lire: (duree: string) => `▶ Lire · ${duree}`,
  meta: (avec: string, quand: string, salle: string[]) => `Toi et ${avec} · ${quand}${salle.length ? ` · la salle : ${salle.join(", ")}` : ""}`,
  series: "Tes séries",
  seriesSous: "Les épisodes avec les mêmes personnes, rangés ensemble",
  nEpisodes: (n: number) => `${n} épisode${n > 1 ? "s" : ""}`,
  vousDeux: "🔒 vous deux",
  bientotTitre: "Ta figurine te raconte ta semaine",
  bientotSous: "Tes duels, tes moments, racontés par elle.",
  bientot: "Bientôt",
  retour: "‹ Mes moments forts",
  cadre: "🔒 Vous deux ▾",
  cadreVousDeux: "🔒 Vous deux",
  parDefaut: "Par défaut",
  cadreProches: "👯 Vos proches",
  cadreTous: "🌍 Tout le monde",
  accord: (prenom: string) => `Il faut que ${prenom} soit d’accord · bientôt`,
  episode: (n: number, titre: string) => `Épisode ${n} · ${titre}`,
  ligne: (quand: string, duree: string, verdict: string, mention: string) => [quand, duree, verdict, mention].filter(Boolean).join(" · "),
  fermer: "Fermer",
} as const;
