/**
 * 🎬 LE GÉNÉRIQUE DE LA BANDE (lot L6 — `docs/univers/suite.md`, section 0, décision 7 ; maquette validée par le
 * propriétaire le 5 décembre 2026, https://claude.ai/artifact/8rKNkCj6y3HuLZPBF3Prob).
 *
 * Façon série : chacun surgit avec son prénom et l'étiquette qu'il a choisie, « TOI » en dernier, puis « LA BANDE ».
 * - Il se joue tout seul une fois par personne (à sa première entrée dans le salon), puis à la demande (« 🎬 Le générique »).
 * - Seuls ceux qui ont dit oui y sont, dans l'ordre de leur oui ; moi en dernier.
 * - « Mon prénom seul » : le prénom, sans étiquette. Les étiquettes restent celles de la liste (L5) : jamais une étiquette
 *   donnée par une IA ni par les autres.
 * - Celui qui dit oui plus tard : chez les autres, à leur prochaine entrée, son entrée seule (« ＋ Nouveau dans la bande »),
 *   puis « LA BANDE » ; lui voit le générique entier, à sa première entrée.
 * - Une étiquette changée compte au prochain générique.
 * - Pas de musique (un jingle seulement si le propriétaire fournit le fichier) ; environ 8 s ; « Passer » à tout moment.
 *
 * Ce que j'ai déjà vu reste sur le téléphone (`clikme-generique:<bande>` : ceux qui étaient dans le dernier générique vu).
 *
 * Pur, partagé, essayé par `scripts/verifier-bande.mjs`.
 */
import type { MembreBande } from "./bande";
import { THEMES_DECOUVRIR } from "./decouvrir";

export const GENERIQUE = {
  /** chacun reste tant à l'écran */
  panMs: 1300,
  /** « LA BANDE » */
  titreMs: 2800,
} as const;

/** « Mon prénom seul » : pas d'étiquette au générique. */
export const PRENOM_SEUL = "Mon prénom seul";

/** Le fond de chacun (dans l'ordre du générique) ; le mien, rose. */
export const FONDS_GENERIQUE = ["linear-gradient(160deg,#2f6bff,#132a6b)", "linear-gradient(160deg,#ff8a1f,#6b2f0b)", "linear-gradient(160deg,#16b37a,#0b4a33)", "linear-gradient(160deg,#a142ff,#3b136b)"] as const;
export const FOND_MOI = "linear-gradient(160deg,#FF2E9A,#6b0b3a)";

/** Ce que montre un plan : son prénom (« TOI » pour moi), son étiquette s'il en a une, sa figurine, son fond. */
export type PanGenerique = {
  q: string;
  nom: string;
  etiquette: string | null;
  figurine: string | null;
  moi: boolean;
  nouveau: boolean;
  fond: string;
};
export type PlanGenerique = {
  /** « entier » : tout le monde ; « arrivee » : l'entrée seule de ceux qui sont arrivés depuis */
  sorte: "entier" | "arrivee";
  pans: PanGenerique[];
  /** « LA BANDE » : les têtes, dans l'ordre du générique */
  bande: { q: string; figurine: string | null }[];
};

/** L'étiquette montrée au générique (aucune pour « Mon prénom seul », ni sans choix). */
export const etiquetteMontree = (e: string | undefined | null): string | null => (e && e !== PRENOM_SEUL ? e : null);

/** Ceux qui sont au générique : ceux qui ont dit oui (pas partis), dans l'ordre de leur oui, moi en dernier. */
export function ordreDuGenerique(membres: readonly MembreBande[]): MembreBande[] {
  const oui = membres.filter((m) => m.oui && !m.parti);
  const quand = (m: MembreBande) => (typeof m.ouiLe === "number" && Number.isFinite(m.ouiLe) ? m.ouiLe : Number.MAX_SAFE_INTEGER);
  return [...oui.filter((m) => !m.moi).sort((a, b) => quand(a) - quand(b)), ...oui.filter((m) => m.moi)];
}

