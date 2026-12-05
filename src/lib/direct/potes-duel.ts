/**
 * 🗳️ « ET TES POTES ? » (lot L3 — `docs/univers/suite.md`, section 0, décision 4 ; maquette validée par le propriétaire le
 * 5 décembre 2026, https://claude.ai/artifact/EJLjg6fvJLfgCxpFR7qBx1, scènes « Vu par Inès » et « Le lendemain »).
 *
 * L'épisode partagé ouvre un second verdict, à part de celui de la salle (qui, lui, ne bouge pas) :
 * - les potes votent sans compte, par le lien du débat (`/debat/…`, lot E6), **pendant 24 h après le verdict** (en direct :
 *   24 h après lui ; à distance : jusqu'au lendemain 21 h) ;
 * - un vote par téléphone (sa clé de visiteur, ou celle de sa figurine) ; les deux joueurs ne votent pas ;
 * - on ne voit où penchent les potes qu'après avoir voté (des têtes, jamais un chiffre) ;
 * - le compteur (« 🗳️ 47 votes ») n'est vu que par les deux joueurs ;
 * - à la fin des 24 h : « 🏁 Les potes ont basculé chez Fabiano », pour tous, sans le nombre. Pas de notification : la
 *   carte du lendemain suffit (le calcul reste bas).
 *
 * Pur, partagé, essayé par `scripts/verifier-episode-duel.mjs`.
 */
import { phaseDirect } from "./duel-direct";
import { DUEL, bascule, heureDeParis, penche, type CoteDuel, type DuelEclair, type SpectateurDuel } from "./duel-eclair";

export const POTES = {
  /** le vote des potes dure tant après le verdict de la salle */
  dureeMs: 24 * 60 * 60_000,
  /** les têtes montrées par côté, au plus */
  tetes: 12,
} as const;

/** « Et tes potes ? », vu par moi. */
export type PotesVus = {
  ouvert: boolean;
  /** la fin du vote des potes */
  jusqua: number;
  /** mon vote (sur la page du lien) */
  mien?: CoteDuel;
  /** des têtes sans nom, par côté — à qui a voté, aux joueurs, et à tous une fois fermé */
  tetes?: { a: SpectateurDuel[]; b: SpectateurDuel[] };
  /** de -1 (vers « a ») à 1 (vers « b ») : la jauge, jamais un chiffre — mêmes règles que les têtes */
  penche?: number;
  /** une fois fermé : de quel côté les potes ont basculé */
  bascule?: CoteDuel | "egal";
  /** aux deux joueurs seulement : combien ont voté */
  total?: number;
};

/** Le jour de calendrier d'après (« 2026-12-05 » → « 2026-12-06 »). */
function lendemain(jour: string): string {
  const d = new Date(`${jour.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Quand la salle a rendu son verdict, et jusqu'à quand votent les potes ; `null` sans verdict (pas encore les deux tours,
 * refusé). En direct : le verdict tout de suite, et 24 h ; à distance : 21 h ce jour-là, et le lendemain 21 h.
 */
export function fenetreDesPotes(d: Pick<DuelEclair, "jour" | "refuse" | "tours" | "direct" | "b">, maintenant: number): { verdict: number; fin: number } | null {
  if (d.refuse || !d.b || !d.tours.some((x) => x.de === "a") || !d.tours.some((x) => x.de === "b")) return null;
  const p = phaseDirect(d, maintenant);
  if (p) return p.etape === "verdict" ? { verdict: p.debut, fin: p.debut + POTES.dureeMs } : null;
  const verdict = heureDeParis(d.jour, DUEL.finVote);
  return { verdict, fin: heureDeParis(lendemain(d.jour), DUEL.finVote) };
}

/** Les potes votent-ils encore ? */
export function potesOuverts(d: Pick<DuelEclair, "jour" | "refuse" | "tours" | "direct" | "b">, maintenant: number): boolean {
  const f = fenetreDesPotes(d, maintenant);
  return Boolean(f && maintenant >= f.verdict && maintenant < f.fin);
}

/** « Et tes potes ? » à partir des votes (côté par clé), vu par `qui` (sa clé ; joueur ou pas). */
export function potesVus(votes: ReadonlyMap<string, CoteDuel>, fenetre: { fin: number }, ouvert: boolean, qui: string | null, joueur: boolean): PotesVus {
  const mien = qui ? votes.get(qui) : undefined;
  const n = { a: 0, b: 0 };
  const tetes: { a: SpectateurDuel[]; b: SpectateurDuel[] } = { a: [], b: [] };
  let k = 0;
  // (moi d'abord, puis les autres : des têtes sans nom)
  const ordre = [...votes].sort(([x], [y]) => Number(y === qui) - Number(x === qui));
  for (const [q, c] of ordre) {
    n[c]++;
    if (tetes[c].length < POTES.tetes) tetes[c].push({ q: `p${k++}`, prenom: "", figurine: null, moi: q === qui });
  }
  const voit = Boolean(mien) || joueur || !ouvert;
  return {
    ouvert,
    jusqua: fenetre.fin,
    ...(mien ? { mien } : {}),
    ...(voit ? { tetes, penche: penche(n.a, n.b) } : {}),
    ...(!ouvert ? { bascule: bascule(n.a, n.b) } : {}),
    ...(joueur ? { total: n.a + n.b } : {}),
  };
}

/** « jusqu’à 18 h 42 », « jusqu’à demain 21 h » (l'heure de Paris). */
export function jusquA(fin: number, maintenant: number): string {
  const jour = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(new Date(fin))
    .split(":")
    .map(Number);
  const heure = `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
  return jour(fin) === jour(maintenant) ? `jusqu’à ${heure}` : jour(fin) === lendemain(jour(maintenant)) ? `jusqu’à demain ${heure}` : `jusqu’à ${heure}`;
}

export const PHRASES_POTES = {
  titre: "🗳️ Et tes potes ?",
  question: "🗳️ Et tes potes ? Qui a raison ?",
  sansCompte: (jusqua: string) => `Pas besoin de compte · ${jusqua}`,
  avant: "La salle a déjà rendu son verdict ; celui des potes compte à part. Un toucher, et ta silhouette s’assoit.",
  assise: (chez: string) => `✓ Ta silhouette s’assoit chez ${chez}`,
  avec: (prenom: string) => `avec ${prenom}`,
  laSalle: "🏁 La salle",
  chez: (prenom: string) => `chez ${prenom}`,
  bougePas: "son verdict ne bouge pas",
  lesPotes: "🗳️ Les potes",
  egal: "à égalité",
  basculeChez: (prenom: string) => `🏁 Les potes ont basculé chez ${prenom}`,
  partages: "🏁 Les potes sont restés partagés",
  votes: (n: number) => `${n} vote${n > 1 ? "s" : ""}`,
  compteur: (n: number) => `🗳️ Et tes potes ? · ${n} vote${n > 1 ? "s" : ""}`,
  seuls: (autre: string) => `🔒 ${autre} et toi seuls voyez ce chiffre`,
  partagerEncore: "↗ Partager encore",
  partager: "↗ Partager l’épisode",
  partagerSous: "À tes potes, pour récolter des votes",
  ouvre: "🗳️ « Et tes potes ? » : leur vote à eux, pendant 24 h",
  feuille: (jusqua: string) => `Tes potes le voient et votent, sans compte · ${jusqua}`,
  ferme: "Le vote des potes est fermé.",
  uneMinute: "1 minute, un selfie",
  joueur: "Tu joues ce duel : ce sont tes potes qui votent.",
} as const;
