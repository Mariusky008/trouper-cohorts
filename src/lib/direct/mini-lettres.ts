/**
 * 💌 LA RÉPONSE D'UN AMI, SANS COMPTE (`docs/univers/album.md` § 12) : ce que le téléphone et le serveur partagent.
 * Son Mini-moi part chez un ami avec un lien ; l'ami lui répond là ; lui, il accepte ou refuse avant de lire. Accepté, le même lien
 * reste leur conversation (§ 16).
 */
import type { AttentionPublique, ReponseAttention } from "./mini-attentions";
import type { Montre, RoleMini } from "./mini-clikme";
import type { DroitCoups, GestePublic } from "./mini-gestes";
import type { MatinPublic } from "./mini-matin";
import type { Change, CleFond, Monde, MondePublic } from "./mini-monde";
import type { DroitFichiers, PiecePublique } from "./mini-pieces";
import type { MomentPublic } from "./mini-videos";

/** Ouvert le 24 décembre 2026 (le propriétaire : « oui », le juriste a validé, 15-17 ans compris) ; `false` : l'image seule, comme avant. */
export const LETTRES_OUVERTES = true;
/** Le lien s'éteint au bout d'une semaine ; une réponse jamais ouverte, au bout d'un mois. */
export const LETTRE_JOURS = 7;
export const REPONSE_JOURS = 30;
/** Une conversation s'éteint après un mois de silence. */
export const SILENCE_JOURS = 30;
export const PHRASE_MAX = 90;
export const REPONSE_MAX = 240;
export const AGE_LETTRES = 15;

/**
 * Son âge, d'après son mois de naissance (« 2010-04 ») ; `null` : ce n'en est pas un. Au plus juste vers le bas : le mois de son
 * anniversaire compte comme pas encore passé.
 */
export function ageDuMois(v: unknown, maintenant = new Date()): number | null {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(v ?? ""));
  if (!m) return null;
  const mois = (maintenant.getFullYear() - Number(m[1])) * 12 + maintenant.getMonth() + 1 - Number(m[2]);
  return mois < 0 || mois > 120 * 12 ? null : Math.floor((mois - 1) / 12);
}

/** Peut-on lui répondre ici ? `demander` : on ne connaît pas encore son âge. */
export type DroitLettres = "demander" | "oui" | "non";
/** Un mot de leur conversation, après la première réponse. `moi` : celui qui regarde l'a écrit. */
export type MotLettre = { id: string; moi: boolean; texte: string; le: string; /** à la place des mots (§ 17) */ piece?: PiecePublique; /** 🌤️ l'un des deux a changé leur monde (§ 24) */ ciel?: { change: Change; fond: Monde["fond"]; role?: RoleMini }; /** 😆 il réagit d'un geste (§ 29) ; `sur` : un mot, `PHRASE` ou `REPONSE` */ geste?: GestePublic; /** 🌷 (§ 36) */ attention?: AttentionPublique; reponse?: ReponseAttention };
/** Les deux premiers mots de leur conversation n'ont pas de numéro à eux. */
export const PHRASE = "phrase";
export const REPONSE = "reponse";
export type ReponsePublique = { id: string; phrase: string; /** 🌇 le décor choisi avec (§ 34) */ fond?: CleFond; /** 📺 la vidéo partie avec */ moment?: MomentPublic; /** 🌅 */ matin?: MatinPublic; role: RoleMini; prenom: string; le: string; /** dit seulement à qui n'a pas dit avoir 18 ans */ majeur: boolean; /** `null` : pas encore acceptée */ texte: string | null; /** il a son Mini-moi, et propose d’être amis dans l’appli */ ami: boolean; /** la suite, une fois acceptée */ mots: MotLettre[]; nouveaux: number; fichiers: DroitFichiers; /** 🌤️ leur monde à deux ; `ciel` : on peut le changer */ monde: MondePublic | null; ciel: boolean; /** 😆 ce qu'il peut y faire */ coups: DroitCoups; /** 🎁 lui offrir son Mini-moi */ cadeau: EtatCadeau; /** 🪑 il a déjà un Mini-moi, sans avoir encore proposé d'être amis */ dejaMini: boolean; /** de quoi lui renvoyer son lien (il n'a pas l'appli) ; vide : on ne l'a pas gardé */ lien: string };
export type LettresPubliques = { droit: DroitLettres; reponses: ReponsePublique[] };
/** Ce que voit l'ami qui ouvre le lien. */
export type LettrePublique = { prenom: string; role: RoleMini; image: string; phrase: string; /** 🌇 le décor choisi avec (§ 34) */ fond?: CleFond; /** 📺 la vidéo qu'il lui montre (§ 30) */ moment?: MomentPublic; /** 🌅 la surprise du matin (§ 31) */ matin?: MatinPublic; etat: "ouverte" | "fermee" };
/** Ce que voit l'ami qui a répondu, depuis son téléphone. `amis` : ils le sont devenus, ça continue dans « Messages ». */
export type SuitePublique = { /** 🎭 comme il a choisi de se montrer depuis (sans rien : comme sur sa lettre) */ lui: Montre | null; texte: string; lue: boolean; amis: boolean; propose: boolean; mots: MotLettre[]; fichiers: DroitFichiers; /** 🌤️ */ monde: MondePublic | null; ciel: boolean; /** son prénom, tel qu'il l'a dit */ prenom: string; /** 🎁 le code de son Mini-moi, déjà payé par celui qui lui écrit ; vide : pas de cadeau */ cadeau: string };
/** 🎁 § 25 : `possible` : il peut le lui offrir ; `offert` : payé, l'ami ne l'a pas encore pris ; `pris` : il l'a. */
export type EtatCadeau = "non" | "possible" | "offert" | "pris";
export const DECISIONS = ["lire", "amis", "effacer", "bloquer", "signaler"] as const;
export type Decision = (typeof DECISIONS)[number];
