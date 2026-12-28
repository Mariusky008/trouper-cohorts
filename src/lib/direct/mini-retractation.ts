/**
 * ↩️ RENONCER À UN ACHAT (`docs/univers/album.md` § 22 quater) : la fonction de rétractation en ligne, obligatoire depuis le 19 juin 2026
 * (Code de la consommation, L. 221-21 et D. 221-5). Ici : la forme. Le serveur : `mini-retractation-serveur.ts`.
 */
/**
 * Seulement ce qui se rembourse. Un Mini-moi, un film : il a demandé à l'avoir tout de suite et a reconnu perdre ses 14 jours, avant de payer
 * (L. 221-28, 13°), et l'e-mail d'achat le lui confirme.
 */
export const ACHATS_A_RENONCER = [
  { cle: "credits", nom: "Des crédits pas encore utilisés", suite: "On te rembourse les crédits achetés qui n’ont pas servi. Ceux qui ont servi ne sont pas remboursés." },
  { cle: "abonnement", nom: "Mon abonnement", suite: "On l’arrête, et on te rembourse ce qui n’a pas servi." },
  { cle: "cadeau", nom: "Un Mini-moi offert, pas encore ouvert", suite: "Si ton proche ne s’en est pas encore servi, on te rend ce que tu as payé." },
] as const;
export type AchatARenoncer = (typeof ACHATS_A_RENONCER)[number]["cle"];
export const achatARenoncer = (v: unknown) => ACHATS_A_RENONCER.find((a) => a.cle === v) ?? null;
export type Retractation = { nom: string; email: string; achat: AchatARenoncer; /** le jour de l'achat, « 2026-12-28 », s'il s'en souvient */ jour: string };
/** Reçue : sa preuve, avec l'heure exacte. `email` : l'accusé de réception est parti. */
export type RetractationRecue = { numero: string; quand: string; email: boolean };
export const NOM_MAX = 80;
/** Dans les e-mails de confirmation. */
export const PAGE_RENONCER = "https://clikme.fr/m/retractation";
/** « 2026-12-28 » → « 28 décembre 2026 » */
export const jourEnMots = (j: string) => new Date(`${j}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
