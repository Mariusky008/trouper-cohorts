/**
 * 😆 LES RÉACTIONS SONT DES GESTES (`docs/univers/album.md` § 18, maquette https://claude.ai/artifact/PekoYqG6GWUjcaLb1u38JW) : dans une
 * conversation, un petit bouton ouvre ses Mini-moi et ce que chacun sait faire. Un geste est filmé (3 s, 360p, fond vert) la première
 * fois qu'il sert, puis gardé pour toujours, avec tous ses amis. Ici : la forme. Le serveur : `mini-gestes-serveur.ts`.
 */
import type { RoleMini } from "./mini-clikme";

/**
 * 💶 Une vidéo ≈ 0,076 $. « essai » (le propriétaire, 24 décembre 2026 : « Oui, code comme ça », d'abord sur sa page) : seulement les
 * Mini-moi ouverts avec `/m/<jeton>?gestes=1`, deux en tout (les deux bouts d'une conversation) ; « tous » : seulement avec son accord.
 */
export const GESTES_OUVERTS = "essai" as "non" | "essai" | "tous";
export const ESSAYEURS = 2;
/** Au plus : 24 vidéos pour tout l'essai (≈ 1,82 $), 65 par jour ensuite (≈ 5 $). Au-delà, les nouveaux gestes attendent. */
export const VIDEOS_ESSAI = 24;
export const VIDEOS_PAR_JOUR = 65;
/** Raté deux fois : on ne le refilme plus. */
export const PRISES = 2;

const RIT = "Then it calms down, still smiling, and sits still again exactly as at the start. No new object appears.";
const rire = (role: RoleMini) =>
  ({
    normal: `The figurine bursts out laughing: head thrown back, mouth wide open, eyes shut, shoulders shaking, slapping its thigh with one hand. ${RIT}`,
    ange: `The angel figurine tries to stay well-behaved, cheeks puffed, one hand on its mouth, then bursts out laughing: head thrown back, mouth wide open, eyes shut, shoulders and wings shaking. ${RIT}`,
    demon: `The devil figurine cackles with wicked delight: head thrown back, mouth wide open, eyes shut, shoulders and small wings shaking, slapping its knee, its tail whipping. ${RIT}`,
    heros: `The superhero figurine bursts into a big, hearty, heroic belly laugh: head thrown back, mouth wide open, eyes shut, shoulders and cape shaking, slapping its thigh. It wipes a tear from the corner of its eye with one finger. ${RIT} Keep the plain gold star on its chest exactly as in the image.`,
    detective: `The detective figurine tries to hold back its laughter, cheeks puffed, lowers what it holds onto its lap, then explodes laughing: mouth wide open, eyes shut, shoulders shaking, holding its belly with its free hand. ${RIT}`,
    showman: `The showman figurine cracks up: doubled over with laughter, mouth wide open, eyes shut, one hand on its belly, the microphone shaking in the other hand. Then it straightens up, still chuckling. ${RIT} No confetti.`,
  })[role];

/** `attente` : ce qu'il dit pendant qu'on le filme, la première fois. */
export const GESTES = [{ cle: "rire", nom: "Rire", moi: "Tu as ri", lui: "a ri", attente: "Attends… ça monte, ça monte…", consigne: rire }] as const;
export type Geste = (typeof GESTES)[number]["cle"];
export const gesteMini = (cle: unknown) => GESTES.find((g) => g.cle === cle) ?? null;

/** Ce qui se dit au moteur, en plus du style des rushes : il reste assis à sa place, et joue vite. */
export const JEU_DU_GESTE =
  "The figurine stays SEATED at the same place on its invisible green cube, same size, from the first to the last frame. Fast, snappy, very lively cartoon acting with strong anticipation, real arm and shoulder movement, overshoot and follow-through.";

/** Dans la conversation. `clip` vide : on le filme encore (`attend`), ou il n'a pas pu se faire. `sur` : le mot auquel il réagit. */
export type GestePublic = { geste: Geste; role: RoleMini; image: string; clip: string; attend: boolean; sur: string; neuf: boolean };
/** Ses gestes déjà filmés ; `null` : les réactions ne sont pas ouvertes pour lui. */
export type MesGestes = { role: RoleMini; geste: Geste; clip: string }[] | null;
