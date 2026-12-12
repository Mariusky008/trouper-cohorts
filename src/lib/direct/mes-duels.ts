/**
 * ⚔️ « MES DUELS » DANS MA MAISON (6 décembre 2026 — `docs/univers/suite.md`, 2.9 : « Mes défis » devient « Mes duels »).
 *
 * Ma maison montre mes duels en cours, à moi seul :
 * - **à jouer** : c'est mon tour (un défi qu'on m'a lancé, ou mon tour après l'autre), jusqu'à 20 h ;
 * - **en attente** : l'autre n'a pas encore joué (ou personne n'a encore pris mon défi ouvert), jusqu'à 20 h ;
 * - **au vote** : les deux tours sont joués, la salle traverse jusqu'à 21 h ;
 * - **en direct** : il se joue maintenant dans le salon.
 * Après le verdict, le duel quitte cette liste : il devient un épisode, sur l'étagère « ⭐ Mes moments forts ». Un duel
 * éteint (sans réponse, ou « Pas aujourd'hui ») n'y est pas : rien de blessant.
 *
 * Pur, partagé, essayé par `scripts/verifier-mes-duels.mjs`.
 */
import { minuteFrise } from "./frise";
import { DUEL, etatDuel, lienDuel, monTour, voteOuvert, type DuelEclair } from "./duel-eclair";
import { phaseDirect } from "./duel-direct";

export type StatutMonDuel = "a-jouer" | "attend" | "vote" | "direct";

/** Un de mes duels en cours, tel que Ma maison le reçoit (jamais un compte : des prénoms et des figurines). */
export type MonDuel = {
  id: string;
  video: string;
  titre: string;
  /** la seconde du passage disputé, s'il y en a une */
  t: number | null;
  statut: StatutMonDuel;
  /** j'ai lancé (« a ») ou on m'a défié (« b ») */
  moi: "a" | "b";
  /** l'autre joueur ; `null` : mon défi ouvert, que personne n'a encore pris */
  contre: { prenom: string; figurine: string | null } | null;
  /** on m'a défié et je n'ai pas encore répondu */
  defie?: true;
  lien: string;
  le: number;
};

export const MES_DUELS = {
  /** les entrées de `<h>/duels.json` relues, au plus (les plus récentes) */
  lus: 20,
  /** un duel en cours a été lancé aujourd'hui : on ne relit pas plus vieux que deux jours */
  ageMaxMs: 2 * 24 * 3600_000,
  /** montrés, au plus */
  montres: 8,
} as const;

const ORDRE: Record<StatutMonDuel, number> = { direct: 0, "a-jouer": 1, attend: 2, vote: 3 };

/** Où en est ce duel pour moi (`q`, ma clé dans sa maison) ; `null` s'il n'est plus en cours (fini et voté, éteint). */
export function statutDeMonDuel(d: Pick<DuelEclair, "a" | "b" | "tours" | "jour" | "refuse" | "direct">, q: string, maintenant: number): StatutMonDuel | null {
  if (d.refuse) return null;
  if (d.a.q !== q && d.b?.q !== q) return null;
  const p = phaseDirect(d, maintenant);
  if (p && p.etape !== "verdict") return "direct";
  const e = etatDuel(d, maintenant);
  if (e === "eteint") return null;
  if (e === "fini") return voteOuvert(d, maintenant) && !p ? "vote" : null;
  // (mon camp ne compte que pour un défi ouvert, et je ne réponds jamais au mien)
  return monTour(d as DuelEclair, q, null, maintenant) ? "a-jouer" : "attend";
}

/** Un duel lu, vu dans Ma maison ; `null` s'il n'est plus en cours. */
export function monDuel(d: DuelEclair, q: string, maintenant: number): MonDuel | null {
  const statut = statutDeMonDuel(d, q, maintenant);
  if (!statut) return null;
  const moi: "a" | "b" = d.a.q === q ? "a" : "b";
  const autre = moi === "a" ? d.b : d.a;
  const defie = moi === "b" && statut === "a-jouer" && !d.tours.some((x) => x.de === "b");
  return {
    id: d.id,
    video: d.video,
    titre: d.titre,
    t: d.t,
    statut,
    moi,
    contre: autre ? { prenom: autre.prenom, figurine: autre.figurine } : null,
    ...(defie ? { defie: true as const } : {}),
    lien: lienDuel(d.video, d.id),
    le: d.le,
  };
}

/** Le direct d'abord, puis ce que je dois jouer, ce qui attend l'autre, et ce qui attend le vote ; les plus récents d'abord. */
export function trierMesDuels(l: MonDuel[]): MonDuel[] {
  return [...l].sort((x, y) => ORDRE[x.statut] - ORDRE[y.statut] || y.le - x.le).slice(0, MES_DUELS.montres);
}

export const PHRASES_MES_DUELS = {
  titre: "⚔️ Mes « Qui a raison ? »",
  sous: "Ceux que tu joues aujourd’hui. Une fois le verdict tombé, ils vont sur ton étagère.",
  contre: (prenom: string) => `Contre ${prenom}`,
  ouvert: "📣 Ton défi ouvert",
  sur: (titre: string, t: number | null) => `sur « ${titre} »${t !== null ? ` à ${minuteFrise(t)}` : ""}`,
  aJouer: `À toi de jouer, avant ${DUEL.finTours} h`,
  defie: (prenom: string) => `${prenom} te défie, jusqu’à ${DUEL.finTours} h`,
  attendB: (prenom: string) => `${prenom} n’a pas encore répondu (jusqu’à ${DUEL.finTours} h)`,
  attendA: (prenom: string) => `${prenom} joue son tour (jusqu’à ${DUEL.finTours} h)`,
  attendOuvert: `En attente de quelqu’un de l’autre camp (jusqu’à ${DUEL.finTours} h)`,
  vote: `🗳️ La salle vote jusqu’à ${DUEL.finVote} h`,
  direct: "🔴 En direct dans le salon",
  jouer: "Jouer mon tour",
  relever: "Relever le défi",
  voir: "▶ Voir",
  rejoindre: "▶ Rejoindre",
} as const;

/** La ligne d'état d'un de mes duels. */
export function etatEnMots(x: Pick<MonDuel, "statut" | "moi" | "contre" | "defie">): string {
  const P = PHRASES_MES_DUELS;
  if (x.statut === "direct") return P.direct;
  if (x.statut === "vote") return P.vote;
  if (x.statut === "a-jouer") return x.defie && x.contre ? P.defie(x.contre.prenom) : P.aJouer;
  if (!x.contre) return P.attendOuvert;
  return x.moi === "a" ? P.attendB(x.contre.prenom) : P.attendA(x.contre.prenom);
}

/** Le bouton d'un de mes duels. */
export function boutonEnMots(x: Pick<MonDuel, "statut" | "defie">): string {
  const P = PHRASES_MES_DUELS;
  if (x.statut === "direct") return P.rejoindre;
  if (x.statut === "a-jouer") return x.defie ? P.relever : P.jouer;
  return P.voir;
}
