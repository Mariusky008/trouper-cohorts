/**
 * 🌙 3 MINUTES AVEC QUELQU'UN (`docs/univers/trois-minutes.md`, décidé le 2 janvier 2027) : chaque soir à 21 h, quelqu'un qu'il ne connaît
 * pas s'assoit à côté de lui ; ils se parlent trois minutes, de vive voix, derrière leurs Mini-moi, puis chacun dit en secret s'il veut
 * continuer. Ici : la forme, l'heure et les mots. Le serveur : `mini-trois-serveur.ts`. L'écran : `src/app/m/trois.tsx`.
 */
import type { Carnet, RoleMini } from "./mini-clikme";

/**
 * FERMÉ AU PUBLIC. `false` : seulement ses Mini-moi d'essai (`/m/<jeton>?minutes=1`), qui n'attendent pas 21 h. Avant de passer à `true`, tout
 * ce que liste le § 7 du cahier : le relais (sans lui, deux inconnus voient l'adresse internet l'un de l'autre), l'avis du juriste, l'âge.
 */
const TROIS_OUVERTES = false as boolean;
/** (les essais automatiques seulement : « 14:05 » l'ouvre à tous, à cette heure-là) */
const ESSAI = /^\d\d:\d\d$/.test(process.env.CLIKME_TROIS_ESSAI ?? "") ? process.env.CLIKME_TROIS_ESSAI! : "";
export const troisPourTous = () => TROIS_OUVERTES || Boolean(ESSAI);
export const troisOuvertes = (c: Pick<Carnet, "essaiTrois">) => troisPourTous() || Boolean(c.essaiTrois);

export const AGE_TROIS = 18;
export const DUREE_S = 180;
/** On peut s'asseoir un peu avant 21 h, et jusqu'à 21 h 10. */
const HEURE = ESSAI || "21:00";
const AVANT_MS = 5 * 60_000;
const PENDANT_MS = 10 * 60_000;
/** Assis tout seul, après 21 h : au bout de ce temps, personne ne viendra plus. */
export const ATTENTE_MS = 75_000;

/** `place` : ce que dit la place vide. `debut` : 21 h, en millisecondes. `age` : il n'a pas encore dit sa date de naissance. */
export type TroisPublic = { debut: number; gardee: boolean; essai: boolean; age: boolean };
export type EtatPlace = "libre" | "gardee" | "heure";
export const etatPlace = (t: TroisPublic, maintenant: number): EtatPlace => (t.essai || (maintenant >= t.debut - AVANT_MS && maintenant < t.debut + PENDANT_MS) ? "heure" : t.gardee ? "gardee" : "libre");
/** Celui qui vient de s'asseoir, tel que l'autre le voit : rien de plus. */
export type Inconnu = { rencontre: string; code: string; prenom: string; role: RoleMini; image: string };
export type Recherche = { etat: "attend" } | { etat: "fini" } | ({ etat: "trouve" } & Inconnu);
export type Verdict = { etat: "attend" } | { etat: "non" } | { etat: "amis"; ami: string };

export const jourDe = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
/** 21 h à Paris ce jour-là, été comme hiver. */
export function vingtEtUneHeures(jour: string): number {
  const ete = new Date(`${jour}T${HEURE}:00+02:00`);
  return ete.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }) === HEURE ? ete.getTime() : ete.getTime() + 3_600_000;
}
/** La prochaine soirée : son jour et son heure. `faite` : le jour de sa dernière rencontre. */
export function prochaineSoiree(faite: string | undefined, maintenant = Date.now()): { jour: string; debut: number } {
  const jour = jourDe(new Date(maintenant));
  const debut = vingtEtUneHeures(jour);
  if (maintenant < debut + PENDANT_MS && faite !== jour) return { jour, debut };
  const demain = jourDe(new Date(debut + 86_400_000));
  return { jour: demain, debut: vingtEtUneHeures(demain) };
}
export const estCeSoir = (debut: number, maintenant: number) => jourDe(new Date(debut)) === jourDe(new Date(maintenant));
/** L'heure des rappels : entre 20 h 55 et 21 h. */
export const heureDuRappel = (maintenant: number): string | null => {
  const jour = jourDe(new Date(maintenant));
  const reste = vingtEtUneHeures(jour) - maintenant;
  return reste > 0 && reste <= AVANT_MS ? jour : null;
};

export const RAISONS = ["Des insultes", "Des propos sexuels", "Cette personne a l’air mineure", "Autre chose"] as const;
export const MINEUR = RAISONS[2];

/** Un blanc : son Ange et son Démon ont chacun une question. La même numérotation sur les deux téléphones. */
export const QUESTIONS_ANGE = ["Tu chantes quoi, quand personne n’écoute ?", "Ta meilleure journée de l’année ?", "Tu pars demain, tu vas où ?", "Le plat de ton enfance ?", "Qui te fait le plus rire ?", "Tu rêvais de faire quoi, à dix ans ?", "Le meilleur cadeau qu’on t’a fait ?", "Tu es fier de quoi, en ce moment ?"] as const;
export const QUESTIONS_DEMON = ["Ton pire mensonge pour annuler une soirée ?", "Ta chanson honteuse ?", "Le pire plat que tu as raté ?", "Le truc que tout le monde aime, sauf toi ?", "Tu manges quoi à 3 h du matin ?", "Ta pire coupe de cheveux ?", "Ta phobie ridicule ?", "Ta pire excuse pour un retard ?"] as const;
const TOUTES = [...QUESTIONS_ANGE, ...QUESTIONS_DEMON];
export const questionNumero = (n: unknown): string => TOUTES[Number(n)] ?? "";

/** 🤫 Le blanc : plus personne ne parle depuis un moment. À nourrir plusieurs fois par seconde. */
export const BLANC_MS = 7_000;
export class Blanc {
  private depuis: number;
  constructor(maintenant: number) {
    this.depuis = maintenant;
  }
  /** Rend `true` au moment où le blanc est trop long ; ensuite, il repart de zéro. */
  lire(moi: number, lui: number, maintenant: number): boolean {
    if (Math.max(moi, lui) > 0.15) this.depuis = maintenant;
    if (maintenant - this.depuis < BLANC_MS) return false;
    this.depuis = maintenant;
    return true;
  }
}
