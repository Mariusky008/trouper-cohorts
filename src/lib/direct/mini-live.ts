/**
 * 🎙️ LE LIVE ENTRE DEUX AMIS, DANS LEUR CONVERSATION (`docs/univers/live.md` § 6) : l'un le propose, l'autre accepte ou non ; leurs vraies
 * voix, leurs Mini-moi. Un live est un message de leur conversation. Ici : la forme et les mots. Le serveur : `mini-live-serveur.ts`.
 */
import type { DroitFichiers } from "./mini-pieces";

/** Le temps de voir la notification et de venir. Après, « il n'est pas là ». */
export const LIVE_ATTENTE_MS = 75_000;
/** `attend` : l'autre n'a pas répondu ; `manque` : il n'était pas là. */
export type EtatLive = "attend" | "encours" | "fini" | "non" | "manque";
/** `code` : l'adresse secrète de leur rencontre, tant qu'on peut s'y rendre. */
export type LivePublic = { etat: EtatLive; code: string; secondes: number };
/** Tel qu'il est rangé dans leur conversation. */
export type LiveRange = { le: string; code: string; accepte?: string; fin?: "fini" | "non" | "manque"; secondes?: number };
/** Accepté, jamais raccroché (deux téléphones éteints) : au bout de ce temps, il est fini. */
export const LIVE_MAX_MS = 3 * 3_600_000;

export function livePublic(m: LiveRange): LivePublic {
  const age = Date.now() - Date.parse(m.accepte ?? m.le);
  const etat = m.fin ? m.fin : m.accepte ? (age < LIVE_MAX_MS ? "encours" : "fini") : age < LIVE_ATTENTE_MS ? "attend" : "manque";
  return { etat, code: etat === "attend" || etat === "encours" ? m.code : "", secondes: m.secondes ?? 0 };
}
/** `droit` : les règles d'une voix (15 ans et plus, jamais entre un adulte et un mineur) ; `canal` : où leurs deux téléphones se font signe. */
export type DroitLive = { droit: DroitFichiers; canal: string };

const duree = (s: number) => (s < 60 ? `${s} seconde${s > 1 ? "s" : ""}` : `${Math.floor(s / 60)} minute${s >= 120 ? "s" : ""}`);
export function liveEnMots(m: { moi: boolean } & Pick<LivePublic, "etat" | "secondes">, prenom: string): string {
  if (m.etat === "fini") return m.secondes ? `Vous vous êtes parlé ${duree(m.secondes)} en live` : "Le live n’a pas pu commencer";
  if (m.etat === "non") return m.moi ? `${prenom} ne peut pas maintenant` : "Tu as dit « pas maintenant »";
  if (m.etat === "manque") return m.moi ? `${prenom} n’est pas là. Laisse-lui un vocal ?` : `${prenom} voulait te parler en live`;
  if (m.etat === "encours") return "Vous êtes en live";
  return m.moi ? "Tu proposes un live" : `${prenom} te propose un live`;
}

/** De quoi faire connaissance : la même question arrive sur les deux téléphones. */
export const QUESTIONS_LIVE = [
  "Le pire plat que tu as raté ?",
  "Tu pars demain, tu vas où ?",
  "Ta chanson honteuse ?",
  "Ton talent qui ne sert à rien ?",
  "Tu manges quoi à 3 h du matin ?",
  "Le film que tu connais par cœur ?",
  "Ton premier souvenir de vacances ?",
  "Tu imites qui le mieux ?",
  "Le truc que tout le monde aime, sauf toi ?",
  "Ta phobie ridicule ?",
  "Tu gagnes au loto : ta première bêtise ?",
  "Le meilleur cadeau qu’on t’a fait ?",
  "Tu étais comment à dix ans ?",
  "Un mot que tu dis tout le temps ?",
  "Mer, montagne ou canapé ?",
] as const;