function pans(ordre: readonly MembreBande[], nouveaux: ReadonlySet<string> | null): PanGenerique[] {
  return ordre
    .map((m, i) => ({
      q: m.q,
      nom: m.moi ? PHRASES_GENERIQUE.toi : m.prenom.toLocaleUpperCase("fr-FR"),
      etiquette: etiquetteMontree(m.etiquette),
      figurine: m.figurine,
      moi: Boolean(m.moi),
      nouveau: Boolean(nouveaux?.has(m.q)),
      fond: m.moi ? FOND_MOI : FONDS_GENERIQUE[i % FONDS_GENERIQUE.length],
    }))
    .filter((p) => !nouveaux || nouveaux.has(p.q));
}

/** Le générique entier (« 🎬 Le générique », ou ma première entrée) ; `null` si le salon n'est pas ouvert. */
export function generiqueEntier(membres: readonly MembreBande[]): PlanGenerique | null {
  const ordre = ordreDuGenerique(membres);
  if (ordre.length < 2) return null;
  return {
    sorte: "entier",
    pans: pans(ordre, null),
    bande: ordre.map((m) => ({ q: m.q, figurine: m.figurine })),
  };
}

/**
 * Ce qui se joue tout seul à mon entrée dans le salon, d'après ce que j'ai déjà vu (`null` : jamais rien vu ici) :
 * le générique entier la première fois ; l'entrée seule de ceux qui sont arrivés depuis ; sinon rien.
 */
export function planDuGenerique(membres: readonly MembreBande[], dejaVus: readonly string[] | null): PlanGenerique | null {
  if (!dejaVus) return generiqueEntier(membres);
  const ordre = ordreDuGenerique(membres);
  if (ordre.length < 2) return null;
  const nouveaux = new Set(ordre.filter((m) => !m.moi && !dejaVus.includes(m.q)).map((m) => m.q));
  if (!nouveaux.size) return null;
  return {
    sorte: "arrivee",
    pans: pans(ordre, nouveaux),
    bande: ordre.map((m) => ({ q: m.q, figurine: m.figurine })),
  };
}

/** Ce que je retiens après avoir vu le générique (ou l'avoir passé) : ceux qui y étaient. */
export const vusDuGenerique = (membres: readonly MembreBande[]): string[] => ordreDuGenerique(membres).map((m) => m.q);

/** Ce que je retiens, relu sans confiance (`null` : rien). */
export function vusValides(x: unknown): string[] | null {
  if (!Array.isArray(x)) return null;
  return x.filter((q): q is string => typeof q === "string" && /^[A-Za-z0-9_-]{4,16}$/.test(q)).slice(0, 5);
}

/** La durée d'un générique (ms). */
export const dureeDuGenerique = (p: PlanGenerique): number => p.pans.length * GENERIQUE.panMs + GENERIQUE.titreMs;

/** La passion commune, sous « LA BANDE » (« 😂 Humour »). */
export function passionDuGenerique(id: string | null | undefined): string | null {
  const t = id ? THEMES_DECOUVRIR.find((x) => x.id === id) : undefined;
  return t ? `${t.e} ${t.nom}` : null;
}

export const PHRASES_GENERIQUE = {
  titre: "🎬 Le générique de la bande",
  toi: "TOI",
  laBande: "LA BANDE",
  nouveau: "＋ Nouveau dans la bande",
  passer: "Passer",
  revoir: "🎬 Le générique",
  monEtiquette: "🏷️ Mon étiquette",
  etiquetteTitre: "🏷️ Ton étiquette pour le générique",
  etiquetteSous: "C’est toi qui choisis. Sans choix, ton prénom seul.",
  // (des espaces insécables : les guillemets restent avec l'étiquette, la ligne se coupe avant « au prochain générique »)
  auProchain: (e: string) => `✓ «\u00a0${e}\u00a0»\u00a0· au prochain générique`,
  /** dans le salon : « 🎬 Teddy rejoint la bande · Le fou rire » */
  rejoint: (prenom: string, etiquette: string | null) => `🎬 ${prenom} rejoint la bande${etiquette ? ` · ${etiquette}` : ""}`,
  tuRejoins: (etiquette: string | null) => `🎬 Tu rejoins la bande${etiquette ? ` · ${etiquette}` : ""}`,
} as const;
