/**
 * 🪧 LA PANCARTE PLANTÉE À LA SECONDE (phase 1, lot P3 — `docs/univers/suite.md`, 2.2 ; 3 décembre 2026).
 *
 * Pendant la vidéo, on touche sa figurine (elle clignote doucement après une réaction), on écrit 3 ou 4 mots (28 signes au
 * plus), « 🪧 Planter à 1:14 ». La pancarte reste plantée à cette seconde : tous ceux qui regarderont la vidéo plus tard
 * voient cette figurine la lever à cette seconde pile, avec « Sami · ce matin ». Un 🪧 la marque sur la barre.
 *
 * Une pancarte par personne et par vidéo ; relue comme le reste (l'insulte part, le désaccord reste) ; Signaler et
 * Effacer ; jamais réécrite. Pur, partagé, essayé par `scripts/verifier-pancarte.mjs`.
 */
import { minuteFrise } from "./frise";
import { refusDuMessage } from "./salons-ouverts";

export const PANCARTE = {
  /** 3 ou 4 mots */
  signes: 28,
  /** levée ce temps-là, à sa seconde */
  montreeMs: 4_500,
  /** à trois personnes qui la signalent, elle ne passe plus chez personne */
  seuilSignalements: 3,
  /** les pancartes d'une vidéo montrées, au plus (les plus récentes) */
  parVideo: 30,
} as const;

/** Une pancarte vue (jamais un compte : la clé courte). */
export type PancarteVue = { q: string; prenom: string; figurine: string | null; texte: string; t: number; le: number; moi: boolean; proche: boolean };

/** Le texte d'une pancarte, propre ; ou le refus (vide, trop long, une insulte). */
export function texteDePancarte(brut: unknown): { texte: string } | { refus: string } {
  const texte = (typeof brut === "string" ? brut : "").replace(/\s+/g, " ").trim();
  if (!texte) return { refus: "elle est vide" };
  if ([...texte].length > PANCARTE.signes) return { refus: `${PANCARTE.signes} signes au plus` };
  const r = refusDuMessage(texte);
  return r ? { refus: r } : { texte };
}

const jourDeParis = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(ms));
const heureDeParis = (ms: number) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms)).find((x) => x.type === "hour")?.value ?? 12);

/** « à l'instant », « il y a 12 min », « ce matin », « cet après-midi », « ce soir », « hier », « il y a 3 jours ». */
export function quandPlantee(le: number, maintenant: number): string {
  const ms = Math.max(0, maintenant - le);
  if (ms < 2 * 60_000) return "à l’instant";
  if (ms < 60 * 60_000) return `il y a ${Math.round(ms / 60_000)} min`;
  const jour = jourDeParis(le);
  if (jour === jourDeParis(maintenant)) {
    const h = heureDeParis(le);
    return h < 12 ? "ce matin" : h < 18 ? "cet après-midi" : "ce soir";
  }
  if (jour === jourDeParis(maintenant - 24 * 3600_000)) return "hier";
  const jours = Math.max(2, Math.round(ms / (24 * 3600_000)));
  return `il y a ${jours} jours`;
}

export const PHRASES_PANCARTE = {
  planter: (t: number) => `🪧 Planter à ${minuteFrise(t)}`,
  ouvrir: "🪧 Planter une pancarte à cette seconde",
  place: "3 ou 4 mots",
  explication: "Elle reste plantée à cette seconde : ceux qui regarderont après la verront.",
  annuler: "Annuler",
  plantee: (t: number) => `🪧 Plantée à ${minuteFrise(t)}`,
  dejaPlantee: "Tu as déjà planté ta pancarte sur cette vidéo.",
  qui: (prenom: string, quand: string) => `${prenom} · ${quand}`,
  effacer: "Effacer",
  signaler: "Signaler",
  effacee: "Ta pancarte est enlevée.",
  signalee: "Merci. Elle ne passera plus chez toi.",
  refus: (r: string) => `Pas comme ça : ${r}.`,
  repere: (t: number) => `🪧 à ${minuteFrise(t)}`,
} as const;
