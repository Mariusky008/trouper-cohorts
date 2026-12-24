/**
 * 💌 LA RÉPONSE D'UN AMI, SANS COMPTE (`docs/univers/album.md` § 12) : ce que le téléphone et le serveur partagent.
 * Son Mini-moi part chez un ami avec un lien ; l'ami lui répond là, une fois ; lui, il accepte ou refuse avant de lire.
 */
import type { RoleMini } from "./mini-clikme";

/** Ouvert le 24 décembre 2026 (le propriétaire : « oui », le juriste a validé, 15-17 ans compris) ; `false` : l'image seule, comme avant. */
export const LETTRES_OUVERTES = true;
/** Le lien s'éteint au bout d'une semaine ; une réponse jamais ouverte, au bout d'un mois. */
export const LETTRE_JOURS = 7;
export const REPONSE_JOURS = 30;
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
export type ReponsePublique = { id: string; phrase: string; role: RoleMini; prenom: string; le: string; /** dit seulement à qui n'a pas dit avoir 18 ans */ majeur: boolean; /** `null` : pas encore acceptée */ texte: string | null; /** il a son Mini-moi, et propose d’être amis dans l’appli */ ami: boolean };
export type LettresPubliques = { droit: DroitLettres; reponses: ReponsePublique[] };
/** Ce que voit l'ami qui ouvre le lien. */
export type LettrePublique = { prenom: string; role: RoleMini; image: string; phrase: string; etat: "ouverte" | "fermee" };
export const DECISIONS = ["lire", "amis", "effacer", "bloquer", "signaler"] as const;
export type Decision = (typeof DECISIONS)[number];
